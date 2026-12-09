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

    const { I } = Scenes;
    const sceneOf = (d) => {
        if (d.status === 'rejected' || d.status === 'returned') return Scenes.bag(true);
        if (d.status === 'delivered') return Scenes.bag(false);
        if (d.status === 'out') return Scenes.scooter({ initial: d.shop, moving: true });
        if (d.status === 'accepted') return Scenes.cooking();
        return Scenes.receipt();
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
                : `<div class="ring-wrap"><svg class="ring" viewBox="0 0 110 110"><defs><linearGradient id="gRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--accent-hi)"/><stop offset="1" style="stop-color:var(--accent)"/></linearGradient></defs>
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
                <div class="bar-top"><div class="brand"><span class="logo">${logoOk(d) ? `<img src="${d.brand.logo}" alt="">` : esc((d.shop || 'م').trim().charAt(0))}</span><b>${esc(d.shop)}</b></div>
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

    const logoOk = (d) => !!(d && d.brand && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d.brand.logo || ''));
    /** The shop's own colours (sent with the order), light or dark like the phone. */
    function paint(d) {
        if (!window.Themes) return;
        const pal = (d && d.brand && d.brand.palette) || 'orange';
        const mode = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        Themes.apply(document.documentElement, pal, mode);
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.content = Themes.vars(pal, mode)['--accent'];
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
