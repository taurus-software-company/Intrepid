import { invoke } from "@tauri-apps/api/core";
import type {
  AddAppPayload,
  AppEntry,
  AppGroup,
  AppSettings,
  BootShellStatus,
  ConfigExport,
  PolicyMode,
  PolicyStatus,
  SystemStats,
  UpdateAppPayload,
  YoutubeState,
} from "@/types/ipc";

export const api = {
  listApps: () => invoke<AppEntry[]>("list_apps"),
  listGroups: () => invoke<AppGroup[]>("list_groups"),
  discoverApps: () => invoke<AppEntry[]>("discover_apps"),
  extractMissingIcons: () => invoke<AppEntry[]>("extract_missing_icons"),
  launchApp: (appId: string) => invoke<void>("launch_app", { appId }),
  launchAppAdmin: (appId: string) => invoke<void>("launch_app_admin", { appId }),
  runSystemAction: (
    action: "lock" | "sleep" | "explorer" | "taskmgr" | "terminal" | "signout" | "restart"
  ) => invoke<void>("run_system_action", { action }),
  getBootShellStatus: () => invoke<BootShellStatus>("get_boot_shell_status"),
  setBootShell: (enabled: boolean) => invoke<BootShellStatus>("set_boot_shell", { enabled }),
  openPathInExplorer: (path?: string) =>
    invoke<void>("open_path_in_explorer", { path: path ?? null }),
  getSystemStats: () => invoke<SystemStats>("get_system_stats"),
  addManualApp: (payload: AddAppPayload) => invoke<AppEntry>("add_manual_app", { payload }),
  updateApp: (payload: UpdateAppPayload) => invoke<AppEntry>("update_app", { payload }),
  deleteApp: (appId: string) => invoke<void>("delete_app", { appId }),
  createGroup: (name: string) => invoke<AppGroup>("create_group", { name }),
  renameGroup: (id: string, name: string) => invoke<void>("rename_group", { id, name }),
  deleteGroup: (id: string) => invoke<void>("delete_group", { id }),
  revealInExplorer: (path: string) => invoke<void>("reveal_in_explorer", { path }),
  getPolicyStatus: () => invoke<PolicyStatus>("get_policy_status"),
  setPolicyMode: (mode: PolicyMode) => invoke<PolicyStatus>("set_policy_mode", { mode }),
  pausePolicy: () => invoke<PolicyStatus>("pause_policy"),
  setBraveAsDefault: () => invoke<void>("set_brave_as_default"),
  openUrlInBrave: (url: string) => invoke<void>("open_url_in_brave", { url }),
  openYoutubePlayer: (url?: string) =>
    invoke<YoutubeState>("open_youtube_player", { url: url ?? null }),
  closeYoutubePlayer: () => invoke<YoutubeState>("close_youtube_player"),
  getYoutubeState: () => invoke<YoutubeState>("get_youtube_state"),
  getSettings: () => invoke<AppSettings>("get_settings"),
  updateSettings: (settings: AppSettings) => invoke<AppSettings>("update_settings", { settings }),
  exportConfig: () => invoke<ConfigExport>("export_config"),
  importConfig: (config: ConfigExport) => invoke<void>("import_config", { config }),
};
