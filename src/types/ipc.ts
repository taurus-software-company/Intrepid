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

export interface PolicyBlockEvent {
  processName: string;
  timestamp: number;
}

export interface PolicyStatus {
  mode: PolicyMode;
  braveInstalled: boolean;
  bravePath: string | null;
  watcherRunning: boolean;
  blockedProcesses: string[];
  terminatedCount: number;
  recentBlocks: PolicyBlockEvent[];
}

export interface YoutubeState {
  running: boolean;
  currentUrl: string | null;
  profilePath: string;
  shieldsEnabled: boolean;
  width: number;
  height: number;
}

export interface AppSettings {
  theme: ThemeMode;
  accent: AccentColor;
  hotkey: string;
  launchOnStartup: boolean;
  minimizeToTray: boolean;
  policyMode: PolicyMode;
  blockedBrowsers: string[];
  customBravePath: string | null;
  youtubeProfilePath: string;
  youtubeShields: boolean;
  youtubeWidth: number;
  youtubeHeight: number;
  aiProvider: string;
  aiApiKey: string;
  aiModel: string;
  autoOrganizeDesktop: boolean;
}

export interface AddAppPayload {
  name: string;
  executablePath: string;
  arguments: string | null;
  groupId: string;
  iconDataUrl: string | null;
}

export interface UpdateAppPayload {
  id: string;
  name?: string;
  arguments?: string;
  groupId?: string;
  pinned?: boolean;
  hidden?: boolean;
  iconDataUrl?: string;
}

export interface ConfigExport {
  version: number;
  groups: AppGroup[];
  apps: AppEntry[];
  settings: AppSettings;
}

export interface BootShellStatus {
  enabled: boolean;
  currentShell: string | null;
  restoreScriptPath: string | null;
}

export interface SystemStats {
  cpuPercent: number;
  memoryUsedGb: number;
  memoryTotalGb: number;
}

export interface QuickNote {
  id: string;
  content: string;
  pinned: boolean;
  updatedAt: number;
}

export interface ProcessInfo {
  pid: number;
  name: string;
  memoryMb: number;
  cpuPercent: number;
}

export interface DesktopItem {
  name: string;
  path: string;
  isDir: boolean;
  category: string;
  sizeBytes: number;
  modifiedAt: number | null;
}

export interface DesktopCategoryCount {
  category: string;
  count: number;
}

export interface DesktopSummary {
  desktopPath: string;
  totalFiles: number;
  totalDirs: number;
  totalSizeMb: number;
  oldFilesCount: number;
  duplicateCandidates: number;
  canUndo: boolean;
  categories: DesktopCategoryCount[];
  items: DesktopItem[];
}

export interface DesktopMoveOp {
  from: string;
  to: string;
  category: string;
}

export interface DesktopOrganizeResult {
  movedCount: number;
  skippedCount: number;
  dryRun: boolean;
  operations: DesktopMoveOp[];
}

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiAssistantAction {
  kind: string;
  label: string;
  payload: string;
  safe: boolean;
}

export interface AiAssistantReply {
  message: string;
  providerUsed: string;
  fallbackNote: string | null;
  actions: AiAssistantAction[];
}
