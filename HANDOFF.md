# HANDOFF: Ghost Protocol (version 0.003)

## Project kya hai
Open world game (Hinglish): ek zinda 3D shehar simulator jisme asli log chalte hain, cars/bikes/auto/bus traffic signal ke hisaab se chalti hain, din-raat badalta hai. Player ek elite hacker hai jo is shehar ke digital saman (traffic signal, CCTV, phone, laptop, police DB, bank server) fake-hack karta hai. Sab hacking fake/simulated hai par feel asli. Criminal NPC hackers banks hack karte hain, player unhe pakadta hai. Player hamesha sabse powerful (koi game over nahi) jab tak real-player (multiplayer) option nahi aata.

## Version
- Current version: **0.003** (package.json `0.003.0`, src comments `v0.003`). Zip ke naam me `(1)` jaise suffix file ke andar nahi aane chahiye.
- Purane naam: v0.1 terminal, v0.2 2D (legacy2d), v0.3 3D base (version bump 0.003 pe hua).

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
- `index.html`, `style.css`: 3D game shell (HUD, joystick, minimap, DAUD button)
- `src/config.mjs`: shehar ke maap (N blocks, road width, lane...)
- `src/rng.mjs`: seeded random (deterministic)
- `src/spatial.mjs`: uniform grid (rectangles ke liye point query). v0.003 me add hua.
- `src/city.mjs`: shehar layout (intersections, blocks, lots/imaaratein, ped graph, lamps, trees, `solids`)
- `src/signals.mjs`: traffic signal phases (4 approach + ped phase)
- `src/traffic.mjs`: gaadi sim (lanes, turns, IDM following, signal, spillback, ped/player ko rukna)
- `src/peds.mjs`: insaan sim (routine: ghar-kaam-leisure-ghar, footpath graph, crossing sirf ped phase me)
- `src/clock.mjs`: game time
- render side (Three.js): `world.mjs` (static shehar), `vehicles.mjs`, `humans.mjs`, `sky.mjs`, `textures.mjs`, `geo.mjs`, `controls.mjs`, `hud.mjs`, `main.mjs`
- `dist/game.js`: bundle
- `js/engine.js`, `js/world.js`: purana hacking engine + Kaala Bhai mission (Step 2 me 3D me lagega)
- `legacy2d/`: purana 2D map + terminal version (v0.2), sirf reference, delete mat karna
- `tests/sim-step1.js` (hacking engine, 31 checks), `tests/sim-city.mjs` (shehar sim, 24 checks), `tests/spatial.mjs` (grid == brute force)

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
- v0.3 3D zinda shehar base: BUILT, device test PENDING
- v0.003 (is update me):
  - Player ab gaadiyon se takrata hai (`hitsVehicle`, oriented box). Pehle player gaadi ke andar se guzar jata tha.
  - Collision aur camera ka raycast ab spatial grid se (`src/spatial.mjs`), har frame saari imaaraton pe loop nahi.
  - `tests/spatial.mjs` brute-force se match karta hai. `npm test` me 3 test files chalti hain.
  - Version 0.003 set (package.json, comments). Sim tests 24/24, hacking 31/31, spatial 1/1.
  - Traffic speed: ABHI NAHI BADHI (avg 2.7 m/s). Neeche "Known issues" dekho.
  - Device test PENDING. Pass hone ke baad git tag (`v0.003`) + push backup.

## Known issues / agla sudhaar
1. **Traffic dheemi (avg ~2.7 m/s)**. Kaaran: har chauraahe pe sirf ek approach green (4 approach x (green+yellow+allred) + ped), aur intersection-clear rule (`hold`) jo dusri disha ki gaadi chauraahe me ho to ruk jati hai. Try kiya: GREEN 9->12, YELLOW 2->1.5, ALLRED 1.5->1, PED 16->12. Result: avg 2.8 (kaam ka nahi), aur `redEnters` 0 se 3 ho gaya (safety regression). Isliye signals.mjs revert kiya. Sahi fix ke liye: (a) opposite approaches ko ek saath green dena (d aur d+2) jisme conflict-aware turn check ho, ya (b) green-wave offset (ek road pe lagatar green), ya (c) queue/spillback logic tune. Dono ke liye pehle sim test me `redEnters` aur `avg v` dono watch karo.
2. **Gaadi-insaan overlap**: player aur NPC insaan gaadi ke saath overlap kar sakte hain (player ke liye gaadi block karti hai, NPC ke liye nahi).
3. **Boxy models**: insaan/gaadi low-poly boxy hain (style). Detail humans.mjs / vehicles.mjs me.
4. **Code safai**: `src/hud.mjs` me `void R; void ORIGIN;` aur unused imports. Remove karna hai.
5. **Insaan sim test flaky**: `raat 2 baje sunsaan` check sim ke random sequence pe depend karta hai. Koi bhi RNG-consuming change (jaise signal timing) isse fail kar sakta hai. Test ko seed-stable rakho ya threshold thoda relax karo.
6. **Gaadi chalana / imaarat ke andar jaana abhi nahi** (Step 3).
7. **Performance**: asli phone pe FPS counter top-left me. Slow ho to: pixelRatio kam (`src/main.mjs`), shadow mapSize 2048 -> 1024 (`src/sky.mjs`), gaadi/insaan ki ginti kam.

## Visual polish ideas (agar priority ho)
Asar ke hisaab se (sabse upar sabse zaroori):
1. **Scene fog** (pastel haze, distance pe), far pop-in chhupe aur depth badhe. Bahut sasta.
2. **Raat ki gaadi**: headlight beams (additive cone/plane), brake lights jab dhire ho.
3. **DAUD pe FOV 62 -> ~70** lerp se, aur halka camera shake. Speed ka feel.
4. **Shadow contact blob** player aur insaan ke neeche (sasta, grounding badhti hai).
5. **Insaan variety**: alag kapde ke colours, bal, aur walk cycle me bob + stride. Idle pe breathing.
6. **Gaadi variety**: colours (CAR_COLORS already), windows dark tint, bumper/grille ka detail, number plate.
7. **Imaaraton ka look**: facade me window rows ka pattern (texture), balcony, chhat par tanki, base me darker band. Pastel palette rakhte hue.
8. **Footpath pe dust/leaves particles**, aur dhool ke puff jab gaadi tez guzre.
9. **Street details**: zebra crossing ka fade, dustbins, bus stop, chai ki dukaan ka tent, wires/poles.
10. **Dynamic lighting raat me**: lamp pools ka flicker (kam), windows lit/unlit random.
11. **Sky**: badalon ki halki movement, sunrise/sunset colour grading.

UI/feel ideas:
- Joystick idle pe fade, pehle touch pe hint gayab.
- Loading screen me progress text ("sadkein... imaaratein... gaadiyan").
- Adaptive pixel ratio: FPS 40 se neeche kuch sec rahe to pixelRatio 1 pe.
- Minimap: rotation option, landmarks ke label.
- Title/intro screen (game ka naam, "DAUD" hint).
- Haptics (phone pe halki vibration) jab gaadi se takraye.

## Baaki kaam (bade steps)
- Step 2 (agla): hacking 3D shehar me: traffic signal hack (sab red/green), CCTV dekhna, phone/laptop/police DB/bank server terminal, Kaala Bhai mission is shehar me, criminals NPC jo bank hack kare.
- Step 3: gaadi chalana (chori/baithna), zyada missions (Mirchi), shehar ke andar ghus sakne wali imaaratein, sound.
- Step 4: polish + Vercel + Capacitor APK.
- Baad me: real-player / multiplayer.
