import * as THREE from 'three';
import { SoundManager } from '../audio/SoundManager.js';

export class CollisionResolver {
    constructor() {
        this.sound = new SoundManager();

        // hooks يستخدمها نظام القوانين (GameManager)
        this.onBallContact = null;   // (ballA, ballB)
        this.onRailContact = null;   // (ball, speed)

        this._rails = [
            { xMin:-1.975, xMax:-0.225, zMin: 1.15, zMax: 1.35 },
            { xMin: 0.225, xMax: 1.975, zMin: 1.15, zMax: 1.35 },
            { xMin:-1.975, xMax:-0.225, zMin:-1.35, zMax:-1.15 },
            { xMin: 0.225, xMax: 1.975, zMin:-1.35, zMax:-1.15 },
            { xMin: 2.20,  xMax: 2.40,  zMin:-0.95, zMax: 0.95 },
            { xMin:-2.40,  xMax:-2.20,  zMin:-0.95, zMax: 0.95 },
        ];
    }

    collidePair(ball, target, constants) {
        const diff = new THREE.Vector3().subVectors(
            ball.mesh.position, target.mesh.position
        );
        const dist = diff.length();
        const minDist = ball.radius + target.radius;
        if (dist >= minDist || dist < 0.0001) return;

        const normal = diff.clone().divideScalar(dist);
        const overlap = minDist - dist;
        const totalMass = ball.mass + target.mass;

        ball.mesh.position.add(normal.clone().multiplyScalar(overlap * (target.mass / totalMass)));
        target.mesh.position.sub(normal.clone().multiplyScalar(overlap * (ball.mass / totalMass)));

        if (this.onBallContact) this.onBallContact(ball, target);

        const relVel = ball.velocity.clone().sub(target.velocity);
        const vAlongN = relVel.dot(normal);
        if (vAlongN >= 0) return;

        const e = constants.RESTITUTION;
        const j = -(1 + e) * vAlongN / (1 / ball.mass + 1 / target.mass);
        const impulse = normal.clone().multiplyScalar(j);

        ball.velocity.add(impulse.clone().multiplyScalar(1 / ball.mass));
        target.velocity.sub(impulse.clone().multiplyScalar(1 / target.mass));

        const tangent = new THREE.Vector3(-normal.z, 0, normal.x);
        const relTangVel = relVel.dot(tangent);
        const spin = relTangVel * 0.15;
        ball.angularVelocity.y   -= spin / ball.radius;
        target.angularVelocity.y += spin / target.radius;

        [ball, target].forEach(b => {
            const spd = b.velocity.length();
            if (spd > 0.1) {
                const dir = b.velocity.clone().normalize();
                const ax  = new THREE.Vector3(dir.z, 0, -dir.x)
                    .multiplyScalar(spd / b.radius);
                b.angularVelocity.x = ax.x * 0.8 + b.angularVelocity.x * 0.2;
                b.angularVelocity.z = ax.z * 0.8 + b.angularVelocity.z * 0.2;
            }
        });

        if (Math.abs(vAlongN) > 0.3) {
            this.sound.playBallHit(Math.abs(vAlongN));
        }
    }

    checkBoundaries(ball, constants) {
        const pos = ball.mesh.position;
        const R   = ball.radius;
        const e   = constants.RESTITUTION_WALL;

        this._rails.forEach(box => {
            const cx = Math.max(box.xMin, Math.min(pos.x, box.xMax));
            const cz = Math.max(box.zMin, Math.min(pos.z, box.zMax));
            const dx = pos.x - cx;
            const dz = pos.z - cz;
            const distSq = dx * dx + dz * dz;

            if (distSq < R * R && distSq > 1e-8) {
                const dist    = Math.sqrt(distSq);
                const overlap = R - dist;
                const nx      = dx / dist;
                const nz      = dz / dist;

                pos.x += nx * overlap * 1.002;
                pos.z += nz * overlap * 1.002;

                const vn = ball.velocity.x * nx + ball.velocity.z * nz;
                if (vn < 0) {
                    ball.velocity.x -= (1 + e) * vn * nx;
                    ball.velocity.z -= (1 + e) * vn * nz;
                    const tx = -nz, tz = nx;
                    ball.angularVelocity.y +=
                        (ball.velocity.x * tx + ball.velocity.z * tz) * 0.04;

                    const impactSpeed = Math.abs(vn);
                    if (impactSpeed > 0.05 && this.onRailContact) {
                        this.onRailContact(ball, impactSpeed);
                    }
                    if (impactSpeed > 0.3) {
                        this.sound.playWallHit(impactSpeed);
                    }
                }
            }
        });
    }
}
