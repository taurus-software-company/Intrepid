use std::path::{Component, Path, PathBuf};

use crate::error::AppError;

/// Normalize a path lexically without requiring the target to already exist on disk.
fn lexical_normalize(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for comp in path.components() {
        match comp {
            Component::Prefix(p) => out.push(p.as_os_str()),
            Component::RootDir => out.push(comp.as_os_str()),
            Component::CurDir => {}
            Component::ParentDir => {
                if !out.pop() {
                    out.push("..");
                }
            }
            Component::Normal(s) => out.push(s),
        }
    }
    out
}

/// Resolve an existing path or the deepest existing ancestor joined with remaining segments,
/// preventing symlink and `..` traversal escapes outside `allowed_roots`.
fn resolve_candidate(path: &Path) -> Result<PathBuf, AppError> {
    if path.exists() {
        return std::fs::canonicalize(path)
            .map_err(|e| AppError::security(format!("Cannot canonicalize path: {e}")));
    }

    let mut suffix: Vec<std::ffi::OsString> = Vec::new();
    let mut cursor = path;
    while !cursor.exists() {
        let Some(name) = cursor.file_name() else {
            return Err(AppError::security(
                "Path has no existing ancestor directory inside a registered workspace.",
            ));
        };
        if name == ".." || name == "." {
            return Err(AppError::security("Relative traversal segments are not allowed."));
        }
        suffix.push(name.to_os_string());
        cursor = cursor.parent().ok_or_else(|| {
            AppError::security("Path has no valid parent directory.")
        })?;
    }

    let mut base = std::fs::canonicalize(cursor)
        .map_err(|e| AppError::security(format!("Cannot canonicalize parent directory: {e}")))?;
    for seg in suffix.into_iter().rev() {
        base.push(seg);
    }
    Ok(lexical_normalize(&base))
}

/// Validate that `path` resolves inside at least one directory in `allowed_roots`.
/// Rejects empty roots, relative traversal escapes, and paths outside registered workspaces.
pub fn validate_path(path: &Path, allowed_roots: &[PathBuf]) -> Result<PathBuf, AppError> {
    if allowed_roots.is_empty() {
        return Err(AppError::security(
            "No registered workspace root is available to authorize this file operation.",
        ));
    }

    if path
        .components()
        .any(|c| matches!(c, Component::ParentDir))
    {
        return Err(AppError::security(
            "Path traversal ('..') is not permitted.",
        ));
    }

    let candidate_input = if path.is_absolute() {
        path.to_path_buf()
    } else if allowed_roots.len() == 1 {
        allowed_roots[0].join(path)
    } else {
        return Err(AppError::security(
            "Relative paths require a single unambiguous workspace root.",
        ));
    };

    let resolved = resolve_candidate(&candidate_input)?;

    for root in allowed_roots {
        if !root.exists() {
            continue;
        }
        let Ok(canon_root) = std::fs::canonicalize(root) else {
            continue;
        };
        if resolved.starts_with(&canon_root) {
            return Ok(resolved);
        }
    }

    Err(AppError::security(format!(
        "Access denied: '{}' is outside the active workspace roots.",
        path.display()
    )))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allows_existing_and_new_file_inside_workspace() {
        let dir = std::env::temp_dir().join(format!("intrepid-sec-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(dir.join("src")).unwrap();
        let file = dir.join("src").join("main.rs");
        std::fs::write(&file, "fn main() {}").unwrap();

        let ok_existing = validate_path(&file, std::slice::from_ref(&dir));
        assert!(ok_existing.is_ok());

        let new_nested = dir.join("src").join("nested").join("mod.rs");
        let ok_new = validate_path(&new_nested, std::slice::from_ref(&dir));
        assert!(ok_new.is_ok());

        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn rejects_traversal_and_outside_paths() {
        let dir = std::env::temp_dir().join(format!("intrepid-sec-{}", uuid::Uuid::new_v4()));
        let outside = std::env::temp_dir().join(format!("intrepid-out-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::create_dir_all(&outside).unwrap();

        let traversal = dir.join("..").join("secret.txt");
        assert!(validate_path(&traversal, std::slice::from_ref(&dir)).is_err());
        assert!(validate_path(&outside.join("x.txt"), std::slice::from_ref(&dir)).is_err());
        assert!(validate_path(&dir.join("a.txt"), &[]).is_err());

        let _ = std::fs::remove_dir_all(&dir);
        let _ = std::fs::remove_dir_all(&outside);
    }
}
