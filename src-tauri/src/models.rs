use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum PolicyMode {
    Soft,
    Guard,
    Strict,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ThemeMode {
    Dark,
    Light,
    Auto,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum AccentColor {
    Ember,
    Moss,
    Steel,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum AppSource {
    StartMenu,
    Registry,
    ProgramFiles,
    Manual,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppEntry {
    pub id: String,
    pub name: String,
    pub executable_path: String,
    pub arguments: Option<String>,
    pub icon_data_url: Option<String>,
    pub group_id: String,
    pub pinned: bool,
    pub hidden: bool,
    pub launch_count: u64,
    pub last_launched_at: Option<i64>,
    pub source: AppSource,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppGroup {
    pub id: String,
    pub name: String,
    pub sort_order: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PolicyBlockEvent {
    pub process_name: String,
    pub timestamp: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PolicyStatus {
    pub mode: PolicyMode,
    pub brave_installed: bool,
    pub brave_path: Option<String>,
    pub watcher_running: bool,
    pub blocked_processes: Vec<String>,
    pub terminated_count: u64,
    pub recent_blocks: Vec<PolicyBlockEvent>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct YoutubeState {
    pub running: bool,
    pub current_url: Option<String>,
    pub profile_path: String,
    pub shields_enabled: bool,
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct AppSettings {
    pub theme: ThemeMode,
    pub accent: AccentColor,
    pub hotkey: String,
    pub launch_on_startup: bool,
    pub minimize_to_tray: bool,
    pub policy_mode: PolicyMode,
    pub blocked_browsers: Vec<String>,
    pub custom_brave_path: Option<String>,
    pub youtube_profile_path: String,
    pub youtube_shields: bool,
    pub youtube_width: u32,
    pub youtube_height: u32,
    pub ai_provider: String,
    pub ai_api_key: String,
    pub ai_model: String,
    pub auto_organize_desktop: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            theme: ThemeMode::Dark,
            accent: AccentColor::Ember,
            hotkey: "Alt+Space".to_string(),
            launch_on_startup: false,
            minimize_to_tray: true,
            policy_mode: PolicyMode::Guard,
            blocked_browsers: vec![
                "chrome.exe".into(),
                "msedge.exe".into(),
                "firefox.exe".into(),
                "opera.exe".into(),
                "vivaldi.exe".into(),
                "tor.exe".into(),
                "duckduckgo.exe".into(),
                "arc.exe".into(),
            ],
            custom_brave_path: None,
            youtube_profile_path: String::new(),
            youtube_shields: true,
            youtube_width: 1200,
            youtube_height: 760,
            ai_provider: "local".to_string(),
            ai_api_key: String::new(),
            ai_model: "gemini-2.5-flash".to_string(),
            auto_organize_desktop: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AddAppPayload {
    pub name: String,
    pub executable_path: String,
    pub arguments: Option<String>,
    pub group_id: String,
    pub icon_data_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateAppPayload {
    pub id: String,
    pub name: Option<String>,
    pub arguments: Option<String>,
    pub group_id: Option<String>,
    pub pinned: Option<bool>,
    pub hidden: Option<bool>,
    pub icon_data_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConfigExport {
    pub version: u32,
    pub groups: Vec<AppGroup>,
    pub apps: Vec<AppEntry>,
    pub settings: AppSettings,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BootShellStatus {
    pub enabled: bool,
    pub current_shell: Option<String>,
    pub restore_script_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemStats {
    pub cpu_percent: f32,
    pub memory_used_gb: f64,
    pub memory_total_gb: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DirEntryItem {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceRecord {
    pub id: String,
    pub name: String,
    pub root_path: String,
    pub open_files: Vec<String>,
    pub active_file: Option<String>,
    pub last_opened_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchMatch {
    pub line: usize,
    pub column: usize,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileSearchResult {
    pub path: String,
    pub relative_path: String,
    pub matches: Vec<SearchMatch>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiConversation {
    pub id: String,
    pub title: String,
    pub workspace_id: Option<String>,
    pub messages: Vec<AiChatMessage>,
    pub session_only: bool,
    pub created_at: i64,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VpnProfile {
    pub id: String,
    pub name: String,
    pub config: String,
    pub private_key: Option<String>,
    pub endpoint: String,
    pub active: bool,
    pub routing_mode: String,
    pub bytes_received: u64,
    pub bytes_sent: u64,
    pub last_handshake: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AdblockFilterList {
    pub id: String,
    pub name: String,
    pub url: String,
    pub enabled: bool,
    pub rules_count: u64,
    pub last_updated: Option<i64>,
    pub custom: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommandHistoryEntry {
    pub id: String,
    pub source: String,
    pub command: String,
    pub args: Vec<String>,
    pub cwd: String,
    pub result: String,
    pub output: Option<String>,
    pub error: Option<String>,
    pub timestamp: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QuickNote {
    pub id: String,
    pub content: String,
    pub pinned: bool,
    pub updated_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessInfo {
    pub pid: u32,
    pub name: String,
    pub memory_mb: f64,
    pub cpu_percent: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopItem {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub category: String,
    pub size_bytes: u64,
    pub modified_at: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopCategoryCount {
    pub category: String,
    pub count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopSummary {
    pub desktop_path: String,
    pub total_files: usize,
    pub total_dirs: usize,
    pub total_size_mb: f64,
    pub old_files_count: usize,
    pub duplicate_candidates: usize,
    pub can_undo: bool,
    pub categories: Vec<DesktopCategoryCount>,
    pub items: Vec<DesktopItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopMoveOp {
    pub from: String,
    pub to: String,
    pub category: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopOrganizeResult {
    pub moved_count: usize,
    pub skipped_count: usize,
    pub dry_run: bool,
    pub operations: Vec<DesktopMoveOp>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiChatMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiAssistantAction {
    pub kind: String,
    pub label: String,
    pub payload: String,
    #[serde(default)]
    pub safe: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiAssistantReply {
    pub message: String,
    pub provider_used: String,
    pub fallback_note: Option<String>,
    pub actions: Vec<AiAssistantAction>,
}
