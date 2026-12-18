use std::path::PathBuf;
use std::sync::Mutex;

use crate::error::AppError;
use crate::ide::WorkspaceRecord;

#[derive(Default)]
pub struct WorkspaceManager {
    pub active_roots: Mutex<Vec<PathBuf>>,
}

impl WorkspaceManager {
    pub fn register_root(&self, root: PathBuf) -> Result<WorkspaceRecord, AppError> {
        if !root.exists() || !root.is_dir() {
            return Err(AppError::not_found(format!(
                "Workspace folder not found: {}",
                root.display()
            )));
        }
        let canon = std::fs::canonicalize(&root)?;
        let mut guard = self.active_roots.lock().unwrap();
        if !guard.iter().any(|r| r == &canon) {
            guard.push(canon.clone());
        }
        let name = canon
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("workspace")
            .to_string();
        let now = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs() as i64)
            .unwrap_or(0);
        Ok(WorkspaceRecord {
            id: format!("ws-{}", uuid::Uuid::new_v4()),
            name,
            root_path: canon.to_string_lossy().to_string(),
            open_files: Vec::new(),
            active_file: None,
            last_opened_at: now,
        })
    }

    pub fn roots_snapshot(&self) -> Vec<PathBuf> {
        self.active_roots.lock().unwrap().clone()
    }
}
