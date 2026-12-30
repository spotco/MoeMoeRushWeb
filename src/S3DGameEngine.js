import { Util, Vector3D } from './Util.js';
import { KB } from './KB.js';
import { Resource } from './Resource.js';
import { S3DObj } from './S3DObj.js';
import { TestDecoration } from './gameobjects/TestDecoration.js';
import { BaseEnemy } from './gameobjects/BaseEnemy.js';
import { PlayerGirl } from './gameobjects/PlayerGirl.js';
import { FlyUpFadeoutUIParticle } from './uiparticle/FlyUpFadeoutUIParticle.js';
import { FlyupTextParticle } from './uiparticle/FlyupTextParticle.js';
import { RotatingGravityFadeoutUIParticle } from './uiparticle/RotatingGravityFadeoutUIParticle.js';
import { IngameUI } from './IngameUI.js';
import { Enemy } from './models/Enemy.js';
import { EnemyResult } from './models/EnemyResult.js';

export class S3DGameEngine {
    static CT_PERFECT = 0;
    static CT_GOOD = 0;
    static CT_OK = 0;
    static CT_MISS = 0;
    static SCORE = 0;
    static CT_MAX_COMBO = 0;
    static DID_FAIL = true;

    static STAR_COLORS = [0xff8383, 0xffc5c5, 0xffc3a5, 0xff6e90, 0xff2256];

    constructor() {
        this.TIME_BEFORE_SONG = 4000;
        this.ENEMY_PREPARE_BEAT_COUNT = 8;

        this._channel = null;
        this._renderer = null;
        this._stage = null;
        this._main = null;

        this._ground = null;
        this._ground_fill = null;
        this._sky_fill = null;

        this._player = new PlayerGirl();

        this._layer_bg = [];
        this._layer_objects = [];

        this._decorations = [];
        this._enemies = [];

        this._music_has_started = false;
        this._manual_clock = false;

        this._song = null;
        this._timingPoint = null;
        this._ui_particles = [];
        this._small_combo_achieved = false;
        this._medium_combo_achieved = false;
        this._big_combo_achieved = false;

        this._ingame_ui = null;
        this._cover_visible = true;

        this._start_time = 0;
        this._music_start_perf_ms = 0;
        this._last_time = 0;
        this._dt = 0;
        this._dt_scale = 0;

        this._last_left = false;
        this._last_right = false;
        this._last_top = false;
        this._queued_attacks = [];

        this.ending = false;
        this.won = false;
        this.paused = false;
        this._paused_time = 0;
        this.fadeout_moment = 0;
        this.fadeBoxAlpha = 0;
        this._disposed = false;
    }

    init(stage, main, renderer, song) {
        this._renderer = renderer;
        this._stage = stage;
        this._song = song;
        this._main = main;

        S3DGameEngine.CT_MAX_COMBO = 0;
        S3DGameEngine.DID_FAIL = true;
        S3DGameEngine.CT_PERFECT = 0;
        S3DGameEngine.CT_GOOD = 0;
        S3DGameEngine.CT_OK = 0;
        S3DGameEngine.CT_MISS = 0;
        S3DGameEngine.SCORE = 0;

        this._renderer._layers.length = 0;
        this._renderer._layers.push(this._layer_bg);
        this._renderer._layers.push(this._layer_objects);

        this._renderer._camera.set_position(0, 7, 10);
        this._renderer._camera._look_at_target.x = 0;
        this._renderer._camera._look_at_target.y = 7;
        this._renderer._camera._look_at_target.z = 0;

        const ctx3d = this._renderer._context;

        this._sky_fill = new S3DObj(ctx3d, Resource.RESC_SKY);
        this._sky_fill.set_position(0, -40, -261);
        this._sky_fill.set_anchor_point(0.5, 0);
        this._sky_fill._scale = 290;
        this._sky_fill.update_vertex(0, S3DObj.I_ELE_X, -1.2);
        this._sky_fill.update_vertex(1, S3DObj.I_ELE_X, -1.2);
        this._sky_fill.update_vertex(2, S3DObj.I_ELE_X, 1.2);
        this._sky_fill.update_vertex(3, S3DObj.I_ELE_X, 1.2);
        this._sky_fill.upload_vertex_uv_buffers();
        this._layer_bg.push(this._sky_fill);

        this._ground_fill = new S3DObj(ctx3d, Resource.RESC_GROUND_FILL);
        this._ground_fill.set_position(0, 10, -200);
        this._ground_fill.set_anchor_point(0.5, 1);
        this._ground_fill._scale = 600;
        this._layer_bg.push(this._ground_fill);

        this._ground = new S3DObj(ctx3d, Resource.RESC_GROUND);
        this._ground.set_position(0, -3, 2);
        this._ground._scale = 30;
        this._ground._rotation_x = -85;
        this._ground.set_anchor_point(0.5, 0.5);
        this._ground.extend_y(20);
        this._ground._shader = S3DObj.REPEAT_SHADER;
        this._layer_bg.push(this._ground);

        const buildings = [
            Resource.RESC_BUILING_0,
            Resource.RESC_BUILING_1,
            Resource.RESC_BUILING_2,
            Resource.RESC_BUILING_3,
        ];

        let side_i = 0;
        for (let i = -0.2; i < 2; i += 0.049) {
            let cur = new TestDecoration(ctx3d, Resource.RESC_LAMPPOST);
            cur._t = i;
            cur._x = side_i % 2 === 0 ? -9 : 9;
            if (side_i % 2 !== 0) {
                cur.update_vertex(0, S3DObj.I_ELE_U, 1);
                cur.update_vertex(1, S3DObj.I_ELE_U, 1);
                cur.update_vertex(2, S3DObj.I_ELE_U, 0);
                cur.update_vertex(3, S3DObj.I_ELE_U, 0);
                cur.upload_vertex_uv_buffers();
            }
            side_i++;
            this._decorations.push(cur);
            this._layer_objects.push(cur);

            cur = new TestDecoration(ctx3d, buildings[Math.floor(Math.random() * 4)]);
            cur._t = i;
            if (side_i % 2 !== 0) {
                cur.update_vertex(0, S3DObj.I_ELE_U, 1);
                cur.update_vertex(1, S3DObj.I_ELE_U, 1);
                cur.update_vertex(2, S3DObj.I_ELE_U, 0);
                cur.update_vertex(3, S3DObj.I_ELE_U, 0);
                cur.upload_vertex_uv_buffers();
            }
            cur._scale = Util.rand_range(17, 25);
            cur._building_mode = true;
            cur._x = (side_i % 2 === 0 ? -1 : 1) * Util.rand_range(25, 45);
            this._decorations.push(cur);
            this._layer_objects.push(cur);

            cur = new TestDecoration(ctx3d, buildings[Math.floor(Math.random() * 4)]);
            cur._t = i + Util.rand_range(0.1, 0.2);
            if (side_i % 2 !== 0) {
                cur.update_vertex(0, S3DObj.I_ELE_U, 1);
                cur.update_vertex(1, S3DObj.I_ELE_U, 1);
                cur.update_vertex(2, S3DObj.I_ELE_U, 0);
                cur.update_vertex(3, S3DObj.I_ELE_U, 0);
                cur.upload_vertex_uv_buffers();
            }
            cur._scale = Util.rand_range(22, 30);
            cur._building_mode = true;
            cur._x = (side_i % 2 === 0 ? -1 : 1) * Util.rand_range(35, 55);
            this._decorations.push(cur);
            this._layer_objects.push(cur);
        }

        const cars = [Resource.RESC_CAR1, Resource.RESC_CAR2, Resource.RESC_CAR3, Resource.RESC_CAR4];
        for (let i = -0.2; i < 2; i += 0.333) {
            const cur = new TestDecoration(ctx3d, cars[side_i % 4]);
            cur._t = i;
            cur._x = side_i % 2 === 0 ? -3 : 3;
            side_i++;
            this._decorations.push(cur);
            this._layer_objects.push(cur);
        }

        // Initialize clock: lead-in counts from -TIME_BEFORE_SONG (-4000ms) up to 0
        const now = performance.now();
        this._start_time = now + this.TIME_BEFORE_SONG;
        this._music_start_perf_ms = this._start_time;
        this._last_time = -this.TIME_BEFORE_SONG;
        this._dt = 0;
        this._dt_scale = 0;

        this._player.init();
        this._ingame_ui = new IngameUI(this._main);
        this.paused = false;
        this._paused_time = 0;

        if (Resource.RESC_SFX_CROWD) {
            Resource.RESC_SFX_CROWD.play();
        }

        this._cover_visible = true;
        KB.clear_pressed();
    }

    dispose() {
        if (this._disposed) return;
        this._disposed = true;
        this.paused = false;

        if (this._channel) {
            this._channel.stop();
            this._channel = null;
        }
        if (this._ground) this._ground.dispose();
        if (this._ground_fill) this._ground_fill.dispose();
        if (this._sky_fill) this._sky_fill.dispose();
        for (const dec of this._decorations) dec.dispose();
        for (const enemy of this._enemies) enemy.dispose();
        this._decorations.length = 0;
        this._enemies.length = 0;
        this._layer_bg.length = 0;
        this._layer_objects.length = 0;
        this._ui_particles.length = 0;
        if (this._renderer && this._renderer._layers) {
            this._renderer._layers.length = 0;
        }
    }

    pause() {
        if (this.paused || this.ending || this._disposed) return false;
        this.paused = true;
        this._paused_time = this._last_time;
        if (this._channel) {
            this._channel.stop();
            this._channel = null;
        }
        this._queued_attacks.length = 0;
        KB.clear_pressed();
        if (this._main && typeof this._main._syncUIState === 'function') {
            this._main._syncUIState();
        }
        return true;
    }

    resume() {
        if (!this.paused || this.ending || this._disposed) return false;
        this.paused = false;
        const now = performance.now();
        this._last_time = this._paused_time;
        if (!this._music_has_started) {
            this._start_time = now - this._paused_time;
            this._music_start_perf_ms = this._start_time;
        } else {
            this._music_start_perf_ms = now - this._paused_time;
            if (!this._manual_clock && this._song && this._song.music) {
                this._channel = this._song.music.play(this._paused_time, 0, 1.0);
            }
        }
        this._queued_attacks.length = 0;
        KB.clear_pressed();
        if (this._main && typeof this._main._syncUIState === 'function') {
            this._main._syncUIState();
        }
        return true;
    }

    togglePause() {
        return this.paused ? this.resume() : this.pause();
    }

    queueAttack(side) {
        if (this.ending || this.paused || this._disposed) return;
        let normalized = null;
        if (side === 'left' || side === Enemy.SIDE_LEFT || side === BaseEnemy.SIDE_LEFT) {
            normalized = 'left';
        } else if (side === 'right' || side === Enemy.SIDE_RIGHT || side === BaseEnemy.SIDE_RIGHT) {
            normalized = 'right';
        } else if (side === 'up' || side === 'top' || side === Enemy.SIDE_UP || side === BaseEnemy.SIDE_TOP) {
            normalized = 'up';
        }
        if (normalized) {
            this._queued_attacks.push(normalized);
        }
    }

    update_dt() {
        const now = performance.now();
        let cur_time;

        if (!this._music_has_started) {
            cur_time = now - this._start_time;
        } else if (
            !this.ending &&
            !this._manual_clock &&
            this._channel &&
            typeof this._channel.isAudioClockActive === 'function' &&
            this._channel.isAudioClockActive()
        ) {
            cur_time = this._channel.getPositionMs();
            // Keep monotonic fallback anchored in case audio ends or suspends
            this._music_start_perf_ms = now - cur_time;
        } else {
            cur_time = now - this._music_start_perf_ms;
        }

        const raw_dt = cur_time - this._last_time;
        // Clamp animation dt to [0, 100]ms so tab switches don't explode visuals
        const clamped_dt = Math.max(0, Math.min(100, raw_dt));
        this._dt = clamped_dt;
        this._dt_scale = clamped_dt / 20;
        this._last_time = cur_time;
    }

    update() {
        if (this._disposed || this.paused) return;
        this.update_dt();

        if (!this.ending) {
            if (Number.isNaN(this._dt)) return;

            // Start the music once lead-in reaches 0ms
            if (!this._music_has_started && this._last_time >= 0) {
                this._music_has_started = true;
                this._music_start_perf_ms = performance.now() - this._last_time;
                if (this._song.music) {
                    this._channel = this._song.music.play(0, 0, 1.0);
                }
            }

            // End the game if we are 3 seconds after the last Enemy
            if (
                this._song.savedEnemies.length > 0 &&
                this._song.savedEnemies[this._song.savedEnemies.length - 1].time + 3000 < this._last_time
            ) {
                this.initialize_ending_sequence();
                this._cover_visible = false;
                return;
            }

            // Update stored TimingPoint
            if (this._timingPoint == null) {
                this._timingPoint = this._song.peekAtFirstTimingPoint();
            }
            while (
                this._song.peekAtFirstTimingPoint() &&
                this._song.peekAtFirstTimingPoint().time < this._last_time
            ) {
                this._timingPoint = this._song.popFirstTimingPoint();
            }

            this._player.update(this);
            if (this._timingPoint) {
                const width_multiplier = 4;
                this._player.feed_temp(
                    this._timingPoint.bpm * width_multiplier -
                        (((this._last_time + this._timingPoint.bpm * 4500) - this._timingPoint.time) %
                            (this._timingPoint.bpm * width_multiplier))
                );
            }

            // User input (latched + edge-triggered keyboard + queued click/touch/debug attacks)
            const leftDown = KB.is_key_down(KB.LEFT);
            const rightDown = KB.is_key_down(KB.RIGHT);
            const upDown = KB.is_key_down(KB.UP);
            const leftPressed = KB.consume_pressed(KB.LEFT) || (leftDown && !this._last_left);
            const rightPressed = KB.consume_pressed(KB.RIGHT) || (rightDown && !this._last_right);
            const upPressed = KB.consume_pressed(KB.UP) || (upDown && !this._last_top);

            const frameAttacks = [];
            if (leftPressed) frameAttacks.push('left');
            if (rightPressed) frameAttacks.push('right');
            if (upPressed) frameAttacks.push('up');
            while (this._queued_attacks.length > 0) {
                frameAttacks.push(this._queued_attacks.shift());
            }

            for (const inputSide of frameAttacks) {
                let tar_side = '';
                let particle_spawn_pos = new Vector3D(0, 0, 1);
                let hit_result = null;

                if (inputSide === 'left') {
                    this._player.push_tmp_anim(this._player.ANIM_PUNCH_LEFT, 10);
                    tar_side = BaseEnemy.SIDE_LEFT;
                    particle_spawn_pos = new Vector3D(this._player.x - 100, this._player.y - 140, 0);
                    hit_result = this.attack_enemy_on_side(particle_spawn_pos, Enemy.SIDE_LEFT);
                } else if (inputSide === 'right') {
                    this._player.push_tmp_anim(this._player.ANIM_PUNCH_RIGHT, 10);
                    tar_side = BaseEnemy.SIDE_RIGHT;
                    particle_spawn_pos = new Vector3D(this._player.x + 100, this._player.y - 140, 0);
                    hit_result = this.attack_enemy_on_side(particle_spawn_pos, Enemy.SIDE_RIGHT);
                } else if (inputSide === 'up') {
                    this._player.push_tmp_anim(this._player.ANIM_PUNCH_TOP, 10);
                    tar_side = BaseEnemy.SIDE_TOP;
                    particle_spawn_pos = new Vector3D(this._player.x, this._player.y - 250, 0);
                    hit_result = this.attack_enemy_on_side(particle_spawn_pos, Enemy.SIDE_UP);
                }

                // Little animations, voices, SFX, and score flyups
                if (tar_side !== '') {
                    if (hit_result != null) {
                        if (Math.random() > 0.8) {
                            const rand = Math.floor(Math.random() * 3);
                            if (rand === 0) {
                                Resource.RESC_ILOVEYOUMOMMY_TWO.play();
                            } else if (rand === 1) {
                                Resource.RESC_MAYDAY.play();
                            } else {
                                Resource.RESC_ILOVEYOUMOMMY.play();
                            }
                        }

                        const ttest = new FlyupTextParticle(
                            Util.WID - 65,
                            Util.HEI * 0.83,
                            '' + Math.floor((0.07 * this._song.combo + 1) * hit_result.pointValue),
                            50
                        );
                        this._ui_particles.push(ttest);

                        if (
                            hit_result.type === EnemyResult.TYPE_GREAT ||
                            hit_result.type === EnemyResult.TYPE_PERFECT
                        ) {
                            if (hit_result.type === EnemyResult.TYPE_PERFECT) {
                                S3DGameEngine.CT_PERFECT++;
                            } else {
                                S3DGameEngine.CT_GOOD++;
                            }
                            Resource.RESC_SFX_HIT.play();
                        } else if (hit_result.type === EnemyResult.TYPE_OK) {
                            S3DGameEngine.CT_OK++;
                            Resource.RESC_SFX_HIT_OK.play();
                        } else {
                            Resource.RESC_SFX_MISS.play();
                        }
                    } else {
                        Resource.RESC_SFX_MISS.play();
                        const neu_popup = new FlyUpFadeoutUIParticle(
                            particle_spawn_pos.x,
                            particle_spawn_pos.y - 40,
                            30,
                            Resource.RESC_POPUP_MISS
                        );
                        this._ui_particles.push(neu_popup);
                    }
                }

                // Combo milestones (updated per attack so simultaneous hits never skip thresholds)
                if (this._song.combo < 10) {
                    this._small_combo_achieved = false;
                    this._medium_combo_achieved = false;
                    this._big_combo_achieved = false;
                } else if (this._song.combo === 10 && !this._small_combo_achieved) {
                    this._small_combo_achieved = true;
                } else if (this._song.combo === 25 && !this._medium_combo_achieved) {
                    this._medium_combo_achieved = true;
                } else if (this._song.combo === 50 && !this._big_combo_achieved) {
                    this._big_combo_achieved = true;
                }
                S3DGameEngine.CT_MAX_COMBO = Math.max(this._song.combo, S3DGameEngine.CT_MAX_COMBO);
            }

            // Ensure combo milestone reset & max combo stay accurate on frames with no attacks
            if (this._song.combo < 10) {
                this._small_combo_achieved = false;
                this._medium_combo_achieved = false;
                this._big_combo_achieved = false;
            }
            S3DGameEngine.CT_MAX_COMBO = Math.max(this._song.combo, S3DGameEngine.CT_MAX_COMBO);

            this._last_left = leftDown;
            this._last_right = rightDown;
            this._last_top = upDown;

            // Generate new enemies
            if (this._timingPoint) {
                const enemyPrepareTime = this.ENEMY_PREPARE_BEAT_COUNT * this._timingPoint.bpm;
                const newEnemies = this._song.popAllEnemiesBeforeMoment(this._last_time + enemyPrepareTime);
                for (const enemy of newEnemies) {
                    const side = enemy.sideAsBaseEnemySide();
                    const baseEnemy = new BaseEnemy(
                        this._renderer._context,
                        enemy.typeAsBaseEnemyType()
                    ).init(this._last_time, this._last_time + enemyPrepareTime, side);
                    enemy.baseEnemy = baseEnemy;
                    baseEnemy._enemy = enemy;
                    this._enemies.push(baseEnemy);
                }
            }

            this._layer_objects.length = 0;
            this._ground.move_texture_uv(0.03, this._dt_scale);
            for (const dec of this._decorations) {
                this._layer_objects.push(dec);
                dec.update(this);
            }

            // Update & clean dead enemies
            for (let i_enemy = this._enemies.length - 1; i_enemy >= 0; i_enemy--) {
                const itr_enemy = this._enemies[i_enemy];
                itr_enemy.update(this);
                if (itr_enemy.should_remove()) {
                    itr_enemy.do_remove();
                    this._enemies.splice(i_enemy, 1);
                } else {
                    this._layer_objects.push(itr_enemy);
                }
            }

            // Update & clean UI particles
            for (let i_particle = this._ui_particles.length - 1; i_particle >= 0; i_particle--) {
                const itr_particle = this._ui_particles[i_particle];
                itr_particle.update(this);
                if (itr_particle.should_remove()) {
                    itr_particle.do_remove();
                    this._ui_particles.splice(i_particle, 1);
                }
            }

            // Painter's algorithm z-sort
            this._layer_objects.sort((a, b) => a._z - b._z);

            // Update Interface Elements
            this._ingame_ui.updateScore(this._song.points);
            this._ingame_ui.updateComboMultiplier(this._song.combo);
            this._ingame_ui.updateHealth(this._song.playerHealth);

            if (
                this._song.playerHealth <= 0 ||
                (KB.is_key_down(KB.ESCAPE) && KB.is_key_down(KB.Q))
            ) {
                this.initialize_losing_sequence();
            }

            this._ingame_ui.update(this);
        } else {
            if (this.fadeBoxAlpha < 1) {
                this.fadeBoxAlpha = Math.min(1, this.fadeBoxAlpha + 0.1 * this._dt_scale);
            }
            if (this._last_time > this.fadeout_moment) {
                if (this.won) {
                    this.end_game();
                } else {
                    this.lose_game();
                }
            }
        }

        this._cover_visible = false;
    }

    render2D(ctx) {
        if (this._disposed) return;

        if (!this.ending) {
            this._player.render(ctx);
            for (const p of this._ui_particles) {
                p.render(ctx);
            }
            if (this._ingame_ui) {
                this._ingame_ui.render(ctx);
            }
        } else {
            this._player.render(ctx);
            if (this.fadeBoxAlpha > 0) {
                ctx.save();
                ctx.globalAlpha = Math.min(1, Math.max(0, this.fadeBoxAlpha));
                ctx.fillStyle = '#000000';
                ctx.fillRect(0, 0, Util.WID, Util.HEI);
                ctx.restore();
            }
        }

        if (this._cover_visible) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, Util.WID, Util.HEI);
        }
    }

    attack_enemy_on_side(particle_spawn_pos, side) {
        const enemyResult = this._song.markEnemy(this._last_time, side);
        if (enemyResult) {
            const baseEnemy = enemyResult.enemy.baseEnemy;
            if (baseEnemy) {
                baseEnemy.force_remove();
            }
            this.spawn_death_effect(baseEnemy, particle_spawn_pos, enemyResult);
        }
        return enemyResult;
    }

    spawn_death_effect(enemy, particle_spawn_pos, enemyResult) {
        for (let i = 0; i < 25; i++) {
            const neu_dorito = new RotatingGravityFadeoutUIParticle(
                particle_spawn_pos.x,
                particle_spawn_pos.y,
                30,
                Resource.RESC_STAR
            )
                .set_velocity(Util.rand_range(-10, 10), Util.rand_range(-10, 1))
                .set_vr(Util.rand_range(-25, 25))
                .set_scale(Util.rand_range(0.2, 0.8))
                .set_color(
                    S3DGameEngine.STAR_COLORS[
                        Math.floor(Math.random() * S3DGameEngine.STAR_COLORS.length)
                    ]
                );

            this._ui_particles.push(neu_dorito);
        }

        const popupTex =
            enemyResult.type === EnemyResult.TYPE_PERFECT
                ? Resource.RESC_POPUP_PERFECT
                : enemyResult.type === EnemyResult.TYPE_GREAT
                  ? Resource.RESC_POPUP_GREAT
                  : enemyResult.type === EnemyResult.TYPE_OK
                    ? Resource.RESC_POPUP_OK
                    : Resource.RESC_POPUP_MISS;

        const neu_popup = new FlyUpFadeoutUIParticle(
            particle_spawn_pos.x,
            particle_spawn_pos.y - 40,
            30,
            popupTex
        );
        this._ui_particles.push(neu_popup);
    }

    initialize_ending_sequence() {
        if (this.ending) return;

        this.paused = false;
        if (this._ingame_ui) this._ingame_ui.clear();
        this._ui_particles.length = 0;

        this.fadeout_moment = this._last_time + 1000;
        if (this._channel) {
            this._channel.stop();
            this._channel = null;
        }
        this._music_has_started = true;
        this._manual_clock = true;
        this._music_start_perf_ms = performance.now() - this._last_time;
        this.fadeBoxAlpha = 0;
        this.ending = true;
        this.won = true;
        if (this._main && typeof this._main._syncUIState === 'function') {
            this._main._syncUIState();
        }
    }

    initialize_losing_sequence() {
        if (this.ending) return;

        this.paused = false;
        if (this._ingame_ui) this._ingame_ui.clear();
        this._ui_particles.length = 0;

        this.fadeout_moment = this._last_time + 1000;
        if (this._channel) {
            this._channel.stop();
            this._channel = null;
        }
        this._music_has_started = true;
        this._manual_clock = true;
        this._music_start_perf_ms = performance.now() - this._last_time;
        this.fadeBoxAlpha = 0;
        this.ending = true;
        this.won = false;
        if (this._main && typeof this._main._syncUIState === 'function') {
            this._main._syncUIState();
        }
    }

    end_game() {
        S3DGameEngine.DID_FAIL = false;
        this._ui_particles.length = 0;
        this._main.end_game();
    }

    lose_game() {
        S3DGameEngine.DID_FAIL = true;
        this._ui_particles.length = 0;
        this._main.lose_game();
    }

    /**
     * Deterministic helper for automated QA / debug tools:
     * Advances the song clock to the next unmarked enemy's hit time + offsetMs,
     * ensuring the enemy is spawned with realistic approach timing.
     */
    debugAdvanceToNextEnemy(offsetMs = 0) {
        if (this.ending || this._disposed || !this._song) return null;

        const targetEnemy = this._song.savedEnemies.find((e) => !e.hasBeenMarked());
        if (!targetEnemy) return null;

        const targetTime = targetEnemy.time + offsetMs;
        const tp =
            this._song.getTimingPointForTime(targetEnemy.time) ||
            this._timingPoint ||
            this._song.peekAtFirstTimingPoint();
        if (tp) {
            this._timingPoint = tp;
        }
        const enemyPrepareTime = this.ENEMY_PREPARE_BEAT_COUNT * (tp ? tp.bpm : 400);

        // Spawn all enemies up to targetTime + enemyPrepareTime with accurate spawn/end windows
        const toSpawn = this._song.popAllEnemiesBeforeMoment(targetTime + enemyPrepareTime);
        for (const enemy of toSpawn) {
            const side = enemy.sideAsBaseEnemySide();
            const spawnT = enemy.time - enemyPrepareTime;
            const baseEnemy = new BaseEnemy(
                this._renderer._context,
                enemy.typeAsBaseEnemyType()
            ).init(spawnT, enemy.time, side);
            enemy.baseEnemy = baseEnemy;
            baseEnemy._enemy = enemy;
            this._enemies.push(baseEnemy);
        }

        // Advance timing points up to targetTime
        while (
            this._song.peekAtFirstTimingPoint() &&
            this._song.peekAtFirstTimingPoint().time < targetTime
        ) {
            this._timingPoint = this._song.popFirstTimingPoint();
        }

        // Sync monotonic clock cleanly to targetTime
        if (this._channel) {
            this._channel.stop();
            this._channel = null;
        }
        const now = performance.now();
        this._manual_clock = true;
        this._music_has_started = targetTime >= 0;
        this._start_time = now - targetTime;
        this._music_start_perf_ms = now - targetTime;
        this._last_time = targetTime;

        return {
            enemyTime: targetEnemy.time,
            side: targetEnemy.side,
            targetTime,
        };
    }
}
