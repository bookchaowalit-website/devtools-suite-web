# Devtools Workbench design

## Identity (2026-12-11): a workshop toolbox

**In one line:** steel grey and safety yellow, with tool tabs and the tool list drawn as labelled toolbox drawers.

- **Fonts:** Archivo (text and headings; headings 800 with the width axis at 108%, like stencilled labels) and
  Space Mono (labels, tabs, links in the bar and footer, code), from `app/fonts.ts`, files in `public/fonts`.
- **Where:** `app/identity.css`, loaded after `app/workbench.css`. It overrides the `--wb-*` tokens and a few shell
  rules; the Workbench structure, sizes and rules in `WORKBENCH.md` stay.

| Role | Light | Dark | Contrast light / dark |
|---|---|---|---|
| page `--wb-bg` (brushed steel, faint vertical grain) | #e4e7ea | #15181c | — |
| surface `--wb-surface` (panes, drawers) | #f7f8f9 | #1f242a | — |
| text `--wb-fg` | #16191d | #eef1f4 | 14.2 / 15.7 on page, 16.6 / 13.8 on surface |
| muted `--wb-muted` | #4a525c | #a7b0ba | 6.4 / 8.1 on page, 7.5 / 7.1 on surface |
| links `--wb-accent` | #1d4f7a | #ffd23f | 6.9 / 12.3 on page, 8.1 / 10.8 on surface |
| safety yellow (main button, open tab) | #ffcc00 | #ffcc00 | dark text on it 11.7 / 11.8 |
| success / danger text | #15692e / #b3191f | #30d158 / #ff6961 | 5.5 / 5.5 on page (light); 7.7 / 5.5 on surface (dark) |
| control edges `--wb-field-line` | #6b7480 | #6f7a87 | 3.8 / 4.1 on page, 4.5 / 3.6 on surface (UI needs 3:1) |
| focus ring | #16191d | #ffd23f | 14.2 / 12.3 on page; yellow 11.5 on the bar; page colour on the Undo toast, 14.2 / 15.7 |
| suite bar | #1b1f24, white brand, yellow links | same | 16.6 and 11.5 |

- **Signature:** tool tabs (every segmented control) are drawer labels: mono plates in a steel rail (labels keep their own case: Hash Generator has both `hex` and `HEX`), the open
  one safety yellow. On the home page every tool is a drawer front: a coloured job stripe on the left (the existing
  per-job tones), the tool name on a label plate, the path, and a handle at the bottom. The suite bar carries a
  black-and-yellow hazard stripe.
- Kept: routes, text, behaviour, 44px targets, 3px focus rings, reduced motion and forced colors.
