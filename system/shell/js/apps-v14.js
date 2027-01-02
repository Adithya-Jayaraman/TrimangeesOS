// TrimangeesOS Max 1.4 — living wallpaper, slideshow, night light schedule, screen saver, clipboard history,
// accessibility (text size, contrast, magnifier, read aloud), restore points, search inside files,
// photo editor, TriCode for beginners, reminders, update finder and "What's new".
(function () {
  const { $, $$, h, esc, fmtSize, joinPath, baseName, parentPath, Settings, Bus, Notify, menu, WM, Apps, promptBox, confirmBox, filePicker } = Tri;
  const I = Icons;
  const me = () => Settings.user;
  const signedIn = () => !!(Settings.user && $('#taskbar'));
  const D = { liveSky: true, slideFolder: '', slideMins: 0, nightMode: 'manual', nightStrength: 35, saverMins: 10, saverLock: true, uiScale: 100, contrast: false, reduceMotion: false, autoBackup: 7, backupKeep: 5, clipHistory: true };
  const S = k => { const v = Settings.get(k); return v === undefined ? D[k] : v; };

  // =================================================================== look & feel
  const sky = h('div', { id: 'livesky' }); const saverEl = h('div', { id: 'saver' }); const lens = h('div', { id: 'lens' });
  ($('#wallpaper') ? $('#wallpaper').after(sky) : document.body.append(sky)); document.body.append(saverEl, lens);
  // the sky colour over the wallpaper follows the real time of day
  const SKY = [[0, 'rgba(8,14,45,.55)'], [5, 'rgba(20,24,70,.45)'], [6.3, 'rgba(255,120,120,.22)'], [7.5, 'rgba(255,190,120,.10)'], [9, 'rgba(0,0,0,0)'], [16, 'rgba(0,0,0,0)'], [17.6, 'rgba(255,150,60,.18)'], [18.6, 'rgba(200,70,110,.25)'], [19.6, 'rgba(30,30,90,.42)'], [21, 'rgba(8,14,45,.55)'], [24, 'rgba(8,14,45,.55)']];
  const parse = c => c.match(/[\d.]+/g).map(Number);
  function skyColor(hour) {
    for (let i = 0; i < SKY.length - 1; i++) if (hour >= SKY[i][0] && hour < SKY[i + 1][0]) {
      const t = (hour - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]); const a = parse(SKY[i][1]), b = parse(SKY[i + 1][1]);
      return `rgba(${a.map((x, j) => j < 3 ? Math.round(x + (b[j] - x) * t) : (x + (b[j] - x) * t).toFixed(3)).join(',')})`;
    }
    return 'rgba(0,0,0,0)';
  }
  function nightOn() {
    const m = S('nightMode'); if (m === 'manual') return !!Settings.get('nightLight');
    const hr = new Date().getHours() + new Date().getMinutes() / 60; return hr >= 19 || hr < 7;
  }
  let lastLook = {};
  const put = (k, v, fn) => { if (lastLook[k] !== v) { lastLook[k] = v; fn(v); } };
  function look() {
    const n = new Date(); const hour = n.getHours() + Math.floor(n.getMinutes() / 5) * 5 / 60;   // changes at most every 5 minutes
    const on = signedIn();
    put('sky', on && S('liveSky') && !Settings.get('efficiency') ? skyColor(hour) : 'transparent', v => sky.style.background = v);
    const nl = $('#nightlight'); if (nl) { const st = S('nightStrength') / 100; put('night', on && nightOn() ? `rgba(255,${Math.round(160 - st * 50)},${Math.round(70 - st * 40)},${(.12 + st * .4).toFixed(2)})` : 'rgba(255,140,40,0)', v => nl.style.background = v); }
    put('zoom', on ? S('uiScale') / 100 : 1, v => document.documentElement.style.zoom = v);
    put('hc', on && !!S('contrast'), v => document.body.classList.toggle('hc', v));
    put('calm', on && (!!S('reduceMotion') || !!Settings.get('efficiency')), v => document.body.classList.toggle('calm', v));
  }
  Bus.on('settings', look); setInterval(look, 30000); let wasIn = false; setInterval(() => { const i = signedIn(); if (i !== wasIn) { wasIn = i; lastLook = {}; look(); } }, 1500);

  // wallpaper slideshow from a folder of your pictures
  let slideIdx = 0, slideTimer = null, lastSlideCfg = '';
  async function slideTick() {
    const f = S('slideFolder'); if (!signedIn() || !f || !S('slideMins')) return;
    let l = []; try { l = (await API.list(f)).filter(x => !x.dir && /\.(png|jpe?g|webp|gif)$/i.test(x.name)); } catch {}
    if (!l.length) return; slideIdx = (slideIdx + 1) % l.length; Settings.set('wallpaper', joinPath(f, l[slideIdx].name));
  }
  setInterval(() => {
    const cfg = me() + '|' + S('slideFolder') + '|' + S('slideMins'); if (cfg === lastSlideCfg) return; lastSlideCfg = cfg;
    clearInterval(slideTimer); if (S('slideFolder') && S('slideMins')) slideTimer = setInterval(slideTick, S('slideMins') * 60000);
  }, 3000);

  // =================================================================== screen saver
  let idleAt = Date.now(), saverOn = false, saverRAF = 0;
  ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, () => { idleAt = Date.now(); if (saverOn) stopSaver(); }, true));
  const playing = () => [...document.querySelectorAll('video, audio')].some(m => !m.paused) || !!document.querySelector('.meet-live');
  setInterval(() => { const m = S('saverMins'); if (signedIn() && m && !saverOn && !playing() && Date.now() - idleAt > m * 60000) startSaver(); }, 5000);
  function startSaver() {
    saverOn = true; saverEl.innerHTML = ''; saverEl.className = 'on';
    const c = h('canvas'); const clock = h('div', { class: 'sv-clock' }); saverEl.append(c, clock); const x = c.getContext('2d');
    const W = () => c.width = innerWidth, H = () => c.height = innerHeight; W(); H();
    const clouds = Array.from({ length: 14 }, (_, i) => ({ x: Math.random() * innerWidth, y: 40 + Math.random() * innerHeight * .55, s: .5 + Math.random() * 1.4, v: .15 + Math.random() * .5, a: .25 + Math.random() * .5, seed: i }));
    let t0 = performance.now();
    const sprites = [0, 1, 2].map(k => { const c2 = h('canvas', { width: 420, height: 220 }); const g2 = c2.getContext('2d'); g2.filter = 'blur(9px)';
      for (let i = 0; i < 16; i++) { const px = 80 + Math.random() * 260, py = 110 + (Math.random() - .5) * 60 - Math.sin((px - 80) / 260 * Math.PI) * 35, r = 28 + Math.random() * 38;
        const rg = g2.createRadialGradient(px, py - r * .3, r * .1, px, py, r); rg.addColorStop(0, 'rgba(255,250,245,.95)'); rg.addColorStop(.7, 'rgba(255,214,200,.55)'); rg.addColorStop(1, 'rgba(255,190,190,0)'); g2.fillStyle = rg; g2.beginPath(); g2.arc(px, py, r, 0, 7); g2.fill(); }
      return c2; });
    const puff = (cx, cy, s, a, seed) => { x.globalAlpha = Math.min(1, a * 1.6); x.drawImage(sprites[seed % 3], cx - 210 * s, cy - 110 * s, 420 * s, 220 * s); x.globalAlpha = 1; };
    const frame = now => {
      if (!saverOn) return; const t = (now - t0) / 1000;
      const g = x.createLinearGradient(0, 0, 0, c.height); const hue = (t * 2) % 360;
      g.addColorStop(0, `hsl(${220 + Math.sin(t / 30) * 20},60%,14%)`); g.addColorStop(.6, `hsl(${280 + Math.sin(t / 40) * 30},45%,28%)`); g.addColorStop(1, `hsl(${20 + Math.sin(t / 25) * 10},80%,55%)`);
      x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = 'rgba(10,12,30,.85)'; x.beginPath(); x.moveTo(0, c.height); for (let i = 0; i <= 20; i++) x.lineTo(i / 20 * c.width, c.height * (.78 + .1 * Math.sin(i * 1.7) * Math.cos(i * .6))); x.lineTo(c.width, c.height); x.fill();
      for (const cl of clouds) { cl.x += cl.v; if (cl.x > c.width + 200) cl.x = -200; puff(cl.x, cl.y + Math.sin(t / 3 + cl.seed) * 6, cl.s, cl.a * .5, cl.seed); }
      const d = new Date(); clock.innerHTML = `<b>${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</b><span>${d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</span>`;
      clock.style.transform = `translate(${Math.sin(t / 20) * 120}px, ${Math.cos(t / 27) * 60}px)`; void hue;
      saverRAF = requestAnimationFrame(frame);
    };
    saverRAF = requestAnimationFrame(frame);
  }
  function stopSaver() { saverOn = false; cancelAnimationFrame(saverRAF); saverEl.className = ''; saverEl.innerHTML = ''; if (S('saverLock') && signedIn()) Shell.lock && Shell.lock(); }
  window.TriSaver = { start: startSaver };

  // =================================================================== clipboard history (Ctrl+Shift+V)
  let clips = [], clipUser = null;
  const clipFile = () => `/Users/${me()}/.tri/clipboard.json`;
  const saveClips = Tri.debounce(() => me() && API.writeJSON(clipFile(), clips).catch(() => {}), 500);
  async function loadClips() { if (clipUser === me()) return; clipUser = me(); clips = await API.readJSON(clipFile(), []); }
  async function addClip(text) {
    if (!S('clipHistory') || !me() || !text || !text.trim() || text.length > 20000) return;
    await loadClips();
    clips = [{ text, t: Date.now(), pin: (clips.find(c => c.text === text) || {}).pin }, ...clips.filter(c => c.text !== text)];
    const pinned = clips.filter(c => c.pin), rest = clips.filter(c => !c.pin).slice(0, 25); clips = [...pinned, ...rest]; saveClips();
  }
  const selText = () => { const a = document.activeElement; if (a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && /text|search|url|email/.test(a.type)))) return a.value.slice(a.selectionStart, a.selectionEnd); return String(getSelection()); };
  document.addEventListener('copy', () => setTimeout(() => addClip(selText()), 0), true);
  document.addEventListener('cut', () => addClip(selText()), true);
  let clipTarget = null;
  function clipPanel() {
    loadClips().then(() => {
      $('#clipfly')?.remove(); clipTarget = document.activeElement;
      const box = h('div', { id: 'clipfly', class: 'flyout open' });
      const draw = () => {
        box.innerHTML = '';
        box.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' } }, h('b', { text: 'Clipboard history', style: { flex: 1, fontSize: '15px' } }),
          h('button', { class: 'tbb', text: 'Clear all', onclick: () => { clips = clips.filter(c => c.pin); saveClips(); draw(); } })));
        if (!clips.length) box.append(h('div', { class: 'muted small', style: { padding: '20px 4px', lineHeight: 1.6 }, text: 'Things you copy (Ctrl+C) show up here. Press Ctrl+Shift+V any time to paste one of them.' }));
        clips.forEach((c, i) => box.append(h('div', { class: 'clip', onclick: () => pasteClip(c.text) },
          h('div', { class: 'clip-t', text: c.text.length > 220 ? c.text.slice(0, 220) + '…' : c.text }),
          h('div', { class: 'clip-a' }, h('span', { class: 'muted small', text: new Date(c.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }),
            h('button', { class: 'tbb', title: c.pin ? 'Unpin' : 'Pin (kept when you clear)', html: c.pin ? I.U.star2 : I.U.pin, onclick: e => { e.stopPropagation(); c.pin = !c.pin; saveClips(); draw(); } }),
            window.TriShare ? h('button', { class: 'tbb', title: 'Share', text: '📤', onclick: e => { e.stopPropagation(); box.remove(); TriShare({ title: c.text.slice(0, 40), text: c.text, from: 'trihub' }); } }) : null,
            h('button', { class: 'tbb', title: 'Remove', html: I.U.close, onclick: e => { e.stopPropagation(); clips.splice(i, 1); saveClips(); draw(); } })))));
      };
      draw(); document.body.append(box);
      const off = e => { if (!box.contains(e.target)) { box.remove(); removeEventListener('mousedown', off, true); } }; setTimeout(() => addEventListener('mousedown', off, true));
      box.tabIndex = -1; box.focus(); box.addEventListener('keydown', e => { if (e.key === 'Escape') box.remove(); });
    });
  }
  function pasteClip(text) {
    $('#clipfly')?.remove(); navigator.clipboard.writeText(text).catch(() => {});
    const t = clipTarget; if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable)) { t.focus(); document.execCommand('insertText', false, text); }
    else Notify.push({ title: 'Copied', body: 'Press Ctrl+V where you want it.', silent: true, timeout: 2000 });
  }

  // =================================================================== read aloud & magnifier
  function readAloud(text) {
    speechSynthesis.cancel(); text = (text || selText() || '').trim();
    if (!text) return Notify.push({ title: 'Read aloud', body: 'Select some text first, then press Ctrl+Shift+R.', silent: true, timeout: 3000 });
    const u = new SpeechSynthesisUtterance(text.slice(0, 6000)); const v = speechSynthesis.getVoices().find(v => /en-(IN|GB)/.test(v.lang)) || null; if (v) u.voice = v; u.rate = Settings.get('speechRate') || 1;
    speechSynthesis.speak(u);
    Notify.push({ app: 'Read aloud', title: 'Reading…', body: text.slice(0, 80), silent: true, timeout: 4000, actions: [{ label: 'Stop', primary: true, run: () => speechSynthesis.cancel() }] });
  }
  let magOn = false, magZ = 2;
  function magnifier(on = !magOn) {
    magOn = on; const b = document.body;
    if (on) { b.style.transform = `scale(${magZ})`; b.style.transformOrigin = `${innerWidth / 2}px ${innerHeight / 2}px`; b.classList.add('magnified'); }
    else { b.style.transform = ''; b.style.transformOrigin = ''; b.classList.remove('magnified'); }
    Notify.push({ title: on ? 'Magnifier on' : 'Magnifier off', body: on ? 'Move the mouse to look around. Ctrl+Alt+M turns it off, Ctrl+Alt+wheel zooms.' : '', silent: true, timeout: 2500 });
  }
  addEventListener('mousemove', e => { if (magOn) document.body.style.transformOrigin = `${e.clientX}px ${e.clientY}px`; }, true);
  addEventListener('wheel', e => { if (magOn && e.ctrlKey && e.altKey) { e.preventDefault(); magZ = Math.max(1.5, Math.min(5, magZ + (e.deltaY < 0 ? .25 : -.25))); document.body.style.transform = `scale(${magZ})`; } }, { passive: false, capture: true });

  // =================================================================== keys
  addEventListener('keydown', e => {
    if (!signedIn()) return;
    if (e.ctrlKey && e.shiftKey && (e.key === 'V' || e.key === 'v')) { e.preventDefault(); e.stopPropagation(); clipPanel(); }
    else if (e.ctrlKey && e.shiftKey && (e.key === 'R' || e.key === 'r')) { e.preventDefault(); readAloud(); }
    else if (e.ctrlKey && e.altKey && (e.key === 'M' || e.key === 'm')) { e.preventDefault(); magnifier(); }
    else if (e.ctrlKey && (e.key === '=' || e.key === '+') && e.altKey) { e.preventDefault(); Settings.set('uiScale', Math.min(175, S('uiScale') + 10)); }
    else if (e.ctrlKey && e.key === '-' && e.altKey) { e.preventDefault(); Settings.set('uiScale', Math.max(80, S('uiScale') - 10)); }
    else if (e.ctrlKey && e.key === '/' && !(e.target && (e.target.isContentEditable || /^(TEXTAREA|INPUT)$/.test(e.target.tagName)))) { e.preventDefault(); shortcuts(); }   // in a text box, Ctrl+/ belongs to the app (e.g. comment a line)
  }, true);
  function shortcuts() {
    // 3.3.2: the full, current list, in groups. "Win" is the Windows / Super key (in the Windows app, Windows keeps most Win shortcuts for itself)
    const G = [['Everywhere', [['Win  or  Ctrl+Shift+Space', 'Open Start'], ['Alt+Space', 'TriAssistant'], ['Win+S', 'Search'], ['Win+E', 'Files'], ['Win+I', 'Settings'], ['Win+A', 'Quick settings'], ['Win+N', 'Notifications and calendar'], ['Win+W', 'Widgets'], ['Win+R', 'Terminal'], ['Win+L', 'Lock'], ['Win+X', 'Power menu'], ['Win+1 … 9', 'Open a pinned app'], ['Ctrl+Shift+Esc', 'Task Manager'], ['Ctrl+/', 'This list']]],
      ['Windows', [['Alt+Tab', 'Switch windows'], ['Win+Tab', 'Task view'], ['Win+D', 'Show the desktop'], ['Win+← → ↑ ↓', 'Snap, maximise, minimise'], ['Win+Ctrl+D', 'New desktop'], ['Win+Ctrl+← →', 'Switch desktop'], ['Alt+F4', 'Close the window'], ['F11', 'Full screen (Windows app)']]],
      ['Tools', [['Win+Shift+S', 'Snip a screenshot'], ['Win+Shift+R', 'Record the screen'], ['Win+V  or  Ctrl+Shift+V', 'Clipboard history'], ['Win+.  or  Ctrl+Alt+.', 'Emoji'], ['Ctrl+Shift+N', 'Quick note'], ['Ctrl+Alt+G', 'Performance panel / full-speed mode']]],
      ['Seeing and hearing', [['Ctrl+Shift+R', 'Read the selected text aloud'], ['Ctrl+Win+Enter', 'Narrator on/off'], ['Ctrl+Alt+M', 'Magnifier on/off'], ['Ctrl+Alt+L', 'Magnifier lens'], ['Ctrl+Alt+K', 'On-screen keyboard'], ['Ctrl+Alt+ + / −', 'Make everything bigger / smaller']]],
      ['In apps', [['Ctrl+S', 'Save'], ['Ctrl+Z / Ctrl+Y', 'Undo / redo'], ['Ctrl+P (Files)', 'Preview pane'], ['Ctrl+N (Files)', 'New file'], ['Ctrl+Shift+N (Files)', 'New folder'], ['Alt+↑ (Files)', 'Up one folder'], ['Ctrl+T / Ctrl+W', 'New / close tab (Browser, Terminal)'], ['Ctrl+L (Browser)', 'Address bar']]]];

    Tri.dialog({ title: 'Keyboard shortcuts', body: h('div', { style: { maxHeight: '64vh', overflow: 'auto', width: '100%', paddingRight: '6px', boxSizing: 'border-box' } }, ...G.map(([t, list]) => h('div', {}, h('div', { class: 'subt', style: { margin: '10px 0 6px', fontWeight: 600, opacity: .8 }, text: t }), h('div', { style: { display: 'grid', gridTemplateColumns: '186px minmax(0,1fr)', gap: '7px 14px', alignItems: 'center' } }, ...list.flatMap(([k, d]) => [h('div', {}, h('kbd', { class: 'kbd', text: k })), h('span', { style: { overflowWrap: 'anywhere' }, text: d })]))))), buttons: [{ label: 'OK', primary: true, value: 1 }] });
  }
  window.TriAccess = { readAloud, magnifier, clipPanel, shortcuts, addClip, clips: async () => { await loadClips(); return clips; } };

  // =================================================================== restore points
  const Backup = {
    async create(note, quiet) {
      const folders = ['Desktop', 'Documents', 'Pictures', 'Music', '.tri', ...(Settings.get('backupVideos') ? ['Videos'] : []), ...(Settings.get('backupDownloads') ? ['Downloads'] : [])];
      const r = await API.backupCreate({ user: me(), folders, keep: S('backupKeep'), note });
      if (r.ok) Settings.set('lastBackup', Date.now());
      if (!quiet || !r.ok) Notify.push({ app: 'Restore points', icon: I.A.drive(), title: r.ok ? 'Restore point made' : 'Couldn\'t make a restore point', body: r.ok ? `${fmtSize(r.bytes)} of your files are safe on the pendrive.` : r.error, silent: r.ok });
      return r;
    }
  };
  // automatic restore point a little after signing in, when the last one is older than the chosen number of days
  let autoChecked = null;
  setInterval(async () => {
    if (!signedIn() || API.demo || autoChecked === me()) return; autoChecked = me();
    const days = S('autoBackup'); if (!days) return;
    if (Date.now() - (Settings.get('lastBackup') || 0) > days * 864e5) setTimeout(() => Backup.create('Automatic', true), 60000);
  }, 5000);

  // =================================================================== settings pages
  const seg = (opts, val, cb) => { const w = h('div', { class: 'seg' }); for (const [v, t] of opts) w.append(h('button', { class: v === val ? 'on' : '', text: t, onclick: () => { cb(v); $$('button', w).forEach(b => b.classList.toggle('on', b.textContent === t)); } })); return w; };
  const slider = (min, max, val, cb, step = 1) => h('input', { type: 'range', min, max, step, value: val, style: { width: '180px' }, oninput: e => cb(+e.target.value) });
  window.TriSettingsPages = [
    ['look', 'Night light & screen saver', I.U.moon, ({ main, title, sub, row, toggle }) => {
      title('Night light & screen saver');
      sub('Living wallpaper');
      main.append(row(I.U.sun, 'Sky follows the time of day', 'The wallpaper turns pink at sunrise, golden at sunset and deep blue at night', toggle(S('liveSky'), v => Settings.set('liveSky', v))));
      main.append(row(I.U.pics, 'Wallpaper slideshow', S('slideFolder') ? `${S('slideFolder')} · every ${S('slideMins') || '—'} min` : 'Change the wallpaper through a folder of your pictures',
        h('div', { style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn', text: S('slideFolder') ? 'Change folder' : 'Pick folder', onclick: async () => { const f = await filePicker({ title: 'Pick any picture in the folder you want to use', start: `/Users/${me()}/Pictures`, filter: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }); const p = f && parentPath(f); if (p) { Settings.set('slideFolder', p); if (!S('slideMins')) Settings.set('slideMins', 30); slideTick(); Apps.open('settings', { page: 'look' }); } } }),
          seg([[0, 'Off'], [10, '10 min'], [30, '30 min'], [120, '2 h']], S('slideMins'), v => Settings.set('slideMins', v)))));
      sub('Night light');
      main.append(row(I.U.moon, 'Night light', 'Warmer colours that are easier on your eyes', seg([['manual', 'On / off myself'], ['sunset', '7 pm – 7 am']], S('nightMode'), v => Settings.set('nightMode', v))));
      if (S('nightMode') === 'manual') main.append(row('', 'Night light now', '', toggle(!!Settings.get('nightLight'), v => Settings.set('nightLight', v))));
      main.append(row('', 'Strength', 'How warm the screen gets', slider(5, 100, S('nightStrength'), v => Settings.set('nightStrength', v))));
      sub('Screen saver');
      main.append(row(I.U.display, 'Start the screen saver after', 'Drifting clouds over an alpenglow sky, with the time', seg([[0, 'Never'], [5, '5 min'], [10, '10 min'], [30, '30 min']], S('saverMins'), v => Settings.set('saverMins', v))));
      main.append(row(I.U.lock, 'Ask for my PIN afterwards', 'Lock the account when the screen saver ends', toggle(S('saverLock'), v => Settings.set('saverLock', v))));
      main.append(h('button', { class: 'btn', style: { marginTop: '10px' }, text: 'Preview the screen saver', onclick: () => { idleAt = Date.now(); setTimeout(startSaver, 300); } }));
    }],
    ['access', 'Accessibility', I.U.user, ({ main, title, sub, row, toggle }) => {
      title('Accessibility');
      sub('Vision');
      const pct = h('b', { text: S('uiScale') + '%' });
      main.append(row(I.U.zoomin, 'Make everything bigger', 'Text, icons and windows (Ctrl+Alt+ + / −)', h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, slider(80, 175, S('uiScale'), v => { pct.textContent = v + '%'; Settings.set('uiScale', v); }, 5), pct)));
      main.append(row(I.U.sparkle, 'High contrast', 'Stronger borders and text, no see-through panels', toggle(!!S('contrast'), v => Settings.set('contrast', v))));
      main.append(row(I.U.search, 'Magnifier', 'Zooms in where the mouse is (Ctrl+Alt+M)', h('button', { class: 'btn', text: magOn ? 'Turn off' : 'Turn on', onclick: e => { magnifier(); e.target.textContent = magOn ? 'Turn off' : 'Turn on'; } })));
      main.append(row(I.U.focus, 'Reduce motion', 'Fewer animations', toggle(!!S('reduceMotion'), v => Settings.set('reduceMotion', v))));
      sub('Hearing & reading');
      main.append(row(I.U.vol, 'Read aloud', 'Select text anywhere and press Ctrl+Shift+R', h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, h('span', { class: 'small muted', text: 'Speed' }), slider(.6, 1.6, Settings.get('speechRate') || 1, v => Settings.set('speechRate', v), .1), h('button', { class: 'btn', text: 'Try it', onclick: () => readAloud('Hello! This is TrimangeesOS Max reading to you.') }))));
      sub('Typing');
      main.append(row(I.U.copy, 'Clipboard history', 'Keep the last 25 things you copied (Ctrl+Shift+V)', toggle(S('clipHistory'), v => Settings.set('clipHistory', v))));
      main.append(h('button', { class: 'btn', style: { marginTop: '12px' }, text: 'Show all keyboard shortcuts (Ctrl+/)', onclick: shortcuts }));
    }],
    ['backup', 'Restore points', I.U.restart, async ({ main, title, sub, row, toggle, refresh }) => {
      title('Restore points');
      main.append(h('div', { class: 'muted', style: { marginBottom: '14px', lineHeight: 1.55, maxWidth: '680px' }, text: 'A restore point is a copy of your files kept in the Backups folder on the pendrive. If something gets deleted or changed by mistake, you can bring it back. (It protects against mistakes, not against losing the pendrive — copy important things to a PC too.)' }));
      main.append(h('div', { style: { display: 'flex', gap: '8px', marginBottom: '6px' } }, h('button', { class: 'btn primary', html: I.U.plus + 'Make a restore point now', onclick: async e => { e.target.disabled = true; e.target.textContent = 'Copying your files…'; await Backup.create('Made by hand'); refresh(); } })));
      sub('Automatic');
      main.append(row(I.U.clockU, 'Make one automatically', 'A minute after you sign in, when the last one is older than this', seg([[0, 'Never'], [1, 'Daily'], [7, 'Weekly'], [30, 'Monthly']], S('autoBackup'), v => Settings.set('autoBackup', v))));
      main.append(row('', 'How many to keep', 'Older ones are removed to save space', seg([[3, '3'], [5, '5'], [10, '10']], S('backupKeep'), v => Settings.set('backupKeep', v))));
      main.append(row('', 'Include Videos', 'Videos can be big', toggle(!!Settings.get('backupVideos'), v => Settings.set('backupVideos', v))));
      main.append(row('', 'Include Downloads', '', toggle(!!Settings.get('backupDownloads'), v => Settings.set('backupDownloads', v))));
      sub('Your restore points');
      const list = await API.backups(me()).catch(() => []);
      if (!list.length) main.append(h('div', { class: 'card muted', style: { padding: '16px' }, text: 'None yet.' }));
      for (const b of list) main.append(h('div', { class: 'set-row' }, h('div', { html: I.U.restart, style: { width: '22px' } }),
        h('div', { class: 'sr-t' }, h('div', { text: new Date(b.time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + (b.note ? ' · ' + b.note : '') }), h('small', { text: `${b.folders.filter(f => f !== '.tri').join(', ')} · ${fmtSize(b.bytes)}` })),
        h('button', { class: 'btn', text: 'Browse', onclick: () => Apps.open('explorer', { path: `/Backups/${me()}/${b.id}` }) }),
        h('button', { class: 'btn', text: 'Restore', onclick: async e => {
          const what = await Tri.dialog({ title: 'Restore files from ' + new Date(b.time).toLocaleDateString(), body: h('div', { class: 'muted', style: { maxWidth: '420px', lineHeight: 1.5 }, text: 'Files go back to how they were then. Files you made after that are kept. To bring back just one file, press Browse instead and copy it out.' }),
            buttons: [...b.folders.filter(f => f !== '.tri').map(f => ({ label: f, value: f })), { label: 'Everything', primary: true, value: '*' }, { label: 'Cancel', value: null }] });
          if (!what) return; e.target.disabled = true;
          const r = await API.backupRestore({ user: me(), id: b.id, folder: what === '*' ? null : what });
          Notify.push({ app: 'Restore points', title: r.ok ? 'Files restored' : 'Restore failed', body: r.ok ? `${r.files} file(s) put back.` : r.error }); Bus.emit('fs:changed', '/Users/' + me()); if (what === '*') Settings.load && setTimeout(() => location.reload(), 1500);
        } }),
        h('button', { class: 'tbb', html: I.U.trash, title: 'Delete', onclick: async () => { if (await confirmBox('Delete this restore point?', '', null, 'Delete')) { await API.backupDelete({ user: me(), id: b.id }); refresh(); } } })));
    }]
  ];

  // =================================================================== photo editor (in Photos)
  window.TriPhotoEdit = async function (path, host, done) {
    const img = new Image(); img.src = API.url(path); await img.decode().catch(() => {});
    if (!img.naturalWidth) return Notify.push({ title: 'Can\'t edit this picture' });
    const st = { b: 100, c: 100, s: 100, warm: 0, blur: 0, rot: 0, flip: 1, crop: null, filter: 'none' };
    const FILTERS = [['none', 'Original', {}], ['vivid', 'Vivid', { s: 145, c: 115 }], ['alpenglow', 'Alpenglow', { warm: 35, s: 120, b: 104 }], ['storm', 'Storm', { s: 60, c: 135, b: 90 }], ['mono', 'Black & white', { s: 0, c: 115 }], ['soft', 'Soft', { c: 85, b: 108, blur: 0.6 }], ['night', 'Night', { b: 80, warm: -35, c: 110 }]];
    const cv = h('canvas', { class: 'pe-canvas' }); const x = cv.getContext('2d');
    const ov = h('div', { class: 'pe' }); const side = h('div', { class: 'pe-side' }); const stage = h('div', { class: 'pe-stage' }, cv); ov.append(stage, side);
    host.append(ov);
    const cssF = () => `brightness(${st.b}%) contrast(${st.c}%) saturate(${st.s}%) blur(${st.blur}px)` + (st.warm > 0 ? ` sepia(${st.warm / 140})` : st.warm < 0 ? ` hue-rotate(${st.warm / 2}deg)` : '');
    function render(target = cv, full = false) {
      const r = st.crop || { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }; const sw = st.rot % 180 ? r.h : r.w, sh = st.rot % 180 ? r.w : r.h;
      const scale = full ? 1 : Math.min(1, 1400 / Math.max(sw, sh)); target.width = Math.round(sw * scale); target.height = Math.round(sh * scale);
      const c = target.getContext('2d'); c.save(); c.filter = cssF(); c.translate(target.width / 2, target.height / 2); c.rotate(st.rot * Math.PI / 180); c.scale(st.flip * scale, scale);
      c.drawImage(img, r.x, r.y, r.w, r.h, -r.w / 2, -r.h / 2, r.w, r.h); c.restore(); return target;
    }
    const sl = (label, k, min, max) => h('label', { class: 'pe-sl' }, h('span', { text: label }), h('input', { type: 'range', min, max, value: st[k], oninput: e => { st[k] = +e.target.value; st.filter = 'custom'; render(); } }));
    let cropMode = false, drag = null; const box = h('div', { class: 'pe-crop' }); stage.append(box);
    stage.addEventListener('mousedown', e => { if (!cropMode) return; const rc = cv.getBoundingClientRect(); drag = { x0: e.clientX, y0: e.clientY, rc }; box.style.display = 'block'; });
    addEventListener('mousemove', e => { if (!drag) return; const { x0, y0 } = drag; const l = Math.min(x0, e.clientX), t = Math.min(y0, e.clientY); const sr = stage.getBoundingClientRect(); Object.assign(box.style, { left: l - sr.left + 'px', top: t - sr.top + 'px', width: Math.abs(e.clientX - x0) + 'px', height: Math.abs(e.clientY - y0) + 'px' }); });
    addEventListener('mouseup', e => {
      if (!drag) return; const { x0, y0, rc } = drag; drag = null;
      if (Math.abs(e.clientX - x0) < 10 || st.rot % 360) { box.style.display = 'none'; return; }
      const cur = st.crop || { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }; const fx = cur.w / rc.width, fy = cur.h / rc.height;
      let a = Math.max(0, Math.min(x0, e.clientX) - rc.left), b = Math.max(0, Math.min(y0, e.clientY) - rc.top), w = Math.min(rc.width - a, Math.abs(e.clientX - x0)), hh = Math.min(rc.height - b, Math.abs(e.clientY - y0));
      if (st.flip < 0) a = rc.width - a - w;
      st.crop = { x: cur.x + a * fx, y: cur.y + b * fy, w: w * fx, h: hh * fy }; box.style.display = 'none'; cropMode = false; cropBtn.classList.remove('on'); render();
    });
    const cropBtn = h('button', { class: 'btn', html: I.U.cut + 'Crop', onclick: () => { cropMode = !cropMode; cropBtn.classList.toggle('on', cropMode); if (cropMode) Notify.push({ title: 'Drag over the part you want to keep', silent: true, timeout: 2500 }); } });
    const fgrid = h('div', { class: 'pe-filters' });
    for (const [id, name, v] of FILTERS) {
      const th = h('canvas', { width: 80, height: 56 }); const t = th.getContext('2d'); const sv = { ...st }; Object.assign(st, { b: 100, c: 100, s: 100, warm: 0, blur: 0 }, v); t.filter = cssF(); Object.assign(st, sv);
      const r = Math.max(80 / img.naturalWidth, 56 / img.naturalHeight); t.drawImage(img, (80 - img.naturalWidth * r) / 2, (56 - img.naturalHeight * r) / 2, img.naturalWidth * r, img.naturalHeight * r);
      fgrid.append(h('div', { class: 'pe-f', onclick: () => { Object.assign(st, { b: 100, c: 100, s: 100, warm: 0, blur: 0 }, v, { filter: id }); side.querySelectorAll('.pe-sl input').forEach(inp => { const k = inp.dataset.k; if (k) inp.value = st[k]; }); render(); } }, th, h('span', { text: name })));
    }
    const sliders = [sl('Brightness', 'b', 30, 180), sl('Contrast', 'c', 30, 200), sl('Colour', 's', 0, 250), sl('Warmth', 'warm', -100, 100), sl('Blur', 'blur', 0, 10)];
    sliders.forEach((s, i) => s.querySelector('input').dataset.k = ['b', 'c', 's', 'warm', 'blur'][i]);
    const close = () => { ov.remove(); done && done(); };
    async function save(copy) {
      const out = render(h('canvas'), true); const type = /\.png$/i.test(path) ? 'image/png' : 'image/jpeg';
      const blob = await new Promise(r => out.toBlob(r, type, .92));
      const dest = copy ? await TriNew.uniquePath(parentPath(path), baseName(path).replace(/(\.[^.]+)$/, ' (edited)$1')) : path;
      await API.write(dest, blob); Bus.emit('fs:changed', parentPath(path)); Notify.push({ app: 'Photos', title: copy ? 'Saved a copy' : 'Saved', body: baseName(dest), silent: true }); close(dest);
    }
    side.append(h('b', { text: 'Edit picture', style: { fontSize: '16px' } }), h('div', { class: 'subt', text: 'Filters' }), fgrid, h('div', { class: 'subt', text: 'Adjust' }), ...sliders,
      h('div', { class: 'subt', text: 'Shape' }), h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } }, cropBtn, h('button', { class: 'btn', html: I.U.rotate + 'Rotate', onclick: () => { st.rot = (st.rot + 90) % 360; render(); } }), h('button', { class: 'btn', text: '⇋ Flip', onclick: () => { st.flip *= -1; render(); } }), h('button', { class: 'btn', text: 'Reset', onclick: () => { Object.assign(st, { b: 100, c: 100, s: 100, warm: 0, blur: 0, rot: 0, flip: 1, crop: null }); sliders.forEach(s => { const inp = s.querySelector('input'); inp.value = st[inp.dataset.k]; }); render(); } })),
      h('div', { style: { flex: 1 } }),
      h('div', { style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn primary', style: { flex: 1, justifyContent: 'center' }, text: 'Save a copy', onclick: () => save(true) }), h('button', { class: 'btn', text: 'Save', title: 'Replace the original', onclick: async () => { if (await confirmBox('Replace the original picture?', 'Save a copy keeps the original as it is.', host, 'Replace')) save(false); } }), h('button', { class: 'btn', text: 'Cancel', onclick: () => close() })));
    render();
  };

  // =================================================================== TriCode for beginners
  window.TriCodeKids = {
    templates: [
      ['My first TriOS app', 'Uses the OS: saves notes on the pendrive, reads the weather, sends a notification', { html: '<script src="/sdk/tri.js"></script>\n<h1>☁️ My Sky Notes</h1>\n<p id="weather">Asking TrimangeesOS for the weather…</p>\n<input id="note" placeholder="What does the sky look like?">\n<button id="save">Save note</button>\n<ul id="list"></ul>', css: 'body { font-family: sans-serif; max-width: 520px; margin: 30px auto; background: #eef6ff; }\ninput { width: 70%; padding: 10px; font-size: 16px; }\nbutton { padding: 10px 16px; font-size: 16px; background: #ff8a3d; color: white; border: 0; border-radius: 8px; }\nli { background: white; margin: 6px 0; padding: 8px 12px; border-radius: 8px; list-style: none; }', js: '// TriOS is the TrimangeesOS SDK. It lets this page use the OS.\n\nasync function start() {\n  // 1. Ask the OS for the weather it already has\n  const w = await TriOS.weather();\n  if (w) document.getElementById("weather").textContent = "It is " + Math.round(w.current.temperature_2m) + "°C right now.";\n\n  // 2. Load notes saved earlier (they live on the pendrive)\n  const notes = await TriOS.store.get("notes", []);\n  show(notes);\n\n  document.getElementById("save").onclick = async function () {\n    const text = document.getElementById("note").value;\n    if (!text) return;\n    notes.unshift(new Date().toLocaleString() + " — " + text);\n    await TriOS.store.set("notes", notes);   // 3. Save on the pendrive\n    TriOS.notify("Note saved", text);          // 4. A real notification\n    document.getElementById("note").value = "";\n    show(notes);\n  };\n}\n\nfunction show(notes) {\n  const list = document.getElementById("list");\n  list.innerHTML = "";\n  notes.forEach(function (n) {\n    const li = document.createElement("li");\n    li.textContent = n;\n    list.appendChild(li);\n  });\n}\n\nstart();\n// Press "Install as app" to put it in Start!' }],
      ['Click counter', 'A button that counts clicks', { html: '<h1>Click counter</h1>\n<button id="btn">Click me!</button>\n<p id="out">0 clicks</p>', css: 'body { font-family: sans-serif; text-align: center; padding: 40px; background: #fff7ef; }\nbutton { font-size: 22px; padding: 12px 26px; border: 0; border-radius: 12px; background: #ff8a3d; color: white; cursor: pointer; }\nbutton:active { transform: scale(.95); }', js: '// This number goes up each time the button is clicked\nlet clicks = 0;\n\ndocument.getElementById("btn").onclick = function () {\n  clicks = clicks + 1;\n  document.getElementById("out").textContent = clicks + " clicks";\n};' }],
      ['Live clock', 'A big clock that ticks every second', { html: '<div id="clock">--:--:--</div>\n<div id="date"></div>', css: 'body { margin: 0; height: 100vh; display: grid; place-content: center; text-align: center; font-family: sans-serif; color: white; background: linear-gradient(#1b1d4a, #ff8a5c); }\n#clock { font-size: 90px; font-weight: bold; }\n#date { font-size: 24px; opacity: .8; }', js: 'function tick() {\n  const now = new Date();\n  document.getElementById("clock").textContent = now.toLocaleTimeString();\n  document.getElementById("date").textContent = now.toDateString();\n}\n\ntick();                 // show it straight away\nsetInterval(tick, 1000); // then every 1000 ms = 1 second' }],
      ['Cloud quiz', 'Questions with answers and a score', { html: '<h1>☁️ Cloud quiz</h1>\n<p id="q"></p>\n<div id="answers"></div>\n<p id="score"></p>', css: 'body { font-family: sans-serif; max-width: 520px; margin: 40px auto; background: #eef6ff; }\nbutton { display: block; width: 100%; margin: 8px 0; padding: 12px; font-size: 17px; border-radius: 10px; border: 2px solid #3d9bff; background: white; cursor: pointer; }', js: '// Each question has the answers and the number of the right one (counting from 0)\nconst questions = [\n  { q: "Which cloud makes thunderstorms?", a: ["Cirrus", "Cumulonimbus", "Stratus"], right: 1 },\n  { q: "Which cloud is thin and wispy, very high up?", a: ["Cirrus", "Nimbostratus", "Cumulus"], right: 0 },\n  { q: "Which cloud brings steady, all-day rain?", a: ["Altocumulus", "Nimbostratus", "Cirrocumulus"], right: 1 }\n];\nlet n = 0, score = 0;\n\nfunction show() {\n  if (n === questions.length) {\n    document.getElementById("q").textContent = "Finished!";\n    document.getElementById("answers").innerHTML = "";\n    document.getElementById("score").textContent = "You got " + score + " out of " + questions.length;\n    return;\n  }\n  const item = questions[n];\n  document.getElementById("q").textContent = item.q;\n  const box = document.getElementById("answers");\n  box.innerHTML = "";\n  item.a.forEach(function (text, i) {\n    const b = document.createElement("button");\n    b.textContent = text;\n    b.onclick = function () {\n      if (i === item.right) score++;\n      n++;\n      show();\n    };\n    box.appendChild(b);\n  });\n}\nshow();' }],
      ['Guess the number', 'The computer picks a number, you guess it', { html: '<h1>Guess my number (1–100)</h1>\n<input id="guess" type="number" placeholder="Your guess">\n<button id="go">Guess</button>\n<p id="msg"></p>', css: 'body { font-family: sans-serif; text-align: center; padding: 40px; }\ninput, button { font-size: 20px; padding: 8px 14px; }', js: 'const secret = Math.floor(Math.random() * 100) + 1;  // a random whole number from 1 to 100\nlet tries = 0;\n\ndocument.getElementById("go").onclick = function () {\n  const g = Number(document.getElementById("guess").value);\n  tries++;\n  let msg;\n  if (g === secret) msg = "🎉 Yes! It was " + secret + ". You took " + tries + " tries.";\n  else if (g < secret) msg = "Higher!";\n  else msg = "Lower!";\n  document.getElementById("msg").textContent = msg;\n};' }],
      ['Drawing pad', 'Draw with the mouse on a canvas', { html: '<canvas id="pad" width="600" height="400"></canvas>\n<br><input id="colour" type="color" value="#ff5f6d"> <button id="clear">Clear</button>', css: 'body { font-family: sans-serif; text-align: center; padding: 20px; background: #222; color: white; }\ncanvas { background: white; border-radius: 10px; cursor: crosshair; }', js: 'const pad = document.getElementById("pad");\nconst pen = pad.getContext("2d");\nlet drawing = false;\n\npad.onmousedown = function () { drawing = true; pen.beginPath(); };\npad.onmouseup = function () { drawing = false; };\npad.onmousemove = function (e) {\n  if (!drawing) return;\n  pen.lineWidth = 6;\n  pen.lineCap = "round";\n  pen.strokeStyle = document.getElementById("colour").value;\n  pen.lineTo(e.offsetX, e.offsetY);\n  pen.stroke();\n};\ndocument.getElementById("clear").onclick = function () { pen.clearRect(0, 0, pad.width, pad.height); };' }],
      ['Storm warning card', 'Change the warning by picking a level', { html: '<div id="card">\n  <h2 id="title">No warning</h2>\n  <p id="tip">Enjoy the sky!</p>\n</div>\n<select id="level">\n  <option value="0">No warning</option>\n  <option value="1">Yellow</option>\n  <option value="2">Orange</option>\n  <option value="3">Red</option>\n</select>', css: 'body { font-family: sans-serif; display: grid; place-items: center; gap: 16px; padding: 40px; }\n#card { width: 320px; padding: 20px; border-radius: 16px; background: #36c98e; color: white; transition: background .3s; }\nselect { font-size: 18px; padding: 6px; }', js: 'const levels = [\n  { name: "No warning", colour: "#36c98e", tip: "Enjoy the sky!" },\n  { name: "Yellow warning", colour: "#e0b400", tip: "Storms possible. Keep an eye on the clouds." },\n  { name: "Orange warning", colour: "#ff8a3d", tip: "Strong storms likely. Stay close to shelter." },\n  { name: "Red warning", colour: "#e0344d", tip: "Dangerous storms. Stay indoors!" }\n];\n\ndocument.getElementById("level").onchange = function () {\n  const L = levels[this.value];\n  document.getElementById("title").textContent = L.name;\n  document.getElementById("tip").textContent = L.tip;\n  document.getElementById("card").style.background = L.colour;\n};' }]
    ],
    // turn JavaScript error messages into plain English
    explain(m) {
      let r;
      if ((r = /(\w+) is not defined/.exec(m))) return `You used "${r[1]}" but never created it. Check the spelling (capital letters count!), or create it first with  let ${r[1]} = ...`;
      if ((r = /Cannot read propert(?:y|ies) of (null|undefined)(?: \(reading '(\w+)'\))?/.exec(m))) return `Something is ${r[1]}, so ".${r[2] || '…'}" can't be read. Often getElementById("...") didn't find the element — check that the id in your HTML matches exactly.`;
      if ((r = /Cannot set propert(?:y|ies) of (null|undefined)(?: \(setting '(\w+)'\))?/.exec(m))) return `Tried to set ".${r[2] || '…'}" on something that doesn't exist (${r[1]}). Check the id in getElementById matches your HTML.`;
      if ((r = /([\w.]+) is not a function/.exec(m))) return `"${r[1]}" isn't something you can call with ( ). Check the spelling — for example it's getElementById, not getElementByID.`;
      if (/Unexpected end of input/.test(m)) return 'The code stops too early — a { ( or [ was opened but never closed. Count your brackets.';
      if ((r = /Unexpected token '?([^' ]+)'?/.exec(m))) return `JavaScript didn't expect "${r[1]}" there. Look for a missing comma, bracket or quote just before it.`;
      if (/missing \) after argument list/.test(m)) return 'A ( is missing its ) — or a comma or quote is missing inside the brackets.';
      if (/Invalid or unexpected token/.test(m)) return 'There\'s a strange character — often a quote " or \' that was opened but not closed.';
      if (/Assignment to constant variable/.test(m)) return 'You tried to change a const. Use let instead of const if the value needs to change.';
      if ((r = /Identifier '(\w+)' has already been declared/.exec(m))) return `"${r[1]}" was created twice. Remove the second let/const, or give it a different name.`;
      return '';
    }
  };

  // =================================================================== updates: find .triupdate files, "What's new"
  let updChecked = null;
  setInterval(async () => {
    if (!signedIn() || API.demo || updChecked === me()) return; updChecked = me();
    const st = Shell.status || {}; const cur = st.version || '0';
    const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length, 3); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
    // What's new — once per version per account
    if (Settings.get('seenVersion') !== cur) { const first = !Settings.get('seenVersion'); Settings.set('seenVersion', cur); if (!first || cur === '1.4.0') setTimeout(() => whatsNew(cur), 2500); }
    try {
      const found = (await API.updScan()).filter(f => f.version && newer(f.version, cur) && !/\/Installed\//.test(f.path));
      if (found.length) { const f = found.sort((a, b) => newer(a.version, b.version) ? -1 : 1)[0];
        Notify.push({ app: 'TriUpdate', icon: Apps.icon('update'), title: `TrimangeesOS Max ${f.version} is ready to install`, body: `Found ${f.name} on the pendrive.`, timeout: 20000, actions: [{ label: 'Install now', primary: true, run: async () => { Notify.push({ title: 'Installing ' + f.version + '…', body: 'TrimangeesOS Max restarts by itself. Your files stay as they are.', timeout: 8000 }); await API.updApplyFile(f.path, true); } }, { label: 'Later', run: () => {} }] }); }
    } catch {}
  }, 6000);
  function whatsNew(v) {
    const items = [['🌅', 'Living wallpaper', 'The sky over your wallpaper follows the time of day — plus a wallpaper slideshow.'], ['🌙', 'Night light schedule', 'Turns on by itself from 7 pm to 7 am, with a strength slider.'], ['☁️', 'Screen saver', 'Drifting clouds and a clock when you step away, then your PIN.'],
      ['📋', 'Clipboard history', 'Ctrl+Shift+V shows the last 25 things you copied.'], ['🛟', 'Restore points', 'Automatic copies of your files you can bring back.'], ['🔎', 'Search inside files', 'Search now finds words inside your documents, notes and code.'],
      ['🖼️', 'Photo editor', 'Crop, rotate, filters and colour in Photos → Edit.'], ['👶', 'TriCode for beginners', 'Ready-made starter projects and errors explained in plain English.'], ['⏰', 'Reminders', 'Calendar events can remind you 10 minutes, an hour or a day before.'],
      ['♿', 'Accessibility', 'Make everything bigger, high contrast, magnifier and read aloud.'], ['📴', 'Weather offline', 'Weather keeps the last forecast when the internet is down.'], ['⌨️', 'Shortcuts', 'Press Ctrl+/ to see every keyboard shortcut.']];
    Tri.dialog({ title: `What's new in TrimangeesOS Max ${v}`, body: h('div', { class: 'wn-grid' }, items.map(([e, t, d]) => h('div', { class: 'wn' }, h('span', { class: 'wn-e', text: e }), h('div', {}, h('b', { text: t }), h('div', { class: 'small muted', text: d }))))), buttons: [{ label: 'Let\'s go', primary: true, value: 1 }] });
  }
  window.TriWhatsNew = whatsNew;
})();
