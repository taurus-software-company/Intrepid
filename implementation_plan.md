# Implementation Plan

## Types

Type additions live in `src/types/ipc.ts` (TS) and Rust module files with `serde` + `specta::Type` derives. Rust types generate matching TS bindings via tauri-specta.

### Milestone 3: IDE Types

```typescript
// src/types/ipc.ts additions
interface DirEntryItem {
  name: string;
  path: string;
  isDir: boolean;
  sizeBytes: number;
}

interface WorkspaceRecord {
  id: string;
  name: string;
  rootPath: string;
  openFiles: string[];
  activeFile: string | null;
  lastOpenedAt: number;
}

interface SearchMatch {
  line: number;
  column: number;
  text: string;
}

interface FileSearchResult {
  path: string;
  relativePath: string;
  matches: SearchMatch[];
}

interface GitChangedFile {
  path: string;
  status: string;
}

interface GitStatusSummary {
  isRepo: boolean;
  branch: string | null;
  files: GitChangedFile[];
}
```

Rust equivalents already exist in `src-tauri/src/ide/mod.rs` with `specta::Type` derives.

### Milestone 4: Terminal Types

```typescript
interface TerminalSession {
  id: string;
  workspaceId: string | null;
  pid: number;
  cols: number;
  rows: number;
  cwd: string;
  shell: string;
  createdAt: number;
}

interface TerminalOutput {
  sessionId: string;
  data: string;
  timestamp: number;
}

interface TerminalResize {
  sessionId: string;
  cols: number;
  rows: number;
}
```

### Milestone 5: AI Assistant Types

```typescript
interface AiProviderConfig {
  type: 'local' | 'openrouter' | 'custom';
  baseUrl: string;
  apiKey: string;
  model: string;
  models: AiModelInfo[];
}

interface AiModelInfo {
  id: string;
  name: string;
  contextLength: number;
  supportsTools: boolean;
  modality: string[];
  free: boolean;
}


### Milestone 6b: Productivity Catalog Types

```typescript
interface CatalogProvider {
  id: string;
  name: string;
  type: 'aitmpl' | 'opensourcealternative';
  enabled: boolean;
  config: Record<string, string>;
  lastSync: number | null;
  status: 'idle' | 'syncing' | 'error' | 'offline';
}

interface CatalogItem {
  id: string;
  providerId: string;
  type: 'agent' | 'command' | 'skill' | 'hook' | 'mcp' | 'setting' | 'loop' | 'mod' | 'alternative';
  name: string;
  description: string;
  category: string;
  tags: string[];
  author: string;
  downloads: number;
  stars?: number;
  license?: string;
  repoUrl?: string;
  installCommand: string;
  sourceUrl: string;
  verified: boolean;
  securityGateRequired: boolean;
}

interface CatalogDetail {
  item: CatalogItem;
  fullContent: string;
  installCommand: string;
  files: CatalogFile[];
  dependencies: string[];
  readme: string;
}

interface CatalogFile {
  path: string;
  content: string;
  executable: boolean;
}

interface CatalogSyncResult {
  providerId: string;
  itemsAdded: number;
  itemsUpdated: number;
  itemsRemoved: number;
  error?: string;
}
```

### Milestone 7: Brave Utilities Types

```typescript
interface VpnProfile {
  id: string;
  name: string;
  endpoint: string;
  active: boolean;
  routingMode: 'system' | 'proxy';
  bytesReceived: number;
  bytesSent: number;
  lastHandshake: number | null;
}

interface VpnStatus {
  connected: boolean;
  profileId: string | null;
  endpoint: string | null;
  handshakeTime: number | null;
  bytesReceived: number;
  bytesSent: number;
  routingMode: 'system' | 'proxy';
}

interface AdblockFilterList {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  rulesCount: number;
  lastUpdated: number | null;
  custom: boolean;
}

interface AdblockStats {
  requestsBlocked: number;
  cosmeticRulesApplied: number;
  filterLists: AdblockFilterList[];
}

interface HttpsGuardResult {
  originalUrl: string;
  finalUrl: string;
  upgraded: boolean;
  blocked: boolean;
  error?: string;
}

interface TorConfig {
  enabled: boolean;
  socksPort: number;
  running: boolean;
}

interface FingerprintNoiseConfig {
  enabled: boolean;
}

interface SessionStorageConfig {
  assistantConversation: 'persistent' | 'session-only';
  catalogCache: 'persistent' | 'clear-on-exit';
}
```

### Milestone 8: Intrepid Flows Types

```typescript
type FlowTriggerType = 'hotkey' | 'schedule' | 'app_event' | 'file_event' | 'command' | 'ai_event' | 'webhook';

type FlowActionType = 'launch_app' | 'run_terminal' | 'write_file' | 'append_file' | 'open_url' | 'notify' | 'ai_prompt' | 'catalog_install' | 'delay' | 'set_variable';

interface FlowTrigger {
  type: FlowTriggerType;

## Files

### New Files

#### Milestone 3: IDE

| File | Purpose |
|------|---------|
| `src/features/ide/IdeView.tsx` | Main IDE shell: file explorer + Monaco + terminal panel + assistant dock |
| `src/features/ide/FileExplorer.tsx` | Lazy file tree; Rust `list_directory`/`read_file`/`write_file`/`create_file`/`create_directory`/`rename`/`delete` |
| `src/features/ide/MonacoEditor.tsx` | Monaco wrapper with Intrepid theme generated from CSS tokens |

#### Milestone 4: Terminal

| File | Purpose |
|------|---------|
| `src-tauri/src/terminal/pty_manager.rs` | PTY lifecycle via `portable-pty`; session spawn/write/resize/kill |
| `src-tauri/src/terminal/commands.rs` | Tauri commands: `spawn_terminal`, `write_terminal`, `resize_terminal`, `kill_terminal` |
| `src-tauri/src/terminal/events.rs` | PTY output streaming via Tauri `Channel` with 16ms batching |
| `src/features/terminal/TerminalView.tsx` | xterm.js terminal (WebGL + DOM fallback) with fit/search/web-links/ligatures addons |
| `src/features/terminal/TerminalTabs.tsx` | Multi-session tab management; PTY generation IDs guard stale output |

#### Milestone 5: AI Assistant

| File | Purpose |
|------|---------|
| `src-tauri/src/ai/provider.rs` | `Provider` trait: `chat_stream`, `list_models`; provider registry |
| `src-tauri/src/ai/local.rs` | Ollama / llama.cpp / LM Studio client (OpenAI-compatible SSE) |
| `src-tauri/src/ai/openrouter.rs` | OpenRouter API client with streaming; model catalog caching |
| `src-tauri/src/ai/custom.rs` | Custom OpenAI-compatible endpoint client |
| `src-tauri/src/ai/stream.rs` | SSE handler; incremental token emission via Tauri events |
| `src-tauri/src/ai/tools.rs` | Tool registry; approval flow (`Allow once/session/deny`); execution |
| `src-tauri/src/ai/conversations.rs` | Conversation persistence in SQLite; export as JSON |
| `src/features/assistant/AiPanel.tsx` | Compact assistant panel; hairline-separated messages; inline tool-call cards |
| `src/features/assistant/ModelSelector.tsx` | Model picker with context length/modality/tool-support metadata |

#### Milestone 6a: Core Tools

| File | Purpose |
|------|---------|
| `src-tauri/src/tools/clipboard.rs` | Clipboard history commands (`list_entries`/`pin_entry`/`delete_entry`/`clear_all`) |
| `src-tauri/src/tools/snippets.rs` | Snippet CRUD with variable substitution |
| `src-tauri/src/tools/tokens.rs` | Design-token viewer; exposes `tokens.css` values |
| `src-tauri/src/tools/processes.rs` | Read-only process inspector with browser-process flag |
| `src-tauri/src/tools/history.rs` | Command-history audit trail (`user`/`ai`/`flow`/`catalog` sources) |
| `src/features/tools/ClipboardPanel.tsx` | Clipboard history UI (`Ctrl+Shift+V`) |
| `src/features/tools/SnippetManager.tsx` | Snippet CRUD with variable support |
| `src/features/tools/DesignTokensViewer.tsx` | Token browser with copy (CSS/JSON/Tailwind) actions |
| `src/features/tools/ProcessInspector.tsx` | Read-only process list; highlight browser watchlist entries |

#### Milestone 6b: Productivity Catalog

| File | Purpose |
|------|---------|
| `src-tauri/src/catalog/provider.rs` | `CatalogProvider` trait: `search`/`get_detail`/`sync` |
| `src-tauri/src/catalog/aitmpl.rs` | aitmpl.com JSON client; `version.json` sha256 polling; SQLite cache |
| `src-tauri/src/catalog/osa.rs` | OpenSourceAlternative.to feed parser; optional HTML adapter |
| `src-tauri/src/catalog/cache.rs` | Cache tables; TTL management; offline support |
| `src-tauri/src/catalog/security.rs` | Security gate for hooks/MCPs/mods (`requires_gate`/`verify_review`) |
| `src/features/catalog/CatalogPanel.tsx` | Search; filter by type/category; grouped results; detail pane |
| `src/features/catalog/CatalogDetailPane.tsx` | Full content; install command; license badge |
| `src/features/catalog/InstallGate.tsx` | Review gate for risky component types |
| `src/features/catalog/SuggestionBanner.tsx` | Context-aware workspace suggestions |

#### Milestone 7: Brave Utilities

| File | Purpose |
|------|---------|
| `src-tauri/src/vpn/wireguard.rs` | WireGuard tunnel lifecycle (`boringtun`/`wireguard-rs`) |
| `src-tauri/src/vpn/profile.rs` | Config parsing/validation; private key in OS keyring |
| `src-tauri/src/vpn/proxy.rs` | wireproxy SOCKS5 proxy for proxy-only routing |
| `src-tauri/src/vpn/commands.rs` | VPN Tauri commands (`vpn_connect`/`disconnect`/`status`/`import_profile`) |
| `src-tauri/src/youtube/adblock/engine.rs` | `adblock-rust` wrapper: request filter / response rewrite |
| `src-tauri/src/youtube/adblock/proxy.rs` | SOCKS5 proxy with filter hooks for Brave player |
| `src-tauri/src/youtube/adblock/filters.rs` | Filter-list management (EasyList, EasyPrivacy, custom, YouTube cosmetic) |
| `src-tauri/src/youtube/adblock/commands.rs` | Adblock Tauri commands |
| `src-tauri/src/policy/https_guard.rs` | `HttpsGuard`: enforce HTTPS on catalog/AI URLs |
| `src-tauri/src/privacy/fingerprint_noise.rs` | Farbling-pattern noise injection for markdown/web previews |
| `src-tauri/src/privacy/tor.rs` | Tor SOCKS5 detection and config |
| `src/features/vpn/VpnPanel.tsx` | Profiles / Status / Routing tabs |
| `src/features/vpn/VpnStatusChip.tsx` | Status indicator next to browser-policy chip |
| `src/features/player/FilterStatus.tsx` | Adblock stats segment in NowPlaying strip |
| `src/features/privacy/PrivacySettings.tsx` | Fingerprint noise / Tor / session-only toggles |

#### Milestone 8: Intrepid Flows

| File | Purpose |
|------|---------|
| `src-tauri/src/flows/model.rs` | `Flow`, `Trigger`, `Action`, `FlowContext` types |
| `src-tauri/src/flows/engine.rs` | Scheduler, trigger dispatcher, action executor; dry-run mode |
| `src-tauri/src/flows/triggers/hotkey.rs` | Global hotkey trigger |
| `src-tauri/src/flows/triggers/schedule.rs` | Cron/interval trigger (`croner`) |
| `src-tauri/src/flows/triggers/app_event.rs` | App launch/close/focus trigger |
| `src-tauri/src/flows/triggers/file_event.rs` | File watcher trigger (`notify` crate) |
| `src-tauri/src/flows/triggers/command.rs` | Command-bar trigger |
| `src-tauri/src/flows/triggers/ai_event.rs` | AI event trigger |
| `src-tauri/src/flows/triggers/webhook.rs` | Local-only HTTP webhook trigger (`127.0.0.1`, bearer token) |
| `src-tauri/src/flows/actions/launch.rs` | `launch_app` action |
| `src-tauri/src/flows/actions/terminal.rs` | `run_terminal` action (approval-gated) |
| `src-tauri/src/flows/actions/fs.rs` | `write_file`/`append_file` actions (workspace-scoped) |
| `src-tauri/src/flows/actions/url.rs` | `open_url` action (`HttpsGuard` + browser policy) |
| `src-tauri/src/flows/actions/notify.rs` | Native OS notification action |
| `src-tauri/src/flows/actions/ai.rs` | `ai_prompt` action (restricted tool scope) |
| `src-tauri/src/flows/actions/catalog.rs` | `catalog_install` action (terminal hand-off) |
| `src-tauri/src/flows/actions/delay.rs` | `delay` action |
| `src-tauri/src/flows/actions/variable.rs` | `set_variable` action |
| `src-tauri/src/flows/store.rs` | Load/save/watch flow TOML files (`~/.config/intrepid/flows/`) |
| `src-tauri/src/flows/commands.rs` | Flow Tauri commands (`list_flows`/`get_flow`/`save_flow`/`delete_flow`/`run_flow`/`dry_run_flow`/`pause_all_flows`/`resume_all_flows`/`get_flow_log`) |
| `src/features/flows/FlowList.tsx` | Dense table view with status chips |
| `src/features/flows/FlowEditor.tsx` | Two-pane: Monaco TOML editor + step timeline |
| `src/features/flows/FlowTimeline.tsx` | Read-only step summary generated from Monaco content |
| `src/features/flows/FlowTestPanel.tsx` | Dry-run validation panel |
| `src/features/flows/FlowTemplates.tsx` | Template library (read-only until saved) |
| `src/features/flows/FlowStatusChip.tsx` | Status bar indicator with pause-all toggle |
| `src/features/flows/index.ts` | Feature barrel exports |
| `assets/flow-templates/save-and-typecheck.flow` | Template: tsc on .ts change |
| `assets/flow-templates/morning-work.flow` | Template: daily work launch |
| `assets/flow-templates/ai-done-log.flow` | Template: log AI task completions |


### Modified Files

| File | Changes |
|------|---------|
| `src-tauri/src/lib.rs` | Register all new modules, commands, state; extend `AppState` |
| `src-tauri/src/main.rs` | No changes (entry point) |
| `src-tauri/src/models.rs` | Add all new type definitions for IPC |
| `src-tauri/src/error.rs` | Add error variants for new modules (none needed; existing `AppError` covers all) |
| `src-tauri/src/security.rs` | Extend path validation for IDE workspaces; add command-validation helper |
| `src-tauri/src/storage/mod.rs` | Add tables for conversations, catalog cache, flow metadata, VPN profiles, adblock filters, command history |
| `src-tauri/src/platform/mod.rs` | Add `PlatformProvider` methods for terminal, VPN, Tor detection |
| `src-tauri/src/platform/windows.rs` | Implement Windows-specific terminal, VPN, Tor methods |
| `src-tauri/src/launcher/mod.rs` | No changes |
| `src-tauri/src/discovery/mod.rs` | No changes |
| `src-tauri/src/policy/mod.rs` | Add `HttpsGuard` integration; per-app link policy evaluation |
| `src-tauri/src/youtube/mod.rs` | Integrate adblock proxy into player launch (`--proxy-server`) |
| `src-tauri/src/assistant/mod.rs` | Replace local planner with provider abstraction |
| `src-tauri/src/ide/mod.rs` | Export new submodules; add Tauri commands |
| `src-tauri/src/ide/files.rs` | Add notify-based file watcher for workspace |
| `src-tauri/src/ide/workspace.rs` | Persist open files, cursor positions, layout in SQLite |
| `src-tauri/src/ide/search.rs` | Add cancellation token support (already present) |
| `src-tauri/src/ide/git.rs` | No changes |
| `src-tauri/src/ide/lsp.rs` | Complete LSP bridge implementation (spawn/stop/get_diagnostics/get_completions/goto_definition) |
| `src/App.tsx` | Integrate IDE, Terminal, Assistant, Catalog, VPN, Flows features into shell |
| `src/main.tsx` | No changes |
| `src/styles/tokens.css` | Add any missing tokens for new components |
| `src/styles/global.css` | Add global styles for new UI patterns |
| `src/features/library/LibraryView.tsx` | Add per-app link policy UI |
| `src/features/search/CommandBar.tsx` | Add flow commands, catalog search |
| `src/features/settings/SettingsDrawer.tsx` | Add all new settings sections |
| `src/features/player/NowPlayingStrip.tsx` | Add filter status segment |
| `src/features/policy/PolicyChip.tsx` | Add VPN status display |
| `src/features/assistant/AiHelperDrawer.tsx` | Replace with new `AiPanel` |
| `src/features/notes/NotesDrawer.tsx` | Integrate with new notes system |
| `src/features/system/ProcessManagerModal.tsx` | Use new process inspector |
| `src/lib/ipc.ts` | Add all new Tauri command bindings |
| `src/types/ipc.ts` | Add all new TypeScript interfaces |
| `src/ui/Button.tsx` | Ensure design token compliance (no changes needed) |
| `src/ui/Chip.tsx` | Ensure design token compliance (no changes needed) |
| `src/ui/Titlebar.tsx` | Add VPN chip, flows chip |
| `package.json` | Add dependencies: `@xterm/xterm`, `@xterm/addon-fit`, `@xterm/addon-search`, `@xterm/addon-web-links`, `@xterm/addon-ligatures`, `@monaco-editor/react`, `lucide-react` |
| `src-tauri/Cargo.toml` | Add Rust dependencies: `notify`, `portable-pty`, `reqwest`, `tokio-stream`, `futures`, `croner`, `toml`, `wireguard-rs`/`boringtun`, `keyring`, `adblock`, `socks`, `native-tls`, `tauri-specta` |
| `README.md` | Document setup, build, architecture, threat model, honesty notes |
| `.github/workflows/build.yml` | CI pipeline for Tauri build |

| `src/features/privacy/index.ts` | Feature barrel exports |

| `src/features/catalog/index.ts` | Feature barrel exports |

| `src/features/tools/CommandHistory.tsx` | Searchable audit trail |
| `src/features/tools/index.ts` | Feature barrel exports |

| `src/features/assistant/ToolApproval.tsx` | Approval prompt showing exact operation, target path/command |
| `src/features/assistant/ConversationList.tsx` | Sidebar with conversation history; session-only toggle |
| `src/features/assistant/index.ts` | Feature barrel exports |

| `src/features/terminal/hooks/useTerminal.ts` | Terminal session hook; subscribes to PTY output events |
| `src/features/terminal/index.ts` | Feature barrel exports |

| `src/features/ide/SearchPanel.tsx` | Full-text workspace search with cancellation; results grouped by file |
| `src/features/ide/GitPanel.tsx` | Git status, branch, inline diff (read-only via `git_status`/`git_diff`) |
| `src/features/ide/WorkspaceTabs.tsx` | Multi-workspace tab management; persists open files/cursors/layout |
| `src/features/ide/CommandPalette.tsx` | IDE-specific command palette |
| `src/features/ide/index.ts` | Feature barrel exports |
| `src/styles/ide-theme.css` | Monaco theme derived from design-token CSS variables |

  config: Record<string, unknown>;
}

interface FlowAction {
  type: FlowActionType;
  config: Record<string, unknown>;
  requiresApproval: boolean;
  allowListed?: boolean;
}

interface Flow {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  dryRun: boolean;
  trigger: FlowTrigger;
  actions: FlowAction[];
  variables: Record<string, string>;
  createdAt: number;
  updatedAt: number;
  lastRunAt: number | null;
  lastRunStatus: 'success' | 'error' | 'running' | null;

## Functions

### Milestone 3: IDE Functions

| Function | File | Purpose |
|----------|------|---------|
| `ide::files::list_directory` | `files.rs` | List directory contents with path validation |
| `ide::files::read_file` | `files.rs` | Read file with 4MB limit |
| `ide::files::write_file` | `files.rs` | Write file with parent creation |
| `ide::files::create_file` | `files.rs` | Create empty file |
| `ide::files::create_directory` | `files.rs` | Create directory |
| `ide::files::rename_path` | `files.rs` | Rename/move with validation |
| `ide::files::delete_path` | `files.rs` | Delete file or directory |
| `ide::files::watch_workspace` | `files.rs` | Start `notify` watcher for workspace |
| `ide::workspace::register_root` | `workspace.rs` | Register workspace root |
| `ide::workspace::get_workspace` | `workspace.rs` | Get workspace record |
| `ide::workspace::save_workspace_state` | `workspace.rs` | Persist open files, cursors, layout |
| `ide::workspace::load_workspace_state` | `workspace.rs` | Restore workspace state |
| `ide::search::search_workspace` | `search.rs` | Full-text search with cancellation |
| `ide::git::git_status` | `git.rs` | Get git status summary |
| `ide::git::git_diff` | `git.rs` | Get file diff |
| `ide::lsp::start_server` | `lsp.rs` | Spawn language server per workspace/language |
| `ide::lsp::stop_server` | `lsp.rs` | Stop language server |
| `ide::lsp::get_diagnostics` | `lsp.rs` | Get diagnostics for file |
| `ide::lsp::get_completions` | `lsp.rs` | Get completions at position |
| `ide::lsp::goto_definition` | `lsp.rs` | Go to definition |

### Milestone 4: Terminal Functions

| Function | File | Purpose |
|----------|------|---------|
| `terminal::pty_manager::spawn_terminal` | `pty_manager.rs` | Create PTY session with shell |
| `terminal::pty_manager::write_terminal` | `pty_manager.rs` | Write to PTY stdin |
| `terminal::pty_manager::resize_terminal` | `pty_manager.rs` | Resize PTY |
| `terminal::pty_manager::kill_terminal` | `pty_manager.rs` | Terminate PTY session |
| `terminal::pty_manager::get_sessions` | `pty_manager.rs` | List active sessions |
| `terminal::commands::spawn_terminal` | `commands.rs` | Tauri command wrapper |
| `terminal::commands::write_terminal` | `commands.rs` | Tauri command wrapper |
| `terminal::commands::resize_terminal` | `commands.rs` | Tauri command wrapper |
| `terminal::commands::kill_terminal` | `commands.rs` | Tauri command wrapper |
| `terminal::events::stream_output` | `events.rs` | Stream PTY output via Channel |

### Milestone 5: AI Assistant Functions

| Function | File | Purpose |
|----------|------|---------|
| `ai::provider::Provider::chat_stream` | `provider.rs` | Streaming chat completion |
| `ai::provider::Provider::list_models` | `provider.rs` | Fetch available models |
| `ai::local::OllamaProvider::chat_stream` | `local.rs` | Ollama streaming |

### Milestone 6b: Productivity Catalog Functions

| Function | File | Purpose |
|----------|------|---------|
| `catalog::provider::CatalogProvider::search` | `provider.rs` | Search catalog items |
| `catalog::provider::CatalogProvider::get_detail` | `provider.rs` | Get item detail |
| `catalog::provider::CatalogProvider::sync` | `provider.rs` | Sync provider data |
| `catalog::aitmpl::AitmplProvider::sync` | `aitmpl.rs` | Poll version, fetch catalog |
| `catalog::aitmpl::AitmplProvider::get_detail` | `aitmpl.rs` | Fetch component content |
| `catalog::osa::OsaProvider::search` | `osa.rs` | Parse feed/search |
| `catalog::cache::upsert_items` | `cache.rs` | Cache catalog items |
| `catalog::cache::get_cached_items` | `cache.rs` | Retrieve cached items |
| `catalog::security::requires_gate` | `security.rs` | Check if component needs review gate |
| `catalog::security::verify_review` | `security.rs` | Mark component as reviewed |

### Milestone 7: Brave Utilities Functions

| Function | File | Purpose |
|----------|------|---------|
| `vpn::wireguard::connect` | `wireguard.rs` | Establish WireGuard tunnel |
| `vpn::wireguard::disconnect` | `wireguard.rs` | Close tunnel |
| `vpn::wireguard::status` | `wireguard.rs` | Get tunnel status |
| `vpn::profile::import_profile` | `profile.rs` | Parse and validate `.conf` |
| `vpn::profile::save_profile` | `profile.rs` | Store profile (key in keyring) |
| `vpn::proxy::start_proxy` | `proxy.rs` | Start wireproxy SOCKS5 |
| `vpn::proxy::stop_proxy` | `proxy.rs` | Stop wireproxy |
| `youtube::adblock::engine::filter_request` | `engine.rs` | Filter HTTP request |
| `youtube::adblock::engine::rewrite_response` | `engine.rs` | Apply cosmetic filters |
| `youtube::adblock::proxy::run_proxy` | `proxy.rs` | Run SOCKS5 proxy with filters |
| `youtube::adblock::filters::load_lists` | `filters.rs` | Download/parse filter lists |
| `policy::https_guard::guard` | `https_guard.rs` | Enforce HTTPS on URLs |
| `privacy::fingerprint_noise::inject_script` | `fingerprint_noise.rs` | Generate noise injection script |
| `privacy::tor::detect_tor` | `tor.rs` | Check if Tor is running |
| `privacy::tor::get_socks_port` | `tor.rs` | Get Tor SOCKS port |

### Milestone 8: Intrepid Flows Functions

| Function | File | Purpose |
|----------|------|---------|
| `flows::engine::run_flow` | `engine.rs` | Execute flow with context |
| `flows::engine::dry_run_flow` | `engine.rs` | Validate flow without execution |
| `flows::engine::pause_all` | `engine.rs` | Global pause toggle |
| `flows::engine::resume_all` | `engine.rs` | Global resume toggle |
| `flows::triggers::hotkey::register` | `hotkey.rs` | Register global hotkey trigger |
| `flows::triggers::schedule::spawn` | `schedule.rs` | Spawn cron scheduler |
| `flows::triggers::app_event::watch` | `app_event.rs` | Watch app lifecycle events |
| `flows::triggers::file_event::watch` | `file_event.rs` | Watch file events via `notify` |
| `flows::triggers::command::register` | `command.rs` | Register command trigger |
| `flows::triggers::ai_event::subscribe` | `ai_event.rs` | Subscribe to AI events |
| `flows::triggers::webhook::start` | `webhook.rs` | Start local HTTP server |
| `flows::actions::launch::execute` | `launch.rs` | Launch app by ID |
| `flows::actions::terminal::execute` | `terminal.rs` | Send command to terminal (approval) |
| `flows::actions::fs::write_file` | `fs.rs` | Write file in workspace |
| `flows::actions::fs::append_file` | `fs.rs` | Append to file in workspace |
| `flows::actions::url::execute` | `url.rs` | Open URL with guards |
| `flows::actions::notify::execute` | `notify.rs` | Send OS notification |
| `flows::actions::ai::execute` | `ai.rs` | Prompt AI with restricted tools |
| `flows::actions::catalog::execute` | `catalog.rs` | Produce catalog install command |
| `flows::actions::delay::execute` | `delay.rs` | Delay action |
| `flows::actions::variable::execute` | `variable.rs` | Set variable action |
| `flows::store::load_flows` | `store.rs` | Load all flow files |
| `flows::store::save_flow` | `store.rs` | Save flow to file |
| `flows::store::delete_flow` | `store.rs` | Delete flow file |
| `flows::store::watch_flows` | `store.rs` | Watch for file changes |
| `flows::commands::list_flows` | `commands.rs` | List flows |
| `flows::commands::get_flow` | `commands.rs` | Get flow detail |
| `flows::commands::save_flow` | `commands.rs` | Save flow |
| `flows::commands::delete_flow` | `commands.rs` | Delete flow |
| `flows::commands::run_flow` | `commands.rs` | Execute flow |
| `flows::commands::dry_run_flow` | `commands.rs` | Dry-run flow |
| `flows::commands::pause_all_flows` | `commands.rs` | Pause all flows |
| `flows::commands::resume_all_flows` | `commands.rs` | Resume all flows |
| `flows::commands::get_flow_log` | `commands.rs` | Get flow execution log |

| `ai::local::LlamaCppProvider::chat_stream` | `local.rs` | llama.cpp streaming |
| `ai::openrouter::OpenRouterProvider::chat_stream` | `openrouter.rs` | OpenRouter streaming |
| `ai::openrouter::OpenRouterProvider::list_models` | `openrouter.rs` | OpenRouter models |
| `ai::custom::CustomProvider::chat_stream` | `custom.rs` | Custom endpoint streaming |
| `ai::stream::handle_stream` | `stream.rs` | Process SSE, emit tokens to UI |

## Classes

### Milestone 3: IDE Classes

| Class | File | Key Methods | Inheritance |
|-------|------|-------------|-------------|
| `WorkspaceManager` | `workspace.rs` | `register_root`, `roots_snapshot`, `save_state`, `load_state` | - |
| `LspManager` | `lsp.rs` | `start_server`, `stop_server`, `get_diagnostics`, `get_completions` | - |
| `LspClient` | `lsp.rs` | `initialize`, `request`, `notify`, `shutdown` | - |

### Milestone 4: Terminal Classes

| Class | File | Key Methods | Inheritance |
|-------|------|-------------|-------------|
| `PtyManager` | `pty_manager.rs` | `spawn`, `write`, `resize`, `kill`, `get_sessions` | - |
| `TerminalSession` | `pty_manager.rs` | `id`, `pid`, `cols`, `rows`, `writer`, `reader` | - |

### Milestone 5: AI Assistant Classes

| Class | File | Key Methods | Inheritance |
|-------|------|-------------|-------------|
| `Provider` (trait) | `provider.rs` | `chat_stream`, `list_models` | - |
| `OllamaProvider` | `local.rs` | Implements `Provider` | Provider |
| `LlamaCppProvider` | `local.rs` | Implements `Provider` | Provider |
| `OpenRouterProvider` | `openrouter.rs` | Implements `Provider` | Provider |
| `CustomProvider` | `custom.rs` | Implements `Provider` | Provider |
| `ToolRegistry` | `tools.rs` | `register`, `execute`, `request_approval` | - |
| `ConversationStore` | `conversations.rs` | `save`, `load`, `list`, `delete` | - |

### Milestone 6a: Core Tools Classes

| Class | File | Key Methods | Inheritance |
|-------|------|-------------|-------------|
| `ClipboardManager` | `clipboard.rs` | `list`, `pin`, `delete`, `clear` | - |
| `SnippetManager` | `snippets.rs` | `list`, `create`, `update`, `delete` | - |
| `ProcessInspector` | `processes.rs` | `list`, `is_browser` | - |

### Milestone 6b: Productivity Catalog Classes

| Class | File | Key Methods | Inheritance |
|-------|------|-------------|-------------|
| `CatalogProvider` (trait) | `provider.rs` | `search`, `get_detail`, `sync` | - |
| `AitmplProvider` | `aitmpl.rs` | Implements `CatalogProvider` | CatalogProvider |
| `OsaProvider` | `osa.rs` | Implements `CatalogProvider` | CatalogProvider |
| `CatalogCache` | `cache.rs` | `upsert`, `get`, `cleanup_ttl` | - |

### Milestone 7: Brave Utilities Classes

| Class | File | Key Methods | Inheritance |

## Dependencies

### Frontend (`package.json`)

```json
{
  "dependencies": {
    "@tauri-apps/api": "^2.2.0",
    "@tauri-apps/plugin-dialog": "^2.2.0",
    "@tauri-apps/plugin-global-shortcut": "^2.2.0",
    "@tauri-apps/plugin-opener": "^2.2.0",
    "@monaco-editor/react": "^4.7.0",
    "@xterm/xterm": "^5.5.0",
    "@xterm/addon-fit": "^0.10.0",
    "@xterm/addon-search": "^0.16.0",
    "@xterm/addon-web-links": "^0.11.0",
    "@xterm/addon-ligatures": "^0.10.0",
    "lucide-react": "^0.469.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2.2.0",
    "@types/node": "^22.0.0",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    "typescript": "^5.7.2",
    "vite": "^6.0.6"

## Testing

### Unit Tests (Rust)

- `src-tauri/src/security.rs` tests: `validate_path` allows files inside workspace, rejects traversal and outside paths (already present; extend for workspace roots).
- `src-tauri/src/flows/store.rs`: TOML parse/serialize round-trip; flow validation.
- `src-tauri/src/policy/https_guard.rs`: HTTP→HTTPS upgrade, block on HTTPS failure, passthrough for valid HTTPS.
- `src-tauri/src/youtube/adblock/filters.rs`: filter-list parsing, cosmetic rule matching.
- `src-tauri/src/vpn/profile.rs`: WireGuard config validation, private-key handling.

### Integration Tests

- Tauri command round-trips for IDE file ops (write then read within workspace; reject traversal).
- PTY spawn/write/resize/kill lifecycle.
- AI provider streaming (mock SSE endpoint); tool approval flow.
- Catalog sync (mock `version.json` + `catalog.json`); offline cache read.
- Flow engine dry-run vs. run with approval gates.

### Frontend Tests

- `node scripts/validate-tokens.mjs src/` passes (no hard-coded colors/font sizes/radii).
- React component rendering for each new feature panel (vitest + React Testing Library).
- Design-token compliance: all interactive elements have visible focus states; WCAG AA contrast.

### Validation Strategies

- Path validation: every file command rejects `..` traversal and paths outside registered workspace roots.
- Process spawn: explicit argument vector; no shell string concatenation.
- Tauri capabilities: minimal permissions in `src-tauri/capabilities/*.json`; no `"permissions": ["*"]`.

## Documentation

### Required Before Each Milestone

- `README.md` documents: setup, build (`npm run tauri`, `cargo tauri build`), architecture notes, threat model for AI tool permissions and catalog-sourced commands, and honesty notes for VPN, YouTube ad blocking, Tor, and flow execution.

- Honesty notes (must appear in the README, sourced from `references/security-model.md`):
  - **VPN**: no server fleet, does not replace a paid VPN service; free public nodes vary in speed and reliability; no kill switch unless user opts in explicitly.
  - **YouTube**: ad blocking is `adblock-rust` + Brave Shields, not a Premium bypass; does not forge credentials.
  - **Tor**: Tor routing is a proxy, not Tor Browser; repeat Brave's own caveat.
  - **Fingerprinting noise**: opt-in and may break site functionality; a port of Brave's Farbling pattern, not a guarantee of anonymity.
  - **AI tool calls**: every write, spawn, and URL requires approval and passes through validation; AI never silently changes browser policy or VPN state.
  - **Catalog**: produces commands only; never executes catalog-sourced code; installs of hooks, MCP servers, and mods require explicit review.
  - **Flows**: a flow is code; never auto-enabled on import; `run_terminal` and `write_file` are gated; webhooks are local-only and off by default; AI cannot save, enable, or run a flow without user acting in the UI.

- Threat model section names every approval gate and every known limitation.

- Emergency disable procedure for Strict browser policy is documented (restore script + one-click rollback + documented emergency-disable method).

### Validation Before Milestone Commit

- Run `node scripts/validate-tokens.mjs src/` — must exit 0 (no hard-coded hex colors, raw pixel font sizes, or raw pixel border radii outside `var(--…)` tokens).
- Run `python scripts/check-milestone-deps.py --current <N>` — all dependencies must be satisfied (exit 0).
- Read `references/readiness-checklist.md` and confirm every item is met.

## Hand Off for Implementation

Once the plan document is saved, present a concise summary to the user and ask whether to proceed with the implementation. Reference the plan document so it can be consulted during implementation (e.g. "Refer to @implementation_plan.md for a complete breakdown"). Do not begin implementing until the user explicitly confirms.

- AI and flows share the same command layer; no bypass for tool/flow actions.

  }
}
```

### Rust (`src-tauri/Cargo.toml`)

```toml
[dependencies]
tauri = { version = "2", features = ["tray-icon", "macros", "global-shortcut", "dialog", "opener", "single-instance", "cli"] }
tauri-plugin-dialog = "2"
tauri-plugin-global-shortcut = "2"
tauri-plugin-opener = "2"
tauri-plugin-single-instance = "2"
tauri-specta = "0.9"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1"
tokio = { version = "1", features = ["full"] }
rusqlite = { version = "0.32", features = ["bundled"] }
thiserror = "2"
sysinfo = "0.33"
url = "2"
uuid = { version = "1", features = ["v4", "serde", "v7"] }
winreg = "0.52"
ignore = "0.12"

# Milestone 3: IDE
notify = { version = "6", features = ["tokio"] }

# Milestone 4: Terminal
portable-pty = "0.8"

# Milestone 5: AI
reqwest = { version = "0.12", features = ["json", "stream", "rustls-tls"] }
tokio-stream = "0.1"
futures = "0.3"

# Milestone 6b: Catalog + Milestone 8: Flows
croner = "0.1"
toml = "0.8"

# Milestone 7: Brave Utilities
wireguard-rs = "0.2"
boringtun = "0.3"
keyring = "0.10"
adblock = "0.5"
socks = "0.4"
native-tls = "0.2"

[target.'cfg(windows)'.dependencies]
winreg = "0.52"
```

|-------|------|-------------|-------------|
| `WireGuardClient` | `wireguard.rs` | `connect`, `disconnect`, `status` | - |
| `VpnProfileManager` | `profile.rs` | `import`, `save`, `get_active` | - |
| `AdblockEngine` | `engine.rs` | `filter`, `rewrite` | - |
| `AdblockProxy` | `proxy.rs` | `run`, `stop` | - |
| `HttpsGuard` | `https_guard.rs` | `guard` | - |

### Milestone 8: Intrepid Flows Classes

| Class | File | Key Methods | Inheritance |
|-------|------|-------------|-------------|
| `FlowEngine` | `engine.rs` | `run`, `dry_run`, `pause_all`, `resume_all` | - |
| `Trigger` (trait) | `triggers/*.rs` | `register`, `unregister`, `dispatch` | - |
| `Action` (trait) | `actions/*.rs` | `execute`, `validate`, `requires_approval` | - |
| `FlowStore` | `store.rs` | `load`, `save`, `delete`, `watch` | - |

| `ai::tools::execute_tool` | `tools.rs` | Execute tool with approval |
| `ai::tools::request_approval` | `tools.rs` | Show approval prompt |
| `ai::conversations::save_conversation` | `conversations.rs` | Persist conversation |
| `ai::conversations::load_conversation` | `conversations.rs` | Load conversation |
| `ai::conversations::list_conversations` | `conversations.rs` | List all conversations |
| `ai::conversations::delete_conversation` | `conversations.rs` | Delete conversation |

### Milestone 6a: Core Tools Functions

| Function | File | Purpose |
|----------|------|---------|
| `tools::clipboard::list_entries` | `clipboard.rs` | List clipboard history |
| `tools::clipboard::pin_entry` | `clipboard.rs` | Pin/unpin entry |
| `tools::clipboard::delete_entry` | `clipboard.rs` | Delete entry |
| `tools::clipboard::clear_all` | `clipboard.rs` | Clear all entries |
| `tools::snippets::list_snippets` | `snippets.rs` | List snippets |
| `tools::snippets::create_snippet` | `snippets.rs` | Create snippet |
| `tools::snippets::update_snippet` | `snippets.rs` | Update snippet |
| `tools::snippets::delete_snippet` | `snippets.rs` | Delete snippet |
| `tools::tokens::get_tokens` | `tokens.rs` | Get design tokens |
| `tools::processes::list_processes` | `processes.rs` | List processes with browser flag |
| `tools::history::list_history` | `history.rs` | List command history |
| `tools::history::clear_history` | `history.rs` | Clear command history |

  consecutiveErrors: number;
}

interface FlowContext {
  flowId: string;
  trigger: Record<string, unknown>;
  variables: Record<string, string>;
  steps: FlowStepResult[];
}

interface FlowStepResult {
  actionIndex: number;
  actionType: FlowActionType;
  success: boolean;
  output?: string;
  error?: string;
  timestamp: number;
  approvalRequested: boolean;
  approved: boolean | null;
}

interface FlowRunResult {
  flowId: string;
  runId: string;
  status: 'success' | 'error' | 'cancelled' | 'running';
  startedAt: number;
  completedAt: number | null;
  context: FlowContext;
  error?: string;
}

interface FlowTemplate {
  id: string;
  name: string;
  description: string;
  flow: Omit<Flow, 'id' | 'createdAt' | 'updatedAt' | 'lastRunAt' | 'lastRunStatus' | 'consecutiveErrors'>;
}
```

Rust equivalents: `src-tauri/src/flows/model.rs` defines `Flow`, `Trigger`, `Action`, `FlowContext` with `serde` + `tauri-specta` derives.

interface AiToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

interface AiMessage {
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  toolCalls?: AiToolCall[];
  toolCallId?: string;
}

interface AiConversation {
  id: string;
  title: string;
  messages: AiMessage[];
  workspaceId: string | null;
  sessionOnly: boolean;
  createdAt: number;
  updatedAt: number;
}
```

### Milestone 6a: Core Tools Types

```typescript
interface ClipboardEntry {
  id: string;
  content: string;
  pinned: boolean;
  createdAt: number;
}

interface SnippetEntry {
  id: string;
  name: string;
  content: string;
  variables: Record<string, string>;
  createdAt: number;
  updatedAt: number;
}

interface DesignToken {
  name: string;
  category: string;
  type: string;
  value: string | number | object;
  description?: string;
}

interface ProcessInfo {
  pid: number;
  name: string;
  memoryMb: number;
  cpuPercent: number;
  isBrowser?: boolean;
}

interface CommandHistoryEntry {
  id: string;
  source: 'user' | 'ai' | 'flow' | 'catalog';
  command: string;
  args: string[];
  cwd: string;
  result: 'success' | 'error' | 'cancelled';
  output?: string;
  error?: string;
  timestamp: number;
}
```


## Overview

This document outlines the complete implementation plan for the Intrepid desktop application launcher (Tauri v2 + Rust + React/Vite). Milestones 1–2 (shell, app library, browser policy in Soft/Guard modes, YouTube app-mode player, SQLite storage, tray, single-instance) are substantially complete. This plan details Milestones 3–8: built-in IDE (Monaco), integrated terminal (portable-pty + xterm.js), AI assistant (OpenRouter + local providers with tool calling and approval), Productivity Catalog (aitmpl + OpenSourceAlternative.to), Brave-derived utilities (VPN/WireGuard, adblock-rust proxy, HttpsGuard, Tor, fingerprint noise, session-only storage), and Intrepid Flows (local automation engine). All UI values come from the existing design tokens in `src/styles/tokens.css`; no hard-coded colors, spacing, or radii outside tokens.
