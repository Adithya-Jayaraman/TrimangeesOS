// TrimangeesOS Max 2.6.5 — night light and Do Not Disturb schedules, lock-screen widgets, Storage Sense,
// cloud sync of a Cloud folder (encrypted, through the Trimangees Firebase), sleep / sign-out screens,
// and the Snipping Tool with the screenshot annotator.
(function () {
  const { $, $$, h, esc, fmtSize, ext, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, WM, Apps, openFile, confirmBox, dialog } = Tri;
  const I = Icons; const me = () => Settings.user; const api = window.TriAPI29;
  const css = h('style', { text: `
  .sched { display: grid; grid-template-columns: auto 1fr; gap: 8px 12px; align-items: center; margin: 6px 0 4px 52px; font-size: 13px; }
  .sched input[type=time] { width: 110px; } .sched-days { display: flex; gap: 4px; } .sched-days button { width: 30px; height: 28px; border-radius: 6px; border: 1px solid var(--border-2); background: var(--panel-2); color: var(--text-2); font: inherit; font-size: 11.5px; } .sched-days button.on { background: var(--accent); border-color: var(--accent); color: #fff; }
  .lock-more { position: absolute; right: 36px; bottom: 96px; display: flex; flex-direction: column; gap: 8px; align-items: flex-end; z-index: 3; color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,.6); }
  .lock-more .lm { background: rgba(0,0,0,.28); backdrop-filter: blur(14px); border-radius: 12px; padding: 10px 14px; font-size: 13px; max-width: 300px; display: flex; gap: 10px; align-items: center; }
  .lock-more .lm b { font-weight: 600; } .lock-more .lm small { display: block; opacity: .8; }
  .ss-bar { height: 18px; border-radius: 9px; overflow: hidden; display: flex; background: var(--panel-3); margin: 10px 0 6px; } .ss-bar i { height: 100%; }
  .ss-legend { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 12px; } .ss-legend span::before { content: ''; display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin-right: 5px; background: var(--c); }
  .cloud-key { font: 13px 'Cascadia Code', Consolas, monospace; letter-spacing: .06em; background: var(--panel-2); border: 1px solid var(--border); border-radius: 8px; padding: 8px 12px; user-select: all; }
  #tri-sleep { position: fixed; inset: 0; z-index: 2147483600; background: #000; color: #bbb; display: grid; place-items: center; font-size: 18px; opacity: 0; transition: opacity .5s; } #tri-sleep.on { opacity: 1; }
  .snip-ov { position: fixed; inset: 0; z-index: 2147483500; cursor: crosshair; } .snip-ov img { position: absolute; inset: 0; width: 100%; height: 100%; } .snip-ov .dim { position: absolute; inset: 0; background: rgba(0,0,0,.4); }
  .snip-ov .sel { position: absolute; border: 2px solid #fff; box-shadow: 0 0 0 9999px rgba(0,0,0,.4); display: none; } .snip-ov .winhl { position: absolute; border: 3px solid var(--accent); background: rgba(255,138,61,.12); display: none; pointer-events: none; }
  .snip-ov .bar { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); display: flex; gap: 4px; background: var(--panel-solid); border: 1px solid var(--border-2); border-radius: 10px; padding: 5px; box-shadow: var(--shadow); cursor: default; }
  .snip-ov .bar button { height: 32px; padding: 0 10px; border: 0; border-radius: 6px; background: none; color: var(--text); font: inherit; font-size: 12.5px; display: flex; gap: 6px; align-items: center; } .snip-ov .bar button.on { background: var(--accent-soft); color: var(--accent); } .snip-ov .bar button:hover { background: var(--panel-3); }
  .ann-wrap { flex: 1; overflow: auto; display: grid; place-items: center; background: repeating-conic-gradient(rgba(127,127,127,.12) 0 25%, transparent 0 50%) 0 0 / 20px 20px; padding: 18px; }
  .ann-wrap canvas { box-shadow: 0 6px 24px rgba(0,0,0,.35); max-width: none; cursor: crosshair; }
  .ann-tools { display: flex; align-items: center; gap: 4px; padding: 6px 8px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
  .ann-tools .tbb.on { background: var(--accent-soft); color: var(--accent); } .ann-sw { width: 20px; height: 20px; border-radius: 50%; border: 2px solid transparent; cursor: default; } .ann-sw.on { border-color: var(--text); }
  ` }); document.head.append(css);
  const hm = s => { const [a, b] = String(s || '0:0').split(':').map(Number); return a * 60 + (b || 0); };
  const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const inRange = (from, to, t = nowMin()) => from <= to ? t >= from && t < to : t >= from || t < to;

  // ============================================================ night light + Do Not Disturb schedules (12, 13)
  function sunTimes() {
    let info = {}; try { info = JSON.parse(localStorage.getItem('tri-lock-info') || '{}'); } catch {}
    const today = new Date().toDateString(); const mm = d => { const x = new Date(d); return x.getHours() * 60 + x.getMinutes(); };
    if (info.sunset && new Date(info.sunset).toDateString() === today) return [mm(info.sunset), mm(info.sunrise)];
    if (window.SkyMath) { try { const s = SkyMath.sun(new Date(), info.lat ?? 12.97, info.lon ?? 77.75); return [mm(s.set), mm(s.rise)]; } catch {} }
    return [18 * 60 + 30, 6 * 60 + 15];
  }
  let lastNL = null, lastDND = null;
  function tickSched() {
    if (!me()) return;
    const n = Settings.get('nightSched') || { mode: 'off' };
    if (n.mode !== 'off') { const [f, t] = n.mode === 'sun' ? sunTimes() : [hm(n.from || '20:00'), hm(n.to || '07:00')]; const want = inRange(f, t); if (want !== lastNL) { lastNL = want; if (!!Settings.get('nightLight') !== want) Settings.set('nightLight', want); } }
    const d = Settings.get('focusSched') || { on: false };
    if (d.on) { const days = d.days || [0, 1, 2, 3, 4, 5, 6]; const from = hm(d.from || '22:00'), to = hm(d.to || '07:00'); const day = new Date().getDay(); const startDay = nowMin() < from && from > to ? (day + 6) % 7 : day; const want = days.includes(startDay) && inRange(from, to); if (want !== lastDND) { lastDND = want; if (!!Settings.get('focus') !== want) Settings.set('focus', want); } }
    const rec = Settings.get('focusWhenBusy') !== false && (window.TriRecorder && TriRecorder.busy || document.fullscreenElement);
    if (rec && !Settings.get('focus')) { Settings.set('focus', true); tickSched.auto = true; } else if (!rec && tickSched.auto) { tickSched.auto = false; Settings.set('focus', false); }
  }
  setInterval(tickSched, 30000); Bus.on('signedin', () => { lastNL = lastDND = null; setTimeout(tickSched, 2000); });
  const P = window.TriSettingsPages = window.TriSettingsPages || [];
  const timeIn = (v, on) => { const i = h('input', { type: 'time', class: 'input', value: v }); i.onchange = () => on(i.value); return i; };
  P.push(['schedules', 'Night light & Do Not Disturb', I.U.moon || I.U.sun, ({ main, title, sub, row, toggle, refresh }) => {
    title('Night light & Do Not Disturb'); sub('Turn them on and off by themselves at set times.');
    const n = Settings.get('nightSched') || { mode: 'off', from: '20:00', to: '07:00' };
    const mode = h('select', { class: 'select' }, [['off', 'Off (I turn it on myself)'], ['sun', 'Sunset to sunrise'], ['custom', 'Set hours']].map(([v, l]) => h('option', { value: v, text: l, selected: n.mode === v })));
    mode.onchange = () => { Settings.set('nightSched', { ...n, mode: mode.value }); lastNL = null; tickSched(); refresh(); };
    main.append(row(I.U.sun, 'Night light schedule', n.mode === 'sun' ? (() => { const [f, t] = sunTimes(); const x = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); return `Today: ${x(f)} to ${x(t)} (from Bengaluru's sunset and sunrise)`; })() : 'Warmer colours in the evening are easier on your eyes', mode));
    if (n.mode === 'custom') main.append(h('div', { class: 'sched' }, h('span', { text: 'Turn on' }), timeIn(n.from || '20:00', v => { Settings.set('nightSched', { ...n, from: v }); lastNL = null; tickSched(); }), h('span', { text: 'Turn off' }), timeIn(n.to || '07:00', v => { Settings.set('nightSched', { ...n, to: v }); lastNL = null; tickSched(); })));
    const d = Settings.get('focusSched') || { on: false, from: '22:00', to: '07:00', days: [0, 1, 2, 3, 4, 5, 6] };
    main.append(row(I.U.bellOff, 'Do Not Disturb schedule', 'Notifications stay quiet (they still go to the list)', toggle(!!d.on, v => { Settings.set('focusSched', { ...d, on: v }); lastDND = null; tickSched(); refresh(); })));
    if (d.on) { const days = new Set(d.days || [0, 1, 2, 3, 4, 5, 6]);
      main.append(h('div', { class: 'sched' }, h('span', { text: 'From' }), timeIn(d.from || '22:00', v => { Settings.set('focusSched', { ...d, from: v }); lastDND = null; tickSched(); }), h('span', { text: 'Until' }), timeIn(d.to || '07:00', v => { Settings.set('focusSched', { ...d, to: v }); lastDND = null; tickSched(); }),
        h('span', { text: 'Days' }), h('div', { class: 'sched-days' }, ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((l, i) => h('button', { class: days.has(i) ? 'on' : '', text: l, onclick: e => { days.has(i) ? days.delete(i) : days.add(i); e.target.classList.toggle('on'); Settings.set('focusSched', { ...d, days: [...days] }); lastDND = null; } }))))); }
    main.append(row(I.U.bellOff, 'Do Not Disturb while recording the screen or in full screen', 'So pop-ups never appear in a video or a presentation', toggle(Settings.get('focusWhenBusy') !== false, v => Settings.set('focusWhenBusy', v))));
  }]);

  // ============================================================ lock-screen widgets (15)
  async function saveLockExtra() {
    if (!me()) return;
    try {
      const ev = await API.readJSON(`/Users/${me()}/.tri/calendar.json`, {}); const now = new Date(); let next = null;
      for (let i = 0; i < 14 && !next; i++) { const d = new Date(now); d.setDate(d.getDate() + i); const k = d.toISOString().slice(0, 10); const l = (ev[k] || []).slice().sort((a, b) => (a.time || '').localeCompare(b.time || '')); for (const e of l) { if (i === 0 && e.time && hm(e.time) < nowMin()) continue; next = { title: e.title || e.text || 'Event', when: (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString([], { weekday: 'long' })) + (e.time ? ' · ' + e.time : '') }; break; } }
      const tasks = window.TriPlanner && TriPlanner.todayCount ? TriPlanner.todayCount() : null;
      localStorage.setItem('tri-lock-extra', JSON.stringify({ on: Settings.get('lockWidgets') !== false, next, notif: Notify.list.length, tasks, user: me(), t: Date.now() }));
    } catch {}
  }
  Bus.on('signedin', () => setTimeout(saveLockExtra, 3000)); Bus.on('notify', Tri.debounce(saveLockExtra, 1000)); setInterval(saveLockExtra, 5 * 60000);
  new MutationObserver(() => { const l = document.getElementById('lock'); if (l && !l._lm) { l._lm = true; saveLockExtra().then(() => lockWidgets(l)); } }).observe(document.body, { childList: true, subtree: true });
  function lockWidgets(lock) {
    let x = {}; try { x = JSON.parse(localStorage.getItem('tri-lock-extra') || '{}'); } catch {}
    if (x.on === false) return;
    const box = h('div', { class: 'lock-more' });
    if (x.next) box.append(h('div', { class: 'lm', html: `📅 <div><b>${esc(x.next.title)}</b><small>${esc(x.next.when)}</small></div>` }));
    if (x.tasks) box.append(h('div', { class: 'lm', html: `✅ <div><b>${x.tasks} task${x.tasks > 1 ? 's' : ''} for today</b><small>TriPlanner</small></div>` }));
    if (x.notif) box.append(h('div', { class: 'lm', html: `🔔 <div><b>${x.notif} notification${x.notif > 1 ? 's' : ''}</b><small>waiting for you</small></div>` }));
    const b = window.TriBattery && TriBattery.info; if (b && b.level != null) box.append(h('div', { class: 'lm', html: `${b.charging ? '⚡' : '🔋'} <div><b>${b.level}%</b><small>${b.charging ? 'Charging' : 'On battery'}</small></div>` }));
    if (box.children.length) lock.append(box);
  }
  P.push(['lockwidgets', 'Lock screen widgets', I.U.lock || I.U.widgets, ({ main, title, sub, row, toggle }) => {
    title('Lock screen widgets'); sub('Small cards on the lock screen: your next event, tasks for today, notifications and battery.');
    main.append(row(I.U.widgets, 'Show widgets on the lock screen', 'Only titles are shown — nothing is readable in detail without signing in', toggle(Settings.get('lockWidgets') !== false, v => { Settings.set('lockWidgets', v); saveLockExtra(); })));
    main.append(row(I.U.lock, 'Lock when the PC wakes from sleep', 'Asks for your PIN after the lid is opened', toggle(Settings.get('lockOnWake') !== false, v => Settings.set('lockOnWake', v))));
  }]);

  // ============================================================ Storage Sense (22)
  const COLORS = ['#ff8a3d', '#0090ff', '#46a758', '#8e4ec6', '#e5484d', '#12a594', '#ffc53d'];
  P.push(['storagesense', 'Storage Sense', I.U.storage || I.A.drive(), async ({ main, title, sub, row, toggle, refresh }) => {
    title('Storage Sense'); sub('See what fills your drive and clean it up — by hand or by itself.');
    main.append(h('div', { class: 'muted', text: 'Looking at your files…' }));
    const days = Settings.get('senseDays') || 30;
    const s = await api('/api/v29/sense?user=' + encodeURIComponent(me()) + '&days=' + days).catch(() => null); main.lastChild.remove();
    if (!s) return main.append(h('div', { class: 'empty', text: 'Could not read the drive.' }));
    const total = s.folders.reduce((a, f) => a + f.size, 0) + s.items.reduce((a, i) => a + i.size, 0);
    const parts = [...s.folders, { name: 'Can be cleaned', size: s.items.reduce((a, i) => a + i.size, 0) }].filter(f => f.size > 0);
    main.append(h('div', { class: 'card', style: { padding: '14px 16px' } }, h('b', { text: 'Your things: ' + fmtSize(total) }), h('div', { class: 'ss-bar' }, parts.map((f, i) => h('i', { title: f.name + ' · ' + fmtSize(f.size), style: { width: Math.max(0.5, f.size / Math.max(1, total) * 100) + '%', background: COLORS[i % COLORS.length] } }))),
      h('div', { class: 'ss-legend' }, parts.map((f, i) => h('span', { style: { '--c': COLORS[i % COLORS.length] }, text: `${f.name} ${fmtSize(f.size)}` })))));
    const pick = new Set(s.items.filter(i => i.size > 0 && ['bin', 'thumbs', 'installed-updates'].includes(i.id)).map(i => i.id));
    const freeLbl = h('b');
    const upd = () => { freeLbl.textContent = fmtSize(s.items.filter(i => pick.has(i.id)).reduce((a, i) => a + i.size, 0)); };
    main.append(h('h3', { style: { margin: '18px 0 6px' }, text: 'Clean up' }));
    for (const it of s.items) { const cb = h('input', { type: 'checkbox', checked: pick.has(it.id), disabled: !it.size, onchange: () => { cb.checked ? pick.add(it.id) : pick.delete(it.id); upd(); } }); main.append(row(I.U.trash, it.name, `${fmtSize(it.size)} · ${it.note}`, cb)); }
    main.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', margin: '12px 0' } }, h('button', { class: 'btn primary', text: 'Clean up now', onclick: async () => {
      if (!pick.size) return; if (pick.has('oldsystem') && !(await confirmBox('Remove the previous version?', 'You will not be able to "go back" to the TrimangeesOS version before this one.', null, 'Remove'))) return;
      const r = await api('/api/v29/sense?user=' + encodeURIComponent(me()), { what: [...pick], days }); Notify.push({ app: 'Storage Sense', icon: I.A.drive(), title: 'Freed ' + fmtSize(r.freed || 0), silent: true }); Bus.emit('fs:changed'); refresh(); } }), h('span', { class: 'muted' }, 'Frees ', freeLbl)));
    upd();
    main.append(h('h3', { style: { margin: '18px 0 6px' }, text: 'Automatic' }));
    const when = h('select', { class: 'select' }, [['off', 'Never'], ['low', 'When the drive is almost full'], ['week', 'Every week'], ['month', 'Every month']].map(([v, l]) => h('option', { value: v, text: l, selected: (Settings.get('senseAuto') || 'low') === v })));
    when.onchange = () => Settings.set('senseAuto', when.value);
    const dsel = h('select', { class: 'select' }, [14, 30, 60, 90].map(n => h('option', { value: n, text: n + ' days', selected: days === n }))); dsel.onchange = () => { Settings.set('senseDays', +dsel.value); refresh(); };
    main.append(row(I.U.storage || I.A.drive(), 'Run Storage Sense by itself', 'Empties the Recycle Bin of old things, removes temporary files and installed update files', when), row(I.U.dl, 'Downloads you have not opened for', 'These go to the Recycle Bin first, never straight away', dsel));
  }]);
  async function autoSense() {
    if (!me()) return; const mode = Settings.get('senseAuto') || 'low'; if (mode === 'off') return;
    const last = Settings.get('senseLast') || 0; let due = false;
    if (mode === 'week') due = Date.now() - last > 7 * 864e5; if (mode === 'month') due = Date.now() - last > 30 * 864e5;
    if (mode === 'low') { const st = await API.status().catch(() => null); const d = st && st.drive; due = d && d.total && d.free / d.total < 0.08 && Date.now() - last > 864e5; }
    if (!due) return;
    const r = await api('/api/v29/sense?user=' + encodeURIComponent(me()), { what: ['thumbs', 'installed-updates'], days: Settings.get('senseDays') || 30 }).catch(() => null);
    Settings.set('senseLast', Date.now()); if (r && r.freed > 5e6) Notify.push({ app: 'Storage Sense', icon: I.A.drive(), title: 'Storage Sense freed ' + fmtSize(r.freed), body: 'Temporary files and installed update files were removed.', silent: true });
  }
  Bus.on('signedin', () => setTimeout(autoSense, 60000)); setInterval(autoSense, 6 * 3600e3);

  // ============================================================ cloud sync (24) — the Cloud folder, end-to-end encrypted, through Firebase
  const DB = window.TRI_CHAT_DB_BASE || 'https://mysterysolver-trimangees-default-rtdb.firebaseio.com';
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = buf => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => { const bin = atob(s); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
  const hex = buf => [...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('');
  const Cloud = window.TriCloud = {
    state: 'off', msg: '', busy: false, key: null, room: null,
    dir: () => `/Users/${me()}/Cloud`,
    async setup(secret) {
      Cloud.room = hex(await crypto.subtle.digest('SHA-256', te.encode('tri-cloud-room:' + secret))).slice(0, 32);
      const base = await crypto.subtle.importKey('raw', te.encode(secret), 'PBKDF2', false, ['deriveKey']);
      Cloud.key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: te.encode('trimangees-cloud-v1'), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    },
    async enc(bytes) { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, Cloud.key, bytes); const out = new Uint8Array(12 + c.byteLength); out.set(iv); out.set(new Uint8Array(c), 12); return b64(out); },
    async dec(s) { const a = unb64(s); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, Cloud.key, a.slice(12))); },
    fb: (p, opts) => fetch(`${DB}/triCloud/${Cloud.room}/${p}.json`, opts).then(r => { if (!r.ok) throw new Error('Cloud ' + r.status); return r.json(); }),
    async idOf(rel) { return hex(await crypto.subtle.digest('SHA-256', te.encode(Cloud.room + rel))).slice(0, 24); },
    async walk(dir, base = '') { const out = {}; let l = []; try { l = await API.list(dir); } catch { return out; } for (const it of l) { if (it.name.startsWith('.')) continue; const rel = base + it.name; if (it.dir) Object.assign(out, await Cloud.walk(joinPath(dir, it.name), rel + '/')); else out[rel] = { mtime: it.mtime, size: it.size }; } return out; },
    set(state, msg) { Cloud.state = state; Cloud.msg = msg || ''; Bus.emit('cloud', state); },
    async sync() {
      if (Cloud.busy || !me() || !Settings.get('cloudOn') || !Settings.get('cloudSecret')) return; if (!navigator.onLine) return Cloud.set('offline', 'Waiting for the internet');
      Cloud.busy = true; Cloud.set('syncing', 'Syncing…');
      try {
        if (!Cloud.key) await Cloud.setup(Settings.get('cloudSecret'));
        await API.ensureDir(Cloud.dir()).catch(() => {});
        const local = await Cloud.walk(Cloud.dir()); const remoteRaw = (await Cloud.fb('index')) || {}; const last = { ...(Settings.get('cloudLast') || {}) };
        const remote = {}; for (const [k, v] of Object.entries(remoteRaw)) { try { remote[td.decode(await Cloud.dec(v.n))] = { ...v, k }; } catch {} }
        const all = new Set([...Object.keys(local), ...Object.keys(remote)]); let up = 0, down = 0, del = 0;
        const upload = async rel => { const L = local[rel]; if (L.size > 5e6) return; const data = new Uint8Array(await (await fetch(API.url(joinPath(Cloud.dir(), rel)))).arrayBuffer()); const k = await Cloud.idOf(rel); const rev = Date.now();
          await Cloud.fb('data/' + k, { method: 'PUT', body: JSON.stringify(await Cloud.enc(data)) }); await Cloud.fb('index/' + k, { method: 'PUT', body: JSON.stringify({ n: await Cloud.enc(te.encode(rel)), s: L.size, r: rev, d: null }) }); last[rel] = { l: L.mtime, r: rev }; up++; };
        const download = async (rel, R, as) => { const data = await Cloud.dec(await Cloud.fb('data/' + R.k)); const p = joinPath(Cloud.dir(), as || rel); await API.ensureDir(parentPath(p)).catch(() => {}); await API.write(p, new Blob([data])); const st = await API.stat(p); if (!as) last[rel] = { l: st.mtime, r: R.r }; down++; };
        for (const rel of all) {
          const L = local[rel], R = remote[rel], S = last[rel];
          try {
            if (L && !R) await upload(rel);
            else if (!L && R && !R.d) { if (S) { await Cloud.fb('index/' + R.k, { method: 'PATCH', body: JSON.stringify({ d: 1, r: Date.now() }) }); await Cloud.fb('data/' + R.k, { method: 'DELETE' }); delete last[rel]; del++; } else await download(rel, R); }
            else if (L && R && R.d) { if (S && L.mtime === S.l) { await API.trash(joinPath(Cloud.dir(), rel), me()); delete last[rel]; del++; } else await upload(rel); }
            else if (L && R) {
              const lch = !S || L.mtime !== S.l, rch = !S || R.r !== S.r;
              if (lch && !rch) await upload(rel);
              else if (!lch && rch) await download(rel, R);
              else if (lch && rch) { if (S || L.size !== R.s) { const i = rel.lastIndexOf('.'); const other = i > 0 ? rel.slice(0, i) + ' (from another device)' + rel.slice(i) : rel + ' (from another device)'; await download(rel, R, other); await upload(rel); } else last[rel] = { l: L.mtime, r: R.r }; }
            } else if (!L && (!R || R.d)) delete last[rel];
          } catch (e) { console.warn('[cloud]', rel, e); }
        }
        Settings.set('cloudLast', last); Settings.set('cloudWhen', Date.now());
        if (down || del) Bus.emit('fs:changed', Cloud.dir());
        Cloud.set('ok', `Up to date · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${up + down + del ? ` · ${up} up, ${down} down${del ? ', ' + del + ' removed' : ''}` : ''}`);
      } catch (e) { Cloud.set('error', e.message); } finally { Cloud.busy = false; }
    }
  };
  setInterval(() => Cloud.sync(), 90000); Bus.on('signedin', () => { Cloud.key = null; setTimeout(() => Cloud.sync(), 15000); });
  Bus.on('fs:changed', Tri.debounce(d => { if (d && me() && String(d).startsWith(Cloud.dir())) Cloud.sync(); }, 4000));
  const newSecret = () => { const a = crypto.getRandomValues(new Uint8Array(15)); return [...a].map(x => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[x % 32]).join('').match(/.{5}/g).join('-'); };
  P.push(['cloud', 'Cloud sync', I.U.globe || I.U.sparkle, ({ main, title, sub, row, toggle, refresh }) => {
    title('Cloud sync'); sub('Everything in your Cloud folder is copied to your other TrimangeesOS computers — through the internet, locked with your cloud key.');
    if (!Settings.get('cloudSecret')) Settings.set('cloudSecret', newSecret());
    const r0 = row(I.U.globe || I.U.sparkle, 'Sync my Cloud folder', Cloud.msg || (Settings.get('cloudOn') ? 'Waiting…' : 'Off'), toggle(!!Settings.get('cloudOn'), v => { Settings.set('cloudOn', v); if (v) { API.ensureDir(Cloud.dir()).catch(() => {}); Cloud.sync(); } else Cloud.set('off', 'Off'); refresh(); }));
    main.append(r0); const off = Bus.on('cloud', () => { const st = r0.querySelector('small'); if (!r0.isConnected) return off(); if (st) st.textContent = Cloud.msg; });
    main.append(h('div', { class: 'card', style: { padding: '14px 16px', margin: '10px 0' } }, h('b', { text: 'Your cloud key' }), h('div', { class: 'muted small', style: { margin: '4px 0 10px' }, text: 'On your other computer, open Settings → Cloud sync and type this key. Files are locked with it before they leave this computer — without the key nobody can read them.' }),
      h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } }, h('span', { class: 'cloud-key', text: Settings.get('cloudSecret') }), h('button', { class: 'btn', text: 'Copy', onclick: () => navigator.clipboard.writeText(Settings.get('cloudSecret')) }),
        h('button', { class: 'btn', text: 'Use a key from another computer', onclick: async () => { const k = await Tri.promptBox('Cloud key', ''); if (!k) return; Settings.set('cloudSecret', k.trim().toUpperCase()); Settings.set('cloudLast', {}); Cloud.key = null; Cloud.sync(); refresh(); } }))));
    main.append(row(I.A.folder(), 'Open the Cloud folder', 'Files up to 5 MB each are synced. Changed on two computers at once? Both copies are kept.', h('button', { class: 'btn', text: 'Open', onclick: () => Apps.open('explorer', { path: Cloud.dir() }) })),
      row(I.U.refresh, 'Sync now', Settings.get('cloudWhen') ? 'Last: ' + new Date(Settings.get('cloudWhen')).toLocaleString() : 'Not yet', h('button', { class: 'btn', text: 'Sync now', disabled: !Settings.get('cloudOn'), onclick: () => Cloud.sync() })));
  }]);

  // ============================================================ sleep and sign-out screens (33, 35)
  window.TriSleep = async function () {
    const ov = h('div', { id: 'tri-sleep', text: 'Going to sleep…' }); document.body.append(ov); requestAnimationFrame(() => ov.classList.add('on'));
    try { if (Settings.user) await API.writeJSON(Settings.file(), Settings.data); } catch {}
    const r = await api('/api/v29/sleep', {}).catch(() => ({ ok: false }));
    setTimeout(() => ov.remove(), r.ok ? 6000 : 1500); if (!r.ok) Notify.push({ title: 'Sleep', body: 'Sleep works on the TrimangeesOS PC edition.' });
  };
  // add Sleep to the power menus (menu() is shared, so watch for the power menu being drawn)
  document.addEventListener('click', e => {
    const btn = e.target.closest && e.target.closest('.s-foot .iconbtn, #power-btn'); if (!btn || !window.TriNative || !TriNative.iso) return;
    setTimeout(() => { const m = $('.ctx'); if (!m || m.querySelector('[data-sleep]')) return; const rows = [...m.querySelectorAll('.mi')]; const shut = rows.find(r => /Shut down/.test(r.textContent)); if (!shut) return;
      const row = h('div', { class: 'mi', 'data-sleep': 1, onclick: () => { Tri.closeMenu(); TriSleep(); } }, h('span', { html: I.U.moon }), h('span', { text: 'Sleep' })); m.insertBefore(row, shut); }, 0);
  });

  // ============================================================ Snipping Tool with annotator (50)
  async function grabScreen() {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: 'desktop' } } });
    const v = h('video', { muted: true }); v.srcObject = s; await v.play(); await new Promise(r => setTimeout(r, 120));
    const c = h('canvas', { width: v.videoWidth, height: v.videoHeight }); c.getContext('2d').drawImage(v, 0, 0); s.getTracks().forEach(t => t.stop()); return c;
  }
  const Snip = window.TriSnip = {
    async start(mode = Settings.get('snipMode') || 'rect', delay = 0) {
      if (delay) await new Promise(r => setTimeout(r, delay * 1000));
      let full; try { full = await grabScreen(); } catch (e) { return Notify.push({ app: 'Snipping Tool', title: 'Could not capture the screen', body: e.message }); }
      const sx = full.width / screen.width, sy = full.height / screen.height, ox = (window.screenX || 0), oy = (window.screenY || 0);
      const ov = h('div', { class: 'snip-ov' }); const img = h('img', { src: full.toDataURL('image/png') }); const sel = h('div', { class: 'sel' }), hl = h('div', { class: 'winhl' });
      ov.append(img, mode === 'rect' ? sel : h('div', { class: 'dim' }), hl);
      const B = (m, l, ic) => h('button', { class: mode === m ? 'on' : '', html: ic + l, onclick: e => { e.stopPropagation(); ov.remove(); Settings.set('snipMode', m); if (m === 'full') Snip.edit(full); else Snip.startFrom(full, m); } });
      const bar = h('div', { class: 'bar', onmousedown: e => e.stopPropagation() }, B('rect', 'Area', '▭ '), B('window', 'Window', '🗔 '), B('full', 'Full screen', '🖥 '), h('button', { text: 'Cancel', onclick: () => ov.remove() }));
      ov.append(bar); document.body.append(ov);
      Snip._wire(ov, full, mode, sel, hl, sx, sy, ox, oy);
    },
    startFrom(full, mode) { const ov = h('div', { class: 'snip-ov' }); const sel = h('div', { class: 'sel' }), hl = h('div', { class: 'winhl' }); ov.append(h('img', { src: full.toDataURL('image/png') }), mode === 'rect' ? sel : h('div', { class: 'dim' }), hl); document.body.append(ov); Snip._wire(ov, full, mode, sel, hl, full.width / screen.width, full.height / screen.height, window.screenX || 0, window.screenY || 0); },
    async _wire(ov, full, mode, sel, hl, sx, sy, ox, oy) {
      const crop = (x, y, w, hh) => { const c = h('canvas', { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(hh)) }); c.getContext('2d').drawImage(full, x, y, w, hh, 0, 0, w, hh); return c; };
      const key = e => { if (e.key === 'Escape') { ov.remove(); document.removeEventListener('keydown', key, true); } }; document.addEventListener('keydown', key, true);
      if (mode === 'rect') {
        ov.onmousedown = e => { if (e.target.closest('.bar')) return; const x0 = e.clientX, y0 = e.clientY; sel.style.display = 'block';
          const mm = ev => Object.assign(sel.style, { left: Math.min(x0, ev.clientX) + 'px', top: Math.min(y0, ev.clientY) + 'px', width: Math.abs(ev.clientX - x0) + 'px', height: Math.abs(ev.clientY - y0) + 'px' });
          const mu = ev => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); const w = Math.abs(ev.clientX - x0), hh = Math.abs(ev.clientY - y0); if (w < 6 || hh < 6) return; ov.remove(); document.removeEventListener('keydown', key, true); Snip.edit(crop((Math.min(x0, ev.clientX) + ox) * sx, (Math.min(y0, ev.clientY) + oy) * sy, w * sx, hh * sy)); };
          addEventListener('mousemove', mm); addEventListener('mouseup', mu); };
      } else {
        const targets = WM.wins.filter(w => w.desk === WM.desk && w.state !== 'min').sort((a, b) => b.el.style.zIndex - a.el.style.zIndex).map(w => { const b = w.el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
        if (window.TriNative && TriNative.iso) { const g = await api('/api/v29/native-geom').catch(() => []); for (const n of (TriNative.windows || [])) { const q = g.find(x => x.id === n.id); if (q) targets.unshift({ x: q.x / sx - ox, y: q.y / sy - oy, w: q.w / sx, h: q.h / sy }); } }
        let cur = null;
        ov.onmousemove = e => { cur = targets.find(t => e.clientX >= t.x && e.clientX <= t.x + t.w && e.clientY >= t.y && e.clientY <= t.y + t.h) || null; if (cur) Object.assign(hl.style, { display: 'block', left: cur.x + 'px', top: cur.y + 'px', width: cur.w + 'px', height: cur.h + 'px' }); else hl.style.display = 'none'; };
        ov.onclick = e => { if (e.target.closest('.bar') || !cur) return; ov.remove(); document.removeEventListener('keydown', key, true); Snip.edit(crop((cur.x + ox) * sx, (cur.y + oy) * sy, cur.w * sx, cur.h * sy)); };
      }
    },
    async edit(canvas, path) {
      // save a copy straight away, like Windows
      const dir = `/Users/${me()}/Pictures/Screenshots`; await API.ensureDir(dir).catch(() => {});
      if (!path) { path = `${dir}/Screenshot ${window.TriDateName()}.png`; const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); await API.write(path, blob); Bus.emit('fs:changed', dir); Tri.sound && Tri.sound('notify'); }
      Apps.open('snip', { annotate: canvas, path });
    }
  };
  // the annotator window
  function annotator(win, canvas, path) {
    WM.setTitle(win, 'Snipping Tool — ' + baseName(path));
    const base = h('canvas', { width: canvas.width, height: canvas.height }); base.getContext('2d').drawImage(canvas, 0, 0);
    const view = h('canvas', { width: canvas.width, height: canvas.height }); const ctx = view.getContext('2d');
    let tool = 'pen', color = '#e5484d', size = 4, zoom = Math.min(1, (win.el.offsetWidth - 60) / canvas.width, (win.el.offsetHeight - 150) / canvas.height); const shapes = []; const redo = [];
    const draw = (extra) => { ctx.clearRect(0, 0, view.width, view.height); ctx.drawImage(base, 0, 0); for (const s of [...shapes, ...(extra ? [extra] : [])]) paint(s); };
    function paint(s) {
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = s.c; ctx.fillStyle = s.c; ctx.lineWidth = s.w;
      if (s.t === 'pen' || s.t === 'hl') { if (s.t === 'hl') { ctx.globalAlpha = .35; ctx.lineWidth = s.w * 5; ctx.lineCap = 'square'; } ctx.beginPath(); s.p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
      if (s.t === 'rect') ctx.strokeRect(s.x, s.y, s.x2 - s.x, s.y2 - s.y);
      if (s.t === 'ell') { ctx.beginPath(); ctx.ellipse((s.x + s.x2) / 2, (s.y + s.y2) / 2, Math.abs(s.x2 - s.x) / 2, Math.abs(s.y2 - s.y) / 2, 0, 0, Math.PI * 2); ctx.stroke(); }
      if (s.t === 'arrow') { const a = Math.atan2(s.y2 - s.y, s.x2 - s.x), L = 10 + s.w * 3; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x2, s.y2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(s.x2, s.y2); ctx.lineTo(s.x2 - L * Math.cos(a - .45), s.y2 - L * Math.sin(a - .45)); ctx.lineTo(s.x2 - L * Math.cos(a + .45), s.y2 - L * Math.sin(a + .45)); ctx.closePath(); ctx.fill(); }
      if (s.t === 'text') { ctx.font = `600 ${10 + s.w * 4}px Segoe UI, sans-serif`; ctx.textBaseline = 'top'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(s.s, s.x, s.y); ctx.fillText(s.s, s.x, s.y); }
      if (s.t === 'blur') { const x = Math.min(s.x, s.x2), y = Math.min(s.y, s.y2), w = Math.abs(s.x2 - s.x), hh = Math.abs(s.y2 - s.y); if (w > 2 && hh > 2) { const px = 12, tmp = h('canvas', { width: Math.max(1, Math.ceil(w / px)), height: Math.max(1, Math.ceil(hh / px)) }); tmp.getContext('2d').drawImage(base, x, y, w, hh, 0, 0, tmp.width, tmp.height); ctx.imageSmoothingEnabled = false; ctx.drawImage(tmp, 0, 0, tmp.width, tmp.height, x, y, w, hh); } }
      ctx.restore();
    }
    const pos = e => { const r = view.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * view.width, (e.clientY - r.top) / r.height * view.height]; };
    view.onmousedown = async e => {
      const [x, y] = pos(e);
      if (tool === 'text') { const t = await Tri.promptBox('Text', '', win.body); if (t) { shapes.push({ t: 'text', s: t, x, y, c: color, w: size }); redo.length = 0; draw(); } return; }
      if (tool === 'crop') { let s = { t: 'rect', x, y, x2: x, y2: y, c: '#fff', w: 2 }; const mm = ev => { const [a, b] = pos(ev); s.x2 = a; s.y2 = b; draw(s); }; const mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); const X = Math.round(Math.min(s.x, s.x2)), Y = Math.round(Math.min(s.y, s.y2)), W = Math.round(Math.abs(s.x2 - s.x)), H = Math.round(Math.abs(s.y2 - s.y)); if (W < 8 || H < 8) return draw(); draw(); const c = h('canvas', { width: W, height: H }); c.getContext('2d').drawImage(view, X, Y, W, H, 0, 0, W, H); base.width = view.width = W; base.height = view.height = H; base.getContext('2d').drawImage(c, 0, 0); shapes.length = 0; redo.length = 0; setZoom(zoom); draw(); }; addEventListener('mousemove', mm); addEventListener('mouseup', mu); return; }
      const s = tool === 'pen' || tool === 'hl' ? { t: tool, p: [[x, y]], c: tool === 'hl' && color === '#e5484d' ? '#ffe629' : color, w: size } : { t: tool, x, y, x2: x, y2: y, c: color, w: size };
      const mm = ev => { const [a, b] = pos(ev); if (s.p) s.p.push([a, b]); else { s.x2 = a; s.y2 = b; } draw(s); };
      const mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); shapes.push(s); redo.length = 0; draw(); };
      addEventListener('mousemove', mm); addEventListener('mouseup', mu);
    };
    const tools = [['pen', '✏️ Pen'], ['hl', '🖍 Highlighter'], ['arrow', '➜ Arrow'], ['rect', '▭ Box'], ['ell', '◯ Circle'], ['text', 'T Text'], ['blur', '▦ Blur'], ['crop', '✂ Crop']];
    const bar = h('div', { class: 'ann-tools' });
    const drawBar = () => { bar.innerHTML = '';
      tools.forEach(([k, l]) => bar.append(h('button', { class: 'tbb' + (tool === k ? ' on' : ''), text: l, onclick: () => { tool = k; drawBar(); } })));
      bar.append(h('div', { class: 'sep' }), ...['#e5484d', '#ff8a3d', '#ffe629', '#46a758', '#0090ff', '#8e4ec6', '#ffffff', '#111111'].map(c => h('span', { class: 'ann-sw' + (color === c ? ' on' : ''), style: { background: c }, onclick: () => { color = c; drawBar(); } })));
      const sz = h('input', { type: 'range', min: 1, max: 12, value: size, style: { width: '80px' }, oninput: () => size = +sz.value }); bar.append(sz, h('div', { class: 'sep' }),
        h('button', { class: 'tbb', html: I.U.undo, title: 'Undo (Ctrl+Z)', onclick: undo }), h('button', { class: 'tbb', html: I.U.redo, title: 'Redo (Ctrl+Y)', onclick: redoF }), h('button', { class: 'tbb', html: I.U.zoomout, onclick: () => setZoom(zoom / 1.25) }), h('button', { class: 'tbb', html: I.U.zoomin, onclick: () => setZoom(zoom * 1.25) }),
        h('div', { style: { flex: 1 } }), h('button', { class: 'tbb', html: I.U.copy + 'Copy', onclick: copy }), window.TriOCR ? h('button', { class: 'tbb', text: '🔤 Copy text', title: 'Copy the words in this picture', onclick: () => TriOCR.fromCanvas(view, win.body) }) : null, h('button', { class: 'tbb', html: I.U.save + 'Save', onclick: () => save(false) }), h('button', { class: 'tbb', html: I.U.save + 'Save as', onclick: () => save(true) }),
        h('button', { class: 'btn primary', html: '➕ New snip', onclick: () => { WM.minimize(win); setTimeout(() => Snip.start(), 350); } })); };
    const undo = () => { if (shapes.length) { redo.push(shapes.pop()); draw(); } }, redoF = () => { if (redo.length) { shapes.push(redo.pop()); draw(); } };
    const setZoom = z => { zoom = Math.max(.1, Math.min(4, z)); view.style.width = view.width * zoom + 'px'; view.style.height = view.height * zoom + 'px'; };
    async function copy() { try { const blob = await new Promise(r => view.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); Notify.push({ app: 'Snipping Tool', title: 'Copied', body: 'Paste it anywhere with Ctrl+V', silent: true, timeout: 2500 }); } catch (e) { Notify.push({ title: 'Could not copy', body: e.message }); } }
    async function save(as) { let p = path; if (as) { p = await Tri.filePicker({ mode: 'save', host: win.body, name: baseName(path) }); if (!p) return; if (!/\.(png|jpe?g)$/i.test(p)) p += '.png'; } const jpg = /\.jpe?g$/i.test(p); const blob = await new Promise(r => view.toBlob(r, jpg ? 'image/jpeg' : 'image/png', .92)); await API.write(p, blob); path = p; Bus.emit('fs:changed', parentPath(p)); Notify.push({ app: 'Snipping Tool', icon: Apps.icon('snip'), title: 'Saved', body: baseName(p), silent: true, timeout: 2500, actions: [{ label: 'Show', run: () => Apps.open('explorer', { path: parentPath(p) }) }] }); }
    win.el.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'z') { e.preventDefault(); undo(); } if (e.ctrlKey && e.key === 'y') { e.preventDefault(); redoF(); } if (e.ctrlKey && e.key === 'c') { e.preventDefault(); copy(); } if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(false); } }); win.el.tabIndex = -1;
    drawBar(); win.body.append(bar, h('div', { class: 'ann-wrap' }, view)); setZoom(zoom); draw();
  }
  Apps.register('snip', {
    name: 'Snipping Tool', keywords: 'screenshot snip capture screen annotate draw arrow blur crop print screen', icon: () => I.A.snip(), width: 1000, height: 700,
    launch(win, args) {
      if (args.annotate) return annotator(win, args.annotate, args.path);
      if (args.path && /\.(png|jpe?g|webp)$/i.test(args.path)) { const im = new Image(); im.onload = () => { const c = h('canvas', { width: im.naturalWidth, height: im.naturalHeight }); c.getContext('2d').drawImage(im, 0, 0); annotator(win, c, args.path); }; im.src = API.url(args.path); return; }
      win.el.style.width = '560px'; win.el.style.height = '330px';
      const delay = h('select', { class: 'select' }, [0, 3, 5, 10].map(n => h('option', { value: n, text: n ? n + ' seconds' : 'No delay' })));
      const go = m => { WM.minimize(win); setTimeout(() => Snip.start(m, +delay.value), 350); };
      win.body.append(h('div', { style: { padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' } }, h('div', { style: { fontSize: '18px', fontWeight: 600 }, text: 'Snipping Tool' }), h('div', { class: 'muted', text: 'Take a picture of the screen, then draw arrows, boxes and text on it, blur private things, and crop. Pictures go to Pictures › Screenshots. Shortcut: Win+Shift+S or Print Screen.' }),
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, h('button', { class: 'btn primary', text: '▭ Area', onclick: () => go('rect') }), h('button', { class: 'btn', text: '🗔 Window', onclick: () => go('window') }), h('button', { class: 'btn', text: '🖥 Full screen', onclick: () => go('full') }), h('button', { class: 'btn', text: '⏺ Record video', onclick: () => { WM.close(win); setTimeout(() => TriRecorder.start(), 250); } })),
        h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, h('span', { class: 'muted small', text: 'Wait before snipping:' }), delay)));
    }
  });
  Tri.fileApps.add('snip', ['png', 'jpg', 'jpeg', 'webp'], { label: 'Snipping Tool (draw on it)' });
  document.addEventListener('keydown', e => { if (!me() || $('#lock')) return; if (e.metaKey && e.shiftKey && (e.key === 'S' || e.key === 's')) { e.preventDefault(); e.stopImmediatePropagation(); Snip.start(); } else if (e.key === 'PrintScreen') { e.preventDefault(); Snip.start(); } }, true);
})();
