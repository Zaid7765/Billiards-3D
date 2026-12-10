import * as THREE from 'three';

// خط الكسر (Head String): الكسر والبيضاء لازم تكون خلفه (جهة اليمين)
export const HEAD_STRING_X = 1.0;
// نقطة القدم (Foot Spot): رأس المثلث
export const FOOT_SPOT_X = -0.8;

// ---------------------------------------------------------------- أبعاد الطاولة (لازم تتطابق مع الفيزياء)
const BED_Y   = 0.61;    // سطح القماش (نفس tableY بالفيزياء)
const BODY_BOT = 0.20;   // أسفل هيكل الطاولة
const CAP_TOP = 0.83;    // أعلى سطح الخشب بالحواف
const CUSH_X  = 2.2;     // وجه الحاجز (الأطراف) على محور x
const CUSH_Z  = 1.15;    // وجه الحاجز (الطويلة) على محور z
const CUSH_D  = 0.2;     // سماكة الحاجز المطاطي
const OUT_X   = 2.7;     // نصف طول الإطار الخشبي الخارجي
const OUT_Z   = 1.62;    // نصف عرض الإطار الخشبي الخارجي
const HOLE_R  = 0.21;    // نصف قطر فتحة الجيب بالقماش
const CORNER_R = 0.26;   // نصف دائرة فم جيب الزاوية بالخشب
const SIDE_R   = 0.25;   // نصف دائرة فم الجيب الجانبي بالخشب

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
}

function mulberry32(a) {
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function tex(canvas, rx = 1, ry = 1) {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return t;
}

export class BilliardsTable {
    constructor(scene) {
        this.scene = scene;
        this.pockets = [];
        this.tableW = 4.8;
        this.tableL = 2.65;

        // مراكز الجيوب (نفس إحداثيات الفيزياء القديمة بالضبط)
        const px = this.tableW / 2 - 0.1;   // 2.3
        const pz = this.tableL / 2 - 0.1;   // 1.225
        this.pocketDefs = [
            { x:  px, z:  pz, r: CORNER_R, corner: true },
            { x: -px, z:  pz, r: CORNER_R, corner: true },
            { x:  px, z: -pz, r: CORNER_R, corner: true },
            { x: -px, z: -pz, r: CORNER_R, corner: true },
            { x: 0,   z:  pz + 0.05, r: SIDE_R, corner: false },
            { x: 0,   z: -pz - 0.05, r: SIDE_R, corner: false },
        ];

        this.makeMaterials();
        this.initTableBody();
        this.initCloth();
        this.initRails();
        this.initPockets();
    }

    // ------------------------------------------------------------ خامات
    makeMaterials() {
        this.clothTex  = tex(this.createClothTexture());
        this.woodTex   = tex(this.createWoodTexture(0));
        this.woodTex2  = tex(this.createWoodTexture(1));
        const leather  = this.createLeatherTexture();
        this.leatherTex  = tex(leather.color, 3, 3);
        this.leatherBump = tex(leather.bump, 3, 3);

        this.clothMat = new THREE.MeshStandardMaterial({
            color: 0xffffff, map: this.clothTex, roughness: 0.96, metalness: 0.0
        });
        this.cushionMat = new THREE.MeshStandardMaterial({
            color: 0xc4dccb, map: this.clothTex, roughness: 0.97, metalness: 0.0,
            side: THREE.DoubleSide
        });
        this.woodMat = new THREE.MeshPhysicalMaterial({
            color: 0xffffff, map: this.woodTex, roughness: 0.38, metalness: 0.04,
            clearcoat: 0.85, clearcoatRoughness: 0.18
        });
        this.darkWoodMat = new THREE.MeshPhysicalMaterial({
            color: 0xd0c0b4, map: this.woodTex2, roughness: 0.45, metalness: 0.03,
            clearcoat: 0.6, clearcoatRoughness: 0.28
        });
        this.leatherMat = new THREE.MeshStandardMaterial({
            color: 0xffffff, map: this.leatherTex, bumpMap: this.leatherBump, bumpScale: 1.2,
            roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide
        });
        // داخل الجيب: أسود مطفي (جلد أسود غامق)
        this.pocketInnerMat = new THREE.MeshStandardMaterial({
            color: 0x050505, bumpMap: this.leatherBump, bumpScale: 0.6,
            roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide
        });
        this.brassMat = new THREE.MeshPhysicalMaterial({
            color: 0xd4af37, metalness: 0.95, roughness: 0.22, clearcoat: 0.5
        });
        this.pearlMat = new THREE.MeshStandardMaterial({
            color: 0xf4efe2, roughness: 0.25, metalness: 0.3,
            emissive: 0x6d6a60, emissiveIntensity: 0.35
        });
    }

    createClothTexture() {
        const S = 1024, c = makeCanvas(S, S), g = c.getContext('2d'), r = mulberry32(11);
        g.fillStyle = '#0e6a36'; g.fillRect(0, 0, S, S);
        // نسيج الجوخ: ألياف خفيفة
        const img = g.getImageData(0, 0, S, S), d = img.data;
        for (let i = 0; i < d.length; i += 4) {
            const n = (r() - 0.5) * 26;
            d[i] += n * 0.5; d[i + 1] += n; d[i + 2] += n * 0.6;
        }
        g.putImageData(img, 0, 0);
        g.globalAlpha = 0.07;
        for (let y = 0; y < S; y += 2) { g.fillStyle = y % 4 ? '#000' : '#9fe6b4'; g.fillRect(0, y, S, 1); }
        for (let x = 0; x < S; x += 2) { g.fillStyle = x % 4 ? '#000' : '#9fe6b4'; g.fillRect(x, 0, 1, S); }
        g.globalAlpha = 1;
        return c;
    }

    createWoodTexture(variant) {
        const W = 1024, H = 1024, c = makeCanvas(W, H), g = c.getContext('2d'), r = mulberry32(31 + variant * 9);
        const base = variant ? ['#2a150a', '#3a1f10'] : ['#3e1f0f', '#59301a'];
        const bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, base[0]); bg.addColorStop(0.5, base[1]); bg.addColorStop(1, base[0]);
        g.fillStyle = bg; g.fillRect(0, 0, W, H);
        // عروق الخشب (ممتدة بمحور x)
        for (let i = 0; i < 260; i++) {
            const y = r() * H, amp = 2 + r() * 10, f = 0.004 + r() * 0.01, ph = r() * 6.28;
            g.strokeStyle = r() > 0.45 ? `rgba(18,8,3,${0.10 + r() * 0.2})` : `rgba(210,140,80,${0.04 + r() * 0.09})`;
            g.lineWidth = 0.6 + r() * 2.2;
            g.beginPath();
            for (let x = 0; x <= W; x += 16) {
                const yy = y + Math.sin(x * f + ph) * amp;
                x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
            }
            g.stroke();
        }
        return c;
    }

    createLeatherTexture() {
        const S = 256, color = makeCanvas(S, S), bump = makeCanvas(S, S);
        const g = color.getContext('2d'), b = bump.getContext('2d'), r = mulberry32(5);
        g.fillStyle = '#3b1d0e'; g.fillRect(0, 0, S, S);
        b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
        for (let i = 0; i < 1800; i++) {
            const x = r() * S, y = r() * S, s = 2 + r() * 5;
            g.fillStyle = `rgba(${r() > 0.5 ? '10,3,0' : '110,60,30'},${0.12 + r() * 0.18})`;
            g.beginPath(); g.arc(x, y, s, 0, 6.28); g.fill();
            b.fillStyle = r() > 0.5 ? 'rgba(40,40,40,0.5)' : 'rgba(200,200,200,0.45)';
            b.beginPath(); b.arc(x, y, s, 0, 6.28); b.fill();
        }
        return { color, bump };
    }

    initFloor() {
        const floorGeo = new THREE.PlaneGeometry(30, 30);
        const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.8, metalness: 0.1 });
        const floor = new THREE.Mesh(floorGeo, floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -1.2;
        floor.receiveShadow = true;
        this.scene.add(floor);
    }

    // ------------------------------------------------------------ أدوات هندسية
    _roundedRect(hx, hy, rad) {
        const s = new THREE.Shape();
        s.moveTo(-hx + rad, -hy);
        s.lineTo(hx - rad, -hy);   s.quadraticCurveTo(hx, -hy, hx, -hy + rad);
        s.lineTo(hx, hy - rad);    s.quadraticCurveTo(hx, hy, hx - rad, hy);
        s.lineTo(-hx + rad, hy);   s.quadraticCurveTo(-hx, hy, -hx, hy - rad);
        s.lineTo(-hx, -hy + rad);  s.quadraticCurveTo(-hx, -hy, -hx + rad, -hy);
        return s;
    }

    _circleHoles(shape, radius) {
        this.pocketDefs.forEach(p => {
            const h = new THREE.Path();
            h.absarc(p.x, p.z, radius, 0, Math.PI * 2, true);
            shape.holes.push(h);
        });
    }

    /** مجموعة (مستطيل ∪ دوائر الجيوب) = فتحة اللعب في الخشب، فيها أنصاف دوائر عند الجيوب */
    _openingPoints() {
        const RX = CUSH_X + CUSH_D, RZ = CUSH_Z + CUSH_D;
        const N = 2000, pts = [];
        for (let i = 0; i < N; i++) {
            const a = (i / N) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
            let t = Math.min(Math.abs(dx) > 1e-9 ? RX / Math.abs(dx) : 1e9,
                             Math.abs(dy) > 1e-9 ? RZ / Math.abs(dy) : 1e9);
            this.pocketDefs.forEach(p => {
                const b = dx * p.x + dy * p.z;
                const disc = b * b - (p.x * p.x + p.z * p.z) + p.r * p.r;
                if (disc > 0) { const t2 = b + Math.sqrt(disc); if (t2 > t) t = t2; }
            });
            pts.push(new THREE.Vector2(dx * t, dy * t));
        }
        return pts;
    }

    // ------------------------------------------------------------ هيكل الطاولة + الأرجل
    initTableBody() {
        // الجسم الخشبي (تحت القماش) مع فتحات الجيوب
        const bodyShape = this._roundedRect(OUT_X, OUT_Z, 0.14);
        this._circleHoles(bodyShape, HOLE_R);
        const bodyH = BED_Y - 0.005 - BODY_BOT;
        const body = new THREE.Mesh(
            new THREE.ExtrudeGeometry(bodyShape, { depth: bodyH, bevelEnabled: false, curveSegments: 24 }),
            this.darkWoodMat
        );
        body.rotation.x = -Math.PI / 2;
        body.position.y = BODY_BOT;
        body.castShadow = true; body.receiveShadow = true;
        this.scene.add(body);

        // كورنيش سفلي (زخرفة تحت الحواف)
        const moldShape = this._roundedRect(OUT_X + 0.07, OUT_Z + 0.07, 0.16);
        this._circleHoles(moldShape, HOLE_R);
        const mold = new THREE.Mesh(
            new THREE.ExtrudeGeometry(moldShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 24 }),
            this.woodMat
        );
        mold.rotation.x = -Math.PI / 2;
        mold.position.y = BODY_BOT + 0.07;
        mold.castShadow = true;
        this.scene.add(mold);

        // خط نحاسي مطعّم على جوانب الهيكل
        const inl = 0.012, iy = 0.43;
        [[0, OUT_Z + 0.002, OUT_X * 2 - 0.4, inl], [0, -OUT_Z - 0.002, OUT_X * 2 - 0.4, inl]].forEach(([x, z, w, d]) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, d), this.brassMat);
            m.position.set(x, iy, z); this.scene.add(m);
        });
        [[OUT_X + 0.002, 0], [-OUT_X - 0.002, 0]].forEach(([x, z]) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(inl, 0.018, OUT_Z * 2 - 0.4), this.brassMat);
            m.position.set(x, iy, z); this.scene.add(m);
        });

        // أرجل مخرّطة (Lathe) بشكل كلاسيكي
        const prof = [
            [0.00, -1.20], [0.34, -1.20], [0.34, -1.16], [0.27, -1.12], [0.20, -1.06],
            [0.16, -0.95], [0.15, -0.80], [0.22, -0.66], [0.26, -0.55], [0.22, -0.44],
            [0.15, -0.34], [0.14, -0.20], [0.19, -0.08], [0.23, 0.02], [0.30, 0.08],
            [0.30, 0.18], [0.00, 0.20]
        ].map(([r, y]) => new THREE.Vector2(r, y));
        const legGeo = new THREE.LatheGeometry(prof, 40);
        [[-2.12, 1.1], [2.12, 1.1], [-2.12, -1.1], [2.12, -1.1]].forEach(([x, z]) => {
            const leg = new THREE.Mesh(legGeo, this.woodMat);
            leg.position.set(x, 0, z);
            leg.castShadow = true; leg.receiveShadow = true;
            this.scene.add(leg);
        });
    }

    // ------------------------------------------------------------ القماش
    initCloth() {
        const shape = new THREE.Shape();
        const hx = 2.62, hy = 1.55;
        shape.moveTo(-hx, -hy); shape.lineTo(hx, -hy); shape.lineTo(hx, hy); shape.lineTo(-hx, hy); shape.closePath();
        this._circleHoles(shape, HOLE_R);
        const cloth = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), this.clothMat);
        cloth.rotation.x = -Math.PI / 2;
        cloth.position.y = BED_Y;
        cloth.receiveShadow = true;
        this.scene.add(cloth);

        this.initMarkings();
    }

    /** خط الكسر الأبيض + نقطة الكسر + نقطة القدم (متل الطاولات الحقيقية) */
    initMarkings() {
        const clothTop = BED_Y + 0.0015;
        const markMat = new THREE.MeshBasicMaterial({
            color: 0xffffff, transparent: true, opacity: 0.8,
            polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
        });
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 2.3), markMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(HEAD_STRING_X, clothTop, 0);
        this.scene.add(line);

        [HEAD_STRING_X, FOOT_SPOT_X].forEach(x => {
            const dot = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), markMat);
            dot.rotation.x = -Math.PI / 2;
            dot.position.set(x, clothTop + 0.0005, 0);
            this.scene.add(dot);
        });
    }

    // ------------------------------------------------------------ الحواف: حاجز مطاطي + إطار خشبي بأنصاف دوائر
    /** حاجز مطاطي بمقطع حقيقي (وجه مائل + أنف) وأطراف مائلة عند الجيوب */
    _cushion(axis, side, a, b, kA, kB) {
        const face = axis === 'x' ? CUSH_Z : CUSH_X;
        const prof = [[-0.02, BED_Y], [0, BED_Y + 0.152], [0.05, BED_Y + 0.19], [CUSH_D, BED_Y + 0.19], [CUSH_D, BED_Y]];
        const P = (s, d, y) => axis === 'x'
            ? new THREE.Vector3(s, y, side * (face + d))
            : new THREE.Vector3(side * (face + d), y, s);
        const verts = [], uvs = [];
        const push = (p) => { verts.push(p.x, p.y, p.z); uvs.push(p.x + p.z, p.y * 2); };
        const quad = (p1, p2, p3, p4) => { [p1, p2, p3, p1, p3, p4].forEach(push); };
        const n = prof.length;
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n, [d1, y1] = prof[i], [d2, y2] = prof[j];
            const A1 = P(a - kA * Math.max(d1, 0), d1, y1), B1 = P(b + kB * Math.max(d1, 0), d1, y1);
            const A2 = P(a - kA * Math.max(d2, 0), d2, y2), B2 = P(b + kB * Math.max(d2, 0), d2, y2);
            quad(A1, B1, B2, A2);
        }
        // غطاءان للأطراف
        [[a, -kA], [b, kB]].forEach(([s0, k]) => {
            const ring = prof.map(([d, y]) => P(s0 + k * Math.max(d, 0), d, y));
            for (let i = 1; i < n - 1; i++) [ring[0], ring[i], ring[i + 1]].forEach(push);
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.computeVertexNormals();
        const m = new THREE.Mesh(geo, this.cushionMat);
        m.receiveShadow = true; m.castShadow = true;
        this.scene.add(m);
    }

    initRails() {
        // الحواجز المطاطية: نفس مواقع الفيزياء بالضبط
        const kc = 0.2;                            // ميلان طرف الحاجز عند جيب الزاوية
        this._cushion('x',  1, 0.235, 1.975, 0, kc);
        this._cushion('x',  1, -1.975, -0.235, kc, 0);
        this._cushion('x', -1, 0.235, 1.975, 0, kc);
        this._cushion('x', -1, -1.975, -0.235, kc, 0);
        this._cushion('z',  1, -0.95, 0.95, kc, kc);
        this._cushion('z', -1, -0.95, 0.95, kc, kc);

        // الإطار الخشبي العلوي: حفرة اللعب + أنصاف دوائر عند الجيوب
        const outer = this._roundedRect(OUT_X, OUT_Z, 0.14);
        outer.holes.push(new THREE.Path(this._openingPoints()));
        const bt = 0.012;
        const cap = new THREE.Mesh(
            new THREE.ExtrudeGeometry(outer, {
                depth: (CAP_TOP - BED_Y) - 2 * bt, curveSegments: 24,
                bevelEnabled: true, bevelThickness: bt, bevelSize: bt, bevelSegments: 3
            }),
            this.woodMat
        );
        cap.rotation.x = -Math.PI / 2;
        cap.position.y = BED_Y + bt;
        cap.castShadow = true; cap.receiveShadow = true;
        this.scene.add(cap);

        // شرائح لؤلؤية (Diamonds) على الحواف
        const dGeo = new THREE.BoxGeometry(0.06, 0.006, 0.06);
        const addDiamond = (x, z) => {
            const m = new THREE.Mesh(dGeo, this.pearlMat);
            m.position.set(x, CAP_TOP + 0.002, z);
            m.rotation.y = Math.PI / 4;
            this.scene.add(m);
        };
        const zc = CUSH_Z + CUSH_D + (OUT_Z - CUSH_Z - CUSH_D) / 2;
        const xc = CUSH_X + CUSH_D + (OUT_X - CUSH_X - CUSH_D) / 2;
        [0.575, 1.15, 1.725].forEach(x => [1, -1].forEach(sx => [1, -1].forEach(sz => addDiamond(sx * x, sz * zc))));
        [0, 0.6125, -0.6125].forEach(z => [1, -1].forEach(sx => addDiamond(sx * xc, z)));
    }

    // ------------------------------------------------------------ الجيوب: أنصاف دوائر + جلد
    initPockets() {
        const RX = CUSH_X + CUSH_D, RZ = CUSH_Z + CUSH_D;
        const inRect = (x, z) => Math.abs(x) <= RX + 1e-4 && Math.abs(z) <= RZ + 1e-4;

        this.pocketDefs.forEach(p => {
            // كيس جلدي (Lathe) تحت الفتحة
            const prof = [
                [HOLE_R - 0.005, BED_Y - 0.002], [HOLE_R - 0.005, 0.52], [0.215, 0.44],
                [0.195, 0.36], [0.15, 0.29], [0.09, 0.245], [0.0, 0.235]
            ].map(([r, y]) => new THREE.Vector2(r, y));
            const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), this.pocketInnerMat);
            cup.position.set(p.x, 0, p.z);
            cup.receiveShadow = false;
            this.scene.add(cup);

            // حلقة جلدية على حافة الفتحة (القوس الخارجي فقط)
            const arc = [];
            const a0 = Math.atan2(-p.z, -p.x);
            for (let i = 0; i <= 360; i++) {
                const a = a0 + (i / 360) * Math.PI * 2;
                const x = p.x + Math.cos(a) * (p.r - 0.004), z = p.z + Math.sin(a) * (p.r - 0.004);
                if (!inRect(x, z)) arc.push(new THREE.Vector3(x, CAP_TOP - 0.012, z));
            }
            // بطانة سوداء على جدار فتحة الخشب + حافة سوداء، حتى ما يبين خشب جوا الجيب
            const lin = [], ang = [];
            for (let i = 0; i <= 360; i++) {
                const a = a0 + (i / 360) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
                const x = p.x + c * (p.r - 0.004), z = p.z + sn * (p.r - 0.004);
                if (!inRect(x, z)) ang.push(a);
            }
            if (ang.length > 2) {
                const v = [];
                const P = (r, y, a) => v.push(p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r);
                for (let i = 0; i < ang.length - 1; i++) {
                    const A = ang[i], B = ang[i + 1], R = p.r - 0.006;
                    // جدار عامودي
                    P(R, BED_Y, A); P(R, CAP_TOP - 0.01, A); P(R, CAP_TOP - 0.01, B);
                    P(R, BED_Y, A); P(R, CAP_TOP - 0.01, B); P(R, BED_Y, B);
                    // حافة أرضية بين فتحة القماش وجدار الخشب
                    P(HOLE_R - 0.004, BED_Y + 0.003, A); P(R, BED_Y + 0.003, A); P(R, BED_Y + 0.003, B);
                    P(HOLE_R - 0.004, BED_Y + 0.003, A); P(R, BED_Y + 0.003, B); P(HOLE_R - 0.004, BED_Y + 0.003, B);
                }
                const lg = new THREE.BufferGeometry();
                lg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
                lg.computeVertexNormals();
                this.scene.add(new THREE.Mesh(lg, this.pocketInnerMat));
            }

            if (arc.length > 4) {
                const curve = new THREE.CatmullRomCurve3(arc);
                const lip = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.02, 10, false), this.leatherMat);
                lip.castShadow = true;
                this.scene.add(lip);
                // خيط نحاسي رفيع جنب الحلقة الجلدية
                const brass = new THREE.Mesh(
                    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc.map(v => new THREE.Vector3(v.x, CAP_TOP + 0.004, v.z))), 160, 0.005, 6, false),
                    this.brassMat);
                this.scene.add(brass);
            }

            this.pockets.push(new THREE.Vector3(p.x, 0.58, p.z));
        });
    }

    getPockets() {
        return this.pockets;
    }

    getTableDimensions() {
        return {
            width: this.tableW,
            length: this.tableL,
            boundX: 2.25,
            boundZ: 1.18
        };
    }
}
