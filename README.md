# Intrepid

Desktop application launcher built with **Tauri v2**, **Rust**, and **TypeScript + React (Vite)**, targeting Windows first with OS-specific logic isolated behind `PlatformProvider`.

## Core Capabilities

1. **App Library & Launcher** — Discovers installed applications (Registry Uninstall + Program Files), organizes them into groups, tracks launch counts locally in SQLite (`rusqlite`), and provides a keyboard-first command bar (`/` to focus, `Enter` to launch).
2. **Brave-Only Browser Policy** — Selectable modes (`Soft`, `Guard` default, `Strict` planned):
   - **Soft:** Routes links opened from Intrepid through Brave.
   - **Guard:** Background `sysinfo` watcher terminates non-Brave browser processes (`chrome.exe`, `msedge.exe`, `firefox.exe`, `opera.exe`, `vivaldi.exe`, `tor.exe`, `duckduckgo.exe`, `arc.exe`).
   - **Strict:** Stubbed in Milestone 1 with a planned rollback-first design.
3. **Standalone YouTube Player** — Launches Brave in `--app=` mode with an isolated `--user-data-dir` profile and URL validation.

## Emergency Disable (Browser Policy)

If the Guard watcher ever interferes with a needed browser:
- Open **Settings** -> **Browser Policy** and switch to **Soft**, or
- Right-click the **Intrepid** system tray icon and select **Quit**.

## Architecture

- `src/` — React + TypeScript frontend organized by feature (`features/library`, `features/search`, `features/policy`, `features/player`, `features/settings`) with shared primitives in `src/ui/` and design tokens in `src/styles/tokens.css` (generated from `tokens.json`).
- `src-tauri/src/` — Rust backend split into `platform` (`PlatformProvider` trait + `windows.rs`), `discovery`, `launcher`, `policy`, `youtube`, `storage`, and `tray`.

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
