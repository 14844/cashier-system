/*
 * Shared look for the phone pages: one icon set and the animated 3D-style scenes
 * (pure SVG + CSS, no images, no libraries). Used by the owner app, the driver app
 * and the customer's tracking page.
 */
(function (root) {
    'use strict';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // ------------------------------------------------------------------ icons (24px, stroke)
    const P = {
        tag: '<path d="M12 2H2v10l9.3 9.3a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><path d="M7 7h.01"/>',
        receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 12h5"/>',
        pot: '<path d="M3 11h18"/><path d="M5 11v4.5A4.5 4.5 0 0 0 9.5 20h5a4.5 4.5 0 0 0 4.5-4.5V11"/><path d="M9 7.5c0-1.2 1.2-1.6 1.2-3M13.5 7.5c0-1.2 1.2-1.6 1.2-3"/>',
        scooter: '<circle cx="6" cy="17" r="2.6"/><circle cx="18.5" cy="17" r="2.6"/><path d="M8.6 17h7.3M15.5 6h2.2l2.4 8.4M5.5 14.4h7.6l2.3-4.6h-4.1"/>',
        bag: '<path d="M5.5 8h13l-1.1 12.2a1 1 0 0 1-1 .8H7.6a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/><path d="m9.5 14.2 1.9 1.9 3.4-3.6"/>',
        phone: '<path d="M21 16.4v2.8a1.9 1.9 0 0 1-2 1.9A18.6 18.6 0 0 1 2.9 5 1.9 1.9 0 0 1 4.8 3h2.8a1.9 1.9 0 0 1 1.9 1.6c.1.9.4 1.7.7 2.5a1.9 1.9 0 0 1-.4 2L8.6 10.3a15 15 0 0 0 5.1 5.1l1.2-1.2a1.9 1.9 0 0 1 2-.4c.8.3 1.6.6 2.5.7a1.9 1.9 0 0 1 1.6 1.9z"/>',
        store: '<path d="M3.5 9 5 4h14l1.5 5"/><path d="M4 9v11h16V9"/><path d="M3.5 9a2.8 2.8 0 0 0 5.7 0 2.8 2.8 0 0 0 5.6 0 2.8 2.8 0 0 0 5.7 0"/><path d="M10 20v-5h4v5"/>',
        pin: '<path d="M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
        chev: '<path d="m6 9 6 6 6-6"/>',
        back: '<path d="m15 18-6-6 6-6"/>',
        check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
        x: '<path d="M6 6l12 12M18 6 6 18"/>',
        clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
        lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
        wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="3.5" y="8" width="17" height="11.5" rx="2.5"/><path d="M16 13.8h.01"/>',
        coins: '<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V7"/><path d="M9.5 16.9c.9.4 2.1.6 3.5.6 3 0 5.5-1.1 5.5-2.5v-4c0-1-1.2-1.8-3-2.2"/>',
        star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>',
        bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
        send: '<path d="m21 3-7.5 18-3.4-7.6L2.5 10z"/><path d="M21 3 10.1 13.4"/>',
        chart: '<path d="M4 4v16h16"/><path d="M8.5 15v-3M12.5 15V8M16.5 15v-5"/>',
        monitor: '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
        cart: '<circle cx="9" cy="20" r="1.2"/><circle cx="17.5" cy="20" r="1.2"/><path d="M2.5 3h2.3l2.4 12.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2L21 7.5H5.9"/>',
        logout: '<path d="M9 20.5H5.5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2H9"/><path d="m15.5 16.5 4.5-4.5-4.5-4.5M20 12H9"/>',
        live: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/>',
        undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
        map: '<path d="m9 4-5.5 2v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
        alert: '<path d="M12 3.5 2.8 19.5h18.4z"/><path d="M12 10v4M12 17h.01"/>',
        user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
        list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
        flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6.2 0-3.4 2.5-5.3 3.5-8.3 1.6 1.3 2.4 2.7 2.6 4.3 1-.8 1.6-2 1.8-3.6 2.4 1.8 5.1 4.4 5.1 7.6 0 3.6-2.5 6.2-6.5 6.2z"/>',
        sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
        moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
        mobile: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>',
        refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.5"/><path d="M20 3.5v5h-5"/>',
    };
    const I = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
    /** A glossy 3D icon tile: <span class="tile orange">icon</span> */
    const tile = (n, tone = 'orange', cls = '') => `<span class="tile ${tone} ${cls}">${I(n)}</span>`;

    // ------------------------------------------------------------------ scene parts
    const shadowGrad = (id, a = 0.35) => `<radialGradient id="${id}"><stop offset="0" stop-color="#000" stop-opacity="${a}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>`;
    const city = (op, y, h) => {
        const b = [[0, 34], [22, 52], [48, 26], [64, 60], [92, 40], [116, 70], [144, 30], [162, 48], [190, 64], [216, 36], [236, 54], [262, 28], [280, 58], [304, 42]];
        const one = (dx) => b.map(([x, hh]) => `<rect x="${x + dx}" y="${y - hh * h}" width="20" height="${hh * h}" rx="3"/>`).join('');
        return `<g class="city" fill="#fff" opacity="${op}">${one(0)}${one(320)}</g>`;
    };
    const wheel = (cx) => `<g transform="translate(${cx} 150)"><circle r="17" fill="#26201d"/><circle r="12.5" fill="#3b332f"/><circle r="8" fill="url(#scHub)"/><g class="spin" stroke="#8f857d" stroke-width="2" stroke-linecap="round"><path d="M0-7.5V7.5M-7.5 0H7.5M-5.3-5.3 5.3 5.3M5.3-5.3-5.3 5.3"/></g><circle r="2.4" fill="#fff"/></g>`;

    /** Delivery scooter. moving: riding with the street flowing; else parked with a "waiting" bubble. */
    function scooter({ initial = 'م', moving = true, bubble = false, sleep = false } = {}) {
        return `<svg class="scene sc-scooter ${moving ? 'moving' : 'parked'} ${sleep ? 'sleep' : ''}" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="scBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f1ddd0"/></linearGradient>
                <linearGradient id="scBoxF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f3e6dc"/></linearGradient>
                <linearGradient id="scJacket" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3d4a6b"/><stop offset="1" stop-color="#232c45"/></linearGradient>
                <radialGradient id="scHub" cx=".35" cy=".35"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9b0a8"/></radialGradient>
                <radialGradient id="scLight"><stop offset="0" stop-color="#fff8c8"/><stop offset="1" stop-color="#fff8c8" stop-opacity="0"/></radialGradient>
                ${shadowGrad('scShadow')}
            </defs>
            <g class="far">${city(0.13, 150, 1.1)}</g>
            <g class="near">${city(0.22, 160, 0.7)}</g>
            <path d="M0 160h320v40H0z" fill="#000" opacity=".12"/>
            <line class="lane" x1="-40" y1="183" x2="360" y2="183" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-dasharray="22 16" stroke-linecap="round"/>
            <ellipse cx="166" cy="168" rx="78" ry="8" fill="url(#scShadow)"/>
            ${moving ? '<g class="speed" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M252 92h34"/><path d="M262 112h40"/><path d="M248 132h26"/></g>' : ''}
            <g class="scoot">
                ${moving ? '<circle cx="96" cy="94" r="30" fill="url(#scLight)" class="beam"/>' : ''}
                <path d="M196 58l12-10h40l-12 10z" fill="#ffffff"/>
                <path d="M236 58l12-10v36l-12 10z" fill="#d9c4b5"/>
                <rect x="196" y="58" width="40" height="36" rx="3" fill="url(#scBoxF)"/>
                <circle cx="216" cy="76" r="10" style="fill:var(--accent)"/><text x="216" y="80.5" text-anchor="middle" font-size="12" font-weight="900" fill="#fff" font-family="Cairo, sans-serif">${esc(String(initial || 'م').trim().charAt(0))}</text>
                ${wheel(108)}${wheel(214)}
                <path d="M88 147a20 20 0 0 1 40 0" fill="none" stroke="url(#scBody)" stroke-width="6" stroke-linecap="round"/>
                <path d="M160 130c4-24 26-30 46-28 16 2 22 12 22 28z" fill="url(#scBody)"/>
                <rect x="118" y="126" width="104" height="13" rx="6.5" fill="url(#scBody)"/>
                <path d="M130 129 114 82" stroke="url(#scBody)" stroke-width="10" stroke-linecap="round"/>
                <path d="M106 80l20-5" stroke="#2b2320" stroke-width="5" stroke-linecap="round"/>
                <circle cx="112" cy="92" r="5.5" fill="#fff6b0" stroke="#e9d978"/>
                <rect x="168" y="96" width="44" height="10" rx="5" fill="#2b2320"/>
                <path d="M184 100l-24 24h-20" fill="none" stroke="#232c45" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M190 100c-6-20-20-32-36-34" fill="none" stroke="url(#scJacket)" stroke-width="16" stroke-linecap="round"/>
                <path d="M158 72l-34 7" stroke="#2f3a58" stroke-width="7" stroke-linecap="round"/>
                <g class="head"><circle cx="150" cy="50" r="15" fill="url(#scBody)"/>
                <path d="M137 49a13 13 0 0 1 12-12v12z" style="fill:var(--accent)"/>
                <path d="M136 50h14a2 2 0 0 1 2 2v3h-16z" fill="#2b2320" opacity=".85"/></g>
            </g>
            ${bubble ? `<g class="bubble"><path d="M84 14h50a12 12 0 0 1 12 12v8a12 12 0 0 1-12 12h-26l-10 9v-9h-14a12 12 0 0 1-12-12v-8a12 12 0 0 1 12-12z" fill="#fff"/>
                <circle class="b1" cx="96" cy="30" r="4.5" style="fill:var(--accent)"/><circle class="b2" cx="109" cy="30" r="4.5" style="fill:var(--accent)"/><circle class="b3" cx="122" cy="30" r="4.5" style="fill:var(--accent)"/></g>` : ''}
            ${sleep ? '<g class="zz" fill="#fff" font-family="Cairo, sans-serif" font-weight="900"><text x="170" y="34" font-size="16">z</text><text x="184" y="22" font-size="12">z</text><text x="195" y="12" font-size="9">z</text></g>' : ''}
        </svg>`;
    }

    function cooking() {
        return `<svg class="scene sc-cook" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="ckPan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a413c"/><stop offset="1" stop-color="#1f1a17"/></linearGradient>
                <radialGradient id="ckIn" cx=".5" cy=".35"><stop offset="0" stop-color="#6b5f58"/><stop offset="1" stop-color="#2a2421"/></radialGradient>
                <linearGradient id="ckFlame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd84d"/><stop offset=".6" stop-color="#ff8a2a"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></linearGradient>
                <radialGradient id="ckEgg" cx=".4" cy=".35"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#f2b33d"/></radialGradient>
                ${shadowGrad('ckShadow')}
            </defs>
            <ellipse cx="160" cy="178" rx="96" ry="10" fill="url(#ckShadow)"/>
            <path d="M92 168h136" stroke="#fff" stroke-opacity=".25" stroke-width="8" stroke-linecap="round"/>
            <g class="flames">${[120, 142, 164, 186, 204].map((x, i) => `<path style="--d:${i * 0.13}s" d="M${x} 168c-8-10-6-20 3-30 1 8 6 10 8 16 3-6 1-12 0-16 8 8 10 20 2 30z" fill="url(#ckFlame)"/>`).join('')}</g>
            <g class="pan">
                <path d="M228 118l64-14a7 7 0 0 1 3 13.6l-64 14z" fill="#2b2320"/>
                <path d="M82 120v8c0 14 35 26 78 26s78-12 78-26v-8" fill="url(#ckPan)"/>
                <ellipse cx="160" cy="120" rx="78" ry="24" fill="#5c514b"/>
                <ellipse cx="160" cy="121" rx="68" ry="19" fill="url(#ckIn)"/>
                <g class="food"><ellipse cx="136" cy="118" rx="16" ry="7" fill="#fffaf0"/><circle cx="134" cy="116.5" r="5.5" fill="url(#ckEgg)"/>
                <ellipse cx="182" cy="122" rx="15" ry="6.5" fill="#fffaf0"/><circle cx="184" cy="120.5" r="5" fill="url(#ckEgg)"/>
                <circle cx="160" cy="126" r="4" fill="#3e9b4f"/><circle cx="152" cy="112" r="3" fill="#d94a2b"/><circle cx="170" cy="111" r="3.5" fill="#3e9b4f"/></g>
            </g>
            <g class="steam" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round">
                <path style="--d:0s" d="M130 92c-10-12 10-18 0-32"/><path style="--d:.7s" d="M160 88c-10-12 10-18 0-32"/><path style="--d:1.4s" d="M190 92c-10-12 10-18 0-32"/>
            </g>
        </svg>`;
    }

    function receipt() {
        return `<svg class="scene sc-receipt" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="rcPaper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f2ebe4"/></linearGradient>
                <linearGradient id="rcOk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fd08b"/><stop offset="1" stop-color="#17834f"/></linearGradient>
                ${shadowGrad('rcShadow', 0.32)}
            </defs>
            <ellipse cx="160" cy="184" rx="70" ry="8" fill="url(#rcShadow)" class="shd"/>
            <g class="paper">
                <path d="M114 28h92a6 6 0 0 1 6 6v130l-11.5-8-11.5 8-11.5-8-11.5 8-11.5-8-11.5 8-11.5-8-11.5 8V34a6 6 0 0 1 6-6z" fill="url(#rcPaper)"/>
                <path d="M212 34v130l-6-4V40z" fill="#000" opacity=".05"/>
                <rect x="128" y="46" width="44" height="8" rx="4" style="fill:var(--accent)"/>
                <g fill="#e3d9d0"><rect x="128" y="68" width="64" height="6" rx="3"/><rect x="128" y="84" width="50" height="6" rx="3"/><rect x="128" y="100" width="58" height="6" rx="3"/></g>
                <path d="M128 122h64" stroke="#d5cabf" stroke-width="2" stroke-dasharray="4 4"/>
                <rect x="128" y="132" width="30" height="8" rx="4" fill="#cfc3b8"/><rect x="170" y="132" width="22" height="8" rx="4" fill="#2b2320"/>
            </g>
            <g class="badge"><circle cx="212" cy="40" r="24" fill="url(#rcOk)"/><circle class="ring" cx="212" cy="40" r="24" fill="none" stroke="#3fd08b" stroke-width="3"/>
                <path d="m201 40.5 7.5 7.5 15-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>
            <g class="spark" fill="#fff"><path style="--d:0s" d="M84 60l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path style="--d:.6s" d="M244 110l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path style="--d:1.2s" d="M96 128l2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/></g>
        </svg>`;
    }

    const confetti = () => `<g class="confetti">${[[60, '#ffd84d'], [92, '#fff'], [118, '#3fd08b'], [150, '#ff8a5c'], [182, '#fff'], [214, '#ffd84d'], [240, '#7cc4ff'], [266, '#fff'], [76, '#7cc4ff'], [200, '#3fd08b'], [134, '#ffd84d'], [252, '#ff8a5c']]
        .map(([x, c], i) => `<rect style="--d:${(i * 0.23).toFixed(2)}s;--x:${(i % 2 ? 1 : -1) * (6 + i)}px" x="${x}" y="-10" width="${i % 3 ? 6 : 8}" height="${i % 3 ? 10 : 6}" rx="1.5" fill="${c}"/>`).join('')}</g>`;

    function bag(bad) {
        return `<svg class="scene sc-bag ${bad ? 'bad' : ''}" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="bgF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bad ? '#d8d2cc' : '#f0cfa8'}"/><stop offset="1" stop-color="${bad ? '#b9b1aa' : '#d9a874'}"/></linearGradient>
                <linearGradient id="bgS" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${bad ? '#a39b94' : '#bd8b58'}"/><stop offset="1" stop-color="${bad ? '#8f8780' : '#a87747'}"/></linearGradient>
                <linearGradient id="bgMark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bad ? '#ff7a70' : '#3fd08b'}"/><stop offset="1" stop-color="${bad ? '#c4352c' : '#17834f'}"/></linearGradient>
                ${shadowGrad('bgShadow')}
            </defs>
            <ellipse cx="170" cy="182" rx="74" ry="9" fill="url(#bgShadow)"/>
            <g class="bag">
                <path d="M124 70h84l-4 108h-76z" fill="url(#bgF)"/>
                <path d="M208 70l22-12-4 104-22 16z" fill="url(#bgS)"/>
                <path d="M124 70l22-12h84l-22 12z" fill="${bad ? '#e6e1dc' : '#f6dcbb'}"/>
                <path d="M124 70h84v12h-84z" fill="#000" opacity=".06"/>
                <path d="M146 72c0-30 40-30 40 0" fill="none" stroke="${bad ? '#77706a' : '#8a6440'}" stroke-width="6" stroke-linecap="round"/>
                <circle cx="166" cy="126" r="24" fill="url(#bgMark)"/>
                ${bad ? '<path d="M157 117l18 18M175 117l-18 18" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' : '<path d="m155 126.5 7.5 7.5 15-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'}
            </g>
            ${bad ? '' : confetti()}
        </svg>`;
    }

    /** Coin stacks + a banknote: the driver's shift is settled. */
    function money() {
        const stack = (x, n, k) => Array.from({ length: n }, (_, i) => {
            const y = 160 - i * 13;
            return `<g class="coin" style="--d:${(k + i * 0.09).toFixed(2)}s"><path d="M${x - 30} ${y}v8c0 5 13.4 9 30 9s30-4 30-9v-8" fill="url(#mnSide)"/><ellipse cx="${x}" cy="${y}" rx="30" ry="9" fill="url(#mnTop)"/><ellipse cx="${x}" cy="${y}" rx="19" ry="5" fill="none" stroke="#c98a12" stroke-width="2" opacity=".6"/></g>`;
        }).join('');
        return `<svg class="scene sc-money" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="mnTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset="1" stop-color="#f4bf2a"/></linearGradient>
                <linearGradient id="mnSide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2a51c"/><stop offset="1" stop-color="#b9800e"/></linearGradient>
                <linearGradient id="mnNote" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fe0a8"/><stop offset="1" stop-color="#2a9d62"/></linearGradient>
                <linearGradient id="mnOk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3fd08b"/><stop offset="1" stop-color="#17834f"/></linearGradient>
                ${shadowGrad('mnShadow')}
            </defs>
            <ellipse cx="160" cy="184" rx="100" ry="9" fill="url(#mnShadow)"/>
            <g class="note"><g transform="rotate(-12 200 120)"><rect x="160" y="96" width="96" height="50" rx="7" fill="url(#mnNote)"/><rect x="167" y="103" width="82" height="36" rx="5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><circle cx="208" cy="121" r="11" fill="#fff" opacity=".85"/><text x="208" y="126" text-anchor="middle" font-size="13" font-weight="900" fill="#2a9d62" font-family="Cairo, sans-serif">ج</text></g></g>
            ${stack(118, 5, 0)}${stack(170, 3, 0.3)}
            <g class="badge"><circle cx="230" cy="52" r="24" fill="url(#mnOk)"/><circle class="ring" cx="230" cy="52" r="24" fill="none" stroke="#3fd08b" stroke-width="3"/>
                <path d="m219 52.5 7.5 7.5 15-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>
            <g class="spark" fill="#fff"><path style="--d:0s" d="M70 70l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path style="--d:.7s" d="M270 120l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>
        </svg>`;
    }

    /** The shop itself (owner home). open: lit window, orders floating out. */
    function shop({ initial = 'م', open = true } = {}) {
        const stripes = Array.from({ length: 7 }, (_, i) => `<path d="M${92 + i * 20} 74h20v20h-20z" style="fill:${i % 2 ? '#fff' : 'var(--accent)'}"/><circle cx="${102 + i * 20}" cy="94" r="10" style="fill:${i % 2 ? '#fff' : 'var(--accent)'}"/>`).join('');
        return `<svg class="scene sc-shop ${open ? 'open' : 'closed'}" viewBox="0 0 320 200" aria-hidden="true">
            <defs>
                <linearGradient id="shWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf5"/><stop offset="1" stop-color="#f0e2d6"/></linearGradient>
                <linearGradient id="shSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dcc8b8"/><stop offset="1" stop-color="#c7b09d"/></linearGradient>
                <linearGradient id="shWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${open ? '#fff3c4' : '#5d6680'}"/><stop offset="1" stop-color="${open ? '#ffc861' : '#3a4157'}"/></linearGradient>
                <linearGradient id="shDoor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3a33"/><stop offset="1" stop-color="#2b211d"/></linearGradient>
                ${shadowGrad('shShadow')}
            </defs>
            <ellipse cx="172" cy="182" rx="104" ry="10" fill="url(#shShadow)"/>
            <g class="bld">
                <path d="M232 60l26-14v118l-26 14z" fill="url(#shSide)"/>
                <path d="M88 60l26-14h144l-26 14z" fill="#fff"/>
                <rect x="88" y="60" width="144" height="118" fill="url(#shWall)"/>
                <rect x="118" y="34" width="84" height="28" rx="7" fill="#2b2320"/>
                <text x="160" y="54" text-anchor="middle" font-size="15" font-weight="900" fill="#ffb066" font-family="Cairo, sans-serif">${esc(String(initial || 'م').trim().charAt(0))}</text>
                <g class="awning">${stripes}</g>
                <rect x="100" y="112" width="58" height="46" rx="5" fill="url(#shWin)"/>
                <path d="M129 112v46M100 135h58" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>
                ${open ? '<rect class="glow" x="96" y="108" width="66" height="54" rx="9" fill="#ffd36b" opacity=".25"/>' : ''}
                <rect x="172" y="108" width="44" height="70" rx="5" fill="url(#shDoor)"/>
                <circle cx="208" cy="144" r="3" fill="#ffb066"/>
                <g class="sign"><path d="M186 116l8-8 8 8" fill="none" stroke="#8a6440" stroke-width="2"/><rect x="180" y="116" width="28" height="15" rx="3" fill="${open ? '#1fa463' : '#c63c33'}"/>
                    <text x="194" y="127.5" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fff" font-family="Cairo, sans-serif">${open ? 'مفتوح' : 'مقفول'}</text></g>
                <rect x="84" y="174" width="178" height="6" rx="3" fill="#000" opacity=".1"/>
            </g>
            ${open ? `<g class="tickets">${[0, 1, 2].map((i) => `<g style="--d:${i * 0.9}s"><rect x="${248 + (i % 2) * 18}" y="96" width="22" height="28" rx="4" fill="#fff"/><rect x="${252 + (i % 2) * 18}" y="102" width="14" height="3" rx="1.5" style="fill:var(--accent)"/><rect x="${252 + (i % 2) * 18}" y="109" width="12" height="3" rx="1.5" fill="#e3d9d0"/><rect x="${252 + (i % 2) * 18}" y="115" width="9" height="3" rx="1.5" fill="#e3d9d0"/></g>`).join('')}</g>` : ''}
            ${open ? '' : '<g class="zz" fill="#fff" font-family="Cairo, sans-serif" font-weight="900"><text x="236" y="40" font-size="18">z</text><text x="252" y="26" font-size="13">z</text><text x="264" y="15" font-size="10">z</text></g>'}
        </svg>`;
    }

    root.Scenes = { esc, I, tile, scooter, cooking, receipt, bag, money, shop };
})(self);
