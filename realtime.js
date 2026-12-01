/*
 * Minimal Supabase Realtime (Phoenix protocol) client: broadcast channels only.
 * No library needed; reconnects by itself with back-off.
 */
(function (root) {
    'use strict';

    class Realtime {
        constructor({ url, key, onStatus }) {
            this.url = String(url || '').replace(/\/$/, '');
            this.key = key;
            this.onStatus = onStatus || (() => {});
            this.ref = 0;
            this.channels = new Map();
            this.connected = false;
            this.backoff = 1000;
        }

        connect() {
            if (this.ws) return;
            const u = `${this.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(this.key)}&vsn=1.0.0`;
            let ws;
            try { ws = new WebSocket(u); } catch (e) { this.retry(); return; }
            this.ws = ws;
            ws.onopen = () => {
                this.connected = true;
                this.backoff = 1000;
                this.onStatus(true);
                this.channels.forEach((c) => this.join(c));
                this.hb = setInterval(() => this.push('phoenix', 'heartbeat', {}), 25000);
            };
            ws.onmessage = (e) => {
                let m;
                try { m = JSON.parse(e.data); } catch (x) { return; }
                const c = this.channels.get(m.topic);
                if (!c) return;
                if (m.event === 'phx_reply' && m.ref === c.joinRef) {
                    c.joined = !!(m.payload && m.payload.status === 'ok');
                    if (!c.joined) console.warn('realtime join failed', c.topic, JSON.stringify(m.payload));
                    if (c.joined) c.flush();
                } else if (m.event === 'broadcast' && m.payload && m.payload.event) {
                    c.handler(m.payload.event, m.payload.payload);
                } else if (m.event === 'phx_error' || m.event === 'phx_close') {
                    c.joined = false;
                    setTimeout(() => { if (this.channels.has(c.topic) && this.connected) this.join(c); }, 2000);
                }
            };
            ws.onclose = () => {
                clearInterval(this.hb);
                this.ws = null;
                const was = this.connected;
                this.connected = false;
                this.channels.forEach((c) => { c.joined = false; });
                if (was) this.onStatus(false);
                this.retry();
            };
            ws.onerror = () => { try { ws.close(); } catch (e) { /* ignore */ } };
        }

        retry() {
            clearTimeout(this.rt);
            this.rt = setTimeout(() => this.connect(), this.backoff);
            this.backoff = Math.min(this.backoff * 2, 30000);
        }

        push(topic, event, payload, joinRef) {
            if (!this.ws || this.ws.readyState !== 1) return null;
            const ref = String(++this.ref);
            this.ws.send(JSON.stringify({ topic, event, payload, ref, join_ref: joinRef }));
            return ref;
        }

        join(c) {
            // Phoenix: a join carries join_ref = its own ref, and every later message
            // on the channel must repeat it or the server drops the message.
            if (!this.ws || this.ws.readyState !== 1) return;
            const ref = String(++this.ref);
            c.joinRef = ref;
            this.ws.send(JSON.stringify({
                topic: c.topic, event: 'phx_join', ref, join_ref: ref,
                payload: {
                    config: { broadcast: { ack: false, self: false }, presence: { key: '' }, postgres_changes: [], private: false },
                    access_token: this.key,
                },
            }));
        }

        /** handler(event, payload). Messages sent before the join completes are queued. */
        channel(name, handler) {
            const topic = `realtime:${name}`;
            const c = {
                topic, handler, joined: false, joinRef: null, queue: [],
                send: (event, payload) => {
                    if (c.joined) this.push(topic, 'broadcast', { type: 'broadcast', event, payload }, c.joinRef);
                    else { c.queue.push([event, payload]); if (c.queue.length > 10) c.queue.shift(); }
                },
                flush: () => { const q = c.queue; c.queue = []; q.forEach(([e, p]) => c.send(e, p)); },
                leave: () => { this.channels.delete(topic); this.push(topic, 'phx_leave', {}, c.joinRef); },
            };
            this.channels.set(topic, c);
            if (this.connected) this.join(c);
            return c;
        }
    }

    root.Realtime = Realtime;
})(self);
