use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::process::Command;

use serde::Deserialize;

use crate::models::{
    AiAssistantAction, AiAssistantReply, AppEntry, AppGroup, AppSettings, DesktopCategoryCount,
    DesktopItem, DesktopMoveOp, DesktopOrganizeResult, DesktopSummary, SystemStats,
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

pub fn scan_desktop(app_data_dir: &Path) -> Result<DesktopSummary, String> {
    let desktop = resolve_desktop_dir()?;
    let entries = std::fs::read_dir(&desktop)
        .map_err(|e| format!("Failed to read Desktop directory: {e}"))?;

    let mut items = Vec::new();
    let mut cat_counts: HashMap<String, usize> = HashMap::new();
    let mut total_files = 0usize;
    let mut total_dirs = 0usize;
    let mut total_bytes = 0u64;

    for entry in entries.flatten() {
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        if name.eq_ignore_ascii_case("desktop.ini") {
            continue;
        }
        let is_dir = path.is_dir();
        let size_bytes = if is_dir {
            total_dirs += 1;
            0
        } else {
            total_files += 1;
            entry.metadata().map(|m| m.len()).unwrap_or(0)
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
        });
    }

    items.sort_by(|a, b| a.is_dir.cmp(&b.is_dir).reverse().then(a.name.cmp(&b.name)));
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
    settings: &AppSettings,
    apps: &[AppEntry],
    groups: &[AppGroup],
    desktop: &DesktopSummary,
    stats: &SystemStats,
    app_data_dir: &Path,
) -> AiAssistantReply {
    let trimmed = prompt.trim();
    if trimmed.is_empty() {
        return AiAssistantReply {
            message: format!(
                "Desktop has {} files and {} folders ({:.1} MB). Ask me to organize your desktop, launch an app, manage processes, or adjust launcher settings.",
                desktop.total_files, desktop.total_dirs, desktop.total_size_mb
            ),
            provider_used: "local".into(),
            actions: vec![
                AiAssistantAction {
                    kind: "organize_desktop_preview".into(),
                    label: "Preview desktop tidy".into(),
                    payload: String::new(),
                },
                AiAssistantAction {
                    kind: "open_processes".into(),
                    label: "Inspect running processes".into(),
                    payload: String::new(),
                },
            ],
        };
    }

    // Try external LLM only if explicitly configured with an API key
    if (settings.ai_provider == "gemini" || settings.ai_provider == "openai")
        && !settings.ai_api_key.trim().is_empty()
    {
        if let Ok(reply) = query_external_llm(trimmed, settings, apps, groups, desktop, stats, app_data_dir) {
            return reply;
        }
    }

    local_automation_planner(trimmed, apps, groups, desktop, stats)
}

fn local_automation_planner(
    prompt: &str,
    apps: &[AppEntry],
    groups: &[AppGroup],
    desktop: &DesktopSummary,
    stats: &SystemStats,
) -> AiAssistantReply {
    let lower = prompt.to_ascii_lowercase();
    let mut actions = Vec::new();
    let mut notes = Vec::new();

    if lower.contains("undo") && lower.contains("desktop") {
        actions.push(AiAssistantAction {
            kind: "undo_desktop".into(),
            label: "Restore moved desktop files".into(),
            payload: String::new(),
        });
        notes.push("Prepared desktop restore action from your last organization run.".to_string());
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
        });
        actions.push(AiAssistantAction {
            kind: "organize_desktop_apply".into(),
            label: "Organize desktop now (keep shortcuts)".into(),
            payload: "keep_shortcuts".into(),
        });
        notes.push(format!(
            "Found {} files and {} folders ({:.1} MB) on Desktop. You can preview the exact moves or organize immediately (with full undo).",
            desktop.total_files, desktop.total_dirs, desktop.total_size_mb
        ));
    } else if lower.contains("scan desktop")
        || lower.contains("desktop status")
        || lower.contains("what is on my desktop")
        || lower.contains("summarize desktop")
    {
        let top_cats: Vec<String> = desktop
            .categories
            .iter()
            .take(4)
            .map(|c| format!("{} ({})", c.category, c.count))
            .collect();
        notes.push(format!(
            "Your Desktop has {} files and {} folders ({:.1} MB). Top categories: {}.",
            desktop.total_files,
            desktop.total_dirs,
            desktop.total_size_mb,
            if top_cats.is_empty() {
                "none".to_string()
            } else {
                top_cats.join(", ")
            }
        ));
        if desktop.total_files > 0 {
            actions.push(AiAssistantAction {
                kind: "organize_desktop_preview".into(),
                label: "Preview desktop tidy".into(),
                payload: String::new(),
            });
        }
    }

    if lower.contains("cpu")
        || lower.contains("ram")
        || lower.contains("memory")
        || lower.contains("slow")
        || lower.contains("process")
        || lower.contains("kill")
    {
        notes.push(format!(
            "System usage: CPU {:.0}%, RAM {:.1}/{:.0} GB.",
            stats.cpu_percent, stats.memory_used_gb, stats.memory_total_gb
        ));
        actions.push(AiAssistantAction {
            kind: "open_processes".into(),
            label: "Open Process Manager".into(),
            payload: String::new(),
        });
    }

    if lower.contains("youtube") || lower.contains("play video") || lower.contains("music") {
        actions.push(AiAssistantAction {
            kind: "open_youtube".into(),
            label: "Open YouTube player (Brave app mode)".into(),
            payload: String::new(),
        });
        notes.push("Ready to open your isolated Brave YouTube window.".to_string());
    }

    if lower.contains("light mode") || lower.contains("light theme") {
        actions.push(AiAssistantAction {
            kind: "set_theme".into(),
            label: "Switch to Light theme".into(),
            payload: "light".into(),
        });
    } else if lower.contains("dark mode") || lower.contains("dark theme") {
        actions.push(AiAssistantAction {
            kind: "set_theme".into(),
            label: "Switch to Dark theme".into(),
            payload: "dark".into(),
        });
    }

    if lower.contains("ember") {
        actions.push(AiAssistantAction {
            kind: "set_accent".into(),
            label: "Set Ember accent".into(),
            payload: "ember".into(),
        });
    } else if lower.contains("moss") {
        actions.push(AiAssistantAction {
            kind: "set_accent".into(),
            label: "Set Moss accent".into(),
            payload: "moss".into(),
        });
    } else if lower.contains("steel") {
        actions.push(AiAssistantAction {
            kind: "set_accent".into(),
            label: "Set Steel accent".into(),
            payload: "steel".into(),
        });
    }

    if lower.contains("lock") {
        actions.push(AiAssistantAction {
            kind: "system_action".into(),
            label: "Lock workstation".into(),
            payload: "lock".into(),
        });
    } else if lower.contains("explorer") || lower.contains("desktop folder") {
        actions.push(AiAssistantAction {
            kind: "open_desktop_folder".into(),
            label: "Open Desktop in Explorer".into(),
            payload: desktop.desktop_path.clone(),
        });
    } else if lower.contains("rescan") || lower.contains("refresh apps") {
        actions.push(AiAssistantAction {
            kind: "rescan_apps".into(),
            label: "Rescan installed apps".into(),
            payload: String::new(),
        });
    }

    if lower.contains("note") || lower.contains("scratchpad") {
        actions.push(AiAssistantAction {
            kind: "open_notes".into(),
            label: "Open Quick Notes".into(),
            payload: String::new(),
        });
    }

    // Match app launch requests: "open X" / "launch X" / "start X" / "run X"
    for prefix in ["open ", "launch ", "start ", "run "] {
        if let Some(rest) = lower.strip_prefix(prefix) {
            let target = rest.trim();
            if !target.is_empty() {
                if let Some(app) = apps
                    .iter()
                    .filter(|a| !a.hidden)
                    .find(|a| a.name.to_ascii_lowercase().contains(target))
                {
                    actions.push(AiAssistantAction {
                        kind: "launch_app".into(),
                        label: format!("Launch {}", app.name),
                        payload: app.id.clone(),
                    });
                    notes.push(format!("Matched application: {}.", app.name));
                }
            }
        }
    }

    // Match group creation: "create group X"
    if let Some(rest) = lower.strip_prefix("create group ") {
        let offset = prompt.len().saturating_sub(rest.len());
        let name = if prompt.is_char_boundary(offset) {
            prompt[offset..].trim()
        } else {
            rest.trim()
        };
        if !name.is_empty() && !groups.iter().any(|g| g.name.eq_ignore_ascii_case(name)) {
            actions.push(AiAssistantAction {
                kind: "create_group".into(),
                label: format!("Create group “{name}”"),
                payload: name.to_string(),
            });
        }
    }

    if notes.is_empty() && actions.is_empty() {
        notes.push(format!(
            "I can manage your desktop ({} files, {} folders), launch any of your {} indexed apps, inspect processes, or adjust Intrepid settings. Try “organize my desktop” or “open terminal”.",
            desktop.total_files,
            desktop.total_dirs,
            apps.iter().filter(|a| !a.hidden).count()
        ));
        actions.push(AiAssistantAction {
            kind: "organize_desktop_preview".into(),
            label: "Preview desktop tidy".into(),
            payload: String::new(),
        });
        actions.push(AiAssistantAction {
            kind: "open_desktop_folder".into(),
            label: "Open Desktop folder".into(),
            payload: desktop.desktop_path.clone(),
        });
    } else if notes.is_empty() {
        notes.push("Prepared the requested desktop actions below.".to_string());
    }

    AiAssistantReply {
        message: notes.join(" "),
        provider_used: "local".into(),
        actions,
    }
}

fn query_external_llm(
    prompt: &str,
    settings: &AppSettings,
    apps: &[AppEntry],
    groups: &[AppGroup],
    desktop: &DesktopSummary,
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

    let system_prompt = format!(
        "You are Intrepid's built-in Desktop Management AI Helper. Respond ONLY with valid JSON: \
         {{\"message\": \"concise 1-2 sentence reply\", \"actions\": [{{\"kind\": \"...\", \"label\": \"...\", \"payload\": \"...\"}}]}}. \
         Allowed action kinds: organize_desktop_preview, organize_desktop_apply (payload: keep_shortcuts or all), undo_desktop, \
         open_desktop_folder, launch_app (payload: exact app id), create_group (payload: group name), rescan_apps, \
         open_youtube, open_processes, open_notes, set_theme (dark|light|auto), set_accent (ember|moss|steel), \
         system_action (lock|explorer|taskmgr|terminal). \
         Context: Desktop has {} files, {} folders ({:.1} MB), categories [{}]. CPU {:.0}%, RAM {:.1}/{:.0} GB. Groups: [{}]. Apps: [{}].",
        desktop.total_files,
        desktop.total_dirs,
        desktop.total_size_mb,
        cats.join(", "),
        stats.cpu_percent,
        stats.memory_used_gb,
        stats.memory_total_gb,
        group_names.join(", "),
        app_sample.join(", ")
    );

    let _ = std::fs::create_dir_all(app_data_dir);
    let req_file = app_data_dir.join("ai-req.json");

    let (url, body_json, auth_header) = if settings.ai_provider == "openai" {
        let model = if settings.ai_model.trim().is_empty() {
            "gpt-4o-mini"
        } else {
            settings.ai_model.trim()
        };
        let body = serde_json::json!({
            "model": model,
            "response_format": { "type": "json_object" },
            "messages": [
                { "role": "system", "content": system_prompt },
                { "role": "user", "content": prompt }
            ]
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
        let body = serde_json::json!({
            "contents": [{
                "parts": [{ "text": format!("{system_prompt}\n\nUser request: {prompt}") }]
            }],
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
        return Err("LLM request failed".into());
    }

    let resp_json: serde_json::Value =
        serde_json::from_slice(&output.stdout).map_err(|e| e.to_string())?;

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
        actions: plan.actions,
    })
}
