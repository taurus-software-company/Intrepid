export type PolicyMode = "soft" | "guard" | "strict";
export type ThemeMode = "dark" | "light" | "auto";
export type AccentColor = "ember" | "moss" | "steel";
export type ViewMode = "grid" | "list";

export interface AppEntry {
  id: string;
  name: string;
  executablePath: string;
  arguments: string | null;
  iconDataUrl: string | null;
  groupId: string;
  pinned: boolean;
  hidden: boolean;
  launchCount: number;
  lastLaunchedAt: number | null;
  source: "start_menu" | "registry" | "program_files" | "manual";
}

export interface AppGroup {
  id: string;
  name: string;
  sortOrder: number;
}

export interface PolicyStatus {
  mode: PolicyMode;
  braveInstalled: boolean;
  bravePath: string | null;
  watcherRunning: boolean;
  blockedProcesses: string[];
  terminatedCount: number;
}

export interface YoutubeState {
  running: boolean;
  currentUrl: string | null;
  profilePath: string;
  shieldsEnabled: boolean;
}

export interface AppSettings {
  theme: ThemeMode;
  accent: AccentColor;
  hotkey: string;
  launchOnStartup: boolean;
  minimizeToTray: boolean;
  policyMode: PolicyMode;
  blockedBrowsers: string[];
  youtubeProfilePath: string;
  youtubeShields: boolean;
}
