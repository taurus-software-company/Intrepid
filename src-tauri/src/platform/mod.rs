use std::path::{Path, PathBuf};
use crate::models::{AppEntry, BootShellStatus};

#[cfg(target_os = "windows")]
mod windows;

#[derive(Debug, thiserror::Error)]
pub enum PlatformError {
    #[error("platform operation unsupported on this OS")]
    Unsupported,
    #[error("failed to launch process: {0}")]
    Launch(String),
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
}

pub trait PlatformProvider: Send + Sync {
    fn discover_installed_apps(&self) -> Result<Vec<AppEntry>, PlatformError>;
    fn detect_brave_path(&self) -> Option<PathBuf>;
    fn detect_brave_path_with_override(&self, custom_path: Option<&str>) -> Option<PathBuf> {
        if let Some(custom) = custom_path {
            let trimmed = custom.trim();
            if !trimmed.is_empty() {
                let p = PathBuf::from(trimmed);
                if p.exists() {
                    return Some(p);
                }
            }
        }
        self.detect_brave_path()
    }
    fn launch_executable(&self, path: &str, args: &[String]) -> Result<u32, PlatformError>;
    fn launch_executable_admin(&self, path: &str, args: &[String]) -> Result<(), PlatformError>;
    fn run_system_action(&self, action: &str) -> Result<(), PlatformError>;
    fn set_brave_as_default_prompt(&self) -> Result<(), PlatformError>;
    fn open_url_in_brave(&self, url: &str, custom_brave_path: Option<&str>) -> Result<(), PlatformError>;
    fn reveal_in_explorer(&self, path: &str) -> Result<(), PlatformError>;
    fn set_launch_on_startup(&self, enabled: bool) -> Result<(), PlatformError>;
    fn extract_icons_batch(&self, exe_paths: &[String]) -> Vec<(String, String)>;
    fn focus_window_by_title(&self, title_substring: &str) -> bool;
    fn get_boot_shell_status(&self, restore_dir: &Path) -> BootShellStatus;
    fn set_boot_shell(&self, enabled: bool, restore_dir: &Path) -> Result<BootShellStatus, PlatformError>;
    fn open_path_or_explorer(&self, path: Option<&str>) -> Result<(), PlatformError>;
    fn apply_strict_ifeo(&self, blocked_processes: &[String], restore_dir: &Path) -> Result<(), PlatformError>;
    fn rollback_strict_ifeo(&self, restore_dir: &Path) -> Result<(), PlatformError>;
}

pub fn create_platform_provider() -> Box<dyn PlatformProvider> {
    #[cfg(target_os = "windows")]
    {
        Box::new(windows::WindowsPlatform)
    }
    #[cfg(not(target_os = "windows"))]
    {
        Box::new(StubPlatform)
    }
}

#[cfg(not(target_os = "windows"))]
struct StubPlatform;

#[cfg(not(target_os = "windows"))]
impl PlatformProvider for StubPlatform {
    fn discover_installed_apps(&self) -> Result<Vec<AppEntry>, PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn detect_brave_path(&self) -> Option<PathBuf> {
        None
    }

    fn launch_executable(&self, _path: &str, _args: &[String]) -> Result<u32, PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn launch_executable_admin(&self, _path: &str, _args: &[String]) -> Result<(), PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn run_system_action(&self, _action: &str) -> Result<(), PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn set_brave_as_default_prompt(&self) -> Result<(), PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn open_url_in_brave(&self, _url: &str, _custom_brave_path: Option<&str>) -> Result<(), PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn reveal_in_explorer(&self, _path: &str) -> Result<(), PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn set_launch_on_startup(&self, _enabled: bool) -> Result<(), PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn extract_icons_batch(&self, _exe_paths: &[String]) -> Vec<(String, String)> {
        Vec::new()
    }

    fn focus_window_by_title(&self, _title_substring: &str) -> bool {
        false
    }

    fn get_boot_shell_status(&self, _restore_dir: &Path) -> BootShellStatus {
        BootShellStatus {
            enabled: false,
            current_shell: None,
            restore_script_path: None,
        }
    }

    fn set_boot_shell(&self, _enabled: bool, _restore_dir: &Path) -> Result<BootShellStatus, PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn open_path_or_explorer(&self, _path: Option<&str>) -> Result<(), PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn apply_strict_ifeo(&self, _blocked_processes: &[String], _restore_dir: &Path) -> Result<(), PlatformError> {
        Err(PlatformError::Unsupported)
    }

    fn rollback_strict_ifeo(&self, _restore_dir: &Path) -> Result<(), PlatformError> {
        Err(PlatformError::Unsupported)
    }
}
