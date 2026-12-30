import { Util } from './Util.js';
import { KB } from './KB.js';
import { Resource } from './Resource.js';
import { soundManager } from './SoundManager.js';
import { SaveManager } from './SaveManager.js';
import { TextRenderer } from './TextRenderer.js';
import { S3DRenderer } from './S3DRenderer.js';
import { S3DGameEngine } from './S3DGameEngine.js';
import { BeatMapParser } from './misc/BeatMapParser.js';
import { MainMenuCard } from './MainMenuCard.js';
import { IntroCartoon } from './IntroCartoon.js';
import { EndCard } from './EndCard.js';

export class Main {
    constructor() {
        this._glCanvas = document.getElementById('gl-canvas');
        this._uiCanvas = document.getElementById('ui-canvas');
        this._stageWrap = document.getElementById('stage-wrap');
        this._uiCtx = this._uiCanvas.getContext('2d');

        this._touchHud = document.getElementById('touch-hud');
        this._touchPauseBtn = document.getElementById('touch-pause-btn');
        this._touchMuteBtn = document.getElementById('touch-mute-btn');
        this._landscapeZones = document.getElementById('landscape-zones');
        this._portraitDeck = document.getElementById('portrait-deck');
        this._portraitPads = document.getElementById('portrait-pads');
        this._portraitSkipBtn = document.getElementById('portrait-skip-btn');
        this._portraitRetryBtn = document.getElementById('portrait-retry-btn');
        this._portraitMenuBtn = document.getElementById('portrait-menu-btn');
        this._pauseOverlay = document.getElementById('pause-overlay');
        this._pauseResumeBtn = document.getElementById('pause-resume-btn');
        this._pauseRestartBtn = document.getElementById('pause-restart-btn');
        this._pauseMuteBtn = document.getElementById('pause-mute-btn');
        this._pauseExitBtn = document.getElementById('pause-exit-btn');

        this._touchMode = false;
        this._laneFlashTimers = { left: null, up: null, right: null };

        this._renderer = new S3DRenderer();
        try {
            this._renderer.init(this._glCanvas);
            this._gl = this._renderer._gl;
            this._renderer.clearBlack();
        } catch (err) {
            console.error('Failed to initialize WebGL S3DRenderer:', err);
            this._gl = null;
        }

        this._game_engine = null;
        this._currentScreen = null;
        this._screenName = 'loading'; // 'loading' | 'menu' | 'intro' | 'game' | 'end'
        this._loadProgress = 0;
        this._loadError = null;
        this._loadingSong = false;

        this._lastRafMs = performance.now();
        this._lastMDown = false;
        this._muteToastMs = 0;

        this._detectInitialTouchMode();
        this._initInput();
        this._initOverlayControls();
        this._syncUIState();
        this._syncMuteUI();
        this._installDebugAPI();
        this._startLoop();
        this._boot();
    }

    isTouchMode() {
        return this._touchMode;
    }

    _detectInitialTouchMode() {
        const isTouch = !!(
            (typeof window !== 'undefined' &&
                window.matchMedia &&
                window.matchMedia('(pointer: coarse)').matches) ||
            (typeof window !== 'undefined' && 'ontouchstart' in window) ||
            (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)
        );
        if (isTouch) {
            this._enableTouchMode();
        }
    }

    _enableTouchMode() {
        if (this._touchMode) return;
        this._touchMode = true;
        if (typeof document !== 'undefined') {
            document.documentElement.classList.add('touch-mode');
            if (document.body) {
                document.body.classList.add('touch-mode');
            }
        }
    }

    _syncUIState() {
        if (typeof document === 'undefined' || !document.body) return;
        const body = document.body;
        const screenClasses = ['screen-loading', 'screen-menu', 'screen-intro', 'screen-game', 'screen-end'];
        for (const cls of screenClasses) {
            body.classList.remove(cls);
        }
        body.classList.add('screen-' + this._screenName);
        body.classList.toggle('touch-mode', this._touchMode);

        const isPaused = !!(
            this._screenName === 'game' &&
            this._game_engine &&
            this._game_engine.paused
        );
        const isLoadingSong = !!(this._screenName === 'game' && this._loadingSong);
        const isEnding = !!(
            this._screenName === 'game' &&
            this._game_engine &&
            this._game_engine.ending
        );

        body.classList.toggle('game-paused', isPaused);
        body.classList.toggle('game-loading-song', isLoadingSong);
        body.classList.toggle('game-ending', isEnding);
    }

    _syncMuteUI() {
        const muted = soundManager.isMuted();
        if (this._touchMuteBtn) {
            this._touchMuteBtn.textContent = muted ? '🔇' : '🔊';
            this._touchMuteBtn.setAttribute('aria-pressed', String(muted));
            this._touchMuteBtn.classList.toggle('is-muted', muted);
        }
        if (this._pauseMuteBtn) {
            this._pauseMuteBtn.textContent = muted ? '🔇 Unmute' : '🔊 Mute';
        }
    }

    _refreshPortraitMenu() {
        if (typeof document === 'undefined') return;
        const bestEls = document.querySelectorAll('#portrait-menu [data-best-for]');
        for (const el of bestEls) {
            const key = el.getAttribute('data-best-for');
            const rec = SaveManager.getRecord(key);
            if (rec && rec.bestRank && rec.bestRank !== 'Failed') {
                el.textContent = `Best: ${rec.bestRank} (${rec.bestScore})`;
            } else {
                el.textContent = '';
            }
        }
    }

    _flashLane(side) {
        if (!side || typeof document === 'undefined') return;
        const targets = document.querySelectorAll(`[data-side="${side}"]`);
        for (const el of targets) {
            el.classList.add('is-active');
        }
        if (this._laneFlashTimers[side]) {
            clearTimeout(this._laneFlashTimers[side]);
        }
        this._laneFlashTimers[side] = setTimeout(() => {
            this._laneFlashTimers[side] = null;
            for (const el of targets) {
                el.classList.remove('is-active');
            }
        }, 120);
    }

    _triggerGameplayAttack(side) {
        if (
            this._screenName === 'game' &&
            this._game_engine &&
            !this._loadingSong &&
            !this._game_engine.ending &&
            !this._game_engine.paused
        ) {
            this._game_engine.queueAttack(side);
            this._flashLane(side);
            return true;
        }
        return false;
    }

    _bindTapButton(el, handler) {
        if (!el) return;
        let lastTouchMs = 0;
        el.addEventListener(
            'touchstart',
            (e) => {
                e.stopPropagation();
                soundManager.unlock();
                this._enableTouchMode();
            },
            { passive: true }
        );
        el.addEventListener(
            'touchend',
            (e) => {
                e.preventDefault();
                e.stopPropagation();
                lastTouchMs = performance.now();
                soundManager.unlock();
                this._enableTouchMode();
                handler(e);
            },
            { passive: false }
        );
        el.addEventListener('click', (e) => {
            e.stopPropagation();
            if (performance.now() - lastTouchMs < 450) return;
            soundManager.unlock();
            handler(e);
        });
    }

    _initOverlayControls() {
        // Suppress long-press context menus across interactive game/touch containers
        const preventContext = (e) => {
            e.preventDefault();
        };
        for (const el of [
            this._uiCanvas,
            this._stageWrap,
            this._landscapeZones,
            this._portraitDeck,
            this._touchHud,
        ]) {
            if (el) {
                el.addEventListener('contextmenu', preventContext);
            }
        }

        // Touch HUD controls
        this._bindTapButton(this._touchPauseBtn, () => {
            if (
                this._screenName === 'game' &&
                this._game_engine &&
                !this._loadingSong &&
                !this._game_engine.ending
            ) {
                this._game_engine.pause();
            }
        });

        this._bindTapButton(this._touchMuteBtn, () => {
            soundManager.toggleMute();
            this._muteToastMs = 1500;
            this._syncMuteUI();
        });

        // Pause modal buttons
        this._bindTapButton(this._pauseResumeBtn, () => {
            if (this._game_engine && this._game_engine.paused) {
                this._game_engine.resume();
            }
        });

        this._bindTapButton(this._pauseRestartBtn, () => {
            if (this._screenName === 'game') {
                this.begin_game();
            }
        });

        this._bindTapButton(this._pauseMuteBtn, () => {
            soundManager.toggleMute();
            this._muteToastMs = 1500;
            this._syncMuteUI();
        });

        this._bindTapButton(this._pauseExitBtn, () => {
            this.show_menu();
        });

        // Portrait menu song select cards
        const songCards = document.querySelectorAll('#portrait-menu .pm-song-card');
        for (const card of songCards) {
            const songKey = card.getAttribute('data-song-key');
            this._bindTapButton(card, () => {
                if (this._screenName === 'menu' && this._currentScreen instanceof MainMenuCard) {
                    this._currentScreen.selectSong(songKey, false);
                }
            });
        }

        // Portrait intro skip
        this._bindTapButton(this._portraitSkipBtn, () => {
            if (this._screenName === 'intro' && this._currentScreen) {
                this._currentScreen.skip();
            }
        });

        // Portrait end screen actions
        this._bindTapButton(this._portraitRetryBtn, () => {
            if (this._screenName === 'end') {
                this.begin_game();
            }
        });

        this._bindTapButton(this._portraitMenuBtn, () => {
            if (this._screenName === 'end') {
                this.show_menu();
            }
        });

        // Landscape full-viewport 3-column multi-touch zones
        if (this._landscapeZones) {
            const mapViewportXToSide = (clientX) => {
                const w = window.innerWidth || 1;
                if (clientX < w / 3) return 'left';
                if (clientX > (w * 2) / 3) return 'right';
                return 'up';
            };

            this._landscapeZones.addEventListener(
                'touchstart',
                (e) => {
                    soundManager.unlock();
                    this._enableTouchMode();
                    if (
                        this._screenName === 'game' &&
                        this._game_engine &&
                        !this._loadingSong &&
                        !this._game_engine.ending &&
                        !this._game_engine.paused
                    ) {
                        e.preventDefault();
                        const changed = e.changedTouches;
                        for (let i = 0; i < changed.length; i++) {
                            const side = mapViewportXToSide(changed[i].clientX);
                            this._triggerGameplayAttack(side);
                        }
                    }
                },
                { passive: false }
            );

            this._landscapeZones.addEventListener('click', (e) => {
                soundManager.unlock();
                const side = mapViewportXToSide(e.clientX);
                this._triggerGameplayAttack(side);
            });
        }

        // Portrait 3-pad multi-touch container
        if (this._portraitPads) {
            const mapTouchToPadSide = (clientX, clientY) => {
                const hit = document.elementFromPoint(clientX, clientY);
                const pad = hit && typeof hit.closest === 'function' ? hit.closest('[data-side]') : null;
                if (pad) {
                    return pad.getAttribute('data-side');
                }
                const rect = this._portraitPads.getBoundingClientRect();
                if (!rect.width) return 'up';
                const relX = (clientX - rect.left) / rect.width;
                if (relX < 1 / 3) return 'left';
                if (relX > 2 / 3) return 'right';
                return 'up';
            };

            this._portraitPads.addEventListener(
                'touchstart',
                (e) => {
                    soundManager.unlock();
                    this._enableTouchMode();
                    if (
                        this._screenName === 'game' &&
                        this._game_engine &&
                        !this._loadingSong &&
                        !this._game_engine.ending &&
                        !this._game_engine.paused
                    ) {
                        e.preventDefault();
                        const changed = e.changedTouches;
                        for (let i = 0; i < changed.length; i++) {
                            const side = mapTouchToPadSide(changed[i].clientX, changed[i].clientY);
                            this._triggerGameplayAttack(side);
                        }
                    }
                },
                { passive: false }
            );

            this._portraitPads.addEventListener('click', (e) => {
                soundManager.unlock();
                const side = mapTouchToPadSide(e.clientX, e.clientY);
                this._triggerGameplayAttack(side);
            });
        }
    }

    _initInput() {
        if (typeof KB.init === 'function') {
            KB.init(window);
        } else {
            new KB(window);
        }

        const unlockOnce = () => {
            soundManager.unlock();
        };
        window.addEventListener('keydown', unlockOnce, { passive: true });
        window.addEventListener('pointerdown', unlockOnce, { passive: true });
        window.addEventListener(
            'touchstart',
            () => {
                soundManager.unlock();
                this._enableTouchMode();
            },
            { passive: true }
        );

        const toLogical = (clientX, clientY) => {
            const rect = this._uiCanvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return { x: 0, y: 0 };
            return {
                x: ((clientX - rect.left) / rect.width) * Util.WID,
                y: ((clientY - rect.top) / rect.height) * Util.HEI,
            };
        };

        this._uiCanvas.addEventListener('mousemove', (e) => {
            const { x, y } = toLogical(e.clientX, e.clientY);
            if (this._currentScreen && typeof this._currentScreen.onMouseMove === 'function') {
                const hover = this._currentScreen.onMouseMove(x, y);
                this._uiCanvas.style.cursor = hover ? 'pointer' : 'default';
            } else {
                this._uiCanvas.style.cursor = 'default';
            }
        });

        let lastCanvasTouchMenuMs = 0;
        this._uiCanvas.addEventListener('click', (e) => {
            soundManager.unlock();
            if (performance.now() - lastCanvasTouchMenuMs < 450) return;
            const { x, y } = toLogical(e.clientX, e.clientY);
            this._handlePointerAction(x, y);
        });

        this._uiCanvas.addEventListener(
            'touchstart',
            (e) => {
                soundManager.unlock();
                this._enableTouchMode();
                if (!e.changedTouches || e.changedTouches.length === 0) return;

                if (
                    this._screenName === 'game' &&
                    this._game_engine &&
                    !this._loadingSong &&
                    !this._game_engine.ending &&
                    !this._game_engine.paused
                ) {
                    e.preventDefault();
                    for (let i = 0; i < e.changedTouches.length; i++) {
                        const t = e.changedTouches[i];
                        const { x } = toLogical(t.clientX, t.clientY);
                        const side =
                            x < Util.WID / 3
                                ? 'left'
                                : x > (Util.WID * 2) / 3
                                  ? 'right'
                                  : 'up';
                        this._triggerGameplayAttack(side);
                    }
                    return;
                }
            },
            { passive: false }
        );

        this._uiCanvas.addEventListener(
            'touchend',
            (e) => {
                soundManager.unlock();
                this._enableTouchMode();
                if (!e.changedTouches || e.changedTouches.length === 0) return;

                if (
                    this._screenName === 'menu' ||
                    this._screenName === 'intro' ||
                    this._screenName === 'end'
                ) {
                    e.preventDefault();
                    lastCanvasTouchMenuMs = performance.now();
                    const t = e.changedTouches[0];
                    const { x, y } = toLogical(t.clientX, t.clientY);
                    this._handlePointerAction(x, y);
                }
            },
            { passive: false }
        );
    }

    _handlePointerAction(x, y) {
        if (
            this._screenName === 'game' &&
            this._game_engine &&
            !this._loadingSong &&
            !this._game_engine.ending &&
            !this._game_engine.paused
        ) {
            if (x < Util.WID / 3) {
                this._triggerGameplayAttack('left');
            } else if (x > (Util.WID * 2) / 3) {
                this._triggerGameplayAttack('right');
            } else {
                this._triggerGameplayAttack('up');
            }
            return;
        }

        if (this._currentScreen && typeof this._currentScreen.onClick === 'function') {
            this._currentScreen.onClick(x, y);
        }
    }

    async _boot() {
        SaveManager.loadAll();
        try {
            await Resource.loadAll((progress) => {
                this._loadProgress = progress;
            });
            this._loadProgress = 1;
            this.show_menu();
        } catch (err) {
            console.error('Failed to load resources:', err);
            this._loadError = err ? String(err.message || err) : 'Asset load error';
        }
    }

    _clearWebGL() {
        if (this._renderer && typeof this._renderer.clearBlack === 'function') {
            this._renderer.clearBlack();
        } else if (this._gl) {
            this._gl.clearColor(0, 0, 0, 1);
            this._gl.clear(this._gl.COLOR_BUFFER_BIT);
        }
    }

    _teardownCurrent() {
        if (this._currentScreen && typeof this._currentScreen.dispose === 'function') {
            this._currentScreen.dispose();
        }
        this._currentScreen = null;

        if (this._game_engine) {
            this._game_engine.dispose();
            this._game_engine = null;
        }
        this._uiCanvas.style.cursor = 'default';
    }

    show_menu() {
        this._teardownCurrent();
        KB.clear_pressed();
        soundManager.stopAll();
        this._clearWebGL();
        this._loadingSong = false;
        this._screenName = 'menu';
        this._currentScreen = new MainMenuCard(this);
        this._refreshPortraitMenu();
        this._syncUIState();
    }

    show_intro() {
        this._teardownCurrent();
        KB.clear_pressed();
        this._clearWebGL();
        this._screenName = 'intro';
        this._currentScreen = new IntroCartoon(this);
        this._syncUIState();
    }

    async begin_game() {
        if (Resource.TAR_SONG_BEATMAP == null) {
            console.warn('TAR_SONG_BEATMAP is null');
            this.show_menu();
            return;
        }

        this._teardownCurrent();
        KB.clear_pressed();
        this._loadingSong = true;
        this._screenName = 'game';
        this._syncUIState();

        try {
            const loadTasks = [
                soundManager.ensureUnlocked(250),
                Resource.ensureAllSfxDecoded(),
            ];
            if (Resource.TAR_SONG_SOUND && typeof Resource.TAR_SONG_SOUND.ensureLoaded === 'function') {
                loadTasks.push(Resource.TAR_SONG_SOUND.ensureLoaded());
            }
            await Promise.all(loadTasks);
        } catch (err) {
            console.warn('Song decode warning (continuing with timer fallback):', err);
        }

        // Guard in case user navigated away while song was loading
        if (this._screenName !== 'game') return;
        this._loadingSong = false;

        const song = BeatMapParser.parseBeatmapFile(Resource.TAR_SONG_BEATMAP);
        song.music = Resource.TAR_SONG_SOUND;

        if (this._renderer) {
            this._renderer._layers.length = 0;
        }

        this._game_engine = new S3DGameEngine();
        this._game_engine.init(this._uiCanvas, this, this._renderer, song);
        this._syncUIState();
    }

    end_game() {
        if (this._game_engine) {
            this._game_engine.dispose();
            this._game_engine = null;
        }
        KB.clear_pressed();
        this._clearWebGL();
        this._screenName = 'end';
        this._currentScreen = new EndCard(this);
        this._syncUIState();
    }

    lose_game() {
        if (this._game_engine) {
            this._game_engine.dispose();
            this._game_engine = null;
        }
        KB.clear_pressed();
        this._clearWebGL();
        this._screenName = 'end';
        this._currentScreen = new EndCard(this);
        this._syncUIState();
    }

    _startLoop() {
        const tick = (now) => {
            const dtMs = Math.min(Math.max(now - this._lastRafMs, 0), 100);
            this._lastRafMs = now;

            this._update(dtMs);
            this._render();

            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    }

    _update(dtMs) {
        // Latched + edge-triggered M key mute toggle
        const mDown = KB.is_key_down(KB.M);
        const mPressed = KB.consume_pressed(KB.M) || (mDown && !this._lastMDown);
        if (mPressed) {
            soundManager.toggleMute();
            this._muteToastMs = 1500;
            this._syncMuteUI();
        }
        this._lastMDown = mDown;

        if (this._muteToastMs > 0) {
            this._muteToastMs = Math.max(0, this._muteToastMs - dtMs);
        }

        if (this._screenName === 'game') {
            if (this._game_engine && !this._loadingSong) {
                this._game_engine.update();
                if (this._game_engine && this._renderer) {
                    this._renderer.update();
                }
            }
        } else if (this._currentScreen && typeof this._currentScreen.update === 'function') {
            this._currentScreen.update(dtMs);
        }
    }

    _render() {
        const ctx = this._uiCtx;
        ctx.clearRect(0, 0, Util.WID, Util.HEI);

        if (this._screenName === 'loading') {
            this._renderLoading(ctx);
        } else if (this._screenName === 'game') {
            if (this._loadingSong) {
                this._renderLoadingSong(ctx);
            } else if (this._game_engine) {
                this._game_engine.render2D(ctx);
            }
        } else if (this._currentScreen && typeof this._currentScreen.render === 'function') {
            this._currentScreen.render(ctx);
        }

        // Subtle mute indicator when muted or just toggled (desktop only; touch HUD shows dedicated Mute button)
        if (!this.isTouchMode() && (soundManager.isMuted() || this._muteToastMs > 0)) {
            const label = soundManager.isMuted() ? 'MUTED (M)' : 'AUDIO ON (M)';
            const boxW = 116;
            const boxH = 22;
            const boxX =
                this._screenName === 'menu' || this._screenName === 'end'
                    ? 8
                    : Util.WID - 124;
            const boxY = 6;
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(boxX, boxY, boxW, boxH);
            TextRenderer.render_text(ctx, label, boxX + 4, boxY + 4, 12, 0xFFFFFF, 'left');
            ctx.restore();
        }
    }

    _renderLoading(ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, Util.WID, Util.HEI);

        const barW = 460;
        const barH = 22;
        const barX = (Util.WID - barW) / 2;
        const barY = Util.HEI / 2 - barH / 2;

        TextRenderer.render_text(
            ctx,
            this._loadError ? 'Load Error: ' + this._loadError : 'Loading Moe Moe Rush...',
            Util.WID / 2,
            barY - 40,
            24,
            0xFFFFFF,
            'center'
        );

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.strokeRect(barX, barY, barW, barH);

        ctx.fillStyle = '#FF6E90';
        const pct = Math.max(0, Math.min(1, this._loadProgress));
        ctx.fillRect(barX + 3, barY + 3, (barW - 6) * pct, barH - 6);

        TextRenderer.render_text(
            ctx,
            Math.round(pct * 100) + '%',
            Util.WID / 2,
            barY + 34,
            16,
            0xFFFFFF,
            'center'
        );
    }

    _renderLoadingSong(ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, Util.WID, Util.HEI);
        TextRenderer.render_text(
            ctx,
            'Loading song...',
            Util.WID / 2,
            Util.HEI / 2 - 14,
            24,
            0xFFFFFF,
            'center'
        );
    }

    _installDebugAPI() {
        const self = this;

        window.__GAME_DEBUG__ = {
            getState() {
                const eng = self._game_engine;
                const song = eng ? eng._song : null;
                const endCard = self._screenName === 'end' ? self._currentScreen : null;
                const intro = self._screenName === 'intro' ? self._currentScreen : null;

                return {
                    screen: self._screenName,
                    loadingSong: self._loadingSong,
                    songKey: Resource.TAR_SONG_KEY || null,
                    songTitle: song ? song.title : null,
                    timeMs: eng ? eng._last_time : 0,
                    musicStarted: eng ? eng._music_has_started : false,
                    score: eng ? (song ? Math.floor(song.points) : S3DGameEngine.SCORE) : S3DGameEngine.SCORE,
                    combo: song ? song.combo : 0,
                    maxCombo: S3DGameEngine.CT_MAX_COMBO,
                    health: song ? song.playerHealth : 0,
                    maxHealth: song ? song.constructor.MAX_HEALTH : 10,
                    perfect: S3DGameEngine.CT_PERFECT,
                    great: S3DGameEngine.CT_GOOD,
                    ok: S3DGameEngine.CT_OK,
                    miss: S3DGameEngine.CT_MISS,
                    activeEnemies: eng ? eng._enemies.length : 0,
                    decorations: eng ? eng._decorations.length : 0,
                    uiParticles: eng ? eng._ui_particles.length : 0,
                    ending: eng ? eng.ending : false,
                    paused: eng ? eng.paused : false,
                    won: eng ? eng.won : false,
                    didFail: S3DGameEngine.DID_FAIL,
                    rank: endCard ? endCard.rank : null,
                    introFrame: intro ? intro._i_frame : null,
                    muted: soundManager.isMuted(),
                    audioContextState: soundManager.getContextState(),
                    songDecoded: !!(Resource.TAR_SONG_SOUND && Resource.TAR_SONG_SOUND.isDecoded()),
                    musicClockActive: !!(eng && eng._channel && eng._channel.isAudioClockActive()),
                    touchMode: self.isTouchMode(),
                    savedRecords: SaveManager.loadAll(),
                };
            },

            pause() {
                if (self._screenName === 'game' && self._game_engine) {
                    return self._game_engine.pause();
                }
                return false;
            },

            resume() {
                if (self._screenName === 'game' && self._game_engine) {
                    return self._game_engine.resume();
                }
                return false;
            },

            togglePause() {
                if (self._screenName === 'game' && self._game_engine) {
                    return self._game_engine.togglePause();
                }
                return false;
            },

            isTouchMode() {
                return self.isTouchMode();
            },

            selectSong(songKey, skipIntro = false) {
                if (self._screenName !== 'menu' || !(self._currentScreen instanceof MainMenuCard)) {
                    self.show_menu();
                }
                return self._currentScreen.selectSong(songKey, skipIntro);
            },

            skipIntro() {
                if (self._screenName === 'intro' && self._currentScreen) {
                    self._currentScreen.skip();
                    return true;
                }
                return false;
            },

            triggerAttack(side) {
                if (self._screenName === 'game' && self._game_engine) {
                    self._game_engine.queueAttack(side);
                    self._game_engine.update();
                    if (self._game_engine && self._renderer) {
                        self._renderer.update();
                    }
                    return true;
                }
                return false;
            },

            advanceTimeToNextEnemy(offsetMs = 0) {
                if (self._screenName === 'game' && self._game_engine) {
                    const info = self._game_engine.debugAdvanceToNextEnemy(offsetMs);
                    if (info) {
                        self._game_engine.update();
                        if (self._game_engine && self._renderer) {
                            self._renderer.update();
                        }
                    }
                    return info;
                }
                return null;
            },

            autoHitNext(offsetMs = 0) {
                if (self._screenName === 'game' && self._game_engine) {
                    const info = self._game_engine.debugAdvanceToNextEnemy(offsetMs);
                    if (!info) return null;
                    self._game_engine.queueAttack(info.side);
                    self._game_engine.update();
                    if (self._game_engine && self._renderer) {
                        self._renderer.update();
                    }
                    return info;
                }
                return null;
            },

            triggerWin() {
                if (self._screenName === 'game' && self._game_engine) {
                    self._game_engine.initialize_ending_sequence();
                    self._game_engine.fadeout_moment = self._game_engine._last_time - 1;
                    self._game_engine.update();
                    return true;
                }
                return false;
            },

            triggerLose() {
                if (self._screenName === 'game' && self._game_engine) {
                    self._game_engine.initialize_losing_sequence();
                    self._game_engine.fadeout_moment = self._game_engine._last_time - 1;
                    self._game_engine.update();
                    return true;
                }
                return false;
            },

            returnToMenu() {
                self.show_menu();
                return true;
            },
        };
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.__GAME_MAIN__ = new Main();
});
