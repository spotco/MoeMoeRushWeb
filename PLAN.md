# PLAN.md - Moe Moe Rush HTML5 Port Checklist

## Phase 1: Scaffold & Assets
- [x] Survey `_source/` (30 game `.as` files, 4 `.osu` beatmaps, images, audio, `Vanilla.ttf`)
- [x] Extract all original assets into `img/`, `snd/`, `data/`, `fonts/`
- [x] Write `AGENTS.md`, `PLAN.md`, `run.sh` (port `8106`)
- [x] Create `index.html` with responsive 2:1 dual-canvas stage (`gl-canvas` + `ui-canvas`), `@font-face` for `Vanilla.ttf`, dark background, and `original source` footer link

## Phase 2: Core Substrate, Models & 3D Renderer
- [x] `src/Util.js` — `WID=1000`, `HEI=500`, math helpers, exact 32-bit `seedRandom`/`random`
- [x] `src/KB.js` — keyboard tracker (Arrow keys, WASD aliases, ESC, Q) + focus handling
- [x] `src/Matrix3D.js` — exact Flash `Matrix3D` + `PerspectiveMatrix3D` (preserving `Math.tan(45/2)` FOV quirk)
- [x] `src/SoundManager.js` — Web Audio API engine (music with exact `AudioContext.currentTime` sync + `performance.now()` fallback, SFX, voices, volume, clean stop/unlock, mute toggle)
- [x] `src/SaveManager.js` — `localStorage` best score / max combo / rank per song
- [x] `src/Resource.js` — asset loader for all images, audio, `.osu` beatmaps, font readiness, on-demand song buffer decoding
- [x] `src/TextRenderer.js` — Canvas 2D renderer using `Vanilla.ttf` (`Game` font)
- [x] `src/models/TimingPoint.js`, `EnemyResult.js`, `Enemy.js`, `Song.js`
- [x] `src/misc/BeatMapParser.js` — exact `.osu` parser with explicit numeric parsing
- [x] `src/S3DCamera.js`, `src/S3DObj.js`, `src/S3DRenderer.js` — WebGL 1 Stage3D port (clamp/repeat shaders, POT textures, CW culling, painter's algorithm layers)

## Phase 3: Game Objects, Particles & Engine
- [x] `src/gameobjects/TestDecoration.js` — 3D lampposts, buildings, cars scrolling along road
- [x] `src/gameobjects/BaseEnemy.js` — 3D helicopter/jet/nuke spawning, approach interpolation, flip, miss/damage
- [x] `src/gameobjects/PlayerGirl.js` — 12-frame run cycle, punch left/right/up0/up1, hit animation
- [x] `src/uiparticle/UIParticle.js`, `FadeoutUIParticle.js`, `FlyUpFadeoutUIParticle.js`, `FlyupTextParticle.js`, `RotatingGravityFadeoutUIParticle.js` (with cached RGB-tinted star sprites)
- [x] `src/IngameUI.js` — score text, combo toast + combo counter, bouncing clipped healthbar, `ESC+Q to exit`
- [x] `src/S3DGameEngine.js` — full rhythm-action game loop, 4000ms lead-in, audio-locked song clock, enemy spawning, input & click/touch zones, judgements, voice lines, particles, win/lose fadeouts

## Phase 4: Screens & Main Entry
- [x] `src/MainMenuCard.js` — title art, 4 song buttons (Days of Dash / Weed Circulation / Ikimashou / Irony), hover cursors, labels, subtle best record display
- [x] `src/IntroCartoon.js` — 4-panel fade comic with crowd/girl/sergeant audio and ESC skip
- [x] `src/EndCard.js` — results screen, rank calculation, `end_jingle` + delayed `girl_end` voice, save persistence, Main Menu button
- [x] `src/Main.js` — boot/preload screen, screen state machine, rAF loop, `window.__GAME_DEBUG__`

## Phase 5: Verification & QA Sign-Off
- [x] Automated unit check for `BeatMapParser` + `Song` + `Util.random` across all 4 `.osu` beatmaps
- [ ] Headless Chromium Playwright E2E test on port `8106`:
  - Zero 404s, zero console/page errors
  - Visual screenshot inspection of Main Menu, Intro Cartoon, Gameplay (3D road/buildings/cars/enemies + PlayerGirl + HUD + hit particles/popups), and EndCard (both Win and Fail/Lose)
  - Verify all 4 songs load and run cleanly
  - Verify audio sync, hit judgements (Perfect/Great/OK/Miss), combo, health drain, ESC skip, ESC+Q exit, Main Menu return, and localStorage persistence
- [ ] Fix all Reviewer defects until clean sign-off
- [ ] Clean local git commits (no push)
