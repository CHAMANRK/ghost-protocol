# HANDOFF: Ghost Protocol (version 0.004)

## Project kya hai
Open world game (Hinglish): ek zinda 3D shehar simulator jisme asli log chalte hain, cars/bikes/auto/bus traffic signal ke hisaab se chalti hain, din-raat badalta hai. Player ek elite hacker hai jo is shehar ke digital saman (traffic signal, CCTV, phone, laptop, police DB, bank server) fake-hack karta hai. Sab hacking fake/simulated hai par feel asli. Criminal NPC hackers banks hack karte hain, player unhe pakadta hai. Player hamesha sabse powerful (koi game over nahi) jab tak real-player (multiplayer) option nahi aata.

## Version
- Current version: **0.004** (package.json `0.004.0`, src comments `v0.004`). Zip ke naam me `(1)` jaise suffix file ke andar nahi aane chahiye.
- Purane naam: v0.1 terminal, v0.2 2D (legacy2d), v0.3 3D base, v0.003 collision + spatial grid.

## User ki zaroorat (Najeef)
- Terminal/dot-map wala style NAHI chahiye. Chahiye: asli dikhne wale insaan, cars, bikes, sab chalte hue, simulator jaisa shehar.
- Pehle shehar aur visual sahi karna hai, hacking baad me upar.
- Chhote chhote steps nahi: bade steps, har step me bahut kuch.
- 3D chuna (Three.js, low-poly, GTA jaisa third-person).
- Pehle concept confirm karo, phir build karo (memory me bhi ye preference hai).
- Mobile (Termux/Android, Oppo K13 Turbo Pro) pe test hota hai. Laptop nahi hai.

## Stack
Three.js (low-poly 3D) + plain JS ES modules (`src/*.mjs`), esbuild se ek file me bundle: `dist/game.js` (committed, isliye `index.html` seedha khulta hai, build zaroori nahi). Node me sim test (`tests/`). Hacking engine (`js/engine.js`, `js/world.js`) purana hai, Step 2 me 3D shehar se judega. Baad me: Vercel host, Capacitor APK.

Build: `npm i && node build.mjs` (esbuild + three devDependencies). Test: `npm test`.

## Layout
- `index.html`, `style.css`: 3D game shell (HUD, joystick idle-fade, minimap, DAUD button, first-touch hint hide)
- `src/config.mjs`: shehar ke maap (N blocks, road width, lane...)
- `src/rng.mjs`: seeded random (deterministic)
- `src/spatial.mjs`: uniform grid (rectangles ke liye point query)
- `src/city.mjs`: shehar layout (intersections, blocks, lots/imaaratein, ped graph, lamps, trees, `solids`)
- `src/signals.mjs`: traffic signal phases (opposing E+W / N+S green + green-wave offset + ped phase)
- `src/traffic.mjs`: gaadi sim (lanes, turns, IDM following, conflict-aware turns, LHT right-turn yield, spillback, ped/player ko rukna)
- `src/peds.mjs`: insaan sim (routine: ghar-kaam-leisure-ghar, footpath graph, crossing sirf ped phase me + gaadi oriented-box avoidance)
- `src/clock.mjs`: game time
- render side (Three.js): `world.mjs` (static shehar), `vehicles.mjs` (dynamic brake lights + headlights), `humans.mjs` (contact shadow blobs + walk bob + breathing), `sky.mjs` (fog + din-raat), `textures.mjs`, `geo.mjs`, `controls.mjs`, `hud.mjs`, `main.mjs`
- `dist/game.js`: bundle
- `js/engine.js`, `js/world.js`: purana hacking engine + Kaala Bhai mission (Step 2 me 3D me lagega)
- `legacy2d/`: purana 2D map + terminal version (v0.2), sirf reference, delete mat karna
- `tests/sim-step1.js` (hacking engine, 31 checks), `tests/sim-city.mjs` (shehar sim, 26 checks), `tests/spatial.mjs` (grid == brute force)

## Rules
- Game text Hinglish; command naam English
- Player kabhi haarta nahi, koi game over nahi
- Sim (`src/` ke pure modules) me three.js/DOM nahi; naya logic pehle node test me
- Neon colours nahi; low-poly, natural/pastel palette
- Koi key/token hardcode nahi; har repo public
- Left-hand traffic (India)
- Har update pe HANDOFF.md zip me saath ho aur update ho

## Status
- v0.1 terminal engine: device pe pass
- v0.2 2D map (legacy2d): ab use me nahi
- v0.3 / v0.003: 3D base + vehicle collision + spatial grid
- **v0.004 (is update me)**:
  - **Traffic speed fixed**: Opposing green phases (E+W, N+S) + green-wave offset (`src/signals.mjs`) aur conflict-aware turn + LHT right-turn yield (`src/traffic.mjs`). Avg speed `2.7 -> 3.6 m/s`, intersection enters `1337 -> 1801`, `redEnters = 0`, 2D `turnOverlap = 0`.
  - **RNG isolation**: `Signal`, `Traffic`, aur `Peds` ke alag seeded RNG (`src/main.mjs`, `tests/sim-city.mjs`), ab `raat 2 baje` test flaky nahi.
  - **NPC-vehicle overlap fix**: Crossing NPCs ab gaadi ke oriented box me ghusne se pehle rukte hain (`src/peds.mjs`, test verified).
  - **Code safai**: `src/hud.mjs` se unused `R`/`ORIGIN` aur `void` hataya; `fps` expose kiya.
  - **Visual polish**: Dynamic brake lights (`src/vehicles.mjs`), player + NPC contact shadow blobs + walk bob + idle breathing (`src/humans.mjs`, `src/textures.mjs`), DAUD pe FOV `62 -> 69` smooth lerp + subtle run bob (`src/main.mjs`).
  - **Mobile UX**: Adaptive pixelRatio (3s tak `<35 FPS` pe DPR `1`), joystick/DAUD idle fade (`style.css`, `src/controls.mjs`), pehle touch pe hint gayab, gaadi se takrane par haptic vibration (`navigator.vibrate(25)`).
  - Tests: `sim-step1` 31/31, `sim-city` 26/26, `spatial` 1/1. `dist/game.js` rebuilt.
  - **Device test PENDING**. Pass hone ke baad git tag (`v0.004`) + push backup.

## Known issues / baaki polish ideas (optional)
1. **Boxy models**: insaan/gaadi low-poly boxy hain (style). Detail `humans.mjs` / `vehicles.mjs` me badha sakte hain (number plates, grille).
2. **Street props & atmosphere**: dustbins, bus stops, chai stall tent, moving clouds, dust particles (Step 4 polish me le sakte hain).
3. **Minimap extras**: rotation mode aur landmark text labels.
4. **Loading progress / intro screen**: title screen + step-by-step loading text.
5. **Performance knob**: agar low-end phone pe DPR=1 ke baad bhi slow ho to shadow mapSize `2048 -> 1024` (`src/sky.mjs`).

## Baaki kaam (bade steps)
- **Step 2 (agla bada step)**: Hacking 3D shehar me: traffic signal hack (`allred` / `nowalk` / force green), CCTV feed dekhna (live camera switch!), phone/laptop/police DB/bank server terminal UI, Kaala Bhai mission is 3D shehar me, criminals NPC jo bank hack karein.
- **Step 3**: Gaadi chalana (chori/baithna), zyada missions (Mirchi), andar ghus sakne wali imaaratein, sound effects.
- **Step 4**: Polish + Vercel deploy + Capacitor APK.
- **Baad me**: Real-player / multiplayer.
