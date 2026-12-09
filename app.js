/* Owner's phone app: read-only live view of the shop PC over an encrypted channel. */
(function () {
    'use strict';
    const cfg = window.REMOTE_CONFIG || {};
    const $ = (s, r = document) => r.querySelector(s);
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const money = (n) => { const v = Math.round((Number(n) || 0) * 100) / 100; return v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
    const cur = (n) => `${money(n)} <small>ج.م</small>`;
    const L = 'ar-EG-u-nu-latn';
    const time = (iso) => new Date(iso).toLocaleTimeString(L, { hour: '2-digit', minute: '2-digit' });
    const date = (iso) => new Date(iso).toLocaleDateString(L, { day: 'numeric', month: 'short' });
    const pad = (n) => String(n).padStart(2, '0');
    const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };
    const TYPE = { takeaway: 'تيك أواي', dinein: 'صالة', delivery: 'دليفري' };
    const METHOD = { cash: 'كاش', card: 'فيزا', instapay: 'إنستاباي', wallet: 'محفظة' };
    const STATUS = { paid: ['green', 'مدفوع'], unpaid: ['amber', 'لم يُحصّل'], void: ['red', 'ملغي'] };
    const I = Scenes.I;
    const tile = Scenes.tile;
    const icon = (n) => I(n === 'phone' ? 'mobile' : n); // "phone" here = the mobile device (pairing screens)

    // ------------------------------------------------------------ the shop's look (colour + logo from the PC)
    const BKEY = 'cashier-brand';
    const darkQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    let brand = null;
    try { brand = JSON.parse(localStorage.getItem(BKEY)) || null; } catch (e) { /* ignore */ }
    function paintBrand() {
        const b = brand || { palette: 'orange' };
        const mode = darkQ && darkQ.matches ? 'dark' : 'light';
        if (window.Themes) {
            Themes.apply(document.documentElement, b.palette, mode);
            const meta = document.querySelector('meta[name="theme-color"]');
            if (meta) meta.content = Themes.vars(b.palette, mode)['--accent'];
        }
        document.querySelectorAll('.brand-logo').forEach((el) => {
            if (b.logo && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(b.logo)) { el.classList.add('img'); el.innerHTML = `<img src="${b.logo}" alt="">`; }
        });
    }
    function setBrand(b) {
        if (!b || typeof b !== 'object') return;
        if (brand && brand.palette === b.palette && brand.logo === b.logo) return;
        brand = { palette: String(b.palette || 'orange'), logo: String(b.logo || '') };
        try { localStorage.setItem(BKEY, JSON.stringify(brand)); } catch (e) { /* ignore */ }
        paintBrand();
    }
    if (darkQ && darkQ.addEventListener) darkQ.addEventListener('change', paintBrand);
    paintBrand();

    // ------------------------------------------------------------ motion (light: CSS + a little JS)
    // Everything is skipped when the phone asks for less motion.
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const FX = {
        prev: {},
        haptic(ms = 8) { try { if (!calm && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } },
        /** Cards slide in one after another — only when a tab opens, never on live refreshes. */
        enter(root) {
            if (calm || !root) return;
            [...root.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 8)));
            root.classList.remove('enter'); void root.offsetWidth; root.classList.add('enter');
            clearTimeout(FX.et); FX.et = setTimeout(() => root.classList.remove('enter'), 900);
        },
        /** Numbers count from their last value to the new one. <span data-k="key" data-n="123"> */
        count(root) {
            root.querySelectorAll('[data-k]').forEach((el) => {
                const k = el.dataset.k;
                const to = Number(el.dataset.n) || 0;
                const from = k in FX.prev ? FX.prev[k] : (calm ? to : 0);
                FX.prev[k] = to;
                if (from === to || calm) { el.textContent = money(to); return; }
                const t0 = performance.now();
                const step = (t) => {
                    const p = Math.min(1, (t - t0) / 700);
                    const e = 1 - Math.pow(1 - p, 3);
                    el.textContent = money(Math.round((from + (to - from) * e) * (to % 1 ? 100 : 1)) / (to % 1 ? 100 : 1));
                    if (p < 1 && document.body.contains(el)) requestAnimationFrame(step);
                };
                requestAnimationFrame(step);
            });
        },
        /** Gentle 3D tilt that follows the finger on .tilt cards. */
        tilt(root) {
            if (calm) return;
            root.querySelectorAll('.tilt').forEach((c) => {
                c.onpointermove = (e) => {
                    const r = c.getBoundingClientRect();
                    const x = (e.clientX - r.left) / r.width - 0.5;
                    const y = (e.clientY - r.top) / r.height - 0.5;
                    c.style.transform = `perspective(700px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(0)`;
                    c.style.setProperty('--gx', `${(x + 0.5) * 100}%`); c.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
                };
                c.onpointerleave = c.onpointerup = c.onpointercancel = () => { c.style.transform = ''; };
            });
        },
        /** Big animated tick after a driver confirms a delivery. */
        success(text) {
            const d = document.createElement('div');
            d.className = 'success-pop';
            d.innerHTML = `<div class="tick"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M14 27l8 8 16-17"/></svg></div><b>${esc(text)}</b>`;
            document.body.appendChild(d);
            FX.haptic([12, 40, 18]);
            setTimeout(() => d.classList.add('out'), 1100);
            setTimeout(() => d.remove(), 1500);
        },
        /** Pull down at the top to refresh. */
        pull(onRefresh) {
            if (FX.pullOn) return;
            FX.pullOn = true;
            const ind = document.createElement('div');
            ind.id = 'ptr'; ind.innerHTML = '<svg viewBox="0 0 24 24" class="i"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>';
            document.body.appendChild(ind);
            let y0 = null; let dy = 0;
            addEventListener('touchstart', (e) => { y0 = window.scrollY <= 0 && !$('#sheet').innerHTML ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
            addEventListener('touchmove', (e) => {
                if (y0 == null) return;
                dy = Math.max(0, e.touches[0].clientY - y0);
                ind.style.transform = `translate(-50%, ${Math.min(dy, 90) - 50}px) rotate(${dy * 3}deg)`;
                ind.style.opacity = Math.min(1, dy / 70);
            }, { passive: true });
            addEventListener('touchend', () => {
                if (y0 == null) return;
                if (dy > 70) { FX.haptic(); ind.classList.add('spin'); onRefresh(); setTimeout(() => ind.classList.remove('spin'), 700); }
                ind.style.transform = ''; ind.style.opacity = 0; y0 = null;
            });
        },
        /** The sliding highlight behind the active tab. */
        tabs() {
            const bar = $('.tabs'); const on = bar && bar.querySelector('.on'); const ind = bar && bar.querySelector('.ind');
            if (ind && !on) ind.style.width = '0'; // a page outside the tab bar (offers)
            if (!on || !ind) return;
            ind.style.width = `${on.offsetWidth - 12}px`;
            ind.style.transform = `translateX(${on.offsetLeft + 6}px)`;
        },
    };
    const N = (k, n) => `<span class="num" data-k="${k}" data-n="${Number(n) || 0}">${money(k in FX.prev ? FX.prev[k] : 0)}</span>`;
    const openFolds = new Set(JSON.parse(localStorage.getItem('cashier-folds') || '[]'));
    const fold = (id, title, body, badge = '') => `<details class="card fold" data-fold="${id}" ${openFolds.has(id) ? 'open' : ''}><summary><span>${title}</span>${badge}<svg class="i chev" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></summary><div class="fold-b">${body}</div></details>`;
    function bindFolds(root) {
        root.querySelectorAll('[data-fold]').forEach((d) => {
            d.ontoggle = () => {
                if (d.open) openFolds.add(d.dataset.fold); else openFolds.delete(d.dataset.fold);
                try { localStorage.setItem('cashier-folds', JSON.stringify([...openFolds])); } catch (e) { /* ignore */ }
            };
        });
    }
    const skeleton = () => `<div class="sk hero-sk"></div><div class="kpis"><div class="sk"></div><div class="sk"></div></div><div class="sk" style="height:120px"></div>`;

    const STORE = 'cashier-remote-v1';
    let link = null;
    try { link = JSON.parse(localStorage.getItem(STORE)); } catch (e) { /* ignore */ }

    let rt = null;
    let chan = null;
    let key = null;
    let tab = 'live';
    let live = null;
    let liveAt = 0;
    let heardAt = 0; // last message from the PC (any kind)
    let startedAt = 0;
    let screenOn = false;
    let screenBig = false;
    let screen = null;
    const pending = new Map();

    function toast(msg) {
        const t = $('#toast');
        t.innerHTML = `<div>${esc(msg)}</div>`;
        clearTimeout(toast.t);
        toast.t = setTimeout(() => { t.innerHTML = ''; }, 3000);
    }

    // One website for every shop: the shop's connection comes from the pairing link (QR).
    let invite = null;
    const m0 = /[#&]p=([A-Za-z0-9_-]+)/.exec(location.hash || '');
    if (m0) {
        try {
            const b = m0[1].replace(/-/g, '+').replace(/_/g, '/');
            invite = JSON.parse(atob(b + '='.repeat((4 - (b.length % 4)) % 4)));
        } catch (e) { invite = null; }
        history.replaceState(null, '', location.pathname);
    }
    // A freshly scanned QR always wins over an old saved link (the PC may have forgotten that one).
    if (invite && invite.c && link) { try { localStorage.removeItem(STORE); } catch (e) { /* ignore */ } link = null; }
    const conn = invite && invite.u ? { url: invite.u, key: invite.k }
        : link && link.supabaseUrl ? { url: link.supabaseUrl, key: link.anonKey }
            : cfg.supabaseUrl ? { url: cfg.supabaseUrl, key: cfg.anonKey } : null;
    if (!conn) {
        $('#app').innerHTML = `<div class="pair">
            <div class="logo">${icon('phone')}</div>
            <h1>اربط موبايلك بالمحل</h1>
            <p class="muted" style="font-weight:600">على كمبيوتر الكاشير: الإعدادات ← السحابة وربط الموبايل ← ربط موبايل جديد. افتح كاميرا الموبايل ووجّهها على المربع اللي هيظهر، ودوس على الرابط.</p>
            <p class="muted" style="font-weight:600">أو الصق رابط الربط هنا:</p>
            <input class="input" id="paste" dir="ltr" placeholder="https://...#p=...">
            <button class="btn primary block" id="go">ربط</button></div>`;
        $('#go').onclick = () => { const v = $('#paste').value.trim(); const i = v.indexOf('#'); if (i >= 0) { location.hash = v.slice(i); location.reload(); } };
        return;
    }
    rt = new Realtime({ url: conn.url, key: conn.key, onStatus: () => { drawTop(); drawOffline(); } });
    rt.connect();

    // Without internet nothing is shown: a full-screen notice until it comes back.
    const bootAt = Date.now();
    function drawOffline() {
        // A driver keeps working offline: his taps are saved on the phone and sent later.
        const off = !(link && link.role === 'driver') && (!navigator.onLine || (!rt.connected && Date.now() - bootAt > 4000));
        let el = $('#offline');
        if (!off) { if (el) el.remove(); return; }
        if (el) return;
        el = document.createElement('div');
        el.id = 'offline';
        el.className = 'offline';
        el.innerHTML = `<div class="ic"><svg class="i" viewBox="0 0 24 24"><path d="M12 20h.01"/><path d="M8.5 16.43a5 5 0 0 1 7 0"/><path d="M5 12.86a10 10 0 0 1 5.17-2.69"/><path d="M19 12.86a10 10 0 0 0-2-1.43"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="m2 2 20 20"/></svg></div>
            <h2>مفيش اتصال بالإنترنت</h2>
            <p class="muted" style="font-weight:600">اتأكد من الواي فاي أو بيانات الموبايل.<br>الصفحة هتفتح لوحدها أول ما النت يرجع.</p>`;
        document.body.appendChild(el);
    }
    window.addEventListener('online', () => { rt.backoff = 1000; rt.retry(); drawOffline(); });
    window.addEventListener('offline', drawOffline);
    setInterval(drawOffline, 2000);

    // ------------------------------------------------------------ pairing
    function pairScreen(err) {
        $('#app').innerHTML = `<form class="pair" autocomplete="off">
            <div class="logo">${icon('phone')}</div>
            <h1>اربط موبايلك بالمحل</h1>
            <p class="muted" style="font-weight:600">على كمبيوتر الكاشير: الإعدادات ← ربط الموبايل ← ربط موبايل جديد، واكتب الكود اللي هيظهر.</p>
            <input class="input code" name="code" placeholder="XXXXX-XXXXX" maxlength="11" autocapitalize="characters" required>
            <input class="input" name="name" placeholder="اسم الموبايل (مثلاً: موبايل أحمد)" value="موبايل المدير">
            ${err ? `<div class="pill red" style="align-self:flex-start">${esc(err)}</div>` : ''}
            <button class="btn primary block" type="submit">ربط</button>
        </form>`;
        $('form').onsubmit = async (e) => {
            e.preventDefault();
            const code = RCrypto.normCode(e.target.code.value);
            if (code.length !== 10) return toast('الكود 10 حروف وأرقام');
            const btn = e.target.querySelector('button');
            btn.disabled = true;
            btn.textContent = 'بيربط…';
            try { await pair(code, e.target.name.value.trim() || 'موبايل'); } catch (x) { pairScreen(x.message); }
        };
    }

    async function pair(code, name) {
        const pkey = await RCrypto.pairKey(code);
        const topic = await RCrypto.pairTopic(code);
        const data = await new Promise((resolve, reject) => {
            const c = rt.channel(topic, async (ev, p) => {
                if (ev !== 'welcome' || !p || !p.d) return;
                try { resolve(await RCrypto.open(pkey, p.d)); } catch (e) { /* not for us */ }
            });
            const hello = async () => c.send('hello', { d: await RCrypto.seal(pkey, { name }) });
            hello();
            const again = setInterval(hello, 4000);
            setTimeout(() => { clearInterval(again); c.leave(); reject(new Error('مفيش رد — اتأكد من الكود وإن الكمبيوتر متصل بالنت')); }, 25000);
            pair.done = () => { clearInterval(again); setTimeout(() => c.leave(), 500); };
        });
        link = { deviceId: data.deviceId, channel: data.channel, key: data.key, shop: data.shop, supabaseUrl: conn.url, anonKey: conn.key, role: data.role || 'owner', driverName: data.driverName || '' };
        // The PC answered on the pairing channel. Before saying "linked", prove the real link works:
        // a full round trip on this phone's own encrypted channel. Only then is it saved (PC side too).
        const btn = $('form.pair button');
        if (btn) btn.textContent = 'بيتأكد من الربط…';
        await openChannel();
        let ok = null;
        for (let i = 0; i < 4 && !ok; i++) {
            try { ok = await call('ping', {}, 6000); } catch (e) { /* channel still joining: try again */ }
        }
        pair.done();
        if (!ok) {
            if (chan) chan.leave();
            chan = null; link = null;
            throw new Error('الكمبيوتر رد بس الربط مكملش — اعمل كود جديد من الكمبيوتر وجرّب تاني');
        }
        setBrand(ok.brand || data.brand);
        try { localStorage.setItem(STORE, JSON.stringify(link)); } catch (e) { /* ignore */ }
        toast('اتربط ✅');
        start();
    }

    // ------------------------------------------------------------ linked
    async function openChannel() {
        if (chan) return;
        key = await RCrypto.importKey(link.key);
        chan = rt.channel(`pos-${link.channel}`, async (ev, p) => {
            if (ev !== 'm' || !p || !p.d) return;
            let m;
            try { m = await RCrypto.open(key, p.d); } catch (e) { return; }
            heardAt = Date.now();
            if (m.t === 'res') {
                const r = pending.get(m.id);
                if (r) { pending.delete(m.id); m.ok ? r.resolve(m.data) : r.reject(new Error(m.error || 'خطأ')); }
            } else if (m.t === 'live') {
                const first = !live;
                live = m.data; liveAt = Date.now(); setBrand(live.brand); drawTop();
                if (tab === 'live') { drawLive(); if (first) FX.enter($('#main')); }
            } else if (m.t === 'screen') {
                screen = m; const img = $('#scr'); if (img) img.src = `data:image/jpeg;base64,${m.jpg}`;
                const at = $('#scr-at'); if (at) at.textContent = time(m.at);
            } else if (m.t === 'driver') {
                setHome(m.data); liveAt = Date.now(); drawDriver();
            } else if (m.t === 'revoked') {
                forget('الموبايل ده اتفصل من الكمبيوتر');
            }
        });
    }

    async function start() {
        startedAt = Date.now();
        await openChannel();
        if (link.role === 'driver') { driverShell(); return; }
        shell();
        watch();
        setInterval(watch, 10000);
        setInterval(drawTop, 5000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) watch(); });
    }

    async function send(obj) { chan.send('m', { d: await RCrypto.seal(key, obj) }); }
    function watch() { if (!document.hidden && chan) send({ t: 'watch', screen: tab === 'live' && screenOn }); }
    function call(m, p, wait = 15000) {
        const id = Math.random().toString(36).slice(2);
        return new Promise((resolve, reject) => {
            pending.set(id, { resolve, reject });
            send({ t: 'req', id, m, p });
            setTimeout(() => { if (pending.delete(id)) reject(new Error('الكمبيوتر مش بيرد — ممكن يكون مقفول أو النت فاصل')); }, wait);
        });
    }
    function forget(msg) {
        try { localStorage.removeItem(STORE); localStorage.removeItem('cashier-driver-home'); localStorage.removeItem(BKEY); } catch (e) { /* ignore */ } // customers' addresses don't stay on an unlinked phone
        brand = null; paintBrand();
        if (chan) chan.leave();
        link = null; chan = null;
        pairScreen(msg);
    }

    function shell() {
        $('#app').innerHTML = `<header class="top"><span class="brand-logo" id="logo">${esc((link.shop || 'م').trim().charAt(0))}</span><h1 id="shop">${esc(link.shop || 'المحل')}</h1><span id="status"></span>
            <button id="offers-btn" aria-label="العروض">${I('tag')}</button><button id="out" aria-label="خروج">${icon('logout')}</button></header>
            <main id="main"></main>
            <nav class="tabs"><span class="ind"></span>${[['live', 'الرئيسية', 'live'], ['orders', 'الطلبات', 'receipt'], ['telegram', 'تليجرام', 'send'], ['reports', 'التقارير', 'chart'], ['shifts', 'الورديات', 'clock']]
                .map(([id, l, i]) => `<button data-tab="${id}" class="${tab === id ? 'on' : ''}">${icon(i)}<span>${l}</span></button>`).join('')}</nav>`;
        $('.tabs').onclick = (e) => { const b = e.target.closest('[data-tab]'); if (b) { FX.haptic(); go(b.dataset.tab); } };
        window.addEventListener('resize', FX.tabs);
        FX.pull(() => { FX.prev = {}; go(tab); });
        $('#offers-btn').onclick = () => { FX.haptic(); go('offers'); };
        $('#out').onclick = () => {
            if (!confirm('تفصل الموبايل ده عن المحل؟ هتحتاج تربطه تاني من الكمبيوتر.')) return;
            send({ t: 'bye' }).finally(() => setTimeout(() => forget(), 300));
        };
        drawTop();
        paintBrand();
        go(tab);
    }

    function drawTop() {
        const el = $('#status');
        if (!el) return;
        const fresh = Date.now() - liveAt < 25000;
        el.innerHTML = !rt.connected ? '<span class="pill red"><span class="dot"></span>مفيش نت</span>'
            : fresh ? '<span class="pill green"><span class="dot"></span>مباشر</span>'
                : `<span class="pill amber"><span class="dot"></span>${live ? `آخر تحديث ${time(live.at)}` : 'مستني الكمبيوتر…'}</span>`;
        if (live && $('#shop')) $('#shop').textContent = live.shop;
        relinkHint();
    }

    /**
     * Connected, but the PC never answered since this page opened: either the PC is off,
     * or it no longer knows this phone (unlinked, reinstalled, new data). Offer a fresh link
     * instead of waiting forever.
     */
    function relinkHint() {
        const show = link && rt.connected && !heardAt && Date.now() - startedAt > 30000;
        let el = $('#relink');
        if (!show) { if (el) el.remove(); return; }
        if (el) return;
        el = document.createElement('div');
        el.id = 'relink';
        el.className = 'card';
        el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:84px;z-index:50;border:1px solid var(--amber)';
        el.innerHTML = `<b>الكمبيوتر مش بيرد على الموبايل ده</b>
            <p class="muted" style="font-weight:600;margin:6px 0 10px">لو الكمبيوتر شغال وعليه نت، يبقى الموبايل ده محتاج يتربط من جديد: على الكمبيوتر الإعدادات ← ربط موبايل جديد، وصوّر الـ QR.</p>
            <button class="btn primary block" id="relink-go">اربط من جديد</button>`;
        document.body.appendChild(el);
        $('#relink-go').onclick = () => { el.remove(); forget(); };
    }

    function go(t) {
        tab = t;
        document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
        window.scrollTo(0, 0);
        FX.tabs();
        ({ live: drawLive, orders: drawOrders, telegram: drawTelegram, reports: drawReports, shifts: drawShifts, offers: drawOffers })[t]();
        FX.enter($('#main'));
        watch();
    }

    // ------------------------------------------------------------ live
    function drawLive() {
        const m = $('#main');
        if (!live) { m.innerHTML = skeleton(); return; }
        const s = live.shift;
        const c = live.cart;
        const mins = (t) => Math.round((Date.now() - new Date(t)) / 60000);
        const dels = live.deliveries || [];
        const late = dels.filter((d) => d.status === 'out' && mins(d.outAt) >= 45);
        const tgToday = (live.telegram || []).filter((x) => new Date(x.createdAt).toDateString() === new Date().toDateString());
        const tgNew = (live.telegram || []).filter((x) => x.status === 'new').length;
        const reds = (live.alerts || []).filter((a) => a.level === 'red' && Date.now() - new Date(a.at) < 3 * 3600000);
        const leaks = s && s.unhanded ? s.unhanded.filter((u) => u.settled) : [];
        const fb = live.feedback || [];
        const fbAvg = fb.length ? Math.round((fb.reduce((a, f) => a + f.stars, 0) / fb.length) * 10) / 10 : null;
        // Only what needs the owner now — the rest is folded below. [tone, icon, text, tab]
        const todo = [
            live.clockProblem && ['red', 'clock', 'ساعة الكمبيوتر غلط والبيع واقف لحد ما تتظبط', ''],
            !s && ['amber', 'store', 'مفيش وردية مفتوحة دلوقتي', ''],
            tgNew && ['blue', 'send', `${tgNew} طلب تليجرام مستني الكاشير يبدأه`, 'telegram'],
            late.length && ['red', 'scooter', `${late.length} دليفري متأخر (أكتر من 45 دقيقة)`, ''],
            ...leaks.map((u) => ['red', 'wallet', `${esc(u.name)} معاه ${money(u.amount)} ج.م بعد ما اتحاسب`, '']),
            ...reds.slice(0, 3).map((a) => ['red', 'alert', esc(a.title), '']),
            ...fb.filter((f) => f.stars <= 2 || (f.comment && f.stars <= 3)).slice(0, 3)
                .map((f) => ['amber', 'star', `شكوى ${f.stars}/5 — طلب ${f.ticketNo || ''}${f.comment ? `: «${esc(f.comment.slice(0, 60))}»` : ''}`, '']),
        ].filter(Boolean);
        const outNow = dels.filter((d) => d.status === 'out').length;
        const withDrivers = s ? (s.driverCash || 0) + (s.driverFloats || 0) - (s.driverHanded || 0) : 0;
        const sales = s ? s.sales : live.today.sales;
        const orders = s ? s.ordersCount : live.today.orders;

        // Sales per hour, the last 12 hours (needs the updated PC app; hidden otherwise).
        const hrs = live.today.hours || [];
        const nowH = new Date().getHours();
        const win = Array.from({ length: 12 }, (_, i) => (nowH - 11 + i + 24) % 24).filter((h) => h <= nowH);
        const hmax = Math.max(1, ...win.map((h) => hrs[h] || 0));
        const hl = (h) => `${h % 12 || 12}${h < 12 ? 'ص' : 'م'}`;
        const chart = win.filter((h) => hrs[h] > 0).length >= 2 ?`<div class="o-chart">${win.map((h, i) => `<div class="o-col ${h === nowH ? 'now' : ''}" title="${hl(h)}: ${money(hrs[h] || 0)}"><i style="--h:${Math.max(4, Math.round(((hrs[h] || 0) / hmax) * 100))}%;--i:${i}"></i><span>${i % 3 === 0 || h === nowH ? hl(h) : ''}</span></div>`).join('')}</div>` : '';

        const drivers = s && s.drivers ? s.drivers.filter((d) => d.name) : [];
        const drvRow = (d) => {
            const st = d.settled ? ['done', 'اتحاسب ✓'] : d.out ? ['busy', `في الطريق • ${d.out} طلب`] : ['free', 'فاضي'];
            return `<div class="o-drv"><div class="o-ava"><span>${esc(d.name.trim().charAt(0))}</span><i class="st ${st[0]}"></i></div>
                <div class="main"><b>${esc(d.name)}</b><small>${st[1]} • وصّل ${d.delivered}</small></div>
                <div class="o-drv-m">${d.settled ? `<small>سلّم</small><b class="num">${money(d.settled.handed)}</b>` : `<small>معاه</small><b class="num">${money(d.expected)}</b>`}</div></div>`;
        };

        m.innerHTML = `
            <section class="o-hero tilt ${s ? '' : 'closed'}">
                <div class="o-hero-in">
                    <div class="o-hero-t">
                        <div class="o-label">${s ? `مبيعات الوردية ${s.shiftNo ? `#${s.shiftNo}` : ''}` : 'مبيعات النهارده'}</div>
                        <div class="o-big">${N('hero', sales)}<small>ج.م</small></div>
                        <div class="o-tags"><span>قيمة كل الطلبات — مش اللي في الدرج</span><span>${I('receipt')}${orders} طلب</span>${live.today.avg ? `<span>${I('chart')}متوسط ${money(live.today.avg)}</span>` : ''}</div>
                    </div>
                    <div class="o-scene">${Scenes.shop({ initial: live.shop, open: !!s })}</div>
                </div>
                ${chart}
                ${s ? `<div class="o-foot">النهارده كله <b class="num">${money(live.today.sales)}</b> ج.م • ${live.today.orders} طلب</div>` : ''}
            </section>
            <div class="o-kpis">
                <div class="o-kpi">${tile('wallet', 'orange')}<div><small>المفروض في الدرج</small><b>${s ? N('drawer', s.expectedCash) : '—'}</b><em>${s ? 'الكاش اللي لازم يكون في الدرج دلوقتي' : 'الوردية مقفولة'}</em></div></div>
                <div class="o-kpi">${tile('scooter', 'navy')}<div><small>مع المناديب</small><b>${s ? N('drv', withDrivers) : '—'}</b><em>كاش لسه ما سلّموهوش${outNow ? ` • ${outNow} طلب في الطريق` : ''}</em></div></div>
                <button class="o-kpi" data-tab="telegram">${tile('send', 'blue')}<div><small>طلبات تليجرام</small><b class="num">${tgToday.length}</b><em>${tgNew ? `${tgNew} مستني الكاشير` : 'كله اتعامل معاه'}</em></div></button>
                <div class="o-kpi">${tile('star', 'amber')}<div><small>تقييم العملاء</small><b class="num">${fbAvg != null ? `${fbAvg}<small>/5</small>` : '—'}</b><em>${fb.length ? `${fb.length} تقييم النهارده` : 'لسه مفيش تقييمات'}</em></div></div>
            </div>
            <section class="card o-attn ${todo.length ? '' : 'ok'}">
                <div class="o-h">${tile(todo.length ? 'bell' : 'check', todo.length ? 'red' : 'green', 'sm')}<b>${todo.length ? 'محتاج انتباهك' : 'كله تمام'}</b>${todo.length ? `<span class="o-count">${todo.length}</span>` : ''}</div>
                ${todo.length ? todo.map(([tone, ic, t, to]) => `<${to ? `button data-tab="${to}"` : 'div'} class="todo">${tile(ic, tone, 'sm')}<span>${t}</span>${to ? I('back') : ''}</${to ? 'button' : 'div'}>`).join('') : '<p class="o-okp">مفيش حاجة مستنياك دلوقتي، المحل ماشي تمام.</p>'}
            </section>
            ${drivers.length ? `<section class="card o-drivers"><div class="o-h">${tile('scooter', 'navy', 'sm')}<b>المناديب</b><span class="o-count">${drivers.length}</span></div>${drivers.map(drvRow).join('')}</section>` : ''}
            ${dels.length ? fold('del', `${tile('map', 'orange', 'sm')} الدليفري دلوقتي`, dels.map((d) => `<div class="list-item"><span class="tno num">${d.ticketNo}</span><div class="main"><b>${d.status === 'out' ? `مع ${esc(d.driverName)}` : 'مستني مندوب'}</b>
                <div class="muted" style="font-size:12.5px">${esc(d.area || (d.customer && d.customer.address) || '')}${d.status === 'out' ? ` • من ${mins(d.outAt)} د` : ''}</div></div>
                ${late.includes(d) ? '<span class="pill red">متأخر</span>' : ''}<b class="num">${money(d.total)}</b></div>`).join(''), `<span class="pill ${late.length ? 'red' : ''}">${dels.length}</span>`) : ''}
            ${fold('cart', `${tile('cart', 'purple', 'sm')} الطلب اللي بيتكتب دلوقتي`, (c && c.lines.length ? c.lines.map((l) => `<div class="list-item"><div class="main"><b>${l.qty} × ${esc(l.name)}</b>${l.variant ? ` <span class="muted">(${esc(l.variant)})</span>` : ''}${l.mods.length ? `<div class="muted" style="font-size:12.5px">${l.mods.map(esc).join(' • ')}</div>` : ''}</div><b class="num">${money(l.total)}</b></div>`).join('')
                + `<div class="row between" style="padding-top:8px;font-weight:900"><span>الإجمالي</span><span class="num">${cur(c.total)}</span></div>` : '<div class="empty">مفيش طلب مفتوح</div>'), `<span class="pill">${live.cashier ? esc(live.cashier) : 'مفيش حد داخل'}</span>`)}
            <section class="card o-screen">
                <div class="o-h">${tile('monitor', 'navy', 'sm')}<b>شاشة الكاشير</b><button class="chip ${screenOn ? 'on' : ''}" id="scr-btn">${screenOn ? 'إيقاف' : 'شوف الشاشة'}</button></div>
                ${screenOn ? `<img id="scr" class="screen-img" alt="" style="margin-top:10px" ${screen ? `src="data:image/jpeg;base64,${screen.jpg}"` : ''}><div class="muted" style="font-size:12px;margin-top:4px">آخر صورة: <span id="scr-at">${screen ? time(screen.at) : '…'}</span> • دوس على الصورة تكبر</div>` : ''}
            </section>
            ${fb.length ? fold('feedback', `${tile('star', 'amber', 'sm')} آراء العملاء النهارده`, fb.map((f) => `<div class="list-item"><span class="tno num">${f.ticketNo || ''}</span><div class="main"><b class="stars">${'★'.repeat(f.stars)}<span>${'★'.repeat(5 - f.stars)}</span></b>${f.driver ? ` <span class="muted" style="font-weight:600">• ${esc(f.driver)}</span>` : ''}
                <div class="muted" style="font-size:12.5px">${f.comment ? `«${esc(f.comment)}»` : 'من غير تعليق'} • ${time(f.at)}</div></div></div>`).join(''), `<span class="pill ${fbAvg < 3.5 ? 'red' : 'green'}">${fbAvg}/5</span>`) : ''}
            ${fold('recent', `${tile('receipt', 'orange', 'sm')} آخر الطلبات`, orderList(live.recent))}
            ${s ? fold('money', `${tile('coins', 'green', 'sm')} مصروفات ومرتجع وملغي`, `<div class="list-item"><div class="main">مصروفات</div><b class="num">${money(s.expensesTotal)}</b></div><div class="list-item"><div class="main">مرتجع</div><b class="num">${money(s.refundsTotal || 0)}</b></div><div class="list-item"><div class="main">ملغي</div><b class="num">${s.voidCount}</b></div><div class="list-item"><div class="main">لسه متحصّلش</div><b class="num">${money(s.unpaidTotal)}</b></div>`) : ''}
            ${(live.alerts || []).length ? fold('alerts', `${tile('bell', 'red', 'sm')} آخر التنبيهات`, live.alerts.slice(0, 8).map((a) => `<div class="list-item"><i class="lvl ${a.level}"></i><div class="main"><b>${esc(a.title)}</b>
                <div class="muted" style="font-size:12.5px">${esc(a.lines.filter(Boolean)[0] || '')} • ${time(a.at)}</div></div></div>`).join(''), `<span class="pill">${live.alerts.length}</span>`) : ''}
            ${live.today.top.length ? fold('top', `${tile('flame', 'red', 'sm')} الأكثر مبيعاً النهارده`, bars(live.today.top)) : ''}`;
        FX.count(m);
        FX.tilt(m);
        bindFolds(m);
        m.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { FX.haptic(); go(b.dataset.tab); }; });
        $('#scr-btn').onclick = () => { screenOn = !screenOn; screenBig = false; drawLive(); watch(); };
        const img = $('#scr');
        if (img) {
            img.classList.toggle('big', screenBig);
            img.onclick = () => { screenBig = !screenBig; img.classList.toggle('big', screenBig); };
        }
        bindOrders(m);
    }

    const orderList = (list) => (list && list.length ? list.map((o) => {
        const st = STATUS[o.status] || ['', o.status];
        return `<button class="list-item" data-order="${esc(o.id)}"><span class="tno num">${o.ticketNo}</span>
            <div class="main"><b>${esc(TYPE[o.type] || o.type)}${o.table ? ` • ترابيزة ${esc(o.table)}` : ''}${o.customer ? ` • ${esc(o.customer)}` : ''}</b>
            <div class="muted" style="font-size:12.5px">${time(o.createdAt)} • ${esc(o.user)} • ${o.items} صنف</div></div>
            <div style="text-align:left"><b class="num">${money(o.total)}</b><div><span class="pill ${st[0]}" style="height:20px;font-size:11px">${st[1]}</span></div></div></button>`;
    }).join('') : '<div class="empty">مفيش طلبات</div>');

    const bars = (items) => {
        const max = Math.max(1, ...items.map((x) => x.total));
        return items.map((x) => `<div style="padding:6px 0"><div class="row between" style="font-weight:700;font-size:13.5px"><span>${esc(x.name)} <span class="muted">(${x.qty})</span></span><span class="num">${money(x.total)}</span></div><div class="bar"><i style="width:${(x.total / max) * 100}%"></i></div></div>`).join('');
    };

    function bindOrders(root) {
        root.querySelectorAll('[data-order]').forEach((b) => { b.onclick = () => showOrder(b.dataset.order); });
    }

    async function showOrder(id) {
        const host = $('#sheet');
        host.innerHTML = '<div class="sheet-bg"><div class="sheet"><div class="empty">بيحمّل…</div></div></div>';
        host.firstChild.onclick = (e) => { if (e.target === host.firstChild) host.innerHTML = ''; };
        try {
            const o = await call('order', { id });
            const st = STATUS[o.status] || ['', o.status];
            host.querySelector('.sheet').innerHTML = `
                <div class="row between"><h2 style="font-size:20px;font-weight:900">طلب رقم ${o.ticketNo}</h2><span class="pill ${st[0]}">${st[1]}</span></div>
                <div class="muted" style="font-weight:600;margin:4px 0 10px">فاتورة #${o.invoiceNo} • ${date(o.createdAt)} ${time(o.createdAt)} • ${esc(o.user ? o.user.name : '')} • ${esc(TYPE[o.type])}</div>
                ${o.voidInfo ? `<div class="card" style="background:var(--red-soft);color:var(--red);font-weight:700;margin-bottom:10px">اتلغى بواسطة ${esc(o.voidInfo.by.name)}: ${esc(o.voidInfo.reason)}</div>` : ''}
                ${o.lines.map((l) => `<div class="list-item"><div class="main"><b>${l.qty} × ${esc(l.name)}</b>${l.variant ? ` <span class="muted">(${esc(l.variant)})</span>` : ''}${l.modifiers && l.modifiers.length ? `<div class="muted" style="font-size:12.5px">${l.modifiers.map((x) => esc(x.label)).join(' • ')}</div>` : ''}${l.note ? `<div style="color:var(--amber);font-size:12.5px">${esc(l.note)}</div>` : ''}</div><b class="num">${money(l.total)}</b></div>`).join('')}
                ${o.discountAmount ? `<div class="row between" style="padding-top:8px"><span>خصم${o.discount && o.discount.by ? ` (${esc(o.discount.by.name)})` : ''}</span><span class="num">- ${money(o.discountAmount)}</span></div>` : ''}
                <div class="row between" style="padding-top:8px;font-size:20px;font-weight:900"><span>الإجمالي</span><span class="num">${cur(o.total)}</span></div>
                <div class="row" style="flex-wrap:wrap;margin-top:8px">${o.payments.map((p) => `<span class="pill green">${METHOD[p.method] || p.method}: ${money(p.amount)}</span>`).join('')}</div>
                <button class="btn block" style="margin-top:16px" id="close-sheet">رجوع</button>`;
            $('#close-sheet').onclick = () => { host.innerHTML = ''; };
        } catch (e) { host.innerHTML = ''; toast(e.message); }
    }

    // ------------------------------------------------------------ orders
    let oDay = dayKey(new Date());
    async function drawOrders() {
        const m = $('#main');
        m.innerHTML = `<input class="input" type="date" id="o-day" value="${oDay}"><div class="card" id="o-list"><div class="empty">بيحمّل…</div></div>`;
        $('#o-day').onchange = (e) => { oDay = e.target.value; drawOrders(); };
        try {
            const list = await call('orders', { from: oDay, to: oDay });
            if (tab !== 'orders') return;
            const liveList = list.filter((o) => o.status !== 'void');
            $('#o-list').innerHTML = `<div class="row between" style="font-weight:800;margin-bottom:6px"><span>${liveList.length} طلب</span><span class="num">${cur(liveList.reduce((s, o) => s + o.total, 0))}</span></div>${orderList(list)}`;
            bindOrders($('#o-list'));
        } catch (e) { $('#o-list').innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    }

    // ------------------------------------------------------------ DRIVER screen
    /*
     * The driver sees only his orders. "اتسلّم" / "مرتجع" are saved on the phone first
     * (queue) and sent when there is a connection, with the real time they happened,
     * so a driver with no signal in the street loses nothing.
     */
    let dHome = null;
    const QKEY = 'cashier-driver-queue';
    const HKEY = 'cashier-driver-home';
    const loadQ = () => { try { return JSON.parse(localStorage.getItem(QKEY)) || []; } catch (e) { return []; } };
    const saveQ = (q) => { try { localStorage.setItem(QKEY, JSON.stringify(q)); } catch (e) { /* ignore */ } };
    let sending = false;

    function driverShell() {
        $('#app').innerHTML = `<header class="top"><span class="brand-logo">${esc((link.shop || 'م').trim().charAt(0))}</span><h1>${esc(link.shop || 'المحل')}</h1><span id="status"></span>
            <button id="out" aria-label="خروج">${icon('logout')}</button></header><main id="main"><div class="card empty">بيحمّل…</div></main>`;
        paintBrand();
        $('#out').onclick = () => { if (confirm('تفصل الموبايل ده؟ هتحتاج تربطه تاني من الكمبيوتر.')) send({ t: 'bye' }).finally(() => setTimeout(() => forget(), 300)); };
        // Last known list kept on the phone, so a reload with no signal still shows his orders.
        try { dHome = JSON.parse(localStorage.getItem(HKEY)) || null; } catch (e) { /* ignore */ }
        const refresh = () => { watch(); call('home', {}).then((d) => { setHome(d); liveAt = Date.now(); drawDriver(); }).catch(() => drawDriver()); flushQ(); };
        refresh();
        setInterval(() => { watch(); flushQ(); drawTop(); }, 8000);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
        window.addEventListener('online', () => setTimeout(refresh, 1500));
    }

    async function flushQ() {
        if (sending) return;
        const q = loadQ();
        if (!q.length || !rt.connected) { drawDriver(); return; }
        sending = true;
        try {
            for (const item of q) {
                try {
                    await call('act', item);
                    saveQ(loadQ().filter((x) => x.clientId !== item.clientId));
                } catch (e) {
                    if (/مش بيرد/.test(e.message)) break; // shop PC offline: try again later
                    saveQ(loadQ().filter((x) => x.clientId !== item.clientId)); // refused for good (e.g. already done)
                    toast(e.message);
                }
            }
        } finally { sending = false; }
        call('home', {}).then((d) => { setHome(d); drawDriver(); }).catch(() => {});
    }

    function setHome(d) { dHome = d; if (d) setBrand(d.brand); try { localStorage.setItem(HKEY, JSON.stringify(d)); } catch (e) { /* ignore */ } }

    function queueAction(item) {
        const q = loadQ();
        q.push(Object.assign({ clientId: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, at: new Date().toISOString() }, item));
        saveQ(q);
        drawDriver();
        flushQ();
    }

    const mapUrl = (o) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([o.customer.address, o.area].filter(Boolean).join(' '))}`;

    function drawDriver() {
        const m = $('#main');
        if (!m || link.role !== 'driver') return;
        const q = loadQ();
        if (!dHome) { m._html = ''; m.innerHTML = `<div class="dv-wait">${Scenes.scooter({ moving: false, bubble: true })}<b>مستني المحل…</b></div>`; return; }
        const pendingIds = new Set(q.map((x) => x.orderId));
        const open = dHome.open.filter((o) => !pendingIds.has(o.id));
        const mo = dHome.money;
        const dr = dHome.driver;
        const first = (dr.name || '?').trim().charAt(0);
        const settled = mo && mo.settled;
        const state = !dr.active ? ['off', 'حسابك متوقف — كلّم المحل']
            : !dHome.shiftOpen ? ['off', 'مفيش وردية شغالة دلوقتي']
                : settled ? ['done', 'اتحاسبت ✓']
                    : open.length ? ['busy', `في الطريق • ${open.length} طلب`] : ['free', 'متاح — مستني طلب'];
        const scene = state[0] === 'off' ? Scenes.scooter({ moving: false, sleep: true, initial: dHome.shop || link.shop })
            : state[0] === 'done' ? Scenes.money()
                : state[0] === 'busy' ? Scenes.scooter({ moving: true, initial: dHome.shop || link.shop })
                    : Scenes.scooter({ moving: false, bubble: true, initial: dHome.shop || link.shop });
        const owe = mo ? mo.toHand : 0;
        const delivered = dHome.done.filter((o) => o.status === 'delivered').length;
        const returned = dHome.done.length - delivered;
        const html = `
            <section class="dv-hero ${state[0]}">
                <div class="dv-bar"><div class="dv-ava">${esc(first)}</div>
                    <div class="dv-who"><div class="dv-hi">أهلاً ${esc(dr.name || '')}</div><div class="d-state ${state[0]}"><i></i>${state[1]}</div></div></div>
                <div class="dv-stage"><div class="tilt3d">${scene}</div></div>
                <div class="dv-stats">
                    <div class="dv-stat">${tile('coins', 'amber', 'sm')}<div><small>كسبت النهارده</small><b>${N('earn', dHome.earnedToday || 0)}<i>ج.م</i></b><em>${esc(dr.payRule || '')}</em></div></div>
                    <div class="dv-stat">${tile(settled ? 'check' : 'wallet', settled ? 'green' : 'orange', 'sm')}<div><small>${settled ? 'سلّمت للمحل' : owe < 0 ? 'المحل هيدفعلك' : 'هتسلّم للمحل'}</small><b>${N('owe', settled ? settled.handed : Math.abs(owe))}<i>ج.م</i></b><em>${settled ? `الساعة ${time(settled.at)}` : 'لحد آخر طلب'}</em></div></div>
                </div>
            </section>
            <div class="dv-mini">
                <div>${tile('scooter', 'navy', 'sm')}<b class="num">${open.length}</b><small>معاك</small></div>
                <div>${tile('bag', 'green', 'sm')}<b class="num">${delivered}</b><small>اتسلّم</small></div>
                <div>${tile('undo', returned ? 'red' : 'gray', 'sm')}<b class="num">${returned}</b><small>مرتجع</small></div>
            </div>
            ${q.length ? `<div class="card dv-note amber">${tile('clock', 'amber', 'sm')}<div><b>${q.length} عملية مستنية النت</b><small>هتتبعت للمحل لوحدها أول ما النت يرجع</small></div></div>` : ''}
            ${settled ? `<div class="card dv-note green">${tile('check', 'green', 'sm')}<div><b>الوردية شغالة، بس إنت اتحاسبت خلاص</b><small>مش هيجيلك طلبات تاني لحد الوردية الجاية. شكراً على مجهودك النهارده 🙏</small></div></div>` : ''}
            ${mo && !settled ? `<section class="card dv-ledger"><div class="o-h">${tile('wallet', 'orange', 'sm')}<b>حسابك في الوردية دي</b></div>
                <div class="lg-row"><span>${I('wallet')}العهدة (الفكة)</span><b class="num">${money(mo.float)}</b></div>
                <div class="lg-row plus"><span>${I('coins')}كاش حصّلته (${mo.delivered} طلب)</span><b class="num">+ ${money(mo.cashCollected)}</b></div>
                ${mo.otherCollected ? `<div class="lg-row muted"><span>${I('phone')}إلكتروني (مش معاك)</span><b class="num">${money(mo.otherCollected)}</b></div>` : ''}
                <div class="lg-row minus"><span>${I('star')}مستحقاتك</span><b class="num">− ${money(mo.pay || 0)}</b></div>
                <div class="lg-tot"><span>${owe < 0 ? 'المحل هيدفعلك' : 'هتسلّم للمحل'}</span><b class="num">${cur(Math.abs(owe))}</b></div></section>` : ''}
            <h3 class="dv-h">معاك دلوقتي <span class="o-count">${open.length}</span></h3>
            ${open.length ? open.map((o) => `<article class="card dv-order">
                <div class="dv-o-top"><div class="dv-no"><small>طلب</small><b class="num">${o.ticketNo}</b></div>
                    <div class="dv-cust"><b>${esc(o.customer.name || 'العميل')}</b><span>${I('pin')}${o.area ? `${esc(o.area)} — ` : ''}${esc(o.customer.address || '')}</span></div></div>
                <div class="dv-money ${o.toCollect ? '' : 'paid'}">${o.toCollect ? `${tile('coins', 'amber', 'sm')}<span>حصّل من العميل</span><b class="num">${money(o.toCollect)} <i>ج.م</i></b>` : `${tile('check', 'green', 'sm')}<span>مدفوع — متاخدش فلوس</span>`}</div>
                <div class="dv-track"><span class="done">${I('pot')}</span><i class="on"></i><span class="now">${I('scooter')}</span><i></i><span>${I('bag')}</span></div>
                <div class="dv-items">${o.items.map((l) => `<span><b>${l.qty}×</b> ${esc(l.name)}${l.variant ? ` <small>${esc(l.variant)}</small>` : ''}</span>`).join('')}</div>
                ${o.note ? `<div class="dv-warn">${I('alert')}${esc(o.note)}</div>` : ''}
                <div class="dv-quick">
                    <a href="${esc(mapUrl(o))}" target="_blank" rel="noopener">${tile('map', 'blue', 'sm')}<span>الخريطة</span></a>
                    ${o.customer.phone ? `<a href="tel:${esc(o.customer.phone)}">${tile('phone', 'green', 'sm')}<span>اتصل</span></a>` : ''}
                    <button data-ret="${esc(o.id)}">${tile('undo', 'red', 'sm')}<span>مرتجع</span></button></div>
                <button class="btn go" data-done="${esc(o.id)}">${I('check')}<span>اتسلّم${o.toCollect ? ` وحصّلت ${money(o.toCollect)}` : ''}</span></button></article>`).join('')
            : `<div class="card dv-empty"><div class="dv-empty-sc">${settled ? Scenes.bag(false) : Scenes.scooter({ moving: false, bubble: !settled && dHome.shiftOpen, sleep: !dHome.shiftOpen, initial: dHome.shop || link.shop })}</div><b>${settled ? 'خلصت شغلك النهارده' : 'مفيش طلبات معاك'}</b><small>${settled || !dHome.shiftOpen ? '' : 'أول ما الكاشير يديك طلب هيظهر هنا، وهيهزّ الموبايل'}</small></div>`}
            ${dHome.done.length ? `<h3 class="dv-h">خلّصتها النهارده <span class="o-count">${dHome.done.length}</span></h3><section class="card dv-done">${dHome.done.map((o) => `<div class="d-row">
                ${tile(o.status === 'delivered' ? 'check' : 'undo', o.status === 'delivered' ? 'green' : 'red', 'sm')}
                <div class="main"><b>طلب #${o.ticketNo}</b><div class="muted">${time(o.doneAt)}${o.status === 'delivered' ? ` • حصّلت ${money(o.collected)}${o.method !== 'cash' ? ` (${METHOD[o.method] || o.method})` : ''}` : ` • ${esc(o.reason)}`}</div></div>
                <div class="d-right">${o.earn ? `<span class="d-plus">+${money(o.earn)}</span>` : ''}${o.balance != null ? `<div class="muted">معاك ${money(o.balance)}</div>` : ''}</div></div>`).join('')}</section>` : ''}`;
        if (m._html === html) return; // unchanged: don't swap buttons under the driver's finger
        const firstPaint = !m._html;
        const grew = m._open != null && open.length > m._open;
        m._open = open.length;
        m._html = html;
        m.innerHTML = html;
        FX.count(m);
        if (firstPaint) FX.enter(m);
        if (grew) FX.haptic([30, 60, 30]); // a new order came to him
        m.querySelectorAll('[data-done]').forEach((b) => { b.onclick = () => doneSheet(open.find((o) => o.id === b.dataset.done)); });
        m.querySelectorAll('[data-ret]').forEach((b) => { b.onclick = () => returnSheet(open.find((o) => o.id === b.dataset.ret)); });
    }

    function sheet(html, bind) {
        const host = $('#sheet');
        host.innerHTML = `<div class="sheet-bg"><div class="sheet">${html}</div></div>`;
        host.firstChild.onclick = (e) => { if (e.target === host.firstChild) host.innerHTML = ''; };
        bind(host.querySelector('.sheet'), () => { host.innerHTML = ''; });
    }

    function doneSheet(o) {
        let method = 'cash';
        sheet(`<h2 style="font-size:20px;font-weight:900">اتسلّم — طلب ${o.ticketNo}</h2>
            ${o.toCollect ? `<p class="muted" style="font-weight:700;margin:6px 0">المطلوب تحصيله: ${money(o.toCollect)} ج.م</p>
            <label style="font-weight:700">حصّلت كام؟</label><input class="input" id="amt" type="number" inputmode="decimal" value="${o.toCollect}" style="font-size:22px;font-weight:900;text-align:center;margin:6px 0">
            <div class="chips" id="meth">${Object.entries(METHOD).map(([k, l]) => `<button class="chip ${k === 'cash' ? 'on' : ''}" data-m="${k}">${l}</button>`).join('')}</div>
            <div id="why" style="display:none;margin-top:8px"><label style="font-weight:700">ليه أقل من المطلوب؟</label>
                <div class="chips" style="flex-wrap:wrap;margin:6px 0">${['العميل دفع جزء', 'العميل مكانش معاه فكة', 'خصم من المحل'].map((r) => `<button class="chip" data-r="${r}">${r}</button>`).join('')}</div>
                <input class="input" id="whytxt" placeholder="أو اكتب السبب"></div>` : '<p style="font-weight:700;margin:8px 0">الطلب مدفوع في المحل — مفيش فلوس تتحصّل.</p>'}
            <button class="btn primary block" id="ok" style="margin-top:14px;height:52px;font-size:18px">✅ تأكيد</button>`, (el, close) => {
            const amt = el.querySelector('#amt');
            const why = el.querySelector('#why');
            const upd = () => { if (amt && why) why.style.display = Number(amt.value) < o.toCollect ? '' : 'none'; };
            if (amt) amt.oninput = upd;
            el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { method = b.dataset.m; el.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('on', x === b)); }; });
            el.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => { el.querySelector('#whytxt').value = b.dataset.r; }; });
            el.querySelector('#ok').onclick = () => {
                const a = amt ? Number(amt.value) : 0;
                const reason = el.querySelector('#whytxt') ? el.querySelector('#whytxt').value.trim() : '';
                if (amt && (Number.isNaN(a) || a < 0)) return toast('اكتب المبلغ');
                if (amt && a < o.toCollect && !reason) return toast('اكتب السبب');
                queueAction({ orderId: o.id, action: 'delivered', amount: a, method, reason });
                close();
                FX.success(`طلب ${o.ticketNo} اتسلّم`);
                if (!rt.connected) toast('اتحفظ على الموبايل — هيتبعت للمحل أول ما النت يرجع');
            };
        });
    }

    function returnSheet(o) {
        sheet(`<h2 style="font-size:20px;font-weight:900">مرتجع — طلب ${o.ticketNo}</h2><p class="muted" style="font-weight:700;margin:6px 0">ليه؟</p>
            <div class="stack" style="display:flex;flex-direction:column;gap:8px">${['العميل رفض الطلب', 'مش لاقي العنوان', 'العميل مش بيرد', 'الطلب اتأخر والعميل لغاه'].map((r) => `<button class="btn" data-r="${r}">${r}</button>`).join('')}
            <input class="input" id="other" placeholder="سبب تاني…"><button class="btn danger block" id="ok">↩️ تسجيل المرتجع</button></div>`, (el, close) => {
            const go = (reason) => { queueAction({ orderId: o.id, action: 'returned', reason }); close(); toast(rt.connected ? 'اتسجل المرتجع' : 'اتحفظ على الموبايل — هيتبعت للمحل أول ما النت يرجع'); };
            el.querySelectorAll('[data-r]').forEach((b) => { b.onclick = () => go(b.dataset.r); });
            el.querySelector('#ok').onclick = () => { const r = el.querySelector('#other').value.trim(); if (!r) return toast('اختار أو اكتب السبب'); go(r); };
        });
    }

    // ------------------------------------------------------------ telegram bot orders
    const TG = { new: ['amber', 'مستني الكاشير يبدأه'], accepted: ['', 'بيتجهز'], out: ['', 'خرج مع المندوب'], delivered: ['green', 'اتسلّم'], rejected: ['red', 'اعتذرنا'], returned: ['red', 'اتلغى / اترجع'] };
    let tgDays = 1;
    async function drawTelegram() {
        const m = $('#main');
        m.innerHTML = `<div class="chips">${[[1, 'النهارده وامبارح'], [7, 'آخر أسبوع'], [30, 'آخر شهر']].map(([d, l]) => `<button class="chip ${tgDays === d ? 'on' : ''}" data-d="${d}">${l}</button>`).join('')}</div><div id="tg-list"><div class="card empty">بيحمّل…</div></div>`;
        m.querySelector('.chips').onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) { tgDays = Number(b.dataset.d); drawTelegram(); } };
        try {
            const list = await call('telegram', { days: tgDays });
            if (tab !== 'telegram') return;
            const done = list.filter((x) => ['accepted', 'out', 'delivered'].includes(x.status));
            $('#tg-list').innerHTML = `<div class="kpis">
                    <div class="kpi"><div class="l">مستني الكاشير يبدأه</div><div class="v num">${list.filter((x) => x.status === 'new').length}</div></div>
                    <div class="kpi"><div class="l">اتعمل</div><div class="v num">${done.length}</div><div class="s">${money(done.reduce((s, x) => s + x.total, 0))} ج.م</div></div>
                    ${(() => { const r = list.filter((x) => x.rating && x.rating.stars); return r.length ? `<div class="kpi"><div class="l">متوسط التقييم</div><div class="v num">${(r.reduce((s, x) => s + x.rating.stars, 0) / r.length).toFixed(1)} ⭐</div><div class="s">${r.length} تقييم</div></div>` : ''; })()}
                </div>` + (list.length ? list.map((x) => {
                    const st = TG[x.status] || ['', x.status];
                    const last = x.history[x.history.length - 1] || {};
                    return `<div class="card" ${x.orderId ? `data-order="${esc(x.orderId)}"` : ''}>
                        <div class="row between"><span class="pill ${st[0]}">${st[1]}</span><span class="muted num" style="font-size:12.5px">${date(x.createdAt)} ${time(x.createdAt)}</span></div>
                        <div style="font-weight:800;margin-top:6px">${esc(x.customer || 'عميل')} • <span class="num" dir="ltr">${esc(x.phone)}</span> ${x.phoneVerified ? '' : '<span class="pill red" style="height:20px;font-size:11px">رقم مكتوب</span>'}</div>
                        <div class="muted" style="font-size:13px">${esc(x.address)}</div>
                        <div style="margin:6px 0;font-size:13.5px">${x.items.map((l) => `${l.qty} × ${esc(l.name)}${l.variant ? ` (${esc(l.variant)})` : ''}`).join('، ')}</div>
                        ${last.reason ? `<div class="muted" style="font-size:13px">السبب: ${esc(last.reason)}</div>` : ''}
                        ${x.rating && x.rating.stars ? `<div style="font-weight:800;font-size:13.5px;color:${x.rating.stars <= 3 ? 'var(--red)' : 'var(--green)'}">التقييم: ${'⭐'.repeat(x.rating.stars)}${x.rating.comment ? ` — «${esc(x.rating.comment)}»` : ''}</div>` : ''}
                        <div class="row between"><b class="num">${cur(x.total)}</b>${x.ticketNo ? `<span class="muted">طلب رقم ${x.ticketNo} ←</span>` : ''}</div></div>`;
                }).join('') : '<div class="card empty">مفيش طلبات تليجرام</div>');
            bindOrders($('#tg-list'));
        } catch (e) { $('#tg-list').innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
    }

    // ------------------------------------------------------------ reports
    let preset = 'today';
    const PRESETS = () => {
        const d = new Date();
        return {
            today: ['النهارده', addDays(0), addDays(0)],
            yday: ['امبارح', addDays(-1), addDays(-1)],
            week: ['آخر 7 أيام', addDays(-6), addDays(0)],
            month: ['الشهر ده', dayKey(new Date(d.getFullYear(), d.getMonth(), 1)), addDays(0)],
        };
    };
    async function drawReports() {
        const m = $('#main');
        const ps = PRESETS();
        m.innerHTML = `<div class="chips">${Object.entries(ps).map(([k, v]) => `<button class="chip ${preset === k ? 'on' : ''}" data-p="${k}">${v[0]}</button>`).join('')}</div><div id="r-body"><div class="card empty">بيحمّل…</div></div>`;
        m.querySelector('.chips').onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) { preset = b.dataset.p; drawReports(); } };
        try {
            const r = await call('report', { from: ps[preset][1], to: ps[preset][2] });
            if (tab !== 'reports') return;
            const methods = Object.entries(r.byMethod);
            $('#r-body').innerHTML = `
                <div class="kpis">
                    <div class="kpi accent"><div class="l">المبيعات</div><div class="v num">${cur(r.sales)}</div><div class="s">${r.ordersCount} طلب • قيمة كل الطلبات</div></div>
                    <div class="kpi"><div class="l">الصافي بعد المصروفات</div><div class="v num">${cur(r.net)}</div><div class="s">المبيعات − مصروفات ${money(r.expensesTotal)}${r.refundsTotal ? ` − مرتجعات ${money(r.refundsTotal)}` : ''}</div></div>
                    <div class="kpi"><div class="l">متوسط الطلب</div><div class="v num">${cur(r.avgTicket)}</div><div class="s">العميل بيدفع كام في المتوسط</div></div>
                    <div class="kpi"><div class="l">خصم / ملغي</div><div class="v num">${cur(r.discounts + r.voidTotal)}</div><div class="s">ملغي ${r.voidCount} طلب</div></div>
                </div>
                <div class="card"><h3>طرق الدفع</h3><div class="muted" style="font-size:12.5px;font-weight:600;margin-bottom:6px">الكاش بس بيدخل الدرج، والباقي على حسابك</div>${methods.length ? methods.map(([k, v]) => `<div class="row between" style="padding:5px 0;font-weight:700"><span>${METHOD[k] || k}</span><span class="num">${money(v)}</span></div>`).join('') : '<div class="empty">لا يوجد</div>'}</div>
                <div class="card"><h3>الأكثر مبيعاً</h3>${r.items.length ? bars(r.items.slice(0, 10)) : '<div class="empty">لا يوجد</div>'}</div>
                <div class="card"><h3>حسب الكاشير</h3>${Object.entries(r.byUser).map(([k, v]) => `<div class="row between" style="padding:5px 0;font-weight:700"><span>${esc(k)} <span class="muted">(${v.count})</span></span><span class="num">${money(v.total)}</span></div>`).join('') || '<div class="empty">لا يوجد</div>'}</div>`;
        } catch (e) { $('#r-body').innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
    }

    // ------------------------------------------------------------ shifts
    // ------------------------------------------------------------ offers (owner can manage them from here)
    const OFFER_ST = { live: ['green', 'شغال'], soon: ['amber', 'لسه هيبدأ'], ended: ['', 'خلص'], paused: ['', 'متوقف'] };
    const OFFER_KIND = { item: 'خصم على صنف', combo: 'كومبو', order: 'خصم على الطلب' };
    let offersData = null;
    async function drawOffers() {
        const m = $('#main');
        m.innerHTML = '<div class="card empty">بيحمّل…</div>';
        try {
            offersData = await call('offers', {});
            if (tab !== 'offers') return;
            const list = offersData.list;
            m.innerHTML = `<div class="row between" style="margin-bottom:10px"><h2 style="font-size:20px;font-weight:900">العروض</h2>
                    <button class="btn primary" id="of-add" style="width:auto;padding:0 16px">+ عرض جديد</button></div>
                <p class="muted" style="font-weight:600;font-size:13px;margin:0 0 12px">السيستم بيطبّق العرض لوحده في الكاشير والبوت. البوت مبيعرفش غير العروض اللي هنا.</p>
                ${list.length ? list.map((o) => `<div class="card offer ${o.status}">
                    <div class="row between"><b style="font-size:16px">${esc(o.name)}${o.isNew ? ' <span class="pill amber">جديد</span>' : ''}</b><span class="pill ${OFFER_ST[o.status][0]}">${OFFER_ST[o.status][1]}</span></div>
                    <div class="muted" style="font-size:12px;font-weight:700">${OFFER_KIND[o.kind]}</div>
                    <div style="font-weight:800;margin:6px 0">${esc(o.desc.what)}</div>
                    <div class="muted" style="font-size:12.5px;font-weight:700">${esc(o.desc.until)}</div>
                    <div class="row" style="gap:8px;margin-top:10px">
                        <button class="btn" style="flex:1" data-of-act="${esc(o.id)}">${o.active !== false ? 'وقّفه' : 'شغّله'}</button>
                        <button class="btn" style="flex:1" data-of-edit="${esc(o.id)}">تعديل</button>
                        <button class="btn" style="flex:none;width:46px;color:var(--red)" data-of-del="${esc(o.id)}">✕</button>
                    </div></div>`).join('') : '<div class="card empty">مفيش عروض لسه — اعمل أول عرض</div>'}`;
            $('#of-add').onclick = () => offerSheet(null);
            m.querySelectorAll('[data-of-edit]').forEach((b) => { b.onclick = () => offerSheet(list.find((o) => o.id === b.dataset.ofEdit)); });
            m.querySelectorAll('[data-of-act]').forEach((b) => { b.onclick = async () => { const o = list.find((x) => x.id === b.dataset.ofAct); try { await call('offerActive', { id: o.id, active: o.active === false }); toast(o.active === false ? 'العرض اشتغل' : 'العرض اتوقف'); drawOffers(); } catch (e) { toast(e.message); } }; });
            m.querySelectorAll('[data-of-del]').forEach((b) => { b.onclick = async () => { const o = list.find((x) => x.id === b.dataset.ofDel); if (!confirm(`تحذف عرض «${o.name}»؟`)) return; try { await call('deleteOffer', { id: o.id }); drawOffers(); } catch (e) { toast(e.message); } }; });
        } catch (e) { m.innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
    }

    function offerSheet(o) {
        const menu = offersData.menu;
        const pad2 = (n) => String(n).padStart(2, '0');
        const loc = (iso) => { if (!iso) return ''; const d = new Date(iso); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
        const d = o ? JSON.parse(JSON.stringify(o)) : { kind: 'item', mode: 'price', value: '', minTotal: '', targets: [{ menuId: '', variantId: '' }], parts: [{ menuId: '', variantId: '', qty: 1 }, { menuId: '', variantId: '', qty: 1 }] };
        if (!d.targets || !d.targets.length) d.targets = [{ menuId: '', variantId: '' }];
        if (!d.parts || !d.parts.length) d.parts = [{ menuId: '', variantId: '', qty: 1 }, { menuId: '', variantId: '', qty: 1 }];
        let limited = !!(d.from || d.to);
        const rows = () => (d.kind === 'combo' ? d.parts : d.targets);
        const sel = (r, k) => {
            const it = menu.find((i) => i.id === r.menuId);
            return `<div class="of-row">${d.kind === 'combo' ? `<input class="input" type="number" inputmode="numeric" min="1" data-q="${k}" value="${r.qty || 1}" style="width:64px;text-align:center">` : ''}
                <select class="input" data-m="${k}"><option value="">اختار صنف…</option>${menu.map((i) => `<option value="${esc(i.id)}" ${i.id === r.menuId ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</select>
                ${it && it.variants.length > 1 ? `<select class="input" data-v="${k}"><option value="">كل الأحجام</option>${it.variants.map((v) => `<option value="${esc(v.id)}" ${v.id === r.variantId ? 'selected' : ''}>${esc(v.label)} ${money(v.price)}</option>`).join('')}</select>` : ''}
                ${rows().length > 1 ? `<button class="btn" data-x="${k}" style="width:44px;flex:none">✕</button>` : ''}</div>`;
        };
        const html = () => `<h2 style="font-size:20px;font-weight:900;margin-bottom:10px">${o ? 'تعديل العرض' : 'عرض جديد'}</h2>
            <label class="of-l">اسم العرض</label><input class="input" id="of-name" value="${esc(d.name || '')}" maxlength="60" placeholder="مثلاً: عرض الفطار">
            <div class="chips" style="margin:10px 0">${Object.entries(OFFER_KIND).map(([k, l]) => `<button class="chip ${d.kind === k ? 'on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
            ${d.kind === 'item' ? `<div class="chips">${[['price', 'سعر خاص'], ['pct', 'نسبة %'], ['amount', 'خصم بالجنيه']].map(([k, l]) => `<button class="chip ${d.mode === k ? 'on' : ''}" data-md="${k}">${l}</button>`).join('')}</div>` : ''}
            ${d.kind === 'order' ? `<div class="chips">${[['pct', 'نسبة %'], ['amount', 'مبلغ بالجنيه']].map(([k, l]) => `<button class="chip ${d.mode === k ? 'on' : ''}" data-md="${k}">${l}</button>`).join('')}</div>` : ''}
            ${d.kind !== 'order' ? `<label class="of-l">${d.kind === 'combo' ? 'الكومبو فيه' : 'الأصناف'}</label>${rows().map(sel).join('')}<button class="btn" id="of-more" style="margin:4px 0 8px">+ ${d.kind === 'combo' ? 'حاجة كمان' : 'صنف تاني'}</button>` : ''}
            <label class="of-l">${d.kind === 'combo' ? 'سعر الكومبو كله' : d.mode === 'price' ? 'سعر القطعة في العرض' : d.mode === 'pct' ? 'نسبة الخصم %' : 'الخصم بالجنيه'}</label>
            <input class="input" id="of-val" type="number" inputmode="decimal" value="${esc(d.value)}">
            ${d.kind === 'order' ? `<label class="of-l">لو الطلب من (اختياري)</label><input class="input" id="of-min" type="number" inputmode="decimal" value="${esc(d.minTotal || '')}">` : ''}
            <div class="chips" style="margin:12px 0 6px"><button class="chip ${!limited ? 'on' : ''}" data-l="0">مفتوح</button><button class="chip ${limited ? 'on' : ''}" data-l="1">لفترة محدودة</button></div>
            ${limited ? `<label class="of-l">يبدأ</label><input class="input" id="of-from" type="datetime-local" value="${esc(loc(d.from) || loc(new Date().toISOString()))}">
                <label class="of-l">ينتهي</label><input class="input" id="of-to" type="datetime-local" value="${esc(loc(d.to))}">` : ''}
            <label class="of-l">كلمة للعميل (اختياري)</label><input class="input" id="of-note" maxlength="160" value="${esc(d.note || '')}">
            ${d.kind !== 'order' ? `<label style="display:flex;gap:8px;align-items:center;font-weight:700;margin-top:10px"><input type="checkbox" id="of-new" ${d.isNew ? 'checked' : ''}> صنف جديد (البوت يرشّحه)</label>` : ''}
            <button class="btn primary block" id="of-save" style="margin-top:14px">حفظ العرض</button>`;
        sheet('<div id="of-sheet"></div>', (el, close) => {
            const box = el.querySelector('#of-sheet');
            const read = () => {
                const v = (id) => { const x = box.querySelector(`#${id}`); return x ? x.value : undefined; };
                ['name', 'note'].forEach((k) => { if (v(`of-${k}`) !== undefined) d[k] = v(`of-${k}`); });
                if (v('of-val') !== undefined) d.value = v('of-val');
                if (v('of-min') !== undefined) d.minTotal = v('of-min');
                if (limited) { d.from = v('of-from') || ''; d.to = v('of-to') || ''; }
                const n = box.querySelector('#of-new'); if (n) d.isNew = n.checked;
            };
            const draw = () => { box.innerHTML = html(); };
            box.onclick = async (e) => {
                const b = e.target.closest('[data-k],[data-md],[data-l],[data-x],#of-more,#of-save');
                if (!b) return;
                read();
                if (b.dataset.k) { d.kind = b.dataset.k; d.mode = d.kind === 'item' ? 'price' : 'pct'; }
                if (b.dataset.md) d.mode = b.dataset.md;
                if (b.dataset.l) limited = b.dataset.l === '1';
                if (b.dataset.x) rows().splice(Number(b.dataset.x), 1);
                if (b.id === 'of-more') rows().push({ menuId: '', variantId: '', qty: 1 });
                if (b.id === 'of-save') {
                    if (limited && !d.to) return toast('حدد العرض ينتهي إمتى');
                    b.disabled = true;
                    try {
                        await call('saveOffer', {
                            id: o ? o.id : undefined, name: d.name, kind: d.kind, mode: d.mode, value: d.value, minTotal: d.minTotal, note: d.note,
                            isNew: d.kind !== 'order' && !!d.isNew, active: o ? o.active !== false : true,
                            from: limited && d.from ? new Date(d.from).toISOString() : null, to: limited && d.to ? new Date(d.to).toISOString() : null,
                            targets: d.kind === 'item' ? d.targets.filter((r) => r.menuId) : undefined, parts: d.kind === 'combo' ? d.parts.filter((r) => r.menuId) : undefined,
                        });
                        toast('اتحفظ العرض ✅');
                        close();
                        drawOffers();
                    } catch (x) { toast(x.message); b.disabled = false; }
                    return;
                }
                draw();
            };
            box.onchange = (e) => {
                const t = e.target;
                read();
                if (t.dataset.m !== undefined) { const r = rows()[Number(t.dataset.m)]; r.menuId = t.value; r.variantId = ''; draw(); }
                if (t.dataset.v !== undefined) rows()[Number(t.dataset.v)].variantId = t.value;
                if (t.dataset.q !== undefined) rows()[Number(t.dataset.q)].qty = Math.max(1, Number(t.value) || 1);
            };
            draw();
        });
    }

    async function drawShifts() {
        const m = $('#main');
        m.innerHTML = '<div class="card empty">بيحمّل…</div>';
        try {
            const list = await call('shifts', {});
            if (tab !== 'shifts') return;
            m.innerHTML = list.length ? list.map((s) => `<div class="card">
                <div class="row between"><b style="font-size:16px">وردية ${s.shiftNo}</b>${s.closedAt ? (s.variance == null ? '<span class="pill">مقفولة</span>' : s.variance === 0 ? '<span class="pill green">الدرج مظبوط</span>' : `<span class="pill ${s.variance < 0 ? 'red' : 'amber'}">${s.variance < 0 ? 'عجز' : 'زيادة'} ${money(Math.abs(s.variance))}</span>`) : '<span class="pill green"><span class="dot"></span>مفتوحة</span>'}</div>
                <div class="muted" style="font-size:12.5px;font-weight:600">${date(s.openedAt)} ${time(s.openedAt)}${s.closedAt ? ` ← ${time(s.closedAt)}` : ''} • ${esc(s.openedBy.name)}</div>
                <div class="row between" style="margin-top:8px;font-weight:700"><span>المبيعات (${s.ordersCount})</span><span class="num">${money(s.sales)}</span></div>
                <div class="row between muted" style="font-weight:700"><span>مصروفات</span><span class="num">${money(s.expensesTotal)}</span></div>
                ${s.countedCash != null ? `<div class="row between muted" style="font-weight:700"><span>المفروض في الدرج</span><span class="num">${money(s.expectedCash)}</span></div>
                <div class="row between muted" style="font-weight:700"><span>اتعدّ فعلاً</span><span class="num">${money(s.countedCash)}</span></div>` : ''}
            </div>`).join('') : '<div class="card empty">مفيش ورديات</div>';
            if (list.length) m.insertAdjacentHTML('afterbegin', '<div class="card muted" style="font-size:12.5px;font-weight:600;line-height:1.9"><b>المبيعات</b> = قيمة كل الطلبات (مش اللي في الدرج)<br><b>المفروض في الدرج</b> = الكاش اللي كان لازم يكون موجود<br><b>زيادة</b> = لقى أكتر من المفروض • <b>عجز</b> = لقى أقل</div>');
        } catch (e) { m.innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
    }

    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
    if (invite && invite.c) {
        $('#app').innerHTML = `<div class="pair"><div class="logo">${icon('phone')}</div><h1>بيربط بالمحل…</h1><p class="muted" style="font-weight:600">ثواني بس</p></div>`;
        pair(RCrypto.normCode(invite.c), 'موبايل المدير').catch((e) => pairScreen(e.message));
    } else if (link) start();
    else pairScreen();
})();
