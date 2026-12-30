import { Util } from './Util.js';
import { Resource } from './Resource.js';
import { TextRenderer } from './TextRenderer.js';
import { Song } from './models/Song.js';
import { S3DGameEngine } from './S3DGameEngine.js';

export class IngameUI {
    constructor(main = null) {
        this._main = main;
        this._scoreTextStr = '00000000';
        this._currentScore = 0;

        this._comboTextStr = 'COMBO x0';
        this._currentCombo = 2;

        const back = Resource.RESC_HEALTHBAR_BACK;
        this._hpbar_back_x = Util.WID - (back ? back.width : 400);
        this._hpbar_back_tar_y = Util.HEI - (back ? back.height : 40);
        this._hpbar_back_y = this._hpbar_back_tar_y;
        this._hp_pct = 1;
        this._last_hpval = 0;
        this._cleared = false;
    }

    clear() {
        this._cleared = true;
    }

    set_hp_bar_pct(pct) {
        this._hp_pct = Math.max(0, Math.min(1, pct));
    }

    updateScore(pointValue) {
        const val = Math.floor(pointValue);
        this._currentScore = val;
        this._scoreTextStr = val + '';
        S3DGameEngine.SCORE = val;
    }

    updateComboMultiplier(comboMultiplier) {
        if (this._currentCombo !== comboMultiplier) {
            this._currentCombo = comboMultiplier;
            this._comboTextStr = 'COMBO x' + this._currentCombo;
        }
    }

    resetComboMultiplier() {
        this._currentCombo = 1;
        this._comboTextStr = 'COMBO x' + this._currentCombo;
    }

    updateHealth(health) {
        const pct = (health * 1.0) / Song.MAX_HEALTH;
        if (this._last_hpval !== pct) {
            this._hpbar_back_y -= 15;
        }
        this._last_hpval = pct;
        this.set_hp_bar_pct(this._last_hpval);
    }

    update(game) {
        const dtScale = Math.max(0, game._dt_scale || 0);
        const factor = 1 - Math.pow(0.5, dtScale);
        this._hpbar_back_y = (this._hpbar_back_tar_y - this._hpbar_back_y) * factor + this._hpbar_back_y;
    }

    render(ctx) {
        if (this._cleared) return;

        // Score text: right-aligned in box (x=730..990, y=415, width=260), size 25, white
        TextRenderer.render_text(
            ctx,
            this._scoreTextStr,
            Util.WID * 0.73 + 260,
            Util.HEI * 0.83,
            25,
            0xFFFFFF,
            'right',
            260
        );

        // Combo toast background at (0, 415)
        if (Resource.RESC_COMBOTOAST) {
            ctx.drawImage(Resource.RESC_COMBOTOAST, 0, Util.HEI * 0.83);
        }

        // Combo text centered at (100, 465), size 30, white
        TextRenderer.render_text(
            ctx,
            this._comboTextStr,
            100,
            Util.HEI * 0.93,
            30,
            0xFFFFFF,
            'center'
        );

        // Health bar back
        const back = Resource.RESC_HEALTHBAR_BACK;
        const fill = Resource.RESC_HEALTHBAR_FILL;
        if (back) {
            ctx.drawImage(back, this._hpbar_back_x, this._hpbar_back_y);
        }

        // Health bar fill: drains left-to-right and stops before right 10% toast icon
        if (fill) {
            const real = fill.width * (1 - this._hp_pct);
            const w = Math.max(0, fill.width * 0.9 - real);
            if (w > 0) {
                ctx.drawImage(
                    fill,
                    real,
                    0,
                    w,
                    fill.height,
                    this._hpbar_back_x + real,
                    this._hpbar_back_y,
                    w,
                    fill.height
                );
            }
        }

        // Exit hint at (0, 0), size 12, white (desktop only)
        if (!(this._main && typeof this._main.isTouchMode === 'function' && this._main.isTouchMode())) {
            TextRenderer.render_text(ctx, 'ESC+Q to exit', 0, 0, 12, 0xFFFFFF, 'left');
        }
    }
}
