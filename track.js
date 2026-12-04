/*
 * Customer's order tracking page. The link (from the shop's Telegram bot) carries the
 * shop's relay address, this order's secret channel and its key, after "#" so it never
 * reaches any server. The shop PC answers with the order's status, encrypted.
 */
(function () {
    'use strict';
    const app = document.getElementById('app');
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const time = (iso) => new Date(iso).toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
    const money = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
    const tel = (p) => String(p || '').replace(/[^\d+]/g, '');

    // ------------------------------------------------------------------ icons (24px, stroke)
    const P = {
        receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 12h5"/>',
        pot: '<path d="M3 11h18"/><path d="M5 11v4.5A4.5 4.5 0 0 0 9.5 20h5a4.5 4.5 0 0 0 4.5-4.5V11"/><path d="M9 7.5c0-1.2 1.2-1.6 1.2-3M13.5 7.5c0-1.2 1.2-1.6 1.2-3"/>',
        scooter: '<circle cx="6" cy="17" r="2.6"/><circle cx="18.5" cy="17" r="2.6"/><path d="M8.6 17h7.3M15.5 6h2.2l2.4 8.4M5.5 14.4h7.6l2.3-4.6h-4.1"/>',
        bag: '<path d="M5.5 8h13l-1.1 12.2a1 1 0 0 1-1 .8H7.6a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/><path d="m9.5 14.2 1.9 1.9 3.4-3.6"/>',
        phone: '<path d="M21 16.4v2.8a1.9 1.9 0 0 1-2 1.9A18.6 18.6 0 0 1 2.9 5 1.9 1.9 0 0 1 4.8 3h2.8a1.9 1.9 0 0 1 1.9 1.6c.1.9.4 1.7.7 2.5a1.9 1.9 0 0 1-.4 2L8.6 10.3a15 15 0 0 0 5.1 5.1l1.2-1.2a1.9 1.9 0 0 1 2-.4c.8.3 1.6.6 2.5.7a1.9 1.9 0 0 1 1.6 1.9z"/>',
        store: '<path d="M3.5 9 5 4h14l1.5 5"/><path d="M4 9v11h16V9"/><path d="M3.5 9a2.8 2.8 0 0 0 5.7 0 2.8 2.8 0 0 0 5.6 0 2.8 2.8 0 0 0 5.7 0"/><path d="M10 20v-5h4v5"/>',
        pin: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
        chev: '<path d="m6 9 6 6 6-6"/>',
        check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
        x: '<path d="M6 6l12 12M18 6 6 18"/>',
        clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
        lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    };
    const I = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

    // ------------------------------------------------------------------ 3D scenes (one per state)
    const city = (op, y, h) => {
        const b = [[0, 34], [22, 52], [48, 26], [64, 60], [92, 40], [116, 70], [144, 30], [162, 48], [190, 64], [216, 36], [236, 54], [262, 28], [280, 58], [304, 42]];
        const one = (dx) => b.map(([x, hh]) => `<rect x="${x + dx}" y="${y - hh * h}" width="20" height="${hh * h}" rx="3"/>`).join('');
        return `<g class="city" fill="#fff" opacity="${op}">${one(0)}${one(320)}</g>`;
    };
    const wheel = (cx) => `<g transform="translate(${cx} 150)"><circle r="17" fill="#26201d"/><circle r="12.5" fill="#3b332f"/><circle r="8" fill="url(#gHub)"/><g class="spin" stroke="#8f857d" stroke-width="2" stroke-linecap="round"><path d="M0-7.5V7.5M-7.5 0H7.5M-5.3-5.3 5.3 5.3M5.3-5.3-5.3 5.3"/></g><circle r="2.4" fill="#fff"/></g>`;
    const SCENES = {
        out: (d) => `<svg class="scene" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="gBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f1ddd0"/></linearGradient>
                <linearGradient id="gBoxF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f3e6dc"/></linearGradient>
                <linearGradient id="gJacket" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d4a6b"/><stop offset="1" stop-color="#232c45"/></linearGradient>
                <radialGradient id="gHub" cx=".35" cy=".35"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9b0a8"/></radialGradient>
                <radialGradient id="gShadow"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
                <radialGradient id="gLight"><stop offset="0" stop-color="#fff8c8"/><stop offset="1" stop-color="#fff8c8" stop-opacity="0"/></radialGradient>
            </defs>
            <g class="far">${city(0.13, 150, 1.1)}</g>
            <g class="near">${city(0.22, 160, 0.7)}</g>
            <path d="M0 160h320v40H0z" fill="#000" opacity=".12"/>
            <line class="lane" x1="-40" y1="183" x2="360" y2="183" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-dasharray="22 16" stroke-linecap="round"/>
            <ellipse cx="166" cy="168" rx="78" ry="8" fill="url(#gShadow)"/>
            <g class="speed" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M252 92h34"/><path d="M262 112h40"/><path d="M248 132h26"/></g>
            <g class="scoot">
                <circle cx="96" cy="94" r="30" fill="url(#gLight)" class="beam"/>
                <path d="M196 58l12-10h40l-12 10z" fill="#ffffff"/>
                <path d="M236 58l12-10v36l-12 10z" fill="#d9c4b5"/>
                <rect x="196" y="58" width="40" height="36" rx="3" fill="url(#gBoxF)"/>
                <circle cx="216" cy="76" r="10" fill="#e8702a"/><text x="216" y="80.5" text-anchor="middle" font-size="12" font-weight="900" fill="#fff" font-family="Cairo, sans-serif">${esc((d.shop || 'م').trim().charAt(0))}</text>
                ${wheel(108)}${wheel(214)}
                <path d="M88 147a20 20 0 0 1 40 0" fill="none" stroke="url(#gBody)" stroke-width="6" stroke-linecap="round"/>
                <path d="M160 130c4-24 26-30 46-28 16 2 22 12 22 28z" fill="url(#gBody)"/>
                <rect x="118" y="126" width="104" height="13" rx="6.5" fill="url(#gBody)"/>
                <path d="M130 129 114 82" stroke="url(#gBody)" stroke-width="10" stroke-linecap="round"/>
                <path d="M106 80l20-5" stroke="#2b2320" stroke-width="5" stroke-linecap="round"/>
                <circle cx="112" cy="92" r="5.5" fill="#fff6b0" stroke="#e9d978"/>
                <rect x="168" y="96" width="44" height="10" rx="5" fill="#2b2320"/>
                <path d="M184 100l-24 24h-20" fill="none" stroke="#232c45" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M190 100c-6-20-20-32-36-34" fill="none" stroke="url(#gJacket)" stroke-width="16" stroke-linecap="round"/>
                <path d="M158 72l-34 7" stroke="#2f3a58" stroke-width="7" stroke-linecap="round"/>
                <circle cx="150" cy="50" r="15" fill="url(#gBody)"/>
                <path d="M137 49a13 13 0 0 1 12-12v12z" fill="#e8702a"/>
                <path d="M136 50h14a2 2 0 0 1 2 2v3h-16z" fill="#2b2320" opacity=".85"/>
            </g>
        </svg>`,
        accepted: () => `<svg class="scene" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="gPan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a413c"/><stop offset="1" stop-color="#1f1a17"/></linearGradient>
                <radialGradient id="gIn" cx=".5" cy=".35"><stop offset="0" stop-color="#6b5f58"/><stop offset="1" stop-color="#2a2421"/></radialGradient>
                <linearGradient id="gFlame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd84d"/><stop offset=".6" stop-color="#ff8a2a"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></linearGradient>
                <radialGradient id="gShadow"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
                <radialGradient id="gEgg" cx=".4" cy=".35"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#f2b33d"/></radialGradient>
            </defs>
            <ellipse cx="160" cy="178" rx="96" ry="10" fill="url(#gShadow)"/>
            <path d="M92 168h136" stroke="#fff" stroke-opacity=".25" stroke-width="8" stroke-linecap="round"/>
            <g class="flames">${[120, 142, 164, 186, 204].map((x, i) => `<path style="--d:${i * 0.13}s" d="M${x} 168c-8-10-6-20 3-30 1 8 6 10 8 16 3-6 1-12 0-16 8 8 10 20 2 30z" fill="url(#gFlame)"/>`).join('')}</g>
            <g class="pan">
                <path d="M228 118l64-14a7 7 0 0 1 3 13.6l-64 14z" fill="#2b2320"/>
                <ellipse cx="160" cy="128" rx="78" ry="26" fill="url(#gPan)"/>
                <path d="M82 120v8c0 14 35 26 78 26s78-12 78-26v-8" fill="url(#gPan)"/>
                <ellipse cx="160" cy="120" rx="78" ry="24" fill="#5c514b"/>
                <ellipse cx="160" cy="121" rx="68" ry="19" fill="url(#gIn)"/>
                <g class="food"><ellipse cx="136" cy="118" rx="16" ry="7" fill="#fffaf0"/><circle cx="134" cy="116.5" r="5.5" fill="url(#gEgg)"/>
                <ellipse cx="182" cy="122" rx="15" ry="6.5" fill="#fffaf0"/><circle cx="184" cy="120.5" r="5" fill="url(#gEgg)"/>
                <circle cx="160" cy="126" r="4" fill="#3e9b4f"/><circle cx="152" cy="112" r="3" fill="#d94a2b"/><circle cx="170" cy="111" r="3.5" fill="#3e9b4f"/></g>
            </g>
            <g class="steam" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round">
                <path style="--d:0s" d="M130 92c-10-12 10-18 0-32"/><path style="--d:.7s" d="M160 88c-10-12 10-18 0-32"/><path style="--d:1.4s" d="M190 92c-10-12 10-18 0-32"/>
            </g>
        </svg>`,
        new: () => `<svg class="scene" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="gPaper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f2ebe4"/></linearGradient>
                <linearGradient id="gOk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fd08b"/><stop offset="1" stop-color="#17834f"/></linearGradient>
                <radialGradient id="gShadow"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
            </defs>
            <ellipse cx="160" cy="184" rx="70" ry="8" fill="url(#gShadow)" class="shd"/>
            <g class="paper">
                <path d="M114 28h92a6 6 0 0 1 6 6v130l-11.5-8-11.5 8-11.5-8-11.5 8-11.5-8-11.5 8-11.5-8-11.5 8V34a6 6 0 0 1 6-6z" fill="url(#gPaper)"/>
                <path d="M212 34v130l-6-4V40z" fill="#000" opacity=".05"/>
                <rect x="128" y="46" width="44" height="8" rx="4" fill="#e8702a"/>
                <g fill="#e3d9d0"><rect x="128" y="68" width="64" height="6" rx="3"/><rect x="128" y="84" width="50" height="6" rx="3"/><rect x="128" y="100" width="58" height="6" rx="3"/></g>
                <path d="M128 122h64" stroke="#d5cabf" stroke-width="2" stroke-dasharray="4 4"/>
                <rect x="128" y="132" width="30" height="8" rx="4" fill="#cfc3b8"/><rect x="170" y="132" width="22" height="8" rx="4" fill="#2b2320"/>
            </g>
            <g class="badge"><circle cx="212" cy="40" r="24" fill="url(#gOk)"/><circle class="ring" cx="212" cy="40" r="24" fill="none" stroke="#3fd08b" stroke-width="3"/>
                <path d="m201 40.5 7.5 7.5 15-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>
            <g class="spark" fill="#fff"><path style="--d:0s" d="M84 60l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path style="--d:.6s" d="M244 110l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path style="--d:1.2s" d="M96 128l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
        </svg>`,
        delivered: (d, bad) => `<svg class="scene" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="gBagF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bad ? '#d8d2cc' : '#f0cfa8'}"/><stop offset="1" stop-color="${bad ? '#b9b1aa' : '#d9a874'}"/></linearGradient>
                <linearGradient id="gBagS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${bad ? '#a39b94' : '#bd8b58'}"/><stop offset="1" stop-color="${bad ? '#8f8780' : '#a87747'}"/></linearGradient>
                <linearGradient id="gMark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bad ? '#ff7a70' : '#3fd08b'}"/><stop offset="1" stop-color="${bad ? '#c4352c' : '#17834f'}"/></linearGradient>
                <radialGradient id="gShadow"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
            </defs>
            <ellipse cx="170" cy="182" rx="74" ry="9" fill="url(#gShadow)"/>
            <g class="bag">
                <path d="M124 70h84l-4 108h-76z" fill="url(#gBagF)"/>
                <path d="M208 70l22-12-4 104-22 16z" fill="url(#gBagS)"/>
                <path d="M124 70l22-12h84l-22 12z" fill="${bad ? '#e6e1dc' : '#f6dcbb'}"/>
                <path d="M124 70h84v12h-84z" fill="#000" opacity=".06"/>
                <path d="M146 72c0-30 40-30 40 0" fill="none" stroke="${bad ? '#77706a' : '#8a6440'}" stroke-width="6" stroke-linecap="round"/>
                <circle cx="166" cy="126" r="24" fill="url(#gMark)"/>
                ${bad ? '<path d="M157 117l18 18M175 117l-18 18" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' : '<path d="m155 126.5 7.5 7.5 15-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'}
            </g>
            ${bad ? '' : `<g class="confetti">${[[60, '#ffd84d'], [92, '#fff'], [118, '#3fd08b'], [150, '#ff8a5c'], [182, '#fff'], [214, '#ffd84d'], [240, '#7cc4ff'], [266, '#fff'], [76, '#7cc4ff'], [200, '#3fd08b'], [134, '#ffd84d'], [252, '#ff8a5c']].map(([x, c], i) => `<rect style="--d:${(i * 0.23).toFixed(2)}s;--x:${(i % 2 ? 1 : -1) * (6 + i)}px" x="${x}" y="-10" width="${i % 3 ? 6 : 8}" height="${i % 3 ? 10 : 6}" rx="1.5" fill="${c}"/>`).join('')}</g>`}
        </svg>`,
    };
    const sceneOf = (d) => {
        if (d.status === 'rejected' || d.status === 'returned') return SCENES.delivered(d, true);
        return (SCENES[d.status] || SCENES.new)(d);
    };

    // ------------------------------------------------------------------ link
    function stop(icon, title, text) {
        app.innerHTML = `<div class="msg"><div class="msg-ico">${I(icon)}</div><b>${esc(title)}</b><p>${esc(text)}</p></div>`;
    }
    let link;
    try {
        const raw = /[#&]t=([^&]+)/.exec(location.hash)[1].replace(/-/g, '+').replace(/_/g, '/');
        link = JSON.parse(decodeURIComponent(escape(atob(raw))));
        if (!link.u || !link.k || !/^[0-9a-f]{32}$/.test(link.c) || !link.x) throw new Error('bad');
    } catch (e) { stop('receipt', 'اللينك ده مش كامل', 'افتح اللينك من رسالة المحل على تليجرام تاني.'); return; }

    const CACHE = `trk-${link.c}`;
    let data = null;
    let skew = 0; // shop PC clock - this phone's clock
    let live = false;
    let heard = false;
    let openLines = false;
    let drawnSig = '';
    let seenStatus = null;
    try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c && c.data) { data = c.data; skew = c.skew || 0; } } catch (e) { /* no cache */ }

    const STATES = {
        new: { h: 'طلبك وصل المحل', p: 'هيتأكد ويدخل المطبخ خلال دقايق' },
        accepted: { h: 'بنجهّز طلبك', p: 'المطبخ شغال على أكلك دلوقتي' },
        out: { h: 'طلبك في الطريق ليك', p: 'المندوب خرج بطلبك' },
        delivered: { h: 'طلبك وصل، بالهنا!', p: 'نتمنى الأكل يعجبك' },
        rejected: { h: 'المحل مقدرش ياخد طلبك', p: '' },
        returned: { h: 'طلبك اتلغى', p: '' },
    };
    const ORDER = ['new', 'accepted', 'out', 'delivered'];
    const STEP = { new: ['receipt', 'اتبعت'], accepted: ['pot', 'بيتجهز'], out: ['scooter', 'في الطريق'], delivered: ['bag', 'وصلك'] };
    const R = 46;
    const C = 2 * Math.PI * R;

    function etaParts(d) {
        const now = Date.now() + skew;
        const end = d.etaAt ? new Date(d.etaAt).getTime() : now;
        const start = new Date(d.steps.new || d.at).getTime();
        const mins = Math.max(0, Math.ceil((end - now) / 60000));
        const p = Math.min(0.97, Math.max(0.06, (now - start) / Math.max(60000, end - start)));
        return { mins, p };
    }

    function skeleton() {
        app.innerHTML = `<div class="hero"><div class="bar-top"><span class="sk" style="width:120px;height:18px"></span></div><div class="stage"><div class="sk round"></div></div></div>
            <div class="sheet"><div class="sk" style="height:110px"></div><div class="sk" style="height:70px;margin-top:12px"></div></div>`;
    }

    function draw() {
        if (!data) { skeleton(); return; }
        const d = data;
        const st = STATES[d.status] || STATES.new;
        const bad = d.status === 'rejected' || d.status === 'returned';
        const done = d.status === 'delivered';
        const idx = ORDER.indexOf(d.status);
        let sub = st.p;
        if (d.status === 'out' && d.driver && d.driver.name) sub = `${d.driver.name} جاي لك بطلبك`;
        if (bad) sub = d.reason || 'كلّم المحل لو عندك أي سؤال';
        const tone = done ? 'ok' : bad ? 'bad' : '';
        const e = etaParts(d);

        const ring = bad ? `<div class="ring-wrap"><div class="ring-ico bad">${I('x')}</div></div>`
            : done ? `<div class="ring-wrap"><div class="ring-ico ok">${I('check')}</div></div>`
                : `<div class="ring-wrap"><svg class="ring" viewBox="0 0 110 110"><defs><linearGradient id="gRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb066"/><stop offset="1" stop-color="#e8702a"/></linearGradient></defs>
                    <circle cx="55" cy="55" r="${R}" class="ring-bg"/><circle id="ringFg" cx="55" cy="55" r="${R}" class="ring-fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}"/></svg>
                    <div class="ring-in">${e.mins > 0 ? `<b id="mins" class="num">${e.mins}</b><small>دقيقة</small>` : '<b class="soon">قرّب</b>'}</div></div>`;
        const etaText = bad ? `<small>حالة الطلب</small><b>${d.status === 'returned' ? 'اتلغى' : 'مترفض'}</b><span class="hint">${I('phone')} كلّم المحل لو عندك سؤال</span>`
            : done ? `<small>وصلك الساعة</small><b class="num">${esc(time(d.steps.delivered || d.at))}</b><span class="hint">${I('clock')} من الطلب للباب في ${Math.max(1, Math.round((new Date(d.steps.delivered || d.at) - new Date(d.steps.new)) / 60000))} دقيقة</span>`
                : `<small>الوصول المتوقع</small><b class="num" id="etaT">${e.mins > 0 ? esc(time(d.etaAt)) : 'خلال دقايق'}</b><span class="hint">${I('clock')} اتطلب الساعة ${esc(time(d.steps.new))}</span>`;

        const track = bad ? '' : `<div class="track">${ORDER.map((s, i) => {
            const cls = i < idx || done ? 'done' : i === idx ? 'now' : '';
            const at = d.steps[s];
            return `${i ? `<div class="link ${i <= idx || done ? 'on' : ''}"><i></i></div>` : ''}<div class="node ${cls}"><div class="dot">${I(cls === 'done' ? 'check' : STEP[s][0])}</div><span>${STEP[s][1]}</span><em class="num">${at && cls ? esc(time(at)) : ''}</em></div>`;
        }).join('')}</div>`;

        const drv = d.driver && d.driver.name ? `<section class="card driver">
                <div class="ava"><span>${esc(d.driver.name.trim().charAt(0))}</span><i>${I('scooter')}</i></div>
                <div class="who"><small>${done ? 'وصّلهولك' : 'المندوب بتاعك'}</small><b>${esc(d.driver.name)}</b>${done ? '' : '<span class="moving"><i></i>في الطريق دلوقتي</span>'}</div>
            </section>` : '';

        const items = d.items || [];
        const count = items.reduce((s, l) => s + (Number(l.qty) || 0), 0);
        const lines = `<section class="card order ${openLines ? 'open' : ''}" id="lines">
                <button class="o-head" id="tgl"><span class="o-ico">${I('receipt')}</span><span class="o-t"><b>تفاصيل الطلب${d.ticketNo ? ` <em class="num">#${esc(d.ticketNo)}</em>` : ''}</b><small class="num">${count} صنف • ${esc(money(d.total))} جنيه</small></span>${I('chev', 'arr')}</button>
                <div class="o-body"><div class="o-in">
                    ${items.map((l) => `<div class="ln"><span class="q num">${esc(l.qty)}</span><div class="nm">${esc(l.name)}${l.variant ? ` <small>${esc(l.variant)}</small>` : ''}${l.mods && l.mods.length ? `<small class="mods">${esc(l.mods.join('، '))}</small>` : ''}</div></div>`).join('')}
                    ${d.area ? `<div class="chip">${I('pin')} التوصيل لـ ${esc(d.area)}</div>` : ''}
                    ${d.deliveryFee ? `<div class="sum"><span>التوصيل</span><span class="num">${esc(money(d.deliveryFee))} ج</span></div>` : ''}
                    <div class="sum tot"><span>الإجمالي</span><span class="num">${esc(money(d.total))} جنيه</span></div>
                </div></div>
            </section>`;

        const callDriver = d.driver && d.driver.phone && !done && !bad;
        const dock = d.shopPhone || callDriver ? `<div class="dock">${callDriver ? `<a class="btn primary" href="tel:${esc(tel(d.driver.phone))}">${I('phone')} كلّم المندوب</a>` : ''}
                ${d.shopPhone ? `<a class="btn ${callDriver ? 'ghost' : 'primary'}" href="tel:${esc(tel(d.shopPhone))}">${I('store')} ${callDriver ? 'المحل' : 'كلّم المحل'}</a>` : ''}</div>` : '';

        app.innerHTML = `<header class="hero ${tone} s-${esc(d.status)}">
                <div class="glow g1"></div><div class="glow g2"></div>
                <div class="bar-top"><div class="brand"><span class="logo">${esc((d.shop || 'م').trim().charAt(0))}</span><b>${esc(d.shop)}</b></div>
                    <span class="live ${live ? '' : 'off'}"><i></i>${live ? 'مباشر' : 'بيتصل…'}</span></div>
                <div class="stage" id="stage"><div class="tilt" id="tilt">${sceneOf(d)}</div></div>
                <div class="title"><h1>${esc(st.h)}</h1><p>${esc(sub)}</p></div>
            </header>
            <div class="sheet">
                <section class="card eta ${tone}">${ring}<div class="eta-t">${etaText}</div></section>
                ${track ? `<section class="card steps">${track}</section>` : ''}
                ${drv}${lines}
                <p class="foot">${I('lock')} ${!live && !heard ? 'دي آخر حالة وصلتنا، وبنحاول نتصل بالمحل' : 'الصفحة بتتحدّث لوحدها • لينك خاص بطلبك بس'}</p>
            </div>${dock}`;
        document.body.classList.toggle('has-dock', !!dock);
        // Entrance animations only when the status changes, not on every refresh.
        app.classList.toggle('seen', seenStatus === d.status);
        seenStatus = d.status;
        document.getElementById('tgl').onclick = () => { openLines = !openLines; document.getElementById('lines').classList.toggle('open', openLines); };
        requestAnimationFrame(() => requestAnimationFrame(() => tickEta(true)));
    }

    /** Minutes left / ring, without redrawing (keeps the animations running smoothly). */
    function tickEta(first) {
        if (!data || !data.etaAt) return;
        const e = etaParts(data);
        const fg = document.getElementById('ringFg');
        if (fg) fg.style.strokeDashoffset = (C * (1 - e.p)).toFixed(1);
        const m = document.getElementById('mins');
        if (!m) return;
        if (first) {
            const t0 = performance.now();
            const run = (t) => { const k = Math.min(1, (t - t0) / 800); m.textContent = Math.round(e.mins * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(run); };
            requestAnimationFrame(run);
        } else m.textContent = e.mins;
        if (e.mins <= 0) render(true);
    }

    function render(force) {
        const sig = JSON.stringify([data, live, heard && !live]);
        if (!force && sig === drawnSig) return;
        drawnSig = sig;
        draw();
    }

    // 3D tilt: follows the finger / phone angle a little.
    let tx = 0;
    let ty = 0;
    const tilt = () => { const t = document.getElementById('tilt'); if (t) t.style.transform = `rotateX(${ty.toFixed(2)}deg) rotateY(${tx.toFixed(2)}deg)`; };
    window.addEventListener('pointermove', (ev) => { tx = ((ev.clientX / innerWidth) - 0.5) * -14; ty = ((ev.clientY / innerHeight) - 0.5) * 10; tilt(); }, { passive: true });
    window.addEventListener('deviceorientation', (ev) => { if (ev.gamma == null) return; tx = Math.max(-10, Math.min(10, ev.gamma / 3)); ty = Math.max(-8, Math.min(8, (ev.beta - 45) / 5)); tilt(); }, { passive: true });

    let lastStatus = data && data.status;
    function got(d) {
        heard = true;
        skew = new Date(d.at).getTime() - Date.now();
        if (lastStatus && lastStatus !== d.status && navigator.vibrate) navigator.vibrate([40, 60, 40]);
        lastStatus = d.status;
        data = d;
        try { localStorage.setItem(CACHE, JSON.stringify({ data, skew })); } catch (e) { /* private mode */ }
        live = true;
        render();
    }

    render(true);
    let chan;
    const rt = new Realtime({
        url: link.u, key: link.k,
        onStatus: (on) => { if (!on) { live = false; render(); } else if (chan) chan.send('hi', {}); },
    });
    RCrypto.importKey(link.x).then((key) => {
        chan = rt.channel(`trk-${link.c}`, async (ev, p) => {
            if (ev !== 'st' || !p || !p.d) return;
            try { got(await RCrypto.open(key, p.d)); } catch (e) { /* not for us */ }
        });
        rt.connect();
        chan.send('hi', {});
    }).catch(() => stop('receipt', 'اللينك ده مش كامل', 'افتح اللينك من رسالة المحل على تليجرام تاني.'));

    // No answer: the shop PC is off / offline, or the order finished long ago.
    setTimeout(() => {
        if (heard) return;
        if (!data) stop('store', 'المحل مش متصل دلوقتي', 'الصفحة هتتحدّث لوحدها أول ما يرجع. ولو طلبك خلص من أكتر من ساعة، يبقى اللينك ده خلص.');
        else render();
    }, 15000);
    setInterval(() => { if (!heard && chan) chan.send('hi', {}); }, 20000);
    setInterval(() => tickEta(false), 15000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && chan) chan.send('hi', {}); });
})();
