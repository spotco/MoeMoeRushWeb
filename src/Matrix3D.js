import { Vector3D } from './Util.js';

/**
 * Column-major 4x4 matrix matching Flash's flash.geom.Matrix3D rawData layout.
 * Element at (row, col) is stored at rawData[col * 4 + row].
 * Translation (tx, ty, tz) lives in column 3: indices 12, 13, 14.
 */
export class Matrix3D {
    constructor(v = null) {
        this.rawData = new Float32Array(16);
        if (v && v.length === 16) {
            this.copyRawDataFrom(v);
        } else {
            this.identity();
        }
    }

    identity() {
        const d = this.rawData;
        d[0] = 1; d[1] = 0; d[2] = 0; d[3] = 0;
        d[4] = 0; d[5] = 1; d[6] = 0; d[7] = 0;
        d[8] = 0; d[9] = 0; d[10] = 1; d[11] = 0;
        d[12] = 0; d[13] = 0; d[14] = 0; d[15] = 1;
        return this;
    }

    clone() {
        return new Matrix3D(this.rawData);
    }

    copyRawDataFrom(arr) {
        for (let i = 0; i < 16; i++) {
            this.rawData[i] = arr[i];
        }
        return this;
    }

    copyRowFrom(row, v) {
        const d = this.rawData;
        d[row] = v.x;
        d[4 + row] = v.y;
        d[8 + row] = v.z;
        d[12 + row] = v.w;
        return this;
    }

    copyColumnFrom(col, v) {
        const d = this.rawData;
        const base = col * 4;
        d[base] = v.x;
        d[base + 1] = v.y;
        d[base + 2] = v.z;
        d[base + 3] = v.w;
        return this;
    }

    /**
     * Flash Matrix3D.append(lhs):
     * Applies rhs AFTER this transformation: v' = rhs * (this * v),
     * i.e. this = rhs * this in column-vector convention.
     */
    append(rhs) {
        const a = this.rawData;
        const b = rhs.rawData;

        const a00 = a[0], a10 = a[1], a20 = a[2], a30 = a[3];
        const a01 = a[4], a11 = a[5], a21 = a[6], a31 = a[7];
        const a02 = a[8], a12 = a[9], a22 = a[10], a32 = a[11];
        const a03 = a[12], a13 = a[13], a23 = a[14], a33 = a[15];

        const b00 = b[0], b10 = b[1], b20 = b[2], b30 = b[3];
        const b01 = b[4], b11 = b[5], b21 = b[6], b31 = b[7];
        const b02 = b[8], b12 = b[9], b22 = b[10], b32 = b[11];
        const b03 = b[12], b13 = b[13], b23 = b[14], b33 = b[15];

        // Column 0 of (b * a)
        a[0] = b00 * a00 + b01 * a10 + b02 * a20 + b03 * a30;
        a[1] = b10 * a00 + b11 * a10 + b12 * a20 + b13 * a30;
        a[2] = b20 * a00 + b21 * a10 + b22 * a20 + b23 * a30;
        a[3] = b30 * a00 + b31 * a10 + b32 * a20 + b33 * a30;

        // Column 1
        a[4] = b00 * a01 + b01 * a11 + b02 * a21 + b03 * a31;
        a[5] = b10 * a01 + b11 * a11 + b12 * a21 + b13 * a31;
        a[6] = b20 * a01 + b21 * a11 + b22 * a21 + b23 * a31;
        a[7] = b30 * a01 + b31 * a11 + b32 * a21 + b33 * a31;

        // Column 2
        a[8] = b00 * a02 + b01 * a12 + b02 * a22 + b03 * a32;
        a[9] = b10 * a02 + b11 * a12 + b12 * a22 + b13 * a32;
        a[10] = b20 * a02 + b21 * a12 + b22 * a22 + b23 * a32;
        a[11] = b30 * a02 + b31 * a12 + b32 * a22 + b33 * a32;

        // Column 3
        a[12] = b00 * a03 + b01 * a13 + b02 * a23 + b03 * a33;
        a[13] = b10 * a03 + b11 * a13 + b12 * a23 + b13 * a33;
        a[14] = b20 * a03 + b21 * a13 + b22 * a23 + b23 * a33;
        a[15] = b30 * a03 + b31 * a13 + b32 * a23 + b33 * a33;

        return this;
    }

    appendScale(sx, sy, sz) {
        const d = this.rawData;
        d[0] *= sx; d[4] *= sx; d[8] *= sx; d[12] *= sx;
        d[1] *= sy; d[5] *= sy; d[9] *= sy; d[13] *= sy;
        d[2] *= sz; d[6] *= sz; d[10] *= sz; d[14] *= sz;
        return this;
    }

    appendTranslation(tx, ty, tz) {
        const d = this.rawData;
        d[12] += tx;
        d[13] += ty;
        d[14] += tz;
        return this;
    }

    appendRotation(degrees, axis) {
        if (degrees === 0) return this;
        const rad = degrees * (Math.PI / 180);
        const len = Math.sqrt(axis.x * axis.x + axis.y * axis.y + axis.z * axis.z);
        if (len === 0) return this;
        const ux = axis.x / len;
        const uy = axis.y / len;
        const uz = axis.z / len;

        const c = Math.cos(rad);
        const s = Math.sin(rad);
        const t = 1 - c;

        const rot = Matrix3D._tmpRot;
        const r = rot.rawData;
        // Column 0
        r[0] = t * ux * ux + c;
        r[1] = t * ux * uy + s * uz;
        r[2] = t * ux * uz - s * uy;
        r[3] = 0;
        // Column 1
        r[4] = t * ux * uy - s * uz;
        r[5] = t * uy * uy + c;
        r[6] = t * uy * uz + s * ux;
        r[7] = 0;
        // Column 2
        r[8] = t * ux * uz + s * uy;
        r[9] = t * uy * uz - s * ux;
        r[10] = t * uz * uz + c;
        r[11] = 0;
        // Column 3
        r[12] = 0;
        r[13] = 0;
        r[14] = 0;
        r[15] = 1;

        return this.append(rot);
    }

    /**
     * General 4x4 matrix inverse (in-place). Returns true on success.
     */
    invert() {
        const m = this.rawData;
        const m00 = m[0], m01 = m[1], m02 = m[2], m03 = m[3];
        const m10 = m[4], m11 = m[5], m12 = m[6], m13 = m[7];
        const m20 = m[8], m21 = m[9], m22 = m[10], m23 = m[11];
        const m30 = m[12], m31 = m[13], m32 = m[14], m33 = m[15];

        const b00 = m00 * m11 - m01 * m10;
        const b01 = m00 * m12 - m02 * m10;
        const b02 = m00 * m13 - m03 * m10;
        const b03 = m01 * m12 - m02 * m11;
        const b04 = m01 * m13 - m03 * m11;
        const b05 = m02 * m13 - m03 * m12;
        const b06 = m20 * m31 - m21 * m30;
        const b07 = m20 * m32 - m22 * m30;
        const b08 = m20 * m33 - m23 * m30;
        const b09 = m21 * m32 - m22 * m31;
        const b10 = m21 * m33 - m23 * m31;
        const b11 = m22 * m33 - m23 * m32;

        let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
        if (!det) {
            return false;
        }
        det = 1.0 / det;

        m[0] = (m11 * b11 - m12 * b10 + m13 * b09) * det;
        m[1] = (m02 * b10 - m01 * b11 - m03 * b09) * det;
        m[2] = (m31 * b05 - m32 * b04 + m33 * b03) * det;
        m[3] = (m22 * b04 - m21 * b05 - m23 * b03) * det;
        m[4] = (m12 * b08 - m10 * b11 - m13 * b07) * det;
        m[5] = (m00 * b11 - m02 * b08 + m03 * b07) * det;
        m[6] = (m32 * b02 - m30 * b05 - m33 * b01) * det;
        m[7] = (m20 * b05 - m22 * b02 + m23 * b01) * det;
        m[8] = (m10 * b10 - m11 * b08 + m13 * b06) * det;
        m[9] = (m01 * b08 - m00 * b10 - m03 * b06) * det;
        m[10] = (m30 * b04 - m31 * b02 + m33 * b00) * det;
        m[11] = (m21 * b02 - m20 * b04 - m23 * b00) * det;
        m[12] = (m11 * b07 - m10 * b09 - m12 * b06) * det;
        m[13] = (m00 * b09 - m01 * b07 + m02 * b06) * det;
        m[14] = (m31 * b01 - m30 * b03 - m32 * b00) * det;
        m[15] = (m20 * b03 - m21 * b01 + m22 * b00) * det;

        return true;
    }

    /**
     * Reorients this camera/object matrix (preserving its translation in col 3)
     * so its local `at` axis points toward world position `pos` with reference `up`.
     * Matches Flash Matrix3D.pointAt used by S3DCamera (at=(0,0,-1), up=(0,-1,0)):
     * for eye=(0,7,10), pos=(0,7,0), produces camera-to-world with identity rotation
     * and translation (0,7,10), whose inverse maps (x,y,z) -> (x, y-7, z-10).
     */
    pointAt(pos, at = null, up = null) {
        const atVec = at || new Vector3D(0, 1, 0);
        const upVec = up || new Vector3D(0, 0, -1);

        const d = this.rawData;
        const ex = d[12];
        const ey = d[13];
        const ez = d[14];

        // Forward vector from eye to target
        let fx = pos.x - ex;
        let fy = pos.y - ey;
        let fz = pos.z - ez;
        let fLen = Math.sqrt(fx * fx + fy * fy + fz * fz);
        if (fLen === 0) {
            fx = atVec.x;
            fy = atVec.y;
            fz = atVec.z;
            fLen = Math.sqrt(fx * fx + fy * fy + fz * fz) || 1;
        }
        fx /= fLen;
        fy /= fLen;
        fz /= fLen;

        // If `at` points along -Z (e.g. CAM_FACING = (0,0,-1)), local +Z is -forward.
        // Otherwise local +Z is +forward.
        const flipZ = atVec.z < 0;
        const zx = flipZ ? -fx : fx;
        const zy = flipZ ? -fy : fy;
        const zz = flipZ ? -fz : fz;

        // Right axis = normalize(zAxis x upVec) when flipZ (since Flash CAM_UP=(0,-1,0) is -worldUp)
        // or normalize(upVec x zAxis) otherwise.
        let xx, xy, xz;
        if (flipZ) {
            xx = zy * upVec.z - zz * upVec.y;
            xy = zz * upVec.x - zx * upVec.z;
            xz = zx * upVec.y - zy * upVec.x;
        } else {
            xx = upVec.y * zz - upVec.z * zy;
            xy = upVec.z * zx - upVec.x * zz;
            xz = upVec.x * zy - upVec.y * zx;
        }
        let xLen = Math.sqrt(xx * xx + xy * xy + xz * xz);
        if (xLen < 1e-6) {
            // Degenerate: zAxis parallel to upVec; pick fallback X axis
            xx = 1; xy = 0; xz = 0;
        } else {
            xx /= xLen;
            xy /= xLen;
            xz /= xLen;
        }

        // Up axis = zAxis x xAxis (ensures right-handed orthonormal basis with det = +1)
        const yx = zy * xz - zz * xy;
        const yy = zz * xx - zx * xz;
        const yz = zx * xy - zy * xx;

        // Column 0 (X axis)
        d[0] = xx; d[1] = xy; d[2] = xz; d[3] = 0;
        // Column 1 (Y axis)
        d[4] = yx; d[5] = yy; d[6] = yz; d[7] = 0;
        // Column 2 (Z axis)
        d[8] = zx; d[9] = zy; d[10] = zz; d[11] = 0;
        // Column 3 (Translation preserved)
        d[12] = ex; d[13] = ey; d[14] = ez; d[15] = 1;

        return this;
    }

    transformVector(v) {
        const d = this.rawData;
        const x = v.x, y = v.y, z = v.z;
        const w = v.w !== undefined ? v.w : 1;
        return new Vector3D(
            d[0] * x + d[4] * y + d[8] * z + d[12] * w,
            d[1] * x + d[5] * y + d[9] * z + d[13] * w,
            d[2] * x + d[6] * y + d[10] * z + d[14] * w,
            d[3] * x + d[7] * y + d[11] * z + d[15] * w
        );
    }
}

Matrix3D._tmpRot = new Matrix3D();

export class PerspectiveMatrix3D extends Matrix3D {
    constructor(v = null) {
        super(v);
        this._x = new Vector3D();
        this._y = new Vector3D();
        this._z = new Vector3D();
        this._w = new Vector3D();
    }

    perspectiveLH(width, height, zNear, zFar) {
        this.copyRawDataFrom([
            2.0 * zNear / width, 0.0, 0.0, 0.0,
            0.0, 2.0 * zNear / height, 0.0, 0.0,
            0.0, 0.0, zFar / (zFar - zNear), 1.0,
            0.0, 0.0, zNear * zFar / (zNear - zFar), 0.0
        ]);
    }

    perspectiveRH(width, height, zNear, zFar) {
        this.copyRawDataFrom([
            2.0 * zNear / width, 0.0, 0.0, 0.0,
            0.0, 2.0 * zNear / height, 0.0, 0.0,
            0.0, 0.0, zFar / (zNear - zFar), -1.0,
            0.0, 0.0, zNear * zFar / (zNear - zFar), 0.0
        ]);
    }

    perspectiveFieldOfViewLH(fieldOfViewY, aspectRatio, zNear, zFar) {
        const yScale = 1.0 / Math.tan(fieldOfViewY / 2.0);
        const xScale = yScale / aspectRatio;
        this.copyRawDataFrom([
            xScale, 0.0, 0.0, 0.0,
            0.0, yScale, 0.0, 0.0,
            0.0, 0.0, zFar / (zFar - zNear), 1.0,
            0.0, 0.0, (zNear * zFar) / (zNear - zFar), 0.0
        ]);
    }

    perspectiveFieldOfViewRH(fieldOfViewY, aspectRatio, zNear, zFar) {
        const yScale = 1.0 / Math.tan(fieldOfViewY / 2.0);
        const xScale = yScale / aspectRatio;
        this.copyRawDataFrom([
            xScale, 0.0, 0.0, 0.0,
            0.0, yScale, 0.0, 0.0,
            0.0, 0.0, zFar / (zNear - zFar), -1.0,
            0.0, 0.0, (zNear * zFar) / (zNear - zFar), 0.0
        ]);
    }

    orthoLH(width, height, zNear, zFar) {
        this.copyRawDataFrom([
            2.0 / width, 0.0, 0.0, 0.0,
            0.0, 2.0 / height, 0.0, 0.0,
            0.0, 0.0, 1.0 / (zFar - zNear), 0.0,
            0.0, 0.0, zNear / (zNear - zFar), 1.0
        ]);
    }

    orthoRH(width, height, zNear, zFar) {
        this.copyRawDataFrom([
            2.0 / width, 0.0, 0.0, 0.0,
            0.0, 2.0 / height, 0.0, 0.0,
            0.0, 0.0, 1.0 / (zNear - zFar), 0.0,
            0.0, 0.0, zNear / (zNear - zFar), 1.0
        ]);
    }
}
