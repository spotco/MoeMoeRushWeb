export class KB {
    static LEFT = 37;
    static UP = 38;
    static RIGHT = 39;
    static DOWN = 40;
    static ESCAPE = 27;
    static Q = 81;
    static A = 65;
    static W = 87;
    static D = 68;
    static M = 77;
    static ENTER = 13;
    static SPACE = 32;

    static _INST = null;

    constructor(target = typeof window !== 'undefined' ? window : null) {
        this._keys_down = new Set();
        this._target = target;
        KB._INST = this;

        this._onKeyDown = (e) => {
            const code = e.keyCode || e.which;
            if (
                code === KB.LEFT ||
                code === KB.UP ||
                code === KB.RIGHT ||
                code === KB.DOWN ||
                code === KB.SPACE
            ) {
                e.preventDefault();
            }
            this._keys_down.add(code);
        };

        this._onKeyUp = (e) => {
            const code = e.keyCode || e.which;
            this._keys_down.delete(code);
        };

        this._onBlur = () => {
            this._keys_down.clear();
        };

        if (target && typeof target.addEventListener === 'function') {
            target.addEventListener('keydown', this._onKeyDown);
            target.addEventListener('keyup', this._onKeyUp);
            target.addEventListener('blur', this._onBlur);
        }
    }

    static is_key_down(k) {
        if (!KB._INST) return false;
        const down = KB._INST._keys_down;
        if (k === KB.LEFT) {
            return down.has(KB.LEFT) || down.has(KB.A);
        }
        if (k === KB.RIGHT) {
            return down.has(KB.RIGHT) || down.has(KB.D);
        }
        if (k === KB.UP) {
            return down.has(KB.UP) || down.has(KB.W);
        }
        return down.has(k);
    }

    static set_key(k, down) {
        if (!KB._INST) {
            new KB(null);
        }
        if (down) {
            KB._INST._keys_down.add(k);
        } else {
            KB._INST._keys_down.delete(k);
        }
    }

    static clear() {
        if (KB._INST) {
            KB._INST._keys_down.clear();
        }
    }
}
