use std::path::{Path, PathBuf};

use crate::error::AppError;
use crate::ide::DirEntryItem;
use crate::security::validate_path;

pub fn list_directory(path: &Path, allowed_roots: &[PathBuf]) -> Result<Vec<DirEntryItem>, AppError> {
    let valid = validate_path(path, allowed_roots)?;
    let entries = std::fs::read_dir(&valid)?;
    let mut items = Vec::new();

    for entry in entries.flatten() {
        let p = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();
        if name == ".git" || name == "node_modules" || name == "target" {
            continue;
        }
        let meta = entry.metadata().ok();
        let is_dir = p.is_dir();
        let size_bytes = if is_dir { 0 } else { meta.map(|m| m.len()).unwrap_or(0) };
        items.push(DirEntryItem {
            name,
            path: p.to_string_lossy().to_string(),
            is_dir,
            size_bytes,
        });
    }

    items.sort_by(|a, b| {
        b.is_dir
            .cmp(&a.is_dir)
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    Ok(items)
}

pub fn read_file(path: &Path, allowed_roots: &[PathBuf]) -> Result<String, AppError> {
    let valid = validate_path(path, allowed_roots)?;
    let bytes = std::fs::read(&valid)?;
    if bytes.len() > 4 * 1024 * 1024 {
        return Err(AppError::validation(
            "File exceeds 4 MB editor limit.",
        ));
    }
    String::from_utf8(bytes)
        .map_err(|_| AppError::validation("File is not valid UTF-8 text."))
}

pub fn write_file(path: &Path, content: &str, allowed_roots: &[PathBuf]) -> Result<(), AppError> {
    let valid = validate_path(path, allowed_roots)?;
    if let Some(parent) = valid.parent() {
        std::fs::create_dir_all(parent)?;
    }
    std::fs::write(&valid, content)?;
    Ok(())
}

pub fn create_file(path: &Path, allowed_roots: &[PathBuf]) -> Result<(), AppError> {
    let valid = validate_path(path, allowed_roots)?;
    if valid.exists() {
        return Err(AppError::validation("File already exists."));
    }
    if let Some(parent) = valid.parent() {
        std::fs::create_dir_all(parent)?;
    }
    std::fs::write(&valid, "")?;
    Ok(())
}

pub fn create_directory(path: &Path, allowed_roots: &[PathBuf]) -> Result<(), AppError> {
    let valid = validate_path(path, allowed_roots)?;
    std::fs::create_dir_all(&valid)?;
    Ok(())
}

pub fn rename_path(from: &Path, to: &Path, allowed_roots: &[PathBuf]) -> Result<(), AppError> {
    let valid_from = validate_path(from, allowed_roots)?;
    let valid_to = validate_path(to, allowed_roots)?;
    std::fs::rename(&valid_from, &valid_to)?;
    Ok(())
}

pub fn delete_path(path: &Path, allowed_roots: &[PathBuf]) -> Result<(), AppError> {
    let valid = validate_path(path, allowed_roots)?;
    if valid.is_dir() {
        std::fs::remove_dir_all(&valid)?;
    } else {
        std::fs::remove_file(&valid)?;
    }
    Ok(())
}
