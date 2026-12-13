import { SoundManager } from '../audio/SoundManager.js';
import * as THREE from 'three';

export class CueController {
    constructor(scene, ballManager, woodMat) {
        this.scene = scene;
        this.ballManager = ballManager;
        this.cueBall = ballManager.getCueBall();

        this.cueAngle = 0;
        this.chargePower = 0;
        this.isCharging = false;
        this.MAX_POWER = 15.0;

        this.keys = {};
        this.sound = new SoundManager();

        // يتحكم فيها GameManager: false = ممنوع الضرب (دور الخصم / الكرات تتحرك / وضع الكرة)
        this.enabled = false;
        this.humanLocked = false;     // true = دور الروبوت: تجاهل الكيبورد
        this.MIN_POWER = 0.05;
        this.onShot = null;

        this.cuePivot = new THREE.Group();
        this.scene.add(this.cuePivot);

        this.cueStickGroup = new THREE.Group();
        this.createCueStick(woodMat);
        this.cuePivot.add(this.cueStickGroup);

        this.setupEventListeners();
    }

    createCueStick(woodMat) {

        this.BALL_RADIUS = 0.12;
        this.CUE_LENGTH  = 4.0;
        this.TIP_GAP     = 0.005;
        this.CUE_TILT    = Math.PI / 20;

        const tipDist = this.BALL_RADIUS + this.TIP_GAP;

        const stick = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.035, this.CUE_LENGTH, 12),
            woodMat
        );
        stick.rotation.z = Math.PI / 2;
        stick.position.x = tipDist + this.CUE_LENGTH / 2;
        this.cueStickGroup.add(stick);

        const tip = new THREE.Mesh(
            new THREE.CylinderGeometry(0.014, 0.014, 0.06, 12),
            new THREE.MeshStandardMaterial({ color: 0x111111 })
        );
        tip.rotation.z = Math.PI / 2;
        tip.position.x = tipDist + 0.03;
        this.cueStickGroup.add(tip);

        this.cueStickGroup.rotation.z = this.CUE_TILT;

        this.cueStickGroup.position.y = -tipDist * Math.sin(this.CUE_TILT);
    }

    setupEventListeners() {
        window.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
            this.keys[e.code] = true;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                e.preventDefault();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });

        // المسطرة (Space): اضغط واستمر = شحن، افلت = ضربة
        window.addEventListener('keydown', (e) => {
            if (e.code !== 'Space') return;
            if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;   // لا نمنع كتابة المسافة بحقول الأسماء
            e.preventDefault();
            if (e.repeat || this.humanLocked) return;
            if (this.enabled && !this.cueBall.inPocket) this.isCharging = true;
        });

        window.addEventListener('keyup', (e) => {
            if (e.code !== 'Space') return;
            if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
            e.preventDefault();   // يمنع المسطرة من الضغط على زر عليه تركيز
            if (this.isCharging && !this.humanLocked) this.executeShot();
        });

        // إذا انسحب التركيز من النافذة أثناء الشحن، ألغِ الشحن بدل ما تعلق العصا
        window.addEventListener('blur', () => {
            if (this.isCharging) {
                this.isCharging = false;
                this.chargePower = 0;
                this.cueStickGroup.position.x = 0;
            }
        });
    }

    setEnabled(value) {
        this.enabled = value;
        if (!value) {
            this.isCharging = false;
            this.chargePower = 0;
            this.cueStickGroup.position.x = 0;
        }
    }

    executeShot() {
        if (this.chargePower < this.MIN_POWER) {
            // ضغطة خفيفة جداً — تُلغى بدون أن تُحسب ضربة
            this.chargePower = 0;
            this.isCharging = false;
            this.cueStickGroup.position.x = 0;
            return;
        }

        const constants = this.ballManager.getPhysicsConstants();
        const referenceMass = constants.REFERENCE_MASS ?? 0.17;
        const massShotFactor = referenceMass / (this.cueBall.mass || referenceMass);

        const velocityMagnitude = this.chargePower * massShotFactor;
        this.cueBall.velocity.x = -Math.cos(this.cueAngle) * velocityMagnitude;
        this.cueBall.velocity.z = Math.sin(this.cueAngle) * velocityMagnitude;

        this.cueBall.angularVelocity.y = (Math.random() - 0.5) * 0.5;

        this.sound.playCueStrike(velocityMagnitude);
        this.cueStickGroup.position.x = 0;
        this.chargePower = 0;
        this.isCharging = false;

        if (this.onShot) this.onShot();
    }

    update() {
        if (this.isCharging) {
            if (this.chargePower < this.MAX_POWER) {
                this.chargePower += 0.2;

                const pullBackDistance = (this.chargePower / this.MAX_POWER) * 0.8;
                this.cueStickGroup.position.x = pullBackDistance;

                const extraTilt = (this.chargePower / this.MAX_POWER) * 0.05;
                this.cueStickGroup.rotation.z = (this.CUE_TILT + extraTilt);
                const tipDist = this.BALL_RADIUS + this.TIP_GAP;
                this.cueStickGroup.position.y = -tipDist * Math.sin(this.CUE_TILT + extraTilt);
            }
        } else {
            this.cueStickGroup.rotation.z = this.CUE_TILT;
            const tipDist = this.BALL_RADIUS + this.TIP_GAP;
            this.cueStickGroup.position.y = -tipDist * Math.sin(this.CUE_TILT);
        }

        if (!this.isCharging && !this.humanLocked) {
            const angleSpeed = this.keys['ShiftLeft'] || this.keys['ShiftRight'] ? 0.005 : 0.02;
            if (this.keys['ArrowLeft']) this.cueAngle += angleSpeed;
            if (this.keys['ArrowRight']) this.cueAngle -= angleSpeed;
        }

        if (this.enabled && this.cueBall.velocity.length() < 0.05 && !this.cueBall.inPocket) {

            const ballPos = this.cueBall.mesh.position;

            const verticalOffset = 0.03;
            this.cuePivot.position.set(ballPos.x, ballPos.y + verticalOffset, ballPos.z);

            this.cuePivot.rotation.y = this.cueAngle;
            this.cuePivot.visible = true;
        } else {
            this.cuePivot.visible = false;
        }
    }

    isAiming()     { return this.enabled && !this.cueBall.inPocket; }
    getCueAngle() { return this.cueAngle; }
    getChargePower() { return this.chargePower; }
    getMaxPower() { return this.MAX_POWER; }
}
