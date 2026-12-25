# Licensing and attribution

Copyright (c) 2026 1665740435-Mantou

The copyright holder licenses the original project code in the files listed below under the [MIT License](LICENSES/MIT.txt), subject to the exclusions on this page. This includes earlier and newly added code, whether written directly or with AI assistance, to the extent the holder has the right to license it.

The list applies even where a file has no SPDX header. A listed file can contain excluded material. Include the MIT copyright and permission notice with copies or substantial portions of the covered code. Preserve all existing notices.

## Covered source files

Paths are relative to the repository root. Only the listed paths are included.

### Build, command and tests

- [`build.mjs`](build.mjs)
- [`scripts/review.mjs`](scripts/review.mjs)
- [`tests/review.test.mjs`](tests/review.test.mjs)

### Dispatch, state and worker logic

- [`src/chat.ts`](src/chat.ts)
- [`src/dispatch.ts`](src/dispatch.ts)
- [`src/engine.ts`](src/engine.ts)
- [`src/state.ts`](src/state.ts)
- [`src/ticket.ts`](src/ticket.ts)
- [`src/worker.ts`](src/worker.ts)

### Views and interaction

- [`src/Accounts.tsx`](src/Accounts.tsx)
- [`src/Angles.tsx`](src/Angles.tsx)
- [`src/Decision.tsx`](src/Decision.tsx)
- [`src/Delivery.tsx`](src/Delivery.tsx)
- [`src/Dialogs.tsx`](src/Dialogs.tsx)
- [`src/Inbox.tsx`](src/Inbox.tsx)
- [`src/Publish.tsx`](src/Publish.tsx)
- [`src/Team.tsx`](src/Team.tsx)
- [`src/ToolWheel.tsx`](src/ToolWheel.tsx)
- [`src/Trends.tsx`](src/Trends.tsx)
- [`src/Wheel.tsx`](src/Wheel.tsx)
- [`src/Wipe.tsx`](src/Wipe.tsx)
- [`src/main.tsx`](src/main.tsx)

### Motion, feedback and layout

- [`src/motion.ts`](src/motion.ts)
- [`src/tick.ts`](src/tick.ts)
- [`src/transitions.ts`](src/transitions.ts)
- [`src/dispatch.css`](src/dispatch.css)
- [`src/interactions.css`](src/interactions.css)
- [`src/motion.css`](src/motion.css)
- [`src/theme.css`](src/theme.css)
- [`src/ui.css`](src/ui.css)
- [`src/wheel.css`](src/wheel.css)

## Scope limits

Files outside the list receive no new license here. This includes the documentation, repository metadata, CI workflows and JSON configuration. Third-party and unverified external code, dependencies, data and fixtures, identity marks, fonts, artwork, images, audio, video and other media are excluded even when embedded in a listed file. MIT covers the test logic. Test inputs and generated media stay outside the grant.

Imports, builds and bundled copies do not extend this grant. Existing licenses and copyright notices continue to apply. No trademark or endorsement rights are granted.

## Whole files and directories excluded

The exclusions below apply to the entire path, including code embedded in the file. The earlier source and its redistribution terms have not been verified for the legacy components.

| Paths | Reason for exclusion |
| --- | --- |
| `vendor/orbitdesk/**` | All 23 tracked files belong to a legacy snapshot with no accompanying license in this checkout. Establish its upstream revision, owners and terms separately. |
| `src/looks.ts`, `src/themes.css`, `src/themes/Dial.tsx` | Source comments identify ported looks and earlier transport styles and controls. The separately listed `src/theme.css` is a different file. |
| `src/themes/glyphs.tsx`, `src/themes/observatory.ts` | The files identify copied lettering, sprites or observatory code. |
| `src/themes/art.tsx` | Composes legacy glyphs, sprites and observatory rendering with decorative graphics and stock backgrounds. |
| `src/common.tsx` | Combines the application mark, avatar drawings and a vendor brand-icon re-export. Held out in full to keep identity artwork separate. |
| `src/sample.ts`, `examples/review.json` | Demo history and the review fixture. |
| `assets/**`, `preview/**` | Both MP4 clips, eight WebP files including theme art, the Orbit SVG and the preview PNG. No asset grant is made. |

## Boundaries inside listed files

- The project's own integration code in `src/Accounts.tsx`, `src/Inbox.tsx` and `src/state.ts` is covered. Imported or re-exported vendor implementations, types, datasets and any copied portions remain excluded. The same boundary applies to views that call the excluded components.
- Exclude demo accounts, handles, metrics, projects, angles, task records and sample prompts in `src/state.ts`, the `samples` series in `src/Trends.tsx`, sample dialogue and canned replies, and the route artwork in `src/Angles.tsx` (`lines` and the diagram in `Tactics`). The data-handling, dispatch, rule evaluation and view logic is covered.
- The synthesis and playback implementation in `src/tick.ts` is covered. Sound assets and audio output are excluded, as are logos, service or platform identities, fonts and game branding.

The standalone checker runs without vendor imports. The browser build does include legacy code. The inspected `build/reuse.json` reported 15 vendor inputs contributing bytes. That report describes bundle contents only. Check all inputs and their notices before redistributing a build. The MIT grant does not cover the assembled application as a whole.

## Dependency notices

React, React DOM, Motion, fflate, Zod and esbuild carry their own MIT notices. The installed lucide-react LICENSE contains both the Lucide ISC notice and the MIT notice for the listed Feather icons. Retain both if distributing covered icons. Playwright Core and TypeScript carry Apache-2.0 terms. The earlier sharp and libvips dependency tree included LGPL-related labels and is absent from the new lock. This does not change terms for earlier builds.
