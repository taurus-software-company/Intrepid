pub mod https_guard;

use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use sysinfo::{ProcessesToUpdate, System};

use crate::models::{PolicyBlockEvent, PolicyMode, PolicyStatus};
use crate::platform::PlatformProvider;

pub struct PolicyEngine {
    mode: Mutex<PolicyMode>,
    blocked_processes: Mutex<Vec<String>>,
    custom_brave_path: Mutex<Option<String>>,
    watcher_running: Arc<AtomicBool>,
    terminated_count: Arc<AtomicU64>,
    recent_blocks: Mutex<Vec<PolicyBlockEvent>>,
}

impl PolicyEngine {
    pub fn new(
        mode: PolicyMode,
        blocked_processes: Vec<String>,
        custom_brave_path: Option<String>,
    ) -> Self {
        Self {
            mode: Mutex::new(mode),
            blocked_processes: Mutex::new(blocked_processes),
            custom_brave_path: Mutex::new(custom_brave_path),
            watcher_running: Arc::new(AtomicBool::new(false)),
            terminated_count: Arc::new(AtomicU64::new(0)),
            recent_blocks: Mutex::new(Vec::new()),
        }
    }

    pub fn start_watcher_loop(self: &Arc<Self>) {
        let engine = Arc::clone(self);
        tauri::async_runtime::spawn(async move {
            let mut sys = System::new();
            let mut interval = tokio::time::interval(Duration::from_secs(2));
            loop {
                interval.tick().await;
                let mode = *engine.mode.lock().unwrap();
                if mode == PolicyMode::Soft {
                    engine.watcher_running.store(false, Ordering::Relaxed);
                    continue;
                }
                engine.watcher_running.store(true, Ordering::Relaxed);

                let blocked: Vec<String> = engine
                    .blocked_processes
                    .lock()
                    .unwrap()
                    .iter()
                    .map(|s| s.to_ascii_lowercase())
                    .collect();

                sys.refresh_processes(ProcessesToUpdate::All, true);
                for process in sys.processes().values() {
                    let name = process.name().to_string_lossy().to_ascii_lowercase();
                    if blocked.iter().any(|b| b == &name) && process.kill() {
                        engine.terminated_count.fetch_add(1, Ordering::Relaxed);
                        let now = SystemTime::now()
                            .duration_since(UNIX_EPOCH)
                            .map(|d| d.as_secs() as i64)
                            .unwrap_or(0);
                        let mut log = engine.recent_blocks.lock().unwrap();
                        log.insert(
                            0,
                            PolicyBlockEvent {
                                process_name: name,
                                timestamp: now,
                            },
                        );
                        log.truncate(10);
                    }
                }
            }
        });
    }

    pub fn set_mode(&self, mode: PolicyMode) -> Result<(), String> {
        *self.mode.lock().unwrap() = mode;
        Ok(())
    }

    pub fn blocked_processes_snapshot(&self) -> Vec<String> {
        self.blocked_processes.lock().unwrap().clone()
    }

    pub fn set_blocked_processes(&self, list: Vec<String>) {
        let cleaned: Vec<String> = list
            .into_iter()
            .map(|s| s.trim().to_ascii_lowercase())
            .filter(|s| !s.is_empty())
            .collect();
        *self.blocked_processes.lock().unwrap() = cleaned;
    }

    pub fn set_custom_brave_path(&self, path: Option<String>) {
        *self.custom_brave_path.lock().unwrap() = path;
    }

    pub fn pause_policy(&self) {
        *self.mode.lock().unwrap() = PolicyMode::Soft;
        self.watcher_running.store(false, Ordering::Relaxed);
    }

    pub fn is_blocked_browser(&self, exe_path: &str) -> bool {
        let file_name = std::path::Path::new(exe_path)
            .file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .to_ascii_lowercase();
        if file_name.is_empty() {
            return false;
        }
        self.blocked_processes
            .lock()
            .unwrap()
            .iter()
            .any(|b| b.eq_ignore_ascii_case(&file_name))
    }

    pub fn status(&self, platform: &dyn PlatformProvider) -> PolicyStatus {
        let custom = self.custom_brave_path.lock().unwrap().clone();
        let brave = platform.detect_brave_path_with_override(custom.as_deref());
        PolicyStatus {
            mode: *self.mode.lock().unwrap(),
            brave_installed: brave.is_some(),
            brave_path: brave.map(|p| p.to_string_lossy().to_string()),
            watcher_running: self.watcher_running.load(Ordering::Relaxed),
            blocked_processes: self.blocked_processes.lock().unwrap().clone(),
            terminated_count: self.terminated_count.load(Ordering::Relaxed),
            recent_blocks: self.recent_blocks.lock().unwrap().clone(),
        }
    }
}
