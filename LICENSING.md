# Licensing and attribution

**MIT applies only to the source files below.** Each has an SPDX header. The [MIT text](LICENSES/MIT.txt) uses the public account name `1665740435-Mantou` for the copyright notice.

- [`src/ticket.ts`](src/ticket.ts)
- [`scripts/review.mjs`](scripts/review.mjs)
- [`tests/review.test.mjs`](tests/review.test.mjs)

This is the complete list for this revision. Only original contributions that the holder is entitled to license are covered. Everything else retains its existing terms. No license is added for unlisted files, data, artwork, fonts, marks or dependencies. An import or build step does not extend the grant. Preserve existing copyright notices.

## Legacy code and browser build are on hold

The standalone field parser and its command can run without the browser build. The worker integration test invokes existing code that is outside the grant.

| Material | Local evidence and decision |
| --- | --- |
| `vendor/orbitdesk/src/` | 23 files with no accompanying license or provenance record in this snapshot. Retain unchanged. Identify the upstream revision, copyright owners and redistribution terms. |
| `src/looks.ts`, `src/themes.css`, `src/themes/Dial.tsx` | Comments point to earlier looks, transport controls and styles. Review the originating files and adaptations. |
| `src/themes/glyphs.tsx`, `src/themes/observatory.ts` | Source comments describe copied pixel lettering, sprites and observatory code. Obtain the original authorization or replace them independently. |
| Other earlier source, including `src/dispatch.ts` | Changes to the parser wiring grant no license to the existing application. Confirm provenance separately. |
| `assets/a.mp4`, `assets/b.mp4`, their two WebP stills, `assets/debut.webp`, five files under `assets/themes/`, `assets/orbit.svg`, `preview/ideas.png` | No permission record found for these clips, illustrations, mark or screenshot. Check creators, underlying art and branding. Keep all outside the grant. |

The local build's `build/reuse.json` lists 15 vendor modules contributing bytes to the browser script. Tree shaking does not resolve provenance. Keep `build/`, `index.html` and `desktop/worker.cjs` out of distributions until the relevant inputs have been reviewed. Do not present the full browser app as MIT.

## Dependency and identity notes

React, React DOM, Motion, fflate, Zod and esbuild carry their own MIT notices. The installed lucide-react LICENSE contains both the Lucide ISC notice and the MIT notice for the listed Feather icons. Retain both if distributing covered icons. Playwright Core and TypeScript carry Apache-2.0 terms. The earlier sharp and libvips dependency tree included LGPL-related labels and is absent from the new lock. This does not change terms for earlier builds.

No font binaries are included. Review local font use and the copied pixel lettering separately. Platform logos, game names, AI service names and account branding are outside the grant. The browser demo simulates activity and does not establish affiliation.
