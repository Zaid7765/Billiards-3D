import * as THREE from 'three';
import { BallPhysics }       from '../physics/BallPhysics.js';
import { CollisionResolver } from '../physics/CollisionResolver.js';
import { evaluateShot }      from './Rules.js';

/**
 * محاكي فيزياء بدون رسم ولا صوت: نفس كلاسات اللعبة (BallPhysics + CollisionResolver)
 * فالروبوت يجرّب الضربة "بالخيال" قبل ما ينفذها، وبيعرف شو رح يصير فعلاً.
 */
const TABLE_Y   = 0.61;
const DEFAULT_DT = 1 / 60;     // الفيزياء حساسة لزمن الفريم، فالمحاكاة تستخدم نفس زمن فريم جهاز اللاعب
const SUB       = 5;
const POCKET_R  = 0.22;
const SILENT    = { playBallHit() {}, playWallHit() {}, playPocket() {} };

class SimBallPhysics extends BallPhysics {
    _updateRotation() {}          // الدوران البصري مو مهم بالمحاكاة
}

export class BotSimulator {
    constructor(constants, pockets) {
        this.constants = constants;
        this.pockets   = pockets.map(p => ({ x: p.x, z: p.z }));
        this.physics   = new SimBallPhysics(TABLE_Y);
        this.collide   = new CollisionResolver();
        this.collide.sound = SILENT;
        this.frameDt   = DEFAULT_DT;
    }

    /** نسخة خفيفة من كرات اللعبة الحالية */
    snapshot(balls) {
        return balls.filter(b => !b.inPocket).map(b => ({
            number: b.number, group: b.group, isCueBall: b.isCueBall,
            radius: b.radius, mass: b.mass, inPocket: false,
            mesh: { position: b.mesh.position.clone() },
            velocity: new THREE.Vector3(), angularVelocity: new THREE.Vector3()
        }));
    }

    clone(snap) {
        return snap.map(b => ({
            ...b,
            mesh: { position: b.mesh.position.clone() },
            velocity: new THREE.Vector3(), angularVelocity: new THREE.Vector3()
        }));
    }

    /**
     * @param snap   نتيجة snapshot()
     * @param angle  زاوية العصا (نفس اصطلاح CueController)
     * @param power  قوة الضربة
     * @param opt    { maxTime, spin }
     */
    run(snap, angle, power, opt = {}) {
        const balls = this.clone(snap);
        const cue   = balls.find(b => b.isCueBall);
        if (!cue) return null;

        const maxTime = opt.maxTime ?? 7;
        const shot = {
            firstContact: null, pocketed: [], railAfterContact: false,
            railBalls: new Set(), jumpedObjects: [], cueJumped: false
        };

        const refMass = this.constants.REFERENCE_MASS ?? 0.17;
        const v = power * (refMass / (cue.mass || refMass));
        cue.velocity.set(-Math.cos(angle) * v, 0, Math.sin(angle) * v);
        cue.angularVelocity.y = opt.spin ?? 0;

        this.collide.onBallContact = (a, b) => {
            if (!shot.firstContact && (a.isCueBall || b.isCueBall)) shot.firstContact = a.isCueBall ? b : a;
        };
        this.collide.onRailContact = (ball) => {
            if (!shot.firstContact) return;
            shot.railAfterContact = true;
            if (!ball.isCueBall) shot.railBalls.add(ball);
        };

        const FRAME_DT = this.frameDt;
        const dtSub = FRAME_DT / SUB;
        let t = 0, still = 0;

        while (t < maxTime) {
            for (let s = 0; s < SUB; s++) {
                for (let i = 0; i < balls.length; i++) {
                    const b = balls[i];
                    if (b.inPocket) continue;
                    const vel = b.velocity;
                    if (vel.x === 0 && vel.y === 0 && vel.z === 0 && b.angularVelocity.lengthSq() < 1e-12) continue;

                    this.physics.step(b, dtSub, this.constants);
                    this.collide.checkBoundaries(b, this.constants);

                    const p = b.mesh.position;
                    // سقوط بجيب
                    for (let k = 0; k < this.pockets.length; k++) {
                        const dx = p.x - this.pockets[k].x, dz = p.z - this.pockets[k].z;
                        if (dx * dx + dz * dz < POCKET_R * POCKET_R && Math.abs(p.y - (TABLE_Y + b.radius)) < 0.2) {
                            b.inPocket = true; shot.pocketed.push(b);
                            vel.set(0, 0, 0); break;
                        }
                    }
                    if (b.inPocket) continue;
                    // خروج من الطاولة
                    if (p.y < 0.2 || Math.abs(p.x) > 2.7 || Math.abs(p.z) > 1.7) {
                        b.inPocket = true; vel.set(0, 0, 0);
                        if (b.isCueBall) shot.cueJumped = true; else shot.jumpedObjects.push(b);
                    }
                }

                // تصادم الكرات (فقط اللي فيها كرة متحركة)
                for (let i = 0; i < balls.length; i++) {
                    const a = balls[i];
                    if (a.inPocket) continue;
                    const aMoving = a.velocity.x !== 0 || a.velocity.z !== 0;
                    for (let j = i + 1; j < balls.length; j++) {
                        const c = balls[j];
                        if (c.inPocket) continue;
                        if (!aMoving && c.velocity.x === 0 && c.velocity.z === 0) continue;
                        const dx = a.mesh.position.x - c.mesh.position.x, dz = a.mesh.position.z - c.mesh.position.z;
                        const m = a.radius + c.radius;
                        if (dx * dx + dz * dz >= m * m) continue;
                        this.collide.collidePair(a, c, this.constants);
                    }
                }
            }
            t += FRAME_DT;

            let moving = false;
            for (let i = 0; i < balls.length; i++) {
                const b = balls[i];
                if (b.inPocket) continue;
                if (Math.hypot(b.velocity.x, b.velocity.z) > 0.03) { moving = true; break; }
            }
            still = moving ? 0 : still + FRAME_DT;
            if (still > 0.1) break;
        }

        return { balls, shot: { ...shot, railObjectCount: shot.railBalls.size }, time: t };
    }

    /** تقييم قانوني للضربة بنفس قوانين اللعبة */
    evaluate(result, ctx) {
        return evaluateShot({
            shooterGroup: ctx.shooterGroup,
            tableOpen: ctx.tableOpen,
            isBreak: ctx.isBreak,
            ownRemainingBefore: ctx.ownRemainingBefore,
            shot: result.shot
        });
    }
}
