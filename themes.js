/*
 * Shop colour palettes. One file, used by the PC app (renderer + PDF), the phone site
 * (a copy in remote/themes.js) and the tests. Each palette has a light and a dark set;
 * the neutrals (background, text, lines) stay the same, only the shop colour changes.
 *
 *   accent  main colour (buttons, active tab)     ink    text ON the accent
 *   strong  accent used as text / pressed state    soft   tinted background
 *   hi/deep gradient ends (login hero, badges)
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.Themes = factory();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const PALETTES = [
        {
            id: 'orange', label: 'برتقاني', hint: 'دافي — الأصلي',
            light: { accent: '#e8702a', ink: '#ffffff', strong: '#b3500f', soft: '#fdeee4', hi: '#ff9a52', deep: '#7a2e06' },
            dark: { accent: '#f08a45', ink: '#1a0f07', strong: '#ffa466', soft: '#3a2517', hi: '#ffb27a', deep: '#8a3a0c' },
        },
        {
            id: 'green', label: 'أخضر', hint: 'طازة وصحي',
            light: { accent: '#23894c', ink: '#ffffff', strong: '#17693a', soft: '#e2f3e8', hi: '#4cc27a', deep: '#0d4a27' },
            dark: { accent: '#4cc27a', ink: '#05160c', strong: '#7ddba1', soft: '#163626', hi: '#86e3aa', deep: '#145c33' },
        },
        {
            id: 'red', label: 'أحمر', hint: 'جريء وشهي',
            light: { accent: '#d23f26', ink: '#ffffff', strong: '#a52c16', soft: '#fce7e3', hi: '#ff7a5c', deep: '#6e1a0c' },
            dark: { accent: '#f06a50', ink: '#1c0805', strong: '#ff9a85', soft: '#3d1c16', hi: '#ff9f8a', deep: '#8a2414' },
        },
        {
            id: 'blue', label: 'أزرق', hint: 'هادي ونضيف',
            light: { accent: '#2563c9', ink: '#ffffff', strong: '#1a4a9c', soft: '#e3ecfb', hi: '#5b8ff0', deep: '#0f2f66' },
            dark: { accent: '#5b8ff0', ink: '#050f22', strong: '#94b6ff', soft: '#17284a', hi: '#94b6ff', deep: '#1d3f86' },
        },
        {
            id: 'purple', label: 'بنفسجي', hint: 'مميز وحديث',
            light: { accent: '#7646c8', ink: '#ffffff', strong: '#5a30a6', soft: '#efe8fb', hi: '#a07cf0', deep: '#3a1c70' },
            dark: { accent: '#a585f2', ink: '#12081f', strong: '#c8b0ff', soft: '#2a1d45', hi: '#c8b0ff', deep: '#4a2a8a' },
        },
        {
            id: 'brown', label: 'بني', hint: 'بلدي وأصيل',
            light: { accent: '#975a2c', ink: '#ffffff', strong: '#75421e', soft: '#f4ebe3', hi: '#c98a5a', deep: '#4a2810' },
            dark: { accent: '#cd9264', ink: '#1a0e06', strong: '#e8b892', soft: '#36261b', hi: '#e8b892', deep: '#6a3e1c' },
        },
    ];

    const byId = (id) => PALETTES.find((p) => p.id === id) || PALETTES[0];
    const rgb = (hex) => {
        const h = String(hex).replace('#', '');
        return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    };

    /** The CSS custom properties for one palette + mode ('light' | 'dark'). */
    function vars(id, mode) {
        const c = byId(id)[mode === 'dark' ? 'dark' : 'light'];
        return {
            '--accent': c.accent, '--accent-ink': c.ink, '--accent-strong': c.strong, '--accent-soft': c.soft,
            '--accent-hi': c.hi, '--accent-deep': c.deep, '--accent-rgb': rgb(c.accent).join(', '),
        };
    }

    /** Sets the palette on a document root (style.setProperty), so it beats the CSS defaults. */
    function apply(el, id, mode) {
        const v = vars(id, mode);
        Object.keys(v).forEach((k) => el.style.setProperty(k, v[k]));
        el.dataset.palette = byId(id).id;
    }

    // WCAG contrast ratio, for the tests.
    function luminance(hex) {
        const [r, g, b] = rgb(hex).map((x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    function contrast(a, b) {
        const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
        return (x + 0.05) / (y + 0.05);
    }

    return { PALETTES, byId, vars, apply, contrast, rgb };
});
