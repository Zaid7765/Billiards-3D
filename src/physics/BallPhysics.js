

import * as THREE from 'three';

export class BallPhysics {

    constructor(tableY = 0.61) {
        this.tableY = tableY;
    }

    step(ball, dt, constants) {

        ball.velocity.y -= constants.GRAVITY * dt;

        const onTable = this._isOnTable(ball);

        const effectiveG = Math.max(Math.abs(constants.GRAVITY), 2.0);

        if (onTable) {
            const surfaceV = ball.velocity.clone().add(
                new THREE.Vector3(0, -ball.radius, 0).cross(ball.angularVelocity)
            );

            if (surfaceV.length() > 0.05) {
                this._applySliding(ball, surfaceV, dt, constants, effectiveG);
            } else {
                this._applyRolling(ball, dt, constants, effectiveG);
            }
            this._applyAngularDamping(ball, constants);
        }

        ball.mesh.position.add(ball.velocity.clone().multiplyScalar(dt));

        if (ball.mesh.position.y < this.tableY + ball.radius) {
            if (Math.abs(ball.mesh.position.x) < 2.4 &&
                Math.abs(ball.mesh.position.z) < 1.55) {
                ball.mesh.position.y = this.tableY + ball.radius;
                if (ball.velocity.y < 0) {
                    ball.velocity.y *= -constants.RESTITUTION * 0.5;
                    if (Math.abs(ball.velocity.y) < 0.1) ball.velocity.y = 0;
                }
            }
        }

        this._updateRotation(ball, dt, constants.SPIN_MULTIPLIER ?? 1.0);

        this._softStop(ball, dt, onTable);
    }

    _isOnTable(ball) {
        return Math.abs(ball.mesh.position.y - (this.tableY + ball.radius)) < 0.015;
    }

    _applySliding(ball, surfaceV, dt, constants, effectiveG) {

        const massFactor = ball.mass / (constants.REFERENCE_MASS ?? 0.17);

          const frictionDir = surfaceV.clone().normalize().negate();
           const frictionAcc = frictionDir.multiplyScalar(
            constants.MU_SLIDING * effectiveG * massFactor
        );
        ball.velocity.add(frictionAcc.clone().multiplyScalar(dt));

        const torque = new THREE.Vector3(0, -ball.radius, 0)
            .cross(frictionAcc.clone().multiplyScalar(ball.mass));
        const angAcc = torque.multiplyScalar(2.5 / (ball.mass * ball.radius));
        ball.angularVelocity.add(angAcc.multiplyScalar(dt));
    }

    _applyRolling(ball, dt, constants, effectiveG) {
        const massFactor = ball.mass / (constants.REFERENCE_MASS ?? 0.17);
        const speed = ball.velocity.length();
        if (speed > 0.001) {
                          const rollFriction = ball.velocity.clone().normalize().multiplyScalar(
                         -constants.MU_ROLLING * effectiveG * massFactor * dt
            );
            ball.velocity.add(rollFriction);

            const targetAV = new THREE.Vector3(
                ball.velocity.z / ball.radius,
                ball.angularVelocity.y,
                -ball.velocity.x / ball.radius
            );
            ball.angularVelocity.lerp(targetAV, 0.3);
        } else {
            ball.angularVelocity.multiplyScalar(0.95);
        }
    }

    _applyAngularDamping(ball, constants) {
        ball.angularVelocity.multiplyScalar(constants.ANGULAR_DAMPING);
    }

    _updateRotation(ball, dt, spinMultiplier) {
        const speed2D = Math.sqrt(
            ball.velocity.x * ball.velocity.x +
            ball.velocity.z * ball.velocity.z
        );

        if (speed2D > 0.001) {
            const rollAxis = new THREE.Vector3(ball.velocity.z, 0, -ball.velocity.x).normalize();
            const rollAngle = (speed2D / ball.radius) * dt * spinMultiplier;
            const rollQuat = new THREE.Quaternion().setFromAxisAngle(rollAxis, rollAngle);
            ball.mesh.quaternion.premultiply(rollQuat);
        }

        const avNoRoll = ball.angularVelocity.clone();
        if (speed2D > 0.001) {
            const rollAxis = new THREE.Vector3(ball.velocity.z, 0, -ball.velocity.x).normalize();
            const rollingComp = rollAxis.clone().multiplyScalar(rollAxis.dot(avNoRoll));
            avNoRoll.sub(rollingComp);
        }

        if (avNoRoll.length() > 0.0001) {
            const axis = avNoRoll.clone().normalize();
            const angle = avNoRoll.length() * dt * spinMultiplier;
            const extraQuat = new THREE.Quaternion().setFromAxisAngle(axis, angle);
            ball.mesh.quaternion.premultiply(extraQuat);
        }
    }

    _softStop(ball, dt, onTable) {
        const speed = ball.velocity.length();
        if (speed < 0.1 && onTable) {
            const fadeOut = Math.pow(0.95, dt * 60);
            ball.velocity.multiplyScalar(fadeOut);
            ball.angularVelocity.multiplyScalar(fadeOut);
            if (speed < 0.005) {
                ball.velocity.set(0, 0, 0);
                ball.angularVelocity.set(0, 0, 0);
            }
        }
    }
}
