# Intrepid — Core features (library, policy, player, settings)

## 1. App library and launcher

- **Discovery:** scan Start Menu `.lnk` files, registry uninstall entries, and Program Files. Extract name, icon, target path. Deduplicate by target path.
- **Groups:** user-created collections. Drag apps between groups. Pin favorites. Reorder. Persist group and order in SQLite.
- **Search:** fuzzy search opened by a global hotkey (default `Alt+Space`, configurable). Results ranked by recency and frequency.
- **Manual add / hide / rename / custom icon.** Picking an `.exe` or folder is a native dialog. Hidden apps are excluded from library and search results but remain in the database so the user can unhide them.
- **Persistence:** SQLite. No cloud, no telemetry. `export_config` / `import_config` Tauri commands dump and restore the whole DB as JSON.
- **Performance:** icons cached on disk as PNG. Grid lazy-loads in pages of 50. Launch is fire-and-forget; the UI never blocks on process startup.
- **Per-app link policy** (see `features-brave-utilities.md`, section 10.3): `open_in_brave` (default), `open_in_brave_app_mode`, `block_external`.

Schema sketch:

```sql
CREATE TABLE apps (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  target_path TEXT NOT NULL UNIQUE,
  icon_path TEXT,
  group_id TEXT,
  pinned INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  link_policy TEXT NOT NULL DEFAULT 'open_in_brave',
  launch_count INTEGER NOT NULL DEFAULT 0,
  last_launched_at INTEGER
);
```

## 2. Brave-only enforcement

Three modes in Settings → Browser Policy:

- **Soft.** Hide other browsers from the library and route links opened from Intrepid to Brave. No process watching.
- **Guard (default).** A lightweight Rust background watcher detects browser processes (`chrome`, `msedge`, `firefox`, `opera`, `vivaldi`, `tor`, `duckduckgo`, `arc`, …) and closes them. Optionally relaunch the requested URL in Brave. The watchlist is editable in Settings. Default watchlist ships with a curated set of process names, not a hard-coded list.
- **Strict (opt-in, requires admin).** Apply system-level restrictions via Image File Execution Options redirect or AppLocker/SRP rules. Requires an explicit warning dialog and confirmation. Always write a restore script before applying anything. One-click rollback. Documented emergency-disable method in the README.
- **Brave detection:** query the registry for Brave's install path, then fall back to common paths (`%LOCALAPPDATA%\BraveSoftware\Brave-Browser\Application\brave.exe`). If not found, show onboarding instead of failing.
- **"Set Brave as default browser"** opens Windows Settings to the default apps page with a short instruction. Intrepid does not script registry changes for this.
- **Emergency disable:** a `brave-policy-disable.ps1` script in the app data folder that removes all Intrepid-applied restrictions and relaunches Intrepid with the policy module disabled.

## 3. YouTube player (basic window)

- Launch: `brave.exe --app=https://www.youtube.com --user-data-dir=<dedicated>`.
- Track the child process by PID. Reopening focuses the existing window instead of spawning a duplicate.
- "Play this URL" accepts a paste field or the global search bar. URLs are validated against `youtube.com` and `youtu.be` hosts only.
- Configurable flags: profile path, window size, shields on/off.
- The ad-blocking proxy and cosmetic filter rules that make playback ad-free live in `features-brave-utilities.md` (section 10.2). This file only covers the window lifecycle.

## 4. Settings and system

- Launch on startup (optional). Registered via Tauri's autostart plugin or registry startup.
- Minimize to tray. Tray menu: `Open Intrepid`, `Pause flows`, `VPN status`, `Quit`.
- Single-instance lock. Second launch focuses the existing window.
- Import/export config as JSON.
- Light / dark / auto theme. Accent picker constrained to a curated palette (see `design-tokens.md`).
- **AI provider settings:** local endpoint, OpenRouter key, custom base URL, model picker, default tool-permission policy.
- **IDE settings:** font family, tab size, word wrap, default workspace folder, terminal shell path.
- **Terminal settings:** font, cursor style, scrollback lines.
- **Catalog settings:** source configuration (feed URL, mirror URL), sync interval, per-type install policy.
- **VPN settings:** profile import, active profile, routing mode, keyring storage.
- **Player filters:** filter list management, per-list toggle, blocked counter.
- **Privacy settings:** fingerprinting noise (off by default), Tor proxy path, session-only storage toggle.
- **Flows settings:** allow-list of commands and path prefixes, pause-all toggle, auto-disable threshold.
