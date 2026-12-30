import { FadeoutUIParticle } from './FadeoutUIParticle.js';

export class FlyUpFadeoutUIParticle extends FadeoutUIParticle {
    constructor(x, y, duration, tex) {
        super(x, y, duration, tex);
        this.scaleX = 0.15;
        this.scaleY = 0.15;
    }

    update(game) {
        super.update(game);
        this.y -= 3 * game._dt_scale;
    }
}
