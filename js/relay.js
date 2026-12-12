// Collegamento telefono → r1 per la posizione GPS.
//
// Il telefono (pagina gps.html) legge il GPS e pubblica la posizione su ntfy.sh, un servizio gratuito
// di messaggi senza account. L'r1 legge l'ultimo messaggio dello stesso "topic".
// La posizione viaggia CIFRATA (AES-GCM): la chiave sta solo nel QR code / nel link dopo il "#",
// che il browser non invia mai ai server. Chi conosce solo il nome del topic vede dati illeggibili.
const Relay = {
  BASE: 'https://ntfy.sh/',

  // ---------- Codici casuali ----------
  randomTopic() {
    const a = 'abcdefghijkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(20));
    return 'r1trip-' + Array.from(b, (x) => a[x % a.length]).join('');
  },
  randomKey() { return this.b64url(crypto.getRandomValues(new Uint8Array(16))); },

  b64url(bytes) {
    let s = ''; bytes.forEach((x) => { s += String.fromCharCode(x); });
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  unb64url(str) {
    const s = atob(str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4));
    return Uint8Array.from(s, (c) => c.charCodeAt(0));
  },

  // ---------- Cifratura ----------
  async importKey(k) {
    return crypto.subtle.importKey('raw', this.unb64url(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
  },
  async encrypt(k, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.importKey(k),
      new TextEncoder().encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
    return 'v1.' + this.b64url(out);
  },
  async decrypt(k, text) {
    if (!text || !text.startsWith('v1.')) throw new Error('formato sconosciuto');
    const all = this.unb64url(text.slice(3));
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, await this.importKey(k), all.slice(12));
    return JSON.parse(new TextDecoder().decode(pt));
  },

  // ---------- Invio / lettura ----------
  // POST con testo semplice: è una "simple request", nessun preflight CORS
  async publish(topic, k, obj) {
    const r = await fetch(this.BASE + topic, { method: 'POST', body: await this.encrypt(k, obj) });
    if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  },
  // Ultima posizione pubblicata (null se non ce n'è)
  async latest(topic, k) {
    const r = await fetch(this.BASE + topic + '/json?poll=1&since=latest', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const lines = (await r.text()).trim().split('\n').filter(Boolean);
    for (let i = lines.length - 1; i >= 0; i--) {
      const m = JSON.parse(lines[i]);
      if (m.event === 'message' && m.message) {
        try { return Object.assign(await this.decrypt(k, m.message), { id: m.id }); } catch (e) { /* non nostro */ }
      }
    }
    return null;
  },

  pairUrl(topic, k) {
    return new URL(`gps.html#t=${topic}&k=${k}`, location.href.split('#')[0]).href.replace(/\?[^#]*/, '');
  }
};
