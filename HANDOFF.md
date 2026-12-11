# HANDOFF: Ghost Protocol

## Project kya hai
Fake-hacking open world game (Hinglish). Player elite hacker hai, shehar ke fake devices (laptop, router, light, police DB, bank server) hack karta hai. Sab kuch simulated hai par feel asli hacking ka. Criminal NPC hackers banks hack karte hain, player unhe pakadta hai. Player hamesha sabse powerful (koi fail/game-over nahi) jab tak real-player (multiplayer) option nahi aata.

## Stack
Plain HTML + CSS + JS (no build, no framework). Browser + Node dono me engine chalta hai. Baad me: Vercel host, APK via Capacitor.

## Layout
- `index.html`, `style.css`: terminal UI shell
- `js/world.js`: devices, IPs, files (sab content yahin)
- `js/engine.js`: pure game logic, `GP.newState / GP.run / GP.prompt / GP.bootLines` (DOM se independent)
- `js/ui.js`: terminal rendering, typing delay, tap-able IP/file, chips, localStorage autosave (`gp_save_v1`)
- `tests/sim-step1.js`: Node sim, `node tests/sim-step1.js` (project root se)

## Rules
- Game text/UI Hinglish me; command naam English (scan, connect, bruteforce...)
- Player kabhi haarta nahi: heat 100 pe auto-VPN reset, koi game over nahi
- Engine me DOM nahi; naya logic pehle `tests/` sim me test ho
- Koi key/token hardcode nahi
- Har repo public

## Status
- Step 1 (terminal engine + mini shehar + Kaala Bhai mission): BUILT, Node sim 31/31 pass, jsdom UI smoke pass
- Device test: PENDING (phone pe `index.html` kholke full mission khelna)

## Step 1 me kya hai
Commands: help, status, scan, connect, disconnect, bruteforce, ls, cat, download, run, arrest, clear, reset.
Devices: laptop(own), router, smart-light, police-db, bank-server, darknet-node (hidden, trail se unlock).
Mission 1: tick 4 pe rumor, tick 7 pe Kaala bank hack karta hai, player bank log se trail (10.66.6.6) pakadta hai, node hack karke identity.txt + hamle ke baad ka transactions.log download karta hai, `arrest kaala`.

## Baaki kaam (aage ke steps, pichla device pe pass hone ke baad)
- Step 2: aur NPCs (normal log ke phone hack: messages/location), police NPC missions, zyada criminals (random events)
- Step 3: 2D shehar map ke upar wahi engine
- Step 4: zyada devices (CCTV, ATM, mall, office), skills/upgrades
- Step 5: Vercel deploy, Capacitor APK
- Baad me: real-player / multiplayer option
