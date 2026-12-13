import * as THREE from 'three';
import { SoundManager }      from '../audio/SoundManager.js';
import { BallPhysics }       from './BallPhysics.js';
import { CollisionResolver } from './CollisionResolver.js';
import { PocketSystem }      from './PocketSystem.js';

// خطوة فيزياء ثابتة (60 مرة بالثانية) بغض النظر عن سرعة الجهاز.
// هيك نتيجة أي ضربة بتكون نفسها على كل الأجهزة، والروبوت بيقدر يحسبها بدقة.
export const PHYSICS_STEP = 1 / 60;

export class PhysicsEngine {

    constructor(ballManager, tableDimensions, physicsConstants) {
        this.ballManager      = ballManager;
        this.tableDimensions  = tableDimensions;
        this.constants        = physicsConstants;

        this.tableY           = 0.61;
        this.clock            = new THREE.Clock();
        this._acc             = 0;

        this.ballPhysics      = new BallPhysics(this.tableY);
        this.collisions       = new CollisionResolver();
        this.pockets          = new PocketSystem(ballManager);
        this.sound            = new SoundManager();
    }

    update() {
        this.constants = this.ballManager.getPhysicsConstants();

        this._acc += Math.min(this.clock.getDelta(), 0.1);
        let steps = 0;
        while (this._acc >= PHYSICS_STEP - 1e-9 && steps < 6) {
            this._step(PHYSICS_STEP);
            this._acc -= PHYSICS_STEP;
            steps++;
        }
        if (steps >= 6) this._acc = 0;       // الجهاز بطيء كتير: لا تتراكم الخطوات

        const balls = this.ballManager.getBalls();
        let totalSpeed = 0;
        balls.forEach(ball => {
            if (!ball.inPocket) {
                totalSpeed += Math.sqrt(
                    ball.velocity.x * ball.velocity.x +
                    ball.velocity.z * ball.velocity.z
                );
            }
        });
        this.sound.playRolling(totalSpeed);
    }

    _step(dt) {
        const balls = this.ballManager.getBalls();
        const pocketPositions = this.ballManager.pockets;

        const SUB = 5;
        const subDt = dt / SUB;

        for (let s = 0; s < SUB; s++) {

            balls.forEach(ball => {
                if (ball.inPocket) return;
                this.ballPhysics.step(ball, subDt, this.constants);
                this.collisions.checkBoundaries(ball, this.constants);
                this.pockets.checkPockets(ball, pocketPositions, this.tableY, ball.radius);
            });

            for (let i = 0; i < balls.length; i++) {
                if (balls[i].inPocket) continue;
                for (let j = i + 1; j < balls.length; j++) {
                    if (balls[j].inPocket) continue;
                    this.collisions.collidePair(balls[i], balls[j], this.constants);
                }
            }
        }

        this.pockets.update(dt);
    }
}
