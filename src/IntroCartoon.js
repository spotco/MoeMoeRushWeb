import { Util } from './Util.js';
import { KB } from './KB.js';
import { Resource } from './Resource.js';
import { TextRenderer } from './TextRenderer.js';
import { soundManager } from './SoundManager.js';

export class IntroCartoon {
    constructor(main) {
        this._main = main;
        this._frames = [
            { img: Resource.RESC_INTRO_0, alpha: 0 },
            { img: Resource.RESC_INTRO_1, alpha: 0 },
            { img: Resource.RESC_INTRO_2, alpha: 0 },
            { img: Resource.RESC_INTRO_3, alpha: 0 },
        ];
        this._i_frame = 0;
        this._anim_mode = 0; // 0 = fade in, 1 = hold, 2 = fade out
        this._anim_ct = 0;
        this._done = false;
    }

    update(dtMs) {
        if (this._done) return;

        if (KB.is_key_down(KB.ESCAPE) || KB.consume_pressed(KB.ESCAPE)) {
            this.skip();
            return;
        }

        const step = Math.min(Math.max(dtMs, 0), 100) / 16.6667;

        if (this._i_frame < this._frames.length) {
            const cur_frame = this._frames[this._i_frame];

            if (this._anim_mode === 0) {
                cur_frame.alpha = Math.min(cur_frame.alpha + 0.05 * step, 1);
                if (cur_frame.alpha >= 1) {
                    cur_frame.alpha = 1;
                    this._anim_mode = 1;
                    this._anim_ct = 75;

                    if (this._i_frame === 0) {
                        Resource.RESC_SFX_CROWD.play(0, 0, 0.5);
                        this._anim_ct = 150;
                    } else if (this._i_frame === 1) {
                        Resource.RESC_SFX_CROWD.play(0, 0, 0.2);
                        Resource.RESC_FIRST_GIRL.play();
                        this._anim_ct = 400;
                    } else if (this._i_frame === 2) {
                        Resource.RESC_SFX_CROWD.play(0, 0, 0.5);
                        this._anim_ct = 200;
                    } else if (this._i_frame === 3) {
                        Resource.RESC_SERGEANT.play();
                        this._anim_ct = 170;
                    }
                }
            } else if (this._anim_mode === 1) {
                this._anim_ct -= step;
                if (this._anim_ct <= 0) {
                    this._anim_mode = 2;
                }
            } else if (this._anim_mode === 2) {
                cur_frame.alpha = Math.max(cur_frame.alpha - 0.05 * step, 0);
                if (cur_frame.alpha <= 0) {
                    cur_frame.alpha = 0;
                    this._i_frame++;
                    this._anim_mode = 0;
                }
            }
        } else {
            this._finish();
        }
    }

    skip() {
        if (this._done) return;
        this._i_frame = 9999;
        this._finish();
    }

    _finish() {
        if (this._done) return;
        this._done = true;
        soundManager.stopGroup('voice');
        soundManager.stopGroup('sfx');
        this._main.begin_game();
    }

    onMouseMove(mx, my) {
        return true;
    }

    onClick(mx, my) {
        this.skip();
        return true;
    }

    render(ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, Util.WID, Util.HEI);

        for (const frame of this._frames) {
            if (frame.img && frame.alpha > 0) {
                ctx.save();
                ctx.globalAlpha = frame.alpha;
                ctx.drawImage(frame.img, 0, 0, Util.WID, Util.HEI);
                ctx.restore();
            }
        }

        TextRenderer.render_text(ctx, 'Press ESC to skip', 0, 0, 12, 0xFFFFFF);
    }

    dispose() {
        this._done = true;
        soundManager.stopGroup('voice');
        soundManager.stopGroup('sfx');
    }
}
