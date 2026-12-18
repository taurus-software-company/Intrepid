# Intrepid — Design tokens

Every UI value in Intrepid comes from this file. No hard-coded colors, spacing,
font sizes, or radii anywhere else. If you need a new token, add it here first,
then use it.

## Palette — dark (default)

| Token | Value | Use |
|---|---|---|
| `--ink-900` | `#0F0F10` | App background |
| `--ink-850` | `#121214` | Sidebar / rail |
| `--ink-800` | `#17171A` | Raised surface, panels |
| `--ink-750` | `#1D1D21` | Hover surface |
| `--ink-700` | `#242429` | Active surface |
| `--line-subtle` | `#26262B` | Hairline borders |
| `--line-strong` | `#34343A` | Focused borders |
| `--text-primary` | `#ECEAE6` | Primary text |
| `--text-secondary` | `#9A9892` | Secondary text |
| `--text-muted` | `#6B6964` | Metadata, counts |
| `--accent` | `#C46A3A` | Ember orange — primary accent |
| `--accent-soft` | `#C46A3A22` | Accent tint for focus rings, active traces |
| `--danger` | `#B5483C` | Destructive actions |
| `--success` | `#5E8C61` | Policy status, VPN status, flow success |

## Palette — light

| Token | Value |
|---|---|
| `--ink-900` | `#F6F5F2` |
| `--ink-850` | `#F1EFEA` |
| `--ink-800` | `#EAE7E1` |
| `--ink-750` | `#E2DED6` |
| `--line-subtle` | `#D9D5CD` |
| `--line-strong` | `#C4BFB5` |
| `--text-primary` | `#1C1B18` |
| `--text-secondary` | `#5C5952` |
| `--text-muted` | `#8A857C` |
| `--accent` | `#A94F24` |
| `--accent-soft` | `#A94F2418` |

**Accent rationale:** Ember orange is warm, distinctive, and does not appear in
the default Tailwind/shadcn blue or purple range. Used sparingly: focus rings,
active-group trace, and primary buttons only.

## Type scale

| Token | Size / line height | Use |
|---|---|---|
| `--text-xs` | 12 / 16 | Metadata, counts, captions |
| `--text-sm` | 13 / 18 | Secondary UI, labels |
| `--text-base` | 15 / 22 | Primary UI, body |
| `--text-lg` | 18 / 24 | Section titles |
| `--text-xl` | 24 / 30 | View titles, not hero text |

## Fonts

- **UI sans:** Geist or Instrument Sans. Ship locally as `.woff2`. Not Inter.
- **Mono:** Geist Mono or JetBrains Mono. Ship locally.
- **Weights:** 400, 500. Avoid 600+ except small uppercase labels.
- **Letter-spacing:** `-0.01em` to `-0.02em` on 18px and 24px sizes.

## Spacing (4px grid)

`--space-1` 4px, `--space-2` 8px, `--space-3` 12px, `--space-4` 16px,
`--space-5` 20px, `--space-6` 24px, `--space-8` 32px, `--space-10` 40px,
`--space-12` 48px.

## Radii

- `--radius-sm` 6px — buttons, inputs.
- `--radius-md` 8px — panels, menus.
- `--radius-lg` 10px — modals, large surfaces.

App icons keep native shape with a 4px mask only if needed. No pills except
status chips.

## Depth and borders

- Depth from surface tone shifts, not shadows.
- 1px hairline borders via `--line-subtle`.
- Focused elements: `--line-strong` plus a 2px `--accent-soft` ring.
- Inner highlight on raised panels: `inset 0 1px 0 #FFFFFF08` (dark) /
  `inset 0 1px 0 #FFFFFF80` (light).

## Motion

- Hover / focus: 120ms `cubic-bezier(0.2, 0, 0, 1)`.
- Panel open / close: 200–240ms ease-out. Animate opacity and transform only.
- Respect `prefers-reduced-motion: reduce` — disable all non-essential motion.
- No spring physics. Subtle press-down `scale(0.985)` (80ms) on buttons.

## Icons

Lucide or Phosphor, 1.5px stroke, sizes 14 / 16 / 18 / 20. App icons as-is,
slightly rounded, no colored backing circles. No emoji as icons.

## Hard "no" list

- No purple-to-blue or pink gradients, no gradient text, no glowing neon borders.
- No glassmorphism blobs, orbs, or blurred decorative shapes.
- No emoji as icons or section decoration.
- No generic card grids with identical shadows, radii, and icon-in-a-circle.
- No oversized hero text, no "Welcome back!" copy, no lorem filler.
- No default Tailwind/shadcn look. No Inter on white with blue buttons.
- No excessive rounded corners, no heavy drop shadows.
- No bounce / spring animations on everything.

## Signature element

A thin ember-orange vertical trace (2px wide, 16–24px tall) marking the active
group in the left rail and the active workspace tab in the IDE. The only place
accent persists. A small monospace wordmark — `intrepid` in Geist Mono 13px,
letter-spaced `0.02em` — sits in the titlebar left, next to the window controls.

## Signature motion moments (only these)

- Command bar open: the active group's accent trace animates 16→24px over 120ms.
- Terminal focus: the terminal's top hairline shifts to `--accent-soft`.
- Catalog selection: detail pane fades in over 160ms.
- VPN connect: the VPN chip's dot pulses once (200ms) then rests.
- Flow run: the flow row shows a 1px accent progress line draining over the run.

## Monaco theme

The Intrepid Monaco theme is generated from the same CSS variables so the
editor tracks light/dark/auto and the accent automatically. Do not ship a
hard-coded Monaco theme JSON.
