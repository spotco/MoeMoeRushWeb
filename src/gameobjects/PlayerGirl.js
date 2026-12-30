import { Util } from '../Util.js';
import { Resource } from '../Resource.js';

export class PlayerGirl {
    static IMG_ANCHOR_SCALING_CONSTANT = 0.55;
    static WALK_CYCLE_SPEED = 4;

    constructor() {
        this.x = 0;
        this.y = 0;
        this._anchor_imgwid = 0;
        this._anchor_imghei = 0;
        this._current_img = null;

        this.WALK_CYCLE = [];
        this._i_walk_cycle = 0;
        this._ct_walk_cycle = PlayerGirl.WALK_CYCLE_SPEED;

        this.ANIM_PUNCH_LEFT = [];
        this.ANIM_PUNCH_RIGHT = [];
        this.ANIM_PUNCH_TOP = [];
        this.ANIM_PUNCH_TOP_ALT = [];
        this.ANIM_HIT = [];

        this._punch_top_alternator = 0;
        this._ct_tmp_anim = 0;
        this._ct_total_tmp_anim = 0;
        this._tmp_anim_frames = null;
    }

    init() {
        this.x = Util.WID * 0.5;
        this.y = Util.HEI * 0.925;

        const run0 = Resource.RESC_GIRL_RUN_0;
        this._anchor_imgwid = run0 ? run0.width : 0;
        this._anchor_imghei = run0 ? run0.height : 0;
        this._current_img = run0;

        this.anim_init();
    }

    anim_init() {
        this.WALK_CYCLE = [
            Resource.RESC_GIRL_RUN_0,
            Resource.RESC_GIRL_RUN_1,
            Resource.RESC_GIRL_RUN_2,
            Resource.RESC_GIRL_RUN_3,
            Resource.RESC_GIRL_RUN_4,
            Resource.RESC_GIRL_RUN_5,
            Resource.RESC_GIRL_RUN_6,
            Resource.RESC_GIRL_RUN_7,
            Resource.RESC_GIRL_RUN_8,
            Resource.RESC_GIRL_RUN_9,
            Resource.RESC_GIRL_RUN_10,
            Resource.RESC_GIRL_RUN_11,
        ];
        this.ANIM_PUNCH_LEFT = [Resource.RESC_GIRL_PUNCH_LEFT_0];
        this.ANIM_PUNCH_RIGHT = [Resource.RESC_GIRL_PUNCH_RIGHT_0];
        this.ANIM_PUNCH_TOP = [Resource.RESC_GIRL_PUNCH_UP_0];
        this.ANIM_PUNCH_TOP_ALT = [Resource.RESC_GIRL_PUNCH_UP_1];
        this.ANIM_HIT = [Resource.RESC_GIRL_HIT_0];
    }

    push_tmp_anim(anim, duration) {
        if (anim === this.ANIM_PUNCH_TOP) {
            this._punch_top_alternator++;
            if (this._punch_top_alternator % 2 === 0) {
                this._tmp_anim_frames = this.ANIM_PUNCH_TOP_ALT;
            } else {
                this._tmp_anim_frames = anim;
            }
        } else {
            this._tmp_anim_frames = anim;
        }
        this._ct_tmp_anim = duration;
        this._ct_total_tmp_anim = duration;
        if (this._tmp_anim_frames && this._tmp_anim_frames.length > 0) {
            this._current_img = this._tmp_anim_frames[0];
        }
    }

    anim_update(dt_scale) {
        if (this._ct_tmp_anim > 0) {
            this._ct_tmp_anim -= dt_scale;
            if (this._ct_tmp_anim > 0 && this._tmp_anim_frames && this._tmp_anim_frames.length > 0) {
                let i_tmp_anim =
                    this._tmp_anim_frames.length -
                    1 -
                    Math.floor((this._ct_tmp_anim / this._ct_total_tmp_anim) * this._tmp_anim_frames.length);
                if (i_tmp_anim < 0 || i_tmp_anim >= this._tmp_anim_frames.length) {
                    i_tmp_anim = 0;
                }
                this._current_img = this._tmp_anim_frames[i_tmp_anim];
            } else {
                this._ct_tmp_anim = 0;
                this._current_img = this.WALK_CYCLE[this._i_walk_cycle];
            }
        } else {
            this._ct_walk_cycle -= dt_scale;
            if (this._ct_walk_cycle <= 0) {
                while (this._ct_walk_cycle <= 0) {
                    this._ct_walk_cycle += PlayerGirl.WALK_CYCLE_SPEED;
                    this._i_walk_cycle = (this._i_walk_cycle + 1) % this.WALK_CYCLE.length;
                }
                this._current_img = this.WALK_CYCLE[this._i_walk_cycle];
            }
        }
    }

    feed_temp(time_remaining_to_beat) {
        // Intentionally empty (matches original PlayerGirl.as)
    }

    update(game) {
        this.anim_update(game._dt_scale);
    }

    render(ctx) {
        const img = this._current_img;
        if (!img) return;
        const s = PlayerGirl.IMG_ANCHOR_SCALING_CONSTANT;
        const anchorW = this._anchor_imgwid || img.width;
        const anchorH = this._anchor_imghei || img.height;
        const dx = this.x - 0.5 * anchorW * s;
        const dy = this.y - anchorH * s;
        ctx.drawImage(img, dx, dy, img.width * s, img.height * s);
    }
}
