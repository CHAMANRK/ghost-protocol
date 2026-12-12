# HANDOFF: Ghost Protocol

## Project kya hai
Open world game (Hinglish): ek zinda 3D shehar simulator jisme asli log chalte hain, cars/bikes/auto/bus traffic signal ke hisaab se chalti hain, din-raat badalta hai. Player ek elite hacker hai jo is shehar ke digital saman (traffic signal, CCTV, phone, laptop, police DB, bank server) fake-hack karta hai. Sab hacking fake/simulated hai par feel asli. Criminal NPC hackers banks hack karte hain, player unhe pakadta hai. Player hamesha sabse powerful (koi game over nahi) jab tak real-player (multiplayer) option nahi aata.

## User ki zaroorat (Najeef)
- Terminal/dot-map wala style NAHI chahiye tha. Chahiye: asli dikhne wale insaan, cars, bikes, sab chalte hue, simulator jaisa shehar.
- Pehle shehar aur visual sahi karna hai, hacking baad me upar.
- Chhote chhote steps nahi: bade steps, har step me bahut kuch.
- 3D chuna (Three.js, low-poly, GTA jaisa third-person).

## Stack
Three.js (low-poly 3D) + plain JS ES modules (`src/*.mjs`), esbuild se ek file me bundle: `dist/game.js` (committed, isliye `index.html` seedha khulta hai, build zaroori nahi). Node me sim test (`tests/sim-city.mjs`). Hacking engine (`js/engine.js`, `js/world.js`) purana hai, Step 2 me 3D shehar se judega. Baad me: Vercel host, Capacitor APK.

## Layout
- `index.html`, `style.css`: 3D game shell (HUD, joystick, minimap)
- `src/config.mjs`: shehar ke maap (N blocks, road width, lane...)
- `src/rng.mjs`: seeded random (deterministic)
- `src/city.mjs`: shehar layout (intersections, blocks, lots/imaaratein, ped graph, lamps, trees)
- `src/signals.mjs`: traffic signal phases (4 approach + ped phase)
- `src/traffic.mjs`: gaadi sim (lanes, turns, IDM following, signal, spillback, ped/player ko rukna)
- `src/peds.mjs`: insaan sim (routine: ghar-kaam-leisure-ghar, footpath graph, crossing sirf ped phase me)
- `src/clock.mjs`: game time
- render side (Three.js): `world.mjs` (static shehar), `vehicles.mjs`, `humans.mjs`, `sky.mjs`, `textures.mjs`, `geo.mjs`, `controls.mjs`, `hud.mjs`, `main.mjs`
- `dist/game.js`: bundle (`node build.mjs` se banta hai, esbuild + three devDependency)
- `js/engine.js`, `js/world.js`: purana hacking engine + Kaala Bhai mission (Step 2 me 3D me lagega)
- `legacy2d/`: purana 2D map + terminal version (v0.2), reference ke liye
- `tests/sim-step1.js` (hacking engine), `tests/sim-city.mjs` (shehar sim)

## Rules
- Game text Hinglish; command naam English
- Player kabhi haarta nahi, koi game over nahi
- Sim (`src/` ke pure modules) me three.js/DOM nahi; naya logic pehle node test me
- Neon colours nahi; low-poly, natural/pastel palette
- Koi key/token hardcode nahi; har repo public
- Left-hand traffic (India)

## Status
- v0.1 terminal engine: device pe pass
- v0.2 2D map (legacy2d): ab use me nahi (user ko pasand nahi aaya, direction badli)
- v0.3 (Step 1 naya): 3D zinda shehar base, BUILT. Node sim 24/24 (`tests/sim-city.mjs`), hacking engine sim 31/31, Chromium WebGL (phone size) me screenshots + controls + collision + camera test ho chuka, console errors none. Device (phone) test PENDING.

## v0.3 me kya hai
- Shehar: 6x6 blocks (540m), sadkein, footpath, zebra, stop line, ~300 imaaratein (ghar, police station, bank, market, houses, park), trees, streetlamps, CCTV poles, ring ke decor blocks
- Din-raat: default 0.5 game min / real sec (x1/x4/x16/x60 button), start 16:30, ~18:00 pe sunset; raat ko khidkiyan, streetlight pools, headlights, taare
- Traffic: 36 car, 24 bike (rider ke saath), 10 auto, 4 bus; left-hand traffic; har chauraahe pe signal (ek approach green, phir sab red + insaan ke liye crossing phase); signal todte nahi; player/insaan saamne aaye to rukte hain
- Insaan: 110 NPC, routine (ghar -> kaam -> ghoomna -> ghar), sirf crossing phase me sadak paar, raat ko sunsaan, subah/shaam bheed
- Player: third-person, joystick + drag camera + DAUD (phone), WASD/Shift/mouse (laptop), imaarat se takrata hai, camera imaarat ke andar nahi jaata, minimap
- Hooks hacking ke liye: `window.GP3D` (city, traffic, peds, signals, clock, player, world.cctv), `Signal.hack` ('allred' / 'nowalk') pehle se hai, landmarks (police/bank/home) city.landmarks me
- Performance (software GPU pe nap): 65 draw calls, ~228k triangles; asli phone pe FPS counter top-left me dikhta hai. Agar phone pe slow ho to: pixelRatio kam (src/main.mjs), shadow mapSize 2048 -> 1024 (src/sky.mjs), gaadi/insaan ki ginti kam

## Known / agla sudhaar (device test ke baad)
- Insaan/gaadi low-poly boxy hain (style), zyada detail chahiye to humans.mjs/vehicles.mjs me
- Signal sync nahi (random offsets), traffic average speed ~2-3 m/s (queue bahut lagti hai)
- Gaadi chalana / imaarat ke andar jaana abhi nahi (Step 3)

## Baaki kaam (bade steps)
- Step 2 (agla): hacking 3D shehar me: traffic signal hack (sab red/green), CCTV dekhna, phone/laptop/police DB/bank server terminal, Kaala Bhai mission is shehar me, criminals NPC jo bank hack kare
- Step 3: gaadi chalana (chori/baithna), zyada missions (Mirchi), shehar ke andar ghus sakne wali imaaratein, sound
- Step 4: polish + Vercel + Capacitor APK
- Baad me: real-player / multiplayer
