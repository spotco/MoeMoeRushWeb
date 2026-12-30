# AGENTS.md - Moe Moe Rush HTML5 Port

## Project Overview

This is a faithful, source-matching HTML5 port of **Moe Moe Rush**
([spotco/moemoerush](https://github.com/spotco/moemoerush)), an ActionScript 3
Stage3D + 2D DisplayList rhythm-action game.

The JavaScript source mirrors the original ActionScript 3 source under `_source/src/`
in file layout, class names, method names, field names, mathematical formulas,
timing windows, beatmap parsing, 3D rendering, animations, UI, and audio behavior.

Original source reference (read-only, gitignored):
```text
/home/spotco/dev/MoeMoeRushWeb/_source
```

## Tech Stack

- Zero-build static HTML5 + Vanilla JS ES modules
- **WebGL 1** (`<canvas id="gl-canvas" width="1000" height="500">`) directly porting
  Flash Stage3D (`S3DRenderer`, `S3DCamera`, `S3DObj`, `Matrix3D` / `PerspectiveMatrix3D`)
- **Canvas 2D** (`<canvas id="ui-canvas" width="1000" height="500">`) layered over WebGL,
  directly porting Flash's 2D DisplayList (`MainMenuCard`, `IntroCartoon`, `PlayerGirl`,
  `IngameUI`, `EndCard`, `UIParticle` subclasses)
- **Web Audio API** (`SoundManager.js`) for drift-free `AudioContext.currentTime` rhythm
  synchronization, SFX, and voices, with graceful fallback when audio is suspended
- **localStorage** (`SaveManager.js`) for persisting per-song high scores, max combos, and ranks
- Served locally on port `8106` via `./run.sh` (`python3 -m http.server 8106`)

## Core Principles

1. **Fidelity First**: Match original gameplay, 3D perspective projection (`PerspectiveMatrix3D`
   with `fieldOfViewY = 45` radians quirk preserved), `.osu` beatmap parsing, 32-bit seeded
   PRNG (`Util.random()`), hit timing windows (`PERFECT_RATIO = 0.3`, `GREAT_RATIO = 0.5`),
   scoring, health bar mechanics, 4 songs, 4-panel intro comic, and end card.
2. **File-for-File Mapping**: Every game `.as` file in `_source/src/` maps to a matching ES
   module in `src/`. Third-party Flash libraries (`asunit/`, `com/greensock/`, `org/flixel/`,
   `com/adobe/utils/AGALMiniAssembler.as`) are omitted; `PerspectiveMatrix3D` math lives in
   `src/Matrix3D.js`.
3. **Browser Ergonomics**:
   - Aspect-locked `1000x500` (2:1) responsive scaling inside `100vw x 100dvh` on `#000`
   - Unlock Web Audio on first click/keydown
   - Arrow keys (`Left`, `Right`, `Up`) + `WASD` (`A`, `D`, `W`) + click/touch punch zones
   - `ESC` skips intro; `ESC + Q` exits gameplay to EndCard (original behavior)
   - `window.__GAME_DEBUG__` exposed for deterministic automated QA

## Source Mapping

| Original AS3 (`_source/src/`) | Ported JS (`src/`) | Notes |
|---|---|---|
| `Main.as`, `Preloader.as` | `index.html`, `src/Main.js` | App shell, screen lifecycle, rAF loop, debug hook |
| `Resource.as` | `src/Resource.js` | Asset manifest, preloader, on-demand song decode |
| `Util.as` | `src/Util.js` | Dimensions (`1000x500`), math, exact 32-bit seeded PRNG |
| `KB.as` | `src/KB.js` | Keyboard state tracker (arrows + WASD + ESC/Q) |
| `TextRenderer.as` | `src/TextRenderer.js` | Canvas 2D renderer using `Vanilla.ttf` (`Game` font) |
| `com/adobe/utils/PerspectiveMatrix3D.as` | `src/Matrix3D.js` | Exact Flash `Matrix3D` & `PerspectiveMatrix3D` |
| `S3DCamera.as` | `src/S3DCamera.js` | 3D perspective camera |
| `S3DObj.as` | `src/S3DObj.js` | WebGL textured quad (clamp/repeat shaders, UV/anchor) |
| `S3DRenderer.as` | `src/S3DRenderer.js` | WebGL context, MVP upload, painter's algorithm layers |
| `S3DGameEngine.as` | `src/S3DGameEngine.js` | Core rhythm loop, audio clock sync, spawning, judging |
| `MainMenuCard.as` | `src/MainMenuCard.js` | Title screen + 4 song buttons |
| `IntroCartoon.as` | `src/IntroCartoon.js` | 4-panel fade comic + voices + ESC skip |
| `IngameUI.js` | `src/IngameUI.js` | Score, combo toast, bouncing health bar, exit hint |
| `EndCard.as` | `src/EndCard.js` | Results, rank (`A+/A/B/C/F/Failed`), audio, Main Menu |
| `gameobjects/BaseEnemy.as` | `src/gameobjects/BaseEnemy.js` | 3D approaching enemies (copter, jet, nuke) |
| `gameobjects/PlayerGirl.as` | `src/gameobjects/PlayerGirl.js` | 2D giant schoolgirl run/punch/hit animations |
| `gameobjects/TestDecoration.as` | `src/gameobjects/TestDecoration.js` | Scrolling 3D lampposts, buildings, cars |
| `models/Enemy.as` | `src/models/Enemy.js` | Enemy model & side/type mapping |
| `models/EnemyResult.as` | `src/models/EnemyResult.js` | Hit judgement & point values |
| `models/Song.as` | `src/models/Song.js` | Beatmap state, deterministic side/type assignment, `markEnemy` |
| `models/TimingPoint.as` | `src/models/TimingPoint.js` | BPM & `getBPMAsMillisecondsPerBeat()` |
| `misc/BeatMapParser.as` | `src/misc/BeatMapParser.js` | `.osu` file parser |
| `uiparticle/*.as` | `src/uiparticle/*.js` | All 5 2D overlay particle classes |
| *(Web replacements)* | `src/SoundManager.js`, `src/SaveManager.js` | Web Audio API + `localStorage` persistence |

## Running & Testing

```bash
./run.sh
# Opens at http://127.0.0.1:8106
```

Playwright headless Chromium verification uses port `8106` only and shuts down both
HTTP server and browser before exiting.
