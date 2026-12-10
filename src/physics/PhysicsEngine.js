

import * as THREE from 'three';
import { SoundManager }      from '../audio/SoundManager.js';
import { BallPhysics }       from './BallPhysics.js';
import { CollisionResolver } from './CollisionResolver.js';
import { PocketSystem }      from './PocketSystem.js';

export class PhysicsEngine {

    constructor(ballManager, tableDimensions, physicsConstants) {
        this.ballManager      = ballManager;
        this.tableDimensions  = tableDimensions;
        this.constants        = physicsConstants;

        this.tableY           = 0.61;
        this.clock            = new THREE.Clock();

        this.ballPhysics      = new BallPhysics(this.tableY);
        this.collisions       = new CollisionResolver();
        this.pockets          = new PocketSystem(ballManager);
        this.sound            = new SoundManager();
    }

    update() {

        this.constants = this.ballManager.getPhysicsConstants();

        const dt   = Math.min(this.clock.getDelta(), 0.02);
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

        this.pockets.update(dt);
    }
}
