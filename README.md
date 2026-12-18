# Intrepid

Local-first desktop command center built with **Tauri v2**, **Rust**, and **TypeScript + React (Vite)**, targeting Windows first with OS-specific logic isolated behind `PlatformProvider`.

## Core Capabilities

1. **App Library & Launcher** — Discovers installed applications (Start Menu `.lnk`, Registry Uninstall, Program Files), organizes them into groups, tracks launch counts locally in SQLite (`rusqlite`), and provides a keyboard-first command bar (`Alt+Space`, `/`, `Ctrl+K`).
2. **Brave-Only Browser Policy** — Selectable modes (`Soft`, `Guard` default, `Strict` opt-in):
   - **Soft:** Routes links opened from Intrepid through Brave.
   - **Guard:** Background `sysinfo` watcher terminates non-Brave browser processes from an editable SQLite watchlist.
   - **Strict:** Opt-in, requires admin, always writes `rollback-browsers.bat` before applying IFEO rules, with one-click rollback.
3. **Standalone YouTube Player** — Launches Brave in `--app=` mode with an isolated `--user-data-dir` profile and URL validation.
4. **Built-in Coding IDE & PTY Terminal** — Workspace-scoped file operations (`validate_path`), search, read-only git surface, and `portable-pty` terminal sessions.
5. **Open-Source AI Assistant** — Local-first (Ollama / OpenAI-compatible) + optional OpenRouter endpoints with explicit `Allow once / Allow for this session / Deny` tool approval.
6. **Productivity Catalog** — Unified search over `aitmpl.com` and `OpenSourceAlternative.to` feeds with a mandatory review gate for hooks, MCP servers, and mods, plus terminal hand-off.
7. **Brave-Derived Utilities** — Free WireGuard VPN profile importer (`keyring`-backed keys), `adblock-rust` YouTube filtering proxy, `HttpsGuard` URL upgrade/enforcement, Tor-assisted private sessions, optional preview fingerprinting noise, and session-only storage.
8. **Intrepid Flows** — Local TOML/YAML automation engine with dry-run mode by default, approval-gated actions, 3-error auto-disable, and a global pause-all kill switch.

## Emergency Disable (Browser Policy)

If Guard or Strict mode ever interferes with a needed browser:
- Open **Settings -> Browser Policy** and switch to **Soft** (or click **Rollback Strict**),
- Right-click the **Intrepid** system tray icon and select **Pause Browser Policy** or **Quit**, or
- Run `rollback-browsers.bat` in Intrepid's app data directory as Administrator.

## Security & Honesty Notes

- **VPN:** Uses open WireGuard protocols. Intrepid does not include a VPN server fleet and does not replace a paid VPN service. Free public nodes vary in speed and reliability. No kill switch is claimed unless the user enables a system firewall rule explicitly. Private keys are stored in the OS credential vault via `keyring`, never in SQLite.
- **YouTube:** Ad-free playback is implemented via Brave Shields and `adblock-rust`, not by forging YouTube Premium credentials.
- **Tor:** Tor routing is a SOCKS5 proxy, not Tor Browser, and does not include Tor Browser's full privacy protections.
- **Fingerprinting noise:** Opt-in preview noise (Farbling pattern) may break some site functionality and is not a guarantee of anonymity.
- **AI tool calls:** Every filesystem write, process spawn, and outbound URL is validated and requires explicit user approval unless allow-listed.
- **Catalog:** Produces terminal commands only; it never executes catalog-sourced code automatically.
- **Flows:** A flow is code. New flows start disabled and in dry-run mode. `run_terminal` and `write_file` are approval-gated. Webhooks bind to `127.0.0.1` only, require a per-flow token, and are off by default. The AI cannot save, enable, or run a flow.

## Setup & Build

Prerequisites:
- Node.js 20+
- Rust toolchain (`rustup`)
- Microsoft Visual Studio C++ Build Tools & WebView2 (Windows)

```powershell
npm install
npm run tauri dev
```

For a production build:

```powershell
npm run tauri build
```
