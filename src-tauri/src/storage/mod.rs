use std::path::Path;
use rusqlite::{params, Connection};

use crate::models::{
    AddAppPayload, AppEntry, AppGroup, AppSettings, AppSource, ConfigExport, QuickNote,
    UpdateAppPayload,
};

#[derive(Debug, thiserror::Error)]
pub enum StorageError {
    #[error("sqlite error: {0}")]
    Sqlite(#[from] rusqlite::Error),
    #[error("serialization error: {0}")]
    Json(#[from] serde_json::Error),
    #[error("invalid operation: {0}")]
    Invalid(String),
}

pub struct Storage {
    conn: Connection,
}

impl Storage {
    pub fn open(db_path: &Path) -> Result<Self, StorageError> {
        if let Some(parent) = db_path.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        let conn = Connection::open(db_path)?;
        let storage = Self { conn };
        storage.migrate()?;
        Ok(storage)
    }

    fn migrate(&self) -> Result<(), StorageError> {
        self.conn.execute_batch(
            "
            CREATE TABLE IF NOT EXISTS groups (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                sort_order INTEGER NOT NULL DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS apps (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                executable_path TEXT NOT NULL,
                arguments TEXT,
                icon_data_url TEXT,
                group_id TEXT NOT NULL DEFAULT 'all',
                pinned INTEGER NOT NULL DEFAULT 0,
                hidden INTEGER NOT NULL DEFAULT 0,
                launch_count INTEGER NOT NULL DEFAULT 0,
                last_launched_at INTEGER,
                source TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS notes (
                id TEXT PRIMARY KEY,
                content TEXT NOT NULL,
                pinned INTEGER NOT NULL DEFAULT 0,
                updated_at INTEGER NOT NULL
            );
            INSERT OR IGNORE INTO groups (id, name, sort_order) VALUES
                ('all', 'All Apps', 0),
                ('work', 'Work', 1),
                ('media', 'Media', 2),
                ('games', 'Games', 3);
            ",
        )?;
        Ok(())
    }

    pub fn list_groups(&self) -> Result<Vec<AppGroup>, StorageError> {
        let mut stmt = self
            .conn
            .prepare("SELECT id, name, sort_order FROM groups ORDER BY sort_order ASC")?;
        let rows = stmt.query_map([], |row| {
            Ok(AppGroup {
                id: row.get(0)?,
                name: row.get(1)?,
                sort_order: row.get(2)?,
            })
        })?;
        Ok(rows.collect::<Result<Vec<_>, _>>()?)
    }

    pub fn list_apps(&self) -> Result<Vec<AppEntry>, StorageError> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, executable_path, arguments, icon_data_url, group_id, pinned, hidden, launch_count, last_launched_at, source FROM apps",
        )?;
        let rows = stmt.query_map([], |row| {
            let source_str: String = row.get(10)?;
            let source = match source_str.as_str() {
                "start_menu" => AppSource::StartMenu,
                "registry" => AppSource::Registry,
                "manual" => AppSource::Manual,
                _ => AppSource::ProgramFiles,
            };
            Ok(AppEntry {
                id: row.get(0)?,
                name: row.get(1)?,
                executable_path: row.get(2)?,
                arguments: row.get(3)?,
                icon_data_url: row.get(4)?,
                group_id: row.get(5)?,
                pinned: row.get::<_, i64>(6)? != 0,
                hidden: row.get::<_, i64>(7)? != 0,
                launch_count: row.get::<_, i64>(8)? as u64,
                last_launched_at: row.get(9)?,
                source,
            })
        })?;
        Ok(rows.collect::<Result<Vec<_>, _>>()?)
    }

    pub fn upsert_discovered_apps(&mut self, apps: &[AppEntry]) -> Result<(), StorageError> {
        let tx = self.conn.transaction()?;
        {
            let mut stmt = tx.prepare(
                "INSERT INTO apps (id, name, executable_path, arguments, icon_data_url, group_id, pinned, hidden, launch_count, last_launched_at, source)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
                 ON CONFLICT(id) DO UPDATE SET
                   name = excluded.name,
                   executable_path = excluded.executable_path",
            )?;
            for app in apps {
                let source = match app.source {
                    AppSource::StartMenu => "start_menu",
                    AppSource::Registry => "registry",
                    AppSource::ProgramFiles => "program_files",
                    AppSource::Manual => "manual",
                };
                stmt.execute(params![
                    app.id,
                    app.name,
                    app.executable_path,
                    app.arguments,
                    app.icon_data_url,
                    app.group_id,
                    i64::from(app.pinned),
                    i64::from(app.hidden),
                    app.launch_count as i64,
                    app.last_launched_at,
                    source
                ])?;
            }
        }
        tx.commit()?;
        Ok(())
    }

    pub fn record_launch(&self, app_id: &str, timestamp: i64) -> Result<Option<AppEntry>, StorageError> {
        self.conn.execute(
            "UPDATE apps SET launch_count = launch_count + 1, last_launched_at = ?2 WHERE id = ?1",
            params![app_id, timestamp],
        )?;
        let apps = self.list_apps()?;
        Ok(apps.into_iter().find(|a| a.id == app_id))
    }

    pub fn load_settings(&self) -> Result<AppSettings, StorageError> {
        let mut stmt = self
            .conn
            .prepare("SELECT value FROM settings WHERE key = 'app_settings'")?;
        let mut rows = stmt.query([])?;
        if let Some(row) = rows.next()? {
            let raw: String = row.get(0)?;
            Ok(serde_json::from_str(&raw)?)
        } else {
            Ok(AppSettings::default())
        }
    }

    pub fn save_settings(&self, settings: &AppSettings) -> Result<(), StorageError> {
        let raw = serde_json::to_string(settings)?;
        self.conn.execute(
            "INSERT INTO settings (key, value) VALUES ('app_settings', ?1)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            params![raw],
        )?;
        Ok(())
    }

    pub fn create_group(&self, name: &str) -> Result<AppGroup, StorageError> {
        let trimmed = name.trim();
        if trimmed.is_empty() {
            return Err(StorageError::Invalid("Group name cannot be empty.".into()));
        }
        let slug: String = trimmed
            .to_ascii_lowercase()
            .chars()
            .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
            .collect();
        let ts = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis())
            .unwrap_or(0);
        let id = format!("grp-{}-{}", slug.trim_matches('-'), ts % 100_000);
        let max_order: i32 = self
            .conn
            .query_row("SELECT COALESCE(MAX(sort_order), 0) FROM groups", [], |r| r.get(0))?;
        let sort_order = max_order + 1;
        self.conn.execute(
            "INSERT INTO groups (id, name, sort_order) VALUES (?1, ?2, ?3)",
            params![id, trimmed, sort_order],
        )?;
        Ok(AppGroup {
            id,
            name: trimmed.to_string(),
            sort_order,
        })
    }

    pub fn rename_group(&self, id: &str, name: &str) -> Result<(), StorageError> {
        if id == "all" {
            return Err(StorageError::Invalid("Cannot rename the All Apps group.".into()));
        }
        let trimmed = name.trim();
        if trimmed.is_empty() {
            return Err(StorageError::Invalid("Group name cannot be empty.".into()));
        }
        self.conn.execute(
            "UPDATE groups SET name = ?2 WHERE id = ?1",
            params![id, trimmed],
        )?;
        Ok(())
    }

    pub fn delete_group(&mut self, id: &str) -> Result<(), StorageError> {
        if id == "all" {
            return Err(StorageError::Invalid("Cannot delete the All Apps group.".into()));
        }
        let tx = self.conn.transaction()?;
        tx.execute("UPDATE apps SET group_id = 'all' WHERE group_id = ?1", params![id])?;
        tx.execute("DELETE FROM groups WHERE id = ?1", params![id])?;
        tx.commit()?;
        Ok(())
    }

    pub fn add_manual_app(&self, payload: AddAppPayload) -> Result<AppEntry, StorageError> {
        let name = payload.name.trim().to_string();
        let exe = payload.executable_path.trim().to_string();
        if name.is_empty() || exe.is_empty() {
            return Err(StorageError::Invalid("App name and path are required.".into()));
        }
        let ts = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_millis())
            .unwrap_or(0);
        let id = format!("manual:{}:{}", exe.to_ascii_lowercase(), ts % 100_000);
        let group_id = if payload.group_id.is_empty() {
            "all".to_string()
        } else {
            payload.group_id
        };
        let entry = AppEntry {
            id: id.clone(),
            name,
            executable_path: exe,
            arguments: payload.arguments.filter(|a| !a.trim().is_empty()),
            icon_data_url: payload.icon_data_url,
            group_id,
            pinned: false,
            hidden: false,
            launch_count: 0,
            last_launched_at: None,
            source: AppSource::Manual,
        };
        self.conn.execute(
            "INSERT INTO apps (id, name, executable_path, arguments, icon_data_url, group_id, pinned, hidden, launch_count, last_launched_at, source)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0, 0, 0, NULL, 'manual')",
            params![
                entry.id,
                entry.name,
                entry.executable_path,
                entry.arguments,
                entry.icon_data_url,
                entry.group_id,
            ],
        )?;
        Ok(entry)
    }

    pub fn update_app(&self, payload: UpdateAppPayload) -> Result<AppEntry, StorageError> {
        let mut app = self
            .list_apps()?
            .into_iter()
            .find(|a| a.id == payload.id)
            .ok_or_else(|| StorageError::Invalid(format!("App not found: {}", payload.id)))?;

        if let Some(name) = payload.name {
            let trimmed = name.trim();
            if !trimmed.is_empty() {
                app.name = trimmed.to_string();
            }
        }
        if let Some(args) = payload.arguments {
            app.arguments = if args.trim().is_empty() { None } else { Some(args) };
        }
        if let Some(group_id) = payload.group_id {
            app.group_id = group_id;
        }
        if let Some(pinned) = payload.pinned {
            app.pinned = pinned;
        }
        if let Some(hidden) = payload.hidden {
            app.hidden = hidden;
        }
        if let Some(icon) = payload.icon_data_url {
            app.icon_data_url = if icon.is_empty() { None } else { Some(icon) };
        }

        self.conn.execute(
            "UPDATE apps SET name = ?2, arguments = ?3, group_id = ?4, pinned = ?5, hidden = ?6, icon_data_url = ?7 WHERE id = ?1",
            params![
                app.id,
                app.name,
                app.arguments,
                app.group_id,
                i64::from(app.pinned),
                i64::from(app.hidden),
                app.icon_data_url,
            ],
        )?;
        Ok(app)
    }

    pub fn set_app_icon(&self, app_id: &str, icon_data_url: &str) -> Result<(), StorageError> {
        self.conn.execute(
            "UPDATE apps SET icon_data_url = ?2 WHERE id = ?1",
            params![app_id, icon_data_url],
        )?;
        Ok(())
    }

    pub fn delete_app(&self, app_id: &str) -> Result<(), StorageError> {
        self.conn
            .execute("DELETE FROM apps WHERE id = ?1", params![app_id])?;
        Ok(())
    }

    pub fn export_config(&self) -> Result<ConfigExport, StorageError> {
        Ok(ConfigExport {
            version: 1,
            groups: self.list_groups()?,
            apps: self.list_apps()?,
            settings: self.load_settings()?,
        })
    }

    pub fn import_config(&mut self, config: ConfigExport) -> Result<(), StorageError> {
        let tx = self.conn.transaction()?;
        for grp in &config.groups {
            tx.execute(
                "INSERT INTO groups (id, name, sort_order) VALUES (?1, ?2, ?3)
                 ON CONFLICT(id) DO UPDATE SET name = excluded.name, sort_order = excluded.sort_order",
                params![grp.id, grp.name, grp.sort_order],
            )?;
        }
        for app in &config.apps {
            let source = match app.source {
                AppSource::StartMenu => "start_menu",
                AppSource::Registry => "registry",
                AppSource::ProgramFiles => "program_files",
                AppSource::Manual => "manual",
            };
            tx.execute(
                "INSERT INTO apps (id, name, executable_path, arguments, icon_data_url, group_id, pinned, hidden, launch_count, last_launched_at, source)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
                 ON CONFLICT(id) DO UPDATE SET
                   name = excluded.name,
                   arguments = excluded.arguments,
                   icon_data_url = COALESCE(excluded.icon_data_url, apps.icon_data_url),
                   group_id = excluded.group_id,
                   pinned = excluded.pinned,
                   hidden = excluded.hidden",
                params![
                    app.id,
                    app.name,
                    app.executable_path,
                    app.arguments,
                    app.icon_data_url,
                    app.group_id,
                    i64::from(app.pinned),
                    i64::from(app.hidden),
                    app.launch_count as i64,
                    app.last_launched_at,
                    source,
                ],
            )?;
        }
        let raw_settings = serde_json::to_string(&config.settings)?;
        tx.execute(
            "INSERT INTO settings (key, value) VALUES ('app_settings', ?1)
             ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            params![raw_settings],
        )?;
        tx.commit()?;
        Ok(())
    }

    pub fn list_notes(&self) -> Result<Vec<QuickNote>, StorageError> {
        let mut stmt = self.conn.prepare(
            "SELECT id, content, pinned, updated_at FROM notes ORDER BY pinned DESC, updated_at DESC",
        )?;
        let rows = stmt.query_map([], |row| {
            Ok(QuickNote {
                id: row.get(0)?,
                content: row.get(1)?,
                pinned: row.get::<_, i64>(2)? != 0,
                updated_at: row.get(3)?,
            })
        })?;
        Ok(rows.collect::<Result<Vec<_>, _>>()?)
    }

    pub fn save_note(&self, id: Option<String>, content: &str) -> Result<QuickNote, StorageError> {
        let trimmed = content.trim();
        if trimmed.is_empty() {
            return Err(StorageError::Invalid("Note content cannot be empty.".into()));
        }
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs() as i64)
            .unwrap_or(0);
        let note_id = id.unwrap_or_else(|| {
            let ms = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_millis())
                .unwrap_or(0);
            format!("note-{ms}")
        });
        self.conn.execute(
            "INSERT INTO notes (id, content, pinned, updated_at) VALUES (?1, ?2, 0, ?3)
             ON CONFLICT(id) DO UPDATE SET content = excluded.content, updated_at = excluded.updated_at",
            params![note_id, trimmed, now],
        )?;
        let pinned: bool = self
            .conn
            .query_row("SELECT pinned FROM notes WHERE id = ?1", params![note_id], |r| {
                Ok(r.get::<_, i64>(0)? != 0)
            })
            .unwrap_or(false);
        Ok(QuickNote {
            id: note_id,
            content: trimmed.to_string(),
            pinned,
            updated_at: now,
        })
    }

    pub fn toggle_pin_note(&self, id: &str) -> Result<(), StorageError> {
        self.conn.execute(
            "UPDATE notes SET pinned = CASE WHEN pinned = 0 THEN 1 ELSE 0 END WHERE id = ?1",
            params![id],
        )?;
        Ok(())
    }

    pub fn delete_note(&self, id: &str) -> Result<(), StorageError> {
        self.conn.execute("DELETE FROM notes WHERE id = ?1", params![id])?;
        Ok(())
    }
}
