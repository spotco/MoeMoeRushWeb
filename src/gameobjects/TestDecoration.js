import { S3DObj } from '../S3DObj.js';
import { Util } from '../Util.js';

export class TestDecoration extends S3DObj {
    // (-8, -3, 2) -> (-8, 9, -140)
    // (-8, 12t-3, -142t+2)
    constructor(context, texbmp) {
        super(context, texbmp);
        this._t = 0;
        this._building_mode = false;
        this.set_anchor_point(0.5, 0);
        this._scale = Util.rand_range(5, 6);
    }

    update(game) {
        if (this._building_mode) {
            this.set_position(this._x, 7.5 * this._t - 9, -140 * this._t + 2);
        } else {
            this.set_position(this._x, 12 * this._t - 3, -142 * this._t + 2);
        }
        this._t -= 0.007 * game._dt_scale;
        if (this._t < -0.2) {
            this._t = 2 - (Math.abs(this._t) - 0.2);
        }
    }
}
