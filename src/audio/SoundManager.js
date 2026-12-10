
export class SoundManager {
    constructor() {
        this.ctx    = null;
        this.enabled = true;

        this._lastBallHit = 0;
        this._lastWallHit = 0;

        this._rollNode  = null;
        this._rollGain  = null;
        this._rollFilter = null;
    }

    _getCtx() {
        if (!this.ctx)
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
    }

    _out(ctx, gain) {

        const eq = ctx.createBiquadFilter();
        eq.type            = 'highshelf';
        eq.frequency.value = 6000;
        eq.gain.value      = -6;
        gain.connect(eq);
        eq.connect(ctx.destination);
        return gain;
    }

    playBallHit(speed) {
        if (!this.enabled) return;
        const now = performance.now();
        if (now - this._lastBallHit < 35) return;
        this._lastBallHit = now;

        const ctx = this._getCtx();
        const t   = ctx.currentTime;

        const n   = Math.min(1.0, speed / 10);
        const vol = 0.30 + n * 0.55;

        const freq = 2600 + n * 1400;
        const osc1 = ctx.createOscillator();
        const g1   = ctx.createGain();
        osc1.connect(g1); this._out(ctx, g1);
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq, t);
        osc1.frequency.exponentialRampToValueAtTime(freq * 0.25, t + 0.012);
        g1.gain.setValueAtTime(vol, t);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
        osc1.start(t); osc1.stop(t + 0.020);

        this._filteredNoise(ctx, t, vol * 0.20, 0.010, 3500, 2.5);
    }

    playCueStrike(power) {
        if (!this.enabled) return;
        const ctx = this._getCtx();
        const t   = ctx.currentTime;

        const n   = Math.min(1.0, power / 12);
        const vol = 0.25 + n * 0.65;

        const freq = 1200 + n * 800;
        const osc1 = ctx.createOscillator();
        const g1   = ctx.createGain();
        osc1.connect(g1); this._out(ctx, g1);
        osc1.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, t);
        osc1.frequency.exponentialRampToValueAtTime(freq * 0.15, t + 0.025);
        g1.gain.setValueAtTime(vol, t);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 0.030);
        osc1.start(t); osc1.stop(t + 0.032);

        const osc2 = ctx.createOscillator();
        const g2   = ctx.createGain();
        osc2.connect(g2); this._out(ctx, g2);
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(freq * 2.4, t);
        osc2.frequency.exponentialRampToValueAtTime(400, t + 0.020);
        g2.gain.setValueAtTime(vol * 0.45, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
        osc2.start(t); osc2.stop(t + 0.025);

        this._filteredNoise(ctx, t, vol * 0.15, 0.018, 2000, 3.0);
    }

    playWallHit(speed) {
        if (!this.enabled) return;
        const now = performance.now();
        if (now - this._lastWallHit < 45) return;
        this._lastWallHit = now;

        const ctx = this._getCtx();
        const t   = ctx.currentTime;

        const n   = Math.min(1.0, speed / 8);
        const vol = 0.05 + n * 0.10;

        const osc1 = ctx.createOscillator();
        const g1   = ctx.createGain();
        osc1.connect(g1); this._out(ctx, g1);
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(220 + n * 60, t);
        osc1.frequency.exponentialRampToValueAtTime(55, t + 0.07);
        g1.gain.setValueAtTime(vol, t);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc1.start(t); osc1.stop(t + 0.09);

        const osc2 = ctx.createOscillator();
        const g2   = ctx.createGain();
        osc2.connect(g2); this._out(ctx, g2);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(400 + n * 80, t);
        osc2.frequency.exponentialRampToValueAtTime(90, t + 0.05);
        g2.gain.setValueAtTime(vol * 0.25, t);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        osc2.start(t); osc2.stop(t + 0.07);

        this._filteredNoise(ctx, t, vol * 0.18, 0.04, 500, 1.5);
    }

    playPocket() {
        if (!this.enabled) return;
        const ctx = this._getCtx();
        const t   = ctx.currentTime;

        const osc1 = ctx.createOscillator();
        const g1   = ctx.createGain();
        osc1.connect(g1); this._out(ctx, g1);
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(160, t);
        osc1.frequency.exponentialRampToValueAtTime(40, t + 0.18);
        g1.gain.setValueAtTime(0.20, t);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
        osc1.start(t); osc1.stop(t + 0.22);

        const osc3 = ctx.createOscillator();
        const g3   = ctx.createGain();
        osc3.connect(g3); this._out(ctx, g3);
        osc3.type = 'sine';
        osc3.frequency.setValueAtTime(900, t);
        osc3.frequency.exponentialRampToValueAtTime(200, t + 0.025);
        g3.gain.setValueAtTime(0.14, t);
        g3.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        osc3.start(t); osc3.stop(t + 0.03);

        this._filteredNoise(ctx, t, 0.07, 0.03, 1800, 2.5);

        this._filteredNoise(ctx, t + 0.04, 0.05, 0.20, 600, 1.4);

        const osc2 = ctx.createOscillator();
        const g2   = ctx.createGain();
        osc2.connect(g2); this._out(ctx, g2);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(120, t + 0.02);
        osc2.frequency.exponentialRampToValueAtTime(35, t + 0.30);
        g2.gain.setValueAtTime(0.09, t + 0.02);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        osc2.start(t + 0.02); osc2.stop(t + 0.34);
    }

    playRolling(totalSpeed) {
        if (!this.enabled) return;
        const ctx = this._getCtx();

        const vol = Math.max(0, Math.min(0.060, (totalSpeed - 1.0) * 0.008));

        if (vol < 0.0005) {
            this._stopRolling();
            return;
        }

        if (!this._rollNode) {

            this._rollGain = ctx.createGain();
            this._rollGain.gain.setValueAtTime(0, ctx.currentTime);

            this._rollFilter = ctx.createBiquadFilter();
            this._rollFilter.type            = 'bandpass';
            this._rollFilter.frequency.value = 240;
            this._rollFilter.Q.value         = 3.5;

            const filter2 = ctx.createBiquadFilter();
            filter2.type            = 'lowpass';
            filter2.frequency.value = 380;

            const bufLen = ctx.sampleRate * 2;
            const buf    = ctx.createBuffer(1, bufLen, ctx.sampleRate);
            const data   = buf.getChannelData(0);
            for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

            this._rollNode        = ctx.createBufferSource();
            this._rollNode.buffer = buf;
            this._rollNode.loop   = true;

            this._rollNode.connect(this._rollFilter);
            this._rollFilter.connect(filter2);
            filter2.connect(this._rollGain);
            this._rollGain.connect(ctx.destination);
            this._rollNode.start();
        }

        this._rollGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.08);
    }

    _stopRolling() {
        if (this._rollGain) {
            const ctx = this._getCtx();
            this._rollGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
        }
    }

    _filteredNoise(ctx, t, vol, dur, freq, Q) {
        const bufLen = Math.max(1, Math.floor(ctx.sampleRate * dur));
        const buf    = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data   = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

        const src    = ctx.createBufferSource();
        src.buffer   = buf;

        const filter         = ctx.createBiquadFilter();
        filter.type          = 'bandpass';
        filter.frequency.value = freq;
        filter.Q.value         = Q;

        const gain = ctx.createGain();
        src.connect(filter);
        filter.connect(gain);
        this._out(ctx, gain);

        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        src.start(t);
    }
}
