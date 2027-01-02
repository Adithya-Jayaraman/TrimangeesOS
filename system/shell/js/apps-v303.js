// TrimangeesOS Max 3.0.3 — daily-driver essentials: Sound settings (output, microphone, volume for each app,
// Bluetooth headphones switch in by themselves) and PC programs in "Open with" for the file types they open.
(function () {
  const { h, esc, Settings, Bus, Notify, Apps } = Tri;
  const I = Icons; const me = () => Settings.user;
  const api = (u, b) => b === undefined ? fetch(u, { cache: 'no-store' }).then(r => r.json()) : fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());

  (window.TriSettingsPages = window.TriSettingsPages || []).push(['sound', 'Sound', I.U.volume || I.U.sound || '', async ({ main, title, sub, row, toggle }) => {
    title('Sound');
    const box = h('div'); main.append(box); let timer = null, busy = false;
    const slider = (v, fn) => { const s = h('input', { type: 'range', min: 0, max: 150, value: v ?? 0, style: { width: '180px' } }); s.onchange = () => fn(+s.value); s.oninput = () => { busy = true; }; s.onpointerup = () => { busy = false; }; return s; };
    async function draw() {
      if (busy || !main.isConnected) return; const s = await api('/api/v303/sound').catch(() => ({ ok: false }));
      box.innerHTML = '';
      if (!s.available) { box.append(h('div', { class: 'card', style: { padding: '16px' }, html: '<b>Sound devices show up in the PC edition</b><div class="small muted">Inside the Windows app or the web preview, Windows controls the sound. The volume in Quick settings still works.</div>' })); return; }
      const outs = h('div'); box.append(h('div', { class: 'subt', text: 'Play sound through' }), outs);
      s.outputs.forEach(o => outs.append(row(o.bt ? '🎧' : '🔊', o.label, o.def ? 'Playing now' : o.bt ? 'Bluetooth' : '', h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, slider(o.volume, v => api('/api/v303/sound', { device: o.name, volume: v })), o.def ? h('span', { class: 'small muted', text: '✓' }) : h('button', { class: 'btn', text: 'Use', onclick: async () => { await api('/api/v303/sound', { output: o.name }); draw(); } })))));
      box.append(h('div', { class: 'subt', text: 'Microphone' })); const ins = h('div'); box.append(ins);
      if (!s.inputs.length) ins.append(h('div', { class: 'muted small', text: 'No microphone found.' }));
      s.inputs.forEach(o => ins.append(row(o.bt ? '🎧' : '🎙', o.label, o.def ? 'In use' : '', h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, slider(o.volume, v => api('/api/v303/sound', { device: o.name, kind: 'input', volume: v })), o.def ? h('span', { class: 'small muted', text: '✓' }) : h('button', { class: 'btn', text: 'Use', onclick: async () => { await api('/api/v303/sound', { input: o.name }); draw(); } })))));
      box.append(h('div', { class: 'subt', text: 'Volume for each app' })); const ap = h('div'); box.append(ap);
      if (!s.apps.length) ap.append(h('div', { class: 'muted small', text: 'Apps that are playing sound show up here (TrimangeesOS itself, Chrome, VLC …).' }));
      s.apps.forEach(a => ap.append(row('🎵', a.app, a.muted ? 'Muted' : '', h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, slider(a.volume, v => api('/api/v303/sound', { app: a.id, volume: v })), h('button', { class: 'btn', text: a.muted ? 'Unmute' : 'Mute', onclick: async () => { await api('/api/v303/sound', { app: a.id, mute: !a.muted }); draw(); } })))));
      box.append(h('div', { class: 'subt', text: 'Bluetooth' }), row('🎧', 'Switch to Bluetooth headphones when they connect', 'Pair them in Settings → Network & devices → Bluetooth & devices', toggle(s.btAuto !== false, v => api('/api/v303/sound', { btAuto: v }))));
    }
    await draw(); timer = setInterval(() => { if (!main.isConnected) return clearInterval(timer); draw(); }, 4000);
  }]);
  Bus.on('shellev', ev => { if (ev && ev.type === 'sound' && ev.msg) Notify.push({ app: 'Sound', title: ev.msg, silent: true, timeout: 3500 }); });

  // PC programs in "Open with": each program's own list of file types
  let added = false;
  async function addNative() {
    if (added || !window.TriNative) return; const st = await TriNative.status().catch(() => ({})); if (!st.iso) return;
    const r = await api('/api/v303/filetypes').catch(() => null); if (!r || !r.ok) return; added = true;
    for (const a of r.apps.filter(x => !/^libreoffice-(writer|calc|impress)$/.test(x.id))) { const id = 'pc-' + a.id; if (!Apps.get(id)) Apps.register(id, { name: a.name, hidden: true, icon: () => `<img src="/api/native/icon?id=${encodeURIComponent(a.id)}" alt="" onerror="this.replaceWith(document.createTextNode('🖥'))">`, launch(win) { Tri.WM.close(win); TriNative.run({ desktop: a.id }); } });
      Tri.fileApps.add(id, a.exts, { label: a.name + ' (PC program)', open: async p => { const x = await TriNative.run({ desktop: a.id, file: p }); if (!x.ok) Notify.push({ title: 'Could not start ' + a.name, body: x.error }); } }); }
  }
  Bus.on('signedin', () => setTimeout(addNative, 6000)); Bus.on('native:setup', () => { added = false; setTimeout(addNative, 4000); });
})();
// ---- 3.0.3 lock screen: the weather and storm outlook under the clock
(function () {
  const chips = lock => {
    const clock = lock.querySelector('.clock'); if (!clock || clock.querySelector('.lock-chips')) return;
    const box = Tri.h('div', { class: 'lock-chips' }); const w = window.TriWeather && TriWeather.get ? TriWeather.get() : null; const c = w && w.current;
    if (c) box.append(Tri.h('span', { text: `${c.precipitation > 0 ? '🌧' : c.cloud_cover > 70 ? '☁️' : c.cloud_cover > 30 ? '⛅' : '☀️'} ${Math.round(c.temperature_2m)}° · ${(Tri.Settings.get('city') || {}).name || ''}`.replace(/ · $/, '') }));
    try { const d = window.TriStorm && TriStorm.data; if (d) { const x = TriStorm.hour(TriStorm.nowIndex(d), d); if (x && x.score >= 25) box.append(Tri.h('span', { text: '⚡ ' + x.level })); } } catch {}
    if (box.childNodes.length) clock.append(box);
  };
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.id === 'lock') setTimeout(() => chips(n), 50); }).observe(document.body, { childList: true });
})();

// ---- 3.0.4: TriMeet is gone (calls happen in Google Meet, in Chrome): take it off the taskbar and Start
Tri.Bus.on('signedin', () => { const S = Tri.Settings; for (const k of ['pinned', 'startPinned', 'startupApps']) { const l = S.get(k) || []; if (l.includes('meet')) S.set(k, l.filter(x => x !== 'meet')); } });
