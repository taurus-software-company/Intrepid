# Intrepid — Architecture

## Stack

- **Tauri v2** shell, `decorations: false`, custom titlebar.
- **Rust** backend in `src-tauri/`, async with Tokio where appropriate.
- **React + TypeScript + Vite** frontend in `src/`, feature-folder organized.
- **SQLite** via `rusqlite` or `tauri-plugin-sql` for all persistent local state.
- **tauri-specta** for generating TypeScript types from Rust command signatures.

## `src-tauri/` modules

| Module | Purpose |
|---|---|
| `discovery` | Scan Start Menu shortcuts, registry uninstall entries, Program Files. |
| `launcher` | Launch apps, cache icons, rank by recency and frequency. |
| `policy` | Browser-only enforcement: Soft / Guard / Strict. `https_guard.rs` lives here. |
| `youtube` | App-mode window tracking, now-playing state, `adblock/` submodule. |
| `storage` | SQLite schema, migrations, command history. |
| `tray` | System tray icon, menu, single-instance lock. |
| `ide/` | `files.rs`, `workspace.rs`, `search.rs`, `git.rs`, `lsp.rs`. |
| `terminal/` | `pty_manager.rs` (portable-pty), `commands.rs`, `events.rs`. |
| `ai/` | `provider.rs`, `openrouter.rs`, `local.rs`, `stream.rs`, `tools.rs`. |
| `tools/` | `clipboard.rs`, `snippets.rs`, `notes.rs`, `tokens.rs`, `processes.rs`, `history.rs`. |
| `catalog/` | `provider.rs` (CatalogProvider trait), `aitmpl.rs`, `osa.rs`, `cache.rs`. |
| `vpn/` | `wireguard.rs`, `profile.rs`, `proxy.rs`, `commands.rs`. |
| `flows/` | `model.rs`, `engine.rs`, `triggers/`, `actions/`, `store.rs`, `commands.rs`. |

## `src/` feature folders

```text
src/
├── features/
│   ├── library/
│   ├── search/
│   ├── policy/
│   ├── player/
│   ├── settings/
│   ├── ide/
│   ├── terminal/
│   ├── assistant/
│   ├── tools/
│   ├── catalog/
│   ├── vpn/
│   └── flows/
├── ui/           # Shared primitives: Button, Input, Menu, Chip, etc.
└── styles/       # tokens.css, base.css
```

## Platform abstraction

All OS-specific code sits behind a `PlatformProvider` trait:

```rust
pub trait PlatformProvider: Send + Sync {
    fn discover_apps(&self) -> Result<Vec<DiscoveredApp>, DiscoveryError>;
    fn is_browser_process(&self, name: &str) -> bool;
    fn brave_install_path(&self) -> Option<PathBuf>;
    fn launch_app_mode(&self, url: &str, profile: &Path) -> Result<Child, LaunchError>;
    // ...
}
```

- `WindowsProvider` is the first implementation.
- `MacProvider` and `LinuxProvider` are stubs that return `Err(Unsupported)`.
- Tauri commands take `State<dyn PlatformProvider>` (or boxed trait object inside `AppState`) so the mobile build can swap it.

## Error handling

- No silent failures.
- Every command returns `Result<T, E>` where `E` implements `serde::Serialize` and carries a user-facing `message`, a machine-facing `kind`, and an optional `suggestion`.
- The frontend renders the message and suggestion, not the raw error.
- Panics are caught at the command boundary and converted to an error type.

## Security boundaries

The IDE, terminal, catalog, VPN, and flows expand the attack surface. Rules:

- **Path validation.** Every file operation goes through `validate_path(path, allowed_roots)`. Traversal outside registered workspaces is rejected.
- **Process spawn validation.** Every child process is spawned with an explicit `Command::new(program).args(&[...])` vector. No shell string concatenation, ever.
- **Tauri capabilities.** Declare the minimum permissions in `src-tauri/capabilities/*.json`. Do not use `"permissions": ["*"]`.
- **No remote content in the main webview.** External content (markdown preview, web-link preview) is rendered inside a sandboxed webview with its own capability set.
- **AI and flows share the command layer.** They do not get a bypass. If a command would prompt the manual user, it must prompt the AI or flow.

## Typed events

Long-lived processes (PTY, VPN tunnel, flow runs, adblock proxy) emit events via Tauri's `Channel` API or `app.emit`. Event payloads are typed with `tauri-specta` and consumed in the frontend with a `useTauriEvent` hook. Do not send untyped JSON.
