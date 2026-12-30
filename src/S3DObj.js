import { Vector3D } from './Util.js';
import { Matrix3D } from './Matrix3D.js';

function isPowerOfTwo(v) {
    return v > 0 && (v & (v - 1)) === 0;
}

export class S3DObj {
    static REPEAT_SHADER = 'repeat';
    static CLAMP_SHADER = 'clamp';

    static I_ELE_X = 0;
    static I_ELE_Y = 1;
    static I_ELE_Z = 2;
    static I_ELE_U = 3;
    static I_ELE_V = 4;

    static TEXTURE_CACHE = new Map();
    static _TEXTURE_CACHE_GL = null;

    static getTexture(gl, img, isRepeat = false) {
        if (!gl || !img) return null;

        if (S3DObj._TEXTURE_CACHE_GL !== gl) {
            S3DObj.TEXTURE_CACHE.clear();
            S3DObj._TEXTURE_CACHE_GL = gl;
        }

        const baseKey = img.src || img;
        const key = `${baseKey}|${isRepeat ? 'R' : 'C'}`;
        if (S3DObj.TEXTURE_CACHE.has(key)) {
            return S3DObj.TEXTURE_CACHE.get(key);
        }

        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        // Stage3D uses v=0 at top of image, v=1 at bottom, matching default UNPACK_FLIP_Y_WEBGL = false
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

        const w = img.naturalWidth || img.width || 0;
        const h = img.naturalHeight || img.height || 0;
        const canRepeat = isRepeat && isPowerOfTwo(w) && isPowerOfTwo(h);
        const wrap = canRepeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;

        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        S3DObj.TEXTURE_CACHE.set(key, tex);
        return tex;
    }

    constructor(gl, texbmp) {
        this._gl = gl;
        this._context = gl;
        this._shader = S3DObj.CLAMP_SHADER;
        this._texture_img = texbmp;
        this._texture = S3DObj.getTexture(gl, texbmp, false);

        this._vertex_data = new Float32Array([
            // x  y  z     u  v
               0, 0, 0,    0, 1, // 0
               0, 1, 0,    0, 0, // 1
               1, 1, 0,    1, 0, // 2
               1, 0, 0,    1, 1  // 3
        ]);

        this._vertex_uv_buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this._vertex_uv_buffer);
        gl.bufferData(gl.ARRAY_BUFFER, this._vertex_data, gl.DYNAMIC_DRAW);

        this._index_buffer = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this._index_buffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);

        this._matrix = new Matrix3D();
        this._scale = 1;
        this._x = 0;
        this._y = 0;
        this._z = 0;
        this._visible = true;
        this._rotation_x = 0;
        this._rotation_y = 0;
        this._rotation_z = 0;
    }

    set_texture(img) {
        this._texture_img = img;
        if (this._gl && img) {
            this._texture = S3DObj.getTexture(this._gl, img, this._shader === S3DObj.REPEAT_SHADER);
        }
    }

    update_vertex(i_vertex, i_ele, val) {
        this._vertex_data[i_vertex * 5 + i_ele] = val;
    }

    get_vertex(i_vertex, i_ele) {
        return this._vertex_data[i_vertex * 5 + i_ele];
    }

    set_position(x, y, z) {
        this._x = x;
        this._y = y;
        this._z = z;
    }

    get_matrix() {
        this._matrix.identity();
        this._matrix.appendScale(this._scale, this._scale, this._scale);
        this._matrix.appendRotation(this._rotation_x, Vector3D.X_AXIS);
        this._matrix.appendRotation(this._rotation_y, Vector3D.Y_AXIS);
        this._matrix.appendRotation(this._rotation_z, Vector3D.Z_AXIS);
        this._matrix.appendTranslation(this._x, this._y, this._z);
        return this._matrix;
    }

    set_anchor_point(x, y) {
        this.update_vertex(0, S3DObj.I_ELE_X, -x);
        this.update_vertex(0, S3DObj.I_ELE_Y, -y);
        this.update_vertex(3, S3DObj.I_ELE_X, 1 - x);
        this.update_vertex(3, S3DObj.I_ELE_Y, -y);
        this.update_vertex(2, S3DObj.I_ELE_X, 1 - x);
        this.update_vertex(2, S3DObj.I_ELE_Y, 1 - y);
        this.update_vertex(1, S3DObj.I_ELE_X, -x);
        this.update_vertex(1, S3DObj.I_ELE_Y, 1 - y);
        this.upload_vertex_uv_buffers();
    }

    extend_y(ct) {
        this.update_vertex(1, S3DObj.I_ELE_Y, ct);
        this.update_vertex(2, S3DObj.I_ELE_Y, ct);
        this.update_vertex(1, S3DObj.I_ELE_V, -ct);
        this.update_vertex(2, S3DObj.I_ELE_V, -ct);
        this.upload_vertex_uv_buffers();
    }

    move_texture_uv(duv, dt_scale) {
        const delta = duv * dt_scale;
        this.update_vertex(0, S3DObj.I_ELE_V, this.get_vertex(0, S3DObj.I_ELE_V) - delta);
        this.update_vertex(1, S3DObj.I_ELE_V, this.get_vertex(1, S3DObj.I_ELE_V) - delta);
        this.update_vertex(2, S3DObj.I_ELE_V, this.get_vertex(2, S3DObj.I_ELE_V) - delta);
        this.update_vertex(3, S3DObj.I_ELE_V, this.get_vertex(3, S3DObj.I_ELE_V) - delta);
        this.upload_vertex_uv_buffers();
    }

    upload_vertex_uv_buffers() {
        const gl = this._gl;
        if (!gl || !this._vertex_uv_buffer) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, this._vertex_uv_buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this._vertex_data);
    }

    render(gl, programInfo) {
        const ctx = gl || this._gl;
        if (!ctx || !this._vertex_uv_buffer || !this._index_buffer) return;

        const isRepeat = this._shader === S3DObj.REPEAT_SHADER;
        const tex = this._texture_img
            ? S3DObj.getTexture(ctx, this._texture_img, isRepeat)
            : this._texture;
        if (!tex) return;

        ctx.bindBuffer(ctx.ARRAY_BUFFER, this._vertex_uv_buffer);
        ctx.vertexAttribPointer(programInfo.a_pos, 3, ctx.FLOAT, false, 20, 0);
        ctx.vertexAttribPointer(programInfo.a_uv, 2, ctx.FLOAT, false, 20, 12);

        ctx.activeTexture(ctx.TEXTURE0);
        ctx.bindTexture(ctx.TEXTURE_2D, tex);
        ctx.uniform1i(programInfo.u_tex, 0);

        ctx.bindBuffer(ctx.ELEMENT_ARRAY_BUFFER, this._index_buffer);
        ctx.drawElements(ctx.TRIANGLES, 6, ctx.UNSIGNED_SHORT, 0);
    }

    dispose() {
        const gl = this._gl;
        if (gl) {
            if (this._vertex_uv_buffer) {
                gl.deleteBuffer(this._vertex_uv_buffer);
                this._vertex_uv_buffer = null;
            }
            if (this._index_buffer) {
                gl.deleteBuffer(this._index_buffer);
                this._index_buffer = null;
            }
        }
    }
}
