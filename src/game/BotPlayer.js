import { BotSimulator } from './BotSimulator.js';

/**
 * الروبوت: يفكر مثل لاعب حقيقي
 *  1) يولّد ضربات ممكنة (كرة × جيب) بالهندسة (Ghost Ball) ويتأكد أنو الطريق مفتوح
 *  2) يجرّب كل ضربة بمحاكي الفيزياء + قوانين اللعبة، ويعطيها نقاط
 *     (إسقاط كرة، إكمال الدور، تجنب الأخطاء، وضعية البيضاء بعد الضربة)
 *  3) ينفذ الضربة بشكل بشري: يدوّر العصا، يشحن، ويضرب — مع خطأ بالتصويب والقوة حسب المستوى
 */
export const BOT_LEVELS = {
    easy: {
        label: 'سهل', icon: '🟢',
        angSigma: 0.3, powSigma: 0.04,      // خطأ التصويب بالدرجات + خطأ القوة (نسبة)
        blunder: 0.02,                      // احتمال يختار ضربة غبية
        cands: 10, mults: [0.9, 1.15, 1.6], // عدد الضربات اللي يفكر فيها
        pickTop: 2, margin: 40,             // يختار من أفضل N ضربات
        position: 0.6,                      // اهتمام بوضعية البيضاء
        verifyTop: 3, verifyN: 2,           // فحص ثبات الضربة
        banks: false,
        think: [0.9, 1.8], breakPower: [5.5, 8.0]
    },
    medium: {
        label: 'وسط', icon: '🟡',
        angSigma: 0.08, powSigma: 0.01,
        blunder: 0,
        cands: 14, mults: [0.85, 1.0, 1.2, 1.5, 2.0],
        pickTop: 1, margin: 0,
        position: 1,
        verifyTop: 5, verifyN: 4,
        banks: true,
        think: [1.0, 2.0], breakPower: [7.0, 10.0]
    },
    hard: {
        label: 'صعب', icon: '🔴',
        angSigma: 0, powSigma: 0,
        blunder: 0,
        cands: 22, mults: [0.8, 0.9, 1.0, 1.1, 1.25, 1.5, 2.0, 2.6],
        pickTop: 1, margin: 0,
        position: 1.6,
        verifyTop: 8, verifyN: 6,
        banks: true,
        think: [1.2, 2.2], breakPower: [8.5, 12.0]
    }
};

const R   = 0.12;
const D2R = Math.PI / 180;
const rand  = (a, b) => a + Math.random() * (b - a);
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class BotPlayer {
    constructor(game, level = 'medium') {
        this.game  = game;
        this.setLevel(level);
        this.sim   = new BotSimulator(game.ballManager.getPhysicsConstants(), game.ballManager.pockets);
        this.state = 'idle';       // idle | thinking | aligning | holding | charging | placing
        this.jobs  = [];
        this.results = [];
        this.timer = 0;
        this.plan  = null;
        this.avgDt = 1 / 60;
    }

    setLevel(level) {
        this.level = BOT_LEVELS[level] ? level : 'medium';
        this.cfg   = BOT_LEVELS[this.level];
    }

    cancel() {
        this.state = 'idle';
        this.jobs = []; this.results = []; this.plan = null;
    }

    // ------------------------------------------------------------------
    //  الحلقة: تُستدعى كل فريم من GameManager
    // ------------------------------------------------------------------
    update(dt) {
        const g = this.game;
        this.sim.frameDt = 1 / 60;       // الفيزياء بخطوة ثابتة = المحاكاة مطابقة تماماً
        const myTurn = g.isBotTurn() && (g.phase === 'placing' || g.phase === 'aiming');
        if (!myTurn) { if (this.state !== 'idle') this.cancel(); return; }

        if (this.state === 'idle') {
            if (g.phase === 'placing') this._startPlacing();
            else this._startThinking();
            return;
        }
        if (this.state === 'placing')  return this._updatePlacing(dt);
        if (this.state === 'thinking') return this._updateThinking(dt);
        if (this.state === 'aligning') return this._updateAligning(dt);
        if (this.state === 'holding')  return this._updateHolding(dt);
        if (this.state === 'charging') return this._updateCharging(dt);
    }

    // ------------------------------------------------------------------
    //  وضع الكرة البيضاء (الكسر / بعد خطأ الخصم)
    // ------------------------------------------------------------------
    _startPlacing() {
        const g = this.game, cb = g.cueBall;
        this.state = 'placing';
        this.timer = rand(0.7, 1.3);
        g.ui.setStatus('🤖 الروبوت يختار مكان البيضاء...', 'wait');

        let spot;
        if (g.isBreak) {
            const c = this.cfg;
            const x = this.level === 'hard' ? rand(1.35, 1.6) : rand(1.1, 1.8);
            const z = this.level === 'hard' ? rand(-0.15, 0.15) : rand(-0.5, 0.5);
            spot = g._findFreeSpot(x, z);
        } else {
            spot = this._chooseHandSpot();
        }
        this.spot = spot;
        cb.mesh.position.set(spot.x, cb.initialY, spot.z);
    }

    /**
     * اختيار مكان البيضاء بعد الفاول: لازم يكون قريب من كرة بيقدر يسقطها بالجيب بضربة سهلة
     * (كرة قانونية + جيب مفتوح + مسار نظيف + زاوية صغيرة)، مو بزاوية عشوائية.
     */
    _chooseHandSpot() {
        const g = this.game;
        const balls = g.ballManager.getBalls()
            .filter(b => !b.isCueBall && !b.inPocket)
            .map(b => ({ x: b.mesh.position.x, z: b.mesh.position.z, number: b.number, group: b.group, ref: b }));

        const spots = [];
        for (let x = -1.9; x <= 1.9; x += 0.12) {
            for (let z = -0.9; z <= 0.9; z += 0.12) {
                if (!g._isValidSpot(x, z)) continue;
                const cands = this._genCandidates({ x, z }, balls, 3);
                if (!cands.length) continue;
                // أفضل ضربة + ضربة ثانية احتياطية (خيارات أكتر = وضعية أحسن)
                let score = cands[0].geo + 0.35 * (cands[1] ? cands[1].geo : 0);
                // نفضّل مسافة قريبة معقولة من الكرة (مو ملاصقة ولا بعيدة)
                const d = Math.hypot(cands[0].target.x - x, cands[0].target.z - z);
                score -= 0.25 * Math.abs(d - 0.8);
                spots.push({ x, z, score });
            }
        }
        if (!spots.length) {                                   // ما في ضربة مباشرة: حط البيضاء بنص الطاولة
            let best = null;
            for (let x = -1.2; x <= 1.2; x += 0.2) for (let z = -0.6; z <= 0.6; z += 0.2) {
                if (!g._isValidSpot(x, z)) continue;
                const d = Math.hypot(x, z);
                if (!best || d < best.d) best = { x, z, d };
            }
            return best || g._findFreeSpot(0, 0);
        }
        spots.sort((a, b) => b.score - a.score);
        const pick = this.level === 'easy' ? Math.floor(Math.random() * Math.min(3, spots.length)) : 0;
        return spots[pick];
    }

    _updatePlacing(dt) {
        const g = this.game;
        this.timer -= dt;
        if (this.timer > 0) return;
        if (g.placeValid) {
            this.state = 'idle';
            g._confirmPlacement();          // ينقل اللعبة لمرحلة التصويب
        } else {
            const s = g._findFreeSpot(this.spot.x, this.spot.z);
            g.cueBall.mesh.position.set(s.x, g.cueBall.initialY, s.z);
            this.timer = 0.15;
        }
    }

    // ------------------------------------------------------------------
    //  التفكير
    // ------------------------------------------------------------------
    _ctx() {
        const g = this.game, me = g.players[g.current];
        return {
            shooterGroup: me.group, tableOpen: g.tableOpen, isBreak: g.isBreak,
            ownRemainingBefore: me.group ? g.countOnTable(me.group) : null
        };
    }

    _legalFn() {
        const g = this.game;
        return (b) => !b.isCueBall && g.isLegalTarget(b);
    }

    _startThinking() {
        const g = this.game;
        this.state = 'thinking';
        this.timer = rand(this.cfg.think[0], this.cfg.think[1]);
        this.snap  = this.sim.snapshot(g.ballManager.getBalls());
        this.ctx   = this._ctx();
        this.results = [];
        this.jobs  = this.ctx.isBreak ? this._breakJobs() : this._shotJobs();
        this.phase = 'search';
        g.ui.setStatus(`🤖 الروبوت (${this.cfg.label}) يفكر...`, 'wait');
    }

    _updateThinking(dt) {
        this.timer -= dt;
        const t0 = performance.now();
        while (this.jobs.length && performance.now() - t0 < 10) {
            this._runJob(this.jobs.shift());
        }
        if (!this.jobs.length) {
            if (this.phase === 'search') this._startVerify();
            else if (this.timer <= 0) this._decide();
        }
    }

    /** يفحص ثبات أفضل الضربات: يجرّبها بأخطاء صغيرة (زاوية/قوة) ويفضّل الضربات اللي ما بتنهار */
    _startVerify() {
        this.phase = 'verify';
        const c = this.cfg;
        if (!c.verifyTop || this.ctx.isBreak) return;
        const top = this.results.filter(r => r.job.kind === 'pot' && !r.ev.fouls.length && r.ev.pocketedObj.length > 0)
            .sort((a, b) => b.score - a.score).slice(0, c.verifyTop);
        const A = 0.35 * D2R;
        const variants = [[A, 1], [-A, 1], [0, 0.97], [0, 1.03], [A, 1.02], [-A, 0.98]].slice(0, c.verifyN);
        top.forEach(base => {
            base.verify = { n: variants.length, pass: 0 };
            variants.forEach(([da, pm]) => this.jobs.push({ kind: 'verify', base, angle: base.job.angle + da, power: base.job.power * pm }));
        });
    }

    // ---------- الكسر ----------
    _breakJobs() {
        const cue = this.snap.find(b => b.isCueBall).mesh.position;
        const objs = this.snap.filter(b => !b.isCueBall);
        const apex = objs.reduce((a, b) => (b.mesh.position.x > a.mesh.position.x ? b : a));
        const dx = apex.mesh.position.x - cue.x, dz = apex.mesh.position.z - cue.z;
        const base = Math.atan2(dz, -dx);
        const [p0, p1] = this.cfg.breakPower;
        const jobs = [];
        const offs = this.level === 'easy' ? [0] : [0, 1.2 * D2R, -1.2 * D2R];
        offs.forEach(o => [0, 1 / 3, 2 / 3, 1].forEach(f => {
            jobs.push({ kind: 'break', angle: base + o, power: p0 + (p1 - p0) * f });
        }));
        return jobs;
    }

    // ---------- الضربات العادية ----------
    _shotJobs() {
        const balls = this.snap.filter(b => !b.isCueBall).map(b => ({ x: b.mesh.position.x, z: b.mesh.position.z, number: b.number, group: b.group, ref: b }));
        const cuePos = this.snap.find(b => b.isCueBall).mesh.position;
        const cands = this._genCandidates({ x: cuePos.x, z: cuePos.z }, balls, this.cfg.cands);
        const jobs = [];
        cands.forEach(c => this.cfg.mults.forEach(m => {
            jobs.push({ kind: 'pot', angle: c.angle, power: clamp(c.power * m, 0.3, 14), cand: c });
        }));
        // ضربات أمان: المس كرة قانونية بقوة متوسطة بدون خطأ
        const legal = balls.filter(b => this._legalFn()(b))
            .sort((a, b) => Math.hypot(a.x - cuePos.x, a.z - cuePos.z) - Math.hypot(b.x - cuePos.x, b.z - cuePos.z))
            .slice(0, 5);
        legal.forEach(b => {
            const ang = Math.atan2(b.z - cuePos.z, -(b.x - cuePos.x));
            const d = Math.hypot(b.x - cuePos.x, b.z - cuePos.z);
            const a = this._slideDecel();
            const reach = Math.sqrt(2 * a * (d + 0.4));
            const base = reach < 1.6 ? reach : 2.1;
            [base, base * 1.35, base * 1.9].forEach(p => jobs.push({ kind: 'safe', angle: ang, power: clamp(p, 0.4, 12) }));
        });
        return jobs;
    }

    _runJob(job) {
        const res = this.sim.run(this.snap, job.angle, job.power, { maxTime: job.kind === 'verify' ? 4 : 6 });
        if (!res) return;
        const ev = this.sim.evaluate(res, this.ctx);
        if (job.kind === 'verify') {
            const b = job.base;
            if (!ev.fouls.length && ev.pocketedObj.length >= b.ev.pocketedObj.length) b.verify.pass++;
            return;
        }
        this.results.push({ job, res, ev, score: this._score(job, res, ev) });
    }

    // ---------- النقاط ----------
    _score(job, res, ev) {
        const g = this.game, me = g.players[g.current];
        if (ev.gameOver) return ev.gameOver.winner === 'shooter' ? 1e5 : -1e5;

        let s = 0;
        const hasGroup = !!me.group && !g.tableOpen;
        let own = 0, opp = 0;
        ev.pocketedObj.forEach(b => {
            if (b.number === 8) return;
            if (!hasGroup || b.group === me.group || ev.assignGroup === b.group) own++; else opp++;
        });
        if (ev.fouls.length) {
            s -= 500 + (ev.fouls.includes('scratch') ? 150 : 0);
            s += 20 * own;
        } else {
            s += 100 * own - 70 * opp;
            if (ev.continueTurn) s += 45;
            else s += 5;
        }

        // وضعية البيضاء بعد الضربة (للاعب اللي بيكمل دوره)
        if (!ev.fouls.length && ev.continueTurn && this.cfg.position > 0) {
            const finalCue = res.balls.find(b => b.isCueBall && !b.inPocket);
            if (finalCue) {
                const rest = res.balls.filter(b => !b.isCueBall && !b.inPocket)
                    .map(b => ({ x: b.mesh.position.x, z: b.mesh.position.z, number: b.number, group: b.group }));
                const group = ev.assignGroup || me.group;
                const remaining = group ? rest.filter(b => b.group === group).length : null;
                const legal = (b) => {
                    if (!group) return b.group !== 'eight';
                    if (remaining === 0) return b.group === 'eight';
                    return b.group === group;
                };
                const next = this._genCandidates({ x: finalCue.mesh.position.x, z: finalCue.mesh.position.z }, rest, 1, legal);
                s += this.cfg.position * (next.length ? 30 * next[0].geo : -18);
            }
        }
        return s;
    }

    // ---------- اختيار الضربة ----------
    _decide() {
        const c = this.cfg;
        // خصم النقاط من الضربات غير الثابتة
        this.results.forEach(r => {
            if (r.verify) r.score -= 100 * (1 - r.verify.pass / r.verify.n);
        });
        let list = this.results.filter(r => r.score > -5e4);
        if (!list.length) list = this.results.slice();
        list.sort((a, b) => b.score - a.score);

        let pick = list[0];
        if (!this.ctx.isBreak && Math.random() < c.blunder) {
            pick = list[Math.floor(Math.random() * list.length)];            // غلطة بشرية
        } else if (c.pickTop > 1) {
            const pool = list.slice(0, c.pickTop).filter(r => r.score >= list[0].score - c.margin);
            pick = pool[Math.floor(Math.random() * pool.length)];
        }
        if (!pick) {                           // ما صار شي: اضرب أقرب كرة بهدوء
            pick = { job: { angle: this.game.cue.cueAngle, power: 2 } };
        }

        const angErr = gauss() * c.angSigma * D2R;
        const powErr = 1 + gauss() * c.powSigma;
        this.plan = {
            angle: pick.job.angle + angErr,
            power: clamp(pick.job.power * powErr, 0.35, 14.5)
        };
        this.state = 'aligning';
        this.game.ui.setStatus(`🤖 الروبوت (${c.label}) يصوّب...`, 'aim');
    }

    // ------------------------------------------------------------------
    //  التنفيذ: تدوير العصا → شحن → ضرب
    // ------------------------------------------------------------------
    _updateAligning(dt) {
        const cue = this.game.cue;
        let diff = this.plan.angle - cue.cueAngle;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const step = Math.max(Math.abs(diff) * Math.min(1, 5 * dt), 0.5 * dt);
        if (Math.abs(diff) <= step) {
            cue.cueAngle += diff;
            this.state = 'holding';
            this.timer = rand(0.35, 0.7);
        } else {
            cue.cueAngle += Math.sign(diff) * step;
        }
    }

    _updateHolding(dt) {
        this.timer -= dt;
        if (this.timer > 0) return;
        this.state = 'charging';
        this.game.cue.chargePower = 0;
        this.game.cue.isCharging = true;
    }

    _updateCharging() {
        const cue = this.game.cue;
        if (cue.chargePower >= this.plan.power - 0.1 || cue.chargePower >= cue.MAX_POWER) {
            cue.chargePower = this.plan.power;
            this.state = 'idle';
            cue.executeShot();                  // يستدعي GameManager._onShot
        }
    }

    // ------------------------------------------------------------------
    //  الهندسة: ضربات ممكنة (Ghost Ball)
    // ------------------------------------------------------------------
    _segBlocked(a, b, balls, skip, minD) {
        const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
        for (const o of balls) {
            if (skip.includes(o)) continue;
            let t = l2 > 1e-9 ? ((o.x - a.x) * dx + (o.z - a.z) * dz) / l2 : 0;
            t = clamp(t, 0, 1);
            const px = a.x + dx * t - o.x, pz = a.z + dz * t - o.z;
            if (px * px + pz * pz < minD * minD) return true;
        }
        return false;
    }

    /**
     * تقدير القوة من فيزياء اللعبة الفعلية (قِيست بالاختبار):
     *  - سرعة < ~1.6  → الكرة تنزلق وتتوقف بسرعة (تباطؤ ≈ 0.786) فالمسافة = v²/1.572
     *  - سرعة ≥ ~1.9  → الكرة تتدحرج وتمشي مسافة طويلة جداً
     * المحاكاة بعدين تصحّح التقدير عبر مضاعفات القوة.
     */
    _slideDecel() {
        const c = this.game.ballManager.getPhysicsConstants();
        return Math.max(c.MU_SLIDING * 9.81, 0.3);
    }

    _estimatePower(dCG, dTP, cosPhi) {
        const c   = this.game.ballManager.getPhysicsConstants();
        const a   = this._slideDecel();
        const roll = 1.95;                              // أقل سرعة تخليها تتدحرج لبعيد
        const slideMax = 1.6, maxSlideDist = slideMax * slideMax / (2 * a);
        const L = dTP + 0.15;

        const vT   = (L <= maxSlideDist) ? Math.sqrt(2 * a * L) : roll;
        const vImp = vT / (0.5 * (1 + c.RESTITUTION) * Math.max(cosPhi, 0.2));

        let vc = Math.sqrt(vImp * vImp + 2 * a * dCG);  // انزلاق حتى الاصطدام
        if (vc > slideMax) vc = Math.max(vImp, roll);   // وإلا تتدحرج وتحافظ على سرعتها
        return clamp(vc, 0.4, 14);
    }

    /**
     * @param cue    {x,z}
     * @param balls  [{x,z,number,group}]  (كرات الطاولة بدون البيضاء)
     * @param limit  أقصى عدد ضربات
     * @param legal  دالة اختيارية (ball)=>bool
     */
    _genCandidates(cue, balls, limit, legal) {
        const g = this.game;
        const legalFn = legal || ((b) => !b.isCueBall && g.isLegalTarget(b.ref || b));
        const pockets = g.ballManager.pockets;
        const out = [];
        const objs = balls.filter(b => !b.isCueBall);

        for (const T of objs) {
            if (!legalFn(T)) continue;
            for (const P of pockets) {
                const corner = Math.abs(P.x) > 1;
                const pl = Math.hypot(P.x, P.z) || 1;
                const sh = corner ? 0.09 : 0.04;
                const ax = P.x - (P.x / pl) * sh, az = P.z - (P.z / pl) * sh;
                const tx = ax - T.x, tz = az - T.z, dTP = Math.hypot(tx, tz);
                if (dTP < 0.05) continue;
                const ux = tx / dTP, uz = tz / dTP;

                // لازم الكرة تدخل الجيب من زاوية معقولة
                const nx = corner ? -Math.sign(P.x) / Math.SQRT2 : 0;
                const nz = corner ? -Math.sign(P.z) / Math.SQRT2 : -Math.sign(P.z);
                const approach = -(ux * nx + uz * nz);
                if (approach < (corner ? 0.25 : 0.5)) continue;

                const Gx = T.x - ux * 2 * R, Gz = T.z - uz * 2 * R;
                if (Math.abs(Gx) > 2.2 - R + 0.01 || Math.abs(Gz) > 1.15 - R + 0.01) continue;

                const vx = Gx - cue.x, vz = Gz - cue.z, dCG = Math.hypot(vx, vz);
                if (dCG < 0.03) continue;
                const cosPhi = (vx * ux + vz * uz) / dCG;
                if (cosPhi < 0.22) continue;

                const others = objs;
                if (this._segBlocked(cue, { x: Gx, z: Gz }, others, [T], 2 * R - 0.008)) continue;
                if (this._segBlocked(T, { x: ax, z: az }, others, [T], 2 * R - 0.008)) continue;

                const geo = cosPhi - 0.10 * dTP - 0.045 * dCG + 0.25 * approach;
                out.push({
                    target: T, pocket: P, geo,
                    angle: Math.atan2(vz, -vx),
                    power: this._estimatePower(dCG, dTP, cosPhi)
                });
            }
        }
        // ---------- ضربات بالحاجز (Bank): الكرة ترتد من الحاجز وتدخل الجيب ----------
        if (this.cfg.banks && !legal) {
            const BXr = 2.2 - R, BZr = 1.15 - R;
            const rails = [
                { axis: 'z', v:  BZr }, { axis: 'z', v: -BZr },
                { axis: 'x', v:  BXr }, { axis: 'x', v: -BXr }
            ];
            for (const T of objs) {
                if (!legalFn(T)) continue;
                for (const P of pockets) {
                    const corner = Math.abs(P.x) > 1;
                    const pl = Math.hypot(P.x, P.z) || 1;
                    const sh = corner ? 0.09 : 0.04;
                    const ax = P.x - (P.x / pl) * sh, az = P.z - (P.z / pl) * sh;
                    for (const r of rails) {
                        // انعكاس نقطة الجيب على الحاجز
                        const rx = r.axis === 'x' ? 2 * r.v - ax : ax;
                        const rz = r.axis === 'z' ? 2 * r.v - az : az;
                        const tx = rx - T.x, tz = rz - T.z, dTot = Math.hypot(tx, tz);
                        if (dTot < 0.2) continue;
                        const ux = tx / dTot, uz = tz / dTot;
                        // نقطة الارتداد
                        const tt = r.axis === 'z' ? (r.v - T.z) / (rz - T.z) : (r.v - T.x) / (rx - T.x);
                        if (!(tt > 0.05 && tt < 0.95)) continue;
                        const bx = T.x + tx * tt, bz = T.z + tz * tt;
                        if (r.axis === 'z' && (Math.abs(bx) < 0.35 || Math.abs(bx) > 1.85)) continue;
                        if (r.axis === 'x' && Math.abs(bz) > 0.8) continue;
                        // اتجاه الدخول للجيب بعد الارتداد
                        const fx = ax - bx, fz = az - bz, fl = Math.hypot(fx, fz) || 1;
                        const nx = corner ? -Math.sign(P.x) / Math.SQRT2 : 0;
                        const nz = corner ? -Math.sign(P.z) / Math.SQRT2 : -Math.sign(P.z);
                        const approach = -((fx / fl) * nx + (fz / fl) * nz);
                        if (approach < (corner ? 0.3 : 0.55)) continue;

                        const Gx = T.x - ux * 2 * R, Gz = T.z - uz * 2 * R;
                        if (Math.abs(Gx) > 2.2 - R + 0.01 || Math.abs(Gz) > 1.15 - R + 0.01) continue;
                        const vx = Gx - cue.x, vz = Gz - cue.z, dCG = Math.hypot(vx, vz);
                        if (dCG < 0.03) continue;
                        const cosPhi = (vx * ux + vz * uz) / dCG;
                        if (cosPhi < 0.3) continue;
                        if (this._segBlocked(cue, { x: Gx, z: Gz }, objs, [T], 2 * R - 0.008)) continue;
                        if (this._segBlocked(T, { x: bx, z: bz }, objs, [T], 2 * R - 0.008)) continue;
                        if (this._segBlocked({ x: bx, z: bz }, { x: ax, z: az }, objs, [T], 2 * R - 0.008)) continue;

                        out.push({
                            target: T, pocket: P, bank: true,
                            geo: cosPhi - 0.10 * dTot - 0.045 * dCG + 0.2 * approach - 0.5,
                            angle: Math.atan2(vz, -vx),
                            power: clamp(this._estimatePower(dCG, dTot * 1.25, cosPhi), 0.4, 14)
                        });
                    }
                }
            }
        }

        out.sort((a, b) => b.geo - a.geo);
        return out.slice(0, limit);
    }
}
