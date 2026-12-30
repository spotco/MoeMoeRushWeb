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
        this._uiCtx = this._uiCanvas.getContext('2d');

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

        this._initInput();
        this._installDebugAPI();
        this._startLoop();
        this._boot();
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

        this._uiCanvas.addEventListener('click', (e) => {
            soundManager.unlock();
            const { x, y } = toLogical(e.clientX, e.clientY);
            this._handlePointerAction(x, y);
        });

        this._uiCanvas.addEventListener(
            'touchstart',
            (e) => {
                soundManager.unlock();
                if (e.touches && e.touches.length > 0) {
                    const t = e.touches[0];
                    const { x, y } = toLogical(t.clientX, t.clientY);
                    if (this._screenName === 'game') {
                        e.preventDefault();
                        this._handlePointerAction(x, y);
                    }
                }
            },
            { passive: false }
        );
    }

    _handlePointerAction(x, y) {
        if (this._screenName === 'game' && this._game_engine && !this._game_engine.ending) {
            if (x < Util.WID / 3) {
                this._game_engine.queueAttack('left');
            } else if (x > (Util.WID * 2) / 3) {
                this._game_engine.queueAttack('right');
            } else {
                this._game_engine.queueAttack('up');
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
    }

    show_intro() {
        this._teardownCurrent();
        KB.clear_pressed();
        this._clearWebGL();
        this._screenName = 'intro';
        this._currentScreen = new IntroCartoon(this);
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

        try {
            if (Resource.TAR_SONG_SOUND && typeof Resource.TAR_SONG_SOUND.ensureLoaded === 'function') {
                await Resource.TAR_SONG_SOUND.ensureLoaded();
            }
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

        // Subtle mute indicator in top-right when muted or just toggled
        if (soundManager.isMuted() || this._muteToastMs > 0) {
            const label = soundManager.isMuted() ? 'MUTED (M)' : 'AUDIO ON (M)';
            ctx.save();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(Util.WID - 120, 6, 112, 22);
            TextRenderer.render_text(ctx, label, Util.WID - 116, 10, 12, 0xFFFFFF, 'left');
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
                    won: eng ? eng.won : false,
                    didFail: S3DGameEngine.DID_FAIL,
                    rank: endCard ? endCard.rank : null,
                    introFrame: intro ? intro._i_frame : null,
                    muted: soundManager.isMuted(),
                    savedRecords: SaveManager.loadAll(),
                };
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
