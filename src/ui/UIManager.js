import * as THREE from 'three';
import { AimGuide } from './AimGuide.js';

export class UIManager {
    constructor(scene, ballManager, cueController, tableDimensions) {
        this.scene = scene;
        this.ballManager = ballManager;
        this.cueController = cueController;
        this.tableDimensions = tableDimensions;
        this.cueBall = ballManager.getCueBall();

        this.initAimingLine();
        this.initPhysicsControls();
        this.initInstructions();
    }

    initAimingLine() {
        // خط التصويب الأبيض مع كرة شبحية ومسار الكرة المستهدفة
        this.aimGuide = new AimGuide(this.scene, this.ballManager, this.cueController);
    }

    updateAimingLine() {
        this.aimGuide.update();
    }

    initPhysicsControls() {

        const toggleBtn = document.createElement('button');
        toggleBtn.textContent = '⚙ فيزيا';
        toggleBtn.style.cssText = `
            position:fixed; top:16px; right:16px; z-index:3000;
            padding:8px 16px; border-radius:8px; border:1px solid #555;
            background:rgba(0,0,0,0.85); color:#ffff00;
            font-size:14px; font-weight:bold; cursor:pointer;
            font-family:Arial,sans-serif;
        `;
        document.body.appendChild(toggleBtn);

        const panelDiv = document.createElement('div');
        panelDiv.style.cssText = `
            position:fixed; top:52px; right:16px; width:260px;
            background:rgba(0,0,0,0.92); padding:15px;
            border-radius:8px; color:#fff; font-family:Arial,sans-serif;
            z-index:2000; border:1px solid #444; display:none;
        `;
        document.body.appendChild(panelDiv);

        let panelOpen = false;
        toggleBtn.addEventListener('click', () => {
            panelOpen = !panelOpen;
            panelDiv.style.display = panelOpen ? 'block' : 'none';
            toggleBtn.style.color = panelOpen ? '#ff4444' : '#ffff00';
            toggleBtn.textContent = panelOpen ? '✕ أغلق' : '⚙ فيزيا';
            if (!panelOpen) document.body.focus();
        });

        panelDiv.style.userSelect = 'none';

        const title = document.createElement('h3');
        title.innerText = 'Physics Control Panel';
        title.style.cssText = 'margin:0 0 15px 0; color:#ffff00; text-align:center;';
        panelDiv.appendChild(title);

        const resettableControls = [];

        const createSlider = (labelText, min, max, step, initialValue, onChangeCallback) => {
            const container = document.createElement('div');
            container.style.marginBottom = '12px';

            const label = document.createElement('label');
            label.style.cssText = 'display:block; font-size:12px;';
            label.innerText = labelText + ': ';

            const valueSpan = document.createElement('span');
            valueSpan.innerText = initialValue;
            valueSpan.style.cssText = 'color:#00ff00; float:right;';
            label.appendChild(valueSpan);

            const slider = document.createElement('input');
            slider.type = 'range';
            slider.min = min; slider.max = max;
            slider.step = step; slider.value = initialValue;
            slider.style.cssText = 'width:100%; cursor:pointer; margin-top:4px;';
            slider.tabIndex = -1;
            slider.addEventListener('focus', () => slider.blur());

            slider.oninput = (e) => {
                valueSpan.innerText = parseFloat(e.target.value).toFixed(step < 0.01 ? 3 : 2);
                onChangeCallback(parseFloat(e.target.value));
            };

            container.appendChild(label);
            container.appendChild(slider);
            panelDiv.appendChild(container);

            resettableControls.push({ slider, valueSpan, step, defaultValue: initialValue });

            return { slider, valueSpan };
        };

        const c = this.ballManager.getPhysicsConstants();

        const sep1 = document.createElement('div');
        sep1.style.cssText = 'color:#aaa; font-size:11px; border-top:1px solid #444; padding-top:6px; margin-bottom:8px;';
        sep1.textContent = '── الحركة ──';
        panelDiv.appendChild(sep1);

        createSlider('Gravity (m/s²)',   -20, 30,  0.1,   c.GRAVITY,          v => this.ballManager.setPhysicsConstants({ GRAVITY: v }));
        createSlider('Ball Restitution',   0, 1.2, 0.01,  c.RESTITUTION,      v => this.ballManager.setPhysicsConstants({ RESTITUTION: v }));
        createSlider('Wall Restitution',   0, 1.2, 0.01,  c.RESTITUTION_WALL, v => this.ballManager.setPhysicsConstants({ RESTITUTION_WALL: v }));
        createSlider('Sliding Friction',   0, 0.5, 0.01,  c.MU_SLIDING,       v => this.ballManager.setPhysicsConstants({ MU_SLIDING: v }));
        createSlider('Angular Damping', 0.9, 1.0,  0.001, c.ANGULAR_DAMPING,  v => this.ballManager.setPhysicsConstants({ ANGULAR_DAMPING: v }));
        const massControl = createSlider('⚖ Ball Mass (kg)', 0.05, 0.5, 0.01, this.ballManager.BALL_MASS,
            v => this.ballManager.setBallsMass(v));

        const sep2 = document.createElement('div');
        sep2.style.cssText = 'color:#aaa; font-size:11px; border-top:1px solid #444; padding-top:6px; margin-bottom:8px; margin-top:4px;';
        sep2.textContent = '── السرعة الزاوية──';
        panelDiv.appendChild(sep2);

        createSlider('🔄 Spin Speed ×', 0, 3.0, 0.1, c.SPIN_MULTIPLIER ?? 1.0,
            v => this.ballManager.setPhysicsConstants({ SPIN_MULTIPLIER: v }));

        const sep3 = document.createElement('div');
        sep3.style.cssText = 'color:#aaa; font-size:11px; border-top:1px solid #444; padding-top:6px; margin-bottom:8px; margin-top:4px;';
        sep3.textContent = '── قوة الضربة ──';
        panelDiv.appendChild(sep3);

        const maxPowerDefault = this.cueController.MAX_POWER;
        const maxPowerControl = createSlider('💥 أقصى قوة للضربة', 1, 30, 0.5, this.cueController.MAX_POWER,
            v => { this.cueController.MAX_POWER = v; });

        const powerReadout = document.createElement('div');
        powerReadout.style.cssText = 'font-size:12px; color:#00ff00; text-align:center; margin-bottom:10px; border:1px solid #444; border-radius:6px; padding:6px; background:rgba(255,255,255,0.04);';
        powerReadout.textContent = 'قوة الضربة الحالية: 0.00';
        panelDiv.appendChild(powerReadout);
        this.powerReadout = powerReadout;

        const resetBtn = document.createElement('button');
        resetBtn.textContent = '↺ Reset Defaults';
        resetBtn.style.cssText = `
            width:100%; margin-top:10px; padding:7px; border-radius:6px;
            border:1px solid #666; background:#222; color:#ffff00;
            font-size:13px; cursor:pointer; font-family:Arial,sans-serif;
        `;
        resetBtn.onclick = () => {

            this.ballManager.getPhysicsConstants().reset();
            this.ballManager.setBallsMass(0.17);
            this.cueController.MAX_POWER = maxPowerDefault;

            resettableControls.forEach(ctrl => {
                ctrl.slider.value = ctrl.defaultValue;
                ctrl.valueSpan.innerText = parseFloat(ctrl.defaultValue).toFixed(ctrl.step < 0.01 ? 3 : 2);
            });
        };
        panelDiv.appendChild(resetBtn);
    }

    initInstructions() {
        const instructionsDiv = document.createElement('div');
        instructionsDiv.style.position = 'fixed';
        instructionsDiv.style.bottom = '20px';
        instructionsDiv.style.left = '20px';
        instructionsDiv.style.zIndex = '1000';
        instructionsDiv.className = 'bg-ui';
        instructionsDiv.style.fontFamily = 'Arial, sans-serif';

        const rows = [
            { key: '←  →',      desc: 'تحريك زاوية العصا' },
            { key: 'Space',     desc: 'اضغط واستمر للشحن، افلت للضرب' },
            { key: 'Enter',     desc: 'تأكيد مكان الكرة البيضاء' },
            { key: 'Shift',     desc: 'تحكم دقيق وبطيء بالزاوية' },
            { key: '🖱 يسار',   desc: 'تدوير وتقريب الكاميرا' },
        ];

        const rowsHTML = rows.map(r => `
            <div style="display:flex; align-items:center; justify-content:space-between; padding:5px 0; border-bottom:1px solid rgba(255,255,255,0.08);">
                <span style="background:linear-gradient(180deg,#3a3a3a,#1e1e1e); border:1px solid #555; border-radius:5px; padding:3px 9px; font-size:12px; font-weight:bold; color:#ffff00; box-shadow:0 1px 0 rgba(255,255,255,0.1) inset, 0 2px 3px rgba(0,0,0,0.5); min-width:62px; text-align:center;">${r.key}</span>
                <span style="color:#ddd; font-size:12.5px; margin-right:10px;">${r.desc}</span>
            </div>
        `).join('');

        instructionsDiv.innerHTML = `
            <div style="background:linear-gradient(135deg, rgba(20,20,20,0.94), rgba(35,35,35,0.94)); backdrop-filter:blur(4px); padding:14px 16px; border-radius:12px; border:1px solid rgba(255,255,0,0.25); box-shadow:0 6px 18px rgba(0,0,0,0.55);">
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">
                    <span style="font-size:16px;">🎮</span>
                    <strong style="color:#ffff00; font-size:14px; letter-spacing:0.5px;">التحكم</strong>
                </div>
                ${rowsHTML}
            </div>
        `;

        document.body.appendChild(instructionsDiv);
    }

    update() {
        this.updateAimingLine();
        if (this.powerReadout) {
            const power = this.cueController.getChargePower();
            this.powerReadout.textContent = `قوة الضربة الحالية: ${power.toFixed(2)} / ${this.cueController.getMaxPower().toFixed(1)}`;
        }
    }
}
