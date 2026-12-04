# Intrepid — Brave-derived utilities

Selected Brave capabilities applied inside Intrepid. Intrepid does not fork or bundle Brave; it reuses Brave's open-source Rust libraries and replicates Brave's behavioral patterns. Brave source: `github.com/brave/brave-browser`.

## 10.1 Free WireGuard VPN client

Brave's VPN is a WireGuard-based system service. Intrepid provides the **client infrastructure** for free WireGuard protocols, not a paid VPN backend.

- **Client:** `wireguard-rs` or `boringtun` (Cloudflare userspace WireGuard).
- **Profiles:** local file or user-supplied `.conf`. No accounts. Profiles in SQLite; private key in the OS credential vault via the `keyring` crate.
- **Server sources:** Intrepid ships a **profile importer**, not a fleet of servers. Users paste a config from a free public node list, import a self-hosted config, or use `wireproxy` for a local SOCKS5 proxy that routes Brave-app-mode YouTube and IDE traffic without a system-wide tunnel.
- **Module:** `src-tauri/src/vpn/` (`wireguard.rs`, `profile.rs`, `proxy.rs`, `commands.rs`).
- **Commands:** `vpn_connect`, `vpn_disconnect`, `vpn_status`, `vpn_import_profile`.
- **UI:** a VPN panel in Settings with three tabs: Profiles, Status, Routing. A quiet status chip next to the browser-policy chip: "VPN · connected · ams-1".
- **Honesty:** no kill switch is claimed unless the user enables a system firewall rule explicitly. Free public nodes vary in speed and reliability; the UI states this.

## 10.2 Ad-free YouTube playback

Brave's ad blocking is powered by `adblock-rust`, a Rust engine supporting Adblock Plus syntax (EasyList, EasyPrivacy), cosmetic filtering, and uBO extensions.

- **Two layers:**
  1. Brave's built-in Shields are enabled by default in the dedicated `--user-data-dir` profile.
  2. A local SOCKS5 proxy backed by `adblock-rust` runs inside Intrepid. Brave launches with `--proxy-server=socks5://127.0.0.1:<port>`. Intrepid filters proxied requests and rewrites responses for cosmetic rules.
- **Filter lists:** EasyList and EasyPrivacy by default (downloaded on first run, cached locally). Custom lists in Settings → Player → Filters.
- **YouTube cosmetic filters:** a small curated list of player-element filters (skip-button acceleration, ad-slot removal) applied through response rewriting.
- **Module:** `src-tauri/src/youtube/adblock/` (`engine.rs`, `proxy.rs`, `filters.rs`, `commands.rs`).
- **Honesty:** filters requests and cosmetic elements the way Brave does. Does **not** forge Premium credentials. UI label: "Ad-free playback · Brave Shields + Intrepid filters."
- **UI:** the "Now playing" strip gains a filter-status segment: `Filters · 2 lists · 148 rules`. Clicking it opens a compact panel showing blocked count, matched cosmetic rules, and per-list toggles.

## 10.3 Per-app link routing (Shields-style policy)

Each app has a `link_policy` column: `open_in_brave` (default), `open_in_brave_app_mode`, `block_external`. The `policy` module evaluates the rule before spawning Brave. Mirrors Brave's per-site shield settings applied to the launcher context.

## 10.4 HTTPS-only enforcement (`HttpsGuard`)

Every URL from the catalog and from AI tool calls passes through `HttpsGuard` before it reaches the terminal or Brave. `http://` is rewritten to `https://` with a one-line notice. If HTTPS fails, the link is blocked with a clear message — never silently downgraded. Implemented in `src-tauri/src/policy/https_guard.rs`.

## 10.5 Fingerprinting noise for IDE previews

Brave randomizes browser APIs and adds noise to high-entropy surfaces. The IDE's markdown preview and future web-link preview can apply the same principle: inject a small script that adds per-session noise to `navigator` properties and canvas `toDataURL` output. Optional and off by default. Labeled "Fingerprinting noise for preview" with a note that it may break some previews. Direct port of the Farbling pattern.

## 10.6 Tor-assisted private sessions

Private session option when launching the YouTube player or opening a catalog link in Brave. The Brave process starts with `--incognito` and, optionally, routes through a local Tor SOCKS5 proxy (`--proxy-server=socks5://127.0.0.1:9050`). UI label: "Private · Tor routing." Carries Brave's own caveat: "Tor routing is a proxy. It does not include Tor Browser's full protections." No claim of anonymity beyond what the proxy provides. If no local Tor daemon is running, the option is disabled with a link to install Tor.

## 10.7 Session-only storage

Brave's "forget me when I close this site" pattern applied to local state.

- A "Session-only" toggle for assistant conversations: when enabled, the conversation is held in memory and deleted when the workspace closes. Default is persistent local storage, with an explicit "Forget on close" option.
- Catalog query cache uses a short TTL and a "Clear cache on exit" toggle in Settings.
