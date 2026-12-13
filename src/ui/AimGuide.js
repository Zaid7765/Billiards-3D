import * as THREE from 'three';

/**
 * خط التصويب الأبيض (Ghost Ball) — متل ألعاب البلياردو الحقيقية:
 *  - خط أبيض من البيضاء لنقطة الاصطدام
 *  - دائرة شبحية (مكان البيضاء لحظة اللمس)
 *  - حلقة حول الكرة المستهدفة + خط مسارها بعد الضربة
 *  - خط انحراف البيضاء بعد الاصطدام
 *  - إذا ما في كرة بالطريق: الخط يوصل للحاجز ويرتد
 *  الحلقة بتصير حمراء إذا الكرة المستهدفة تعتبر خطأ (كرة الخصم / السوداء بدري).
 */
const Y = 0.6135;   // فوق قماش الطاولة بقليل

export class AimGuide {
    constructor(scene, ballManager, cueController) {
        this.ballManager = ballManager;
        this.cue         = cueController;
        this.cueBall     = ballManager.getCueBall();
        this.R           = this.cueBall.radius;

        // حدود مركز الكرة (الحاجز الداخلي − نصف القطر)
        this.BX = 2.20 - this.R;
        this.BZ = 1.15 - this.R;

        this.isLegalTarget = null;   // (ball) => bool — يضبطها GameManager

        this.group = new THREE.Group();
        this.group.visible = false;
        scene.add(this.group);

        const mat = (opacity, color = 0x000000) => new THREE.MeshBasicMaterial({
            color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide,
            polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
        });

        const strip = (opacity) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat(opacity));
            m.rotation.order = 'YXZ';
            m.rotation.x = -Math.PI / 2;
            m.renderOrder = 6;
            this.group.add(m);
            return m;
        };
        const ring = (inner, outer, opacity) => {
            const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 64), mat(opacity));
            m.rotation.x = -Math.PI / 2;
            m.renderOrder = 7;
            this.group.add(m);
            return m;
        };

        this.cueLine    = strip(0.95);
        this.objLine    = strip(0.85);
        this.deflLine   = strip(0.7);
        this.bounceLine = strip(0.6);

        this.ghostRing  = ring(this.R - 0.012, this.R, 0.95);
        this.ghostFill  = new THREE.Mesh(new THREE.CircleGeometry(this.R, 48), mat(0.14));
        this.ghostFill.rotation.x = -Math.PI / 2;
        this.ghostFill.renderOrder = 6;
        this.group.add(this.ghostFill);

        this.targetRing = ring(this.R + 0.012, this.R + 0.03, 0.95);
    }

    // ---------------- أدوات هندسية ----------------
    _setStrip(mesh, ax, az, bx, bz, width) {
        const dx = bx - ax, dz = bz - az;
        const len = Math.hypot(dx, dz);
        if (len < 1e-4) { mesh.visible = false; return; }
        mesh.visible = true;
        mesh.position.set((ax + bx) / 2, Y, (az + bz) / 2);
        mesh.rotation.y = Math.atan2(-dz, dx);
        mesh.scale.set(len, width, 1);
    }

    _place(mesh, x, z, dy = 0) {
        mesh.visible = true;
        mesh.position.set(x, Y + dy, z);
    }

    /** أقرب كرة على المسار (مجموع أنصاف الأقطار sumR) */
    _castBalls(o, d, ignore, sumR) {
        let best = null;
        const s2 = sumR * sumR;
        this.ballManager.getBalls().forEach(b => {
            if (b.inPocket || ignore.includes(b)) return;
            const wx = b.mesh.position.x - o.x, wz = b.mesh.position.z - o.z;
            const t  = wx * d.x + wz * d.z;
            if (t <= 0) return;
            const perp2 = wx * wx + wz * wz - t * t;
            if (perp2 >= s2) return;
            const th = t - Math.sqrt(s2 - perp2);
            if (th < 0) return;
            if (!best || th < best.t) best = { t: th, ball: b };
        });
        return best;
    }

    /** المسافة لحد الحاجز (حدود مركز الكرة) */
    _castRail(o, d) {
        let tx = Infinity, tz = Infinity;
        if (d.x > 1e-6)       tx = (this.BX - o.x) / d.x;
        else if (d.x < -1e-6) tx = (-this.BX - o.x) / d.x;
        if (d.z > 1e-6)       tz = (this.BZ - o.z) / d.z;
        else if (d.z < -1e-6) tz = (-this.BZ - o.z) / d.z;
        tx = tx < 0 ? 0 : tx;
        tz = tz < 0 ? 0 : tz;
        return tx < tz ? { t: tx, axis: 'x' } : { t: tz, axis: 'z' };
    }

    hide() {
        this.group.visible = false;
    }

    // ---------------- التحديث كل فريم ----------------
    update() {
        const cb = this.cueBall;
        if (!this.cue.isAiming() || this.cue.humanLocked || cb.velocity.length() > 0.05 || cb.inPocket) {
            this.hide();
            return;
        }
        this.group.visible = true;

        const R   = this.R;
        const ang = this.cue.getCueAngle();
        const d   = { x: -Math.cos(ang), z: Math.sin(ang) };
        const o   = { x: cb.mesh.position.x, z: cb.mesh.position.z };

        [this.objLine, this.deflLine, this.bounceLine, this.targetRing].forEach(m => (m.visible = false));

        const ballHit = this._castBalls(o, d, [cb], 2 * R);
        const rail    = this._castRail(o, d);

        if (ballHit && ballHit.t <= rail.t) {
            // ---------- في كرة على المسار ----------
            const G = { x: o.x + d.x * ballHit.t, z: o.z + d.z * ballHit.t };   // مركز البيضاء لحظة اللمس
            const T = ballHit.ball.mesh.position;
            let nx = T.x - G.x, nz = T.z - G.z;
            const nl = Math.hypot(nx, nz) || 1;
            nx /= nl; nz /= nl;                                                 // اتجاه الكرة المستهدفة

            this._setStrip(this.cueLine, o.x, o.z, G.x, G.z, 0.024);
            this._place(this.ghostRing, G.x, G.z);
            this._place(this.ghostFill, G.x, G.z, -0.0002);

            // حلقة حول الكرة المستهدفة (حمراء إذا ضربها = خطأ)
            this._place(this.targetRing, T.x, T.z);
            const legal = this.isLegalTarget ? this.isLegalTarget(ballHit.ball) : true;
            this.targetRing.material.color.setHex(legal ? 0x000000 : 0xff2222);
            this.ghostRing.material.color.setHex(legal ? 0x000000 : 0xff4444);

            // مسار الكرة المستهدفة بعد الضربة
            const od   = { x: nx, z: nz };
            const oo   = { x: T.x, z: T.z };
            const nextBall = this._castBalls(oo, od, [cb, ballHit.ball], 2 * R);
            const nextRail = this._castRail(oo, od);
            let objLen = Math.min(nextRail.t, 6);
            if (nextBall) objLen = Math.min(objLen, nextBall.t);
            this._setStrip(this.objLine, oo.x, oo.z, oo.x + od.x * objLen, oo.z + od.z * objLen, 0.02);

            // انحراف البيضاء بعد الاصطدام (المماس)
            const dot = d.x * nx + d.z * nz;
            let tx = d.x - dot * nx, tz = d.z - dot * nz;
            const m = Math.hypot(tx, tz);
            if (m > 0.08) {
                tx /= m; tz /= m;
                const dr = this._castRail(G, { x: tx, z: tz });
                const len = Math.min(0.9 + 1.6 * m, dr.t);
                this._setStrip(this.deflLine, G.x, G.z, G.x + tx * len, G.z + tz * len, 0.016);
            }
        } else {
            // ---------- ما في كرة: الخط للحاجز ثم يرتد ----------
            const Q = { x: o.x + d.x * rail.t, z: o.z + d.z * rail.t };
            this._setStrip(this.cueLine, o.x, o.z, Q.x, Q.z, 0.024);
            this._place(this.ghostRing, Q.x, Q.z);
            this._place(this.ghostFill, Q.x, Q.z, -0.0002);
            this.ghostRing.material.color.setHex(0x000000);

            const rd = rail.axis === 'x' ? { x: -d.x, z: d.z } : { x: d.x, z: -d.z };
            const eps = 0.002;
            const Q2 = { x: Q.x + rd.x * eps, z: Q.z + rd.z * eps };
            const rb = this._castBalls(Q, rd, [cb], 2 * R);
            const rr = this._castRail(Q2, rd);
            let bl = Math.min(2.6, rr.t);
            if (rb) bl = Math.min(bl, rb.t);
            this._setStrip(this.bounceLine, Q.x, Q.z, Q.x + rd.x * bl, Q.z + rd.z * bl, 0.016);
        }
    }
}
