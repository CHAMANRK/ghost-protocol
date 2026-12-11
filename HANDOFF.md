# HANDOFF: Ghost Protocol

## Project kya hai
Fake-hacking open world game (Hinglish). Player elite hacker hai, shehar ke fake devices (laptop, router, light, police DB, bank server) hack karta hai. Sab kuch simulated hai par feel asli hacking ka. Criminal NPC hackers banks hack karte hain, player unhe pakadta hai. Player hamesha sabse powerful (koi fail/game-over nahi) jab tak real-player (multiplayer) option nahi aata.

## Stack
Plain HTML + CSS + JS (no build, no framework), Canvas 2D map. Browser + Node dono me engine/map logic chalta hai. Baad me: Vercel host, APK via Capacitor.

## Layout
- `index.html`, `style.css`: map (upar) + terminal panel (neeche, HACK dabane pe khulta hai)
- `js/world.js`: devices, IPs, files (sab content yahin)
- `js/engine.js`: pure game logic, `GP.newState / GP.run / GP.prompt / GP.bootLines` (DOM se independent)
- `js/maplogic.js`: pure map logic (imaaratein, deewarein, collision, zone, nearest hotspot, `guardConnect`, `objective`); DOM nahi
- `js/mapview.js`: canvas draw, camera, joystick + WASD/E, HACK button, bank alert, Kaala marker, police gadi
- `js/ui.js`: terminal rendering, typing delay, tap-able IP/file, chips, localStorage autosave (`gp_save_v1`, position `gp_pos_v1`), map-terminal glue
- `tests/sim-step1.js` (engine, 31 checks), `tests/sim-step2.js` (map logic, 34 checks): `node tests/sim-stepN.js` project root se

## Rules
- Game text/UI Hinglish me; command naam English (scan, connect, bruteforce...)
- Player kabhi haarta nahi: heat 100 pe auto-VPN reset, koi game over nahi
- Engine/maplogic me DOM nahi; naya logic pehle `tests/` sim me test ho
- `connect` sirf device ke zone me chalta hai (apna laptop kahin se); guard `GPMap.guardConnect` me, engine me nahi
- Map: neon nahi, flat dark-green palette, sab Canvas se draw (koi image file nahi)
- Koi key/token hardcode nahi
- Har repo public

## Status
- Step 1 (terminal engine + Kaala Bhai mission): device pe pass (v0.1)
- Step 2 (2D map, v0.2): BUILT. Node sims 31/31 + 34/34, Chromium (phone size) e2e: HACK, joystick, WASD, signal guard, alert, marker, police gadi, console errors none
- Step 2 device test: PENDING (phone pe khelna: map pe chalna, HACK, poora mission)

## Map ka layout (world 1400x900)
Ghar (top-left: laptop, router, smart-light), Police Station (top-middle: police-db), Bank (top-right: bank-server), sadak beech me, Purani Basti (neeche-right: Kaala ka ghar, darknet-node, trail milne ke baad hi dikhta/hack hota hai), Mall/Office solid placeholder ("jaldi aayega").
Controls: phone joystick (left) + HACK button (right); laptop WASD/arrows + E/Space/Enter, Esc = terminal band.

## Baaki kaam (device pass ke baad)
- Step 3: NPCs: normal log ke phone (messages/location/contacts), map pe chalte NPCs, police NPC missions (`missions` command)
- Step 4: Mission 2 Mirchi (SIM swap fraud), random city events
- Step 5: zyada devices/jagah (CCTV, ATM, mall, office), skills/upgrades
- Step 6: Vercel deploy, Capacitor APK
- Baad me: real-player / multiplayer option
