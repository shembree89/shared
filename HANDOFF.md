# Project Handoff & AI Agent Guide (`shembree89/shared`)

> **READ THIS FIRST (AI Agents & Collaborators):**
> This document is the **single source of truth** for the `shembree89/shared` repository. Read it in full before editing code, and **update the Living Project Board at the bottom** whenever you finish a task or merge a change.

---

## 1. Project Overview & Live Links

This repository hosts playable web projects on **GitHub Pages** directly from the `main` branch (`/ (root)`).

- **Hub Landing Page:** https://shembree89.github.io/shared/
- **Main Game — Scatterhoard:** https://shembree89.github.io/shared/squirrel/
- **GitHub Repository:** https://github.com/shembree89/shared

### What is **Scatterhoard**?
**Scatterhoard** is a **grounded 3D endless autumn survival roguelike** playable on **both mobile touchscreens and desktop browsers**:
- You play as a **red squirrel** preparing for winter in a golden-hour 3D woodland clearing.
- **Core Loop:** Climb oaks, beeches, maples, and tall black walnuts to gather nuts (Acorns `+1`, Hazelnuts `+2`, Black Walnuts `+3`) into your limited **cheek pouches**, then bury them in **multiple dug-out stashes** across soft forest soil before freezing dusk hits.
- **Scatter-Hoarding Strategy:** Cramming too many nuts into one hole makes it conspicuous and attracts rival squirrel raiders. Digging multiple stashes spreads out risk, and patting down **Decoy Mounds** tricks and stalls raiders.
- **Rivals & Predators:**
  - **Rival Squirrels** (gray & dark-cinnamon morphs) forage, maintain their own hidden stashes (which you can **raid!**), try to raid your stashes, and tussle with you for turf.
  - **Red-Tailed Hawk** circles overhead and locks on with a dark ground shadow & cry — duck under tree canopy or inside a hollow log to break lock!
  - **Red Foxes** patrol the forest floor and sprint after you — scramble up any tree trunk to escape!
  - **Great Horned Owl** hunts at mid-canopy height during dusk starting on **Day 3+**.
- **Endless Roguelike Progression:** Each survived night consumes a growing winter ration from your stashes and unlocks a **Natural Adaptation Draft** (pick 1 of 3 semi-random grounded traits). Hitting total hoard milestones mid-run also triggers drafts.

---

## 2. Golden Rules & Guardrails (Do Not Break These!)

1. **Stay Grounded in Reality:** No jetpacks, lasers, magic spells, or cartoon sci-fi. Every upgrade, enemy, and mechanic should feel rooted in real squirrel biology and woodland survival.
2. **Zero Build Step — Pure Static ES6 Modules:**
   - GitHub Pages serves `/` directly from `main` (with `.nojekyll` enabled).
   - Do **not** add React, Webpack, Vite, TypeScript compilation, or Tailwind build steps unless the project owners explicitly ask for a migration. Keep code clean, readable vanilla HTML, CSS, and ES6 JavaScript modules (`<script type="module">`).
   - Three.js (`v0.187.0`) is vendored locally in `squirrel/vendor/` so there are zero external CDN failures. **Do not modify `squirrel/vendor/`** unless intentionally upgrading Three.js.
3. **Always Use Relative Paths (`./`, `../`):**
   - Because GitHub Pages hosts this repo under `/shared/`, **never** write root-absolute URLs like `/squirrel/style.css` or `/index.html`. Always use `./style.css`, `./squirrel/`, `../`, etc.
4. **Mobile Touchscreen First:**
   - Every gameplay action and UI panel must work cleanly on a phone touchscreen (both portrait and landscape) **as well as** desktop keyboard/mouse.
   - Keep `touch-action: none` on the canvas and touch controls, respect `env(safe-area-inset-*)`, avoid hover-only tooltips or tiny tap targets, and avoid pointer-lock requirements.
5. **Safe Collaboration Workflow (2+ People):**
   - Always pull the latest `main` before starting work (`git checkout main && git pull`).
   - Make changes on a short-lived feature branch (e.g., `feat/pilferer-upgrades` or `fix/mobile-camera`) and open a Pull Request into `main` rather than pushing untested edits straight to `main`.
   - Never force-push `main` or delete someone else's branch.

---

## 3. Complete Repository File Map

| Path | Purpose | Edit this file when you want to... |
| :--- | :--- | :--- |
| `HANDOFF.md` | **This document** — full context, architecture, recipes, and living task tracker | Finish any task, add files, record bugs/quirks, or update roadmap |
| `AGENTS.md` / `CLAUDE.md` | Auto-read entry pointers instructing AI agents to read `HANDOFF.md` | *(Rarely edited — keep pointing to `HANDOFF.md`)* |
| `README.md` | Public GitHub repo overview & live links | Add new top-level projects or update live URLs |
| `.nojekyll` | Tells GitHub Pages to serve raw static files quickly without Jekyll | *(Do not delete)* |
| `index.html` & `style.css` | Clean hub landing page for `shembree89.github.io/shared/` | Add cards for new games/projects in other subfolders |
| `squirrel/index.html` | Game HTML structure: `<canvas>`, HUD, mobile touch buttons, modals | Add new HUD meters, buttons, or modal dialogs |
| `squirrel/style.css` | Storybook-woodland CSS, mobile touch layout, safe areas, responsive rules | Adjust HUD layout, button sizing/positions, colors, or mobile spacing |
| `squirrel/vendor/*` | Local Three.js ES module (`three.module.js`, `three.core.js`, `LICENSE`) | *(Do not edit manually)* |
| `squirrel/js/constants.js` | Nut types, escalating day configs (`getDayConfig`), base stats, all 12 `UPGRADES`, and `computePlayerStats()` | Add/balance upgrades, tune day length/rations, adjust nut values or predator counts |
| `squirrel/js/models.js` | Procedural canvas textures (floor, bark, soil) + 3D mesh builders for squirrel, fox, hawk, owl, nuts, stashes, hollow logs | Improve 3D visuals, tweak colors/animations, or swap in `.glb` models |
| `squirrel/js/world.js` | Rolling heightmap (`getTerrainHeight`), 21 climbable multi-branch trees, canopy cover detection, hollow logs, boulders, perimeter pines, falling leaves | Add trees/obstacles, tweak climbing/branch hitboxes, change terrain shape or foliage |
| `squirrel/js/player.js` | `PlayerSquirrel` physics & state machine (`GROUND`, `AIR`, `CLIMB`, `BRANCH`), auto-latch climbing, canopy leap assist, gliding, digging, dash/tussle, snacking | Tune movement feel, climbing responsiveness, jumping/gliding, or player stats usage |
| `squirrel/js/entities.js` | `ParticleSystem` + `Ecosystem` (nut spawning/spilling, player/decoy/rival stashes, rival AI, foxes, red-tailed hawk, dusk owl, context-action resolver) | Change AI behaviors, predator rules, stash raiding/decoys, or add new creatures |
| `squirrel/js/controls.js` | `InputController` unifying virtual touch joystick, multi-touch camera drag, mobile buttons, and desktop keyboard/mouse | Change keybindings, joystick sensitivity, or touch gesture handling |
| `squirrel/js/audio.js` | Procedural Web Audio synthesizer (`sound`) for all woodland SFX (no external audio files) | Add new sound effects or adjust volume/pitches |
| `squirrel/js/ui.js` | `UIManager`: HUD updates, world-projected 3D compass pips, adaptation draft modal, dusk tally, pause screen, game over report, toasts | Change HUD readouts, add upgrade icons (`ICON_SVG`), or modify modal layouts |
| `squirrel/js/main.js` | `ScatterhoardGame` entry point: Three.js renderer, golden-hour lighting/atmosphere, follow camera, main loop, day/dusk/draft state machine, `localStorage` best run | Change lighting/sky colors, camera distance/pitch, milestone thresholds, or game flow |

---

## 4. Deep-Dive Architecture Notes (How the Code Fits Together)

### Coordinate System & Terrain
- Three.js right-handed coordinates: **`Y` is up**, `X`/`Z` are the horizontal forest floor.
- Playable clearing radius is `SAFE_PLAY_RADIUS = 43` (world backdrop extends to `WORLD_RADIUS = 48+`).
- **Always use `getTerrainHeight(x, z)`** from `world.js` whenever placing anything on the ground — the forest floor has rolling hills, not flat `y = 0`.

### Game State Machine (`main.js`)
`this.mode` is always one of:
- `'MENU'` — Title overlay visible over live orbiting 3D woodland backdrop.
- `'PLAYING'` — Active gameplay loop (`input.poll` -> `player.update` -> `world.update` -> `particles.update` -> `ecosystem.update` -> `_updateCamera` -> `ui.updateHUD` / `ui.updateCompass`).
- `'DRAFT'` — Game paused while player picks 1 of 3 Natural Adaptations (triggered at dusk OR hoard milestones in `HOARD_MILESTONES`).
- `'DUSK'` — Nightfall Winter Ration tally modal before advancing to the next dawn.
- `'PAUSED'` — Pause & active traits viewer (`P` / `Esc` / `Pause` button).
- `'GAMEOVER'` — Winter Survival Report with stats, built traits, and `localStorage` personal best (`scatterhoard_best_v1`).

### Player Movement & Climbing Modes (`player.js`)
`player.mode` transitions smoothly between 4 states:
1. `'GROUND'` — Runs along `getTerrainHeight(x, z)` with weight slowdown when cheeks are full. Walking directly into any tree trunk (`findNearbyTrunk`) auto-latches into `'CLIMB'`.
2. `'CLIMB'` — Squirrel attaches to `this.climbTree` at `this.climbAngle`. Pushing **Up (`moveY > 0`)** climbs up the bark; **Left/Right (`moveX`)** spirals around the trunk; reaching roots while pushing Down detaches to `'GROUND'`; reaching `tree.topY` steps automatically onto the nearest upper branch (`'BRANCH'`); pressing **Leap** jumps onto a nearby branch or outward.
3. `'BRANCH'` — Walks generously along sloped 3D branch segments (`findSupportingBranch` with forgiving extra width so mobile play feels smooth). Walking back into the trunk re-latches `'CLIMB'`; pressing **Leap** applies subtle forward targeting (`_findLeapAssistBranch`) toward neighboring trees.
4. `'AIR'` — Standard gravity (`24.5`), reduced when holding **Leap** while descending if the player has `bushy_tail` (`isGliding = true`). Falling onto ground never kills the squirrel (grounded in real squirrel terminal velocity).

### Context-Sensitive Action Button (`entities.js` -> `getContextAction`)
To keep mobile controls uncluttered, a single primary action button (`[E]` / orange touch button) dynamically picks the highest-priority valid action:
1. Near own stash + carrying nuts -> **`STASH`** (instant bury + warmth/stamina boost).
2. Near rival stash + pouch room -> **`RAID`** (short dig progress bar, steals highest-value nuts first).
3. On clear soft dirt (`world.canDigStashAt`) + under max stashes + ≥6.5m from own stashes -> **`DIG_STASH`**.
4. Otherwise on clear soft dirt + under 4 decoys -> **`DIG_DECOY`**.

### Lighting & Material Watchout (Important!)
In Three.js `MeshStandardMaterial`, `color` **multiplies** with `map` (the canvas texture). If both the canvas texture and `color` tint are dark browns, shadows will turn nearly black! Keep procedural textures in `models.js` relatively bright/mid-tone and let `HemisphereLight` + `AmbientLight` + `DirectionalLight` in `main.js` provide rich contrast.

---

## 5. Common Editing Recipes ("How to Safely Change X")

### A. Add a New Grounded Roguelike Upgrade
1. **`squirrel/js/constants.js`:**
   - Add an entry to `UPGRADES` (`id`, `name`, `category`, `maxRank`, `icon`, `summary`, `flavor`).
   - Compute its numeric effect inside `computePlayerStats(upgradeRanks)`.
2. **`squirrel/js/ui.js`:**
   - Reuse an existing icon key in `ICON_SVG` or add a simple 24×24 SVG icon matching the new `icon` name.
3. **`squirrel/js/player.js`, `entities.js`, or `main.js`:**
   - Read `player.stats.<yourNewStat>` wherever the mechanic runs.
4. Test by temporarily lowering the first `HOARD_MILESTONES` value in `main.js` (or shortening `duration` in `getDayConfig`) so you can trigger the draft screen quickly, then restore normal values before committing!

### B. Tune Difficulty, Day Length, or Nut Values
- Open **`squirrel/js/constants.js`**:
  - Nut point values, stamina/warmth restore, and carry weight live in `NUT_TYPES`.
  - Per-day duration, winter ration, fox count, rival count, hawk aggression, owl unlock day, and frost level live in `getDayConfig(day)`.
  - Base movement/carry/stash numbers live in `BASE_STATS`.

### C. Swap Procedural 3D Models for `.glb` Assets (e.g., itch.io / Quaternius / Kenney)
Every creature builder in **`squirrel/js/models.js`** returns a small object contract so the rest of the game never cares how the mesh was built:
- `createSquirrelMesh(options)` returns `{ root, rig, setCheekFill(ratio), animate(time, speed, mode, isGliding, chatterTimer) }`
- `createFoxMesh()` returns `{ root, rig, alertMarker, animate(time, speed, isChasing) }`
- `createHawkMesh()` returns `{ root, shadowGroup, shadowDisc, dangerRing, animate(time, diving) }`
- `createOwlMesh()` returns `{ root, animate(time) }`

To use `.glb` models later:
1. Vendor `GLTFLoader.js` alongside Three.js in `squirrel/vendor/` and place `.glb` files in `squirrel/assets/` (verify CC0 / redistribution license!).
2. Keep the same returned wrapper object (`root` + `animate(...)` + `setCheekFill(...)`), loading the `.glb` asynchronously into `rig` (or preloading before `new ScatterhoardGame()`). Zero changes needed in `player.js` or `entities.js`!

### D. Add Another Game or Project to `/shared/`
1. Create a new subfolder (e.g., `/my-project/index.html`) using relative paths.
2. Add a new `<a class="project-card" href="./my-project/">` card in root `index.html`.

---

## 6. How to Test Locally & Deploy

### Local Preview
> **Do not** double-click `index.html` (`file://` blocks ES module imports due to browser CORS). Run a local static server from the repo root:

```bash
python3 -m http.server 8000
```

Then open:
- Hub: `http://localhost:8000/`
- Game: `http://localhost:8000/squirrel/`

### Pre-Merge Verification Checklist
Before opening or merging a PR, verify:
- [ ] **0 console errors** in browser DevTools across `/` and `/squirrel/`.
- [ ] **Title -> Gameplay -> Climbing -> Stashing -> Draft -> Dusk** works without freezing or errors.
- [ ] **Mobile check:** Toggle **Touch** in the top-right HUD (or use Chrome DevTools Device Toolbar at ~390×844 portrait and ~844×390 landscape) and confirm buttons/joystick don't overlap vital HUD elements.
- [ ] **Relative paths only** (no `/squirrel/...` leading slashes).
- [ ] **`HANDOFF.md` updated** (Recently Completed + To-Do + any new files/quirks).

### GitHub Pages Deployment
- GitHub Pages is already configured on `shembree89/shared` (`main` branch, `/` root, HTTPS enforced).
- Merging any PR into `main` automatically triggers a GitHub Pages rebuild — changes go live in **~30–60 seconds**.

---

## 7. Quick Guide for New Collaborators (Vibe-Coding Tips)

Welcome to the project! If you're new to coding and using an AI assistant to help build features, these habits keep things smooth and fun:
1. **Start every AI session with:**
   > *"Read `HANDOFF.md` first so you understand the repo and rules. Let's make a small branch and work on [one specific feature]."*
2. **One focused change at a time:** Small, testable changes (e.g., *"add a new upgrade for raiding rival stashes faster"* or *"make the mobile Leap button slightly larger"*) are 10× easier for an AI to get right than asking for 6 big features at once.
3. **Always playtest before merging:** Run the local preview server, play for 60 seconds, check DevTools console for red errors, and ask the AI to fix anything weird before merging to `main`.
4. **You can't permanently break anything:** Because we use Git branches & Pull Requests, `main` always stays playable and any bad experiment can be reverted cleanly.

---

## 8. Living Project Board

### Recently Completed Work
- **2026-12-07 (PR #1, merged to `main`):**
  - Built root GitHub Pages hub (`index.html`, `style.css`, `.nojekyll`) and enabled GitHub Pages at `https://shembree89.github.io/shared/`.
  - Built complete playable v1 of **Scatterhoard** (`/squirrel/`): vendored Three.js v0.187.0, golden-hour 3D autumn woodland with 21 climbable multi-branch trees, hollow logs, falling leaves, procedural 3D models & Web Audio SFX, hybrid mobile touch + desktop controls, scatter-hoarding multi-stash & decoy system, rival squirrels with turf tussles & raidable stashes, Red Foxes, Red-Tailed Hawk, dusk Great Horned Owl, 12 grounded roguelike upgrades, endless day/dusk loop, and `localStorage` best-run tracking.
  - Verified in headless browser (0 console/WebGL errors); brightened bark/meadow textures & lighting after visual inspection and added a 7-second Day 1 dawn fox grace period.
- **2026-12-07 (Docs PR):**
  - Added root-level `HANDOFF.md` plus `AGENTS.md` and `CLAUDE.md` pointers for multi-collaborator and multi-agent continuity.

### Active To-Do / Next Up
- [ ] **Real-Device Mobile Playtest Pass:** Test on actual iOS/Android phones (portrait & landscape) — check thumbstick comfort, camera drag sensitivity, climbing feel, and HUD spacing on narrow screens (`<= 390px`), then tune `controls.js` / `style.css` / `player.js`.
- [ ] **Roguelike Build Synergies & "Rival Raider / Pilferer" Archetype:**
  - Ensure distinct builds emerge organically from the shared adaptation pool — e.g., **Quick Scatter-Hoarder** (grab, dig, stash, go) vs. **Rival Raider / Turf Bully** (stealing nuts by ambushing rivals or raiding their stashes) vs. **Canopy Acrobat** vs. **Frost Endurer**.
  - Candidate grounded upgrades to add to `constants.js` (all in the shared pool):
    - *Quick Pilferer:* Faster rival-stash raiding + chance to unearth an extra buried nut.
    - *Tail-Stalker:* Highlights nearby rivals with full cheeks so you can follow them straight to their hidden burrows.
    - *Canopy Ambush:* Leaping/dropping from a tree onto a rival below stuns them and spills their entire cheek load.
    - *Scrapper's Adrenaline:* Winning a turf tussle restores energy & warmth so brawlers can chain skirmishes.
- [ ] **Richer Rival Tree-Climbing & Stash Interactions:** Currently rivals forage mostly on the forest floor and raid stashes; upgrade rival AI in `entities.js` so rivals also visibly climb trunks/boughs to contest Black Walnut trees!
- [ ] **Evaluate 3D Visuals After Playtest:** Decide whether to keep polishing procedural models in `models.js` (e.g., more sculpted low-poly detail, seasonal snow dusting on terrain/branches) or swap in a cohesive CC0 `.glb` pack via `GLTFLoader`.

### Future Goals & Backlog Ideas
- **Audio & Ambience Polish:** Soft woodland wind/birdsong ambient bed in `audio.js`, optional haptic vibration (`navigator.vibrate`) on mobile for tussles/predator grazes.
- **Visual Clarity & Onboarding:** Optional subtle ground-ring preview showing valid soft-soil dig spots when carrying nuts, plus a quick in-game visual legend for nut values (`Acorn 1`, `Hazelnut 2`, `Black Walnut 3`).
- **Mid-Run Woodland Events (Grounded):** Windy Gusts (shakes extra walnuts loose from treetops), Early Thaw / Sudden Cold Snap, or Mast Year (extra oak acorns).
- **Meta-Progression (Optional, Grounded):** Unlockable natural squirrel coat morphs (Red, Eastern Gray, Fox Squirrel, Black Melanistic) earned by reaching Day milestones or build feats.

### Known Quirks & Watchouts
- **Mobile Narrow Portrait Spacing:** On very narrow portrait screens, verify `hud-bottom-center` (`Cheeks` strip) stays comfortably above the thumbstick/action buttons without crowding.
- **Frame Delta Clamping:** `main.js` clamps `dt` to `0.05s` so switching browser tabs doesn't teleport predators or expire the day timer.
- **LocalStorage Key:** Personal best run is stored under `scatterhoard_best_v1` (`{ days, totalHoarded }`). Keep backward-compatible if adding new fields.

---

## 9. How to Update This Handoff (Required Agent Protocol)

Whenever you complete a task or prepare a PR in this repo, **always update `HANDOFF.md` in the same PR**:
1. **Recently Completed Work:** Add a short dated bullet summarizing what changed, which PR/branch it came from, and any verification performed.
2. **Active To-Do:** Check off (`[x]`) or remove completed items, and add any follow-up work discovered during testing.
3. **File Map & Architecture:** If you added, renamed, or substantially changed any file, state machine mode, stat, or control, update Sections 3–5 so the next agent never gets outdated instructions.
4. **Known Quirks:** Record any subtle bugs, browser issues, or temporary workarounds you noticed so nobody hits the same trap twice.
5. **Keep It Crisp:** Archive very old completed entries if the log grows long, keeping `HANDOFF.md` scannable and accurate.
