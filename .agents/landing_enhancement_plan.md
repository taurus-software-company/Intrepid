# Intrepid Landing Page — Enhancement Plan

**File:** `landing_enhancement_plan.md`
**Targets:** `index.html`, `styles.css`, `app.js`, `vercel.json`
**Scope:** Marketing landing page only (not the app itself)
**Goal:** Bring the landing page in line with `intrepid_project_plan.md` — expand the story, make the interactive preview actually show the product, and enforce the same design language used inside the app.

---

## 0. Summary

The current landing page is a good foundation. It is calm, it uses the token system, it has a real interactive preview, and it avoids every item on the "no" list. But it tells about **three** of Intrepid's features when the project plan ships **eleven**. It also hides the most differentiated parts — the local-first AI, the IDE, the terminal, the automation engine, and the security model — behind a generic "features" row.

This plan:

1. Expands the feature story from 3 → 9, with real depth in dedicated sections.
2. Converts the interactive preview from a single Library view into a **seven-tab** preview (Library / IDE / Terminal / AI / Flows / Catalog / VPN), each showing a real slice of the product.
3. Adds four missing content sections: **Security & honesty**, **Comparison**, **Roadmap**, and **FAQ**.
4. Fixes four concrete bugs: the ambiguous Light/Dark button, the missing accent-dot active state, the incorrect "Active" badge on Soft policy, and the missing `localStorage` persistence.
5. Adds the SEO/meta/accessibility polish a launch page needs: OG tags, JSON-LD, favicon, skip link, `aria-pressed`, self-hosted fonts.

Every change uses the existing tokens. No new colors, no new fonts, no new motion curves.

---

## 1. Design language enforcement (recap)

The project plan defines a shared design language. The landing page must respect it. This section is the reference for every decision below.

### Tokens (unchanged, from `styles.css`)

- Palette: ink-950..ink-300, paper-50..200, ember/moss/steel/amber/brick 300-800.
- Text: `--text-primary`, `--text-secondary`, `--text-tertiary`.
- Surfaces: `--bg-app`, `--bg-sidebar`, `--bg-surface`, `--bg-raised`, `--bg-hover`, `--bg-active`, `--bg-selected`.
- Borders: `--border-subtle`, `--border-default`, `--border-strong`.
- Accent: `--accent-default`, `--accent-hover`, `--accent-press`, `--accent-text`.
- Status: `--status-success`, `--status-warning`, `--status-danger`.
- Spacing: `--space-1` (2px) through `--space-10` (64px). 4px grid.
- Radii: `--radius-xs` (4px), `--radius-sm` (6px), `--radius-md` (8px), `--radius-lg` (12px), `--radius-full`.
- Motion: `--motion-instant` (80ms), `--motion-fast` (140ms), `--motion-base` (200ms), `--ease-out`.
- Type: 12 / 13 / 15 / 18 / 24 / 32. No 40+ hero text.

### The "no" list (must be respected)

- No purple-to-blue or pink gradients. No gradient text. No glowing borders.
- No glassmorphism, no orbs, no decorative blurred shapes.
- No emoji as icons. Use Lucide or Phosphor, 1.5px stroke, 14/16/18/20.
- No uniform card grids where every card has identical shadow, radius, and icon-in-a-circle.
- No oversized hero. 32px is the maximum. Keep it.
- No "Welcome back!" copy. No exclamation marks. Sentence case.
- No Inter on white with blue buttons.
- No pill-everything. No heavy shadows. No bounce/spring.

### Signature element (must remain)

The 2px ember-vertical trace is already present in `.wordmark-mark` and `.group-btn.active::before`. It must remain the **only** persistent use of the accent color. Everything else stays neutral until interaction.

### New signature moments allowed on the landing page

- When a preview tab is selected, the tab's underline becomes a 2px accent line that animates in over 120ms.
- When the policy chip is clicked, the status dot pulses once (200ms) then rests — mirrors the app's VPN-connect pulse.
- When a code block is copied, a short "Copied" toast appears in monospace, muted, and fades after 1.2s.

Three moments. No more.

---

## 2. Current state

| Area | State | Issues |
| --- | --- | --- |
| Top bar | Wordmark, accent dots, Light/Dark toggle, GitHub, Download | Light/Dark label ambiguous; accent dots have no active state; accent dot clicks don't persist |
| Hero | Meta line, 32px title, paragraph, two CTAs | Title is decent but generic; no trust signals; no quick-start command |
| Preview | Single Library view with sidebar groups and app grid | Only shows 1 of 11 features; apps hardcoded; group counts hardcoded; no localStorage |
| Features | 3 equal-width cells | Undersells the project; no icons; identical visual weight |
| Policy cards | 3 cards (Soft/Guard/Strict) with `Active`/`Default`/`Planned` badges | "Active" badge on Soft is wrong (Guard is default); badges static |
| Footer | Wordmark + license | Missing links (plan, security, changelog, keyboard shortcuts) |
| Meta | Title, description, favicon (missing) | No OG tags, no Twitter card, no JSON-LD, no robots.txt, no sitemap.xml |
| Fonts | Google Fonts CDN | A local-first product should not phone Google on page load — self-host |
| Accessibility | Focus states exist | No skip link; accent dots lack `aria-pressed`; policy chip lacks `aria-live` |

---

## 3. Gap analysis

### Content gaps

- No mention of the IDE, terminal, AI assistant, Flows, Catalog, VPN.
- No security section. This is the strongest differentiator and it is absent.
- No comparison to alternatives.
- No roadmap.
- No FAQ.
- No system requirements.
- No keyboard shortcut reference.
- No honesty notes (Premium bypass, VPN fleet, Tor proxy, fingerprint noise).

### Interaction gaps

- The preview is a static library. It should show the product.
- Nothing persists between reloads.
- No copy-to-clipboard for install or config commands.
- No expand/collapse for details.

### Visual gaps

- Feature section has no visual variety.
- No icons anywhere (the design language uses Lucide/Phosphor).
- The accent dots do not communicate which is active.
- The Light/Dark toggle is not self-evident.

### Technical gaps

- No OG image, no favicon, no JSON-LD, no robots.txt, no sitemap.xml.
- Google Fonts external request.
- No `<meta name="color-scheme">` for browser chrome.
- `app.js` has no error handling if an element is missing (partially handled with `?.` but inconsistent).
- `vercel.json` has no `Content-Security-Policy` header.

---

## 4. New page structure

The page grows from three sections to eleven. Order matters: it must feel like it is earning the reader's attention, not asking for it.
Top bar

Hero ← trust signals + quick-start

Interactive preview ← seven tabs

What's inside ← nine features, 3x3

Deep dive: command palette

Deep dive: IDE + terminal

Deep dive: local AI

Deep dive: Intrepid Flows

Security & honesty ← the section the plan demands

Comparison ← honest, not boastful

Roadmap ← current milestone highlighted

FAQ ← honest answers, no marketing voice

Keyboard shortcuts + system requirements

Download CTA

Footer

text
Copy
Download

Total scroll length: roughly 4.5–5.5 screens on desktop at 1440×900. Not a hero-and-done page; a page you scroll.

---

## 5. Section-by-section enhancements

### 5.1 Top bar

**Current:** wordmark, three accent dots, "Light" button, GitHub link, Download link.

**Changes:**

1. **Fix the theme toggle.** The button currently says "Light" while in dark mode, which is ambiguous. Replace with:

```html
<button
  type="button"
  id="theme-toggle"
  class="btn btn-ghost"
  aria-label="Toggle color theme"
  aria-pressed="false"
>
  <svg class="icon" viewBox="0 0 16 16" aria-hidden="true">
    <!-- Lucide sun-moon -->
  </svg>
  <span class="visually-hidden">Toggle color theme</span>
</button>
The visible label disappears; an icon (sun/moon) takes its place. aria-pressed reflects current theme. Add a tooltip via title="Toggle theme".

Add active state to accent dots.

html
Copy
Download
Run
<div class="accent-dots" role="radiogroup" aria-label="Accent color">
  <button type="button" class="accent-dot" data-set-accent="ember"
          role="radio" aria-checked="true" aria-label="Ember accent"></button>
  <button type="button" class="accent-dot" data-set-accent="moss"
          role="radio" aria-checked="false" aria-label="Moss accent"></button>
  <button type="button" class="accent-dot" data-set-accent="steel"
          role="radio" aria-checked="false" aria-label="Steel accent"></button>
</div>
CSS for the active state — a 1px ring offset by 2px in --border-strong:

css
Copy
Download
.accent-dot[aria-checked="true"] {
  box-shadow: 0 0 0 2px var(--bg-app), 0 0 0 3px var(--border-strong);
}
Add a "Plan" link pointing to the GitHub-hosted project plan. Not a nav item, a quiet tertiary link between GitHub and Download:

html
Copy
Download
Run
<a href="https://github.com/taurus-software-company/Intrepid/blob/main/intrepid_project_plan.md"
   class="btn btn-ghost" target="_blank" rel="noreferrer">Plan</a>
Persist theme and accent in localStorage. On load, read intrepid.theme and intrepid.accent; fall back to prefers-color-scheme for theme and ember for accent. Update aria-pressed and aria-checked on every change.

5.2 Hero
Current headline: "One launcher. Brave-only browsing. Zero clutter."

Issues: decent, but reads like a tagline for a browser extension. The product is bigger.

Enhanced version:

text
Copy
Download
Eyebrow (mono, tertiary):  Tauri v2 · Rust · Windows
Headline (32px, 500):      A local-first command center for people who live in their launcher.
Subhead (15px, secondary): One window for your apps, your browser policy, your editor, your terminal,
                           and an AI assistant that runs on your machine. No accounts. No telemetry.
That lands. It is specific, it is honest, and it doesn't oversell.

Add a trust-signals row below the CTAs. Four small monospace chips:

text
Copy
Download
MIT licensed   ·   Local-first SQLite   ·   No telemetry   ·   No account required
Style as a single row, --text-tertiary, separated by ·.

Add a quick-start command below the trust row:

html
Copy
Download
Run
<div class="quickstart">
  <span class="mono">winget install Intrepid</span>
  <button class="copy-btn" aria-label="Copy install command" data-copy="winget install Intrepid">
    <svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><!-- Lucide copy --></svg>
  </button>
</div>
The copy button copies the command and shows "Copied" as a 1.2s tooltip. Note: this command is fictional until the project ships; use it as a placeholder and swap for the real install line later. Until then, use git clone https://github.com/taurus-software-company/Intrepid.

Remove the big hero screenshot placeholder. The interactive preview below the hero does that job. The hero stays text-only, which is quieter and better.

5.3 Interactive preview — seven tabs
This is the centerpiece. Replace the single Library view with seven tabs that each show a real slice of the product.

Tab structure
html
Copy
Download
Run
<div class="preview-window">
  <div class="preview-titlebar">
    <span class="mono">intrepid</span>
    <nav class="preview-tabs" role="tablist" aria-label="Preview views">
      <button role="tab" aria-selected="true" aria-controls="tab-library" id="tab-btn-library">Library</button>
      <button role="tab" aria-selected="false" aria-controls="tab-ide" id="tab-btn-ide">IDE</button>
      <button role="tab" aria-selected="false" aria-controls="tab-terminal" id="tab-btn-terminal">Terminal</button>
      <button role="tab" aria-selected="false" aria-controls="tab-ai" id="tab-btn-ai">AI</button>
      <button role="tab" aria-selected="false" aria-controls="tab-flows" id="tab-btn-flows">Flows</button>
      <button role="tab" aria-selected="false" aria-controls="tab-catalog" id="tab-btn-catalog">Catalog</button>
      <button role="tab" aria-selected="false" aria-controls="tab-vpn" id="tab-btn-vpn">VPN</button>
    </nav>
    <button type="button" id="policy-chip" class="status-chip" ...>...</button>
  </div>
  <div class="preview-body">
    <div role="tabpanel" id="tab-library" aria-labelledby="tab-btn-library">...current library view...</div>
    <div role="tabpanel" id="tab-ide" aria-labelledby="tab-btn-ide" hidden>...</div>
    <div role="tabpanel" id="tab-terminal" aria-labelledby="tab-btn-terminal" hidden>...</div>
    <div role="tabpanel" id="tab-ai" aria-labelledby="tab-btn-ai" hidden>...</div>
    <div role="tabpanel" id="tab-flows" aria-labelledby="tab-btn-flows" hidden>...</div>
    <div role="tabpanel" id="tab-catalog" aria-labelledby="tab-btn-catalog" hidden>...</div>
    <div role="tabpanel" id="tab-vpn" aria-labelledby="tab-btn-vpn" hidden>...</div>
  </div>
</div>
Tabs are small, mono, muted when inactive, --text-primary + 2px accent underline when active. Underline animates in over 120ms.

Tab 1 — Library (keep current, small fixes)
Keep the existing library structure. Fix:

Move the group count into the JS render so it reflects filtered results, not a hardcoded "8".

Add aria-label to the search input: "Filter preview apps".

Make the app tiles clickable with title="Launch in Intrepid (demo)". Clicking shows a small "Demo only" toast.

Tab 2 — IDE
Two-column layout (file tree + editor). No AI panel — that is what the AI tab shows.

html
Copy
Download
Run
<div class="ide-mock">
  <aside class="ide-tree" aria-label="File tree">
    <div class="tree-row"><span class="tree-caret">▸</span> src</div>
    <div class="tree-row indent"><span class="tree-file"></span> main.rs</div>
    <div class="tree-row indent"><span class="tree-file"></span> lib.rs</div>
    <div class="tree-row"><span class="tree-caret">▸</span> features</div>
    <div class="tree-row indent"><span class="tree-file"></span> library.rs</div>
    <div class="tree-row"><span class="tree-file"></span> Cargo.toml</div>
  </aside>
  <div class="ide-editor" aria-label="Editor">
    <div class="ide-tab">main.rs <span class="dirty-dot"></span></div>
    <pre class="code">
<span class="tok-key">fn</span> <span class="tok-fn">main</span>() {
    tauri::Builder::<span class="tok-type">::default</span>()
        .invoke_handler(tauri::generate_handler![
            discovery::scan,
            launcher::launch,
            policy::status,
        ])
        .run(tauri::generate_context!())
        .expect(<span class="tok-str">"error while running tauri application"</span>);
}</pre>
  </div>
</div>
Use --ink-950 for the editor background, --text-secondary for the base, and the accent color for the dirty dot only. No syntax colors beyond --text-primary, --text-secondary, and --accent-text.

Tab 3 — Terminal
Full-width, --ink-950 background, monospace 13px.

html
Copy
Download
Run
<pre class="terminal-mock">
<span class="term-prompt">~ $</span> cargo run --release
<span class="term-muted">   Compiling intrepid v0.1.0 (src-tauri)</span>
<span class="term-muted">    Finished release [optimized] target(s) in 42.18s</span>
<span class="term-muted">     Running `target/release/intrepid`</span>
<span class="term-prompt">~ $</span> <span class="term-cursor"></span>
</pre>
A blinking cursor element that respects prefers-reduced-motion.

Tab 4 — AI
Hairline-separated messages, no bubbles, matching the design language.

html
Copy
Download
Run
<div class="ai-mock">
  <div class="ai-msg user">Add a dark mode toggle to the settings page.</div>
  <div class="ai-msg assistant">
    I'll add it to <code>features/settings/Appearance.tsx</code>. This will touch the theme store
    and the settings panel.
  </div>
  <div class="ai-tool-call">
    <div class="ai-tool-head">
      <span class="mono">write_file</span>
      <span class="mono ai-tool-status pending">pending</span>
    </div>
    <div class="ai-tool-target mono">features/settings/Appearance.tsx</div>
    <div class="ai-tool-actions">
      <button class="btn btn-surface">Allow once</button>
      <button class="btn btn-ghost">Allow for session</button>
      <button class="btn btn-ghost">Deny</button>
    </div>
  </div>
</div>
The buttons are visual only; clicking any of them replaces the tool card status with approved or denied and fades the actions. This teaches the approval model without any real execution.

Tab 5 — Flows
Two-pane: TOML on the left, timeline on the right.

html
Copy
Download
Run
<div class="flows-mock">
  <pre class="code">
name = <span class="tok-str">"Save and typecheck"</span>
enabled = <span class="tok-bool">false</span>

[trigger]
type = <span class="tok-str">"file_event"</span>
pattern = <span class="tok-str">"**/*.ts"</span>

[[actions]]
type = <span class="tok-str">"run_terminal"</span>
command = [<span class="tok-str">"npx"</span>, <span class="tok-str">"tsc"</span>, <span class="tok-str">"--noEmit"</span>]
requires_approval = <span class="tok-bool">false</span></pre>
  <ol class="flows-timeline">
    <li><span class="mono">1</span> Trigger · file modified</li>
    <li><span class="mono">2</span> Action · run_terminal <span class="badge-allow">allow-listed</span></li>
  </ol>
</div>
The allow-listed badge uses --status-success text and no background — it is metadata, not a pill.

Tab 6 — Catalog
Two source groups, one row each, muted section headers.

html
Copy
Download
Run
<div class="catalog-mock">
  <div class="catalog-search">
    <span class="mono">/</span>
    <input type="text" placeholder="postgres gui" readonly />
  </div>
  <div class="catalog-group">
    <div class="catalog-group-label">Open source alternatives</div>
    <div class="catalog-item">
      <span>DBeaver</span>
      <span class="mono catalog-meta">Apache-2.0 · 38k ★</span>
    </div>
  </div>
  <div class="catalog-group">
    <div class="catalog-group-label">AI coding templates</div>
    <div class="catalog-item">
      <span>postgres-analyzer</span>
      <span class="mono catalog-meta">agent · 2.1k installs</span>
    </div>
  </div>
</div>
Tab 7 — VPN
Status panel with a clear connected state.

html
Copy
Download
Run
<div class="vpn-mock">
  <div class="vpn-status">
    <span class="status-dot"></span>
    <span>Connected</span>
    <span class="mono">ams-1</span>
  </div>
  <dl class="vpn-meta">
    <dt>Endpoint</dt><dd class="mono">ams-1.example.net:51820</dd>
    <dt>Handshake</dt><dd class="mono">12s ago</dd>
    <dt>Transferred</dt><dd class="mono">4.2 MB ↓ · 812 KB ↑</dd>
  </dl>
  <div class="vpn-note">
    Keys are stored in the OS credential vault. No account, no server fleet, no subscription.
  </div>
</div>
Tab behavior (JavaScript)
javascript
Copy
Download
const tabs = document.querySelectorAll('.preview-tabs [role="tab"]');
tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => t.setAttribute('aria-selected', 'false'));
    tab.setAttribute('aria-selected', 'true');
    document.querySelectorAll('.preview-body [role="tabpanel"]').forEach((p) => {
      p.hidden = p.id !== tab.getAttribute('aria-controls');
    });
  });
});
Optional: persist the last-selected tab in localStorage under intrepid.preview-tab. Default: library.

5.4 What's inside — nine features
Replace the current 3-feature row with a 3×3 grid. Each cell has:

A monospace eyebrow line (the feature category, uppercase, --text-tertiary).

A Lucide icon, 16px, --text-secondary.

A 15px title.

Two sentences of body copy in --text-secondary, 13px, --text-secondary.

Use the existing .feature-grid bordered 3-column pattern. Do not introduce individual card shadows or radii — the border dividers already separate the cells without looking like a template.

Feature copy:

App library — Launcher.
Scans Start menu shortcuts, registry uninstall entries, and Program Files. Groups, pins, and fuzzy search. Launch in milliseconds.

Brave-only policy — Browser.
Soft hides other browsers. Guard closes them. Strict applies system restrictions and always writes a rollback script first.

Ad-free YouTube — Media.
Runs YouTube in a Brave app-mode window with a dedicated profile. Ad filtering via Brave Shields and a local adblock-rust proxy. Not a Premium bypass.

A real IDE — Coding.
Monaco editor, file explorer, workspace search, and inline diffs. Opens as a panel in the same window as everything else.

A real terminal — Coding.
PTY-backed with a WebGL renderer. pwsh or cmd on Windows, $SHELL on Unix. Multiple sessions, scrollback preserved.

Local-first AI — Assistance.
Runs on Ollama at 127.0.0.1 by default. OpenRouter is optional with your own key. Every tool call requires an explicit approval.

Intrepid Flows — Automation.
Local, event-driven automation. Flows are TOML files. Every process spawn and file write is approval-gated or allow-listed.

Free WireGuard VPN — Privacy.
Built on boringtun. You supply the profile. Keys live in the OS credential vault, never in the database. No subscription.

Productivity Catalog — Discovery.
Open-source alternatives and Claude Code templates in one search. The catalog produces terminal commands. It never executes them.

Add the Lucide icon next to each eyebrow. Icons (16px, stroke 1.5):

layout-grid

shield

play

code

terminal

sparkles

zap

lock

compass

5.5 Deep dive: command palette
A two-column section. Left: copy. Right: a static rendered command palette with three results.

Copy:

The command bar is the hero.

Open it with Alt+Space. Type three characters and the right app, action, or file appears. Press Enter to launch, Tab to switch groups, Ctrl+K for actions. The same bar opens the IDE, focuses the terminal, opens the AI panel, and runs Flows.

Right column: a rendered palette with:

A search input showing "br".

Three results: Brave, Brave beta, Breakpoint (dev tools).

Each result has the app icon monogram on the left, name in the middle, and monospace path on the right.

The active row is highlighted with --bg-selected and a 2px accent trace on the left edge.

5.6 Deep dive: IDE + terminal
A two-column section. Left: a compact IDE screenshot mock (reuse the IDE tab's structure but with more content). Right: a compact terminal mock.

Copy:

The editor and terminal open in the same window.

Monaco on the front, portable-pty on the back. One workspace per project, one terminal per workspace, one shortcut to toggle between them. Nothing is spawned with a shell string — every process is an explicit argument vector.

Add a small "Open the IDE tab in the preview above" link that programmatically selects the IDE tab. Same for the terminal.

5.7 Deep dive: local AI
Single column, wide. A code block showing the Ollama configuration, then the approval prompt.

Copy:

The AI runs on your machine by default.

Intrepid ships configured for Ollama at 127.0.0.1. No account, no key, no data leaving the machine. If you want a hosted model, OpenRouter is supported with your own key, and any OpenAI-compatible endpoint works. The assistant reads files, searches the workspace, and proposes terminal commands, and every destructive action requires an explicit Allow once / session / deny prompt.

Code block:

text
Copy
Download
# intrepid.config.toml
[ai]
provider = "ollama"
base_url = "http://127.0.0.1:11434"
model = "qwen2.5-coder:7b"
# openrouter is optional and off by default
# provider = "openrouter"
# model = "qwen/qwen3-coder:free"
5.8 Deep dive: Intrepid Flows
Two-column. Left: TOML. Right: prose and a single timeline.

Copy:

Automate the parts that repeat.

Flows are plain TOML files, versionable in git. A flow is a trigger and a list of actions. Every action that spawns a process or writes a file requires either an allow-list entry or a per-run approval. New flows start disabled and in dry-run mode.

5.9 Security & honesty
This is the section the plan requires and the page currently lacks. One wide section, no cards, no borders. Just text and a short list.

Copy:

Honest by default.

Intrepid asks for a lot: filesystem, process spawn, network, credentials, and optional AI tool calls. Here is exactly what it does with each.

Then seven short entries, each with a Lucide check or lock icon:

No silent execution. Every write, spawn, and tool call requires approval unless allow-listed.

Every path is validated. File operations are checked against registered workspaces. Processes are spawned with explicit argument vectors.

Minimal capabilities. Each Tauri module declares only the permissions it needs. No wildcard.

No remote content in the main webview. External content renders in a sandboxed webview.

Local-first. No telemetry, no cloud sync, no account. The only network calls are OpenRouter (your key) and catalog feeds.

Credentials in the OS keyring. VPN private keys never touch SQLite, logs, or exports.

Emergency disable. Strict browser policy is opt-in, always writes a restore script, and has a documented one-click rollback.

Add a footer line: Read the full security model → pointing to intrepid_project_plan.md#security-and-honesty-notes.

5.10 Comparison
A small, honest table. Not a checklist with green ticks everywhere — some rows say "—".

Intrepid Start menu Raycast Alfred
App library ✓ ✓ ✓ ✓
Brave-only policy ✓ — — —
Ad-free YouTube ✓ — — —
Built-in IDE ✓ — — —
PTY terminal ✓ — — —
Local-first AI ✓ — — —
Local automation ✓ — ✓ ✓
No telemetry ✓ partial partial partial
Open source ✓ — — —
Local-first storage ✓ ✓ ✓ ✓
Footnote in mono, --text-tertiary: Status as of April 2026. Raycast requires an account for cloud features. Alfred is macOS only.

5.11 Roadmap
A vertical list of milestones with status dots. Do not use a horizontal timeline graphic — it looks like a project management tool, not a landing page.

text
Copy
Download
●  Milestone 1   Shell and library              In progress
○  Milestone 2   Browser policy and YouTube     Next
○  Milestone 3   IDE                            Planned
○  Milestone 4   Terminal                       Planned
○  Milestone 5   AI assistant                   Planned
○  Milestone 6   Core tools and catalog         Planned
○  Milestone 7   Brave-derived utilities        Planned
○  Milestone 8   Intrepid Flows                 Planned
Status colors: --status-warning for in progress, --text-tertiary for planned.

Link "See the full milestone table" to intrepid_project_plan.md#milestones.

5.12 FAQ
Accordion using <details> / <summary>, no JavaScript required.

html
Copy
Download
Run
<details class="faq-item">
  <summary>Is this a YouTube Premium bypass?</summary>
  <p>No. Intrepid filters requests and cosmetic elements the same way Brave Shields already does in a normal tab. It does not forge Premium credentials, and the UI copy says so.</p>
</details>
Nine questions:

Is this a YouTube Premium bypass?

Is the VPN really free?

Does it work on macOS or Linux?

Can I use my own AI model?

Does it send any telemetry?

What if Strict mode locks me out?

Can I turn the browser policy off?

Do I need an account?

What happens when the AI proposes a terminal command?

Write each answer in the plan's voice — sentence case, no exclamation marks, honest about limits. The FAQ is where a skeptical reader is won over; the answers must be true.

5.13 Keyboard shortcuts + system requirements
Two columns.

Left — shortcuts (a definition list, kbd elements styled with --bg-raised, --border-subtle, --radius-xs):

Shortcut Action
Alt+Space Open the command bar
/ Focus search
Ctrl+K Actions
`Ctrl+`` | Toggle terminal | 
Ctrl+Shift+V Clipboard history
Tab Switch groups
Enter Launch
Esc Close
Right — requirements:

Windows 10 or 11

8 GB RAM minimum

200 MB disk

Brave Browser (for policy and YouTube)

Rust stable toolchain (for building from source)

Node 20+ and pnpm (for building from source)

Ollama (optional, for local AI)

Link "See the full setup guide" to the README.

5.14 Download CTA
Reuse the hero's CTA style. One primary button, not three.

text
Copy
Download
Download for Windows →
Underneath, in mono, --text-tertiary: v0.1.0 · pre-alpha · 4.8 MB · MIT

5.15 Footer
Currently two lines. Expand to four groups:

text
Copy
Download
Intrepid                            Resources                    Community
MIT licensed                        Plan                         GitHub
Local-first, zero telemetry         Security model               Discussions
                                    Roadmap                      Issues
                                    Keyboard shortcuts
Each group: 12px label in --text-tertiary, then 13px links in --text-secondary.

Add one line at the very bottom, centered, in mono:

Built with Tauri v2 and Rust · Brave-derived utilities do not fork Brave · MIT

6. New files
Path Purpose
/favicon.svg Simplified wordmark mark (the 2px ember trace + a small I).
/favicon.ico 32×32 fallback.
/og-image.svg 1200×630 OG image, or a source SVG to convert to PNG.
/og-image.png 1200×630 raster (recommended for social).
/robots.txt Allow all crawlers, disallow /preview/.
/sitemap.xml Single URL sitemap for the landing page.
/fonts/Geist-Variable.woff2 Self-hosted variable font.
/fonts/GeistMono-Variable.woff2 Self-hosted variable font.
/tokens.json The file already referenced in styles.css's header comment. Export the tokens as JSON.
/CHANGELOG.md Optional, linked from the footer.
Do not add a /compare.html page. Keep comparison as a section.

7. Files to modify — change list
index.html
Add <meta name="color-scheme" content="dark light">.

Add OG and Twitter meta tags.

Add <link rel="icon" href="/favicon.svg" type="image/svg+xml"> and the .ico fallback.

Add <link rel="preload" href="/fonts/Geist-Variable.woff2" as="font" type="font/woff2" crossorigin>.

Remove the Google Fonts <link> tags.

Add a skip link as the first element inside <body>.

Restructure hero (new headline, subhead, trust row, quick-start).

Replace the single preview with seven tabs.

Replace 3-feature row with 9-feature grid.

Add sections 5.5 through 5.13 in order.

Rewrite the footer.

styles.css
Add self-hosted font-face declarations.

Add .preview-tabs styles and the tab underline animation.

Add .ide-mock, .terminal-mock, .ai-mock, .flows-mock, .catalog-mock, .vpn-mock.

Add .quickstart, .copy-btn, .trust-row.

Add .deep-dive, .security-list, .comparison-table, .roadmap-list, .faq-item, .shortcuts-table, .footer-grid.

Add .visually-hidden utility.

Fix .accent-dot[aria-checked="true"] active ring.

Add .term-cursor blink animation, gated on prefers-reduced-motion.

Add the three new signature motion moments and nothing else.

app.js
Wrap all DOM lookups in a single init() called on DOMContentLoaded.

Add localStorage persistence for theme, accent, and active tab.

Add aria-pressed / aria-checked sync.

Add tab switching.

Add copy-to-clipboard helper with toast.

Add "select tab" links in the deep-dive sections.

Fix group counts to be computed from the filtered list.

Add a graceful fallback if any element is missing (log a warning, do not throw).

vercel.json
Add Content-Security-Policy allowing self, fonts.gstatic.com is no longer needed.

Add Permissions-Policy: camera=(), microphone=(), geolocation=().

Add Strict-Transport-Security: max-age=31536000; includeSubDomains.

Add a rewrite for /plan → the GitHub blob URL (optional; nice for clean links).

CSP to add:

text
Copy
Download
"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
8. New component specs
.preview-tabs
css
Copy
Download
.preview-tabs {
  display: flex;
  gap: var(--space-3);
  height: 100%;
  align-items: center;
  overflow-x: auto;
  scrollbar-width: none;
}
.preview-tabs::-webkit-scrollbar { display: none; }
.preview-tabs [role="tab"] {
  position: relative;
  height: 100%;
  padding: 0 var(--space-2);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--text-tertiary);
  background: none;
  border: none;
  cursor: pointer;
}
.preview-tabs [role="tab"][aria-selected="true"] {
  color: var(--text-primary);
}
.preview-tabs [role="tab"][aria-selected="true"]::after {
  content: "";
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--accent-default);
  border-radius: var(--radius-full);
  animation: tab-underline var(--motion-fast) var(--ease-out);
}
@keyframes tab-underline {
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
}
.code
css
Copy
Download
.code {
  margin: 0;
  padding: var(--space-4);
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 18px;
  color: var(--text-secondary);
  background: var(--ink-950);
  overflow-x: auto;
  white-space: pre;
}
.tok-key  { color: var(--accent-text); }
.tok-fn   { color: var(--text-primary); }
.tok-type { color: var(--text-secondary); }
.tok-str  { color: var(--status-success); }
.tok-bool { color: var(--accent-text); }
.terminal-mock
css
Copy
Download
.terminal-mock {
  margin: 0;
  padding: var(--space-4) var(--space-5);
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 18px;
  background: var(--ink-950);
  color: var(--text-secondary);
  min-height: 180px;
}
.term-prompt { color: var(--status-success); }
.term-muted  { color: var(--text-tertiary); }
.term-cursor {
  display: inline-block;
  width: 7px;
  height: 14px;
  background: var(--text-primary);
  vertical-align: -2px;
  animation: blink 1.1s steps(2) infinite;
}
@keyframes blink { to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .term-cursor { animation: none; } }
.ai-tool-call
css
Copy
Download
.ai-tool-call {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  margin-top: var(--space-3);
}
.ai-tool-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-2);
}
.ai-tool-status { color: var(--text-tertiary); }
.ai-tool-status.approved { color: var(--status-success); }
.ai-tool-status.denied   { color: var(--status-danger); }
.ai-tool-target {
  font-size: 12px;
  color: var(--text-tertiary);
  margin-bottom: var(--space-3);
}
.ai-tool-actions {
  display: flex;
  gap: var(--space-2);
}
.comparison-table
css
Copy
Download
.comparison-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.comparison-table th,
.comparison-table td {
  text-align: left;
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--border-subtle);
}
.comparison-table th {
  font-family: var(--font-mono);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-tertiary);
  font-weight: 500;
}
.comparison-table td:not(:first-child) {
  text-align: center;
  font-family: var(--font-mono);
  color: var(--text-secondary);
}
.faq-item
css
Copy
Download
.faq-item {
  border-bottom: 1px solid var(--border-subtle);
  padding: var(--space-4) 0;
}
.faq-item summary {
  cursor: pointer;
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 15px;
  font-weight: 500;
}
.faq-item summary::-webkit-details-marker { display: none; }
.faq-item summary::after {
  content: "+";
  font-family: var(--font-mono);
  color: var(--text-tertiary);
  transition: transform var(--motion-fast) var(--ease-out);
}
.faq-item[open] summary::after {
  content: "−";
  transform: rotate(180deg);
}
.faq-item p {
  margin: var(--space-3) 0 0;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 20px;
  max-width: 640px;
}
9. Acceptance criteria
The enhancement is complete when:

All seven preview tabs render and switch correctly.

Theme and accent survive a page reload via localStorage.

The accent dots show an active ring on the currently selected accent.

The Light/Dark button uses an icon and aria-pressed, not a text label.

The quick-start copy button copies the command and shows "Copied" for 1.2s.

The feature grid contains nine cells, each with a Lucide icon, a mono eyebrow, a title, and two sentences.

The deep-dive sections (5.5–5.8) link back to the corresponding preview tab.

The security section lists all seven entries.

The comparison table renders honestly, with at least three "—" cells.

The roadmap shows eight milestones with correct status colors.

The FAQ has nine <details> items that open and close.

Keyboard shortcut table and system requirements render.

Footer has four link groups.

prefers-reduced-motion disables the tab underline animation, the terminal cursor blink, and the policy dot pulse.

No px font sizes outside the token set. No hex colors outside styles.css's token block.

Google Fonts CDN is gone; fonts load from /fonts/.

OG tags, Twitter card, JSON-LD SoftwareApplication schema, and favicon are present in the head.

robots.txt and sitemap.xml exist at the root.

vercel.json includes the CSP, HSTS, and Permissions-Policy headers.

Lighthouse scores on desktop: Performance ≥ 95, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95.

10. Testing checklist
□ Theme toggle cycles dark → light → dark, persists across reload, respects OS preference on first visit.
□ Accent dots: ember, moss, steel. Each selection persists across reload.
□ All seven tabs render without layout shift.
□ Tab underline animates on click, not on page load.
□ Terminal cursor blinks once per second; disabled under reduced motion.
□ AI approval buttons change the status color and hide the actions on click.
□ Copy button copies the exact string and clears the toast after 1.2s.
□ Deep-dive links to the IDE and terminal tabs select the right tab and scroll into view.
□ FAQ opens and closes without any JavaScript.
□ Tab key moves through all interactive elements in logical order.
□ Focus ring is visible on every button, link, input, and tab.
□ Every image and SVG has alt or aria-hidden="true".
□ Page works with JavaScript disabled for the static content (hero, features, security, comparison, roadmap, FAQ, footer). Only the interactive preview, theme toggle, and accent dots degrade.
□ No horizontal scroll at 320px, 768px, 1024px, 1440px.
□ No console errors on load.
□ view-source: shows the OG tags and JSON-LD.
11. Priority matrix
Priority Item Effort
P0 Fix theme toggle, accent active state, Soft "Active" badge 1h
P0 localStorage persistence 30m
P0 Seven-tab preview 6h
P0 Nine-feature grid 2h
P0 Security & honesty section 2h
P0 FAQ 2h
P0 OG tags, favicon, JSON-LD, robots, sitemap 2h
P1 Deep dives 5.5–5.8 6h
P1 Comparison table 2h
P1 Roadmap 2h
P1 Keyboard shortcuts + requirements 1h
P1 Self-hosted fonts 1h
P1 CSP and headers in vercel.json 30m
P2 Quick-start copy button 1h
P2 Footer restructure 1h
P2 New signature motion moments 1h
P3 Download CTA refinement 30m
Ship P0 as one commit. Ship P1 as a second commit. P2 and P3 can land incrementally.

12. What to keep exactly as it is
The current landing page does several things well. Do not change them:

The existing token block in styles.css. Add new tokens only if strictly necessary; do not restructure.

The wordmark trace (2px ember vertical bar).

The bordered feature-grid pattern (border-divided, not shadowed cards).

The interactive policy chip in the preview titlebar.

The monospace eyebrow above section labels.

The absence of gradients, glassmorphism, and hero-sized type.

The prefers-reduced-motion block.

The current 1080px container width.

If any change above conflicts with one of these, keep the original.

13. One-sentence summary
Turn the current landing page from a quiet three-feature preview into an honest, dense, seven-tab tour of the full Intrepid product — without adding a single color, gradient, shadow, or exclamation mark that the design language does not already permit.
