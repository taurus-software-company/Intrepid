# PROJECT: Intrepid

Build "Intrepid", a desktop application launcher built with Tauri (v2), Rust backend, and a TypeScript + React (Vite) frontend. Target Windows first. Structure the code so Linux and macOS can follow, and so the UI layer and core logic can later be reused for a mobile version (Tauri mobile).

## Core purpose

1. Organize and launch the user's installed applications.
2. Enforce a "Brave-only" browsing policy by blocking all other web browsers.
3. Provide a standalone YouTube player window that runs through Brave.

## Feature requirements

### 1. App library and launcher

- Auto-discover apps: scan Start Menu shortcuts (.lnk), registry uninstall entries, and Program Files. Extract name, icon, and target path.
- Let the user create custom groups/collections (e.g. "Work", "Games", "Media"), drag apps between groups, pin favorites, and reorder.
- Fuzzy search, opened by a global hotkey (default Alt+Space, configurable). Results rank by recent and frequent use.
- Manual add (pick an .exe or folder), hide, rename, and custom icon.
- Persist everything locally (SQLite via rusqlite or tauri-plugin-sql). No cloud, no telemetry.
- Launching must be fast: cache icons, lazy-load the grid, and never block the UI thread.

### 2. Brave-only enforcement

Implement in three selectable modes (Settings > Browser Policy):

- **Soft:** Intrepid hides other browsers from its library and routes every link opened from Intrepid to Brave.
- **Guard (default):** a lightweight Rust background watcher detects browser processes (chrome, msedge, firefox, opera, vivaldi, tor, duckduckgo, arc, etc.), closes them, and optionally relaunches the requested URL in Brave. Keep the process list editable and ship a sensible default.
- **Strict (opt-in, requires admin):** apply system-level restrictions (e.g. Image File Execution Options redirect or AppLocker/SRP rules). Clearly warn the user, require explicit confirmation, and implement a one-click full rollback. Always write a restore script before applying anything.
- Detect Brave install path. If Brave isn't installed, show a friendly onboarding step instead of failing.
- Offer a "set Brave as default browser" shortcut.
- Intrepid must never leave the user locked out: include a documented emergency-disable method.

### 3. Standalone YouTube player

- Launch Brave in app mode: `brave.exe --app=https://www.youtube.com` with a dedicated profile via `--user-data-dir` so it is isolated from regular browsing.
- Support "play this URL" from a paste field or the global search bar.
- Track the window so Intrepid can show a "Now playing" mini-state, and reopen/focus the existing window instead of spawning duplicates.
- Make flags configurable (profile path, window size, ad-block shields on/off).

### 4. Settings and system

- Launch on startup (optional), minimize to tray, single-instance lock.
- Import/export configuration as JSON.
- Light/dark/auto theme, accent color picker (limited to a curated palette).

## Architecture

- `src-tauri/`: Rust. Separate modules: `discovery`, `launcher`, `policy` (browser enforcement), `youtube`, `storage`, `tray`. Expose functionality through typed Tauri commands and events.
- `src/`: frontend, organized by feature (`features/library`, `features/search`, `features/policy`, `features/player`, `features/settings`) with a shared `ui/` primitives folder.
- Keep all OS-specific code behind a trait (e.g. `PlatformProvider`) with a Windows implementation now and stubs for others, to make the later mobile/cross-platform work clean.
- Strong typing end to end. Generate TS types from Rust (specta or ts-rs).
- Handle errors explicitly: no silent failures, user-facing messages that say what happened and what to do.
- Security: minimal Tauri capabilities/permissions, no remote content in the main webview, validate every path and argument passed to process spawns (no shell string concatenation).

## Deliverables

1. Project scaffold with the structure above.
2. Working app library, search, and launch.
3. Browser policy in Soft and Guard modes (Strict stubbed with a clear TODO and rollback design).
4. YouTube app-mode player.
5. README with setup, build, and architecture notes.
Work in milestones, and after each milestone stop and summarize what works and what's next.

## UI/UX DESIGN DIRECTION

Goal: calm, precise, premium, and unmistakably hand-designed. It should feel like a well-made native tool (think Linear, Raycast, Arc, Things 3), not a generated template.

### Hard "no" list (these are what make UIs look AI-generated)

- No purple-to-blue or pink gradients, no gradient text, no glowing neon borders.
- No glassmorphism blobs, floating orbs, or decorative blurred shapes.
- No emoji used as icons or section decoration.
- No generic card grids where every card has the same shadow, radius, and icon-in-a-circle.
- No oversized hero text, no "Welcome back!" marketing copy, no lorem-style filler.
- No default Tailwind/shadcn look left untouched, and no Inter-on-white with blue buttons.
- No excessive rounded corners (avoid pill-everything) and no heavy drop shadows.
- No bounce/spring animations on everything.

### Visual language

- **Palette:** restrained and warm-neutral. Dark theme base around a deep ink/charcoal (e.g. #0F0F10 to #17171A) with slightly lighter raised surfaces; light theme uses warm off-white (e.g. #F6F5F2), never pure #FFF. One accent color used sparingly (an ember orange, moss green, or cold steel, chosen once and applied consistently). Define everything as CSS variables/design tokens.
- **Typography:** pair a distinctive but readable UI sans (e.g. Geist, Instrument Sans, or General Sans) with a monospace (JetBrains Mono / Geist Mono) for paths, shortcuts, and metadata. Use a tight scale (12/13/15/18/24), medium weights, slight negative letter-spacing on larger text. Ship fonts locally.
- **Shape and depth:** small radii (6-10px), 1px hairline borders with low-contrast tones, and depth via surface tone shifts instead of shadows. Subtle inner highlights only.
- **Icons:** one consistent stroke-icon set (Lucide or Phosphor, 1.5px stroke). App icons displayed as-is, slightly rounded, with no colored backing circles.
- **Density:** compact, information-aware layout. Generous but not wasteful spacing on a 4px grid. Left rail with groups, main area for the grid/list, and a command bar.

### Layout

- **Command bar first:** a centered search/command palette is the hero. Keyboard-driven: arrows, Enter, Tab to switch groups, `/` to focus, `Ctrl+K` for actions.
- **Library view:** toggle between a dense list and an icon grid. Group headers are small, uppercase, muted, with item counts in monospace.
- **Browser policy indicator:** a quiet status chip in the corner ("Brave only · Guard") that expands to details, not a loud banner.
- **Player:** a compact "Now playing" strip with URL input, not a big embedded video panel.
- Empty states are short, useful, and written in a plain human voice ("No apps in this group yet. Drag one here or press N.").

### Motion

- 120-180ms ease-out for hover/focus/open; 200-250ms for panel transitions. Animate opacity and transform only.
- Respect `prefers-reduced-motion`.
- Micro-details that feel crafted: a soft focus ring in the accent color, smooth list reordering, subtle press-down on buttons, and a satisfying but quick launch transition.

### Craft details

- Fully keyboard accessible with visible focus states, and WCAG AA contrast.
- Consistent copywriting: sentence case, concise, no exclamation marks.
- Custom window chrome (Tauri decorations off) with a slim, well-spaced titlebar and native-feeling controls.
- Add one small signature element that gives Intrepid identity (for example a thin accent line that traces the active group, or a distinctive monospace wordmark), used with restraint.

Before building, propose the design tokens (colors, type scale, spacing, radii) and a short rationale for review. Then implement the UI from those tokens only.
