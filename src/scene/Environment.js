import * as THREE from 'three';

/**
 * بيئة اللعبة: صالة بلياردو كلاسيكية هادئة
 * - أرضية باركيه + سجادة تحت الطاولة
 * - جدران بورق حائط عنابي وألواح خشبية سفلية
 * - سقف بعوارض خشبية (الضوء الرئيسي للطاولة بدون أي جسم يحجب الرؤية)
 * - لوحات، رف عصي، نوافذ ليلية مع ستائر، كنبة جلدية، نباتات، مصابيح أرضية
 * كل الخامات مولّدة بالكود (ما في ملفات صور خارجية).
 */

const FLOOR_Y = -1.2;
const RW = 15;          // نصف عرض الغرفة (x)
const RD = 11.5;        // نصف عمق الغرفة (z)
const CEIL_Y = 8.6;
const WAINSCOT_TOP = 2.0;
const LAMP_Y = 5.0;

// ---------------------------------------------------------------- أدوات
function mulberry32(a) {
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
}

function canvasTex(c, rx = 1, ry = 1) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return t;
}

function box(w, h, d, mat, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (parent) parent.add(m);
    return m;
}

function cyl(rt, rb, h, mat, x, y, z, parent, seg = 20) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    if (parent) parent.add(m);
    return m;
}

// ---------------------------------------------------------------- خامات (Canvas)
function parquetCanvas(seedNum = 7, tint = 1) {
    const c = makeCanvas(1024, 1024), g = c.getContext('2d'), r = mulberry32(seedNum);
    g.fillStyle = '#1f130b'; g.fillRect(0, 0, 1024, 1024);
    const pw = 64, pl = 256;
    for (let row = 0; row < 16; row++) {
        const off = ((row * 3) % 4) * 64;
        const colors = [0, 1, 2, 3].map(() => 22 + r() * 16);
        for (let k = -1; k <= 4; k++) {
            const x = off + k * pl, y = row * pw;
            const L = colors[((k % 4) + 4) % 4] * tint;
            g.fillStyle = `hsl(${22 + r() * 6}, 46%, ${L}%)`;
            g.fillRect(x + 1.5, y + 1.5, pl - 3, pw - 3);
            for (let i = 0; i < 16; i++) {
                const gy = y + 3 + r() * (pw - 6);
                g.strokeStyle = r() > 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,210,160,0.05)';
                g.lineWidth = 1;
                g.beginPath(); g.moveTo(x + 2, gy);
                g.bezierCurveTo(x + pl * 0.3, gy + (r() - 0.5) * 4, x + pl * 0.7, gy + (r() - 0.5) * 4, x + pl - 2, gy);
                g.stroke();
            }
        }
    }
    return c;
}

function wallpaperCanvas() {
    const c = makeCanvas(512, 512), g = c.getContext('2d'), r = mulberry32(11);
    g.fillStyle = '#3b1420'; g.fillRect(0, 0, 512, 512);
    // نسيج
    for (let i = 0; i < 5000; i++) {
        g.fillStyle = `rgba(255,255,255,${r() * 0.025})`;
        g.fillRect(r() * 512, r() * 512, 1.5, 1.5);
    }
    // شبكة معينات
    g.strokeStyle = 'rgba(230,190,120,0.13)'; g.lineWidth = 2;
    const s = 128;
    for (let i = -4; i <= 8; i++) {
        g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s + 512, 512); g.stroke();
        g.beginPath(); g.moveTo(i * s, 512); g.lineTo(i * s + 512, 0); g.stroke();
    }
    // زخارف عند التقاطعات
    const orn = (x, y) => {
        g.fillStyle = 'rgba(230,190,120,0.22)';
        g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
        for (let a = 0; a < 4; a++) {
            g.save(); g.translate(x, y); g.rotate(a * Math.PI / 2);
            g.beginPath(); g.ellipse(0, -15, 4.5, 11, 0, 0, Math.PI * 2); g.fill();
            g.restore();
        }
    };
    for (let ix = 0; ix <= 4; ix++) for (let iy = 0; iy <= 4; iy++) {
        orn(ix * s, iy * s);
        orn(ix * s + s / 2, iy * s + s / 2);
    }
    return c;
}

function panelCanvas() {
    const c = makeCanvas(400, 512), g = c.getContext('2d'), r = mulberry32(5);
    g.fillStyle = '#2a170d'; g.fillRect(0, 0, 400, 512);
    for (let i = 0; i < 90; i++) {
        g.strokeStyle = `rgba(${r() > 0.5 ? '0,0,0' : '255,200,150'},${0.04 + r() * 0.05})`;
        const x = r() * 400;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 12, 512); g.stroke();
    }
    // لوح بارز
    const m = 34;
    g.fillStyle = '#34200f'; g.fillRect(m, m, 400 - 2 * m, 512 - 2 * m);
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(255,215,170,0.16)';   // إضاءة علوية/يسرى
    g.beginPath(); g.moveTo(m, 512 - m); g.lineTo(m, m); g.lineTo(400 - m, m); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.55)';          // ظل سفلي/يمني
    g.beginPath(); g.moveTo(400 - m, m); g.lineTo(400 - m, 512 - m); g.lineTo(m, 512 - m); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3; g.strokeRect(m + 22, m + 22, 400 - 2 * m - 44, 512 - 2 * m - 44);
    return c;
}

function rugCanvas() {
    const W = 1024, H = 704, c = makeCanvas(W, H), g = c.getContext('2d'), r = mulberry32(21);
    g.fillStyle = '#5b1622'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) {
        g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.05})`;
        g.fillRect(r() * W, r() * H, 2, 2);
    }
    const frame = (inset, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.strokeRect(inset, inset, W - 2 * inset, H - 2 * inset); };
    frame(18, 10, '#d8b56a');
    frame(46, 40, '#1b2748');
    frame(74, 5, '#d8b56a');
    frame(94, 3, '#d8b56a');
    // حقل مركزي: معينات
    g.save(); g.beginPath(); g.rect(110, 110, W - 220, H - 220); g.clip();
    g.strokeStyle = 'rgba(216,181,106,0.35)'; g.lineWidth = 3;
    for (let i = -10; i < 20; i++) {
        g.beginPath(); g.moveTo(i * 90, 0); g.lineTo(i * 90 + H, H); g.stroke();
        g.beginPath(); g.moveTo(i * 90, H); g.lineTo(i * 90 + H, 0); g.stroke();
    }
    g.restore();
    // ميدالية مركزية
    g.fillStyle = '#1b2748'; g.beginPath(); g.ellipse(W / 2, H / 2, 250, 150, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#d8b56a'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#5b1622'; g.beginPath(); g.ellipse(W / 2, H / 2, 190, 100, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#d8b56a'; g.lineWidth = 3; g.stroke();
    // زخارف الأركان
    [[150, 150], [W - 150, 150], [150, H - 150], [W - 150, H - 150]].forEach(([x, y]) => {
        g.fillStyle = '#d8b56a';
        g.beginPath(); g.arc(x, y, 16, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1b2748'; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill();
    });
    return c;
}

function artCanvas(kind) {
    const W = 512, H = 384, c = makeCanvas(W, H), g = c.getContext('2d'), r = mulberry32(kind * 13 + 3);
    if (kind === 0) {            // غروب جبال
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#2b2a5c'); sky.addColorStop(0.5, '#c4566a'); sky.addColorStop(0.75, '#f2a35e'); sky.addColorStop(1, '#f7d48a');
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(340, 230, 44, 0, Math.PI * 2); g.fill();
        [['#4a3050', 250, 70], ['#2f2142', 290, 55], ['#1a1329', 330, 40]].forEach(([col, base, amp]) => {
            g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
            for (let x = 0; x <= W; x += 16) g.lineTo(x, base - Math.abs(Math.sin(x * 0.013 + amp)) * amp - r() * 8);
            g.lineTo(W, H); g.closePath(); g.fill();
        });
    } else if (kind === 1) {     // تجريدي
        g.fillStyle = '#ece0c8'; g.fillRect(0, 0, W, H);
        const cols = ['#b5412f', '#1d3f5c', '#d9a441', '#2f6b57', '#222'];
        for (let i = 0; i < 14; i++) {
            g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.75;
            g.beginPath(); g.arc(r() * W, r() * H, 20 + r() * 70, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1; g.strokeStyle = '#222'; g.lineWidth = 3;
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(r() * W, 0); g.lineTo(r() * W, H); g.stroke(); }
    } else {                     // بحر
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#9ec5d8'); sky.addColorStop(0.5, '#f4e3c3'); sky.addColorStop(0.5, '#2f6a86'); sky.addColorStop(1, '#10324a');
        g.fillStyle = sky; g.fillRect(0, 0, W, H);
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
        for (let i = 0; i < 40; i++) {
            const y = H / 2 + 10 + r() * (H / 2 - 20), x = r() * W;
            g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 5, x + 40, y); g.stroke();
        }
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(250, 150); g.lineTo(250, 240); g.lineTo(310, 240); g.closePath(); g.fill();
        g.fillStyle = '#ddd'; g.beginPath(); g.moveTo(240, 150); g.lineTo(240, 240); g.lineTo(190, 240); g.closePath(); g.fill();
    }
    return c;
}

// نجمة ثمانية (زخرفة إسلامية)
function plaqueStar(g, x, y, R, r, fill) {
    g.beginPath();
    for (let i = 0; i < 16; i++) {
        const a = (Math.PI / 8) * i - Math.PI / 2, rad = i % 2 === 0 ? R : r;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
        i === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.closePath(); g.fillStyle = fill; g.fill();
}

// زخرفة زاوية (أرابيسك بسيط): أقواس متداخلة + نجمة
function plaqueCorner(g, x, y, sx, sy, gold) {
    g.save();
    g.translate(x, y); g.scale(sx, sy);
    g.strokeStyle = gold; g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, 70, 0, Math.PI / 2); g.stroke();
    g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, 52, 0, Math.PI / 2); g.stroke();
    g.beginPath(); g.arc(0, 0, 34, 0, Math.PI / 2); g.stroke();
    // أوراق صغيرة على القوس
    [0.25, 0.8, 1.35].forEach(a => {
        g.beginPath(); g.ellipse(Math.cos(a) * 61, Math.sin(a) * 61, 9, 4, a + Math.PI / 2, 0, Math.PI * 2);
        g.fillStyle = gold; g.fill();
    });
    plaqueStar(g, 0, 0, 22, 10, gold);
    g.restore();
}

function drawPlaque(c) {
    const W = c.width, H = c.height, g = c.getContext('2d');
    g.clearRect(0, 0, W, H);

    // خلفية زمردية
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0d3326'); bg.addColorStop(0.5, '#1c5a43'); bg.addColorStop(1, '#0b2b20');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // شبكة معينات خفيفة (نقش)
    g.save();
    g.strokeStyle = 'rgba(232,185,76,0.07)'; g.lineWidth = 1.5;
    for (let i = -10; i < 30; i++) {
        g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48 + H, H); g.stroke();
        g.beginPath(); g.moveTo(i * 48, H); g.lineTo(i * 48 + H, 0); g.stroke();
    }
    g.restore();

    // إضاءة مركزية
    const spot = g.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.55);
    spot.addColorStop(0, 'rgba(255,230,150,0.20)'); spot.addColorStop(1, 'rgba(0,0,0,0.38)');
    g.fillStyle = spot; g.fillRect(0, 0, W, H);

    // إطار ذهبي مزدوج
    const gold = g.createLinearGradient(0, 0, W, H);
    gold.addColorStop(0, '#f7e29a'); gold.addColorStop(0.5, '#c8962f'); gold.addColorStop(1, '#f1d37c');
    g.strokeStyle = gold; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28);
    g.lineWidth = 3; g.strokeRect(32, 32, W - 64, H - 64);

    // زخارف الزوايا
    plaqueCorner(g, 32, 32, 1, 1, gold);
    plaqueCorner(g, W - 32, 32, -1, 1, gold);
    plaqueCorner(g, 32, H - 32, 1, -1, gold);
    plaqueCorner(g, W - 32, H - 32, -1, -1, gold);

    g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';

    // سطر علوي
    g.fillStyle = 'rgba(243,226,179,0.9)';
    g.font = 'bold 25px "Amiri", "Traditional Arabic", serif';
    g.fillText('✦  لعبة بلياردو 8-Ball  ✦', W / 2, 66);

    // سطر الإهداء بالعربي
    g.fillStyle = '#f6e7bb';
    g.font = 'bold 38px "Amiri", "Traditional Arabic", serif';
    g.fillText('تم تطوير هذه اللعبة بواسطة', W / 2, 122);

    // الاسم بالعربي: خط مخطوطة + تدرّج ذهبي + لمعان
    const ng = g.createLinearGradient(0, 150, 0, 235);
    ng.addColorStop(0, '#fff3b8'); ng.addColorStop(0.5, '#e8b94c'); ng.addColorStop(1, '#a8761c');
    g.save();
    g.shadowColor = 'rgba(255,200,80,0.6)'; g.shadowBlur = 22;
    g.fillStyle = ng;
    g.font = 'bold 72px "Aref Ruqaa", "Amiri", "Traditional Arabic", serif';
    g.fillText('زيد شيخ اكريم', W / 2, 192);
    g.restore();

    // فاصل زخرفي (خطان + نجمة بالمنتصف)
    g.strokeStyle = gold; g.lineWidth = 2;
    g.beginPath();
    g.moveTo(W / 2 - 320, 252); g.lineTo(W / 2 - 34, 252);
    g.moveTo(W / 2 + 34, 252);  g.lineTo(W / 2 + 320, 252);
    g.stroke();
    plaqueStar(g, W / 2, 252, 16, 7, gold);
    [-340, 340].forEach(dx => plaqueStar(g, W / 2 + dx, 252, 7, 3, gold));

    // الإنكليزي
    g.direction = 'ltr';
    g.fillStyle = 'rgba(243,226,179,0.9)';
    g.font = '500 20px "Cinzel", Georgia, serif';
    if ('letterSpacing' in g) g.letterSpacing = '6px';
    g.fillText('DEVELOPED BY', W / 2, 282);

    g.save();
    g.shadowColor = 'rgba(255,200,80,0.5)'; g.shadowBlur = 14;
    g.fillStyle = ng;
    g.font = '700 38px "Cinzel Decorative", "Cinzel", Georgia, serif';
    if ('letterSpacing' in g) g.letterSpacing = '3px';
    g.fillText('ZAID SHEIKH AKRIM', W / 2, 322);
    g.restore();
    if ('letterSpacing' in g) g.letterSpacing = '0px';
}

function plaqueTexture() {
    const c = makeCanvas(1024, 384);
    drawPlaque(c);
    const tex = canvasTex(c);
    // أعد الرسم بعد تحميل الخطوط (Google Fonts)
    if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
        Promise.all([
            document.fonts.load('bold 98px "Aref Ruqaa"', 'زيد'),
            document.fonts.load('bold 50px "Amiri"', 'تم'),
            document.fonts.load('700 38px "Cinzel Decorative"', 'ZAID'),
            document.fonts.load('500 20px "Cinzel"', 'DEVELOPED'),
        ]).then(() => { drawPlaque(c); tex.needsUpdate = true; }).catch(() => {});
    }
    return tex;
}

function windowCanvas(withMoon = true) {
    const W = 512, H = 768, c = makeCanvas(W, H), g = c.getContext('2d'), r = mulberry32(99);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#040818'); sky.addColorStop(0.55, '#14204a'); sky.addColorStop(1, '#3a2c55');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 160; i++) {
        g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`;
        const s = r() * 1.8 + 0.4; g.fillRect(r() * W, r() * H * 0.7, s, s);
    }
    if (withMoon) {
        const glow = g.createRadialGradient(370, 170, 4, 370, 170, 120);
        glow.addColorStop(0, 'rgba(255,248,220,0.95)'); glow.addColorStop(0.2, 'rgba(255,240,200,0.35)'); glow.addColorStop(1, 'rgba(255,240,200,0)');
        g.fillStyle = glow; g.fillRect(0, 0, W, H);
        g.fillStyle = '#fff8e2'; g.beginPath(); g.arc(370, 170, 34, 0, Math.PI * 2); g.fill();
    }
    // صور ظلية لأشجار وبيوت
    g.fillStyle = '#05060f';
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 14) g.lineTo(x, H - 150 - Math.abs(Math.sin(x * 0.03)) * 60 - r() * 30);
    g.lineTo(W, H); g.closePath(); g.fill();
    for (let i = 0; i < 9; i++) {
        const x = 20 + i * 58, h = 50 + r() * 60;
        g.fillRect(x, H - 110 - h * 0.4, 40, h);
        g.fillStyle = 'rgba(255,200,110,0.8)';
        if (r() > 0.4) g.fillRect(x + 10, H - 100 - h * 0.4 + 10, 8, 10);
        g.fillStyle = '#05060f';
    }
    return c;
}

function bookshelfCanvas() {
    const W = 512, H = 512, c = makeCanvas(W, H), g = c.getContext('2d'), r = mulberry32(31);
    g.fillStyle = '#20130a'; g.fillRect(0, 0, W, H);
    const rows = 4, rh = H / rows;
    for (let row = 0; row < rows; row++) {
        let x = 8;
        while (x < W - 14) {
            const w = 10 + r() * 16, h = rh * (0.6 + r() * 0.3);
            g.fillStyle = `hsl(${Math.floor(r() * 360)}, ${30 + r() * 30}%, ${18 + r() * 22}%)`;
            g.fillRect(x, (row + 1) * rh - 8 - h, w, h);
            g.fillStyle = 'rgba(230,190,120,0.5)'; g.fillRect(x, (row + 1) * rh - 8 - h + 8, w, 2);
            x += w + 1;
        }
        g.fillStyle = '#3d2614'; g.fillRect(0, (row + 1) * rh - 8, W, 8);
    }
    return c;
}

// ---------------------------------------------------------------- الفئة الرئيسية
export class Environment {
    constructor(scene) {
        this.scene = scene;
        this.root = new THREE.Group();
        scene.add(this.root);

        this.flicker = [];

        scene.background = new THREE.Color(0x07040a);
        scene.fog = new THREE.FogExp2(0x0a0508, 0.012);

        this.buildFloorAndRug();
        this.buildWalls();
        this.buildCeiling();
        this.buildLights();
        this.buildBackWallDecor();
        this.buildLeftWallWindows();
        this.buildRightWallLounge();
        this.buildFrontWall();
        this.buildPlantsAndLamps();
    }

    // ---------------- الأرض والسجادة ----------------
    buildFloorAndRug() {
        const floorTex = canvasTex(parquetCanvas(7), RW * 2 / 6, RD * 2 / 6);
        const floor = new THREE.Mesh(
            new THREE.PlaneGeometry(RW * 2, RD * 2),
            new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0.08 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = FLOOR_Y;
        floor.receiveShadow = true;
        this.root.add(floor);

        const rug = new THREE.Mesh(
            new THREE.PlaneGeometry(12, 8.2),
            new THREE.MeshStandardMaterial({ map: canvasTex(rugCanvas()), roughness: 0.95, metalness: 0 })
        );
        rug.rotation.x = -Math.PI / 2;
        rug.position.y = FLOOR_Y + 0.006;
        rug.receiveShadow = true;
        this.root.add(rug);
    }

    // ---------------- الجدران ----------------
    _wall(width, rotY, px, pz) {
        const g = new THREE.Group();
        g.position.set(px, 0, pz);
        g.rotation.y = rotY;

        const upperH = CEIL_Y - WAINSCOT_TOP;
        const lowerH = WAINSCOT_TOP - FLOOR_Y;

        const paperTex = canvasTex(wallpaperCanvas(), width / 2.2, upperH / 2.2);
        const upper = new THREE.Mesh(
            new THREE.PlaneGeometry(width, upperH),
            new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.85, metalness: 0.02 })
        );
        upper.position.y = WAINSCOT_TOP + upperH / 2;
        upper.receiveShadow = true;
        g.add(upper);

        const panelTex = canvasTex(panelCanvas(), width / 2.5, 1);
        const lower = new THREE.Mesh(
            new THREE.PlaneGeometry(width, lowerH),
            new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.5, metalness: 0.05 })
        );
        lower.position.y = FLOOR_Y + lowerH / 2;
        lower.receiveShadow = true;
        g.add(lower);

        const trim = new THREE.MeshStandardMaterial({ color: 0x1c0f07, roughness: 0.4, metalness: 0.1 });
        const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.35, metalness: 0.7 });
        box(width, 0.16, 0.14, trim, 0, WAINSCOT_TOP + 0.02, 0.07, g);       // سكة الدرابزين
        box(width, 0.05, 0.16, brass, 0, WAINSCOT_TOP + 0.12, 0.07, g);
        box(width, 0.45, 0.1, trim, 0, FLOOR_Y + 0.22, 0.05, g);             // بلاطة سفلية
        box(width, 0.35, 0.25, trim, 0, CEIL_Y - 0.17, 0.12, g);             // تاج علوي
        box(width, 0.06, 0.28, brass, 0, CEIL_Y - 0.37, 0.12, g);

        this.root.add(g);
        return g;
    }

    buildWalls() {
        this.wallBack  = this._wall(RW * 2, 0,           0,   -RD);
        this.wallFront = this._wall(RW * 2, Math.PI,     0,    RD);
        this.wallLeft  = this._wall(RD * 2, Math.PI / 2, -RW,  0);
        this.wallRight = this._wall(RD * 2, -Math.PI / 2, RW,  0);
    }

    // ---------------- السقف ----------------
    buildCeiling() {
        // مجموعة السقف كلها (سطح + عوارض) تختفي لما الكاميرا تطلع فوق مستواه
        this.ceilingGroup = new THREE.Group();
        this.root.add(this.ceilingGroup);

        const tex = canvasTex(parquetCanvas(3, 0.55), RW * 2 / 8, RD * 2 / 8);
        const ceil = new THREE.Mesh(
            new THREE.PlaneGeometry(RW * 2, RD * 2),
            new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, color: 0x9a8a80 })
        );
        ceil.rotation.x = Math.PI / 2;
        ceil.position.y = CEIL_Y;
        this.ceilingGroup.add(ceil);

        const beamMat = new THREE.MeshStandardMaterial({ color: 0x24140a, roughness: 0.55, metalness: 0.05 });
        for (let z = -8; z <= 8; z += 4) box(RW * 2, 0.5, 0.55, beamMat, 0, CEIL_Y - 0.25, z, this.ceilingGroup);
        for (let x = -12; x <= 12; x += 6) box(0.45, 0.4, RD * 2, beamMat, x, CEIL_Y - 0.2, 0, this.ceilingGroup);
    }

    // ---------------- الإضاءة ----------------
    buildLights() {
        const hemi = new THREE.HemisphereLight(0xffe0b8, 0x2a1810, 0.55);
        this.root.add(hemi);

        // الضوء الرئيسي: من المصباح مباشرة على الطاولة
        const spot = new THREE.SpotLight(0xfff0d2, 2.3, 0, 0.82, 0.55, 1);
        spot.position.set(0, LAMP_Y + 0.2, 0);
        spot.target.position.set(0, 0.6, 0);
        spot.castShadow = true;
        spot.shadow.mapSize.set(2048, 2048);
        spot.shadow.bias = -0.0004;
        spot.shadow.camera.near = 0.5;
        spot.shadow.camera.far = 14;
        this.root.add(spot, spot.target);
        this.mainSpot = spot;

        // ضوء ساطع خفيف على السجادة حول الطاولة (امتداد المصباح)
        const fill = new THREE.PointLight(0xffd9a8, 0.5, 18, 1.4);
        fill.position.set(0, LAMP_Y - 0.5, 0);
        this.root.add(fill);

        // ضوء القمر البارد من النوافذ اليسرى
        const moon = new THREE.DirectionalLight(0x8fa8ff, 0.28);
        moon.position.set(-RW, 5, 0);
        moon.target.position.set(0, 0, 0);
        this.root.add(moon, moon.target);
    }

    // ---------------- الجدار الخلفي: لوحات + رف عصي + شمعدانات ----------------
    _frame(w, h, canvas, x, y, z, parent, rotY = 0) {
        const g = new THREE.Group();
        const gold = new THREE.MeshStandardMaterial({ color: 0xb8923e, roughness: 0.3, metalness: 0.8 });
        box(w + 0.35, h + 0.35, 0.12, gold, 0, 0, 0, g);
        const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
            new THREE.MeshStandardMaterial({ map: canvasTex(canvas), roughness: 0.6 }));
        art.position.z = 0.07; g.add(art);
        g.position.set(x, y, z); g.rotation.y = rotY;
        parent.add(g);
        return g;
    }

    buildBackWallDecor() {
        const z = -RD + 0.12;
        this._frame(3.6, 2.4, artCanvas(0), -8, 4.6, z, this.root);
        this._frame(3.0, 2.2, artCanvas(1),  8, 4.6, z, this.root);
        // لوحة النادي بالمنتصف
        const plaqueTex = plaqueTexture();
        plaqueTex.wrapS = plaqueTex.wrapT = THREE.ClampToEdgeWrapping;
        const plaque = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.7),
            new THREE.MeshStandardMaterial({
                map: plaqueTex, roughness: 0.45, metalness: 0.15,
                emissive: 0xffffff, emissiveMap: plaqueTex, emissiveIntensity: 0.22   // تبقى مقروءة بإضاءة خافتة
            }));
        plaque.position.set(0, 4.7, z + 0.06);   // قدّام الإطار الخشبي (كان وراه فبيطلع أسود)
        this.root.add(plaque);
        box(7.5, 3.0, 0.1, new THREE.MeshStandardMaterial({ color: 0x1c0f07, roughness: 0.4 }), 0, 4.7, z - 0.03, this.root);

        // رف العصي
        const wood = new THREE.MeshStandardMaterial({ color: 0x2c180b, roughness: 0.45, metalness: 0.05 });
        const rack = new THREE.Group();
        box(3.6, 3.9, 0.14, wood, 0, 0, 0, rack);
        box(3.9, 0.14, 0.4, wood, 0, -1.6, 0.17, rack);
        box(3.9, 0.14, 0.4, wood, 0, 1.0, 0.17, rack);
        const cueCols = [0xe3c48a, 0x7b4a22, 0xd8b56a, 0x4a2a14, 0xcfa968];
        for (let i = 0; i < 5; i++) {
            const cx = -1.4 + i * 0.7;
            const cue = cyl(0.045, 0.07, 3.6, new THREE.MeshStandardMaterial({ color: cueCols[i], roughness: 0.4 }), cx, -0.1, 0.2, rack, 10);
            cue.rotation.z = 0.02 * (i - 2);
            cyl(0.05, 0.05, 0.4, new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 }), cx, -1.8, 0.2, rack, 10);
        }
        // مثلث الرص على الرف
        const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 3), wood);
        tri.rotation.set(Math.PI / 2, 0, 0); tri.position.set(0, 1.55, 0.18); rack.add(tri);
        rack.position.set(-12, 1.0, -RD + 0.1);
        this.root.add(rack);

        // شمعدانات حائط
        [-5.1, 5.1].forEach(x => this._sconce(x, 4.5, -RD + 0.15, 0));
    }

    _sconce(x, y, z, rotY) {
        const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.3, metalness: 0.85 });
        const shade = new THREE.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffc77a, emissiveIntensity: 0.8, roughness: 0.7, side: THREE.DoubleSide });
        const g = new THREE.Group();
        box(0.3, 0.6, 0.08, brass, 0, 0, 0, g);
        box(0.08, 0.08, 0.4, brass, 0, 0.1, 0.2, g);
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.26, 0.5, 20, 1, true), shade);
        s.position.set(0, 0.45, 0.4); g.add(s);
        g.position.set(x, y, z); g.rotation.y = rotY;
        this.root.add(g);
        const l = new THREE.PointLight(0xffc98a, 0.55, 11, 1.4);
        const wp = new THREE.Vector3(0, 0.45, 0.6).applyEuler(new THREE.Euler(0, rotY, 0));
        l.position.set(x + wp.x, y + wp.y, z + wp.z);
        this.root.add(l);
        this.flicker.push({ light: l, base: 0.55, phase: Math.random() * 10 });
    }

    // ---------------- الجدار الأيسر: نوافذ ليلية + ستائر ----------------
    buildLeftWallWindows() {
        const x = -RW + 0.1;
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x1c0f07, roughness: 0.4, metalness: 0.1 });
        const curtainMat = new THREE.MeshStandardMaterial({ color: 0x5a1626, roughness: 0.95, side: THREE.DoubleSide });
        const winTexMoon = canvasTex(windowCanvas(true));     // نافذة فيها القمر
        const winTexNight = canvasTex(windowCanvas(false));   // نافذة نجوم فقط

        [-5, 5].forEach(z => {
            const winTex = z < 0 ? winTexMoon : winTexNight;
            const g = new THREE.Group();
            const W = 3.4, H = 4.8;
            const view = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: winTex }));
            g.add(view);
            box(W + 0.4, 0.22, 0.2, frameMat, 0, H / 2 + 0.1, 0.05, g);
            box(W + 0.4, 0.28, 0.3, frameMat, 0, -H / 2 - 0.1, 0.1, g);
            box(0.2, H + 0.3, 0.2, frameMat, -W / 2 - 0.1, 0, 0.05, g);
            box(0.2, H + 0.3, 0.2, frameMat,  W / 2 + 0.1, 0, 0.05, g);
            box(0.1, H, 0.12, frameMat, 0, 0, 0.04, g);                // عمود وسط
            box(W, 0.1, 0.12, frameMat, 0, 0.6, 0.04, g);              // قاطع أفقي
            // ستائر بطيّات
            [-1, 1].forEach(side => {
                const geo = new THREE.PlaneGeometry(1.3, H + 1.0, 28, 1);
                const p = geo.attributes.position;
                for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 11) * 0.12 + 0.18);
                geo.computeVertexNormals();
                const c = new THREE.Mesh(geo, curtainMat);
                c.position.set(side * (W / 2 + 0.45), -0.1, 0.08);
                g.add(c);
            });
            cyl(0.06, 0.06, W + 3.2, new THREE.MeshStandardMaterial({ color: 0xb08d4a, metalness: 0.85, roughness: 0.3 }),
                0, H / 2 + 0.55, 0.3, g, 10).rotation.z = Math.PI / 2;
            g.position.set(x, 3.6, z);
            g.rotation.y = Math.PI / 2;
            this.root.add(g);
        });
    }

    // ---------------- الجدار الأيمن: كنبة جلدية + رف زجاجات ----------------
    buildRightWallLounge() {
        const leather = new THREE.MeshStandardMaterial({ color: 0x5c1a14, roughness: 0.42, metalness: 0.05 });
        const wood = new THREE.MeshStandardMaterial({ color: 0x24130a, roughness: 0.45, metalness: 0.05 });
        const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.3, metalness: 0.85 });

        // كنبة تشيسترفيلد (ظهرها للجدار الأيمن)
        const sofa = new THREE.Group();
        box(1.8, 0.8, 6.0, leather, 0, 0.45, 0, sofa);                      // القاعدة
        box(0.55, 1.9, 6.0, leather, 0.6, 1.3, 0, sofa);                    // الظهر
        box(1.8, 1.3, 0.6, leather, 0, 0.95, -3.0, sofa);                   // ذراع
        box(1.8, 1.3, 0.6, leather, 0, 0.95,  3.0, sofa);
        [-1.7, 0, 1.7].forEach(z => box(1.15, 0.38, 1.6, leather, -0.2, 0.98, z, sofa));
        [[-0.8, -2.8], [-0.8, 2.8], [0.8, -2.8], [0.8, 2.8]].forEach(([lx, lz]) =>
            cyl(0.1, 0.07, 0.4, brass, lx, 0.2, lz, sofa, 12));
        sofa.position.set(RW - 1.25, FLOOR_Y, 0);
        sofa.children.forEach(m => (m.castShadow = false));
        this.root.add(sofa);

        // طاولتان جانبيتان
        [-5.0, 5.0].forEach(z => {
            const t = new THREE.Group();
            cyl(0.7, 0.7, 0.1, wood, 0, 1.55, 0, t, 28);
            cyl(0.1, 0.1, 1.5, wood, 0, 0.8, 0, t, 12);
            cyl(0.5, 0.55, 0.1, wood, 0, 0.05, 0, t, 20);
            const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.38, 16),
                new THREE.MeshStandardMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2 }));
            glass.position.set(0.2, 1.8, 0.1); t.add(glass);
            const wine = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.18, 16),
                new THREE.MeshStandardMaterial({ color: 0xb4531a, transparent: true, opacity: 0.85, roughness: 0.2 }));
            wine.position.set(0.2, 1.72, 0.1); t.add(wine);
            t.position.set(RW - 1.5, FLOOR_Y, z);
            this.root.add(t);
        });

        // رف جداري خشبي مع زجاجات وكؤوس
        const shelfG = new THREE.Group();
        box(0.5, 0.14, 7.0, wood, 0, 0, 0, shelfG);
        box(0.5, 0.14, 7.0, wood, 0, 1.4, 0, shelfG);
        const r = mulberry32(77);
        const bottleCols = [0x1f5c2e, 0x6b2a12, 0x1c3d6e, 0x7a1d2e, 0x3a2a10];
        for (let row = 0; row < 2; row++) {
            for (let i = 0; i < 9; i++) {
                const col = bottleCols[Math.floor(r() * bottleCols.length)];
                const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5 + r() * 0.2, 12),
                    new THREE.MeshStandardMaterial({ color: col, roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.92 }));
                b.position.set(0.0, row * 1.4 + 0.4, -3.2 + i * 0.8);
                shelfG.add(b);
                const neck = cyl(0.04, 0.05, 0.25, b.material, 0, row * 1.4 + 0.78, -3.2 + i * 0.8, shelfG, 8);
                neck.castShadow = false;
            }
        }
        shelfG.position.set(RW - 0.35, 3.0, 0);
        this.root.add(shelfG);

    }

    // ---------------- الجدار الأمامي: باب + رف كتب + لوحة ----------------
    buildFrontWall() {
        const z = RD - 0.1;
        const wood = new THREE.MeshStandardMaterial({ color: 0x24130a, roughness: 0.4, metalness: 0.1 });
        const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.3, metalness: 0.85 });

        // باب
        const door = new THREE.Group();
        box(3.0, 5.6, 0.16, wood, 0, 0, 0, door);
        [[-0.75, 1.5], [0.75, 1.5], [-0.75, -1.2], [0.75, -1.2]].forEach(([dx, dy]) =>
            box(1.1, 2.2, 0.06, new THREE.MeshStandardMaterial({ color: 0x321c0e, roughness: 0.5 }), dx, dy, 0.08, door));
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), brass);
        knob.position.set(1.1, -0.2, 0.18); door.add(knob);
        door.position.set(-8, FLOOR_Y + 2.8, z);
        door.rotation.y = Math.PI;
        this.root.add(door);

        // رف كتب
        const shelf = new THREE.Group();
        box(5.2, 5.4, 0.3, wood, 0, 0, 0, shelf);
        const books = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 5.0),
            new THREE.MeshStandardMaterial({ map: canvasTex(bookshelfCanvas()), roughness: 0.7 }));
        books.position.z = 0.17; shelf.add(books);
        shelf.position.set(5, FLOOR_Y + 2.7, z - 0.15);
        shelf.rotation.y = Math.PI;
        this.root.add(shelf);

        this._frame(3.0, 2.2, artCanvas(2), -1.0, 4.6, z - 0.0, this.root, Math.PI);
        this._sconce(-4.6, 4.5, RD - 0.15, Math.PI);
    }

    // ---------------- نباتات ومصابيح أرضية ----------------
    buildPlantsAndLamps() {
        const pot = new THREE.MeshStandardMaterial({ color: 0x6b3a22, roughness: 0.7 });
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x2a6b36, roughness: 0.7, side: THREE.DoubleSide });
        const r = mulberry32(55);
        const plant = (x, z) => {
            const g = new THREE.Group();
            cyl(0.7, 0.5, 1.2, pot, 0, 0.6, 0, g, 20);
            for (let i = 0; i < 14; i++) {
                const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.0 + r() * 1.2, 6), leafMat);
                const a = r() * Math.PI * 2, tilt = 0.15 + r() * 0.5;
                leaf.position.set(Math.cos(a) * 0.25, 2.1, Math.sin(a) * 0.25);
                leaf.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
                g.add(leaf);
            }
            g.position.set(x, FLOOR_Y, z);
            this.root.add(g);
        };
        plant(-RW + 1.3, -RD + 1.3);
        plant(-RW + 1.3,  RD - 1.3);
        plant( RW - 1.3, -RD + 1.5);
        plant( RW - 1.3,  RD - 1.5);

        // مصابيح أرضية
        const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.3, metalness: 0.85 });
        const shade = new THREE.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffc77a, emissiveIntensity: 0.75, roughness: 0.7, side: THREE.DoubleSide });
        [[-RW + 2.2, -RD + 2.2], [RW - 2.2, RD - 2.2], [8.5, -RD + 1.6]].forEach(([x, z]) => {
            const g = new THREE.Group();
            cyl(0.5, 0.55, 0.1, brass, 0, 0.05, 0, g, 20);
            cyl(0.05, 0.05, 4.2, brass, 0, 2.1, 0, g, 10);
            const s = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 0.9, 24, 1, true), shade);
            s.position.y = 4.4; g.add(s);
            g.position.set(x, FLOOR_Y, z);
            this.root.add(g);
            const l = new THREE.PointLight(0xffc27a, 0.65, 13, 1.3);
            l.position.set(x, FLOOR_Y + 4.3, z);
            this.root.add(l);
            this.flicker.push({ light: l, base: 0.65, phase: Math.random() * 10 });
        });
    }

    // ---------------- تحديث كل فريم ----------------
    update(time, camera) {
        // السقف ما يغطي الكاميرا: يختفي إذا الكاميرا قريبة من مستواه أو فوقه
        if (camera && this.ceilingGroup) {
            this.ceilingGroup.visible = camera.position.y < CEIL_Y - 0.6;
        }

        // وميض خفيف جداً للشمعدانات والمصابيح (جو دافئ هادئ)
        this.flicker.forEach(f => {
            f.light.intensity = f.base * (1 + Math.sin(time * 2.3 + f.phase) * 0.04 + Math.sin(time * 5.1 + f.phase * 2) * 0.02);
        });
    }
}
