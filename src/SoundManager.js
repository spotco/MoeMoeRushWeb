export class SoundChannelHandle {
    constructor(manager, group, offsetSec = 0) {
        this._manager = manager;
        this.group = group;
        this._ctx = null;
        this._source = null;
        this._gainNode = null;
        this._startCtxTime = null;
        this._startPerfTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        this._offsetSec = offsetSec;
        this._stopped = false;
        this._ended = false;
        this._stoppedPositionMs = 0;
        this._cleanupResume = null;
        this.onEnded = null;
    }

    _attachSource(ctx, source, gainNode, startCtxTime, offsetSec) {
        this._ctx = ctx;
        this._source = source;
        this._gainNode = gainNode;
        this._startCtxTime = startCtxTime;
        this._offsetSec = offsetSec;
        source.onended = () => {
            if (!this._stopped) {
                this._stoppedPositionMs = this.getPositionMs();
                this._ended = true;
                this._manager._unregisterHandle(this);
                if (typeof this.onEnded === 'function') {
                    this.onEnded();
                }
            }
        };
    }

    isAudioClockActive() {
        return !!(
            !this._stopped &&
            !this._ended &&
            this._ctx &&
            this._ctx.state === 'running' &&
            this._source &&
            this._startCtxTime !== null
        );
    }

    getPositionMs() {
        if (this._stopped || this._ended) {
            return this._stoppedPositionMs;
        }
        if (this.isAudioClockActive()) {
            const elapsedSec = Math.max(0, this._ctx.currentTime - this._startCtxTime);
            return (elapsedSec + this._offsetSec) * 1000;
        }
        const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        return Math.max(0, (now - this._startPerfTime) + this._offsetSec * 1000);
    }

    isPlaying() {
        return !this._stopped && !this._ended;
    }

    stop() {
        if (this._stopped) return;
        this._stoppedPositionMs = this.getPositionMs();
        this._stopped = true;
        this._ended = true;
        if (typeof this._cleanupResume === 'function') {
            this._cleanupResume();
            this._cleanupResume = null;
        }
        if (this._source) {
            try {
                this._source.onended = null;
                this._source.stop();
            } catch (_) {
                // Ignore if already stopped
            }
            try {
                this._source.disconnect();
            } catch (_) {}
            this._source = null;
        }
        if (this._gainNode) {
            try {
                this._gainNode.disconnect();
            } catch (_) {}
            this._gainNode = null;
        }
        this._manager._unregisterHandle(this);
    }
}

export class SoundAsset {
    constructor(url, group = 'sfx', preload = true, manager = soundManager) {
        this.url = url;
        this.group = group;
        this.preload = preload;
        this._manager = manager;
        this._rawBuffer = null;
        this._audioBuffer = null;
        this._fetchPromise = null;
        this._decodePromise = null;
        this._failed = false;
        if (this._manager && typeof this._manager._registerAsset === 'function') {
            this._manager._registerAsset(this);
        }
    }

    isDecoded() {
        return this._audioBuffer !== null;
    }

    load() {
        if (this._rawBuffer) {
            if (this._manager.hasContext() && !this._audioBuffer && !this._decodePromise) {
                this._decode();
            }
            return Promise.resolve(this._rawBuffer);
        }
        if (this._fetchPromise) {
            return this._fetchPromise;
        }
        if (typeof fetch !== 'function') {
            this._failed = true;
            return Promise.resolve(null);
        }
        this._failed = false;
        this._fetchPromise = fetch(this.url)
            .then((res) => {
                if (!res.ok) throw new Error(`HTTP ${res.status} for ${this.url}`);
                return res.arrayBuffer();
            })
            .then((buf) => {
                this._rawBuffer = buf;
                if (this._manager.hasContext()) {
                    this._decode();
                }
                return buf;
            })
            .catch(() => {
                this._fetchPromise = null;
                this._failed = true;
                return null;
            });
        return this._fetchPromise;
    }

    _decode() {
        if (this._audioBuffer) return Promise.resolve(this._audioBuffer);
        if (this._decodePromise) return this._decodePromise;
        if (!this._rawBuffer) return Promise.resolve(null);

        const ctx = this._manager.getContext();
        if (!ctx || typeof ctx.decodeAudioData !== 'function') {
            return Promise.resolve(null);
        }

        const copy = this._rawBuffer.slice(0);
        let settled = false;
        this._decodePromise = new Promise((resolve) => {
            const finishOk = (decoded) => {
                if (settled) return;
                settled = true;
                this._audioBuffer = decoded;
                this._failed = false;
                resolve(decoded);
            };
            const finishErr = () => {
                if (settled) return;
                settled = true;
                this._decodePromise = null;
                this._failed = true;
                resolve(null);
            };
            try {
                const maybePromise = ctx.decodeAudioData(copy, finishOk, finishErr);
                if (maybePromise && typeof maybePromise.then === 'function') {
                    maybePromise.then(finishOk, finishErr);
                }
            } catch (_) {
                finishErr();
            }
        });
        return this._decodePromise;
    }

    async ensureLoaded() {
        if (this._audioBuffer) return this._audioBuffer;
        const raw = await this.load();
        if (!raw) return null;
        return await this._decode();
    }

    play(startTime = 0, loops = 0, volume = 1.0) {
        const vol =
            typeof volume === 'object' && volume !== null
                ? (typeof volume.volume === 'number' ? volume.volume : 1.0)
                : (typeof volume === 'number' ? volume : 1.0);
        const offsetSec = Math.max(0, (startTime || 0) / 1000);
        const handle = new SoundChannelHandle(this._manager, this.group, offsetSec);
        this._manager._registerHandle(handle);

        const startPlayback = (buffer) => {
            if (handle._stopped || handle._ended || !buffer) return;
            const ctx = this._manager.getContext();
            if (!ctx) return;

            const isLooping = !!(loops && loops > 0);
            if (!isLooping && buffer.duration > 0 && offsetSec >= buffer.duration) {
                handle._stoppedPositionMs = offsetSec * 1000;
                handle._ended = true;
                this._manager._unregisterHandle(handle);
                return;
            }

            const beginWithRunningCtx = () => {
                if (handle._stopped || handle._ended || handle._source) return;
                if (ctx.state !== 'running') return;

                try {
                    const nowPerf = (typeof performance !== 'undefined' ? performance.now() : Date.now());
                    const lateSec = Math.max(0, (nowPerf - handle._startPerfTime) / 1000);
                    const playOffset = offsetSec + (this._audioBuffer === buffer && lateSec < 0.05 ? 0 : lateSec);

                    if (!isLooping && buffer.duration > 0 && playOffset >= buffer.duration) {
                        handle._stoppedPositionMs = playOffset * 1000;
                        handle._ended = true;
                        this._manager._unregisterHandle(handle);
                        return;
                    }

                    const source = ctx.createBufferSource();
                    source.buffer = buffer;
                    if (isLooping) {
                        source.loop = true;
                    }

                    const gainNode = ctx.createGain();
                    gainNode.gain.value = Math.max(0, vol);

                    source.connect(gainNode);
                    gainNode.connect(this._manager.getMasterGain());

                    const clampedOffset =
                        buffer.duration > 0
                            ? Math.min(playOffset, Math.max(0, buffer.duration - 0.01))
                            : 0;

                    const startCtxTime = ctx.currentTime - (clampedOffset - offsetSec);
                    handle._attachSource(ctx, source, gainNode, startCtxTime, offsetSec);
                    source.start(0, clampedOffset);
                } catch (_) {
                    // Keep handle alive with performance.now() clock fallback
                }
            };

            if (ctx.state !== 'running') {
                const cleanup = () => {
                    if (typeof ctx.removeEventListener === 'function') {
                        ctx.removeEventListener('statechange', onStateChange);
                    }
                    handle._cleanupResume = null;
                };
                const onStateChange = () => {
                    if (handle._stopped || handle._ended) {
                        cleanup();
                        return;
                    }
                    if (ctx.state === 'running') {
                        cleanup();
                        beginWithRunningCtx();
                    }
                };
                handle._cleanupResume = cleanup;
                if (typeof ctx.addEventListener === 'function') {
                    ctx.addEventListener('statechange', onStateChange);
                }
                ctx.resume()
                    .then(() => {
                        onStateChange();
                    })
                    .catch(() => {});
                return;
            }

            beginWithRunningCtx();
        };

        if (this._audioBuffer) {
            startPlayback(this._audioBuffer);
        } else {
            this.ensureLoaded().then((buffer) => {
                startPlayback(buffer);
            });
        }

        return handle;
    }
}

export class SoundManager {
    constructor() {
        this._ctx = null;
        this._masterGain = null;
        this._muted = false;
        this._unlocked = false;
        this._activeHandles = new Set();
        this._registeredAssets = new Set();
        this._unlockBound = false;
        this._bindUnlockEvents();
    }

    _registerAsset(asset) {
        this._registeredAssets.add(asset);
    }

    _bindUnlockEvents() {
        if (this._unlockBound || typeof window === 'undefined') return;
        this._unlockBound = true;
        const onGesture = () => {
            this.unlock();
        };
        window.addEventListener('click', onGesture, { capture: true, passive: true });
        window.addEventListener('mousedown', onGesture, { capture: true, passive: true });
        window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
        window.addEventListener('pointerup', onGesture, { capture: true, passive: true });
        window.addEventListener('touchstart', onGesture, { capture: true, passive: true });
        window.addEventListener('touchend', onGesture, { capture: true, passive: true });
        window.addEventListener('keydown', onGesture, { capture: true, passive: true });
    }

    hasContext() {
        return this._ctx !== null;
    }

    getContextState() {
        return this._ctx ? this._ctx.state : 'uninitialized';
    }

    getContext() {
        if (this._ctx) return this._ctx;
        if (typeof window === 'undefined') return null;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
            this._ctx = new AudioCtx();
            this._masterGain = this._ctx.createGain();
            this._masterGain.gain.value = this._muted ? 0 : 1;
            this._masterGain.connect(this._ctx.destination);
        } catch (_) {
            this._ctx = null;
            this._masterGain = null;
        }
        return this._ctx;
    }

    getMasterGain() {
        this.getContext();
        return this._masterGain;
    }

    _primeSilentBuffer(ctx) {
        if (!ctx || this._unlocked) return;
        try {
            const buf = ctx.createBuffer(1, 1, 22050);
            const src = ctx.createBufferSource();
            src.buffer = buf;
            src.connect(ctx.destination);
            src.start(0);
            if (ctx.state === 'running') {
                this._unlocked = true;
            }
        } catch (_) {
            // Ignore prime errors
        }
    }

    unlock() {
        const ctx = this.getContext();
        if (!ctx) return Promise.resolve(false);
        this._primeSilentBuffer(ctx);
        if (ctx.state !== 'running') {
            return ctx
                .resume()
                .then(() => {
                    if (ctx.state === 'running') {
                        this._unlocked = true;
                        this._primeSilentBuffer(ctx);
                    }
                    return ctx.state === 'running';
                })
                .catch(() => ctx.state === 'running');
        }
        this._unlocked = true;
        return Promise.resolve(true);
    }

    async ensureUnlocked(timeoutMs = 200) {
        const ctx = this.getContext();
        if (!ctx) return false;
        if (ctx.state === 'running') {
            this._unlocked = true;
            return true;
        }
        try {
            await Promise.race([
                this.unlock(),
                new Promise((resolve) => setTimeout(resolve, timeoutMs)),
            ]);
        } catch (_) {}
        return ctx.state === 'running';
    }

    isMuted() {
        return this._muted;
    }

    setMuted(muted) {
        this._muted = !!muted;
        if (this._masterGain) {
            this._masterGain.gain.value = this._muted ? 0 : 1;
        }
        return this._muted;
    }

    toggleMute() {
        return this.setMuted(!this._muted);
    }

    _registerHandle(handle) {
        this._activeHandles.add(handle);
    }

    _unregisterHandle(handle) {
        this._activeHandles.delete(handle);
    }

    stopGroup(group) {
        for (const handle of Array.from(this._activeHandles)) {
            if (handle.group === group) {
                handle.stop();
            }
        }
    }

    stopAll() {
        for (const handle of Array.from(this._activeHandles)) {
            handle.stop();
        }
    }
}

export const soundManager = new SoundManager();
