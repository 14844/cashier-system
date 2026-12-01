/*
 * End-to-end encryption between the shop PC and the owner's phone.
 * The relay (Supabase) only ever sees encrypted blobs.
 * Shared by the PC bridge and the phone site.
 */
(function (root) {
    'use strict';
    const enc = new TextEncoder();
    const dec = new TextDecoder();
    const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

    const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
    const hex = (buf) => Array.from(new Uint8Array(buf), (x) => x.toString(16).padStart(2, '0')).join('');
    function b64(buf) {
        const b = new Uint8Array(buf);
        let s = '';
        for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
        return btoa(s);
    }
    const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

    const importKey = (raw64) => crypto.subtle.importKey('raw', unb64(raw64), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const newKey = () => b64(rand(32));
    const newId = () => hex(rand(16));

    async function seal(key, obj) {
        const iv = rand(12);
        const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(obj)));
        return { iv: b64(iv), ct: b64(ct) };
    }
    async function open(key, box) {
        const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct));
        return JSON.parse(dec.decode(pt));
    }

    /** 10-character one-time pairing code, shown as XXXXX-XXXXX. */
    const newCode = () => Array.from(rand(10), (x) => ALPHA[x % ALPHA.length]).join('');
    const normCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const showCode = (c) => `${c.slice(0, 5)}-${c.slice(5)}`;

    async function pairKey(code) {
        const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
        return crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt: enc.encode('cashier-pos-pair-v1'), iterations: 150000, hash: 'SHA-256' },
            base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'],
        );
    }
    async function pairTopic(code) {
        return 'pair-' + hex(await crypto.subtle.digest('SHA-256', enc.encode('topic:' + code))).slice(0, 32);
    }

    root.RCrypto = { b64, unb64, hex, importKey, newKey, newId, seal, open, newCode, normCode, showCode, pairKey, pairTopic };
})(self);
