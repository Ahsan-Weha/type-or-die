# TYPE OR DIE 💀

**Type fast. Or get eaten.**

[**▶ Play it now**](https://type-or-die-beige.vercel.app)

![Type or Die gameplay](docs/screenshot.jpg)

A funny, chaotic typing survival arcade game built with Next.js, React, TypeScript, Tailwind CSS, Framer Motion and HTML Canvas. Ridiculous monsters walk toward a tiny panicking human, each carrying a word. Typing that word is the only way to stay alive.

No backend, no accounts, no environment variables. Everything runs in the browser, and records are kept in `localStorage`.

---

## Features

- **A real game engine**: spawning, auto-targeting, per-character hit detection, combos, critical hits, power-ups, random events, difficulty ramps and multi-phase bosses.
- **Five original monsters**, all drawn procedurally on Canvas, each with its own entrance, attack and death animation plus dialogue bubbles:
  - **WiFi Zombie**: rises out of the ground, then dissolves into pixels (`free_wifi`, `password123`, `no_signal`…)
  - **Angry Chicken**: drops from the sky and explodes into feathers and nuggets (`chicken_nuggets`, `fried_rice`, `runaway`…)
  - **Corporate Boss**: rolls in on an office chair and gets fired into orbit (`deadline`, `another_meeting`, `unpaid_overtime`…)
  - **Keyboard Demon**: glitch-teleports in, autocorrects its own word mid-walk, and shatters into keycaps (`backspace`, `typo`, `autocorrect`…)
  - **MEGA GLITCH, the Final Boss**: a giant multi-eyed blob that needs several long phrases to defeat
- **Four modes**: Survival, Time Attack (30s / 60s), Boss Fight and Hardcore
- **Three difficulty levels**: Chill, Normal and Nightmare
- **Power-ups** (type the floating bubble): Slow-mo, Nuke, +1 Heart, Shield and 2x Score
- **Random events**: Chicken Stampede, Power Surge, Matrix Mode, Pizza Delivery, It's Monday, Cat on Keyboard and Gold Rush
- **Juice**: letter projectiles, particles, screen shake, hit-stop on crits, slow-motion, floating score text, a death sequence with a ghost, and confetti on victory
- **Synthesized audio**: every sound effect and the synthwave soundtrack are generated live with the Web Audio API, so there are no audio files to download
- **Typing-speed progression**: every run is tracked. Nine speed ranks (Snail Mode → Typing Deity), a WPM-per-run chart with your best and next-rank lines, 10-run average and trend, a live "/ best" WPM readout in the HUD, and 17 achievements (8 of them for speed and accuracy)
- **Results screen** with score, WPM, accuracy, words, survival time, best combo and personal best, plus Play Again and Share Score
- **Landing page** with an attract-mode demo (the real engine played by a bot), mode previews, the monster roster, personal bests and a local leaderboard with CPU rivals
- **Mobile support**: a custom on-screen keyboard (no autocorrect, no zoom), with an optional fallback to the system keyboard
- **Accessibility**: reduced-motion support (system / on / off), visible focus rings, keyboard-only play, ARIA labels and live regions, high-contrast text

## Controls

| Key | Action |
| --- | --- |
| *Just type* | Attack the auto-targeted (closest) monster. Type a different word's first letter to switch target. |
| `Backspace` | Drop the current target (progress on that word is lost) |
| `Esc` | Pause / resume |
| `Enter` | Start, or play again from the results screen |
| `1`–`4` | Pick a mode in the pre-game menu |
| `R` / `Q` / `M` | Restart / quit to menu / mute (while paused) |

The game auto-pauses when the tab loses focus.

## Getting started

Requirements: **Node.js 20.9+** and npm.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Other scripts:

```bash
npm run build      # production build
npm run start      # serve the production build
npm run typecheck  # TypeScript check
```

## Deploying to Vercel

The project is a standard Next.js App Router app with zero configuration and no environment variables.

**Option A: dashboard**

1. Push this folder to a GitHub, GitLab or Bitbucket repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the detected defaults (Framework: Next.js, Build: `next build`) and click **Deploy**.

**Option B: CLI**

```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

Both pages (`/` and `/play`) are statically prerendered, so the game loads fast from the edge.

## Project structure

```
app/
  layout.tsx          Root layout, fonts, metadata, providers
  page.tsx            Landing page route
  play/page.tsx       Game route
  not-found.tsx       Custom 404
  icon.svg            Favicon
  globals.css         Tailwind v4 theme tokens + component classes
components/
  Providers.tsx       Audio wiring, reduced-motion, Framer Motion config
  MonsterPortrait.tsx Small animated canvas portraits for the landing page
  landing/            Landing page + attract-mode canvas
  game/               GameScreen controller, HUD, typing bar, menus, on-screen keyboard
  ui/                 Buttons, logo, settings modal, sound toggle
lib/
  game/
    types.ts          Shared types
    engine.ts         Pure game simulation (no DOM): spawning, typing, scoring, bosses, events
    monsters.ts       Monster, boss and power-up definitions, word banks, funny messages
    modes.ts          Game modes and difficulty settings
    layout.ts         Shared arena geometry (lanes, sizes, collisions)
    art.ts            Procedural Canvas drawings of every character
    renderer.ts       Draws a GameState: background, characters, labels, particles, effects
  audio.ts            Web Audio synth for sound effects and music
  storage.ts          Validated localStorage persistence for settings and records
```

### Architecture

- **The engine is pure TypeScript.** `GameEngine` takes elapsed time and key presses and mutates a plain `GameState`. It emits events (`kill`, `hit`, `levelUp`, `banner`…) that the UI turns into sound, banners and haptics. Because it has no DOM dependency, the landing page reuses it with a bot typist for the live demo.
- **The renderer is stateless with respect to gameplay.** It reads a `GameState` and draws a frame, caching the static background layers in offscreen canvases.
- **React handles only the UI chrome**: HUD (refreshed at 10 Hz), typing bar, menus and overlays. The canvas runs on its own `requestAnimationFrame` loop, so React re-renders never block the game.

## Customizing

- **Words and dialogue**: edit `lib/game/monsters.ts`. Keep words to `a-z`, `0-9`, `_` and spaces so they can be typed on the on-screen keyboard.
- **Balance**: speeds live in `MONSTERS`, spawn rates and health in `MODES` / `DIFFICULTIES`, and the level ramp in `GameEngine.speedFor` / `spawnInterval`.
- **Colors and fonts**: the Tailwind theme tokens are at the top of `app/globals.css`.

## Data & privacy

Settings and records are stored only in the browser under `tod:settings:v1` and `tod:records:v1`. Corrupted or missing data falls back to defaults. You can clear records from **Settings → Reset records**.

---

Designed & built by **Ahsan Weha**: [ahsan-weha.vercel.app](https://ahsan-weha.vercel.app)

Built with Next.js · React · TypeScript · Tailwind CSS · Framer Motion · Canvas · Web Audio.
