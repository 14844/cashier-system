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
    const money = (n) => `${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} ج`;
    const tel = (p) => String(p || '').replace(/[^\d+]/g, '');

    function stop(icon, title, text) {
        app.innerHTML = `<div class="wait"><div><div class="big">${icon}</div><b>${esc(title)}</b><p>${esc(text)}</p></div></div>`;
    }

    let link;
    try {
        const raw = /[#&]t=([^&]+)/.exec(location.hash)[1].replace(/-/g, '+').replace(/_/g, '/');
        link = JSON.parse(decodeURIComponent(escape(atob(raw))));
        if (!link.u || !link.k || !/^[0-9a-f]{32}$/.test(link.c) || !link.x) throw new Error('bad');
    } catch (e) { stop('🔗', 'اللينك ده مش كامل', 'افتح اللينك من رسالة المحل على تليجرام تاني.'); return; }

    const CACHE = `trk-${link.c}`;
    let data = null;
    let skew = 0; // shop PC clock - this phone's clock
    let live = false;
    let heard = false;
    let openLines = false;
    let drawnStatus = null;
    try { const c = JSON.parse(localStorage.getItem(CACHE) || 'null'); if (c && c.data) { data = c.data; skew = c.skew || 0; } } catch (e) { /* no cache */ }

    const STATES = {
        new: { ico: '🧾', h: 'طلبك وصل المحل', p: 'هيتأكد ويبدأ يتجهز خلال دقايق' },
        accepted: { ico: '👨‍🍳', h: 'طلبك بيتجهز', p: 'المطبخ شغال على طلبك دلوقتي' },
        out: { ico: '🛵', h: 'طلبك في الطريق ليك', p: 'المندوب خرج بطلبك' },
        delivered: { ico: '✅', h: 'طلبك وصل', p: 'بالهنا والشفا 🙏' },
        rejected: { ico: '😔', h: 'المحل مقدرش ياخد طلبك', p: '' },
        returned: { ico: '😔', h: 'طلبك اتلغى', p: '' },
    };
    const ORDER = ['new', 'accepted', 'out', 'delivered'];
    const LABEL = { new: 'الطلب وصل المحل', accepted: 'بيتجهز في المطبخ', out: 'خرج مع المندوب', delivered: 'وصلك' };

    function draw() {
        if (!data) {
            app.innerHTML = `<div class="wait"><div><div class="spin"></div><b>بنجيب حالة طلبك…</b><p id="slow"></p></div></div>`;
            return;
        }
        const d = data;
        const st = STATES[d.status] || STATES.new;
        const bad = d.status === 'rejected' || d.status === 'returned';
        const done = d.status === 'delivered';
        const idx = ORDER.indexOf(d.status);
        const now = Date.now() + skew;
        let sub = st.p;
        if (d.status === 'out' && d.driver && d.driver.name) sub = `${d.driver.name} في الطريق بطلبك`;
        if (bad) sub = d.reason || 'كلّم المحل لو عندك أي سؤال';

        let eta = '';
        if (!bad && !done && d.etaAt) {
            const mins = Math.ceil((new Date(d.etaAt).getTime() - now) / 60000);
            eta = `<div class="eta"><div><small>${mins > 0 ? 'متوقع يوصلك حوالي' : 'المفروض يوصلك'}</small><b class="num">${mins > 0 ? esc(time(d.etaAt)) : 'خلال دقايق'}</b></div>${mins > 0 ? `<span class="mins num">~ ${mins} دقيقة</span>` : '<span class="mins">قرّب 🛵</span>'}</div>`;
        } else if (done) {
            eta = `<div class="eta"><div><small>وصلك الساعة</small><b class="num">${esc(time(d.steps.delivered || d.at))}</b></div><span class="mins" style="background:var(--green-soft);color:var(--green)">اتسلّم ✓</span></div>`;
        }

        const bar = bad ? '' : `<div class="bar ${done ? 'ok' : ''}">${ORDER.map((s, i) => `<i class="${i < idx || done ? 'done' : i === idx ? 'now' : ''}"></i>`).join('')}</div>
            <ul class="steps">${ORDER.map((s, i) => {
                const cls = i < idx || (done && i === idx) ? 'done' : i === idx ? 'now' : '';
                const at = d.steps[s];
                return `<li class="${cls}"><span class="d">${cls === 'done' ? '✓' : ''}</span>${LABEL[s]}<span class="t num">${at && (cls === 'done' || cls === 'now') ? esc(time(at)) : ''}</span></li>`;
            }).join('')}</ul>`;

        const drv = d.driver && d.driver.name ? `<section class="card"><div class="drv"><div class="ava">${esc(d.driver.name.trim().charAt(0))}</div>
            <div class="who"><small>${done ? 'وصّلهولك' : 'المندوب بتاعك'}</small><b>${esc(d.driver.name)}</b></div>
            ${d.driver.phone && !done ? `<a class="call" href="tel:${esc(tel(d.driver.phone))}">📞 كلّمه</a>` : ''}</div></section>` : '';

        const items = d.items || [];
        const count = items.reduce((s, l) => s + (Number(l.qty) || 0), 0);
        const lines = `<section class="card ${openLines ? 'open' : ''}" id="lines"><div class="ttl" id="tgl"><span>تفاصيل الطلب ${d.ticketNo ? `<em class="num">#${esc(d.ticketNo)}</em>` : ''}</span><span><em class="num">${count} صنف • ${esc(money(d.total))}</em> <span class="arr">⌄</span></span></div>
            <div class="lines">${items.map((l) => `<div class="ln"><span class="q num">${esc(l.qty)}×</span><div>${esc(l.name)}${l.variant ? ` <small style="display:inline">(${esc(l.variant)})</small>` : ''}${l.mods && l.mods.length ? `<small>${esc(l.mods.join('، '))}</small>` : ''}</div></div>`).join('')}
            ${d.deliveryFee ? `<div class="sum"><span>التوصيل</span><span class="num">${esc(money(d.deliveryFee))}</span></div>` : ''}
            <div class="sum tot"><span>الإجمالي</span><span class="num">${esc(money(d.total))}</span></div></div></section>`;

        const thanks = done ? '<section class="card thanks"><div class="big">🍽️</div><b>بالهنا والشفا!</b><p>قيّم طلبك من رسالة المحل على تليجرام — رأيك بيفرق معانا</p></section>' : '';
        const shopCall = d.shopPhone ? `<section class="card"><div class="drv"><div class="ava">🏪</div><div class="who"><small>عندك سؤال؟</small><b>${esc(d.shop)}</b></div><a class="call ghost" href="tel:${esc(tel(d.shopPhone))}">📞 المحل</a></div></section>` : '';
        const old = !live && heard === false;

        app.innerHTML = `<header class="hero s-${esc(d.status)} ${done ? 'ok' : bad ? 'bad' : ''}">
                <div class="top"><span class="shop">${esc(d.shop)}</span><span class="live ${live ? '' : 'off'}"><i></i>${live ? 'لايف' : 'بيتصل…'}</span></div>
                <div class="state"><div class="ico"><span>${st.ico}</span></div><div><h1>${esc(st.h)}</h1><p>${esc(sub)}</p></div></div>
            </header>
            <section class="card first ${done ? 'ok' : ''}">${eta}${bar}${bad ? `<div class="bad-card" style="padding:4px 0">${esc(d.reason || 'الطلب ده مش هيتوصّل')}</div>` : ''}</section>
            ${thanks}${drv}${lines}${shopCall}
            <p class="note">${old ? 'دي آخر حالة وصلتنا — بنحاول نتصل بالمحل' : 'الصفحة بتتحدّث لوحدها، مش محتاج تعمل ريفرش'}</p>`;
        // Entrance animations once; later refreshes (every 30 s) only animate a status change.
        if (drawnStatus === d.status) app.classList.add('seen'); else { app.classList.remove('seen'); drawnStatus = d.status; }
        document.getElementById('tgl').onclick = () => { openLines = !openLines; document.getElementById('lines').classList.toggle('open', openLines); };
    }

    let lastStatus = data && data.status;
    function got(d) {
        heard = true;
        skew = new Date(d.at).getTime() - Date.now();
        if (lastStatus && lastStatus !== d.status && navigator.vibrate) navigator.vibrate([40, 60, 40]);
        lastStatus = d.status;
        data = d;
        try { localStorage.setItem(CACHE, JSON.stringify({ data, skew })); } catch (e) { /* private mode */ }
        live = true;
        draw();
    }

    draw();
    let key;
    let chan;
    const rt = new Realtime({
        url: link.u, key: link.k,
        onStatus: (on) => { if (!on) { live = false; draw(); } else if (chan) chan.send('hi', {}); },
    });
    RCrypto.importKey(link.x).then((k) => {
        key = k;
        chan = rt.channel(`trk-${link.c}`, async (ev, p) => {
            if (ev !== 'st' || !p || !p.d) return;
            try { got(await RCrypto.open(key, p.d)); } catch (e) { /* not for us */ }
        });
        rt.connect();
        chan.send('hi', {});
    }).catch(() => stop('🔗', 'اللينك ده مش كامل', 'افتح اللينك من رسالة المحل على تليجرام تاني.'));

    // No answer: the shop PC is off / offline, or the order finished long ago.
    setTimeout(() => {
        if (heard) return;
        if (!data) stop('📡', 'المحل مش متصل دلوقتي', 'الصفحة هتتحدّث لوحدها أول ما يرجع. لو طلبك خلص من أكتر من ساعة، اللينك ده خلص.');
        else { live = false; draw(); }
    }, 15000);
    setInterval(() => { if (!heard && chan) chan.send('hi', {}); }, 20000);
    setInterval(() => { if (data) draw(); }, 30000); // minutes left
    document.addEventListener('visibilitychange', () => { if (!document.hidden && chan) chan.send('hi', {}); });
})();
