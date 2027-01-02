// TrimangeesOS Max 2.7 — the real PC: PC extras install, Bluetooth & devices (Bluetooth, printers, camera and microphone,
// keyboard Fn keys, touchpad and gestures), sleep and the lid, Privacy & security (camera/mic switches and the in-use light,
// firewall), Recovery (restore points, boot menu, a new TrimangeesOS stick, full backup), PC Health Check with problem reports,
// and printing.
(function () {
  const { $, $$, h, esc, fmtSize, ext, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, WM, Apps, openFile, confirmBox, dialog, promptBox } = Tri;
  const I = Icons; const me = () => Settings.user; const api = window.TriAPI29;
  const iso = () => !!(window.TriNative && TriNative.iso);
  const css = h('style', { text: `
  .dev-tabs { display: flex; gap: 4px; margin: 4px 0 14px; flex-wrap: wrap; } .dev-tabs button { height: 32px; padding: 0 14px; border-radius: 16px; border: 1px solid var(--border-2); background: var(--panel-2); color: var(--text); font: inherit; font-size: 13px; } .dev-tabs button.on { background: var(--accent); border-color: var(--accent); color: #fff; }
  .job-box { border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; margin: 10px 0; background: var(--panel-2); } .job-box .bar { margin: 8px 0; } .job-box pre { max-height: 140px; overflow: auto; font-size: 11px; margin: 6px 0 0; white-space: pre-wrap; opacity: .8; }
  .bt-dev { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border); margin-bottom: 6px; background: var(--panel-2); } .bt-dev b { display: block; font-weight: 500; } .bt-dev .ic { font-size: 20px; width: 28px; text-align: center; } .bt-dev .grow { flex: 1; min-width: 0; }
  .mic-meter { width: 180px; height: 8px; border-radius: 4px; background: var(--panel-3); overflow: hidden; } .mic-meter i { display: block; height: 100%; width: 0; background: #46a758; transition: width .08s; }
  .cam-prev { width: 320px; height: 180px; border-radius: 10px; background: #000; object-fit: cover; }
  .key-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 8px; } .key-grid div { border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; font-size: 12.5px; background: var(--panel-2); } .key-grid kbd { font: 11px Consolas, monospace; background: var(--panel-3); border-radius: 4px; padding: 1px 5px; margin-right: 6px; }
  .tb-privacy { display: none; align-items: center; gap: 2px; height: 30px; padding: 0 7px; border-radius: 6px; font-size: 13px; } .tb-privacy.on { display: flex; } .tb-privacy:hover { background: var(--panel-3); }
  .hc-row { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--border); margin-bottom: 8px; background: var(--panel-2); } .hc-row .dot { width: 12px; height: 12px; border-radius: 50%; flex: none; } .hc-row .grow { flex: 1; } .hc-row b { display: block; font-weight: 600; }
  .hc-ok { background: #46a758; } .hc-warn { background: #ffc53d; } .hc-bad { background: #e5484d; }
  .hc-score { font-size: 46px; font-weight: 700; } .rep-pre { font: 11px Consolas, monospace; white-space: pre-wrap; max-height: 44vh; overflow: auto; background: var(--panel-2); border: 1px solid var(--border); border-radius: 8px; padding: 10px; }
  ` }); document.head.append(css);

  // ============================================================ long tasks (a progress box that follows a server job)
  const Jobs = window.TriJobs = {
    watch(id, box, onDone) {
      box.innerHTML = ''; box.classList.add('job-box');
      const t = h('b', { text: 'Working…' }), bar = h('div', { class: 'bar' }, h('i', { style: { width: '2%' } })), msg = h('div', { class: 'small muted' }), pre = h('pre'); const det = h('details', {}, h('summary', { class: 'small muted', text: 'Show details' }), pre);
      box.append(t, bar, msg, det); let from = 0;
      const poll = async () => {
        if (!box.isConnected && !onDone) return;
        const r = await api('/api/v29/job?id=' + id + '&from=' + from).catch(() => null); if (!r || !r.ok) return setTimeout(poll, 2000);
        t.textContent = r.title; if (r.log.length) { from = r.n; pre.textContent += r.log.join('\n') + '\n'; pre.scrollTop = 1e9; msg.textContent = r.log.filter(l => !/^\s*$/.test(l)).slice(-1)[0] || msg.textContent; }
        if (r.pct != null) bar.firstChild.style.width = r.pct + '%';
        if (r.done) { bar.firstChild.style.width = '100%'; bar.firstChild.style.background = r.success ? '#46a758' : '#e5484d'; t.textContent = r.title + (r.success ? ' — done' : ' — did not finish'); onDone && onDone(r.success); return; }
        setTimeout(poll, 1200);
      };
      poll();
    },
    async run(url, body, box, onDone) { const r = await api(url, body); if (!r.ok) { box.innerHTML = ''; box.append(h('div', { class: 'small', style: { color: '#ff7b72' }, text: r.error || 'Could not start.' })); return; } Jobs.watch(r.job, box, onDone); }
  };

  // ============================================================ PC extras: installed by themselves once, in the background
  let extras = null;
  const state = async () => (extras = await api('/api/v29/state').catch(() => null));
  async function autoExtras() {
    const s = await state(); if (!s || !s.iso || !me() || !navigator.onLine) return;
    const missing = Object.values(s.extras).some(v => !v); if (!missing || Settings.get('extrasAuto') === false) return;
    if (s.extrasJob && !s.extrasJob.done) return;
    if ((Settings.get('extrasTried') || 0) > Date.now() - 6 * 3600e3) return;
    // wait until Chrome / the developer tools install is not running
    const ns = await fetch('/api/native/status').then(r => r.json()).catch(() => ({})); if (ns.setup && !ns.setup.done) return;
    Settings.set('extrasTried', Date.now());
    const r = await api('/api/v29/extras', {}); if (!r.ok) return;
    const n = Notify.push({ app: 'Setup', icon: I.U.gear, title: 'Adding Bluetooth, printers and touchpad gestures', body: 'Installing in the background — you can keep working.', silent: true, timeout: 8000 });
    const box = h('div'); Jobs.watch(r.job, box, ok => { Notify.push({ app: 'Setup', icon: I.U.gear, title: ok ? 'Bluetooth, printers and gestures are ready' : 'Could not finish installing the PC extras', body: ok ? 'Find them in Settings → Bluetooth & devices.' : 'It will try again later. Settings → Bluetooth & devices has an Install button.', timeout: 10000 }); state(); Bus.emit('extras'); });
  }
  Bus.on('signedin', () => setTimeout(autoExtras, 90000)); setInterval(autoExtras, 20 * 60000);
  function needExtras(main, what, refresh) {
    if (!extras || !extras.iso) { main.append(h('div', { class: 'card', style: { padding: '14px 16px' }, html: `<b>Works on the TrimangeesOS PC edition</b><div class="muted small">${what} needs TrimangeesOS started from the USB stick on a real PC.</div>` })); return true; }
    const box = h('div', { class: 'card', style: { padding: '14px 16px' } }, h('b', { text: 'One more step' }), h('div', { class: 'muted small', style: { margin: '4px 0 10px' }, text: `${what} needs the PC extras (about 60 MB from the internet). They install by themselves when you are online — or press Install now.` }),
      h('button', { class: 'btn primary', text: 'Install now', onclick: () => { const j = h('div'); box.append(j); Jobs.run('/api/v29/extras', {}, j, () => { state().then(refresh); }); } }));
    if (extras.extrasJob && !extras.extrasJob.done) { const j = h('div'); box.append(j); Jobs.watch(extras.extrasJob.id, j, () => state().then(refresh)); }
    main.append(box); return true;
  }

  // ============================================================ Bluetooth & devices (28, 29, 30, 31, 32)
  const P = window.TriSettingsPages = window.TriSettingsPages || [];
  P.push(['devices', 'Bluetooth & devices', I.U.bluetooth, async ctx => {
    const { main, title, sub } = ctx; title('Bluetooth & devices'); await state();
    const tab = ctx.win._devTab || 'bt';
    const tabs = h('div', { class: 'dev-tabs' }, [['bt', 'Bluetooth'], ['print', 'Printers'], ['av', 'Camera & microphone'], ['keys', 'Keyboard'], ['pad', 'Touchpad']].map(([k, l]) => h('button', { class: tab === k ? 'on' : '', text: l, onclick: () => { ctx.win._devTab = k; ctx.refresh(); } })));
    main.append(tabs); const area = h('div'); main.append(area);
    const c2 = { ...ctx, main: area };
    ({ bt: btPage, print: printPage, av: avPage, keys: keysPage, pad: padPage })[tab](c2);
  }]);
  const btIcon = k => ({ 'audio-headset': '🎧', 'audio-headphones': '🎧', 'audio-card': '🔊', 'input-mouse': '🖱️', 'input-keyboard': '⌨️', 'input-gaming': '🎮', phone: '📱', computer: '💻', 'input-tablet': '✏️' }[k] || '📶');
  async function btPage({ main, row, toggle, refresh }) {
    const r = await api('/api/v29/bt').catch(() => ({ ok: false }));
    if (!r.ok) { if (r.missing) return needExtras(main, 'Bluetooth', refresh); return main.append(h('div', { class: 'empty', text: 'Bluetooth is not available.' })); }
    if (!r.adapter) return main.append(h('div', { class: 'card', style: { padding: '14px 16px' }, html: '<b>No Bluetooth on this PC</b><div class="muted small">No Bluetooth adapter was found. If the PC has one, check airplane mode (Fn + the plane key).</div>' }));
    main.append(row(I.U.bluetooth, 'Bluetooth', r.powered ? 'On — visible as "' + (r.name || 'trimangees') + '"' : 'Off', toggle(r.powered, async v => { await api('/api/v29/bt', { action: 'power', on: v }); refresh(); })));
    if (!r.powered) return;
    const list = h('div'); const status = h('div', { class: 'small muted', style: { margin: '10px 0' } });
    const draw = devs => { list.innerHTML = ''; if (!devs.length) list.append(h('div', { class: 'muted small', text: 'No devices yet. Turn on pairing on your headphones, mouse or speaker, then press "Add device".' }));
      for (const d of devs) list.append(h('div', { class: 'bt-dev' }, h('span', { class: 'ic', text: btIcon(d.kind) }), h('div', { class: 'grow' }, h('b', { text: d.name }), h('span', { class: 'small muted', text: d.connected ? 'Connected' + (d.battery != null ? ' · battery ' + d.battery + '%' : '') : d.paired ? 'Paired' : 'Ready to pair' })),
        d.paired ? h('button', { class: 'btn', text: d.connected ? 'Disconnect' : 'Connect', onclick: async e => { e.target.disabled = true; e.target.textContent = '…'; const x = await api('/api/v29/bt', { action: d.connected ? 'disconnect' : 'connect', mac: d.mac }); if (!x.ok) Notify.push({ title: 'Bluetooth', body: 'Could not connect to ' + d.name + '. Make sure it is switched on and close by.' }); refresh(); } }) : h('button', { class: 'btn primary', text: 'Pair', onclick: async e => { e.target.disabled = true; e.target.textContent = 'Pairing…'; const x = await api('/api/v29/bt', { action: 'pair', mac: d.mac }); Notify.push({ title: x.ok ? 'Connected to ' + d.name : 'Could not pair with ' + d.name, body: x.ok ? '' : (x.msg || 'Put it in pairing mode and try again.') }); refresh(); } }),
        d.paired ? h('button', { class: 'iconbtn', title: 'Remove device', html: I.U.trash, onclick: async () => { if (await confirmBox('Remove ' + d.name + '?', 'You can pair it again later.', null, 'Remove')) { await api('/api/v29/bt', { action: 'remove', mac: d.mac }); refresh(); } } }) : null)); };
    draw(r.devices);
    main.append(h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', margin: '14px 0 8px' } }, h('h3', { style: { margin: 0, flex: 1 }, text: 'Devices' }), h('button', { class: 'btn primary', text: 'Add device', onclick: async e => { e.target.disabled = true; status.textContent = 'Looking for devices nearby for 10 seconds…'; const x = await api('/api/v29/bt', { action: 'scan' }); e.target.disabled = false; status.textContent = ''; draw(x.devices || []); } })), status, list);
  }
  async function printPage({ main, row, refresh }) {
    const r = await api('/api/v29/printers').catch(() => ({ ok: false }));
    if (!r.ok) return r.missing ? needExtras(main, 'Printing', refresh) : main.append(h('div', { class: 'empty', text: 'Printing is not available.' }));
    main.append(h('h3', { style: { margin: '0 0 8px' }, text: 'Printers' }));
    if (!r.printers.length) main.append(h('div', { class: 'muted small', style: { marginBottom: '10px' }, text: 'No printers added yet. Switch the printer on, connect it by USB or to the same Wi-Fi, then press "Find printers". Most printers from the last 10 years work without drivers.' }));
    for (const p of r.printers) main.append(h('div', { class: 'bt-dev' }, h('span', { class: 'ic', text: '🖨️' }), h('div', { class: 'grow' }, h('b', { text: p.name.replace(/_/g, ' ') + (p.default ? '  (default)' : '') }), h('span', { class: 'small muted', text: p.state + ' · ' + (p.uri.split(':')[0] || '') })),
      p.default ? null : h('button', { class: 'btn', text: 'Make default', onclick: async () => { await api('/api/v29/printers', { action: 'default', name: p.name }); refresh(); } }),
      h('button', { class: 'btn', text: 'Test page', onclick: async () => { const x = await api('/api/v29/printers', { action: 'test', name: p.name }); Notify.push({ title: x.ok ? 'Test page sent' : 'Could not print', body: x.msg }); } }),
      h('button', { class: 'iconbtn', title: 'Remove', html: I.U.trash, onclick: async () => { if (await confirmBox('Remove ' + p.name + '?', '', null, 'Remove')) { await api('/api/v29/printers', { action: 'remove', name: p.name }); refresh(); } } })));
    const found = h('div');
    main.append(h('button', { class: 'btn primary', style: { margin: '8px 0' }, text: 'Find printers', onclick: async e => { e.target.disabled = true; found.innerHTML = '<div class="muted small">Looking on USB and the network (about 20 seconds)…</div>'; const l = await api('/api/v29/printers/find').catch(() => []); e.target.disabled = false; found.innerHTML = '';
      if (!l.length) found.append(h('div', { class: 'muted small', text: 'None found. Check the printer is on and on the same Wi-Fi.' }));
      for (const f of l) found.append(h('div', { class: 'bt-dev' }, h('span', { class: 'ic', text: '🖨️' }), h('div', { class: 'grow' }, h('b', { text: f.name.replace(/_/g, ' ') }), h('span', { class: 'small muted', text: f.uri.slice(0, 70) })), h('button', { class: 'btn primary', text: 'Add', onclick: async ev => { ev.target.disabled = true; ev.target.textContent = 'Adding…'; const x = await api('/api/v29/printers', { action: 'add', name: f.name, uri: f.uri, makeDefault: !r.printers.length }); Notify.push({ title: x.ok ? 'Printer added' : 'Could not add the printer', body: x.ok ? f.name : x.error }); refresh(); } }))); } }), found);
    if (r.jobs.length) { main.append(h('h3', { style: { margin: '16px 0 8px' }, text: 'Waiting to print' })); for (const j of r.jobs) main.append(row(I.U.doc, j.id, fmtSize(j.size), h('button', { class: 'btn', text: 'Cancel', onclick: async () => { await api('/api/v29/printers', { action: 'cancel', job: j.id }); refresh(); } }))); }
  }
  async function avPage({ main, row, toggle, refresh }) {
    const r = await api('/api/v29/av').catch(() => ({ cams: [], mics: [] }));
    main.append(h('h3', { style: { margin: '0 0 8px' }, text: 'Camera' }));
    const vid = h('video', { class: 'cam-prev', muted: true, autoplay: true, playsinline: true }); let camStream = null;
    main.append(row('📷', r.cams.length ? r.cams.map(c => c.name).join(', ') : 'Camera', r.cams.length ? 'Press Test to see yourself' : 'No camera found on this PC', h('button', { class: 'btn', text: 'Test', disabled: !r.cams.length, onclick: async e => { if (camStream) { camStream.getTracks().forEach(t => t.stop()); camStream = null; vid.srcObject = null; e.target.textContent = 'Test'; return; } try { camStream = await navigator.mediaDevices.getUserMedia({ video: true }); vid.srcObject = camStream; e.target.textContent = 'Stop'; } catch (err) { Notify.push({ title: 'Camera', body: err.message }); } } })), vid);
    main.append(h('h3', { style: { margin: '18px 0 8px' }, text: 'Microphone and speakers' }));
    if (iso() && r.mics.length) { const s = h('select', { class: 'select' }, r.mics.map(m => h('option', { value: m.id, text: m.id.replace(/^alsa_input\./, '').replace(/[._-]+/g, ' ').slice(0, 60), selected: m.id === r.defaultMic }))); s.onchange = () => api('/api/v29/av', { mic: s.value }); main.append(row('🎤', 'Microphone to use', '', s)); }
    if (iso() && r.speakers && r.speakers.length > 1) { const s = h('select', { class: 'select' }, r.speakers.map(m => h('option', { value: m.id, text: m.id.replace(/^alsa_output\./, '').replace(/[._-]+/g, ' ').slice(0, 60), selected: m.id === r.defaultSpeaker }))); s.onchange = () => api('/api/v29/av', { speaker: s.value }); main.append(row(I.U.vol, 'Speakers to use', 'HDMI, headphones or the laptop speakers', s)); }
    if (iso() && r.micVolume != null) { const v = h('input', { type: 'range', min: 0, max: 150, value: r.micVolume, style: { width: '180px' } }); v.onchange = () => api('/api/v29/av', { micVolume: +v.value }); main.append(row('🎚️', 'Microphone volume', 'Fn + the mic key turns it off and on', v)); }
    const meter = h('div', { class: 'mic-meter' }, h('i')); let ms = null, raf = 0;
    main.append(row('🎤', 'Test the microphone', 'Talk — the bar should move', h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, meter, h('button', { class: 'btn', text: 'Test', onclick: async e => {
      if (ms) { ms.getTracks().forEach(t => t.stop()); ms = null; cancelAnimationFrame(raf); meter.firstChild.style.width = 0; e.target.textContent = 'Test'; return; }
      try { ms = await navigator.mediaDevices.getUserMedia({ audio: true }); const ac = new AudioContext(); const an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(ms).connect(an); const d = new Uint8Array(an.fftSize); e.target.textContent = 'Stop';
        const loop = () => { if (!ms || !meter.isConnected) { ms && ms.getTracks().forEach(t => t.stop()); return; } an.getByteTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x - 128)); meter.firstChild.style.width = Math.min(100, m / 1.28) + '%'; raf = requestAnimationFrame(loop); }; loop(); } catch (err) { Notify.push({ title: 'Microphone', body: err.message }); } } }))));
    main.append(h('div', { class: 'muted small', style: { marginTop: '8px' }, text: 'To stop apps using the camera or microphone, go to Privacy & security.' }));
  }
  function keysPage({ main }) {
    main.append(h('div', { class: 'muted small', style: { marginBottom: '10px' }, text: iso() ? 'These keys work everywhere — even over Chrome and Windows programs. On many laptops you hold Fn for the top row.' : 'On the PC edition these keys also work over Chrome and Windows programs.' }));
    const K = [['Fn + 🔆', 'Brightness up / down'], ['Fn + 🔊', 'Volume up / down / mute'], ['Fn + 🎤', 'Microphone on / off'], ['Fn + ✈', 'Airplane mode'], ['Fn + touchpad', 'Touchpad on / off'], ['Fn + 💤', 'Sleep'], ['PrtSc', 'Snipping Tool'], ['Win + Shift + S', 'Snip an area'], ['Win + Shift + R', 'Record the screen'], ['Win + ← → ↑ ↓', 'Snap windows (Chrome too)'], ['Win + Ctrl + ← →', 'Switch desktops'], ['Win + Ctrl + D', 'New desktop'], ['Win + Ctrl + F4', 'Close this desktop'], ['Win + Tab', 'Task View'], ['Alt + Tab', 'Switch windows'], ['Win + V', 'Clipboard history'], ['Win + .', 'Emoji'], ['Ctrl + Shift + Esc', 'Task Manager']];
    main.append(h('div', { class: 'key-grid' }, K.map(([k, t]) => h('div', { html: `<kbd>${esc(k)}</kbd>${esc(t)}` }))));
  }
  async function padPage({ main, row, toggle, refresh }) {
    const t = await api('/api/v29/touchpad').catch(() => null);
    if (!t || !t.xinput) return needExtras(main, 'Touchpad settings and gestures', refresh);
    if (!t.found) main.append(h('div', { class: 'muted small', style: { marginBottom: '10px' }, text: 'No touchpad found (a mouse is fine). These settings apply when one is connected.' }));
    const save = p => api('/api/v29/touchpad', { ...t, ...p }).then(() => Object.assign(t, p));
    main.append(row('🖐', 'Touchpad', 'Also Fn + the touchpad key', toggle(t.on !== false, v => save({ on: v }))),
      row('👆', 'Tap to click', 'A light tap is a click, two fingers is a right-click', toggle(!!t.tap, v => save({ tap: v }))),
      row('↕️', 'Natural scrolling', 'Content moves the way your fingers do, like a phone', toggle(!!t.natural, v => save({ natural: v }))),
      row('🏎', 'Pointer speed', '', (() => { const s = h('input', { type: 'range', min: -1, max: 1, step: .1, value: t.speed || 0, style: { width: '180px' } }); s.onchange = () => save({ speed: +s.value }); return s; })()),
      row('✋', 'Three- and four-finger gestures', t.gesturesReady ? 'Working' : 'Start working a few seconds after installing', toggle(t.gestures !== false, v => save({ gestures: v }))));
    main.append(h('div', { class: 'key-grid', style: { marginTop: '10px' } }, [['3 fingers up', 'Task View'], ['3 fingers down', 'Show the desktop'], ['3 fingers left / right', 'Last window'], ['4 fingers left / right', 'Switch desktops'], ['4 fingers up', 'Task View']].map(([k, d]) => h('div', { html: `<kbd>${k}</kbd>${d}` }))));
  }

  // ============================================================ sleep and the lid (33) — added to Power & battery
  const pw = P.find(p => p[0] === 'power');
  if (pw) { const F = pw[3]; pw[3] = async ctx => { await F(ctx); if (!iso()) return; const { main, row } = ctx; const c = await api('/api/v29/power').catch(() => null); if (!c) return;
    main.append(h('h3', { style: { margin: '20px 0 8px' }, text: 'Sleep' }));
    const sel = (v, opts, on) => { const s = h('select', { class: 'select' }, opts.map(([k, l]) => h('option', { value: k, text: l, selected: String(v) === String(k) }))); s.onchange = () => on(s.value); return s; };
    const mins = [[0, 'Never'], [1, '1 minute'], [2, '2 minutes'], [5, '5 minutes'], [10, '10 minutes'], [15, '15 minutes'], [30, '30 minutes'], [60, '1 hour']];
    main.append(row('💻', 'When I close the lid', '', sel(c.lid, [['suspend', 'Sleep'], ['lock', 'Just lock'], ['ignore', 'Do nothing'], ['poweroff', 'Shut down']], v => api('/api/v29/power', { lid: v === 'lock' ? 'ignore' : v }).then(() => Settings.set('lidLock', v === 'lock')))),
      row('🖥', 'Turn the screen off after', '', sel(c.screenOff, mins, v => api('/api/v29/power', { screenOff: +v }))),
      row('💤', 'Sleep when not used for', 'On battery. Twice as long when plugged in.', sel(c.idleSleep, mins, v => api('/api/v29/power', { idleSleep: +v }))),
      row('☕', 'Keep awake for now', 'For a presentation or a long download — until you restart', ctx.toggle(!!window.__keepAwake, v => { window.__keepAwake = v; api('/api/v29/keepawake', { on: v }); })),
      row(I.U.moon, 'Sleep now', '', h('button', { class: 'btn', text: 'Sleep', onclick: () => TriSleep() }))); }; }

  Bus.on('shellev', ev => { if (ev.type === 'lid' && !ev.open && Settings.get('lidLock') && me() && !$('#lock')) Shell.lock(); });

  // ============================================================ Privacy & security: camera / mic switches, the in-use light, firewall (30, 83)
  const gum = navigator.mediaDevices && navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  const live = new Set();
  function light() { let el = $('#tb-privacy'); const right = $('#taskbar .tb-right'); if (!right) return; if (!el) { el = h('div', { class: 'tb-privacy', id: 'tb-privacy', title: 'An app is using the camera or microphone', onclick: () => Apps.open('settings', { page: 'privacy' }) }); right.prepend(el); }
    const a = [...live].some(t => t.kind === 'audio' && t.readyState === 'live'), v = [...live].some(t => t.kind === 'video' && t.readyState === 'live');
    el.textContent = (v ? '📷' : '') + (a ? '🎤' : ''); el.classList.toggle('on', a || v); }
  if (gum) navigator.mediaDevices.getUserMedia = async c => {
    const desktop = c && c.video && c.video.mandatory && /desktop|screen/.test(c.video.mandatory.chromeMediaSource || '');
    if (c && c.audio && !(c.audio.mandatory && c.audio.mandatory.chromeMediaSource) && Settings.get('micAllowed') === false) { Notify.push({ title: 'The microphone is turned off', body: 'Turn it on in Settings → Privacy & security.', actions: [{ label: 'Open', run: () => Apps.open('settings', { page: 'privacy' }) }] }); throw new DOMException('Microphone is turned off in Settings', 'NotAllowedError'); }
    if (c && c.video && !desktop && Settings.get('camAllowed') === false) { Notify.push({ title: 'The camera is turned off', body: 'Turn it on in Settings → Privacy & security.', actions: [{ label: 'Open', run: () => Apps.open('settings', { page: 'privacy' }) }] }); throw new DOMException('Camera is turned off in Settings', 'NotAllowedError'); }
    const s = await gum(c);
    for (const t of s.getTracks()) { if (desktop && t.kind === 'video') continue; live.add(t); t.addEventListener('ended', () => { live.delete(t); light(); }); const stop = t.stop.bind(t); t.stop = () => { stop(); live.delete(t); light(); }; }
    light(); return s;
  };
  P.push(['privacy', 'Privacy & security', I.U.shield, async ({ main, title, sub, row, toggle, refresh }) => {
    title('Privacy & security');
    main.append(h('h3', { style: { margin: '0 0 8px' }, text: 'Camera and microphone' }));
    main.append(row('📷', 'Let apps use the camera', 'Camera, TriMeet, the colour-tracking playground…', toggle(Settings.get('camAllowed') !== false, v => Settings.set('camAllowed', v))),
      row('🎤', 'Let apps use the microphone', 'Sound Recorder, screen recordings, voice messages…', toggle(Settings.get('micAllowed') !== false, v => Settings.set('micAllowed', v))),
      row('🟠', 'In use right now', [...live].length ? 'Something is using them — see the icon on the taskbar' : 'Nothing is using them', h('span')));
    main.append(h('h3', { style: { margin: '20px 0 8px' }, text: 'Firewall' }));
    await state();
    if (!extras || !extras.iso) main.append(h('div', { class: 'muted small', text: 'The firewall is part of the PC edition. On Windows, Windows\' own firewall protects you.' }));
    else { const f = await api('/api/v29/firewall').catch(() => ({ ok: false }));
      if (!f.ok) needExtras(main, 'The firewall', refresh);
      else {
        main.append(row(I.U.shield, 'Firewall', f.on ? 'On — other computers cannot connect to this PC (you can still use the internet)' : 'Off', toggle(f.on, async v => { await api('/api/v29/firewall', { action: v ? 'on' : 'off' }); refresh(); })));
        if (f.on) { const port = h('input', { class: 'input', placeholder: 'e.g. 8080/tcp', style: { width: '140px' } });
          main.append(row('🔓', 'Let a program be reached from other computers', 'Only if you run a server (like a robot dashboard) others need to open', h('div', { style: { display: 'flex', gap: '6px' } }, port, h('button', { class: 'btn', text: 'Allow', onclick: async () => { if (!port.value.trim()) return; await api('/api/v29/firewall', { action: 'allow', port: port.value.trim() }); refresh(); } }))));
          for (const r of f.rules.filter(x => !/Anywhere on lo|^Anywhere\s+ALLOW IN\s+Anywhere on lo/.test(x))) main.append(row('📜', r.replace(/\s{2,}/g, '  '), '', h('button', { class: 'btn', text: 'Remove', onclick: async () => { await api('/api/v29/firewall', { action: 'delete', rule: r }); refresh(); } }))); }
      } }
    main.append(h('h3', { style: { margin: '20px 0 8px' }, text: 'More' }));
    main.append(row('🔐', 'Encrypted folders', 'Lock a folder with a password (TriVault)', h('button', { class: 'btn', text: 'Open', onclick: () => Apps.open('vault') })),
      row('👪', 'Family & focus', 'Time limits, blocked apps and focus sessions', h('button', { class: 'btn', text: 'Open', onclick: () => Apps.open('settings', { page: 'family' }) })));
  }]);

  // ============================================================ Recovery: restore points, boot menu, a new stick, full backup (34, 78, 79, 80)
  P.push(['recovery', 'Recovery', I.U.restart, async ({ main, title, sub, row, toggle, refresh }) => {
    title('Recovery'); await state();
    main.append(h('h3', { style: { margin: '0 0 8px' }, text: 'System restore points' }));
    main.append(h('div', { class: 'muted small', style: { marginBottom: '8px' }, text: 'Before every update, TrimangeesOS keeps a copy of the version you had (the newest 3). Your files are never touched by this.' }));
    const rps = await api('/api/v29/restorepoints').catch(() => []);
    if (!rps.length) main.append(h('div', { class: 'muted small', text: 'None yet — the first one is made at the next update.' }));
    for (const r of rps) main.append(row(I.U.restart, 'TrimangeesOS ' + r.version, new Date(r.date).toLocaleString(), h('div', { style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn', text: 'Go back to this', onclick: async () => { if (!(await confirmBox('Go back to ' + r.version + '?', 'TrimangeesOS restarts with that version. Your files, settings and apps stay as they are.', null, 'Go back'))) return; await api('/api/v29/restorepoints', { action: 'restore', id: r.id }); Notify.push({ title: 'Restarting with ' + r.version + '…' }); setTimeout(() => location.reload(), 5000); } }), h('button', { class: 'iconbtn', html: I.U.trash, title: 'Delete', onclick: async () => { await api('/api/v29/restorepoints', { action: 'delete', id: r.id }); refresh(); } }))));
    main.append(h('button', { class: 'btn', style: { margin: '8px 0' }, text: 'Make a restore point now', onclick: async e => { e.target.disabled = true; e.target.textContent = 'Making…'; await api('/api/v29/restorepoints', { action: 'make' }); refresh(); } }));
    if (extras && extras.iso) {
      const bm = await api('/api/v29/bootmenu').catch(() => ({ ok: false }));
      main.append(h('h3', { style: { margin: '20px 0 8px' }, text: 'Start-up menu' }));
      main.append(row('🧰', 'Recovery choices when the PC starts', bm.ok ? 'Adds "go back to the previous version" and "safe start" to the menu you see right after switching on' : 'Could not find the start-up menu on this stick', bm.ok ? toggle(!!bm.on, async v => { const r = await api('/api/v29/bootmenu', { on: v }); if (!r.ok) Notify.push({ title: 'Could not change the start-up menu' }); refresh(); }) : h('span')));
      if (extras.safeBoot) main.append(h('div', { class: 'card', style: { padding: '12px 14px', borderColor: '#ffc53d' }, html: '<b>Safe start is on</b><div class="small muted">Startup apps, live wallpapers, automations and installs are paused. Restart normally to leave safe start.</div>' }));
      main.append(h('h3', { style: { margin: '20px 0 8px' }, text: 'Make another TrimangeesOS stick' }));
      main.append(h('div', { class: 'muted small', style: { marginBottom: '8px' }, text: 'Copies TrimangeesOS onto a USB stick or USB drive for a friend or as a spare. Only USB drives are shown — never the PC\'s own drives.' }));
      if (!extras.extras.installer) needExtras(main, 'Making a stick', refresh);
      else {
        const disks = await api('/api/v29/disks').catch(() => []);
        if (!disks.length) main.append(h('div', { class: 'muted small', text: 'Plug in a USB stick of 8 GB or more, then press Refresh.' }), h('button', { class: 'btn', text: 'Refresh', onclick: refresh }));
        for (const d of disks) { const job = h('div'); const cb = h('input', { type: 'checkbox' });
          main.append(h('div', { class: 'bt-dev' }, h('span', { class: 'ic', text: '💾' }), h('div', { class: 'grow' }, h('b', { text: d.model + ' · ' + fmtSize(d.size) }), h('span', { class: 'small muted', text: d.path + (d.labels.length ? ' · now: ' + d.labels.join(', ') : '') })),
            h('label', { class: 'small', style: { display: 'flex', gap: '6px', alignItems: 'center' } }, cb, 'Copy my files too'),
            h('button', { class: 'btn primary', text: 'Make stick', onclick: async () => { const t = await promptBox('Everything on ' + d.model + ' will be erased', 'Type ERASE to continue'); if (t !== 'ERASE') return; Jobs.run('/api/v29/makestick', { dev: d.path, copyFiles: cb.checked, confirm: 'ERASE' }, job, ok => ok && Notify.push({ title: 'The new TrimangeesOS stick is ready', body: 'Start any PC from it (F12 / Boot menu).', timeout: 0 })); } })), job); }
      }
      main.append(h('h3', { style: { margin: '20px 0 8px' }, text: 'Full backup to another drive' }));
      main.append(h('div', { class: 'muted small', style: { marginBottom: '8px' }, text: 'Saves all users\' files and installed apps to a USB drive as one file. Restore it any time, even onto a new stick.' }));
      const drives = await api('/api/v29/backup-drives').catch(() => []);
      if (!drives.length) main.append(h('div', { class: 'muted small', text: 'Plug in a USB drive, then press Refresh.' }), h('button', { class: 'btn', text: 'Refresh', onclick: refresh }));
      for (const d of drives) { const job = h('div');
        main.append(h('div', { class: 'bt-dev' }, h('span', { class: 'ic', text: '🗄️' }), h('div', { class: 'grow' }, h('b', { text: d.label + ' · ' + fmtSize(d.size) }), h('span', { class: 'small muted', text: d.path + ' · ' + d.fstype + (d.backups.length ? ' · ' + d.backups.length + ' backup(s)' : '') })),
          h('button', { class: 'btn primary', text: 'Back up now', onclick: () => Jobs.run('/api/v29/backup-full', { dev: d.path }, job, () => refresh()) }),
          d.backups.length ? h('button', { class: 'btn', text: 'Restore…', onclick: async e => menu(e.clientX, e.clientY, d.backups.map(b => ({ label: b.replace(/^TrimangeesOS-backup-|\.tar\.gz$/g, ''), run: async () => { if (await confirmBox('Restore this backup?', 'Files from the backup are put back. Files with the same name are replaced; nothing else is deleted.', null, 'Restore')) Jobs.run('/api/v29/backup-restore', { dev: d.path, name: b }, job); } }))) }) : null), job); }
    }
  }]);

  // ============================================================ PC Health Check with problem reports (84, 85)
  Apps.register('health', { name: 'PC Health Check', keywords: 'health check problems crash report diagnose fix pc errors temperature battery', icon: () => TriTileIcon('#46a758', '#125e3a', '🩺'), width: 760, height: 620, single: true,
    launch(win) {
      const body = h('div', { style: { flex: 1, overflow: 'auto', padding: '20px 24px' } }); win.body.append(body); let tab = 'check';
      const tabs = () => h('div', { class: 'dev-tabs' }, [['check', 'Health check'], ['reports', 'Problem reports']].map(([k, l]) => h('button', { class: tab === k ? 'on' : '', text: l, onclick: () => { tab = k; draw(); } })));
      async function draw() {
        body.innerHTML = ''; body.append(tabs());
        if (tab === 'check') {
          body.append(h('div', { class: 'muted', text: 'Checking…' }));
          const l = await api('/api/v29/health').catch(() => []); body.lastChild.remove();
          const score = Math.round(100 * l.reduce((a, x) => a + (x.state === 'ok' ? 1 : x.state === 'warn' ? .5 : 0), 0) / Math.max(1, l.length));
          body.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '18px', marginBottom: '14px' } }, h('div', { class: 'hc-score', style: { color: score > 85 ? '#46a758' : score > 60 ? '#ffc53d' : '#e5484d' }, text: score }), h('div', {}, h('b', { text: score > 85 ? 'Your PC is healthy' : score > 60 ? 'A few things need a look' : 'Some things need fixing' }), h('div', { class: 'muted small', text: 'Checked ' + l.length + ' things just now' }))));
          const FIX = { storage: ['Open Storage Sense', () => Apps.open('settings', { page: 'storagesense' })], taskmgr: ['Open Task Manager', () => Apps.open('taskmgr')], extras: ['Install', () => Apps.open('settings', { page: 'devices' })], crash: ['See reports', () => { tab = 'reports'; draw(); }],
            dns: ['Fix it', async () => { await api('/api/v29/fix', { id: 'dns' }); draw(); }], sound: ['Fix it', async () => { await api('/api/v29/fix', { id: 'sound' }); draw(); }] };
          for (const x of l) body.append(h('div', { class: 'hc-row' }, h('span', { class: 'dot hc-' + x.state }), h('div', { class: 'grow' }, h('b', { text: x.name }), h('span', { class: 'small muted', text: x.text })), x.fix && FIX[x.fix] ? h('button', { class: 'btn', text: FIX[x.fix][0], onclick: FIX[x.fix][1] }) : null));
          body.append(h('button', { class: 'btn', style: { marginTop: '8px' }, text: 'Check again', onclick: draw }));
        } else {
          body.append(h('div', { class: 'muted', text: 'Collecting…' }));
          const r = await api('/api/v29/report?user=' + encodeURIComponent(me())).catch(() => null); body.lastChild.remove(); if (!r) return body.append(h('div', { class: 'empty', text: 'Could not collect the report.' }));
          const lines = r.errors.split('\n').filter(Boolean);
          const groups = {}; for (const l of lines) { const m = l.match(/^\[?[\dT:.Z-]+\]?\s*([^:]+):/); const k = m ? m[1].trim().slice(0, 40) : 'Other'; (groups[k] = groups[k] || []).push(l); }
          body.append(h('div', { class: 'muted small', style: { marginBottom: '10px' }, text: lines.length ? `${lines.length} problem(s) recorded. Send the report to whoever helps you fix TrimangeesOS (for example in ChatTrimangees).` : 'No problems recorded. 🎉' }));
          for (const [k, l] of Object.entries(groups).sort((a, b) => b[1].length - a[1].length)) body.append(h('div', { class: 'hc-row' }, h('span', { class: 'dot hc-warn' }), h('div', { class: 'grow' }, h('b', { text: k }), h('span', { class: 'small muted', text: l.length + ' time(s) · last: ' + (l[l.length - 1].match(/^\[?([\dT:.-]+)/) || [, ''])[1].replace('T', ' ').slice(0, 16) }))));
          const text = `TrimangeesOS problem report\n${r.info}\n\n== App problems ==\n${r.errors || '(none)'}\n\n== System ==\n${r.server || '(not available)'}\n\n== Chrome / Windows apps setup ==\n${r.native || '(none)'}\n`;
          body.append(h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', margin: '12px 0' } },
            h('button', { class: 'btn primary', text: 'Save report to Desktop', onclick: async () => { const p = `/Users/${me()}/Desktop/TrimangeesOS report ${TriDateName()}.txt`; await API.write(p, text); Bus.emit('fs:changed', `/Users/${me()}/Desktop`); Notify.push({ title: 'Report saved', body: baseName(p), actions: [{ label: 'Open', run: () => openFile(p) }] }); } }),
            h('button', { class: 'btn', text: 'Copy report', onclick: () => navigator.clipboard.writeText(text).then(() => Notify.push({ title: 'Copied', silent: true, timeout: 2000 })) }),
            Apps.get('chattrimangees') ? h('button', { class: 'btn', text: 'Send in ChatTrimangees', onclick: () => { Settings.set('ctDraft', text.slice(0, 3500)); Apps.open('chattrimangees'); Bus.emit('chat:draft'); } }) : null,
            lines.length ? h('button', { class: 'btn', text: 'Clear the list', onclick: async () => { if (await confirmBox('Clear the problem list?', 'Only the list is cleared.', win.body, 'Clear')) { await API.write(`/Users/${me()}/.tri/errors.log`, ''); draw(); } } }) : null),
            h('details', {}, h('summary', { class: 'small muted', text: 'Show the full report' }), h('pre', { class: 'rep-pre', text })));
        }
      }
      draw();
    } });
  // a quiet daily check: tell the user only when something is really wrong
  async function dailyHealth() { if (!me() || Date.now() - (Settings.get('healthLast') || 0) < 864e5) return; Settings.set('healthLast', Date.now()); const l = await api('/api/v29/health').catch(() => []); const bad = l.filter(x => x.state === 'bad'); if (bad.length) Notify.push({ app: 'PC Health Check', icon: Apps.icon('health'), title: bad[0].name + ' needs a look', body: bad[0].text, actions: [{ label: 'Open', primary: true, run: () => Apps.open('health') }] }); }
  Bus.on('signedin', () => setTimeout(dailyHealth, 5 * 60000));

  // ============================================================ printing (29)
  window.TriPrint = {
    async file(p) {
      const e = ext(p); const printers = iso() ? await api('/api/v29/printers').catch(() => ({ ok: false })) : { ok: false };
      const direct = ['pdf', 'txt', 'png', 'jpg', 'jpeg', 'gif', 'md', 'csv', 'log', 'py', 'js', 'ino', 'c', 'cpp', 'json'].includes(e);
      if (printers.ok && printers.printers.length && direct) {
        const s = h('select', { class: 'select' }, printers.printers.map(x => h('option', { value: x.name, text: x.name.replace(/_/g, ' '), selected: x.default })));
        const copies = h('input', { class: 'input', type: 'number', min: 1, max: 50, value: 1, style: { width: '70px' } }), pages = h('input', { class: 'input', placeholder: 'All (or e.g. 1-3,5)', style: { width: '150px' } });
        const two = h('input', { type: 'checkbox' }), mono = h('input', { type: 'checkbox' });
        const body = h('div', { class: 'br-grid', style: { width: '380px' } }, h('span', { text: 'Printer' }), s, h('span', { text: 'Copies' }), copies, h('span', { text: 'Pages' }), pages, h('span'), h('label', { class: 'small', style: { display: 'flex', gap: '6px' } }, two, 'Both sides of the paper'), h('span'), h('label', { class: 'small', style: { display: 'flex', gap: '6px' } }, mono, 'Black and white'));
        if (!(await dialog({ title: 'Print ' + baseName(p), body, buttons: [{ label: 'Print', primary: true, value: true }, { label: 'Cancel', value: false }] }))) return;
        const r = await api('/api/v29/printers', { action: 'print', name: s.value, path: p, copies: +copies.value, pages: pages.value, sides: two.checked ? 'two' : 'one', mono: mono.checked });
        return Notify.push({ app: 'Printing', title: r.ok ? 'Sent to the printer' : 'Could not print', body: r.msg || baseName(p) });
      }
      if (iso() && printers.ok && !printers.printers.length) { Notify.push({ app: 'Printing', title: 'No printer yet', body: 'Add one in Settings → Bluetooth & devices → Printers.', actions: [{ label: 'Open', run: () => Apps.open('settings', { page: 'devices' }) }] }); return; }
      // everything else: the page's own print preview
      const f = h('iframe', { style: { position: 'fixed', width: '0', height: '0', border: '0', left: '-10px' } }); document.body.append(f);
      const url = API.url(p);
      if (['tridoc', 'html', 'htm'].includes(e)) f.srcdoc = await API.readText(p);
      else if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(e)) f.srcdoc = `<img src="${url}" style="max-width:100%">`;
      else if (e === 'md') f.srcdoc = '<style>body{font-family:Segoe UI,sans-serif}</style>' + TriMarkdown(await API.readText(p));
      else f.srcdoc = `<pre style="font:12px Consolas,monospace;white-space:pre-wrap">${esc(await API.readText(p).catch(() => ''))}</pre>`;
      f.onload = () => { try { f.contentWindow.print(); } catch {} setTimeout(() => f.remove(), 60000); };
    }
  };
  document.addEventListener('keydown', e => { if (e.ctrlKey && (e.key === 'p' || e.key === 'P') && WM.active && WM.active.app === 'explorer' && WM.active.el.contains(document.activeElement)) { const s = WM.active.el.querySelector('.ftab-page:not(.hide) .fpane.act .sel[data-path], .ftab-page:not(.hide) .sel[data-path]'); if (s) { e.preventDefault(); TriPrint.file(s.dataset.path); } } }, true);
})();
