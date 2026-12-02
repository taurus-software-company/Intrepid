import { invoke } from "@tauri-apps/api/core";
import type {
  AppEntry,
  AppGroup,
  AppSettings,
  PolicyMode,
  PolicyStatus,
  YoutubeState,
} from "@/types/ipc";

export const api = {
  listApps: () => invoke<AppEntry[]>("list_apps"),
  listGroups: () => invoke<AppGroup[]>("list_groups"),
  discoverApps: () => invoke<AppEntry[]>("discover_apps"),
  launchApp: (appId: string) => invoke<void>("launch_app", { appId }),
  getPolicyStatus: () => invoke<PolicyStatus>("get_policy_status"),
  setPolicyMode: (mode: PolicyMode) => invoke<PolicyStatus>("set_policy_mode", { mode }),
  openYoutubePlayer: (url?: string) => invoke<YoutubeState>("open_youtube_player", { url: url ?? null }),
  getYoutubeState: () => invoke<YoutubeState>("get_youtube_state"),
  getSettings: () => invoke<AppSettings>("get_settings"),
  updateSettings: (settings: AppSettings) => invoke<AppSettings>("update_settings", { settings }),
};
