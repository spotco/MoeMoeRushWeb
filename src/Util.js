export class Vector3D {
    constructor(x = 0, y = 0, z = 0, w = 0) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.w = w;
    }

    clone() {
        return new Vector3D(this.x, this.y, this.z, this.w);
    }

    copyFrom(v) {
        this.x = v.x;
        this.y = v.y;
        this.z = v.z;
        this.w = v.w;
        return this;
    }

    subtract(v) {
        return new Vector3D(this.x - v.x, this.y - v.y, this.z - v.z, this.w - v.w);
    }

    normalize() {
        const len = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
        if (len !== 0) {
            this.x /= len;
            this.y /= len;
            this.z /= len;
        }
        return len;
    }

    dotProduct(v) {
        return this.x * v.x + this.y * v.y + this.z * v.z;
    }

    crossProduct(v) {
        return new Vector3D(
            this.y * v.z - this.z * v.y,
            this.z * v.x - this.x * v.z,
            this.x * v.y - this.y * v.x,
            1.0
        );
    }
}

Vector3D.X_AXIS = new Vector3D(1, 0, 0);
Vector3D.Y_AXIS = new Vector3D(0, 1, 0);
Vector3D.Z_AXIS = new Vector3D(0, 0, 1);

export class Util {
    static WID = 1000;
    static HEI = 500;

    static vec_dist(a, b) {
        return Math.sqrt(
            Math.pow(b.x - a.x, 2) +
            Math.pow(b.y - a.y, 2) +
            Math.pow(b.z - a.z, 2)
        );
    }

    static round_dec(numIn, decimalPlaces) {
        const nExp = Math.pow(10, decimalPlaces) | 0;
        const nRetVal = Math.round(numIn * nExp) / nExp;
        return nRetVal;
    }

    static sig_n(chk, val = 1) {
        if (chk < 0) {
            return -val;
        } else if (chk > 0) {
            return val;
        } else {
            return val;
        }
    }

    static d2r(d) {
        return d * (Math.PI / 180);
    }

    static r2d(r) {
        return r * (180 / Math.PI);
    }

    static rand_range(min, max) {
        return Math.random() * (max - min) + min;
    }

    static assert(expression, description = "") {
        if (!expression) {
            throw new Error("Assertion failed! " + description);
        }
    }

    static seed = 777;
    static MAX_RATIO = 1 / 2147483647;
    static MIN_MAX_RATIO = -(1 / 2147483647);

    static seedRandom(seed) {
        Util.seed = seed | 0;
    }

    static random() {
        Util.seed = (Util.seed ^ (Util.seed << 21)) | 0;
        Util.seed = (Util.seed ^ (Util.seed >>> 35)) | 0;
        Util.seed = (Util.seed ^ (Util.seed << 4)) | 0;
        if (Util.seed < 0) return Util.seed * Util.MAX_RATIO;
        return Util.seed * Util.MIN_MAX_RATIO;
    }
}
