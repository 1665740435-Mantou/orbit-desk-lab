# Orbit Desk Lab

**An editorial workspace for League of Legends coverage.** I use the same replay to test several story ideas before committing to a script.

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

## Run locally

Use Node.js 24 and npm, then open the generated `index.html` in Chrome or Edge.

```sh
npm ci
npm run check
npm run build
```

This is the Claude-assisted redesign of Orbit Desk. The browser prototype uses fictional accounts, local storage and a [rule-based reply engine](src/engine.ts). It does not publish to external platforms. The desktop host and private account data are excluded.

The [story data](src/state.ts), [comparison view](src/Angles.tsx) and [selection wheel](src/Wheel.tsx) are good starting points for exploring the code. The original workspace modules reused here live under `vendor/orbitdesk`.

---

**More from my creator portfolio**

[Mawo Match Insights](https://github.com/1665740435-Mantou/mawo-lol-insights) · [Golden Path](https://github.com/1665740435-Mantou/golden-path) · [Nuomi Esports News](https://github.com/1665740435-Mantou/nuomi-esports-template) · [Esports Editing Skill](https://github.com/1665740435-Mantou/esports-profile-edit) · [Esports Video Studio](https://github.com/1665740435-Mantou/esports-video-studio)
