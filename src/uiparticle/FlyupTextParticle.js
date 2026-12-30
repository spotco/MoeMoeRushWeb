import { UIParticle } from './UIParticle.js';
import { TextRenderer } from '../TextRenderer.js';

export class FlyupTextParticle extends UIParticle {
    constructor(x, y, text, duration) {
        super();
        this.x = x;
        this.y = y;
        this._text = String(text);
        this._ct = duration;
        this._ct_max = duration;
    }

    update(game) {
        this._ct -= game._dt_scale;
        this.alpha = Math.max(0, this._ct / this._ct_max);
        this.y -= 3 * game._dt_scale;
    }

    render(ctx) {
        if (this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha *= this.alpha;
        TextRenderer.render_text(ctx, this._text, this.x, this.y, 25, 0x00FF00);
        ctx.restore();
    }

    should_remove() {
        return this._ct <= 0;
    }

    do_remove() {}
}
