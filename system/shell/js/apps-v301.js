// TrimangeesOS Max 3.0.1 — TriAssistant: one box (Alt+Space) that finds apps, settings and files (words inside them too),
// answers quick sums, unit changes and the weather, does things in plain English ("turn on dark mode",
// "make a folder called storms"), and — if you add your own Gemini API key — asks Gemini.
(function () {
  const { h, esc, baseName, parentPath, Settings, Bus, Notify, Apps, WM, dialog } = Tri;
  const I = Icons; const me = () => Settings.user;
  const css = h('style', { text: `
  .ta-back { position: fixed; inset: 0; z-index: 2147483000; background: rgba(5,7,12,.35); display: flex; justify-content: center; align-items: flex-start; padding-top: 12vh; }
  .ta { width: min(720px, 92vw); max-height: 72vh; display: flex; flex-direction: column; background: var(--panel-solid); border: 1px solid var(--border-2); border-radius: 16px; box-shadow: var(--shadow); overflow: hidden; animation: pop .14s ease; }
  .ta-in { display: flex; align-items: center; gap: 12px; padding: 14px 18px; border-bottom: 1px solid var(--border); } .ta-in svg { width: 20px; height: 20px; opacity: .7; }
  .ta-in input { flex: 1; font-size: 19px; background: none; border: 0; outline: none; color: var(--text); }
  .ta-body { overflow: auto; padding: 6px 8px 10px; } .ta-h { font-size: 11.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .4px; color: var(--text-2); padding: 10px 10px 4px; }
  .ta-r { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border-radius: 9px; cursor: default; } .ta-r.on, .ta-r:hover { background: var(--panel-3); }
  .ta-r .ic { width: 26px; height: 26px; flex: none; display: grid; place-items: center; font-size: 18px; } .ta-r .ic svg, .ta-r .ic img { width: 24px; height: 24px; }
  .ta-r .t { flex: 1; min-width: 0; } .ta-r .t b { font-weight: 500; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .ta-r .t small { color: var(--text-2); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ta-r kbd { font-size: 11px; color: var(--text-2); }
  .ta-ans { margin: 6px 10px; padding: 14px 16px; border-radius: 12px; background: var(--panel-2); line-height: 1.6; font-size: 14px; user-select: text; white-space: pre-wrap; }
  .ta-ans .big { font-size: 26px; font-weight: 600; } .ta-out { font: 12.5px/1.5 ui-monospace, monospace; }
  .ta-foot { display: flex; gap: 14px; padding: 8px 16px; border-top: 1px solid var(--border); font-size: 11.5px; color: var(--text-2); }
  ` }); document.head.append(css);

  // ---------------------------------------------------------------- quick answers
  function mathAnswer(q) {
    const s = q.replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '').replace(/\^/g, '**').replace(/(\d)\s*%\s*of\s*(\d)/gi, '$1/100*$2');
    if (!/^[\d\s+\-*/().%*]+$/.test(s) || !/\d/.test(s) || !/[+\-*/%]/.test(s)) return null;
    try { const v = Function('"use strict";return (' + s + ')')(); if (typeof v === 'number' && isFinite(v)) return Math.round(v * 1e10) / 1e10; } catch {} return null;
  }
  const UNITS = { km: ['mi', 0.621371, 'miles'], mi: ['km', 1.609344, 'km'], kg: ['lb', 2.20462, 'lb'], lb: ['kg', 0.453592, 'kg'], m: ['ft', 3.28084, 'ft'], ft: ['m', 0.3048, 'm'], cm: ['in', 0.393701, 'inches'], in: ['cm', 2.54, 'cm'], l: ['gal', 0.264172, 'US gallons'], kmh: ['mph', 0.621371, 'mph'], mph: ['kmh', 1.609344, 'km/h'] };
  function unitAnswer(q) {
    let m = /^(-?[\d.]+)\s*°?\s*(c|f|celsius|fahrenheit)\b(?:\s+(?:in|to)\s+\w+)?$/i.exec(q.trim());
    if (m) { const v = +m[1]; return /^c/i.test(m[2]) ? `${v} °C = ${Math.round((v * 9 / 5 + 32) * 10) / 10} °F` : `${v} °F = ${Math.round(((v - 32) * 5 / 9) * 10) / 10} °C`; }
    m = /^(-?[\d.]+)\s*(km\/h|kmh|km|mi|miles?|kg|lbs?|m|ft|feet|cm|in|inch(?:es)?|l|litres?|liters?|mph)\b/i.exec(q.trim()); if (!m) return null;
    const k = { 'km/h': 'kmh', miles: 'mi', mile: 'mi', lbs: 'lb', feet: 'ft', inch: 'in', inches: 'in', litres: 'l', liters: 'l', litre: 'l', liter: 'l' }[m[2].toLowerCase()] || m[2].toLowerCase(); const u = UNITS[k]; if (!u) return null;
    return `${m[1]} ${m[2]} = ${Math.round(+m[1] * u[1] * 100) / 100} ${u[2]}`;
  }
  function weatherAnswer(q) {
    if (!/\b(weather|rain|temperature|hot|cold|storm|umbrella|wind|forecast)\b/i.test(q) || !window.TriWeather) return null;
    const w = TriWeather.get && TriWeather.get(); if (!w || !w.current) return 'No forecast yet — it needs the internet once. Open Trimangees Weather.';
    const c = w.current, d = w.daily || {}; const city = (Settings.get('city') || {}).name || 'your city';
    let t = `${city}: ${Math.round(c.temperature_2m)} °C now, wind ${Math.round(c.wind_speed_10m)} km/h.`;
    if (d.temperature_2m_max) t += ` Today ${Math.round(d.temperature_2m_min[0])}–${Math.round(d.temperature_2m_max[0])} °C` + (d.precipitation_probability_max ? `, ${d.precipitation_probability_max[0]}% chance of rain.` : '.');
    if (window.TriStorm && TriStorm.data) { try { const x = TriStorm.hour(TriStorm.nowIndex(TriStorm.data), TriStorm.data); if (x && x.level) t += ` Storm outlook: ${x.level} (${x.score}/100).`; } catch {} }
    return t;
  }

  // ---------------------------------------------------------------- Gemini (your own API key)
  const gem = () => Settings.get('gemini') || {};
  async function geminiModels(key) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': key } }); const j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || 'The key was not accepted');
    return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent') && /gemini/i.test(m.name) && !/embedding|image|tts|vision|audio|live/i.test(m.name)).map(m => ({ id: m.name.replace(/^models\//, ''), name: m.displayName || m.name }));
  }
  const pickModel = list => (list.find(m => /flash/i.test(m.id) && !/lite|preview|exp/i.test(m.id)) || list.find(m => /flash/i.test(m.id)) || list[0] || {}).id;
  async function askGemini(question, history = []) {
    const g = gem(); if (!g.key) throw Object.assign(new Error('Add your Gemini API key first (Settings → Apps → TriAssistant).'), { needKey: true });
    const model = g.model || 'gemini-2.0-flash';
    const sys = `You are TriAssistant inside TrimangeesOS Max, a desktop OS made by ${me() || 'the user'}. Answer clearly and briefly, in simple words. The user likes clouds, storms and robotics. Today is ${new Date().toDateString()}.`;
    const body = { systemInstruction: { parts: [{ text: sys }] }, contents: [...history, { role: 'user', parts: [{ text: question }] }] };
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': g.key }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || ('Gemini answered ' + r.status));
    const text = ((j.candidates || [])[0] || {}).content; return ((text && text.parts) || []).map(p => p.text || '').join('') || '(No answer — it may have been blocked by Gemini\'s safety filter.)';
  }
  window.TriGemini = { ask: askGemini, models: geminiModels };

  // ---------------------------------------------------------------- the box
  let back = null;
  const settingsPages = () => [['system', 'System'], ['personal', 'Background & colours'], ['apps', 'Apps'], ['accounts', 'Accounts'], ['time', 'Time & language'], ['network', 'Network & internet'], ['storage', 'Storage'], ...(window.TriSettingsPages || []).map(p => [p[0], p[1]]), ['update', 'TriUpdate'], ['about', 'About']];
  const score = (name, q) => { const n = name.toLowerCase(), s = q.toLowerCase(); if (n === s) return 100; if (n.startsWith(s)) return 80; if (n.split(/\s+/).some(w => w.startsWith(s))) return 60; if (n.includes(s)) return 40; return 0; };
  function open(text = '') {
    if (back) { back.querySelector('input').focus(); return; }
    const input = h('input', { placeholder: 'Search, ask or tell me what to do…', value: text, spellcheck: false });
    const body = h('div', { class: 'ta-body' });
    const foot = h('div', { class: 'ta-foot' }, h('span', { text: '↑↓ choose · Enter open' }), h('span', { text: 'Tab → ask Gemini' }), h('span', { text: 'Ctrl+Enter → do it' }), h('span', { style: { marginLeft: 'auto' }, text: 'Esc closes' }));
    const box = h('div', { class: 'ta' }, h('div', { class: 'ta-in', html: I.U.search }, input), body, foot);
    back = h('div', { class: 'ta-back', onmousedown: e => { if (e.target === back) close(); } }, box); document.body.append(back); setTimeout(() => input.focus(), 20);
    let rows = [], on = 0, seq = 0, chat = [];
    const row = (ic, t, sub, run, kbd) => { const r = h('div', { class: 'ta-r' }, h('span', { class: 'ic', html: ic || '' }), h('div', { class: 't' }, h('b', { text: t }), sub ? h('small', { text: sub }) : ''), kbd ? h('kbd', { text: kbd }) : ''); r.onclick = () => run(); r._run = run; rows.push(r); return r; };
    const sel = i => { rows.forEach(r => r.classList.remove('on')); on = Math.max(0, Math.min(rows.length - 1, i)); if (rows[on]) { rows[on].classList.add('on'); rows[on].scrollIntoView({ block: 'nearest' }); } };
    async function doIt(q) {
      body.innerHTML = ''; rows = []; const out = h('div', { class: 'ta-ans ta-out', text: '' }); body.append(h('div', { class: 'ta-h', text: 'Doing it' }), out);
      const x = { cwd: `/Users/${me()}`, out: t => { out.textContent += (out.textContent ? '\n' : '') + String(t); }, changed: () => Bus.emit('fs:changed', x.cwd), clear: () => { out.textContent = ''; }, noConfirm: false };
      try { await TriShell.exec(q, x); } catch (e) { x.out('Could not do that: ' + e.message); }
      if (x.pending) { const p = x.pending; body.append(h('div', { style: { display: 'flex', gap: '8px', padding: '4px 10px' } }, h('button', { class: 'btn primary', text: 'Yes, do it', onclick: async () => { await TriShell.exec('yes', x); } }), h('button', { class: 'btn', text: 'No', onclick: () => { x.pending = null; x.out('OK, cancelled.'); } }))); }
      if (!out.textContent) out.textContent = 'Done.';
    }
    async function ask(q) {
      body.innerHTML = ''; rows = []; const ans = h('div', { class: 'ta-ans', text: 'Asking Gemini…' }); body.append(h('div', { class: 'ta-h', text: 'Gemini' }), h('div', { class: 'ta-ans', style: { opacity: .75 }, text: q }), ans);
      try { const a = await askGemini(q, chat); chat.push({ role: 'user', parts: [{ text: q }] }, { role: 'model', parts: [{ text: a }] }); chat = chat.slice(-12);
        ans.innerHTML = esc(a).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>');
        body.append(h('div', { style: { display: 'flex', gap: '8px', padding: '4px 10px' } }, h('button', { class: 'btn', text: 'Copy', onclick: () => navigator.clipboard.writeText(a) }), h('button', { class: 'btn', text: 'Save to TriKeep', onclick: () => window.TriKeep && TriKeep.add ? TriKeep.add({ title: q.slice(0, 60), text: a }) : Apps.open('keep') }), h('span', { class: 'small muted', style: { alignSelf: 'center' }, text: 'Type a follow-up and press Tab.' })));
        input.value = ''; input.focus(); }
      catch (e) { ans.textContent = e.message; if (e.needKey) body.append(h('div', { style: { padding: '4px 10px' } }, h('button', { class: 'btn primary', text: 'Add my Gemini key', onclick: () => { close(); Apps.open('settings', { page: 'assistant' }); } }))); }
    }
    async function draw() {
      const q = input.value.trim(); const my = ++seq; rows = []; body.innerHTML = '';
      if (!q) { body.append(h('div', { class: 'ta-h', text: 'Try' }));
        [['🔎', 'Type an app, a setting or a file', 'e.g. "weather", "dark", "storm report"'], ['🧮', 'A sum or a unit', 'e.g. 24*7, 30 km, 25 c'], ['🗣', 'Tell me what to do', 'e.g. "turn on night light", "make a folder called storms"'], ['✨', 'Ask Gemini anything', gem().key ? 'Type a question and press Tab' : 'Add your key in Settings → Apps → TriAssistant']].forEach(([i, t, s]) => body.append(row(i, t, s, () => input.focus())));
        sel(0); return; }
      const ans = mathAnswer(q) ?? null, unit = unitAnswer(q), wx = weatherAnswer(q);
      if (ans !== null) body.append(h('div', { class: 'ta-ans' }, h('div', { class: 'small muted', text: q + ' =' }), h('div', { class: 'big', text: ans.toLocaleString() })));
      if (unit) body.append(h('div', { class: 'ta-ans' }, h('div', { class: 'big', style: { fontSize: '20px' }, text: unit })));
      if (wx) body.append(h('div', { class: 'ta-ans', text: '⛅ ' + wx }));
      const apps = Apps.all().map(a => [a, Math.max(score(a.name, q), (a.keywords || '').toLowerCase().split(/\s+/).some(k => k.startsWith(q.toLowerCase())) ? 30 : 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      if (apps.length) { body.append(h('div', { class: 'ta-h', text: 'Apps' })); apps.forEach(([a]) => body.append(row(Apps.icon(a.id), a.name, 'App', () => { close(); Apps.open(a.id); }))); }
      const sets = settingsPages().map(p => [p, score(p[1], q)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 4);
      if (sets.length) { body.append(h('div', { class: 'ta-h', text: 'Settings' })); sets.forEach(([p]) => body.append(row(I.A.settings ? I.A.settings() : '⚙', p[1], 'Settings', () => { close(); Apps.open('settings', { page: p[0] }); }))); }
      body.append(h('div', { class: 'ta-h', text: 'Actions' }));
      body.append(row('🗣', 'Do it: "' + q + '"', 'TrimangeesOS carries it out (it asks before anything risky)', () => doIt(q), 'Ctrl+Enter'));
      body.append(row('✨', 'Ask Gemini: "' + q + '"', gem().key ? 'Sends your question to Google Gemini' : 'Needs your Gemini API key', () => ask(q), 'Tab'));
      sel(0);
      if (q.length >= 2) { const fileHead = h('div', { class: 'ta-h', text: 'Files' }); const fileBox = h('div');
        const [names, inside] = await Promise.all([API.search('/Users/' + me(), q).catch(() => []), q.length >= 3 ? API.get('/api/v300/search?q=' + encodeURIComponent(q) + '&limit=6').then(r => r.results || []).catch(() => []) : []]);
        if (my !== seq) return; const seen = new Set(); const list = [...names.filter(f => !f.dir).slice(0, 5), ...inside].filter(f => !seen.has(f.path) && seen.add(f.path)).slice(0, 8);
        if (list.length) { const actions = body.querySelector('.ta-h:last-of-type'); body.insertBefore(fileHead, [...body.querySelectorAll('.ta-h')].find(x => x.textContent === 'Actions')); body.insertBefore(fileBox, fileHead.nextSibling);
          list.forEach(f => { const r = row(I.fileIcon ? I.fileIcon(f.name) : '📄', f.name, f.line ? '…' + f.line + '…' : parentPath(f.path).replace(/^\/Users\/[^/]+/, '~'), () => { close(); Tri.openFile(f.path); }); fileBox.append(r); });
          rows = [...body.querySelectorAll('.ta-r')]; sel(on); } }
    }
    const redraw = Tri.debounce ? Tri.debounce(draw, 120) : draw;
    input.oninput = redraw;
    input.onkeydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); sel(on + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); sel(on - 1); }
      else if (e.key === 'Tab') { e.preventDefault(); if (input.value.trim()) ask(input.value.trim()); }
      else if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); if (input.value.trim()) doIt(input.value.trim()); }
      else if (e.key === 'Enter') { e.preventDefault(); const r = rows[on]; if (r && r._run) r._run(); }
    };
    draw();
  }
  function close() { if (back) back.remove(); back = null; }
  window.TriAssistant = { open, close };
  // a window opening or coming to the front (from the taskbar, a notice or a command) closes the box, so it never sits on top by mistake
  Bus.on('wins', () => { if (back && !back.contains(document.activeElement)) close(); });
  addEventListener('keydown', e => { if (!me() || document.getElementById('lock')) return; if (e.altKey && !e.ctrlKey && (e.code === 'Space' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); back ? close() : open(); } }, true);
  Apps.register('assistant', { name: 'TriAssistant', keywords: 'assistant ask gemini ai search help do', icon: () => (window.TriTileIcon || ((a, b, g) => g))('#6366f1', '#1e1b4b', '✨'), width: 400, height: 300, launch(win) { WM.close(win); open(); } });

  // ---------------------------------------------------------------- Settings → Apps → TriAssistant
  (window.TriSettingsPages = window.TriSettingsPages || []).push(['assistant', 'TriAssistant & Gemini', I.U.sparkle || '', async ({ main, title, sub, row, refresh }) => {
    title('TriAssistant & Gemini');
    main.append(h('div', { class: 'muted', style: { marginBottom: '14px', lineHeight: 1.6 }, text: 'Press Alt+Space anywhere for TriAssistant. It finds apps, settings and files, does sums, and carries out plain-English commands on this PC. Asking Gemini needs your own free API key from Google AI Studio (aistudio.google.com → Get API key). Your questions then go to Google; everything else stays on this PC.' }));
    main.append(row('✨', 'Open TriAssistant', 'Alt+Space', h('button', { class: 'btn', text: 'Open', onclick: () => open() })));
    sub('Gemini');
    const g = gem(); const key = h('input', { class: 'input', type: 'password', autocomplete: 'off', placeholder: g.key ? 'Saved — type a new key to replace it' : 'Paste your Gemini API key', style: { width: '320px' } });
    const model = h('select', { class: 'select' }, h('option', { value: g.model || '', text: g.model || 'Choose after saving the key' }));
    const status = h('div', { class: 'small muted', style: { marginTop: '6px' }, text: g.key ? 'Key saved on this account (on your pendrive).' : 'No key yet.' });
    const save = h('button', { class: 'btn primary', text: 'Save key', onclick: async () => { const k = key.value.trim() || g.key; if (!k) return; save.disabled = true; status.textContent = 'Checking the key with Google…';
      try { const list = await geminiModels(k); model.innerHTML = ''; list.forEach(m => model.append(h('option', { value: m.id, text: m.name + ' (' + m.id + ')' }))); const pick = (gem().model && list.some(m => m.id === gem().model)) ? gem().model : pickModel(list); model.value = pick; Settings.set('gemini', { key: k, model: pick }); key.value = ''; status.textContent = `Key works — ${list.length} models. Using ${pick}.`; }
      catch (e) { status.textContent = 'That didn\'t work: ' + e.message + (navigator.onLine ? '' : ' (no internet)'); } save.disabled = false; } });
    model.onchange = () => Settings.set('gemini', { ...gem(), model: model.value });
    main.append(row('🔑', 'Your Gemini API key', '', h('div', { style: { display: 'flex', gap: '8px' } }, key, save)), row('🤖', 'Model', 'Flash models are quick and free-tier friendly', model), status);
    main.append(h('button', { class: 'btn', style: { marginTop: '10px' }, text: 'Remove my key', onclick: () => { Settings.set('gemini', {}); refresh(); } }));
  }]);
})();
