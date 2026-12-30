import { UIParticle } from './UIParticle.js';

export class FadeoutUIParticle extends UIParticle {
    constructor(x, y, duration, tex) {
        super();
        this.x = x;
        this.y = y;
        this._ct = duration;
        this._ct_max = duration;
        this._tex = tex;
    }

    update(game) {
        this._ct -= game._dt_scale;
        this.alpha = Math.max(0, this._ct / this._ct_max);
    }

    render(ctx) {
        if (!this._tex || this.alpha <= 0) return;
        ctx.save();
        ctx.globalAlpha *= this.alpha;
        ctx.translate(this.x, this.y);
        if (this.rotation !== 0) {
            ctx.rotate((this.rotation * Math.PI) / 180);
        }
        if (this.scaleX !== 1 || this.scaleY !== 1) {
            ctx.scale(this.scaleX, this.scaleY);
        }
        const w = this._tex.width;
        const h = this._tex.height;
        ctx.drawImage(this._tex, -w / 2, -h / 2, w, h);
        ctx.restore();
    }

    should_remove() {
        return this._ct <= 0;
    }

    do_remove() {}
}
