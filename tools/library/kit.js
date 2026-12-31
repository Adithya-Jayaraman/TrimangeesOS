// TriKit — tiny runtime shared by the TrimangeesStore library apps
const K = (() => {
  const T = window.TriOS || { inOS: false, store: { get: async (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: async (k, v) => localStorage.setItem(k, JSON.stringify(v)) }, notify: async (t, b) => console.log(t, b), weather: async () => null, sky: async () => null, theme: async () => ({ dark: true }), on() {}, speak: async t => speechSynthesis.speak(new SpeechSynthesisUtterance(t)), share: async () => {}, user: async () => 'Guest', open: async () => {} };
  const el = (tag, p, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(p || {})) {
      if (v == null || v === false) continue;
      if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
      else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  };
  const K = {
    T, el, awake: true, wakers: [], lite: false, $: (s, r = document) => r.querySelector(s),
    rand: (a, b) => a + Math.random() * (b - a), int: (a, b) => Math.floor(a + Math.random() * (b - a + 1)), pick: a => a[Math.floor(Math.random() * a.length)],
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t, shuffle: a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    fmt: (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toLocaleString(undefined, { maximumFractionDigits: d }),
    get: (k, d) => T.store.get(k, d), set: (k, v) => T.store.set(k, v),
    notify: (t, b) => T.notify(t, b),
    btn: (text, on, primary) => el('button', { class: 'k-btn' + (primary ? ' p' : ''), text, onclick: on }),
    slider(label, min, max, val, step, on) { const v = el('b', { text: val }); const i = el('input', { type: 'range', min, max, step, value: val, oninput: () => { v.textContent = i.value; on(+i.value); } }); return el('label', {}, label, i, v); },
    top(app, root, ...right) { const t = el('div', { class: 'k-top' }, el('div', { class: 'k-ic', text: app.icon }), el('div', {}, el('b', { text: app.name }), el('small', { text: app.desc })), el('div', { class: 'k-sp' }), ...right); root.append(t); return t; },
    body(root) { const b = el('div', { class: 'k-body' }); root.append(b); return b; },
    // a canvas that fills its box and keeps the right size; draw(x, w, h, t, dt)
    canvas(box, draw, opts = {}) {
      const c = el('canvas', { class: 'k-cv' }); box.append(c); const x = c.getContext('2d'); let w = 0, h = 0, last = performance.now(), t = 0, run = true, acc = 0;
      const maxD = opts.dpr || (K.lite ? 1 : 1.25); const fpsOf = () => Math.min(opts.fps || 30, K.lite ? 20 : 60);
      const fit = () => { const r = box.getBoundingClientRect(); const d = Math.min(maxD, devicePixelRatio || 1); w = Math.max(1, r.width); h = Math.max(1, r.height); c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); opts.resize && opts.resize(w, h); };
      new ResizeObserver(fit).observe(box); fit();
      // the loop sleeps while the app can't be seen (minimised, other desktop, hidden tab) so it uses no CPU
      const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!K.awake) return; acc += dt; if (acc + .002 >= 1 / fpsOf()) { const d = Math.min(.05, acc); acc = 0; t += d; if (run && draw) draw(x, w, h, t, d); } requestAnimationFrame(loop); };
      K.wakers.push(() => { last = performance.now(); requestAnimationFrame(loop); });
      requestAnimationFrame(loop);
      return { c, x, get w() { return w; }, get h() { return h; }, pause(v) { run = !v; } };
    },
    stage(root) { const s = el('div', { class: 'k-stage' }); root.append(s); return s; },
    ctl(root, ...kids) { const c = el('div', { class: 'k-ctl' }, ...kids); root.append(c); return c; },
    over(stage, title, text, btnText, on) { const o = el('div', { class: 'k-over' }, el('h2', { text: title }), el('div', { text: text, style: { maxWidth: '420px', opacity: .9 } }), K.btn(btnText, () => { o.remove(); on(); }, true)); stage.append(o); return o; },
    // audio helpers
    ac: null, audio() { if (!K.ac) K.ac = new (window.AudioContext || window.webkitAudioContext)(); if (K.ac.state === 'suspended') K.ac.resume(); return K.ac; },
    noise(seconds = 2, brown) { const a = K.audio(); const b = a.createBuffer(1, a.sampleRate * seconds, a.sampleRate); const d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; } return b; },
    thunder(dist = 3, vol = 1) { // dist in km
      const a = K.audio(); const s = a.createBufferSource(); s.buffer = K.noise(6, true); const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(120, 1400 / (1 + dist * .7)); const g = a.createGain(); const t = a.currentTime + dist / .343 / 3 * .1;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.min(1, 1.4 / (1 + dist * .25)) * vol, t + (dist < 1 ? .03 : .4)); g.gain.exponentialRampToValueAtTime(.001, t + 3 + dist * .4);
      for (let i = 0; i < 4; i++) g.gain.setTargetAtTime(Math.min(1, 1.2 / (1 + dist * .25)) * vol * K.rand(.3, .9), t + .5 + i * K.rand(.3, .8), .2);
      s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + 7);
    },
    // a jagged lightning path from (x1,y1) towards (x2,y2), with branches
    bolt(x1, y1, x2, y2, rough = 60, depth = 6) {
      let pts = [[x1, y1], [x2, y2]]; let r = rough;
      for (let d = 0; d < depth; d++) { const n = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; n.push([(ax + bx) / 2 + K.rand(-r, r), (ay + by) / 2 + K.rand(-r, r) * .3], [bx, by]); } pts = n; r /= 2; }
      return pts;
    },
    drawBolt(x, pts, width = 3) {
      x.save(); x.lineJoin = 'round'; x.lineCap = 'round';
      for (const [lw, c] of [[width * 7, 'rgba(120,140,255,.12)'], [width * 3.5, 'rgba(160,180,255,.28)'], [width, '#fff']]) { x.lineWidth = lw; x.strokeStyle = c; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); }
      x.restore();
    },
    puff(x, cx, cy, r, alpha = .9, color = '255,255,255') { const g = x.createRadialGradient(cx, cy - r * .3, r * .1, cx, cy, r); g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(.7, `rgba(${color},${alpha * .55})`); g.addColorStop(1, `rgba(${color},0)`); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); },
    _sprites: new Map(),
    cloud(x, cx, cy, s, alpha = .9, color) {
      const seed = Math.abs(Math.round(cx * 7 + cy * 13)) % 5, key = seed + '|' + (color || '') ;
      let sp = K._sprites.get(key);
      if (!sp) { sp = el('canvas', { width: 300, height: 150 }); const c = sp.getContext('2d'); for (let i = 0; i < 9; i++) { const a = (seed * 3 + i * 7) % 11 / 11; K.puff(c, 150 + (i - 4) * 22, 95 - Math.sin(i / 8 * Math.PI) * 26 + a * 10, 30 + a * 22, 1, color); } K._sprites.set(key, sp); }
      x.globalAlpha = Math.min(1, alpha); x.drawImage(sp, cx - 150 * s, cy - 95 * s, 300 * s, 150 * s); x.globalAlpha = 1;
    },
    sky(x, w, h, top = '#3d6bd8', bot = '#a9d2ff') { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, w, h); },
    // value noise for procedural clouds
    noise2() { const p = new Uint8Array(512); for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 256; i++) p[i + 256] = p[i]; const f = t => t * t * (3 - 2 * t);
      const v = (x, y) => { const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, xf = x - Math.floor(x), yf = y - Math.floor(y); const a = p[p[X] + Y] / 255, b = p[p[X + 1] + Y] / 255, c = p[p[X] + Y + 1] / 255, d = p[p[X + 1] + Y + 1] / 255; const u = f(xf), w = f(yf); return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w; };
      return (x, y, oct = 4) => { let s = 0, amp = .5, fr = 1; for (let i = 0; i < oct; i++) { s += v(x * fr, y * fr) * amp; amp /= 2; fr *= 2; } return s; }; }
  };
  const setAwake = v => { if (v === K.awake) return; K.awake = v; if (v) K.wakers.forEach(f => f()); if (!v && K.ac && K.ac.state === 'running' && !K.keepSound) K.ac.suspend(); if (v && K.ac && K.ac.state === 'suspended') K.ac.resume(); };
  document.addEventListener('visibilitychange', () => setAwake(!document.hidden));
  T.on && T.on('visibility', v => setAwake(!!v));
  T.on && T.on('performance', p => { K.lite = !!(p && p.lite); });
  T.theme().then(t => { if (t && t.dark === false) document.body.classList.add('light'); if (t && t.accent) document.documentElement.style.setProperty('--acc', t.accent); }).catch(() => {});
  T.on && T.on('theme', t => document.body.classList.toggle('light', t.dark === false));

  // ======================= engines =======================
  // Calculator: inputs [{id,label,unit,value,min,max,step,options}], calc(v) -> {out:[[label,value,unit]], note}
  K.calc = (root, app) => {
    const s = app.spec; const b = K.body(root); const v = {};
    const form = el('div', { class: 'k-card', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: '12px' } });
    const out = el('div', { class: 'k-card', style: { marginTop: '14px' } });
    for (const i of s.inputs) {
      if (typeof i.value === 'function') i.value = i.value(); v[i.id] = i.value;
      const inp = i.options ? el('select', { class: 'k-in', onchange: e => { v[i.id] = isNaN(+e.target.value) ? e.target.value : +e.target.value; go(); } }, i.options.map(o => el('option', { value: Array.isArray(o) ? o[0] : o, text: Array.isArray(o) ? o[1] : o, selected: (Array.isArray(o) ? o[0] : o) == i.value })))
        : el('input', { class: 'k-in', type: 'number', value: i.value, min: i.min, max: i.max, step: i.step || 'any', oninput: e => { v[i.id] = +e.target.value; go(); } });
      form.append(el('label', { class: 'k-f' }, i.label + (i.unit ? ` (${i.unit})` : ''), inp));
    }
    function go() { out.innerHTML = ''; let r; try { r = s.calc({ ...v }); } catch (e) { r = { out: [['Error', e.message]] }; }
      const g = el('div', { class: 'k-out' }); for (const [l, val, u] of r.out) g.append(el('div', { text: l }), el('div', { class: 'v', text: val + (u ? ' ' + u : '') })); out.append(g);
      if (r.note) out.append(el('div', { class: 'k-note', html: r.note })); }
    b.append(form, out); if (s.about) b.append(el('div', { class: 'k-note', style: { marginTop: '14px' }, html: '<b>How it works:</b> ' + s.about })); go();
  };
  // Quiz: questions [[q, [answers], rightIndex, explain]]
  K.quiz = (root, app) => {
    const b = K.body(root); let qs, n, score, best;
    const start = async () => { qs = K.shuffle(app.spec.q).slice(0, app.spec.count || 10); n = 0; score = 0; best = await K.get('best', 0); show(); };
    function show() {
      b.innerHTML = '';
      if (n >= qs.length) { const pct = Math.round(score / qs.length * 100); if (score > best) K.set('best', score);
        b.append(el('div', { class: 'k-card', style: { maxWidth: '560px', margin: '30px auto', textAlign: 'center' } }, el('div', { style: { fontSize: '50px' }, text: pct >= 80 ? '🏆' : pct >= 50 ? '⛅' : '🌧️' }), el('div', { class: 'k-big', text: `${score} / ${qs.length}` }), el('p', { class: 'k-mut', text: score > best ? 'New best score!' : `Best so far: ${Math.max(best, score)}` }), K.btn('Play again', start, true)));
        return; }
      const [q, ans, right, why] = qs[n]; const order = K.shuffle(ans.map((a, i) => i));
      const card = el('div', { class: 'k-card', style: { maxWidth: '620px', margin: '10px auto' } }, el('div', { class: 'k-row', style: { justifyContent: 'space-between' } }, el('span', { class: 'k-chip', text: `Question ${n + 1} of ${qs.length}` }), el('span', { class: 'k-chip', text: `Score ${score}` })), el('h2', { text: q, style: { margin: '14px 0' } }));
      const fb = el('div');
      order.forEach(i => card.append(el('button', { class: 'k-btn k-opt', text: ans[i], onclick: e => {
        card.querySelectorAll('.k-opt').forEach(x => x.disabled = true); const ok = i === right; if (ok) score++;
        e.target.classList.add(ok ? 'ok' : 'no'); if (!ok) card.querySelectorAll('.k-opt')[order.indexOf(right)].classList.add('ok');
        fb.append(el('div', { class: 'k-note', html: (ok ? '✅ <b>Right!</b> ' : '❌ <b>Not quite.</b> ') + (why || '') }), el('div', { style: { textAlign: 'right', marginTop: '10px' } }, K.btn(n + 1 < qs.length ? 'Next' : 'See score', () => { n++; show(); }, true)));
      } })));
      card.append(fb); b.append(card);
    }
    start();
  };
  // Reference: items [{name, tag, facts:{k:v}, text, svg?}]
  K.ref = (root, app) => {
    const s = app.spec; const wrap = el('div', { class: 'k-ref' }); const nav = el('nav'); const art = el('article'); wrap.append(nav, art); root.append(wrap);
    const q = el('input', { class: 'k-in', placeholder: 'Search', style: { width: '100%', marginBottom: '6px' }, oninput: () => list() });
    let cur = 0;
    function list() { nav.innerHTML = ''; nav.append(q); s.items.forEach((it, i) => { if (q.value && !(it.name + ' ' + (it.text || '')).toLowerCase().includes(q.value.toLowerCase())) return; nav.append(el('div', { class: i === cur ? 'on' : '', html: `${it.icon ? it.icon + ' ' : ''}${it.name}${it.tag ? ` <span class="k-mut k-sm">· ${it.tag}</span>` : ''}`, onclick: () => { cur = i; list(); show(); } })); }); }
    function show() { const it = s.items[cur]; art.innerHTML = '';
      art.append(el('div', { class: 'k-mut k-sm', text: s.kicker || app.name }), el('h2', { html: (it.icon ? it.icon + ' ' : '') + it.name }));
      if (it.tag) art.append(el('span', { class: 'k-chip', text: it.tag }));
      if (it.facts) { const dl = el('dl', { class: 'k-facts' }); for (const [k, v] of Object.entries(it.facts)) dl.append(el('dt', { text: k }), el('dd', { text: v })); art.append(dl); }
      if (it.text) art.append(el('p', { html: it.text, style: { fontSize: '15px', lineHeight: 1.65, maxWidth: '640px' } }));
      art.append(el('div', { class: 'k-row', style: { marginTop: '16px' } }, K.btn('◀ Previous', () => { cur = (cur - 1 + s.items.length) % s.items.length; list(); show(); }), K.btn('Next ▶', () => { cur = (cur + 1) % s.items.length; list(); show(); }), K.btn('🔊 Read aloud', () => T.speak(it.name + '. ' + (it.text || '').replace(/<[^>]+>/g, '')))));
    }
    list(); show();
  };
  // Flashcards: cards [[front, back]]
  K.flash = (root, app) => {
    const b = K.body(root); let deck = K.shuffle(app.spec.cards), i = 0, known = 0;
    const card = el('div', { class: 'k-flash', onclick: () => card.classList.toggle('f') }, el('div', {}, el('div', { class: 's' }), el('div', { class: 's b' })));
    const info = el('div', { class: 'k-mut', style: { textAlign: 'center' } });
    const show = () => { card.classList.remove('f'); const [f, bk] = deck[i]; card.querySelector('.s').textContent = f; card.querySelector('.s.b').textContent = bk; info.textContent = `Card ${i + 1} of ${deck.length} · ${known} known · tap the card to flip`; };
    const next = k => { if (k) known++; i = (i + 1) % deck.length; if (i === 0) { deck = K.shuffle(deck); known = 0; } show(); };
    b.append(el('div', { class: 'k-mut', style: { textAlign: 'center' }, text: app.spec.hint || '' }), card, info, el('div', { class: 'k-row', style: { justifyContent: 'center', marginTop: '14px' } }, K.btn('Still learning', () => next(false)), K.btn('I knew it ✓', () => next(true), true)));
    show();
  };
  // Log: fields [{id,label,type:number|text|select|date|textarea,options,unit}], chart: field id
  K.log = async (root, app) => {
    const s = app.spec; const b = K.body(root); let rows = await K.get('rows', []);
    const form = el('div', { class: 'k-card', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(170px,1fr))', gap: '10px', alignItems: 'end' } }); const inputs = {};
    const today = () => new Date().toISOString().slice(0, 10);
    for (const f of s.fields) {
      const i = f.type === 'select' ? el('select', { class: 'k-in' }, f.options.map(o => el('option', { text: o }))) : f.type === 'textarea' ? el('textarea', { class: 'k-in', rows: 2 }) : el('input', { class: 'k-in', type: f.type === 'date' ? 'date' : f.type === 'number' ? 'number' : f.type === 'time' ? 'time' : 'text', value: f.type === 'date' ? today() : f.type === 'time' ? new Date().toTimeString().slice(0, 5) : '', step: 'any' });
      inputs[f.id] = i; form.append(el('label', { class: 'k-f', style: f.type === 'textarea' ? { gridColumn: '1/-1' } : {} }, f.label + (f.unit ? ` (${f.unit})` : ''), i));
    }
    form.append(K.btn('Add entry', async () => { const r = { t: Date.now() }; for (const f of s.fields) { r[f.id] = f.type === 'number' ? +inputs[f.id].value : inputs[f.id].value; if (f.type !== 'date' && f.type !== 'time' && f.type !== 'select') inputs[f.id].value = ''; } rows.unshift(r); await K.set('rows', rows); draw(); }, true));
    const chart = el('canvas', { style: { width: '100%', height: '160px', display: s.chart ? 'block' : 'none' } }); const list = el('div');
    b.append(form, el('div', { class: 'k-card', style: { marginTop: '12px', display: s.chart ? 'block' : 'none' } }, el('div', { class: 'k-mut k-sm', text: s.chartLabel || 'Chart' }), chart), el('div', { class: 'k-row', style: { margin: '14px 0 6px' } }, el('b', { text: 'Entries' }), el('span', { class: 'k-sp', style: { flex: 1 } }), K.btn('Export CSV', () => { const csv = [s.fields.map(f => f.label).join(','), ...rows.map(r => s.fields.map(f => JSON.stringify(r[f.id] ?? '')).join(','))].join('\n'); T.fs && T.fs.save ? T.fs.save(app.name + '.csv', csv) : null; })), list);
    function draw() {
      list.innerHTML = '';
      if (!rows.length) list.append(el('div', { class: 'k-mut', text: s.empty || 'No entries yet.' }));
      const t = el('table', { class: 'k-t' }, el('tr', {}, s.fields.map(f => el('th', { text: f.label })), el('th')));
      rows.forEach((r, i) => t.append(el('tr', {}, s.fields.map(f => el('td', { text: (r[f.id] ?? '') + (f.unit && r[f.id] !== '' ? ' ' + f.unit : '') })), el('td', {}, el('button', { class: 'k-btn', text: '✕', onclick: async () => { rows.splice(i, 1); await K.set('rows', rows); draw(); } })))));
      if (rows.length) list.append(t);
      if (s.summary && rows.length) list.prepend(el('div', { class: 'k-note', style: { marginBottom: '10px' }, html: s.summary(rows) }));
      if (s.chart) { const x = chart.getContext('2d'); const W = chart.width = chart.clientWidth * 2, H = chart.height = 320; x.clearRect(0, 0, W, H); const d = rows.slice(0, 30).reverse().map(r => +r[s.chart] || 0); if (!d.length) return; const mx = Math.max(...d, 1);
        d.forEach((v, i) => { const bw = W / d.length; const g = x.createLinearGradient(0, H, 0, 0); g.addColorStop(0, getComputedStyle(document.documentElement).getPropertyValue('--c1')); g.addColorStop(1, getComputedStyle(document.documentElement).getPropertyValue('--c2')); x.fillStyle = g; const bh = v / mx * (H - 40); x.fillRect(i * bw + 4, H - bh - 20, bw - 8, bh); x.fillStyle = '#9aa3bd'; x.font = '22px sans-serif'; x.textAlign = 'center'; x.fillText(K.fmt(v), i * bw + bw / 2, H - bh - 26); }); }
    }
    draw();
  };
  return K;
})();
