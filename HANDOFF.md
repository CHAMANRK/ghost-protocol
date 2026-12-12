# HANDOFF: Ghost Protocol (version 0.004)

## Project kya hai
Open world game (Hinglish): ek zinda 3D shehar simulator jisme asli log chalte hain, cars/bikes/auto/bus traffic signal ke hisaab se chalti hain, din-raat badalta hai. Player ek elite hacker hai jo is shehar ke digital saman (traffic signal, CCTV, phone, laptop, police DB, bank server) fake-hack karta hai. Sab hacking fake/simulated hai par feel asli. Criminal NPC hackers banks hack karte hain, player unhe pakadta hai. Player hamesha sabse powerful (koi game over nahi) jab tak real-player (multiplayer) option nahi aata.

## Version
- Current version: **0.004** (package.json `0.004.0`, src comments `v0.004`). Zip ke naam me `(1)` jaise suffix file ke andar nahi aane chahiye.
- Purane naam: v0.1 terminal, v0.2 2D (legacy2d), v0.3 3D base, v0.003 traffic/collision fix, v0.004 traffic structure + NPC-gaadi + visuals.

## User ki zaroorat (Najeef)
- Terminal/dot-map wala style NAHI chahiye. Chahiye: asli dikhne wale insaan, cars, bikes, sab chalte hue, simulator jaisa shehar.
- Pehle shehar aur visual sahi karna hai, hacking baad me upar.
- Chhote chhote steps nahi: bade steps, har step me bahut kuch.
- 3D chuna (Three.js, low-poly, GTA jaisa third-person).
- Pehle concept confirm karo, phir build karo.
- Mobile (Termux/Android, Oppo K13 Turbo Pro) pe test hota hai. Laptop nahi hai.

## Stack
Three.js (low-poly 3D) + plain JS ES modules (`src/*.mjs`), esbuild se ek file me bundle: `dist/game.js` (committed, isliye `index.html` seedha khulta hai, build zaroori nahi). Node me sim test (`tests/`). Hacking engine (`js/engine.js`, `js/world.js`) purana hai, Step 2 me 3D shehar se judega. Baad me: Vercel host, Capacitor APK.

Build: `npm i && node build.mjs` (esbuild + three devDependencies). Test: `npm test`.

## Layout
- `index.html`, `style.css`: 3D game shell (HUD, joystick, minimap, DAUD button)
- `src/config.mjs`: shehar ke maap (N blocks, road width, lane...), `SHADOW_MAP` (2048; phone slow ho to 1024)
- `src/rng.mjs`: seeded random (deterministic)
- `src/spatial.mjs`: uniform grid (rectangles ke liye point query)
- `src/city.mjs`: shehar layout (intersections, blocks, lots/imaaratein, ped graph, lamps, trees, `solids`)
- `src/signals.mjs`: traffic signal. v0.004 se opposite arms ka group ek saath green: [0,2] phir [1,3], phir ped phase. `forceGreen(d)` test/hacking ke liye.
- `src/traffic.mjs`: gaadi sim (lanes, turns, IDM following, signal, spillback, insaan/player ke liye rukna). v0.004: `_conflict()` (sirf takraane wale turns pe hold), `_bucket`/`_nearObs` (obstacles cell grid me)
- `src/peds.mjs`: insaan sim (routine: ghar-kaam-leisure-ghar, footpath graph, crossing sirf ped phase me). v0.004: `pedHitsVehicle()`, gaadi ke box me qadam nahi, ruk jaate hain
- `src/clock.mjs`: game time
- render side (Three.js): `world.mjs` (static shehar), `vehicles.mjs` (gaadi, headlight lamps + beams, brake lights, number plate), `humans.mjs` (insaan + player + contact blob shadow), `sky.mjs` (fog, sun, shadow), `textures.mjs`, `geo.mjs`, `controls.mjs`, `hud.mjs`, `main.mjs` (DAUD FOV + shake)
- `dist/game.js`: bundle
- `js/engine.js`, `js/world.js`: purana hacking engine + Kaala Bhai mission (Step 2 me 3D me lagega)
- `legacy2d/`: purana 2D map + terminal version (v0.2), sirf reference, delete mat karna
- `tests/sim-step1.js` (hacking engine, 31 checks), `tests/sim-city.mjs` (shehar sim, 26 checks incl. gaadi-insaan overlap 0), `tests/spatial.mjs` (grid == brute force)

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
- v0.3 3D zinda shehar base: device test PENDING (purana)
- v0.003 traffic/collision: device test PENDING
- v0.004 (is update me):
  - **Signal**: opposite arms (0+2, 1+3) ek saath green. Har direction ka green share ~14% se ~22% (cycle 66s -> ~41s).
  - **Traffic hold**: ab sirf takraane wale turns pe ruko. Opposite ki seedhi/left se nahi, dayein (right) turn ya perpendicular se haan. Global "intersection me koi bhi" lock hata diya.
  - **Traffic speed**: avg 2.7 -> 3.6 m/s. Enters 1337 -> 1836 (10 min sim). redEnters 0 bana raha.
  - **Insaan vs gaadi**: insaan gaadi ke box me qadam nahi rakhta, ruk jaata hai. Test: 300 sec me overlap 0.
  - **Perf**: obstacles ko 24m cells me bucket kiya, har gaadi sirf paas wale cells check karti hai (pehle har gaadi sab insaan ke liye sample() chalati thi).
  - **Visuals**: brake lights (tez brake ya ruki hui gaadi pe peeche ki batti roshan), number plates, contact blob shadow (player + insaan), DAUD pe FOV 62->70 smooth + halka shake.
  - **Cleanup**: hud.mjs `void R; void ORIGIN;` aur unused imports hataye; humans.mjs `void bag` hataya.
  - Device test PENDING. Pass hone ke baad git tag (`v0.004`) + push backup.

## Pehle se the (handoff purane suggestions me ye already the, ab check karke confirm)
- Scene fog, headlight beams + lamps, car colours, insaan ki walk cycle aur shirt/pants/skin/hair variety, car glass (GLASS) tint: sab pehle se the.

## Known issues / agla sudhaar
1. **Traffic abhi bhi dheemi (avg 3.6 m/s, target > 5)**. Agle options: (a) green-wave offset (ek road pe lagatar green), (b) yellow/allred ko pairing ke hisaab se tune karna, (c) queue/spillback logic. Har change pe `redEnters` aur `avg v` dono dekho.
2. **Right-turn conflict rule approximate hai**: left-hand traffic me opposite ki right turn ko hi conflict maana hai. Device/visual check zaroori.
3. **Insaan gaadi ke saamne ruk jaata hai, reroute nahi karta**: agar koi gaadi lambe time tak crossing pe ruki ho to insaan bhi ruka rahega. Dhyan rakhna.
4. **Insaan sim test flaky**: `raat 2 baje sunsaan` check sim ke random sequence pe depend karta hai. Koi RNG-consuming change isse fail kar sakta hai. Test ko seed-stable rakho ya threshold thoda relax karo.
5. **Gaadi chalana / imaarat ke andar jaana abhi nahi** (Step 3).
6. **Performance**: device pe FPS counter check karna hai. Slow ho to: `SHADOW_MAP` 1024 (`src/config.mjs`), pixelRatio kam (`src/main.mjs`), gaadi/insaan ki ginti kam.
7. **Debug global**: `window.GP3D` (`src/main.mjs`) testing ke liye hai. Release se pehle hatao.

## Visual polish ideas (baaki)
1. Imaaraton ka look: facade me balcony, chhat par tanki, base me darker band (window rows pehle se hain).
2. Footpath pe dust/leaves particles, aur dhool ke puff jab gaadi tez guzre.
3. Street details: zebra crossing ka fade, dustbins, bus stop, chai ki dukaan ka tent, wires/poles.
4. Dynamic lighting raat me: lamp pools ka flicker (kam), windows lit/unlit random.
5. Sky: badalon ki halki movement, sunrise/sunset colour grading.
6. Insaan: idle pe breathing, walk me body bob.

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
