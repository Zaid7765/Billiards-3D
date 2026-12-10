

export class PhysicsConstants {
    constructor() {

        this.GRAVITY = 9.81;

        this.RESTITUTION = 0.82;

        this.RESTITUTION_WALL = 0.8;

        this.MU_SLIDING = 0.08;

        this.MU_ROLLING = 0.005;

        this.ANGULAR_DAMPING = 0.992;

        this.SPIN_MULTIPLIER = 1.0;

        this.REFERENCE_MASS = 0.17;
    }

    update(updates) {
        Object.assign(this, updates);
    }

    reset() {
        this.GRAVITY          = 9.81;
        this.RESTITUTION      = 0.82;
        this.RESTITUTION_WALL = 0.8;
        this.MU_SLIDING       = 0.08;
        this.MU_ROLLING       = 0.005;
        this.ANGULAR_DAMPING  = 0.992;
        this.SPIN_MULTIPLIER  = 1.0;
        this.REFERENCE_MASS   = 0.17;
    }
}
