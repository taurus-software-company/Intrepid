use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::Deserialize;

use crate::models::{
    AiAssistantAction, AiAssistantReply, AiChatMessage, AppEntry, AppGroup, AppSettings,
    DesktopCategoryCount, DesktopItem, DesktopMoveOp, DesktopOrganizeResult, DesktopSummary,
    ProcessInfo, SystemStats,
};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub fn resolve_desktop_dir() -> Result<PathBuf, String> {
    if let Ok(profile) = std::env::var("USERPROFILE") {
        let p = PathBuf::from(profile).join("Desktop");
        if p.exists() {
            return Ok(p);
        }
    }
    if let Ok(home) = std::env::var("HOME") {
        let p = PathBuf::from(home).join("Desktop");
        if p.exists() {
            return Ok(p);
        }
    }
    Err("Could not locate the user Desktop directory.".into())
}

pub fn classify_desktop_file(path: &Path) -> &'static str {
    if path.is_dir() {
        return "Folders";
    }
    let ext = path
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    match ext.as_str() {
        "lnk" | "url" => "Shortcuts",
        "pdf" | "doc" | "docx" | "txt" | "md" | "rtf" | "xlsx" | "csv" | "pptx" => "Documents",
        "png" | "jpg" | "jpeg" | "gif" | "webp" | "svg" | "bmp" | "ico" => "Images",
        "mp4" | "mkv" | "mov" | "avi" | "mp3" | "wav" | "flac" | "ogg" => "Media",
        "zip" | "rar" | "7z" | "tar" | "gz" | "xz" => "Archives",
        "exe" | "msi" | "msix" | "bat" | "cmd" => "Installers",
        "rs" | "ts" | "tsx" | "js" | "jsx" | "py" | "json" | "toml" | "yaml" | "yml" | "html"
        | "css" => "Code",
        _ => "Other",
    }
}

fn is_duplicate_pattern(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    lower.contains(" - copy")
        || lower.contains(" (1)")
        || lower.contains(" (2)")
        || lower.contains(" (3)")
        || lower.starts_with("copy of ")
}

pub fn scan_desktop(app_data_dir: &Path) -> Result<DesktopSummary, String> {
    let desktop = resolve_desktop_dir()?;
    let entries = std::fs::read_dir(&desktop)
        .map_err(|e| format!("Failed to read Desktop directory: {e}"))?;

    let now_secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let thirty_days = 30 * 86_400i64;

    let mut items = Vec::new();
    let mut cat_counts: HashMap<String, usize> = HashMap::new();
    let mut total_files = 0usize;
    let mut total_dirs = 0usize;
    let mut total_bytes = 0u64;
    let mut old_files_count = 0usize;
    let mut duplicate_candidates = 0usize;

    for entry in entries.flatten() {
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        if name.eq_ignore_ascii_case("desktop.ini") {
            continue;
        }
        let is_dir = path.is_dir();
        let meta = entry.metadata().ok();
        let modified_at = meta
            .as_ref()
            .and_then(|m| m.modified().ok())
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_secs() as i64);

        let size_bytes = if is_dir {
            total_dirs += 1;
            0
        } else {
            total_files += 1;
            if let Some(mod_ts) = modified_at {
                if now_secs - mod_ts > thirty_days {
                    old_files_count += 1;
                }
            }
            if is_duplicate_pattern(&name) {
                duplicate_candidates += 1;
            }
            meta.map(|m| m.len()).unwrap_or(0)
        };
        total_bytes += size_bytes;

        let category = classify_desktop_file(&path).to_string();
        *cat_counts.entry(category.clone()).or_insert(0) += 1;

        items.push(DesktopItem {
            name,
            path: path.to_string_lossy().to_string(),
            is_dir,
            category,
            size_bytes,
            modified_at,
        });
    }

    items.sort_by(|a, b| a.is_dir.cmp(&b.is_dir).reverse().then(b.size_bytes.cmp(&a.size_bytes)));
    let mut categories: Vec<DesktopCategoryCount> = cat_counts
        .into_iter()
        .map(|(category, count)| DesktopCategoryCount { category, count })
        .collect();
    categories.sort_by(|a, b| b.count.cmp(&a.count));

    let undo_file = app_data_dir.join("desktop-undo.json");

    Ok(DesktopSummary {
        desktop_path: desktop.to_string_lossy().to_string(),
        total_files,
        total_dirs,
        total_size_mb: (total_bytes as f64) / (1024.0 * 1024.0),
        old_files_count,
        duplicate_candidates,
        can_undo: undo_file.exists(),
        categories,
        items,
    })
}

fn unique_dest_path(target_dir: &Path, file_name: &str) -> PathBuf {
    let candidate = target_dir.join(file_name);
    if !candidate.exists() {
        return candidate;
    }
    let stem = Path::new(file_name)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(file_name);
    let ext = Path::new(file_name)
        .extension()
        .and_then(|s| s.to_str());
    for i in 1..1000 {
        let next_name = match ext {
            Some(e) => format!("{stem}-{i}.{e}"),
            None => format!("{stem}-{i}"),
        };
        let p = target_dir.join(next_name);
        if !p.exists() {
            return p;
        }
    }
    candidate
}

fn apply_move_operations(
    app_data_dir: &Path,
    operations: Vec<DesktopMoveOp>,
    dry_run: bool,
    mut skipped_count: usize,
) -> Result<DesktopOrganizeResult, String> {
    if dry_run || operations.is_empty() {
        return Ok(DesktopOrganizeResult {
            moved_count: operations.len(),
            skipped_count,
            dry_run: true,
            operations,
        });
    }

    let mut applied = Vec::new();
    for op in &operations {
        let dest = Path::new(&op.to);
        if let Some(parent) = dest.parent() {
            std::fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create folder {}: {e}", parent.display()))?;
        }
        if std::fs::rename(&op.from, dest).is_ok() {
            applied.push(op.clone());
        } else {
            skipped_count += 1;
        }
    }

    if !applied.is_empty() {
        let _ = std::fs::create_dir_all(app_data_dir);
        let undo_path = app_data_dir.join("desktop-undo.json");
        if let Ok(raw) = serde_json::to_string_pretty(&applied) {
            let _ = std::fs::write(undo_path, raw);
        }
    }

    Ok(DesktopOrganizeResult {
        moved_count: applied.len(),
        skipped_count,
        dry_run: false,
        operations: applied,
    })
}

pub fn organize_desktop(
    app_data_dir: &Path,
    dry_run: bool,
    keep_shortcuts: bool,
) -> Result<DesktopOrganizeResult, String> {
    let desktop = resolve_desktop_dir()?;
    let organized_root = desktop.join("Organized");
    let entries = std::fs::read_dir(&desktop)
        .map_err(|e| format!("Failed to read Desktop directory: {e}"))?;

    let mut operations = Vec::new();
    let mut skipped_count = 0usize;

    for entry in entries.flatten() {
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        if path.is_dir() || name.eq_ignore_ascii_case("desktop.ini") {
            continue;
        }
        let category = classify_desktop_file(&path);
        if keep_shortcuts && category == "Shortcuts" {
            skipped_count += 1;
            continue;
        }
        let dest_dir = organized_root.join(category);
        let dest_path = unique_dest_path(&dest_dir, &name);
        operations.push(DesktopMoveOp {
            from: path.to_string_lossy().to_string(),
            to: dest_path.to_string_lossy().to_string(),
            category: category.to_string(),
        });
    }

    apply_move_operations(app_data_dir, operations, dry_run, skipped_count)
}

pub fn archive_old_desktop_files(
    app_data_dir: &Path,
    days: u64,
    dry_run: bool,
) -> Result<DesktopOrganizeResult, String> {
    let desktop = resolve_desktop_dir()?;
    let archive_root = desktop.join("Archive");
    let entries = std::fs::read_dir(&desktop)
        .map_err(|e| format!("Failed to read Desktop directory: {e}"))?;

    let now_secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let cutoff = (days.max(1) as i64) * 86_400;

    let mut operations = Vec::new();
    let mut skipped_count = 0usize;

    for entry in entries.flatten() {
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        if path.is_dir() || name.eq_ignore_ascii_case("desktop.ini") {
            continue;
        }
        let category = classify_desktop_file(&path);
        if category == "Shortcuts" {
            skipped_count += 1;
            continue;
        }
        let mod_ts = entry
            .metadata()
            .ok()
            .and_then(|m| m.modified().ok())
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_secs() as i64);
        if let Some(ts) = mod_ts {
            if now_secs - ts > cutoff {
                let dest_dir = archive_root.join(category);
                let dest_path = unique_dest_path(&dest_dir, &name);
                operations.push(DesktopMoveOp {
                    from: path.to_string_lossy().to_string(),
                    to: dest_path.to_string_lossy().to_string(),
                    category: format!("Archive/{category}"),
                });
            }
        }
    }

    apply_move_operations(app_data_dir, operations, dry_run, skipped_count)
}

pub fn clean_empty_desktop_folders() -> Result<usize, String> {
    let desktop = resolve_desktop_dir()?;
    let entries = std::fs::read_dir(&desktop)
        .map_err(|e| format!("Failed to read Desktop directory: {e}"))?;
    let mut removed = 0usize;
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            if let Ok(mut inner) = std::fs::read_dir(&path) {
                if inner.next().is_none() && std::fs::remove_dir(&path).is_ok() {
                    removed += 1;
                }
            }
        }
    }
    Ok(removed)
}

pub fn create_desktop_folder(name: &str) -> Result<String, String> {
    let trimmed = name.trim();
    if trimmed.is_empty()
        || trimmed.contains('/')
        || trimmed.contains('\\')
        || trimmed.contains("..")
    {
        return Err("Invalid folder name.".into());
    }
    let desktop = resolve_desktop_dir()?;
    let target = desktop.join(trimmed);
    std::fs::create_dir_all(&target)
        .map_err(|e| format!("Failed to create folder '{}': {e}", target.display()))?;
    Ok(target.to_string_lossy().to_string())
}

pub fn trash_desktop_item(raw_path: &str) -> Result<(), String> {
    let desktop = resolve_desktop_dir()?;
    let target = PathBuf::from(raw_path);
    let canon_desktop = std::fs::canonicalize(&desktop)
        .map_err(|e| format!("Failed to resolve Desktop: {e}"))?;
    let canon_target = std::fs::canonicalize(&target)
        .map_err(|e| format!("Target path does not exist: {e}"))?;

    if canon_target == canon_desktop || canon_target.parent() != Some(canon_desktop.as_path()) {
        return Err("Safety check: only top-level Desktop items can be sent to the Recycle Bin.".into());
    }

    #[cfg(target_os = "windows")]
    {
        let escaped = canon_target.to_string_lossy().replace('\'', "''");
        let ps_cmd = if canon_target.is_dir() {
            format!(
                "Add-Type -AssemblyName Microsoft.VisualBasic; \
                 [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory('{escaped}', 'OnlyErrorDialogs', 'SendToRecycleBin')"
            )
        } else {
            format!(
                "Add-Type -AssemblyName Microsoft.VisualBasic; \
                 [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile('{escaped}', 'OnlyErrorDialogs', 'SendToRecycleBin')"
            )
        };
        let status = Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", &ps_cmd])
            .creation_flags(CREATE_NO_WINDOW)
            .status()
            .map_err(|e| format!("Failed to move item to Recycle Bin: {e}"))?;
        if !status.success() {
            return Err("Could not move item to Recycle Bin.".into());
        }
        return Ok(());
    }

    #[cfg(not(target_os = "windows"))]
    {
        let _ = canon_target;
        Err("Recycle Bin is only implemented on Windows.".into())
    }
}

pub fn undo_desktop_organize(app_data_dir: &Path) -> Result<usize, String> {
    let undo_path = app_data_dir.join("desktop-undo.json");
    if !undo_path.exists() {
        return Err("No recent desktop organization found to undo.".into());
    }
    let raw = std::fs::read_to_string(&undo_path)
        .map_err(|e| format!("Failed to read undo log: {e}"))?;
    let ops: Vec<DesktopMoveOp> =
        serde_json::from_str(&raw).map_err(|e| format!("Invalid undo log: {e}"))?;

    let mut restored = 0usize;
    for op in ops.iter().rev() {
        let src = Path::new(&op.to);
        let dst = Path::new(&op.from);
        if src.exists() && !dst.exists() && std::fs::rename(src, dst).is_ok() {
            restored += 1;
        }
    }

    let _ = std::fs::remove_file(undo_path);
    Ok(restored)
}

#[derive(Deserialize)]
struct LlmPlan {
    message: String,
    #[serde(default)]
    actions: Vec<AiAssistantAction>,
}

pub fn run_ai_helper(
    prompt: &str,
    history: &[AiChatMessage],
    settings: &AppSettings,
    apps: &[AppEntry],
    groups: &[AppGroup],
    desktop: &DesktopSummary,
    processes: &[ProcessInfo],
    stats: &SystemStats,
    app_data_dir: &Path,
) -> AiAssistantReply {
    let trimmed = prompt.trim();
    if trimmed.is_empty() {
        let mut initial_actions = vec![
            AiAssistantAction {
                kind: "organize_desktop_preview".into(),
                label: "Preview desktop tidy".into(),
                payload: String::new(),
                safe: true,
            },
            AiAssistantAction {
                kind: "open_processes".into(),
                label: "Inspect running processes".into(),
                payload: String::new(),
                safe: true,
            },
        ];
        if desktop.old_files_count > 0 {
            initial_actions.push(AiAssistantAction {
                kind: "archive_old_preview".into(),
                label: format!("Preview archive ({} old files)", desktop.old_files_count),
                payload: "30".into(),
                safe: true,
            });
        }
        return AiAssistantReply {
            message: format!(
                "Desktop has {} files and {} folders ({:.1} MB · {} older than 30d). Ask me to organize, archive old files, inspect large items, kill processes, save notes, or launch apps.",
                desktop.total_files,
                desktop.total_dirs,
                desktop.total_size_mb,
                desktop.old_files_count
            ),
            provider_used: "local".into(),
            fallback_note: None,
            actions: initial_actions,
        };
    }

    let mut fallback_note = None;
    if (settings.ai_provider == "gemini" || settings.ai_provider == "openai")
        && !settings.ai_api_key.trim().is_empty()
    {
        match query_external_llm(
            trimmed,
            history,
            settings,
            apps,
            groups,
            desktop,
            processes,
            stats,
            app_data_dir,
        ) {
            Ok(reply) => return reply,
            Err(err) => {
                fallback_note = Some(format!("{} failed ({err}); used local planner.", settings.ai_provider));
            }
        }
    }

    let mut local = local_automation_planner(trimmed, history, apps, groups, desktop, processes, stats);
    local.fallback_note = fallback_note;
    local
}

fn extract_after_prefix<'a>(original: &'a str, lower: &str, prefixes: &[&str]) -> Option<&'a str> {
    for prefix in prefixes {
        if let Some(rest) = lower.strip_prefix(prefix) {
            let offset = original.len().saturating_sub(rest.len());
            if original.is_char_boundary(offset) {
                return Some(original[offset..].trim());
            }
            // If not a char boundary, return the lowercase version's rest
            return Some(rest.trim());
        }
    }
    None
}

fn local_automation_planner(
    prompt: &str,
    history: &[AiChatMessage],
    apps: &[AppEntry],
    groups: &[AppGroup],
    desktop: &DesktopSummary,
    processes: &[ProcessInfo],
    stats: &SystemStats,
) -> AiAssistantReply {
    let lower = prompt.to_ascii_lowercase();
    let mut actions = Vec::new();
    let mut notes = Vec::new();

    // Multi-turn confirmation ("do it", "yes", "apply", "go ahead")
    if matches!(lower.as_str(), "do it" | "yes" | "apply" | "go ahead" | "ok" | "run it") {
        if let Some(prev) = history.iter().rev().find(|m| m.role == "assistant") {
            let prev_lower = prev.content.to_ascii_lowercase();
            if prev_lower.contains("archive") {
                actions.push(AiAssistantAction {
                    kind: "archive_old_apply".into(),
                    label: "Archive 30+ day old files now".into(),
                    payload: "30".into(),
                    safe: false,
                });
                notes.push("Ready to archive old Desktop files (undoable).".into());
            } else if prev_lower.contains("organize") || prev_lower.contains("tidy") {
                actions.push(AiAssistantAction {
                    kind: "organize_desktop_apply".into(),
                    label: "Organize desktop now".into(),
                    payload: "keep_shortcuts".into(),
                    safe: false,
                });
                notes.push("Ready to organize your Desktop (undoable).".into());
            }
        }
    }

    if lower.contains("undo") && lower.contains("desktop") {
        actions.push(AiAssistantAction {
            kind: "undo_desktop".into(),
            label: "Restore moved desktop files".into(),
            payload: String::new(),
            safe: false,
        });
        notes.push("Prepared desktop restore action from your last organization run.".into());
    } else if lower.contains("archive") {
        actions.push(AiAssistantAction {
            kind: "archive_old_preview".into(),
            label: format!("Preview archive ({} files >30d)", desktop.old_files_count),
            payload: "30".into(),
            safe: true,
        });
        actions.push(AiAssistantAction {
            kind: "archive_old_apply".into(),
            label: "Archive old files now".into(),
            payload: "30".into(),
            safe: false,
        });
        notes.push(format!(
            "Found {} file(s) on Desktop older than 30 days.",
            desktop.old_files_count
        ));
    } else if lower.contains("empty folder") || lower.contains("empty dir") {
        actions.push(AiAssistantAction {
            kind: "clean_empty_folders".into(),
            label: "Remove empty Desktop folders".into(),
            payload: String::new(),
            safe: false,
        });
        notes.push("Ready to scan and remove empty folders from your Desktop.".into());
    } else if lower.contains("organize")
        || lower.contains("clean")
        || lower.contains("tidy")
        || lower.contains("sort desktop")
        || lower.contains("declutter")
    {
        actions.push(AiAssistantAction {
            kind: "organize_desktop_preview".into(),
            label: "Preview desktop organization".into(),
            payload: String::new(),
            safe: true,
        });
        actions.push(AiAssistantAction {
            kind: "organize_desktop_apply".into(),
            label: "Organize desktop now (keep shortcuts)".into(),
            payload: "keep_shortcuts".into(),
            safe: false,
        });
        notes.push(format!(
            "Found {} files and {} folders ({:.1} MB) on Desktop. Preview the moves or apply immediately with full undo.",
            desktop.total_files, desktop.total_dirs, desktop.total_size_mb
        ));
    } else if lower.contains("largest") || lower.contains("biggest") || lower.contains("space") {
        let top: Vec<String> = desktop
            .items
            .iter()
            .filter(|i| !i.is_dir)
            .take(5)
            .map(|i| format!("{} ({:.1} MB)", i.name, (i.size_bytes as f64) / (1024.0 * 1024.0)))
            .collect();
        notes.push(if top.is_empty() {
            "No files found on Desktop.".into()
        } else {
            format!("Largest Desktop files: {}.", top.join(", "))
        });
        for item in desktop.items.iter().filter(|i| !i.is_dir).take(2) {
            actions.push(AiAssistantAction {
                kind: "trash_desktop_item".into(),
                label: format!("Recycle {}", item.name),
                payload: item.path.clone(),
                safe: false,
            });
        }
    } else if lower.contains("duplicate") {
        let dupes: Vec<&DesktopItem> = desktop
            .items
            .iter()
            .filter(|i| !i.is_dir && is_duplicate_pattern(&i.name))
            .collect();
        if dupes.is_empty() {
            notes.push("No obvious duplicate filenames found on Desktop.".into());
        } else {
            let names: Vec<String> = dupes.iter().take(5).map(|d| d.name.clone()).collect();
            notes.push(format!(
                "Found {} duplicate-style file(s): {}.",
                dupes.len(),
                names.join(", ")
            ));
            for d in dupes.iter().take(3) {
                actions.push(AiAssistantAction {
                    kind: "trash_desktop_item".into(),
                    label: format!("Recycle {}", d.name),
                    payload: d.path.clone(),
                    safe: false,
                });
            }
        }
    } else if lower.contains("scan desktop")
        || lower.contains("desktop status")
        || lower.contains("what is on my desktop")
        || lower.contains("summarize")
    {
        let top_cats: Vec<String> = desktop
            .categories
            .iter()
            .take(4)
            .map(|c| format!("{} ({})", c.category, c.count))
            .collect();
        notes.push(format!(
            "Desktop: {} files, {} folders ({:.1} MB), {} older than 30d, {} duplicate-like files. Top categories: {}.",
            desktop.total_files,
            desktop.total_dirs,
            desktop.total_size_mb,
            desktop.old_files_count,
            desktop.duplicate_candidates,
            if top_cats.is_empty() { "none".into() } else { top_cats.join(", ") }
        ));
        if desktop.total_files > 0 {
            actions.push(AiAssistantAction {
                kind: "organize_desktop_preview".into(),
                label: "Preview desktop tidy".into(),
                payload: String::new(),
                safe: true,
            });
        }
    }

    // Create desktop folder
    if let Some(folder_name) =
        extract_after_prefix(prompt, &lower, &["create folder ", "make folder ", "new folder "])
    {
        if !folder_name.is_empty() {
            actions.push(AiAssistantAction {
                kind: "create_desktop_folder".into(),
                label: format!("Create Desktop folder “{folder_name}”"),
                payload: folder_name.to_string(),
                safe: false,
            });
            notes.push(format!("Ready to create Desktop\\{folder_name}."));
        }
    }

    // Save note
    if let Some(note_text) = extract_after_prefix(
        prompt,
        &lower,
        &["save note ", "note: ", "add note ", "remind me to "],
    ) {
        if !note_text.is_empty() {
            actions.push(AiAssistantAction {
                kind: "save_note".into(),
                label: "Save to Quick Notes".into(),
                payload: note_text.to_string(),
                safe: true,
            });
            notes.push(format!("Prepared note: “{note_text}”."));
        }
    }

    // Timer
    if let Some(dur) = extract_after_prefix(prompt, &lower, &["start timer ", "set timer ", "timer "]) {
        if !dur.is_empty() {
            actions.push(AiAssistantAction {
                kind: "start_timer".into(),
                label: format!("Start timer ({dur})"),
                payload: dur.to_string(),
                safe: true,
            });
            notes.push(format!("Ready to start a {dur} focus timer."));
        }
    }

    // Kill process by name
    if let Some(proc_query) = extract_after_prefix(prompt, &lower, &["kill ", "stop process ", "close process "]) {
        let pq = proc_query.to_ascii_lowercase();
        let matched: Vec<&ProcessInfo> = processes
            .iter()
            .filter(|p| p.name.to_ascii_lowercase().contains(&pq))
            .take(3)
            .collect();
        if !matched.is_empty() {
            for p in matched {
                actions.push(AiAssistantAction {
                    kind: "kill_process".into(),
                    label: format!("Kill {} (PID {} · {:.0} MB)", p.name, p.pid, p.memory_mb),
                    payload: format!("{}:{}", p.pid, p.name),
                    safe: false,
                });
            }
            notes.push(format!("Found matching running process(es) for “{proc_query}”."));
        }
    }

    if lower.contains("cpu")
        || lower.contains("ram")
        || lower.contains("memory")
        || lower.contains("slow")
        || lower.contains("process")
    {
        let top_procs: Vec<String> = processes
            .iter()
            .take(3)
            .map(|p| format!("{} ({:.0} MB)", p.name, p.memory_mb))
            .collect();
        notes.push(format!(
            "CPU {:.0}%, RAM {:.1}/{:.0} GB. Top memory: {}.",
            stats.cpu_percent,
            stats.memory_used_gb,
            stats.memory_total_gb,
            top_procs.join(", ")
        ));
        actions.push(AiAssistantAction {
            kind: "open_processes".into(),
            label: "Open Process Manager".into(),
            payload: String::new(),
            safe: true,
        });
    }

    if lower.contains("youtube") || lower.contains("play video") || lower.contains("music") {
        actions.push(AiAssistantAction {
            kind: "open_youtube".into(),
            label: "Open YouTube player (Brave app mode)".into(),
            payload: String::new(),
            safe: true,
        });
        notes.push("Ready to open your isolated Brave YouTube window.".into());
    }

    if lower.contains("light mode") || lower.contains("light theme") {
        actions.push(AiAssistantAction {
            kind: "set_theme".into(),
            label: "Switch to Light theme".into(),
            payload: "light".into(),
            safe: true,
        });
    } else if lower.contains("dark mode") || lower.contains("dark theme") {
        actions.push(AiAssistantAction {
            kind: "set_theme".into(),
            label: "Switch to Dark theme".into(),
            payload: "dark".into(),
            safe: true,
        });
    }

    for accent in ["ember", "moss", "steel"] {
        if lower.contains(accent) {
            actions.push(AiAssistantAction {
                kind: "set_accent".into(),
                label: format!("Set {} accent", accent[..1].to_ascii_uppercase() + &accent[1..]),
                payload: accent.into(),
                safe: true,
            });
        }
    }

    if lower.contains("lock") {
        actions.push(AiAssistantAction {
            kind: "system_action".into(),
            label: "Lock workstation".into(),
            payload: "lock".into(),
            safe: false,
        });
    } else if lower.contains("explorer") || lower.contains("desktop folder") {
        actions.push(AiAssistantAction {
            kind: "open_desktop_folder".into(),
            label: "Open Desktop in Explorer".into(),
            payload: desktop.desktop_path.clone(),
            safe: true,
        });
    } else if lower.contains("rescan") || lower.contains("refresh apps") {
        actions.push(AiAssistantAction {
            kind: "rescan_apps".into(),
            label: "Rescan installed apps".into(),
            payload: String::new(),
            safe: true,
        });
    }

    if lower.contains("open notes") || lower.contains("scratchpad") {
        actions.push(AiAssistantAction {
            kind: "open_notes".into(),
            label: "Open Quick Notes".into(),
            payload: String::new(),
            safe: true,
        });
    }

    // Pin / unpin / hide app
    if let Some(target) = extract_after_prefix(prompt, &lower, &["pin "]) {
        if let Some(app) = apps.iter().filter(|a| !a.hidden).find(|a| a.name.to_ascii_lowercase().contains(&target.to_ascii_lowercase())) {
            actions.push(AiAssistantAction {
                kind: "pin_app".into(),
                label: format!("Pin {}", app.name),
                payload: app.id.clone(),
                safe: true,
            });
            notes.push(format!("Matched app to pin: {}.", app.name));
        }
    } else if let Some(target) = extract_after_prefix(prompt, &lower, &["unpin "]) {
        if let Some(app) = apps.iter().filter(|a| !a.hidden).find(|a| a.name.to_ascii_lowercase().contains(&target.to_ascii_lowercase())) {
            actions.push(AiAssistantAction {
                kind: "unpin_app".into(),
                label: format!("Unpin {}", app.name),
                payload: app.id.clone(),
                safe: true,
            });
            notes.push(format!("Matched app to unpin: {}.", app.name));
        }
    } else if let Some(target) = extract_after_prefix(prompt, &lower, &["hide "]) {
        if let Some(app) = apps.iter().filter(|a| !a.hidden).find(|a| a.name.to_ascii_lowercase().contains(&target.to_ascii_lowercase())) {
            actions.push(AiAssistantAction {
                kind: "hide_app".into(),
                label: format!("Hide {}", app.name),
                payload: app.id.clone(),
                safe: false,
            });
        }
    }

    // Match app launch requests
    if let Some(target) = extract_after_prefix(prompt, &lower, &["open ", "launch ", "start ", "run "]) {
        let t = target.to_ascii_lowercase();
        if !t.is_empty() && t != "notes" && t != "youtube" {
            if let Some(app) = apps
                .iter()
                .filter(|a| !a.hidden)
                .find(|a| a.name.to_ascii_lowercase().contains(&t))
            {
                actions.push(AiAssistantAction {
                    kind: "launch_app".into(),
                    label: format!("Launch {}", app.name),
                    payload: app.id.clone(),
                    safe: true,
                });
                notes.push(format!("Matched application: {}.", app.name));
            }
        }
    }

    // Match group creation
    if let Some(name) = extract_after_prefix(prompt, &lower, &["create group "]) {
        if !name.is_empty() && !groups.iter().any(|g| g.name.eq_ignore_ascii_case(name)) {
            actions.push(AiAssistantAction {
                kind: "create_group".into(),
                label: format!("Create group “{name}”"),
                payload: name.to_string(),
                safe: true,
            });
        }
    }

    if notes.is_empty() && actions.is_empty() {
        notes.push(format!(
            "I manage your Desktop ({} files, {} folders), {} indexed apps, running processes, notes, and timers. Try “what's taking up space on my desktop?”, “archive old files”, “save note ...”, or “kill ...”.",
            desktop.total_files,
            desktop.total_dirs,
            apps.iter().filter(|a| !a.hidden).count()
        ));
        actions.push(AiAssistantAction {
            kind: "organize_desktop_preview".into(),
            label: "Preview desktop tidy".into(),
            payload: String::new(),
            safe: true,
        });
        actions.push(AiAssistantAction {
            kind: "open_desktop_folder".into(),
            label: "Open Desktop folder".into(),
            payload: desktop.desktop_path.clone(),
            safe: true,
        });
    } else if notes.is_empty() {
        notes.push("Prepared the requested actions below.".into());
    }

    AiAssistantReply {
        message: notes.join(" "),
        provider_used: "local".into(),
        fallback_note: None,
        actions,
    }
}

#[allow(clippy::too_many_arguments)]
fn query_external_llm(
    prompt: &str,
    history: &[AiChatMessage],
    settings: &AppSettings,
    apps: &[AppEntry],
    groups: &[AppGroup],
    desktop: &DesktopSummary,
    processes: &[ProcessInfo],
    stats: &SystemStats,
    app_data_dir: &Path,
) -> Result<AiAssistantReply, String> {
    let app_sample: Vec<String> = apps
        .iter()
        .filter(|a| !a.hidden)
        .take(40)
        .map(|a| format!("{} (id:{})", a.name, a.id))
        .collect();
    let group_names: Vec<String> = groups.iter().map(|g| g.name.clone()).collect();
    let cats: Vec<String> = desktop
        .categories
        .iter()
        .map(|c| format!("{}:{}", c.category, c.count))
        .collect();
    let largest_items: Vec<String> = desktop
        .items
        .iter()
        .take(10)
        .map(|i| format!("{} ({:.1}MB, path:{})", i.name, (i.size_bytes as f64) / 1_048_576.0, i.path))
        .collect();
    let top_procs: Vec<String> = processes
        .iter()
        .take(15)
        .map(|p| format!("{} (pid:{}, {:.0}MB)", p.name, p.pid, p.memory_mb))
        .collect();

    let system_prompt = format!(
        "You are Intrepid's built-in Automated Desktop AI Helper. Respond ONLY with valid JSON: \
         {{\"message\": \"concise 1-3 sentence reply\", \"actions\": [{{\"kind\": \"...\", \"label\": \"...\", \"payload\": \"...\", \"safe\": true|false}}]}}. \
         Allowed action kinds: \
         organize_desktop_preview (safe:true), organize_desktop_apply (payload: keep_shortcuts|all, safe:false), \
         archive_old_preview (payload: days e.g. 30, safe:true), archive_old_apply (payload: days, safe:false), \
         clean_empty_folders (safe:false), create_desktop_folder (payload: folder name, safe:false), \
         trash_desktop_item (payload: exact full path, safe:false), undo_desktop (safe:false), open_desktop_folder (safe:true), \
         launch_app (payload: exact app id, safe:true), pin_app (payload: exact app id, safe:true), unpin_app (payload: exact app id, safe:true), hide_app (payload: exact app id, safe:false), \
         create_group (payload: group name, safe:true), rescan_apps (safe:true), kill_process (payload: pid:name, safe:false), \
         save_note (payload: text, safe:true), start_timer (payload: e.g. 15m, safe:true), open_youtube (safe:true), open_processes (safe:true), open_notes (safe:true), \
         set_theme (dark|light|auto, safe:true), set_accent (ember|moss|steel, safe:true), system_action (lock|explorer|taskmgr|terminal, safe:false). \
         Context: Desktop {} files, {} dirs, {:.1} MB, {} >30d old, {} dupes, categories [{}]. Top items: [{}]. \
         CPU {:.0}%, RAM {:.1}/{:.0} GB. Top processes: [{}]. Groups: [{}]. Apps: [{}].",
        desktop.total_files,
        desktop.total_dirs,
        desktop.total_size_mb,
        desktop.old_files_count,
        desktop.duplicate_candidates,
        cats.join(", "),
        largest_items.join("; "),
        stats.cpu_percent,
        stats.memory_used_gb,
        stats.memory_total_gb,
        top_procs.join(", "),
        group_names.join(", "),
        app_sample.join(", ")
    );

    let _ = std::fs::create_dir_all(app_data_dir);
    let req_file = app_data_dir.join("ai-req.json");

    let recent_history: Vec<&AiChatMessage> = history.iter().rev().take(6).collect::<Vec<_>>().into_iter().rev().collect();

    let (url, body_json, auth_header) = if settings.ai_provider == "openai" {
        let model = if settings.ai_model.trim().is_empty() {
            "gpt-4o-mini"
        } else {
            settings.ai_model.trim()
        };
        let mut msgs = vec![serde_json::json!({ "role": "system", "content": system_prompt })];
        for h in &recent_history {
            msgs.push(serde_json::json!({ "role": h.role, "content": h.content }));
        }
        msgs.push(serde_json::json!({ "role": "user", "content": prompt }));
        let body = serde_json::json!({
            "model": model,
            "response_format": { "type": "json_object" },
            "messages": msgs
        });
        (
            "https://api.openai.com/v1/chat/completions".to_string(),
            body,
            Some(format!("Authorization: Bearer {}", settings.ai_api_key.trim())),
        )
    } else {
        let model = if settings.ai_model.trim().is_empty() {
            "gemini-2.5-flash"
        } else {
            settings.ai_model.trim()
        };
        let hist_text: String = recent_history
            .iter()
            .map(|h| format!("{}: {}", h.role, h.content))
            .collect::<Vec<_>>()
            .join("\n");
        let full_prompt = if hist_text.is_empty() {
            format!("{system_prompt}\n\nUser request: {prompt}")
        } else {
            format!("{system_prompt}\n\nConversation history:\n{hist_text}\n\nUser request: {prompt}")
        };
        let body = serde_json::json!({
            "contents": [{ "parts": [{ "text": full_prompt }] }],
            "generationConfig": { "responseMimeType": "application/json" }
        });
        (
            format!(
                "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={}",
                settings.ai_api_key.trim()
            ),
            body,
            None,
        )
    };

    std::fs::write(&req_file, body_json.to_string()).map_err(|e| e.to_string())?;

    let mut cmd = Command::new("curl.exe");
    cmd.args(["-sS", "--max-time", "15", "-X", "POST", "-H", "Content-Type: application/json"]);
    if let Some(auth) = auth_header {
        cmd.args(["-H", &auth]);
    }
    cmd.arg("-d").arg(format!("@{}", req_file.display())).arg(&url);
    #[cfg(target_os = "windows")]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let output = cmd.output().map_err(|e| e.to_string())?;
    let _ = std::fs::remove_file(&req_file);
    if !output.status.success() {
        return Err("HTTP request failed".into());
    }

    let resp_json: serde_json::Value =
        serde_json::from_slice(&output.stdout).map_err(|e| e.to_string())?;

    if let Some(err_msg) = resp_json["error"]["message"].as_str() {
        return Err(err_msg.to_string());
    }

    let text = if settings.ai_provider == "openai" {
        resp_json["choices"][0]["message"]["content"]
            .as_str()
            .unwrap_or("")
    } else {
        resp_json["candidates"][0]["content"]["parts"][0]["text"]
            .as_str()
            .unwrap_or("")
    };

    let cleaned = text
        .trim()
        .trim_start_matches("```json")
        .trim_start_matches("```")
        .trim_end_matches("```")
        .trim();

    let plan: LlmPlan = serde_json::from_str(cleaned).map_err(|e| e.to_string())?;
    Ok(AiAssistantReply {
        message: plan.message,
        provider_used: settings.ai_provider.clone(),
        fallback_note: None,
        actions: plan.actions,
    })
}
