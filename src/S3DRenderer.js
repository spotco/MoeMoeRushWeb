import { Matrix3D } from './Matrix3D.js';
import { S3DCamera } from './S3DCamera.js';

const VERTEX_SHADER_SRC = `
attribute vec3 a_pos;
attribute vec2 a_uv;
uniform mat4 u_mvp;
varying vec2 v_uv;
void main() {
    gl_Position = u_mvp * vec4(a_pos, 1.0);
    v_uv = a_uv;
}
`;

const FRAGMENT_SHADER_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_tex;
void main() {
    gl_FragColor = texture2D(u_tex, v_uv);
}
`;

function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error('WebGL shader compile failed: ' + info);
    }
    return shader;
}

export class S3DRenderer {
    constructor() {
        this._canvas = null;
        this._gl = null;
        this._context = null;
        this._camera = null;
        this._layers = [];
        this._programInfo = null;
        this._output_matrix = new Matrix3D();
    }

    init(glCanvas) {
        this._canvas = glCanvas;
        const opts = {
            alpha: false,
            antialias: true,
            preserveDrawingBuffer: true,
        };
        const gl =
            glCanvas.getContext('webgl', opts) ||
            glCanvas.getContext('experimental-webgl', opts);
        if (!gl) {
            throw new Error('WebGL 1 context is not available');
        }

        this._gl = gl;
        this._context = gl;

        const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            const info = gl.getProgramInfoLog(program);
            throw new Error('WebGL program link failed: ' + info);
        }

        const a_pos = gl.getAttribLocation(program, 'a_pos');
        const a_uv = gl.getAttribLocation(program, 'a_uv');
        const u_mvp = gl.getUniformLocation(program, 'u_mvp');
        const u_tex = gl.getUniformLocation(program, 'u_tex');

        gl.useProgram(program);
        gl.enableVertexAttribArray(a_pos);
        gl.enableVertexAttribArray(a_uv);
        gl.uniform1i(u_tex, 0);

        this._programInfo = { program, a_pos, a_uv, u_mvp, u_tex };

        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.CULL_FACE);
        gl.frontFace(gl.CW);
        gl.cullFace(gl.BACK);
        gl.disable(gl.DEPTH_TEST);

        this._camera = new S3DCamera(glCanvas.width / glCanvas.height);
        this._camera.set_position(0, 0, 1);
    }

    update() {
        const gl = this._gl;
        if (!gl || !this._programInfo) return;

        gl.clearColor(1, 1, 1, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(this._programInfo.program);

        const output_view = this._camera.get_view_matrix().clone();
        output_view.invert();

        const output_matrix = this._output_matrix;

        for (let li = 0; li < this._layers.length; li++) {
            const layer = this._layers[li];
            for (let oi = 0; oi < layer.length; oi++) {
                const o = layer[oi];
                if (!o || o._visible === false) continue;

                output_matrix.identity();
                output_matrix.append(o.get_matrix());
                output_matrix.append(this._camera._world);
                output_matrix.append(output_view);
                output_matrix.append(this._camera._projection);

                gl.uniformMatrix4fv(this._programInfo.u_mvp, false, output_matrix.rawData);
                o.render(gl, this._programInfo);
            }
        }
    }

    clearBlack() {
        const gl = this._gl;
        if (!gl) return;
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
    }
}
