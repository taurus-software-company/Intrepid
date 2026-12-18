use std::path::PathBuf;
use std::process::{Child, Command};
use std::sync::Mutex;

use url::Url;

use crate::models::YoutubeState;
use crate::platform::PlatformProvider;

pub struct YoutubeController {
    state: Mutex<YoutubeState>,
    child: Mutex<Option<Child>>,
    custom_brave_path: Mutex<Option<String>>,
}

impl YoutubeController {
    pub fn new(
        default_profile_path: PathBuf,
        shields_enabled: bool,
        width: u32,
        height: u32,
        custom_brave_path: Option<String>,
    ) -> Self {
        Self {
            state: Mutex::new(YoutubeState {
                running: false,
                current_url: None,
                profile_path: default_profile_path.to_string_lossy().to_string(),
                shields_enabled,
                width,
                height,
            }),
            child: Mutex::new(None),
            custom_brave_path: Mutex::new(custom_brave_path),
        }
    }

    pub fn configure(
        &self,
        profile_path: String,
        shields_enabled: bool,
        width: u32,
        height: u32,
        custom_brave_path: Option<String>,
    ) {
        let mut guard = self.state.lock().unwrap();
        if !profile_path.trim().is_empty() {
            guard.profile_path = profile_path;
        }
        guard.shields_enabled = shields_enabled;
        guard.width = width.max(480);
        guard.height = height.max(360);
        *self.custom_brave_path.lock().unwrap() = custom_brave_path;
    }

    pub fn state(&self) -> YoutubeState {
        let mut child_guard = self.child.lock().unwrap();
        let mut state_guard = self.state.lock().unwrap();
        if let Some(child) = child_guard.as_mut() {
            match child.try_wait() {
                Ok(Some(_)) | Err(_) => {
                    *child_guard = None;
                    state_guard.running = false;
                }
                Ok(None) => {
                    state_guard.running = true;
                }
            }
        }
        state_guard.clone()
    }

    pub fn open(
        &self,
        platform: &dyn PlatformProvider,
        raw_url: Option<&str>,
    ) -> Result<YoutubeState, String> {
        let custom_brave = self.custom_brave_path.lock().unwrap().clone();
        let brave_path = platform
            .detect_brave_path_with_override(custom_brave.as_deref())
            .ok_or_else(|| "Brave is not installed. Install Brave to use the YouTube player.".to_string())?;

        let explicit_url = raw_url
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(validate_youtube_url)
            .transpose()?;

        // If already running and no new URL was specified, focus the existing window
        {
            let mut child_guard = self.child.lock().unwrap();
            let mut state_guard = self.state.lock().unwrap();
            if let Some(child) = child_guard.as_mut() {
                if matches!(child.try_wait(), Ok(None)) {
                    if explicit_url.is_none() {
                        let _ = platform.focus_window_by_title("YouTube");
                        state_guard.running = true;
                        return Ok(state_guard.clone());
                    }
                    // New URL requested: close old window and reopen cleanly
                    let _ = child.kill();
                    let _ = child.wait();
                    *child_guard = None;
                } else {
                    *child_guard = None;
                }
            }
        }

        let target_url = explicit_url.unwrap_or_else(|| "https://www.youtube.com".to_string());

        let mut guard = self.state.lock().unwrap();
        let profile_dir = PathBuf::from(&guard.profile_path);
        let _ = std::fs::create_dir_all(&profile_dir);

        let mut cmd = Command::new(brave_path);
        cmd.arg(format!("--app={target_url}"))
            .arg(format!("--user-data-dir={}", profile_dir.display()))
            .arg(format!("--window-size={},{}", guard.width, guard.height))
            .arg("--no-first-run");

        if !guard.shields_enabled {
            cmd.arg("--disable-brave-shields");
        }

        let child = cmd
            .spawn()
            .map_err(|e| format!("Failed to start Brave YouTube window: {e}"))?;

        *self.child.lock().unwrap() = Some(child);
        guard.running = true;
        guard.current_url = Some(target_url);
        Ok(guard.clone())
    }

    pub fn close(&self) -> YoutubeState {
        let mut child_guard = self.child.lock().unwrap();
        if let Some(mut child) = child_guard.take() {
            let _ = child.kill();
            let _ = child.wait();
        }
        let mut state_guard = self.state.lock().unwrap();
        state_guard.running = false;
        state_guard.clone()
    }
}

fn validate_youtube_url(input: &str) -> Result<String, String> {
    let normalized = if input.starts_with("http://") || input.starts_with("https://") {
        input.to_string()
    } else {
        format!("https://{input}")
    };
    let parsed = Url::parse(&normalized).map_err(|_| "Invalid URL. Enter a YouTube link.".to_string())?;
    if parsed.scheme() != "https" && parsed.scheme() != "http" {
        return Err("Only http/https URLs are allowed.".into());
    }
    let host = parsed.host_str().unwrap_or_default().to_ascii_lowercase();
    let allowed = host == "youtube.com"
        || host.ends_with(".youtube.com")
        || host == "youtu.be"
        || host == "youtube-nocookie.com";
    if !allowed {
        return Err("URL must be a youtube.com or youtu.be link.".into());
    }
    Ok(parsed.to_string())
}
