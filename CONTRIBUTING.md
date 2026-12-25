# Contributing to Orbit Desk Lab

For the independent checker, start with `node scripts/review.mjs examples/review.json` on Node.js 24. Keep `src/ticket.ts` free of browser state and vendor imports. In `tests/review.test.mjs` exercise a multi-word label, punctuation, multiline text and an absent answer. A supplied field name must survive the trip through the real worker.

For the complete suite run `npm ci --ignore-scripts`, `npm run check` and `npm test`. The test script builds the UI and the pipe worker first. When changing dispatch behavior, also open `index.html`, select a draft and compare the requested items with the returned checklist. Use only fictional prompts and accounts.

## Review the dependency boundary

Inspect `build/reuse.json` before and after changing imports. Explain any new vendor input and its provenance. Keep vendor files unchanged until their owners and terms have been established. Do not include the generated app, the worker bundle, screenshots, media or browser storage in a contribution.

In your change description include the example request, expected missing names, observed exit status and the commands you ran.

## Review and rights

Use a focused branch. Explain the observed problem, why the fix works and which checks you ran. Add only material you have permission to contribute. Identify the author, source and terms for any new file or dependency. Keep existing notices. Follow [the file-level license list](LICENSING.md) and use [private reporting](SECURITY.md) for sensitive issues.
