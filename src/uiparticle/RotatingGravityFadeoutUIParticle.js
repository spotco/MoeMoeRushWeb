import { FadeoutUIParticle } from './FadeoutUIParticle.js';

export class RotatingGravityFadeoutUIParticle extends FadeoutUIParticle {
    static _tintCache = new Map();

    static _getTintedCanvas(tex, color) {
        if (!tex) return tex;
        const key = `${tex.src || 'tex'}_${color}`;
        let cached = RotatingGravityFadeoutUIParticle._tintCache.get(key);
        if (cached) return cached;

        const c = document.createElement('canvas');
        c.width = tex.width;
        c.height = tex.height;
        const g = c.getContext('2d');
        g.drawImage(tex, 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = `#${(color & 0xFFFFFF).toString(16).padStart(6, '0')}`;
        g.fillRect(0, 0, c.width, c.height);

        RotatingGravityFadeoutUIParticle._tintCache.set(key, c);
        return c;
    }

    constructor(x, y, duration, tex) {
        super(x, y, duration, tex);
        this._baseTex = tex;
        this._vx = 0;
        this._vy = 0;
        this._vr = 0;
    }

    set_velocity(vx, vy) {
        this._vx = vx;
        this._vy = vy;
        return this;
    }

    set_vr(vr) {
        this._vr = vr;
        return this;
    }

    set_scale(s) {
        this.scaleX = s;
        this.scaleY = s;
        return this;
    }

    set_color(c) {
        this._tex = RotatingGravityFadeoutUIParticle._getTintedCanvas(this._baseTex, c);
        return this;
    }

    update(game) {
        super.update(game);
        this.rotation += this._vr * game._dt_scale;
        this.x += this._vx * game._dt_scale;
        this.y += this._vy * game._dt_scale;
        this._vy += 0.5 * game._dt_scale;
    }
}
