use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use ignore::WalkBuilder;

use crate::error::AppError;
use crate::ide::{FileSearchResult, SearchMatch};

pub fn search_workspace(
    root: &Path,
    query: &str,
    max_files: usize,
    cancel: &Arc<AtomicBool>,
) -> Result<Vec<FileSearchResult>, AppError> {
    let q = query.trim().to_lowercase();
    if q.is_empty() {
        return Ok(Vec::new());
    }

    let mut results = Vec::new();
    let walker = WalkBuilder::new(root)
        .hidden(false)
        .git_ignore(true)
        .max_depth(Some(8))
        .build();

    for entry in walker.flatten() {
        if cancel.load(Ordering::Relaxed) || results.len() >= max_files {
            break;
        }
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let Ok(meta) = entry.metadata() else { continue };
        if meta.len() > 512 * 1024 {
            continue;
        }
        let Ok(content) = std::fs::read_to_string(path) else {
            continue;
        };

        let mut matches = Vec::new();
        for (idx, line) in content.lines().enumerate() {
            if let Some(col) = line.to_lowercase().find(&q) {
                matches.push(SearchMatch {
                    line: idx + 1,
                    column: col + 1,
                    text: line.trim().chars().take(160).collect(),
                });
                if matches.len() >= 20 {
                    break;
                }
            }
        }

        if !matches.is_empty() {
            let relative_path = path
                .strip_prefix(root)
                .unwrap_or(path)
                .to_string_lossy()
                .to_string();
            results.push(FileSearchResult {
                path: path.to_string_lossy().to_string(),
                relative_path,
                matches,
            });
        }
    }

    Ok(results)
}
