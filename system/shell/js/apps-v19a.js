// TrimangeesOS Max 1.9 — part A: storm alerts, lock-screen info, new widgets, Quick Notes,
// weather-station page, RoboDash (in progress), search-everything window, new settings pages.
(function () {
  const { h, esc, Settings, Bus, Notify, Apps, WM, openFile, fmtSize } = Tri; const I = Icons;
  const me = () => Settings.user;
  async function ensureDir(p) { if (!(await API.exists(p).catch(() => false))) await API.mkdir(p).catch(() => {}); }

  // ---------------- sky maths shared by several apps ----------------
  const SkyMath = {
    moon(date = new Date()) { // phase 0..1 (0 new, .5 full), illumination 0..1, name
      const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14) / 86400000;
      let p = ((date.getTime() / 86400000 - ref) / syn) % 1; if (p < 0) p += 1;
      const illum = (1 - Math.cos(p * 2 * Math.PI)) / 2;
      const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
      const name = names[Math.floor(((p + 1 / 16) % 1) * 8)];
      const icon = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'][Math.floor(((p + 1 / 16) % 1) * 8)];
      const daysToFull = ((0.5 - p + 1) % 1) * syn;
      return { phase: p, illum, name, icon, daysToFull, age: p * syn };
    },
    sun(date, lat, lon) { // NOAA-style approximation, returns Date objects
      const rad = Math.PI / 180, d = new Date(date); d.setHours(12, 0, 0, 0);
      const n = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
      const g = 2 * Math.PI / 365 * (n - 1);
      const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
      const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
      const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
      const mid = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) ;
      const rise = new Date(mid + (720 - 4 * (lon + ha) - eq) * 60000), set = new Date(mid + (720 - 4 * (lon - ha) - eq) * 60000);
      return { rise, set };
    }
  };
  window.SkyMath = SkyMath;
  const hm = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  // ---------------- #3 storm alerts ----------------
  const ALERTS = {
    thunder: { icon: '⛈️', title: 'Thunderstorm possible soon', tip: 'If you hear thunder, head indoors and stay away from windows.' },
    rain: { icon: '🌧️', title: 'Rain likely in the next hour', tip: 'Good time to grab an umbrella or bring things in from outside.' },
    wind: { icon: '💨', title: 'Strong gusts expected', tip: 'Gusts could knock over light things outside.' }
  };
  function upcoming(w, hours) {
    const hr = w && w.hourly; if (!hr || !hr.time) return [];
    const now = Date.now(); const out = [];
    hr.time.forEach((t, i) => { const at = new Date(t).getTime(); if (at >= now - 3600e3 && at <= now + hours * 3600e3) out.push({ at, code: hr.weather_code?.[i] ?? 0, pop: hr.precipitation_probability?.[i] ?? 0, gust: hr.wind_gusts_10m?.[i] ?? 0 }); });
    return out;
  }
  function stormCheck() {
    if (!me() || Settings.get('stormAlerts') === false) return;
    const w = TriWeather.get(); if (!w) return;
    const next1 = upcoming(w, 1), next2 = upcoming(w, 2);
    const found = [];
    if (Settings.get('alertThunder') !== false && next2.some(x => x.code >= 95)) found.push(['thunder', next2.find(x => x.code >= 95).at]);
    if (Settings.get('alertRain') !== false && next1.some(x => x.pop >= 60 && x.code >= 51)) found.push(['rain', next1.find(x => x.pop >= 60 && x.code >= 51).at]);
    if (Settings.get('alertWind') !== false && next2.some(x => x.gust >= 50)) { const x = next2.find(x => x.gust >= 50); found.push(['wind', x.at, Math.round(x.gust)]); }
    const log = Settings.get('stormAlertLog') || {};
    for (const [kind, at, extra] of found) {
      if (log[kind] && Date.now() - log[kind] < 3 * 3600e3) continue;
      log[kind] = Date.now(); const a = ALERTS[kind];
      const when = at <= Date.now() ? 'now' : 'around ' + new Date(at).toLocaleTimeString([], { hour: 'numeric' });
      Notify.push({ app: 'Storm alerts', icon: I.A.weather(), title: `${a.icon} ${a.title}`, body: `${kind === 'wind' ? `Up to ${extra} km/h, ` : ''}${when}. ${a.tip}${w.offline ? ' (from the last saved forecast)' : ''}`, timeout: 12000,
        actions: [{ label: 'Open Weather', primary: true, run: () => Apps.open('weather') }, { label: '☁️ Log the sky', run: () => { window.__sjPrefill = a.title + ' alert — '; Apps.open('skyjournal'); } }, { label: 'Alert settings', run: () => Apps.open('settings', { page: 'stormalerts' }) }] });
      Bus.emit('storm', kind); window.TriEco && TriEco.log({ app: 'stormalerts', kind: 'alert', title: a.icon + ' ' + a.title, alert: kind });
    }
    Settings.set('stormAlertLog', log);
  }
  Bus.on('weather', () => setTimeout(stormCheck, 1500)); setInterval(stormCheck, 10 * 60e3);
  window.TriStorm = { check: stormCheck, upcoming, reset: () => Settings.set('stormAlertLog', {}) };

  // ---------------- #6 lock-screen info ----------------
  function saveLockInfo() {
    try {
      const w = TriWeather.get(); const c = Settings.get('city'); const old = JSON.parse(localStorage.getItem('tri-lock-info') || '{}');
      const info = { ...old, on: Settings.get('lockInfo') !== false, city: c.name, lat: c.lat, lon: c.lon };
      if (w && w.current) { info.temp = Math.round(w.current.temperature_2m); info.code = w.current.weather_code; info.day = w.current.is_day; info.saved = Date.now();
        if (w.daily && w.daily.sunrise) { const k = w.daily.time.indexOf(new Date().toISOString().slice(0, 10)); info.sunrise = w.daily.sunrise[Math.max(0, k)]; info.sunset = w.daily.sunset[Math.max(0, k)]; } }
      localStorage.setItem('tri-lock-info', JSON.stringify(info));
    } catch {}
  }
  Bus.on('weather', saveLockInfo); Bus.on('settings', saveLockInfo);
  function lockPanel(lock) {
    let info = {}; try { info = JSON.parse(localStorage.getItem('tri-lock-info') || '{}'); } catch {}
    if (info.on === false) return;
    const lat = info.lat ?? 12.97, lon = info.lon ?? 77.75, now = new Date();
    const sun = SkyMath.sun(now, lat, lon); const rise = info.sunrise && new Date(info.sunrise).toDateString() === now.toDateString() ? new Date(info.sunrise) : sun.rise, set = info.sunset && new Date(info.sunset).toDateString() === now.toDateString() ? new Date(info.sunset) : sun.set;
    const m = SkyMath.moon(now); const story = (() => { try { return JSON.parse(localStorage.getItem('tri-last-story') || 'null'); } catch { return null; } })();
    const p = h('div', { class: 'lock-info' });
    if (info.temp != null) p.append(h('div', { class: 'li-w' }, h('span', { class: 'li-ic', html: I.weatherFor(info.code, info.day) }), h('div', {}, h('b', { text: info.temp + '°C' }), h('small', { text: (info.city || '') + (Date.now() - (info.saved || 0) > 3 * 3600e3 ? ' · earlier today' : '') }))));
    p.append(h('div', { class: 'li-row', html: `🌅 ${hm(rise)} &nbsp; 🌇 ${hm(set)}` }), h('div', { class: 'li-row', html: `${m.icon} ${m.name} · ${Math.round(m.illum * 100)}% lit` }));
    if (story && story.title) p.append(h('div', { class: 'li-row li-story', html: `📖 Continue <b>${esc(story.title)}</b> · ${story.pct}%` }));
    lock.append(p);
  }
  new MutationObserver(() => { const l = document.getElementById('lock'); if (l && !l.querySelector('.lock-info') && !l._liDone) { l._liDone = true; lockPanel(l); } }).observe(document.body, { childList: true, subtree: true });

  // ---------------- #12 new widgets ----------------
  const W = window.TriWidgetsExtra = window.TriWidgetsExtra || [];
  W.push(async ({ closeFlyouts }) => { // moon + sun
    const c = Settings.get('city'); const m = SkyMath.moon(); const s = SkyMath.sun(new Date(), c.lat, c.lon);
    return h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('nightsky'); } }, h('h4', { html: '🌙 Sky tonight' }),
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } }, h('div', { style: { fontSize: '44px', lineHeight: 1 }, text: m.icon }), h('div', {}, h('b', { text: m.name }), h('div', { class: 'muted small', text: `${Math.round(m.illum * 100)}% lit · full in ${Math.round(m.daysToFull)} d` }))),
      h('div', { class: 'muted small', style: { marginTop: '8px' }, text: `Sunrise ${hm(s.rise)} · Sunset ${hm(s.set)}` }));
  });
  W.push(async ({ weather, closeFlyouts }) => { // rain radar-style strip for the next 12 hours
    const box = h('div', { class: 'widget wide', onclick: () => { closeFlyouts(); Apps.open('weather'); } }, h('h4', { html: '🌧️ Rain, next 12 hours' }));
    const up = upcoming(weather, 12).slice(0, 13);
    if (!up.length) { box.append(h('div', { class: 'muted small', text: 'Needs a forecast — connect to the internet once.' })); return box; }
    const bars = h('div', { class: 'rain-strip' });
    up.forEach(x => bars.append(h('div', { class: 'rs-col', title: `${new Date(x.at).toLocaleTimeString([], { hour: 'numeric' })}: ${x.pop}% chance` }, h('i', { style: { height: Math.max(4, x.pop) + '%', background: x.code >= 95 ? '#b48cff' : x.pop >= 60 ? '#4aa3ff' : '#7fb8e0' } }), h('span', { text: new Date(x.at).toLocaleTimeString([], { hour: 'numeric' }).replace(/\s?[ap]m/i, m => m.trim()[0].toLowerCase()) }))));
    const storm = up.some(x => x.code >= 95), wet = up.find(x => x.pop >= 60);
    box.append(bars, h('div', { class: 'muted small', style: { marginTop: '6px' }, text: storm ? '⛈️ Thunderstorms possible' : wet ? `Rain likely from about ${new Date(wet.at).toLocaleTimeString([], { hour: 'numeric' })}` : 'Looks mostly dry' }));
    return box;
  });
  W.push(async ({ closeFlyouts }) => { // countdown
    const cd = Settings.get('countdown') || { title: 'New Year', date: `${new Date().getFullYear() + 1}-01-01` };
    const days = Math.ceil((new Date(cd.date + 'T00:00') - new Date()) / 86400000);
    const el = h('div', { class: 'widget' }, h('h4', { html: '⏳ Countdown' }), h('div', { style: { fontSize: '40px', fontWeight: 600, lineHeight: 1 }, text: Math.max(0, days) }), h('div', { class: 'muted', text: `day${days === 1 ? '' : 's'} until ${cd.title}` }),
      h('button', { class: 'btn', style: { marginTop: '8px', fontSize: '12px' }, text: 'Change', onclick: async e => { e.stopPropagation(); const t = await Tri.promptBox('Count down to what?', cd.title); if (!t) return; const d = await Tri.promptBox('Date (YYYY-MM-DD)', cd.date); if (!d || isNaN(new Date(d))) return; Settings.set('countdown', { title: t, date: d }); closeFlyouts(); } }));
    return el;
  });
  W.push(async ({ closeFlyouts }) => { // stories you're reading
    let s = null; try { s = JSON.parse(localStorage.getItem('tri-last-story') || 'null'); } catch {}
    if (!s || !s.title) return null;
    return h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('stories', { story: s.id }); } }, h('h4', { html: '📖 Reading' }), h('b', { text: s.title }), h('div', { class: 'st-bar', style: { margin: '8px 0 4px' } }, h('i', { style: { width: s.pct + '%' } })), h('div', { class: 'muted small', text: `${s.pct}% · tap to continue` }));
  });
  W.push(async ({ user, closeFlyouts }) => { // mini sky journal
    const list = await API.readJSON(`/Users/${user.name}/.tri/skyjournal.json`, []).catch(() => []);
    const last = list[list.length - 1];
    return h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('skyjournal'); } }, h('h4', { html: '☁️ Sky Journal' }),
      last ? h('div', {}, h('b', { text: last.cloud || 'Entry' }), h('div', { class: 'muted small', text: new Date(last.at).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }) + ` · ${list.length} entr${list.length === 1 ? 'y' : 'ies'}` })) : h('div', { class: 'muted small', text: 'No entries yet. Look up and log today\'s clouds!' }));
  });

  // ---------------- #13 weather station page (placeholder) ----------------
  const wReg = Apps.get('weather');
  if (wReg) { const orig = wReg.launch; wReg.launch = function (win, args) { orig.call(this, win, args); const b = h('button', { class: 'btn ws-btn', html: '📡 My weather station', onclick: () => stationPanel(win) }); win.body.style.position = 'relative'; win.body.append(b); }; }
  function stationPanel(win) {
    const old = win.body.querySelector('.ws-panel'); if (old) return old.remove();
    const tile = (ic, label, unit) => h('div', { class: 'ws-tile' }, h('div', { class: 'ws-ic', text: ic }), h('div', { class: 'ws-v', text: '--' }), h('div', { class: 'ws-u', text: unit }), h('div', { class: 'muted small', text: label }));
    const p = h('div', { class: 'ws-panel' }, h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, h('h2', { text: '📡 My weather station', style: { margin: 0, flex: 1 } }), h('button', { class: 'tbb', text: '✕', onclick: () => p.remove() })),
      h('div', { class: 'ws-status', html: '<span class="ws-dot"></span> No station connected' }),
      h('div', { class: 'ws-grid' }, tile('🌡️', 'Temperature', '°C'), tile('💧', 'Humidity', '%'), tile('🧭', 'Pressure', 'hPa'), tile('💨', 'Wind', 'km/h'), tile('🌬️', 'Wind direction', ''), tile('🌧️', 'Rain today', 'mm'), tile('☀️', 'Light', 'lux'), tile('🔋', 'Station battery', '%')),
      h('div', { class: 'muted', style: { marginTop: '14px', lineHeight: 1.5 }, text: 'This page is ready for your own weather station. When it is connected in a future update, its readings will appear here live, next to the forecast, and RoboDash will show the details.' }));
    win.body.append(p);
  }

  // ---------------- #9 CBLab (in progress) — was RoboDash; renamed in 2.9.9.2 ----------------
  Apps.register('cblab', {
    name: 'CBLab', keywords: 'cblab cb lab weather station sensors dashboard esp32 raspberry pi', width: 760, height: 520,
    icon: () => `<svg viewBox="0 0 48 48"><rect x="6" y="10" width="36" height="28" rx="7" fill="#2b3350"/><rect x="11" y="16" width="26" height="14" rx="4" fill="#0f1424"/><text x="24" y="27" font-size="9" font-weight="700" text-anchor="middle" fill="#ffb23d" font-family="system-ui">CB</text></svg>`,
    launch(win) {
      win.body.append(h('div', { class: 'rd-wrap' }, h('div', { class: 'rd-gear', text: '⚙️' }), h('div', { class: 'rd-title', text: 'IN PROGRESS' }),
        h('div', { class: 'rd-sub', text: 'CBLab is being built. Soon it will connect to your weather station and show its live readings here.' }),
        h('div', { class: 'rd-bar' }, h('i'))));
    }
  });
  // anything pinned as RoboDash becomes CBLab
  Bus.on('signedin', () => { const p = Settings.get('pinned') || []; if (p.includes('robodash')) Settings.set('pinned', p.map(x => x === 'robodash' ? 'cblab' : x)); });

  // ---------------- #17 Quick Notes ----------------
  const QN_DIR = () => `/Users/${me()}/Documents/Quick Notes`;
  async function quickNote() {
    if (!me()) return; const old = document.querySelector('.qn-pop'); if (old) { old.querySelector('textarea').focus(); return; }
    const ta = h('textarea', { placeholder: 'Type a quick note… (Ctrl+Enter to save, Esc to close)', spellcheck: true });
    const recent = h('div', { class: 'qn-recent' });
    const pop = h('div', { class: 'qn-pop' }, h('div', { class: 'qn-head' }, h('b', { text: '📝 Quick note' }), h('span', { class: 'muted small', text: 'Saved to Documents › Quick Notes' })), ta,
      h('div', { class: 'qn-btns' }, h('button', { class: 'btn', text: 'Open folder', onclick: () => { close(); Apps.open('explorer', { path: QN_DIR() }); } }), h('div', { style: { flex: 1 } }), h('button', { class: 'btn', text: 'Cancel', onclick: () => close() }), h('button', { class: 'btn primary', text: 'Save', onclick: () => save() })), recent);
    document.getElementById('app').append(pop); setTimeout(() => ta.focus(), 30);
    const close = () => pop.remove();
    async function save() {
      const t = ta.value.trim(); if (!t) return close();
      await ensureDir(`/Users/${me()}/Documents`); await ensureDir(QN_DIR());
      const d = new Date(); const pad = n => String(n).padStart(2, '0');
      const words = t.split(/\s+/).slice(0, 5).join(' ').replace(/[\\/:*?"<>|]/g, '').slice(0, 40);
      const name = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}-${pad(d.getMinutes())} ${words}.txt`;
      await API.write(`${QN_DIR()}/${name}`, t); Bus.emit('fs:changed'); close();
      window.TriEco && TriEco.log({ app: 'notepad', kind: 'note', title: 'Quick note: ' + words, path: `${QN_DIR()}/${name}` }); Notify.push({ app: 'Quick Notes', icon: Apps.icon('notepad'), title: 'Note saved', body: words, silent: true, timeout: 2500 });
    }
    ta.addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); save(); } });
    const list = (await API.list(QN_DIR()).catch(() => [])).filter(f => !f.dir).sort((a, b) => b.name.localeCompare(a.name)).slice(0, 4);
    if (list.length) { recent.append(h('div', { class: 'muted small', text: 'Recent' })); list.forEach(f => recent.append(h('div', { class: 'qn-item', text: f.name.replace(/\.txt$/, ''), onclick: () => { close(); openFile(`${QN_DIR()}/${f.name}`); } }))); }
  }
  document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.shiftKey && (e.key === 'N' || e.key === 'n')) { if (WM.active && WM.active.app === 'explorer' && WM.active.state !== 'min') return; e.preventDefault(); quickNote(); }
  }, true);
  window.TriQuickNote = quickNote;
  if (window.TriShell && TriShell.commands) TriShell.commands.note = { help: 'Save a quick note — note buy more rain gauge bottles', usage: 'note <text>', fn: async (a, x) => { if (!a.length) { quickNote(); return; } await ensureDir(QN_DIR()); const d = new Date(); const name = d.toISOString().slice(0, 16).replace('T', ' ').replace(':', '-') + ' ' + a.slice(0, 5).join(' ').replace(/[\\/:*?"<>|]/g, '') + '.txt'; await API.write(`${QN_DIR()}/${name}`, a.join(' ')); Bus.emit('fs:changed'); x.out('📝 Saved to Quick Notes'); } };

  // ---------------- #10 search everything ----------------
  Apps.register('searchall', {
    name: 'Search results', hidden: true, width: 860, height: 620, icon: () => I.U.search,
    launch(win, args) {
      const inp = h('input', { class: 'input', value: args.q || '', placeholder: 'Search inside your files…', style: { flex: 1 } });
      const out = h('div', { class: 'sa-out' });
      win.body.append(h('div', { class: 'toolbar' }, inp, h('button', { class: 'btn primary', text: 'Search', onclick: () => go() })), out);
      inp.addEventListener('keydown', e => e.key === 'Enter' && go());
      async function go() {
        const q = inp.value.trim(); out.innerHTML = ''; if (q.length < 2) return; WM.setTitle(win, `“${q}” — Search results`);
        out.append(h('div', { class: 'muted', style: { padding: '14px' }, text: 'Searching every text file on your pendrive…' }));
        const [g, f] = await Promise.all([API.grep('/Users/' + me(), q).catch(() => []), API.search('/Users/' + me(), q).catch(() => [])]);
        out.innerHTML = '';
        out.append(h('div', { class: 'sa-h', text: `Files with “${q}” inside (${g.length}${g.length >= 80 ? '+' : ''})` }));
        if (!g.length) out.append(h('div', { class: 'muted', style: { padding: '0 16px 10px' }, text: 'None found.' }));
        g.forEach(r => { const sn = esc(r.snippet).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`);
          out.append(h('div', { class: 'sa-item', onclick: () => openFile(r.path) }, h('span', { class: 'sa-ic', html: I.fileIcon(r.name) }), h('div', { style: { flex: 1, minWidth: 0 } }, h('b', { text: r.name }), h('div', { class: 'muted small', text: r.path.replace('/Users/' + me(), '~') + ` · ${r.count} match${r.count === 1 ? '' : 'es'}` }), h('div', { class: 'sa-snip', html: '…' + sn + '…' })))); });
        out.append(h('div', { class: 'sa-h', text: `Files and folders named like “${q}” (${f.length})` }));
        f.slice(0, 50).forEach(r => out.append(h('div', { class: 'sa-item', onclick: () => openFile(r.path, r.dir) }, h('span', { class: 'sa-ic', html: I.fileIcon(r.name, r.dir) }), h('div', {}, h('b', { text: r.name }), h('div', { class: 'muted small', text: r.path.replace('/Users/' + me(), '~') })))));
      }
      go = Tri.serial(go);
      go();
    }
  });
  window.TriSearchAll = q => Apps.open('searchall', { q });

  // ---------------- settings pages ----------------
  const P = window.TriSettingsPages = window.TriSettingsPages || [];
  P.push(['stormalerts', 'Storm alerts', I.U.bell || I.U.sparkle, ({ main, title, sub, row, toggle }) => {
    title('Storm alerts');
    main.append(h('div', { class: 'muted', style: { marginBottom: '14px', maxWidth: '680px', lineHeight: 1.5 }, text: 'A small notice when thunder, rain or strong wind is expected soon, using the forecast the OS already has. It keeps working offline from the last saved forecast. The same alert never repeats within 3 hours.' }));
    main.append(row(I.U.bell || I.U.sparkle, 'Storm alerts', 'Turn all alerts on or off', toggle(Settings.get('stormAlerts') !== false, v => Settings.set('stormAlerts', v))));
    sub('Which alerts');
    main.append(row(I.U.bolt || I.U.sparkle, '⛈️ Thunderstorms', 'Within the next 2 hours', toggle(Settings.get('alertThunder') !== false, v => Settings.set('alertThunder', v))),
      row(I.U.cloud || I.U.sparkle, '🌧️ Rain', '60% chance or more within the next hour', toggle(Settings.get('alertRain') !== false, v => Settings.set('alertRain', v))),
      row(I.U.wind || I.U.sparkle, '💨 Strong gusts', '50 km/h or more within the next 2 hours', toggle(Settings.get('alertWind') !== false, v => Settings.set('alertWind', v))));
    sub('Try it');
    main.append(h('button', { class: 'btn', text: 'Check the forecast now', onclick: () => { TriStorm.reset(); TriStorm.check(); } }));
  }]);
  P.push(['lockscreen', 'Lock screen', I.U.lock || I.U.sparkle, ({ main, title, row, toggle }) => {
    title('Lock screen');
    main.append(row(I.U.lock || I.U.sparkle, 'Show sky info on the lock screen', 'Weather, sunrise and sunset, moon phase, and the story you are reading', toggle(Settings.get('lockInfo') !== false, v => { Settings.set('lockInfo', v); saveLockInfo(); })));
    main.append(h('div', { class: 'muted small', style: { marginTop: '10px' }, text: 'Lock the screen with Win+L to see it.' }));
  }]);

  // stories: remember the last story for the lock screen and widget
  const st = Apps.get('stories');
  Bus.on('settings', () => {
    try { const P = Settings.get('storyProgress') || {}; const ids = Object.keys(P).filter(k => !P[k].done && P[k].para > 0).sort((a, b) => P[b].at - P[a].at); if (!ids.length) { localStorage.removeItem('tri-last-story'); return; }
      const id = ids[0]; if (!window.TriStories) return; TriStories.index().then(i => { const s = i.stories.find(x => x.id === id); if (s) localStorage.setItem('tri-last-story', JSON.stringify({ id, title: s.title, pct: Math.min(99, Math.round(P[id].para / s.paras * 100)) })); }); } catch {}
  });
})();
