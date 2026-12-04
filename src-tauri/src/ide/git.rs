use std::path::{Path, PathBuf};
use std::process::Command;

use crate::error::{AppError, ErrorKind};
use crate::ide::{GitChangedFile, GitStatusSummary};
use crate::security::validate_path;

pub fn git_status(workspace_root: &Path) -> Result<GitStatusSummary, AppError> {
    let output = Command::new("git")
        .args(["status", "--porcelain=v1", "-b"])
        .current_dir(workspace_root)
        .output()
        .map_err(|e| AppError::new(ErrorKind::Process, format!("Failed to run git: {e}")))?;

    if !output.status.success() {
        return Ok(GitStatusSummary {
            is_repo: false,
            branch: None,
            files: Vec::new(),
        });
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let mut branch = None;
    let mut files = Vec::new();

    for line in stdout.lines() {
        if let Some(rest) = line.strip_prefix("## ") {
            let b = rest.split("...").next().unwrap_or(rest).trim();
            branch = Some(b.to_string());
        } else if line.len() >= 4 {
            let status = line[..2].trim().to_string();
            let path = line[3..].trim().to_string();
            files.push(GitChangedFile { path, status });
        }
    }

    Ok(GitStatusSummary {
        is_repo: true,
        branch,
        files,
    })
}

pub fn git_diff(workspace_root: &Path, file_path: &Path) -> Result<String, AppError> {
    let valid = validate_path(file_path, std::slice::from_ref(&workspace_root.to_path_buf()))?;
    let rel = valid
        .strip_prefix(workspace_root)
        .unwrap_or(&valid);

    let output = Command::new("git")
        .arg("diff")
        .arg("--")
        .arg(rel)
        .current_dir(workspace_root)
        .output()
        .map_err(|e| AppError::new(ErrorKind::Process, format!("Failed to run git diff: {e}")))?;

    Ok(String::from_utf8_lossy(&output.stdout).to_string())
}
