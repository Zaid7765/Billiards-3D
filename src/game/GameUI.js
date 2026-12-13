const GROUP_LABEL = {
    solid:  'المصمتة 1-7',
    stripe: 'المخططة 9-15',
};

const CSS = `
.bg-ui, .bg-ui * { box-sizing: border-box; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; }
.bg-ui { direction: rtl; }

/* ---------- لوحة النتائج ---------- */
#bg-hud { position: fixed; top: 12px; left: 50%; transform: translateX(-50%);
          display: flex; gap: 14px; align-items: flex-start; z-index: 1500; pointer-events: none; }
.bg-card { width: 290px; min-height: 108px; padding: 10px 14px 12px; border-radius: 16px;
           background: linear-gradient(145deg, rgba(18,18,22,.93), rgba(34,34,42,.93));
           border: 1px solid rgba(255,255,255,.12); color: #ddd; backdrop-filter: blur(6px);
           box-shadow: 0 8px 22px rgba(0,0,0,.55); transition: all .3s; position: relative; opacity: .78; }
.bg-card.active { opacity: 1; border-color: #ffd24d; transform: translateY(2px);
           box-shadow: 0 0 0 1px rgba(255,210,77,.4), 0 0 26px rgba(255,200,0,.35), 0 8px 22px rgba(0,0,0,.6); }
.bg-card.active::after { content: '🎯 دورك'; position: absolute; top: -10px; left: 14px; font-size: 11px; font-weight: 700;
           background: linear-gradient(180deg,#ffe066,#cc9900); color: #1a1a00; padding: 2px 10px; border-radius: 10px; }
.bg-head { display: flex; align-items: center; gap: 10px; }
.bg-avatar { width: 38px; height: 38px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
             font-weight: 800; font-size: 18px; color: #111; background: linear-gradient(145deg,#fff,#bbb); flex-shrink: 0; }
.bg-card[data-i="1"] .bg-avatar { background: linear-gradient(145deg,#ffe066,#d9a400); }
.bg-name { font-size: 16px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 140px; }
.bg-meta { font-size: 12px; color: #aaa; margin-top: 2px; }
.bg-group-badge { display: inline-block; padding: 1px 8px; border-radius: 8px; background: rgba(255,255,255,.1); color: #ffe066; font-weight: 600; }
.bg-wins { margin-right: auto; font-size: 15px; font-weight: 800; color: #ffd24d; text-align: center; line-height: 1.1; }
.bg-wins small { display: block; font-size: 9px; color: #888; font-weight: 400; }
.bg-tray-label { font-size: 10.5px; color: #888; margin: 9px 0 4px; display: flex; justify-content: space-between; }
.bg-tray { display: flex; flex-wrap: wrap; gap: 4px; min-height: 26px; padding: 4px; border-radius: 10px;
           background: rgba(0,0,0,.35); border: 1px inset rgba(255,255,255,.06); }
.bg-tray:empty::before { content: '—'; color: #555; font-size: 12px; padding: 0 6px; }
.bg-chip { width: 22px; height: 22px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
           box-shadow: inset -2px -3px 4px rgba(0,0,0,.4), 0 1px 3px rgba(0,0,0,.6); animation: bg-drop .5s ease-out; }
.bg-chip i { width: 11px; height: 11px; border-radius: 50%; background: #fff; color: #111; font-size: 7.5px; font-style: normal;
             font-weight: 800; display: flex; align-items: center; justify-content: center; }
.bg-chip.foreign { opacity: .45; outline: 1.5px dashed #ff5555; outline-offset: 1px; }
@keyframes bg-drop { from { transform: translateY(-18px) scale(1.5); opacity: 0; } to { transform: none; opacity: 1; } }
.bg-vs { align-self: center; font-weight: 900; font-size: 15px; color: #ffd24d; text-shadow: 0 0 10px rgba(255,200,0,.5); }

/* ---------- الشريط والرسائل ---------- */
#bg-status { position: fixed; top: 150px; left: 50%; transform: translateX(-50%); z-index: 1400; pointer-events: none;
             padding: 7px 20px; border-radius: 20px; font-size: 14px; font-weight: 600; color: #fff; white-space: nowrap;
             background: rgba(0,0,0,.72); border: 1px solid rgba(255,255,255,.18); max-width: 92vw; overflow: hidden; text-overflow: ellipsis; }
#bg-status.hand { border-color: #4fd1ff; color: #bfeeff; box-shadow: 0 0 16px rgba(79,209,255,.35); }
#bg-status.aim  { border-color: #ffd24d; color: #fff3b0; }
#bg-status.wait { color: #aaa; }
#bg-toast { position: fixed; top: 196px; left: 50%; transform: translate(-50%,-10px); z-index: 1600; pointer-events: none;
            padding: 12px 26px; border-radius: 14px; font-size: 16px; font-weight: 700; color: #fff; text-align: center;
            max-width: 90vw; opacity: 0; transition: all .35s; white-space: pre-line; box-shadow: 0 10px 30px rgba(0,0,0,.6); }
#bg-toast.show { opacity: 1; transform: translate(-50%,0); }
#bg-toast.foul { background: linear-gradient(135deg,#8e1b1b,#c0392b); border: 1px solid #ff8a80; }
#bg-toast.good { background: linear-gradient(135deg,#14532d,#1e8f4e); border: 1px solid #86efac; }
#bg-toast.info { background: linear-gradient(135deg,#1f2937,#374151); border: 1px solid #ffd24d; }

/* ---------- شريط القوة ---------- */
#bg-power { position: fixed; bottom: 26px; left: 50%; transform: translateX(-50%); width: 340px; z-index: 1400;
            opacity: 0; transition: opacity .2s; pointer-events: none; text-align: center; color: #fff; font-size: 12px; }
#bg-power.on { opacity: 1; }
#bg-power .bar { height: 16px; border-radius: 9px; background: rgba(0,0,0,.7); border: 1px solid rgba(255,255,255,.25); overflow: hidden; margin-top: 4px; }
#bg-power .fill { height: 100%; width: 0%; background: linear-gradient(90deg,#22c55e,#eab308,#ef4444); }

/* ---------- أزرار الزاوية ---------- */
#bg-tools { position: fixed; top: 16px; left: 16px; z-index: 3000; display: flex; flex-direction: column; gap: 8px; }
.bg-btn { padding: 8px 14px; border-radius: 9px; border: 1px solid #555; background: rgba(0,0,0,.85); color: #ffff00;
          font-size: 13px; font-weight: 700; cursor: pointer; text-align: right; }
.bg-btn:hover { background: rgba(40,40,40,.95); border-color: #ffd24d; }

/* ---------- النوافذ الكاملة ---------- */
.bg-overlay { position: fixed; inset: 0; z-index: 5000; background: rgba(5,5,8,.82); backdrop-filter: blur(8px);
              display: none; align-items: center; justify-content: center; padding: 16px; }
.bg-overlay.show { display: flex; }
.bg-modal { width: min(560px, 100%); max-height: 92vh; overflow-y: auto; padding: 26px 28px; border-radius: 22px; color: #e5e5e5;
            background: linear-gradient(150deg,#15151b,#25252f); border: 1px solid rgba(255,210,77,.35);
            box-shadow: 0 20px 60px rgba(0,0,0,.8); animation: bg-pop .35s ease-out; }
@keyframes bg-pop { from { transform: scale(.9); opacity: 0; } to { transform: none; opacity: 1; } }
.bg-modal h1 { margin: 0 0 4px; font-size: 28px; color: #ffd24d; text-align: center; }
.bg-modal h2 { margin: 18px 0 6px; font-size: 16px; color: #ffd24d; }
.bg-modal p, .bg-modal li { font-size: 14px; line-height: 1.75; color: #ccc; }
.bg-modal ul { margin: 0; padding: 0 20px 0 0; }
.bg-sub { text-align: center; color: #999; font-size: 13px; margin-bottom: 18px; }
.bg-field { margin: 10px 0; }
.bg-field label { display: block; font-size: 12px; color: #aaa; margin-bottom: 4px; }
.bg-field input { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #555; background: #0d0d11; color: #fff; font-size: 16px; }
.bg-field input:focus { outline: none; border-color: #ffd24d; }
.bg-primary { width: 100%; margin-top: 18px; padding: 13px; border: none; border-radius: 12px; cursor: pointer;
              font-size: 17px; font-weight: 800; color: #1a1a00; background: linear-gradient(180deg,#ffe066,#cc9900); }
.bg-primary:hover { filter: brightness(1.1); }
.bg-secondary { width: 100%; margin-top: 10px; padding: 10px; border-radius: 12px; cursor: pointer; font-size: 14px;
                color: #ddd; background: transparent; border: 1px solid #555; }
.bg-trophy { text-align: center; font-size: 56px; margin-bottom: 4px; }
.bg-winner { text-align: center; font-size: 26px; font-weight: 800; color: #fff; }
.bg-reason { text-align: center; font-size: 14px; color: #bbb; margin: 6px 0 16px; }
.bg-result-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.bg-result-box { padding: 10px; border-radius: 12px; background: rgba(0,0,0,.35); border: 1px solid rgba(255,255,255,.08); }
.bg-result-box.win { border-color: #ffd24d; box-shadow: 0 0 14px rgba(255,200,0,.25); }
.bg-result-box b { display: block; color: #fff; font-size: 14px; margin-bottom: 4px; }
.bg-result-box .bg-tray { background: transparent; border: none; padding: 0; }
.bg-score-line { text-align: center; margin-top: 14px; font-size: 20px; font-weight: 800; color: #ffd24d; }

/* ---------- اختيار الوضع والمستوى ---------- */
.bg-modes, .bg-levels { display: flex; gap: 8px; margin: 10px 0; }
.bg-mode, .bg-level { flex: 1; padding: 11px 6px; border-radius: 12px; border: 1px solid #555; background: #0d0d11; color: #ccc;
                      font-size: 15px; font-weight: 700; cursor: pointer; transition: all .2s; }
.bg-mode:hover, .bg-level:hover { border-color: #ffd24d; color: #fff; }
.bg-mode.active, .bg-level.active { background: linear-gradient(180deg,#ffe066,#cc9900); color: #1a1a00; border-color: #ffd24d;
                      box-shadow: 0 0 14px rgba(255,200,0,.3); }
.bg-levels-label { font-size: 12px; color: #aaa; margin-top: 6px; }
.bg-level-desc { text-align: center; font-size: 12.5px; color: #9aa; min-height: 18px; margin-bottom: 4px; }
`;

export class GameUI {
    constructor(game) {
        this.game = game;
        this._toastTimer = null;
        this._startState = { mode: 'pvp', level: 'medium' };
        this._roundState = { mode: 'pvp', level: 'medium' };
        this._injectCSS();
        this._buildHUD();
        this._buildTools();
        this._buildPower();
        this._buildStart();
        this._buildRules();
        this._buildEnd();
        this._buildRound();
    }

    _injectCSS() {
        const st = document.createElement('style');
        st.textContent = CSS;
        document.head.appendChild(st);
    }

    _el(html, parent = document.body) {
        const d = document.createElement('div');
        d.innerHTML = html.trim();
        const el = d.firstChild;
        parent.appendChild(el);
        return el;
    }

    // ---------- HUD ----------
    _buildHUD() {
        const card = (i) => `
            <div class="bg-card" data-i="${i}">
                <div class="bg-head">
                    <div class="bg-avatar">${i + 1}</div>
                    <div>
                        <div class="bg-name"></div>
                        <div class="bg-meta"><span class="bg-group-badge"></span> <span class="bg-left"></span></div>
                    </div>
                    <div class="bg-wins"><span class="bg-wins-n">0</span><small>فوز</small></div>
                </div>
                <div class="bg-tray-label"><span>الكرات التي أسقطها</span><span class="bg-count">0</span></div>
                <div class="bg-tray"></div>
            </div>`;
        this.hud = this._el(`<div id="bg-hud" class="bg-ui">${card(0)}<div class="bg-vs">VS</div>${card(1)}</div>`);
        this.cards = [...this.hud.querySelectorAll('.bg-card')];
        this.status = this._el('<div id="bg-status" class="bg-ui wait"></div>');
        this.toastEl = this._el('<div id="bg-toast" class="bg-ui"></div>');
        this.hud.style.display = 'none';
    }

    _buildTools() {
        const tools = this._el(`<div id="bg-tools" class="bg-ui">
            <button class="bg-btn" id="bg-btn-rules">📖 القوانين</button>
            <button class="bg-btn" id="bg-btn-new">🔄 جولة جديدة</button>
        </div>`);
        tools.querySelectorAll('button').forEach(b => {
            b.tabIndex = -1;
            b.addEventListener('mousedown', (e) => e.preventDefault());   // لا يأخذ التركيز
        });
        tools.querySelector('#bg-btn-rules').onclick = () => this.rules.classList.add('show');
        tools.querySelector('#bg-btn-new').onclick = () => {
            if (this.game.phase === 'menu') return;
            this.openRoundDialog({ cancelling: this.game.phase !== 'gameover' });
        };
    }

    _buildPower() {
        this.power = this._el(`<div id="bg-power" class="bg-ui">
            <div>⚡ قوة الضربة <b class="bg-pw-val">0%</b></div>
            <div class="bar"><div class="fill"></div></div></div>`);
        this.powerFill = this.power.querySelector('.fill');
        this.powerVal = this.power.querySelector('.bg-pw-val');
    }

    setPower(ratio, show) {
        this.power.classList.toggle('on', show);
        const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
        this.powerFill.style.width = pct + '%';
        this.powerVal.textContent = pct + '%';
    }

    // ---------- اختيار الوضع (لاعبين / روبوت) + مستوى الروبوت ----------
    _wireModes(root, state) {
        const f2 = root.querySelector('.bg-f2');
        const lv = root.querySelector('.bg-levels-wrap');
        const desc = root.querySelector('.bg-level-desc');
        const info = {
            easy:   'روبوت مبتدئ: بيصوّب بشكل مو دقيق وبيغلط كتير',
            medium: 'روبوت متوسط: بيسقط كرات بس بيضيع أحياناً',
            hard:   'روبوت محترف: بيسقط كرات كتير ونادراً بيضيع شي بسيط'
        };
        const refresh = () => {
            root.querySelectorAll('.bg-mode').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
            root.querySelectorAll('.bg-level').forEach(b => b.classList.toggle('active', b.dataset.level === state.level));
            lv.style.display = state.mode === 'bot' ? 'block' : 'none';
            if (f2) f2.style.display = state.mode === 'bot' ? 'none' : 'block';
            desc.textContent = info[state.level];
        };
        root.querySelectorAll('.bg-mode').forEach(b => {
            b.tabIndex = -1;
            b.onclick = () => { state.mode = b.dataset.mode; refresh(); };
        });
        root.querySelectorAll('.bg-level').forEach(b => {
            b.tabIndex = -1;
            b.onclick = () => { state.level = b.dataset.level; refresh(); };
        });
        refresh();
        return refresh;
    }

    // ---------- شاشة البداية ----------
    _buildStart() {
        this.start = this._el(`<div class="bg-overlay bg-ui show"><div class="bg-modal">
            <h1>🎱 بلياردو 8-Ball</h1>
            <div class="bg-sub">العب ضد صديقك على نفس الجهاز أو ضد الروبوت</div>
            <div class="bg-modes">
                <button class="bg-mode" data-mode="pvp">👥 لاعبين</button>
                <button class="bg-mode" data-mode="bot">🤖 ضد الروبوت</button>
            </div>
            <div class="bg-levels-wrap" style="display:none">
                <div class="bg-levels-label">مستوى الروبوت</div>
                <div class="bg-levels">
                    <button class="bg-level" data-level="easy">🟢 سهل</button>
                    <button class="bg-level" data-level="medium">🟡 وسط</button>
                    <button class="bg-level" data-level="hard">🔴 صعب</button>
                </div>
                <div class="bg-level-desc"></div>
            </div>
            <div class="bg-field"><label>اسم اللاعب الأول (يكسر أولاً)</label><input id="bg-n1" maxlength="14" value="اللاعب 1"></div>
            <div class="bg-field bg-f2"><label>اسم اللاعب الثاني</label><input id="bg-n2" maxlength="14" value="اللاعب 2"></div>
            <button class="bg-primary" id="bg-go">ابدأ المباراة</button>
            <button class="bg-secondary" id="bg-start-rules">📖 اقرأ القوانين</button>
        </div></div>`);
        this._wireModes(this.start, this._startState);
        this.start.querySelectorAll('input').forEach(inp => {
            inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.start.querySelector('#bg-go').click(); });
        });
        this.start.querySelector('#bg-go').onclick = () => {
            if (document.activeElement) document.activeElement.blur();
            const n1 = this.start.querySelector('#bg-n1').value.trim() || 'اللاعب 1';
            const n2 = this.start.querySelector('#bg-n2').value.trim() || 'اللاعب 2';
            this.start.classList.remove('show');
            this.hud.style.display = 'flex';
            this.game.startMatch([n1, n2], { mode: this._startState.mode, level: this._startState.level });
        };
        this.start.querySelector('#bg-start-rules').onclick = () => this.rules.classList.add('show');
    }

    // ---------- القوانين ----------
    _buildRules() {
        this.rules = this._el(`<div class="bg-overlay bg-ui"><div class="bg-modal">
            <h1>📖 قوانين اللعبة</h1>
            <div class="bg-sub">8-Ball — النسخة النظامية</div>
            <h2>🎯 الهدف</h2>
            <p>أسقط كل كرات مجموعتك (المصمتة 1-7 أو المخططة 9-15) ثم أسقط الكرة السوداء 8 لتفوز.</p>
            <h2>💥 الكسر</h2>
            <ul>
                <li>اللاعب الأول يكسر: حرّك الماوس لتحط البيضاء بأي مكان خلف الخط الأبيض (ما بتقدر تتخطاه)، ثم Space أو Enter.</li>
                <li>الكسر القانوني: إسقاط كرة على الأقل، أو وصول ٤ كرات للحاجز.</li>
                <li>إذا سقطت السوداء بالكسر تُعاد لمكانها ولا أحد يخسر.</li>
                <li>بعد الكسر الطاولة «مفتوحة»: أول كرة تسقطها بشكل قانوني تحدد مجموعتك ومجموعة الخصم.</li>
            </ul>
            <h2>🔁 الدور</h2>
            <p>تكمل دورك طالما تسقط كرة من مجموعتك بدون خطأ. إذا ما أسقطت شي، يروح الدور للخصم.</p>
            <h2>⚠ الأخطاء (Fouls)</h2>
            <ul>
                <li>سقوط الكرة البيضاء بالحفرة.</li>
                <li>البيضاء لا تلمس أي كرة.</li>
                <li>لمس كرة الخصم أو الكرة السوداء أولاً (قبل ما تنهي كراتك).</li>
                <li>بعد الاصطدام: لا كرة سقطت ولا كرة لمست الحاجز.</li>
                <li>خروج أي كرة من الطاولة.</li>
            </ul>
            <p>عند الخطأ: الخصم يأخذ <b>الكرة بيده</b> — يضعها في أي مكان بالطاولة.</p>
            <h2>🏆 الفوز والخسارة</h2>
            <ul>
                <li>تفوز بإسقاط السوداء بعد إنهاء كل كراتك بدون خطأ.</li>
                <li><b>تخسر فوراً</b> إذا أسقطت السوداء قبل ما تنهي كراتك.</li>
                <li>تخسر إذا أسقطت السوداء مع خطأ (مثل سقوط البيضاء معها).</li>
                <li>إسقاط آخر كرة من مجموعتك والسوداء بنفس الضربة = خسارة.</li>
            </ul>
            <h2>🤖 اللعب ضد الروبوت</h2>
            <ul>
                <li><b>سهل 🟢:</b> بيصوّب بشكل مو دقيق، بيغلط كتير وأحياناً بيرتكب أخطاء.</li>
                <li><b>وسط 🟡:</b> بيسقط كرات بس بيضيع أحياناً.</li>
                <li><b>صعب 🔴:</b> بيسقط كرات كتير، ونادراً بيضيع شي بسيط.</li>
                <li>الروبوت بيلعب لحاله بنفس القوانين (بيفكر، بيصوّب، بيشحن، وبيضرب)، وفيك تغيّر المستوى من «جولة جديدة».</li>
            </ul>
            <h2>🎮 التحكم</h2>
            <ul>
                <li>← → : تحريك زاوية العصا (Shift للدقة).</li>
                <li>المسطرة (Space): اضغط واستمر للشحن، افلت للضرب. كبسة قصيرة = ضربة خفيفة.</li>
                <li>وضع الكرة: حرّك الماوس (بدون ضغط) ثم Enter للتثبيت، أو Space لتثبيتها والبدء بالشحن فوراً.</li>
                <li>الأخضر = مكان صحيح، الأحمر = مكان غير صالح. بعد خطأ الخصم الكرة بيدك بأي مكان.</li>
                <li>الزر الأيسر: تدوير الكاميرا، والعجلة للتقريب.</li>
            </ul>
            <button class="bg-primary" id="bg-rules-ok">فهمت ✔</button>
        </div></div>`);
        this.rules.querySelector('#bg-rules-ok').onclick = () => {
            if (document.activeElement) document.activeElement.blur();
            this.rules.classList.remove('show');
        };
    }

    // ---------- شاشة النهاية ----------
    _buildEnd() {
        this.end = this._el(`<div class="bg-overlay bg-ui"><div class="bg-modal">
            <div class="bg-trophy">🏆</div>
            <div class="bg-winner"></div>
            <div class="bg-reason"></div>
            <div class="bg-result-grid"></div>
            <div class="bg-score-line"></div>
            <button class="bg-primary" id="bg-again">🎱 جولة جديدة</button>
        </div></div>`);
        this.end.querySelector('#bg-again').onclick = () => {
            if (document.activeElement) document.activeElement.blur();
            this.openRoundDialog({ cancelling: false });
        };
    }

    // ---------- جولة جديدة (مع إمكانية تغيير الأسماء) ----------
    _buildRound() {
        this.round = this._el(`<div class="bg-overlay bg-ui" style="z-index:5500"><div class="bg-modal">
            <h1>🔄 جولة جديدة</h1>
            <div class="bg-sub bg-round-note"></div>
            <div class="bg-modes">
                <button class="bg-mode" data-mode="pvp">👥 لاعبين</button>
                <button class="bg-mode" data-mode="bot">🤖 ضد الروبوت</button>
            </div>
            <div class="bg-levels-wrap" style="display:none">
                <div class="bg-levels-label">مستوى الروبوت</div>
                <div class="bg-levels">
                    <button class="bg-level" data-level="easy">🟢 سهل</button>
                    <button class="bg-level" data-level="medium">🟡 وسط</button>
                    <button class="bg-level" data-level="hard">🔴 صعب</button>
                </div>
                <div class="bg-level-desc"></div>
            </div>
            <div class="bg-field"><label>اسم اللاعب الأول</label><input id="bg-r1" maxlength="14"></div>
            <div class="bg-field bg-f2"><label>اسم اللاعب الثاني</label><input id="bg-r2" maxlength="14"></div>
            <label style="display:flex;gap:8px;align-items:center;margin-top:12px;color:#bbb;font-size:13px;cursor:pointer">
                <input type="checkbox" id="bg-r-reset" style="width:auto"> تصفير نتيجة الفوز لكلا اللاعبين
            </label>
            <button class="bg-primary" id="bg-r-go">ابدأ الجولة</button>
            <button class="bg-secondary" id="bg-r-cancel">رجوع</button>
        </div></div>`);

        this._roundRefresh = this._wireModes(this.round, this._roundState);

        const go = () => {
            const g = this.game;
            g.setMode(this._roundState.mode, this._roundState.level);
            const n1 = this.round.querySelector('#bg-r1').value.trim() || g.players[0].name;
            const n2 = this.round.querySelector('#bg-r2').value.trim() || g.players[1].name;
            g.setNames([n1, n2]);
            if (this.round.querySelector('#bg-r-reset').checked) g.players.forEach(p => (p.wins = 0));
            if (document.activeElement) document.activeElement.blur();
            this.round.classList.remove('show');
            this.end.classList.remove('show');
            g.newRound(this._roundKeepBreaker);   // إلغاء جولة جارية: نفس الكاسر، بعد الفوز: يتبدّل الكسر
        };
        this.round.querySelector('#bg-r-go').onclick = go;
        this.round.querySelector('#bg-r-cancel').onclick = () => {
            if (document.activeElement) document.activeElement.blur();
            this.round.classList.remove('show');
        };
        this.round.querySelectorAll('input[type="text"], input:not([type])').forEach(inp => {
            inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
        });
    }

    openRoundDialog({ cancelling }) {
        this._roundKeepBreaker = cancelling;
        const g = this.game;
        this._roundState.mode  = g.mode;
        this._roundState.level = g.botLevel;
        this._roundRefresh();
        this.round.querySelector('#bg-r1').value = g.players[0].name;
        this.round.querySelector('#bg-r2').value = g.players[1].name;
        this.round.querySelector('#bg-r-reset').checked = false;
        this.round.querySelector('.bg-round-note').textContent = cancelling
            ? '⚠ الجولة الحالية رح تنلغي. فيك تغيّر الأسماء قبل ما تبدأ.'
            : 'فيك تغيّر الأسماء قبل ما تبدأ الجولة الجديدة.';
        this.round.classList.add('show');
        setTimeout(() => this.round.querySelector('#bg-r1').select(), 50);
    }

    showGameOver({ winnerIdx, reason }) {
        const g = this.game, w = g.players[winnerIdx];
        this.end.querySelector('.bg-winner').textContent = `🎉 فاز ${w.name}!`;
        this.end.querySelector('.bg-reason').textContent = reason;
        const grid = this.end.querySelector('.bg-result-grid');
        grid.innerHTML = g.players.map((p, i) => `
            <div class="bg-result-box ${i === winnerIdx ? 'win' : ''}">
                <b>${i === winnerIdx ? '🏆 ' : ''}${p.name}</b>
                <div style="font-size:11px;color:#888;margin-bottom:5px">${p.group ? GROUP_LABEL[p.group] : 'بدون مجموعة'}</div>
                <div class="bg-tray">${p.pocketed.map(b => this._chip(b, p)).join('')}</div>
            </div>`).join('');
        this.end.querySelector('.bg-score-line').textContent =
            `${g.players[0].name} ${g.players[0].wins}  —  ${g.players[1].wins} ${g.players[1].name}`;
        setTimeout(() => this.end.classList.add('show'), 900);
    }

    // ---------- رسم الحالة ----------
    _chip(ball, player) {
        const c = '#' + ball.colorHex.toString(16).padStart(6, '0');
        const n = ball.number;
        let bg = c;
        if (n === 8) bg = '#111';
        else if (n > 8) bg = `linear-gradient(180deg,#fff 0 24%,${c} 24% 76%,#fff 76% 100%)`;
        const foreign = player.group && ball.group !== player.group && n !== 8;
        return `<span class="bg-chip ${foreign ? 'foreign' : ''}" style="background:${bg}" title="كرة ${n}"><i>${n}</i></span>`;
    }

    render() {
        const g = this.game;
        g.players.forEach((p, i) => {
            const c = this.cards[i];
            c.classList.toggle('active', g.current === i && g.phase !== 'menu' && g.phase !== 'gameover');
            c.querySelector('.bg-name').textContent = p.name;
            c.querySelector('.bg-avatar').textContent = (g.mode === 'bot' && i === 1) ? '🤖' : (i + 1);
            c.querySelector('.bg-wins-n').textContent = p.wins;
            c.querySelector('.bg-group-badge').textContent = p.group ? GROUP_LABEL[p.group] : 'طاولة مفتوحة';
            const left = c.querySelector('.bg-left');
            if (p.group) {
                const r = g.countOnTable(p.group);
                left.textContent = r > 0 ? `· باقي ${r}` : '· الهدف: السوداء 8';
                left.style.color = r > 0 ? '#aaa' : '#ff8a80';
            } else left.textContent = '';
            c.querySelector('.bg-count').textContent = p.pocketed.length;
            c.querySelector('.bg-tray').innerHTML = p.pocketed.map(b => this._chip(b, p)).join('');
        });
    }

    setStatus(text, kind = 'wait') {
        this.status.textContent = text;
        this.status.className = `bg-ui ${kind}`;
        this.status.style.display = text ? 'block' : 'none';
    }

    toast(text, kind = 'info', ms = 4200) {
        const t = this.toastEl;
        t.textContent = text;
        t.className = `bg-ui ${kind} show`;
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => t.classList.remove('show'), ms);
    }
}
