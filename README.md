# Orbit Desk Lab

**An editorial workspace for League of Legends coverage.** I use the same replay to test several story ideas before committing to a script.

**[Source license and exclusions](LICENSING.md)** — MIT covers the listed dispatch, worker, interface and test code. The legacy vendor tree, specified theme and identity components, data and media are excluded. The full browser bundle has no project-wide MIT grant.

## Check a reply without the desk

With Node.js 24, run this command from the repository root. It uses built-in Node APIs and the [field parser](src/ticket.ts), so it works without npm installation, a browser or the legacy modules.

```
node scripts/review.mjs examples/review.json
```

The [fixture](examples/review.json) asks for an opening question, a source time and missing evidence. The result contains three fields and an empty `missing` array. Delete the last response line in a copy to see `Missing evidence` reported as missing.

Pass a JSON file or pipe one object through stdin. Both `deliver` and `reply` must be strings. Separate field names with commas, semicolons or newlines. Spaces inside names are kept. Start each answer with its exact label and a colon. Continuation lines stay with the last recognized label.

| Exit | Meaning |
| --- | --- |
| 0 | Every requested field has text |
| 1 | Invalid input or unreadable file |
| 2 | The JSON report identifies missing answers |

## Build the local browser prototype

The full browser build uses earlier modules with unresolved licensing. See [licensing and attribution](LICENSING.md) before considering redistribution.

```
npm ci --ignore-scripts
npm run check
npm test
```

Tests call `npm run build`, run the worker and feed its output into the checker. Open the resulting `index.html` locally in Chrome or Edge. The prototype uses fictional accounts, local storage and [rule-based replies](src/engine.ts). It does not publish to external platforms. `build/reuse.json` records the vendor inputs contributing to the browser script.

![Orbit Desk showing five ways to cover a fictional mid-jungle debut](preview/ideas.png)

## One play, five possible stories

In the sample assignment, a new mid-jungle duo arrives at a river fight. I start six seconds earlier. The order of the rotations, the wave and the available vision tell different stories.

| Editorial question | What I would check |
| --- | --- |
| Who left mid first? | Sync the game clock and minimap. Find the first movement away from lane. |
| Who made the call? | Compare both perspectives. Without team comms, leave the caller unidentified. |
| Was the roam worth it? | Compare missed CS and experience against objectives secured. |
| What if mid had stayed? | Pause at the decision point. Label the hypothetical before showing the actual play. |
| Did a ward change the route? | Replay with team vision, then compare against the spectator view. |

## Try the workflow

Open **Mid-jungle debut** in Today. Scroll through the angles or choose **Compare**. Pick a question, add a source requirement and create a draft. A useful brief asks for a replay timestamp, the two player paths and any missing evidence.

The [assignment logic](src/dispatch.ts) separates a response into the requested items. An editor can see which items still need work, return a draft with a specific reason and review the next version. [Sample history](src/sample.ts) lets you explore that process without a real account.

Explore [story data](src/state.ts), the [comparison view](src/Angles.tsx) and the [selection wheel](src/Wheel.tsx).

## Project notes

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Version and roadmap](ROADMAP.md) · [Licensing and attribution](LICENSING.md)
