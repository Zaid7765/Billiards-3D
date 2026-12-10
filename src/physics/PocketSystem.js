

import * as THREE from 'three';
import { SoundManager } from '../audio/SoundManager.js';

export class PocketSystem {
    constructor(ballManager) {
        this.ballManager  = ballManager;
        this.sound        = new SoundManager();
        this.fallingBalls = new Map();
        this.onPocketed   = null;   // (ball) — يستدعيها GameManager
    }

    checkPockets(ball, pockets, tableY, ballRadius) {
        if (Math.abs(ball.mesh.position.y - (tableY + ballRadius)) > 0.2) return;

        pockets.forEach(p => {
            const dist = new THREE.Vector2(ball.mesh.position.x, ball.mesh.position.z)
                .distanceTo(new THREE.Vector2(p.x, p.z));

            if (dist < 0.22 && !this.fallingBalls.has(ball)) {
                this.fallingBalls.set(ball, {
                    targetPocket: p.clone(),
                    startPos:     ball.mesh.position.clone(),
                    startTime:    0,
                    duration:     0.45
                });
            }
        });
    }

    update(dt) {
        const toRemove = [];

        this.fallingBalls.forEach((data, ball) => {
            data.startTime += dt;
            const t      = Math.min(data.startTime / data.duration, 1.0);
            const e      = 1 - (1 - t) * (1 - t);                       // تتجه لمركز الجيب بسرعة
            const newPos = data.startPos.clone().lerp(data.targetPocket, e);
            newPos.y    -= (t * t) * 0.24;                              // تنزل داخل الكيس الجلدي
            ball.mesh.position.copy(newPos);
            ball.velocity.set(0, 0, 0);

            if (t >= 1.0) {
                ball.inPocket      = true;
                ball.mesh.visible  = false;
                toRemove.push(ball);
                this.sound.playPocket();

                if (this.onPocketed) this.onPocketed(ball);
            }
        });

        toRemove.forEach(ball => this.fallingBalls.delete(ball));
    }
}
