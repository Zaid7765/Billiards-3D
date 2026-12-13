import * as THREE from 'three';
import { evaluateShot } from './Rules.js';
import { GameUI } from './GameUI.js';
import { BotPlayer, BOT_LEVELS } from './BotPlayer.js';
import { HEAD_STRING_X, FOOT_SPOT_X } from '../scene/table/Table.js';

const GROUP_NAME = { solid: 'المصمتة (1-7)', stripe: 'المخططة (9-15)' };

const AREA_X = 1.95;           // حدود وضع الكرة البيضاء
const AREA_Z = 0.98;
const FOOT_SPOT = { x: FOOT_SPOT_X, z: 0 };

export class GameManager {
    constructor({ ballManager, cueController, physicsEngine, camera, renderer }) {
        this.ballManager   = ballManager;
        this.cue           = cueController;
        this.physics       = physicsEngine;
        this.camera        = camera;
        this.renderer      = renderer;
        this.cueBall       = ballManager.getCueBall();

        this.players = [
            { name: 'اللاعب 1', group: null, pocketed: [], wins: 0 },
            { name: 'اللاعب 2', group: null, pocketed: [], wins: 0 },
        ];
        this.current  = 0;
        this.breaker  = 0;
        this.phase    = 'menu';        // menu | placing | aiming | rolling | gameover
        this.tableOpen = true;
        this.isBreak   = true;
        this.shot      = null;
        this.placeMinX = -AREA_X;
        this.placeValid = false;

        // وضع اللعب: 'pvp' لاعبين | 'bot' ضد الروبوت (اللاعب 2 = الروبوت)
        this.mode     = 'pvp';
        this.botLevel = 'medium';
        this.bot      = null;

        this._mouse   = new THREE.Vector2(0, 0);
        this._hasMouse = false;
        this._ray     = new THREE.Raycaster();
        this._plane   = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(0.61 + this.cueBall.radius));
        this._hit     = new THREE.Vector3();
        this._last    = performance.now();

        this._hookPhysics();
        this._hookInput();

        this.cue.onShot = () => this._onShot();
        this.ui = new GameUI(this);
        this.ui.setStatus('');
    }

    // ------------------------------------------------------------------
    //  ربط الفيزياء والإدخال
    // ------------------------------------------------------------------
    _hookPhysics() {
        this.physics.collisions.onBallContact = (a, b) => {
            if (this.phase !== 'rolling' || !this.shot) return;
            if (!this.shot.firstContact && (a.isCueBall || b.isCueBall)) {
                this.shot.firstContact = a.isCueBall ? b : a;
            }
        };
        this.physics.collisions.onRailContact = (ball) => {
            if (this.phase !== 'rolling' || !this.shot || !this.shot.firstContact) return;
            this.shot.railAfterContact = true;
            if (!ball.isCueBall) this.shot.railBalls.add(ball);
        };
        this.physics.pockets.onPocketed = (ball) => {
            if (this.phase !== 'rolling' || !this.shot) return;
            this.shot.pocketed.push(ball);
        };
    }

    _hookInput() {
        window.addEventListener('mousemove', (e) => {
            if (e.buttons !== 0) return;      // أثناء تدوير الكاميرا بالزر الأيسر لا تتحرك الكرة
            const r = this.renderer.domElement.getBoundingClientRect();
            this._mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
            this._hasMouse = true;
        });
        // تأكيد وضع الكرة: Enter
        window.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT') return;
            if (this.isBotTurn()) return;          // دور الروبوت: ما بنقبل تحكم من الكيبورد
            if (e.code === 'Enter') {
                if (this.phase === 'placing') {
                    this._confirmPlacement();
                } else if (this.phase === 'aiming' && this.isBreak && !this.cue.isCharging) {
                    this._enterPlacing(HEAD_STRING_X);      // تغيير مكان البيضاء خلف الخط
                }
            } else if (e.code === 'Space' && this.phase === 'placing' && !e.repeat) {
                // Space أثناء وضع الكرة: ثبّت الكرة وابدأ الشحن مباشرة
                if (this._confirmPlacement()) this.cue.isCharging = true;
            }
        });
    }

    // ------------------------------------------------------------------
    //  إدارة الجولات
    // ------------------------------------------------------------------
    setNames(names) {
        this.players[0].name = names[0];
        this.players[1].name = this.mode === 'bot' ? this.botName() : names[1];
    }

    botName() {
        return `🤖 الروبوت (${BOT_LEVELS[this.botLevel].label})`;
    }

    /** يضبط وضع اللعب: mode = 'pvp' | 'bot' ، level = easy | medium | hard */
    setMode(mode, level = this.botLevel) {
        this.mode = mode;
        this.botLevel = BOT_LEVELS[level] ? level : 'medium';
        if (mode === 'bot') {
            if (!this.bot) this.bot = new BotPlayer(this, this.botLevel);
            this.bot.setLevel(this.botLevel);
            this.players[1].name = this.botName();
        } else if (this.bot) {
            this.bot.cancel();
        }
    }

    isBotTurn() {
        return this.mode === 'bot' && this.current === 1 && this.phase !== 'menu' && this.phase !== 'gameover';
    }

    startMatch(names, opts = {}) {
        this.setMode(opts.mode || 'pvp', opts.level || this.botLevel);
        this.setNames(names);
        this.players.forEach(p => (p.wins = 0));
        this.breaker = 0;
        this.newRound(true);
    }

    /** resetBreaker=true: يبدأ نفس الكاسر (استخدام عند إلغاء الجولة)، وإلا يتبادل الكسر */
    newRound(keepBreaker = false) {
        if (!keepBreaker) this.breaker = 1 - this.breaker;
        if (this.bot) this.bot.cancel();

        this.physics.pockets.fallingBalls.clear();
        this.ballManager.resetAllBalls();
        this.players.forEach(p => { p.group = null; p.pocketed = []; });
        this.tableOpen = true;
        this.isBreak   = true;
        this.current   = this.breaker;
        this.shot      = null;

        this.ui.end.classList.remove('show');
        // الكسر: ضع البيضاء بأي مكان خلف الخط الأبيض (ممنوع تتخطاه) ثم اكسر
        this.ui.render();
        this._enterPlacing(HEAD_STRING_X);
        this.ui.toast(`🎱 ${this.players[this.current].name} يبدأ الكسر — حرّك الماوس لتحط البيضاء خلف الخط`, 'info', 4000);
    }

    // ------------------------------------------------------------------
    //  وضع الكرة البيضاء (الكسر / الكرة بيد اللاعب)
    // ------------------------------------------------------------------
    _enterPlacing(minX = -AREA_X) {
        this.phase     = 'placing';
        this.placeMinX = minX;
        this.cue.setEnabled(false);

        // أثناء الوضع تُتجاهل البيضاء بالفيزياء (حتى ما تزيح الكرات وهي تتحرك مع الماوس)
        const cb = this.cueBall;
        cb.inPocket = true;
        cb.mesh.visible = true;
        cb.velocity.set(0, 0, 0);
        cb.angularVelocity.set(0, 0, 0);

        const spot = this._findFreeSpot(Math.max(1.2, minX), 0);
        cb.mesh.position.set(spot.x, cb.initialY, spot.z);
        this._hasMouse = false;
        this._updateStatus();
        this.ui.render();
    }

    _isValidSpot(x, z) {
        if (x < this.placeMinX || x > AREA_X || Math.abs(z) > AREA_Z) return false;
        const minD = this.cueBall.radius * 2 + 0.01;
        return !this.ballManager.getBalls().some(b => {
            if (b === this.cueBall || b.inPocket) return false;
            const dx = b.mesh.position.x - x, dz = b.mesh.position.z - z;
            return dx * dx + dz * dz < minD * minD;
        });
    }

    _findFreeSpot(px, pz) {
        if (this._isValidSpot(px, pz)) return { x: px, z: pz };
        for (let r = 0.1; r < 3.5; r += 0.1) {
            for (let a = 0; a < 24; a++) {
                const x = px + Math.cos(a * Math.PI / 12) * r;
                const z = pz + Math.sin(a * Math.PI / 12) * r;
                if (this._isValidSpot(x, z)) return { x, z };
            }
        }
        return { x: px, z: pz };
    }

    _updatePlacement() {
        const cb = this.cueBall;
        if (this._hasMouse && !this.isBotTurn()) {
            this._ray.setFromCamera(this._mouse, this.camera);
            if (this._ray.ray.intersectPlane(this._plane, this._hit)) {
                const x = Math.min(AREA_X, Math.max(this.placeMinX, this._hit.x));
                const z = Math.min(AREA_Z, Math.max(-AREA_Z, this._hit.z));
                cb.mesh.position.set(x, cb.initialY, z);
            }
        }
        this.placeValid = this._isValidSpot(cb.mesh.position.x, cb.mesh.position.z);
        cb.mesh.material.emissive.setHex(this.placeValid ? 0x1f7a1f : 0x9b1111);
        cb.velocity.set(0, 0, 0);
    }

    _confirmPlacement() {
        if (!this.placeValid) {
            this.ui.toast('⛔ مكان غير صالح — الكرة فوق كرة ثانية', 'foul', 1800);
            return false;
        }
        this.cueBall.mesh.material.emissive.setHex(0x000000);
        this.cueBall.inPocket = false;
        this._enterAiming();
        return true;
    }

    // ------------------------------------------------------------------
    //  التصويب والضرب
    // ------------------------------------------------------------------
    _enterAiming() {
        this.phase = 'aiming';
        this.cue.setEnabled(true);
        this._updateStatus();
        this.ui.render();
    }

    _updateStatus() {
        const p = this.players[this.current];
        if (this.phase === 'placing') {
            const where = this.isBreak ? 'بأي مكان خلف الخط الأبيض' : 'بأي مكان بالطاولة';
            this.ui.setStatus(`🤚 ${p.name}: حرّك الماوس لوضع البيضاء ${where} — Enter للتثبيت أو Space للضرب مباشرة`, 'hand');
        } else if (this.phase === 'aiming') {
            let target = '';
            if (p.group) target = this.countOnTable(p.group) === 0 ? ' — الهدف: الكرة السوداء 8' : ` — هدفك: ${GROUP_NAME[p.group]}`;
            else target = this.isBreak ? ' — كسر! (Space للضرب، Enter لتحريك البيضاء)' : ' — أي كرة (ما عدا السوداء)';
            this.ui.setStatus(`🎯 دور ${p.name}${target}`, 'aim');
        } else if (this.phase === 'rolling') {
            this.ui.setStatus('⏳ الكرات تتحرك...', 'wait');
        } else {
            this.ui.setStatus('');
        }
    }

    /** هل لمس هالكرة أولاً يعتبر قانوني للاعب الحالي؟ (يستخدمها خط التصويب) */
    isLegalTarget(ball) {
        const p = this.players[this.current];
        if (this.isBreak) return true;
        if (this.tableOpen) return ball.group !== 'eight';
        if (this.countOnTable(p.group) === 0) return ball.group === 'eight';
        return ball.group === p.group;
    }

    countOnTable(group) {
        return this.ballManager.getBalls().filter(b => b.group === group && !b.inPocket).length;
    }

    _onShot() {
        this.phase = 'rolling';
        this.cue.setEnabled(false);
        const p = this.players[this.current];
        this.shot = {
            firstContact: null,
            pocketed: [],
            railAfterContact: false,
            railBalls: new Set(),
            jumpedObjects: [],
            cueJumped: false,
            ownRemainingBefore: p.group ? this.countOnTable(p.group) : null,
            elapsed: 0,
            settle: 0,
        };
        this._updateStatus();
    }

    // ------------------------------------------------------------------
    //  الحلقة الرئيسية
    // ------------------------------------------------------------------
    update() {
        const now = performance.now();
        const dt = Math.min((now - this._last) / 1000, 0.05);
        this._last = now;

        this.cue.humanLocked = this.isBotTurn();
        if (this.mode === 'bot' && this.bot) this.bot.update(dt);

        if (this.phase === 'placing') this._updatePlacement();
        else if (this.phase === 'rolling') this._updateRolling(dt);

        this.ui.setPower(
            this.cue.getChargePower() / this.cue.getMaxPower(),
            this.phase === 'aiming' && this.cue.isCharging
        );
    }

    _updateRolling(dt) {
        const s = this.shot;
        if (!s) return;
        s.elapsed += dt;

        const falling = this.physics.pockets.fallingBalls;
        let moving = false;

        this.ballManager.getBalls().forEach(b => {
            if (b.inPocket || falling.has(b)) return;
            const pos = b.mesh.position;
            // كرة خرجت من الطاولة
            if (pos.y < 0.2 || Math.abs(pos.x) > 2.7 || Math.abs(pos.z) > 1.7) {
                b.inPocket = true;
                b.mesh.visible = false;
                b.velocity.set(0, 0, 0);
                if (b.isCueBall) s.cueJumped = true; else s.jumpedObjects.push(b);
                return;
            }
            if (Math.hypot(b.velocity.x, b.velocity.z) > 0.03) moving = true;
        });

        if (falling.size > 0) moving = true;

        s.settle = moving ? 0 : s.settle + dt;

        if ((s.elapsed > 0.4 && s.settle > 0.35) || s.elapsed > 45) {
            // مهلة أمان: أوقف كل الكرات
            this.ballManager.getBalls().forEach(b => { b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); });
            this._finishShot();
        }
    }

    // ------------------------------------------------------------------
    //  تقييم الضربة وتطبيق القوانين
    // ------------------------------------------------------------------
    _finishShot() {
        const s    = this.shot;
        const me   = this.players[this.current];
        const opp  = this.players[1 - this.current];
        const shot = { ...s, railObjectCount: s.railBalls.size };

        const res = evaluateShot({
            shooterGroup: me.group,
            tableOpen: this.tableOpen,
            isBreak: this.isBreak,
            ownRemainingBefore: s.ownRemainingBefore,
            shot
        });

        // الكرات الساقطة تنحط بجنب اللاعب الضارب
        res.pocketedObj.forEach(b => {
            if (res.respotEight && b.number === 8) return;
            me.pocketed.push(b);
        });

        // إعادة السوداء (على الكسر) والكرات الخارجة من الطاولة
        if (res.respotEight) {
            const eight = this.ballManager.getBalls().find(b => b.number === 8);
            this._respot(eight);
        }
        s.jumpedObjects.forEach(b => this._respot(b));

        // تحديد المجموعات
        if (res.assignGroup) {
            me.group  = res.assignGroup;
            opp.group = res.assignGroup === 'solid' ? 'stripe' : 'solid';
            this.tableOpen = false;
        }

        const wasBreak = this.isBreak;
        this.isBreak = false;
        this.ui.render();

        // ---------- نهاية الجولة ----------
        if (res.gameOver) {
            const winnerIdx = res.gameOver.winner === 'shooter' ? this.current : 1 - this.current;
            const loser = this.players[1 - winnerIdx];
            const winner = this.players[winnerIdx];
            const reasons = {
                eightLegal:    `${winner.name} أسقط الكرة السوداء بعد إنهاء كل كراته`,
                eightEarly:    `${loser.name} أسقط الكرة السوداء قبل أن ينهي كراته`,
                eightWithFoul: `${loser.name} أسقط الكرة السوداء مع ارتكاب خطأ (${res.foulTexts.join('، ')})`,
            };
            this._endRound(winnerIdx, reasons[res.gameOver.reason]);
            return;
        }

        // ---------- رسائل ----------
        if (res.assignGroup) {
            this.ui.toast(`✔ ${me.name} = ${GROUP_NAME[me.group]}  |  ${opp.name} = ${GROUP_NAME[opp.group]}`, 'good', 5000);
        }
        if (res.respotEight) {
            this.ui.toast('⚫ سقطت السوداء بالكسر — أُعيدت لمكانها', 'info', 3500);
        }

        if (res.fouls.length) {
            this.ui.toast(`⚠ خطأ من ${me.name}: ${res.foulTexts.join(' + ')}\n🤚 الكرة بيد ${opp.name}`, 'foul', 6000);
            this.current = 1 - this.current;
            this._enterPlacing(-AREA_X);
        } else if (res.continueTurn) {
            if (!res.assignGroup && !res.respotEight) this.ui.toast(`✔ أحسنت ${me.name}! تكمل دورك`, 'good', 2200);
            this._enterAiming();
        } else {
            this.current = 1 - this.current;
            this.ui.toast(`🔁 الدور لـ ${this.players[this.current].name}`, 'info', 2200);
            this._enterAiming();
        }
        this.ui.render();
    }

    _respot(ball) {
        if (!ball) return;
        // ابحث عن مكان فاضي عند نقطة القدم (وراءها باتجاه −x إذا كانت مشغولة)
        const minD = ball.radius * 2 + 0.01;
        let x = FOOT_SPOT.x;
        const free = (px) => !this.ballManager.getBalls().some(b => {
            if (b === ball || b.inPocket) return false;
            const dx = b.mesh.position.x - px, dz = b.mesh.position.z - FOOT_SPOT.z;
            return dx * dx + dz * dz < minD * minD;
        });
        while (!free(x) && x > -1.95) x -= 0.05;
        ball.inPocket = false;
        ball.mesh.visible = true;
        ball.mesh.position.set(x, ball.initialY, FOOT_SPOT.z);
        ball.velocity.set(0, 0, 0);
        ball.angularVelocity.set(0, 0, 0);
    }

    _endRound(winnerIdx, reason) {
        this.phase = 'gameover';
        this.cue.setEnabled(false);
        this.players[winnerIdx].wins++;
        this.ui.setStatus('');
        this.ui.render();
        this.ui.toast(`🏆 فاز ${this.players[winnerIdx].name}!`, 'good', 3000);
        this.ui.showGameOver({ winnerIdx, reason });
    }
}
