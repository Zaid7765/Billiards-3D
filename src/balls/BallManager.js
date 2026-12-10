import * as THREE from 'three';
import { PhysicsConstants } from '../physics/PhysicsConstants.js';

export class BallManager {
    constructor(scene) {
        this.scene = scene;
        this.balls = [];
        this.cueBall = null;

        this.BALL_RADIUS = 0.12;
        this.BALL_MASS   = 0.17;

        this.physicsConstants = new PhysicsConstants();

        this.initBalls();
    }

    createCueBallTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 512; canvas.height = 512;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 512, 512);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(200, 140, 35, 0, Math.PI * 2);
        ctx.fill();
        return new THREE.CanvasTexture(canvas);
    }

    createBallTexture(color, number) {
        const canvas = document.createElement('canvas');
        canvas.width = 512; canvas.height = 512;
        const ctx = canvas.getContext('2d');
        const cx = 256, cy = 256;
        const isStripe   = number >= 9 && number <= 15;
        const isEightBall = number === 8;
        const hexColor   = '#' + color.toString(16).padStart(6, '0');

        if (isEightBall) {
            ctx.fillStyle = '#111111';
            ctx.fillRect(0, 0, 512, 512);
        } else if (isStripe) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 512, 512);
            ctx.fillStyle = hexColor;
            ctx.fillRect(0, 155, 512, 202);
        } else {
            ctx.fillStyle = hexColor;
            ctx.fillRect(0, 0, 512, 512);
        }

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, 85, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#111111';
        ctx.font = 'bold 110px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(number.toString(), cx, cy);

        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(cx - 60, cy - 70, 50, 0, Math.PI * 2);
        ctx.fill();

        return new THREE.CanvasTexture(canvas);
    }

    createBall(color, x, z, number = null, isCueBall = false) {
        const texture  = isCueBall
            ? this.createCueBallTexture()
            : this.createBallTexture(color, number);

        const material = new THREE.MeshStandardMaterial({
            map: texture,
            roughness: 0.08,
            metalness: 0.15,
        });

        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(this.BALL_RADIUS, 48, 48),
            material
        );

        mesh.position.set(x, 0.61 + this.BALL_RADIUS, z);
        mesh.castShadow = true;
        this.scene.add(mesh);

        const obj = {
            mesh,
            number:          isCueBall ? 0 : number,
            group:           isCueBall ? 'cue' : (number === 8 ? 'eight' : (number < 8 ? 'solid' : 'stripe')),
            colorHex:        color,
            velocity:        new THREE.Vector3(),
            angularVelocity: new THREE.Vector3(),
            radius:          this.BALL_RADIUS,
            mass:            this.BALL_MASS,
            isCueBall,
            inPocket:        false,
            initialY:        0.61 + this.BALL_RADIUS
        };

        this.balls.push(obj);
        return obj;
    }

    initBalls() {
        this.cueBall = this.createBall(0xffffff, 1.2, 0, null, true);

        const ballDefs = [
            { num:  1, color: 0xf5c800 },
            { num:  2, color: 0x1a3faa },
            { num:  3, color: 0xcc2200 },
            { num:  4, color: 0x6600aa },
            { num:  5, color: 0xff6600 },
            { num:  6, color: 0x006622 },
            { num:  7, color: 0x8B1A1A },
            { num:  8, color: 0x111111 },
            { num:  9, color: 0xf5c800 },
            { num: 10, color: 0x1a3faa },
            { num: 11, color: 0xcc2200 },
            { num: 12, color: 0x6600aa },
            { num: 13, color: 0xff6600 },
            { num: 14, color: 0x006622 },
            { num: 15, color: 0x8B1A1A },
        ];

        ballDefs.forEach(def => {
            this.createBall(def.color, 0, 0, def.num);
        });

        this.rackBalls();
    }

    /** مواقع المثلث (15 موقع) — الصف 0 هو الرأس */
    getRackPositions() {
        const startX     = -0.8;
        const rowSpacing = 0.245;
        const colSpacing = 0.282;
        const positions  = [];
        for (let row = 0; row < 5; row++) {
            for (let col = 0; col <= row; col++) {
                positions.push({
                    x: startX - row * rowSpacing,
                    z: (col * colSpacing) - (row * colSpacing / 2)
                });
            }
        }
        return positions;
    }

    _shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    /**
     * ترتيب نظامي: السوداء بالمنتصف (الصف 3)، وبالزاويتين الخلفيتين
     * كرة مصمتة وكرة مخططة، والباقي عشوائي.
     */
    rackBalls() {
        const objs    = this.balls.filter(b => !b.isCueBall);
        const eight   = objs.find(b => b.number === 8);
        const solids  = this._shuffle(objs.filter(b => b.group === 'solid'));
        const stripes = this._shuffle(objs.filter(b => b.group === 'stripe'));

        const layout = new Array(15).fill(null);
        layout[4] = eight;

        const cornerSolid  = solids.pop();
        const cornerStripe = stripes.pop();
        if (Math.random() < 0.5) {
            layout[10] = cornerSolid;  layout[14] = cornerStripe;
        } else {
            layout[10] = cornerStripe; layout[14] = cornerSolid;
        }

        const rest = this._shuffle([...solids, ...stripes]);
        for (let i = 0; i < 15; i++) {
            if (!layout[i]) layout[i] = rest.pop();
        }

        const positions = this.getRackPositions();
        layout.forEach((ball, i) => {
            ball.inPocket = false;
            ball.mesh.visible = true;
            ball.mesh.position.set(positions[i].x, ball.initialY, positions[i].z);
            ball.velocity.set(0, 0, 0);
            ball.angularVelocity.set(0, 0, 0);
        });
    }

    getBalls()            { return this.balls; }
    getCueBall()          { return this.cueBall; }
    getPhysicsConstants() { return this.physicsConstants; }

    resetCueBall() {
        this.cueBall.inPocket        = false;
        this.cueBall.mesh.visible    = true;
        this.cueBall.mesh.position.set(1.2, this.cueBall.initialY, 0);
        this.cueBall.velocity.set(0, 0, 0);
        this.cueBall.angularVelocity.set(0, 0, 0);
    }

    resetAllBalls() {
        this.resetCueBall();
        this.rackBalls();
    }

    setPhysicsConstants(updates) {
        this.physicsConstants.update(updates);
    }

    setBallsMass(massValue) {
        this.BALL_MASS = massValue;
        this.balls.forEach(ball => { ball.mass = massValue; });
    }
}
