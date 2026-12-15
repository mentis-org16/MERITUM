# MERITUM design system

## Inspected source
The live Mentis AI reference at https://mentisai-delta.vercel.app/ was inspected on 15 December 2026. Computed styles and its loaded Next.js stylesheet were inspected directly. The reference uses square corners, thin grey rules, generous whitespace and near-monochrome surfaces.

## Brand tokens

| Token | Value | Use |
|---|---|---|
| Paper | `#f7f7f9` | Page surface |
| Ink | `#1d1d1d` | Main text, primary buttons, footer |
| Ink soft | `#2c2c2e` | Subdued dark surface |
| Muted | `#616162` | Body supporting copy |
| Mid | `#a1a1a2` | Input edges and secondary separators |
| Rule | `#d5d5d6` | Borders and dividers |
| Surface | `#e8e8e9` | Quiet grouped surfaces |

Fonts are local system stacks from the reference: display `"Helvetica Neue", Helvetica, Arial, sans-serif`; body `Arial, Helvetica, sans-serif`; metadata `"SFMono-Regular", Consolas, "Liberation Mono", monospace`. No external font download is required.

## Type scale
Large display headings use responsive 40–76 px on product pages (reference marketing hero 96 px desktop, 550 weight, approximately -0.075em tracking). Section headings 24–32 px; body 15 px / 1.65; controls 14–15 px; helper text 12 px; uppercase mono labels 10 px with 0.1em tracking. We use `clamp()` for fluid headings.

## Spacing, surfaces, controls
Main horizontal gutter is `clamp(20px, 5.5vw, 82px)` with a 1280 px content maximum. Layout uses a 12-column grid on desktop and a single reading order on small screens. Common spacing steps are 8, 12, 16, 24, 36, 52, 72 px. Borders are 1 px solid `#d5d5d6`; corners are square (0 px). Buttons and fields have 48 px minimum target height, persistent labels and visible focus. Primary action is ink on paper; secondary controls remain outline-only. Motion is short and reduced-motion aware.

## Application of Swiss principles
MERITUM uses numbered process labels, aligned columns, crisp rules and a restrained status system. Flat grouped sections replace generic floating cards. Scores and report findings are aligned data, not decorative charts. At 360 px the grid collapses without reducing reading sizes or adding horizontal scroll. Black/white emphasis follows the actual Mentis AI reference rather than a substituted SaaS palette.
