// TrimangeesOS Max — Calculator, TriPaint, Clock, Calendar, Weather, TriKeep, Snip
(function () {
  const { $, $$, h, esc, fmtSize, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, WM, Apps, openFile, promptBox, confirmBox, filePicker } = Tri;
  const I = Icons;
  const me = () => Settings.user;
  const isElectron = /Electron/i.test(navigator.userAgent);

  // ============================ CALCULATOR ============================
  Apps.register('calc', {
    name: 'Calculator', keywords: 'calculator math', icon: () => I.A.calc(), width: 340, height: 540,
    launch(win) {
      let cur = '0', prev = null, op = null, fresh = true, expr = '', mem = 0;
      const exprEl = h('div', { class: 'muted', style: { textAlign: 'right', minHeight: '20px', fontSize: '14px', padding: '0 18px' } });
      const disp = h('div', { style: { textAlign: 'right', fontSize: '46px', fontWeight: 600, padding: '0 18px 10px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, text: '0' });
      const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '3px', padding: '4px', flex: 1 } });
      const keys = ['%', 'CE', 'C', '⌫', '¹/x', 'x²', '√x', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', '.', '='];
      const fmt = n => { if (!isFinite(n)) return 'Cannot divide by zero'; const s = String(+n.toPrecision(14)); return s.length > 16 ? n.toExponential(8) : s; };
      const calc = (a, b, o) => o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : o === '÷' ? a / b : b;
      const opSym = o => o;
      function press(k) {
        if (/^\d$/.test(k)) { cur = fresh || cur === '0' ? k : cur + k; fresh = false; }
        else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (!cur.includes('.')) cur += '.'; }
        else if (k === '⌫') { if (!fresh) cur = cur.length > 1 ? cur.slice(0, -1) : '0'; }
        else if (k === 'CE') cur = '0';
        else if (k === 'C') { cur = '0'; prev = null; op = null; expr = ''; }
        else if (k === '±') cur = String(-parseFloat(cur));
        else if (k === '%') cur = String(prev != null ? prev * parseFloat(cur) / 100 : parseFloat(cur) / 100);
        else if (k === '¹/x') { expr = `1/(${cur})`; cur = fmt(1 / parseFloat(cur)); fresh = true; }
        else if (k === 'x²') { expr = `sqr(${cur})`; cur = fmt(parseFloat(cur) ** 2); fresh = true; }
        else if (k === '√x') { expr = `√(${cur})`; cur = fmt(Math.sqrt(parseFloat(cur))); fresh = true; }
        else if (['+', '−', '×', '÷'].includes(k)) { if (op && !fresh) cur = fmt(calc(prev, parseFloat(cur), op)); prev = parseFloat(cur); op = k; expr = `${fmt(prev)} ${opSym(k)}`; fresh = true; }
        else if (k === '=') { if (op) { const b = parseFloat(cur); expr = `${fmt(prev)} ${op} ${fmt(b)} =`; cur = fmt(calc(prev, b, op)); prev = null; op = null; fresh = true; } }
        disp.textContent = cur; exprEl.textContent = expr; disp.style.fontSize = cur.length > 12 ? '30px' : '46px';
      }
      for (const k of keys) grid.append(h('button', { class: 'btn' + (k === '=' ? ' primary' : ''), style: { height: 'auto', fontSize: /\d/.test(k) && k.length === 1 ? '20px' : '16px', fontWeight: /\d/.test(k) && k.length === 1 ? 600 : 400, background: k === '=' ? '' : (/^\d$|^[.±]$/.test(k) ? 'var(--panel-3)' : 'var(--panel-2)') }, text: k, onclick: () => press(k) }));
      const memRow = h('div', { style: { display: 'flex', gap: '2px', padding: '0 8px' } }, ['MC', 'MR', 'M+', 'M−'].map(m => h('button', { class: 'tbb', style: { flex: 1, justifyContent: 'center', fontSize: '12px' }, text: m, onclick: () => { if (m === 'MC') mem = 0; if (m === 'MR') { cur = fmt(mem); fresh = true; disp.textContent = cur; } if (m === 'M+') mem += parseFloat(cur); if (m === 'M−') mem -= parseFloat(cur); } })));
      win.body.append(h('div', { style: { padding: '10px 18px 0', fontWeight: 600, fontSize: '18px' }, text: 'Standard' }), h('div', { style: { flex: '0 0 auto', paddingTop: '20px' } }, exprEl, disp), memRow, grid);
      win.el.tabIndex = -1;
      win.el.addEventListener('keydown', e => {
        const map = { '/': '÷', '*': '×', '-': '−', '+': '+', Enter: '=', '=': '=', Backspace: '⌫', Escape: 'C', Delete: 'CE', '%': '%', '.': '.', ',': '.' };
        if (/^\d$/.test(e.key)) press(e.key); else if (map[e.key]) { e.preventDefault(); press(map[e.key]); }
        if (e.ctrlKey && e.key === 'c') navigator.clipboard?.writeText(cur);
      });
      setTimeout(() => win.el.focus(), 50);
    }
  });

  // ============================ TRIPAINT ============================
  Apps.register('paint', {
    name: 'TriPaint', keywords: 'paint draw drawing canvas art', icon: () => I.A.paint(), width: 1040, height: 700,
    launch(win, args) {
      let tool = 'brush', color = '#ff8a3d', size = 6, path = args.path || null, dirty = false;
      const COLORS = ['#000000', '#ffffff', '#7f7f7f', '#c3c3c3', '#ff4f7b', '#ff8a3d', '#ffd23d', '#36c98e', '#2bd4c9', '#3d9bff', '#5d7bff', '#9b6bff', '#e05cc7', '#8a5a3a', '#1f2a55', '#ffe7a3'];
      const canvas = h('canvas', { width: 1280, height: 800, style: { background: '#fff', boxShadow: '0 4px 20px rgba(0,0,0,.35)', cursor: 'crosshair', imageRendering: 'auto' } });
      const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.lineCap = ctx.lineJoin = 'round';
      const overlay = h('canvas', { width: 1280, height: 800, style: { position: 'absolute', left: 0, top: 0, pointerEvents: 'none' } }); const octx = overlay.getContext('2d');
      const wrap = h('div', { style: { position: 'relative', margin: '24px', flex: 'none' } }, canvas, overlay);
      const stage = h('div', { style: { flex: 1, overflow: 'auto', background: 'var(--panel-2)', display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-start' } }, wrap);
      const undo = [], redo = [];
      const snap = () => { undo.push(ctx.getImageData(0, 0, canvas.width, canvas.height)); if (undo.length > 30) undo.shift(); redo.length = 0; dirty = true; };
      const tools = [['brush', I.U.brush, 'Brush'], ['eraser', I.U.eraser, 'Eraser'], ['fill', I.U.bucket, 'Fill'], ['line', I.U.line, 'Line'], ['rect', I.U.rect, 'Rectangle'], ['circle', I.U.circle, 'Ellipse'], ['text', I.U.text, 'Text']];
      const tbtns = {};
      const sizeR = h('input', { type: 'range', min: 1, max: 60, value: size, style: { width: '110px', '--p': '9%' }, oninput: e => { size = +e.target.value; e.target.style.setProperty('--p', (size / 60 * 100) + '%'); } });
      const swatch = h('input', { type: 'color', value: color, style: { width: '32px', height: '32px', border: 0, background: 'none', padding: 0 }, oninput: e => setColor(e.target.value) });
      const pal = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(8, 18px)', gap: '3px' } }, COLORS.map(c => h('button', { style: { width: '18px', height: '18px', borderRadius: '50%', border: '1px solid var(--border-2)', background: c, cursor: 'pointer' }, onclick: () => setColor(c) })));
      const tb = h('div', { class: 'toolbar', style: { gap: '6px', padding: '8px 12px' } },
        h('button', { class: 'tbb', html: I.U.save + 'Save', onclick: () => save() }), h('button', { class: 'tbb', html: I.U.open + 'Open', onclick: openImg }), h('button', { class: 'tbb', html: I.U.newfile + 'New', onclick: async () => { if (!dirty || await confirmBox('Start a new picture?', 'Unsaved changes will be lost.', win.body)) { snap(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); path = null; dirty = false; title(); } } }),
        h('div', { class: 'sep' }), h('button', { class: 'tbb', html: I.U.undo, onclick: doUndo }), h('button', { class: 'tbb', html: I.U.redo, onclick: doRedo }), h('div', { class: 'sep' }),
        ...tools.map(([id, ic, n]) => tbtns[id] = h('button', { class: 'tbb', title: n, html: ic, onclick: () => setTool(id) })),
        h('div', { class: 'sep' }), h('span', { class: 'small muted', text: 'Size' }), sizeR, h('div', { class: 'sep' }), swatch, pal);
      const sb = h('div', { class: 'status-bar' });
      win.body.append(tb, stage, sb);
      function setTool(t) { tool = t; Object.entries(tbtns).forEach(([k, b]) => b.classList.toggle('on', k === t)); }
      function setColor(c) { color = c; swatch.value = c; }
      setTool('brush');
      const title = () => WM.setTitle(win, (dirty ? '• ' : '') + (path ? baseName(path) : 'Untitled.png') + ' — TriPaint');
      const pos = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height }; };
      let drawing = false, start = null, last = null;
      canvas.addEventListener('mousedown', async e => {
        const p = pos(e); start = last = p;
        if (tool === 'fill') { snap(); flood(Math.round(p.x), Math.round(p.y), color); title(); return; }
        if (tool === 'text') { const t = await promptBox('Text', '', win.body); if (t) { snap(); ctx.fillStyle = color; ctx.font = `${Math.max(12, size * 4)}px Inter, sans-serif`; ctx.fillText(t, p.x, p.y); title(); } return; }
        snap(); drawing = true;
        if (tool === 'brush' || tool === 'eraser') { ctx.beginPath(); ctx.arc(p.x, p.y, size / 2, 0, 7); ctx.fillStyle = tool === 'eraser' ? '#fff' : color; ctx.fill(); }
      });
      addEventListener('mousemove', e => {
        if (!win.el.isConnected) return; const p = pos(e); sb.textContent = `${Math.round(p.x)}, ${Math.round(p.y)} px   ·   ${canvas.width} × ${canvas.height}`;
        if (!drawing) return;
        if (tool === 'brush' || tool === 'eraser') { ctx.strokeStyle = tool === 'eraser' ? '#fff' : color; ctx.lineWidth = size; ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; }
        else { octx.clearRect(0, 0, overlay.width, overlay.height); shape(octx, start, p); }
      });
      addEventListener('mouseup', e => { if (!drawing) return; drawing = false; if (['line', 'rect', 'circle'].includes(tool)) { octx.clearRect(0, 0, overlay.width, overlay.height); shape(ctx, start, pos(e)); } title(); });
      function shape(c, a, b) { c.strokeStyle = color; c.lineWidth = size; c.beginPath(); if (tool === 'line') { c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); } else if (tool === 'rect') c.rect(a.x, a.y, b.x - a.x, b.y - a.y); else c.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, 7); c.stroke(); }
      function flood(x, y, hex) {
        const img = ctx.getImageData(0, 0, canvas.width, canvas.height), d = img.data, W = canvas.width, H = canvas.height;
        const i0 = (y * W + x) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]]; const n = parseInt(hex.slice(1), 16), nc = [n >> 16 & 255, n >> 8 & 255, n & 255, 255];
        if (t.every((v, i) => Math.abs(v - nc[i]) < 4)) return;
        const match = i => Math.abs(d[i] - t[0]) < 40 && Math.abs(d[i + 1] - t[1]) < 40 && Math.abs(d[i + 2] - t[2]) < 40 && Math.abs(d[i + 3] - t[3]) < 40;
        const stack = [[x, y]];
        while (stack.length) { let [cx, cy] = stack.pop(); let i = (cy * W + cx) * 4; while (cy >= 0 && match(i)) { cy--; i -= W * 4; } cy++; i += W * 4; let l = false, r = false;
          while (cy < H && match(i)) { d[i] = nc[0]; d[i + 1] = nc[1]; d[i + 2] = nc[2]; d[i + 3] = 255;
            if (cx > 0) { if (match(i - 4)) { if (!l) { stack.push([cx - 1, cy]); l = true; } } else l = false; }
            if (cx < W - 1) { if (match(i + 4)) { if (!r) { stack.push([cx + 1, cy]); r = true; } } else r = false; }
            cy++; i += W * 4; } }
        ctx.putImageData(img, 0, 0);
      }
      function doUndo() { if (!undo.length) return; redo.push(ctx.getImageData(0, 0, canvas.width, canvas.height)); ctx.putImageData(undo.pop(), 0, 0); }
      function doRedo() { if (!redo.length) return; undo.push(ctx.getImageData(0, 0, canvas.width, canvas.height)); ctx.putImageData(redo.pop(), 0, 0); }
      async function save(as) {
        if (!path || as) { const p = await filePicker({ mode: 'save', name: 'Drawing.png', host: win.body, start: `/Users/${me()}/Pictures` }); if (!p) return; path = /\.png$/i.test(p) ? p : p + '.png'; }
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png')); await API.write(path, blob); dirty = false; title(); Bus.emit('fs:changed', parentPath(path));
        Notify.push({ app: 'TriPaint', icon: I.A.paint(), title: 'Saved', body: baseName(path), silent: true, timeout: 2500 });
      }
      async function openImg(p) {
        p = typeof p === 'string' ? p : await filePicker({ host: win.body, start: `/Users/${me()}/Pictures`, filter: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] }); if (!p) return;
        const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = () => { snap(); canvas.width = overlay.width = img.width; canvas.height = overlay.height = img.height; ctx.drawImage(img, 0, 0); ctx.lineCap = ctx.lineJoin = 'round'; path = p; dirty = false; title(); }; img.src = API.url(p);
      }
      win.el.tabIndex = -1; win.el.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'z') { e.preventDefault(); doUndo(); } if (e.ctrlKey && e.key === 'y') { e.preventDefault(); doRedo(); } if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(e.shiftKey); } });
      if (path) openImg(path); title();
    }
  });

  // ============================ CLOCK ============================
  const alarms = { list: [], loaded: false };
  async function loadAlarms() { if (!me()) return; alarms.list = await API.readJSON(`/Users/${me()}/.tri/alarms.json`, []); alarms.loaded = true; }
  const saveAlarms = () => API.writeJSON(`/Users/${me()}/.tri/alarms.json`, alarms.list);
  setInterval(async () => {
    if (!me()) return; if (!alarms.loaded) await loadAlarms();
    const d = new Date(); const hm = d.toTimeString().slice(0, 5);
    if (d.getSeconds() < 2) alarms.list.forEach(a => { if (a.on && a.time === hm && a.last !== d.toDateString()) { a.last = d.toDateString(); saveAlarms(); Tri.sound('startup'); Notify.push({ app: 'Clock', icon: I.A.clock(), title: '⏰ ' + (a.label || 'Alarm'), body: a.time, timeout: 30000, actions: [{ label: 'Dismiss', primary: true, run: () => {} }] }); } });
  }, 1000);
  Bus.on('settings', () => { if (alarms.user !== me()) { alarms.user = me(); alarms.loaded = false; } });
  Apps.register('clock', {
    name: 'Clock', keywords: 'clock alarm timer stopwatch world', icon: () => I.A.clock(), width: 760, height: 560, single: true,
    launch(win) {
      let tab = 'alarm'; const nav = h('div', { class: 'sidenav', style: { width: '200px' } }); const main = h('div', { style: { flex: 1, overflowY: 'auto', padding: '22px 30px' } });
      win.body.append(h('div', { class: 'split' }, nav, main));
      [['alarm', 'Alarm', I.U.alarm], ['timer', 'Timer', I.U.timer], ['stopwatch', 'Stopwatch', I.U.stopwatch], ['world', 'World clock', I.U.globe]].forEach(([id, n, ic]) => { const e = h('div', { class: 'navi', html: ic + n, onclick: () => { tab = id; draw(); } }); e.dataset.id = id; nav.append(e); });
      let sw = { start: 0, acc: 0, run: false, laps: [] }, tm = { left: 300, total: 300, run: false, end: 0 }, iv;
      const big = t => h('div', { style: { fontSize: '64px', fontWeight: 600, textAlign: 'center', fontVariantNumeric: 'tabular-nums', margin: '30px 0' }, text: t });
      const f2 = n => String(Math.floor(n)).padStart(2, '0');
      async function draw() {
        clearInterval(iv); $$('.navi', nav).forEach(n => n.classList.toggle('on', n.dataset.id === tab)); main.innerHTML = '';
        if (tab === 'alarm') {
          if (!alarms.loaded) await loadAlarms();
          main.append(h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, h('h2', { class: 'pgtitle', style: { margin: 0, fontSize: '24px' }, text: 'Alarms' }), h('button', { class: 'btn primary', html: I.U.plus + 'Add alarm', onclick: async () => { const t = await Tri.dialog({ title: 'Alarm time', input: true, type: 'time', value: '07:00', host: win.body }); if (!t) return; const l = await promptBox('Alarm name', 'Alarm', win.body); alarms.list.push({ time: t, label: l || 'Alarm', on: true }); saveAlarms(); draw(); } })));
          if (!alarms.list.length) main.append(h('div', { class: 'empty', text: 'No alarms. Alarms ring while TrimangeesOS Max is running.' }));
          alarms.list.forEach((a, i) => { const t = h('button', { class: 'toggle' + (a.on ? ' on' : ''), onclick: () => { a.on = !a.on; t.classList.toggle('on'); saveAlarms(); } });
            main.append(h('div', { class: 'set-row', style: { marginTop: '10px' } }, h('div', { class: 'sr-t' }, h('div', { style: { fontSize: '30px', fontWeight: 600 }, text: a.time }), h('small', { text: a.label })), t, h('button', { class: 'iconbtn', html: I.U.trash, onclick: () => { alarms.list.splice(i, 1); saveAlarms(); draw(); } }))); });
        } else if (tab === 'stopwatch') {
          const el = big('00:00.00'); const lapEl = h('div');
          const upd = () => { const t = sw.acc + (sw.run ? Date.now() - sw.start : 0); el.textContent = `${f2(t / 60000)}:${f2(t / 1000 % 60)}.${f2(t / 10 % 100)}`; };
          const startB = h('button', { class: 'btn primary', style: { width: '120px' }, text: sw.run ? 'Pause' : 'Start', onclick: () => { if (sw.run) { sw.acc += Date.now() - sw.start; sw.run = false; } else { sw.start = Date.now(); sw.run = true; } startB.textContent = sw.run ? 'Pause' : 'Start'; } });
          main.append(h('h2', { class: 'pgtitle', style: { fontSize: '24px' }, text: 'Stopwatch' }), el, h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center' } }, startB,
            h('button', { class: 'btn', style: { width: '120px' }, text: 'Lap', onclick: () => { sw.laps.unshift(el.textContent); drawLaps(); } }), h('button', { class: 'btn', style: { width: '120px' }, text: 'Reset', onclick: () => { sw = { start: 0, acc: 0, run: false, laps: [] }; startB.textContent = 'Start'; upd(); drawLaps(); } })), lapEl);
          const drawLaps = () => { lapEl.innerHTML = ''; sw.laps.forEach((l, i) => lapEl.append(h('div', { class: 'set-row', style: { minHeight: '40px', marginTop: '6px' } }, h('span', { class: 'sr-t', text: 'Lap ' + (sw.laps.length - i) }), h('b', { text: l })))); };
          drawLaps(); upd(); iv = setInterval(upd, 31);
        } else if (tab === 'timer') {
          const el = big('05:00'); const ring = h('div', { class: 'bar', style: { height: '8px', maxWidth: '420px', margin: '0 auto 24px' } }, h('i', { style: { width: '100%' } }));
          const upd = () => { if (tm.run) { tm.left = Math.max(0, (tm.end - Date.now()) / 1000); if (tm.left <= 0) { tm.run = false; Tri.sound('startup'); Notify.push({ app: 'Clock', icon: I.A.clock(), title: '⏱ Timer done', timeout: 20000 }); startB.textContent = 'Start'; } } el.textContent = `${tm.left >= 3600 ? f2(tm.left / 3600) + ':' : ''}${f2(tm.left / 60 % 60)}:${f2(Math.ceil(tm.left) % 60 === 0 && tm.left % 1 ? 0 : tm.left % 60)}`; ring.firstChild.style.width = (tm.left / tm.total * 100) + '%'; };
          const startB = h('button', { class: 'btn primary', style: { width: '120px' }, text: tm.run ? 'Pause' : 'Start', onclick: () => { if (tm.run) { tm.run = false; } else { if (tm.left <= 0) tm.left = tm.total; tm.end = Date.now() + tm.left * 1000; tm.run = true; } startB.textContent = tm.run ? 'Pause' : 'Start'; } });
          const presets = h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '18px' } }, [1, 3, 5, 10, 15, 25, 30, 60].map(m => h('button', { class: 'btn', text: m + ' min', onclick: () => { tm = { left: m * 60, total: m * 60, run: false }; startB.textContent = 'Start'; upd(); } })));
          main.append(h('h2', { class: 'pgtitle', style: { fontSize: '24px' }, text: 'Timer' }), el, ring, h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center' } }, startB, h('button', { class: 'btn', style: { width: '120px' }, text: 'Reset', onclick: () => { tm.left = tm.total; tm.run = false; startB.textContent = 'Start'; upd(); } })), presets);
          upd(); iv = setInterval(upd, 200);
        } else {
          main.append(h('h2', { class: 'pgtitle', style: { fontSize: '24px' }, text: 'World clock' }));
          const zones = [['Bengaluru', 'Asia/Kolkata'], ['London', 'Europe/London'], ['New York', 'America/New_York'], ['San Francisco', 'America/Los_Angeles'], ['Tokyo', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney'], ['Dubai', 'Asia/Dubai'], ['UTC', 'UTC']];
          const box = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: '10px' } }); main.append(box);
          const upd = () => { box.innerHTML = ''; zones.forEach(([n, z]) => { const t = new Date().toLocaleTimeString([], { timeZone: z, hour: '2-digit', minute: '2-digit' }); const dd = new Date().toLocaleDateString([], { timeZone: z, weekday: 'short', day: 'numeric', month: 'short' }); box.append(h('div', { class: 'card', style: { padding: '16px' } }, h('div', { class: 'muted small', text: n }), h('div', { style: { fontSize: '30px', fontWeight: 600 }, text: t }), h('div', { class: 'small muted', text: dd }))); }); };
          upd(); iv = setInterval(upd, 15000);
        }
      }
      draw = Tri.serial(draw);
      win.onclose = () => clearInterval(iv);
      draw();
    }
  });

  // ============================ CALENDAR ============================
  Apps.register('calendar', {
    name: 'Calendar', keywords: 'calendar events dates schedule', icon: () => I.A.calendar(), width: 980, height: 660, single: true,
    launch(win, args) {
      const file = () => `/Users/${me()}/.tri/calendar.json`;
      let ev = {}, month = new Date(), selected = args.date || new Date().toISOString().slice(0, 10);
      month = new Date(selected); month.setDate(1);
      const head = h('div', { class: 'toolbar', style: { padding: '10px 16px' } });
      const grid = h('div', { style: { flex: 1, display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gridTemplateRows: 'auto repeat(6, 1fr)', gap: '1px', background: 'var(--border)', minHeight: 0 } });
      const side = h('div', { style: { width: '280px', borderLeft: '1px solid var(--border)', padding: '18px', overflowY: 'auto', flex: 'none' } });
      win.body.append(head, h('div', { class: 'split' }, h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column' } }, grid), side));
      win.onargs = a => { if (a.date) { selected = a.date; month = new Date(a.date); month.setDate(1); draw(); } };
      const save = () => API.writeJSON(file(), ev);
      function draw() {
        head.innerHTML = '';
        head.append(h('b', { style: { fontSize: '20px', minWidth: '220px' }, text: month.toLocaleDateString([], { month: 'long', year: 'numeric' }) }), h('button', { class: 'iconbtn', html: I.U.chevL, onclick: () => { month.setMonth(month.getMonth() - 1); draw(); } }), h('button', { class: 'iconbtn', html: I.U.chevR, onclick: () => { month.setMonth(month.getMonth() + 1); draw(); } }),
          h('button', { class: 'btn', text: 'Today', onclick: () => { month = new Date(); month.setDate(1); selected = new Date().toISOString().slice(0, 10); draw(); } }), h('div', { style: { flex: 1 } }), h('button', { class: 'btn primary', html: I.U.plus + 'New event', onclick: addEvent }));
        grid.innerHTML = '';
        ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(d => grid.append(h('div', { style: { background: 'var(--win-content)', padding: '8px 10px', fontSize: '12px', color: 'var(--text-2)' }, text: d })));
        const start = new Date(month); start.setDate(1 - ((month.getDay() + 6) % 7)); const todayK = new Date().toISOString().slice(0, 10);
        for (let i = 0; i < 42; i++) {
          const d = new Date(start); d.setDate(start.getDate() + i); const k = d.toISOString().slice(0, 10);
          const cell = h('div', { style: { background: k === selected ? 'var(--accent-soft)' : 'var(--win-content)', padding: '6px 8px', overflow: 'hidden', cursor: 'default', opacity: d.getMonth() === month.getMonth() ? 1 : .45 }, onclick: () => { selected = k; draw(); }, ondblclick: addEvent },
            h('div', { style: { width: '26px', height: '26px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: k === todayK ? 700 : 400, background: k === todayK ? 'var(--accent)' : '', color: k === todayK ? '#1a0d00' : '' }, text: d.getDate() }));
          (ev[k] || []).slice(0, 3).forEach(e => cell.append(h('div', { style: { fontSize: '11px', background: e.color || 'var(--accent)', color: '#1a0d00', borderRadius: '4px', padding: '1px 6px', marginTop: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, text: (e.time ? e.time + ' ' : '') + e.title })));
          if ((ev[k] || []).length > 3) cell.append(h('div', { class: 'small muted', text: `+${ev[k].length - 3} more` }));
          grid.append(cell);
        }
        side.innerHTML = '';
        side.append(h('div', { style: { fontSize: '18px', fontWeight: 600 }, text: new Date(selected + 'T12:00').toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) }));
        const list = ev[selected] || [];
        if (!list.length) side.append(h('div', { class: 'muted small', style: { marginTop: '10px' }, text: 'No events. Double-click a day to add one.' }));
        list.forEach((e, i) => side.append(h('div', { class: 'card', style: { padding: '10px 12px', marginTop: '10px', borderLeft: `4px solid ${e.color || 'var(--accent)'}` } }, h('b', { text: e.title }), h('div', { class: 'small muted', text: (e.remind > 0 ? '⏰ ' : '') + e.time || 'All day' }),
          h('button', { class: 'tbb', style: { marginTop: '4px' }, html: I.U.trash + 'Delete', onclick: () => { list.splice(i, 1); if (!list.length) delete ev[selected]; save(); draw(); } }))));
      }
      async function addEvent() {
        const t = await promptBox('New event on ' + selected, '', win.body, 'What\'s happening?'); if (!t) return;
        const time = await Tri.dialog({ title: 'Time (optional)', input: true, type: 'time', host: win.body, buttons: [{ label: 'Add', primary: true, value: true }, { label: 'All day', value: '' }] });
        const colors = ['#ff8a3d', '#3d9bff', '#36c98e', '#9b6bff', '#ff5f6d', '#ffd23d'];
        let remind = null;
        if (time) remind = await Tri.dialog({ title: 'Remind me', host: win.body, body: h('div', { class: 'muted', text: 'When should TrimangeesOS Max remind you?' }), buttons: [{ label: 'At the time', primary: true, value: 0 }, { label: '10 min before', value: 10 }, { label: '1 hour before', value: 60 }, { label: '1 day before', value: 1440 }, { label: 'No reminder', value: -1 }] });
        (ev[selected] = ev[selected] || []).push({ title: t, time: time || '', remind: remind == null ? (time ? 0 : -1) : remind, color: colors[Math.floor(Math.random() * colors.length)] });
        ev[selected].sort((a, b) => (a.time || '').localeCompare(b.time || '')); save(); draw();
      }
      API.readJSON(file(), {}).then(d => { ev = d; draw(); });
    }
  });
  // event reminders
  setInterval(async () => {
    if (!me() || new Date().getSeconds() > 1) return;
    const ev = await API.readJSON(`/Users/${me()}/.tri/calendar.json`, {}); const k = new Date().toISOString().slice(0, 10); const hm = new Date().toTimeString().slice(0, 5);
    const now = new Date(); now.setSeconds(0, 0);
    for (const [day, list] of Object.entries(ev)) for (const e of list) {
      if (!e.time || e.remind === -1) continue; const at = new Date(day + 'T' + e.time); const before = e.remind || 0;
      if (at.getTime() - before * 60000 !== now.getTime()) continue;
      const when = before === 0 ? 'Starting now' : before === 10 ? 'In 10 minutes' : before === 60 ? 'In 1 hour' : 'Tomorrow';
      Notify.push({ app: 'Calendar', icon: I.A.calendar(), title: e.title, body: `${when} · ${e.time}`, timeout: 20000, actions: [{ label: 'Open calendar', primary: true, run: () => Apps.open('calendar', { date: day }) }] });
    }
    void k; void hm;
  }, 1000);

  // ============================ WEATHER ============================
  Apps.register('weather', {
    name: 'Weather', keywords: 'weather forecast rain storm temperature', icon: () => I.A.weather(), width: 980, height: 680, single: true, contentBg: false,
    launch(win) {
      const main = h('div', { style: { flex: 1, overflowY: 'auto', padding: '26px 32px', background: 'linear-gradient(170deg, rgba(40,90,190,.55), rgba(20,24,40,.6) 60%), var(--win-content)' } }); win.body.append(main);
      async function draw() {
        let w = TriWeather.get(); if (!w) { main.innerHTML = '<div class="empty">Loading weather… (needs internet)</div>'; await TriWeather.load(); w = TriWeather.get(); }
        if (!w) { main.innerHTML = '<div class="empty">Couldn\'t reach the weather service. Check the internet connection.</div>'; return; }
        main.innerHTML = '';
        const c = w.current, d = w.daily, hr = w.hourly; const city = Settings.get('city');
        main.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '30px', color: '#fff' } }, h('div', { html: I.weatherFor(c.weather_code, c.is_day), style: { width: '130px' } }),
          h('div', {}, h('div', { style: { fontSize: '15px', opacity: .85 }, text: city.name }), h('div', { style: { fontSize: '84px', fontWeight: 600, lineHeight: 1 }, text: Math.round(c.temperature_2m) + '°' }), h('div', { style: { fontSize: '18px' }, text: I.weatherText(c.weather_code) + ` · Feels like ${Math.round(c.apparent_temperature)}°` })),
          h('div', { style: { marginLeft: 'auto', display: 'grid', gridTemplateColumns: 'auto auto', gap: '6px 20px', fontSize: '13px' } }, ...[['Humidity', c.relative_humidity_2m + '%'], ['Wind', Math.round(c.wind_speed_10m) + ' km/h'], ['Rain now', c.precipitation + ' mm'], ['UV max', d.uv_index_max[0]], ['Sunrise', d.sunrise[0].slice(11)], ['Sunset', d.sunset[0].slice(11)]].flatMap(([k, v]) => [h('span', { style: { opacity: .75 }, text: k }), h('b', { text: v })]))));
        // hourly
        const nowI = Math.max(0, hr.time.findIndex(t => new Date(t) >= new Date(Date.now() - 3600e3)));
        const hrs = h('div', { style: { display: 'flex', gap: '6px', overflowX: 'auto', margin: '26px 0', padding: '14px', background: 'rgba(0,0,0,.22)', borderRadius: '12px', color: '#fff' } });
        for (let i = nowI; i < nowI + 24 && i < hr.time.length; i++) hrs.append(h('div', { style: { minWidth: '64px', textAlign: 'center', fontSize: '12px' }, html: `<div style="opacity:.8">${i === nowI ? 'Now' : hr.time[i].slice(11, 16)}</div><div style="width:34px;margin:6px auto">${I.weatherFor(hr.weather_code[i], +hr.time[i].slice(11, 13) > 6 && +hr.time[i].slice(11, 13) < 19)}</div><b>${Math.round(hr.temperature_2m[i])}°</b><div style="opacity:.75;color:#9cd2ff">${hr.precipitation_probability[i] ?? 0}%</div>` }));
        main.append(hrs);
        // temperature chart
        const temps = hr.temperature_2m.slice(nowI, nowI + 48); const mn = Math.min(...temps) - 1, mx = Math.max(...temps) + 1; const W = 900, H = 120;
        const pts = temps.map((t, i) => `${i / (temps.length - 1) * W},${H - (t - mn) / (mx - mn) * H}`).join(' ');
        main.append(h('div', { style: { background: 'rgba(0,0,0,.22)', borderRadius: '12px', padding: '14px', color: '#fff', marginBottom: '26px' }, html: `<div style="font-size:12px;opacity:.8;margin-bottom:6px">Next 48 hours · ${Math.round(mn + 1)}° to ${Math.round(mx - 1)}°</div><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:120px"><defs><linearGradient id="wt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb36b" stop-opacity=".55"/><stop offset="1" stop-color="#ffb36b" stop-opacity="0"/></linearGradient></defs><polygon points="0,${H} ${pts} ${W},${H}" fill="url(#wt)"/><polyline points="${pts}" fill="none" stroke="#ffb36b" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>` }));
        // 7 days
        const days = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', color: '#fff' } });
        d.time.forEach((t, i) => days.append(h('div', { style: { background: 'rgba(0,0,0,.22)', borderRadius: '12px', padding: '14px 8px', textAlign: 'center' }, html: `<b>${i ? new Date(t).toLocaleDateString([], { weekday: 'short' }) : 'Today'}</b><div style="width:46px;margin:8px auto">${I.weatherFor(d.weather_code[i])}</div><div style="font-size:18px;font-weight:600">${Math.round(d.temperature_2m_max[i])}°</div><div style="opacity:.7">${Math.round(d.temperature_2m_min[i])}°</div><div style="font-size:12px;color:#9cd2ff;margin-top:4px">💧 ${d.precipitation_probability_max[i] ?? 0}%</div><div style="font-size:11px;opacity:.75;margin-top:4px">${I.weatherText(d.weather_code[i])}</div>` })));
        main.append(days);
        if (w.offline) main.prepend(h('div', { class: 'small', style: { background: 'rgba(0,0,0,.3)', padding: '8px 12px', borderRadius: '8px', marginBottom: '12px' }, text: `📴 Offline — showing the forecast saved ${new Date(w.offline).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}.` }));
        if (window.TriSky) main.append(TriSky.cards(w));
        main.append(h('div', { style: { marginTop: '18px', display: 'flex', gap: '8px' } }, h('button', { class: 'btn', html: I.U.refresh + 'Refresh', onclick: async () => { await TriWeather.load(); draw(); } }), h('button', { class: 'btn', html: I.U.globe + 'Change city', onclick: () => Apps.open('settings', { page: 'time' }) }), h('button', { class: 'btn', html: I.A.browser() + 'Live radar (Zoom Earth)', onclick: () => Apps.open('browser', { url: 'https://zoom.earth' }) })),
          h('div', { class: 'small', style: { color: 'rgba(255,255,255,.6)', marginTop: '10px' }, text: 'Weather data: Open-Meteo' }));
      }
      draw(); const off = Bus.on('weather', () => win.el.isConnected && draw()); win.onclose = off;
    }
  });

  // ============================ TRIKEEP ============================
  Apps.register('keep', {
    name: 'TriKeep', keywords: 'sticky notes keep memo', icon: () => I.A.keep(), width: 860, height: 600, single: true,
    launch(win) {
      const file = () => `/Users/${me()}/.tri/keep.json`; let notes = [];
      const COL = ['#ffe27a', '#ffb3c7', '#b3e6ff', '#c2f5c9', '#e2ccff', '#ffd2a6'];
      const search = h('input', { class: 'input', placeholder: 'Search notes', style: { width: '260px' }, oninput: () => draw() });
      const grid = h('div', { style: { flex: 1, overflowY: 'auto', padding: '16px', columnWidth: '220px', columnGap: '14px' } });
      win.body.append(h('div', { class: 'toolbar', style: { padding: '10px 14px' } }, h('button', { class: 'btn primary', html: I.U.plus + 'New note', onclick: () => { notes.unshift({ id: Date.now(), text: '', color: COL[notes.length % COL.length], t: Date.now() }); save(); draw(true); } }), h('div', { style: { flex: 1 } }), search), grid);
      const save = Tri.debounce(() => API.writeJSON(file(), notes).then(() => Bus.emit('keep:changed', 'keep')), 300);
      function draw(focusFirst) {
        grid.innerHTML = ''; const q = search.value.toLowerCase();
        const shown = notes.filter(n => !q || n.text.toLowerCase().includes(q)).sort((a, b) => (b.pin | 0) - (a.pin | 0));
        if (!shown.length) grid.append(h('div', { class: 'empty', text: q ? 'No notes match.' : 'No notes yet — click "New note".' }));
        shown.forEach((n, i) => {
          const ta = h('textarea', { spellcheck: false, value: n.text, placeholder: 'Take a note…', style: { width: '100%', minHeight: '110px', border: 0, background: 'transparent', resize: 'vertical', outline: 'none', color: '#2a2200', font: '14px/1.5 Inter, sans-serif' } });
          ta.value = n.text; ta.oninput = () => { n.text = ta.value; n.t = Date.now(); save(); };
          const card = h('div', { style: { breakInside: 'avoid', background: n.color, borderRadius: '10px', padding: '10px 12px 6px', marginBottom: '14px', boxShadow: '0 4px 14px rgba(0,0,0,.25)', color: '#2a2200' } }, ta,
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '4px' } }, COL.map(c => h('button', { style: { width: '14px', height: '14px', borderRadius: '50%', border: '1px solid rgba(0,0,0,.25)', background: c, cursor: 'pointer' }, onclick: () => { n.color = c; save(); draw(); } })),
              h('span', { style: { flex: 1 } }), h('button', { class: 'iconbtn', style: { width: '26px', height: '26px', color: '#2a2200', opacity: n.desk ? 1 : .45 }, title: n.desk ? 'Remove from desktop' : 'Show on desktop', text: '🖥️', onclick: () => { n.desk = !n.desk; API.writeJSON(file(), notes).then(() => Bus.emit('keep:changed', 'keep')); draw(); } }), h('button', { class: 'iconbtn', style: { width: '26px', height: '26px', color: n.pin ? '#c0392b' : '#2a2200' }, title: 'Pin', html: I.U.pin, onclick: () => { n.pin = !n.pin; save(); draw(); } }),
              h('button', { class: 'iconbtn', style: { width: '26px', height: '26px', color: '#2a2200' }, html: I.U.trash, onclick: () => { notes = notes.filter(x => x !== n); save(); draw(); } })));
          grid.append(card); if (focusFirst && i === 0) setTimeout(() => ta.focus(), 30);
        });
      }
      API.readJSON(file(), []).then(d => { notes = d; draw(); });
      const offK = Bus.on('keep:changed', src => { if (src !== 'keep' && win.el.isConnected) API.readJSON(file(), []).then(d => { notes = d; draw(); }); }); win.onclose = () => offK();
    }
  });

  // ============================ SNIP (screenshot of the desktop) ============================
  Apps.register('snip', {
    name: 'Snip', keywords: 'screenshot snip capture screen', icon: () => I.A.snip(), width: 520, height: 300,
    launch(win) {
      const m = h('div', { style: { flex: 1, padding: '24px', display: 'flex', flexDirection: 'column', gap: '14px' } },
        h('div', { style: { fontSize: '18px', fontWeight: 600 }, text: 'Snip the screen' }),
        h('div', { class: 'muted', text: isElectron ? 'Captures the whole TrimangeesOS Max screen and saves it to Pictures › Screenshots on your pendrive.' : 'Screen capture works inside the VirtualBox VM. In the web preview, use your computer\'s own screenshot key.' }),
        h('button', { class: 'btn primary', style: { alignSelf: 'flex-start' }, html: I.U.snapL + 'New snip (whole screen)', disabled: !isElectron, onclick: async () => {
          win.el.style.visibility = 'hidden'; await new Promise(r => setTimeout(r, 300));
          try {
            const r = await fetch('http://127.0.0.1:7778/snip', { method: 'POST' });
            if (!r.ok) throw new Error('Capture failed');
            const blob = await r.blob(); const d = new Date();
            const name = `Screenshot ${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 8).replace(/:/g, '.')}.png`;
            const dir = `/Users/${me()}/Pictures/Screenshots`; if (!(await API.exists(dir))) await API.mkdir(dir);
            await API.write(dir + '/' + name, blob); Bus.emit('fs:changed', dir); Tri.sound('notify');
            Notify.push({ app: 'Snip', icon: I.A.snip(), title: 'Screenshot saved', body: 'Pictures › Screenshots', actions: [{ label: 'Open', primary: true, run: () => Apps.open('photos', { path: dir + '/' + name }) }] });
          } catch (e) { Notify.push({ title: 'Snip', body: e.message }); }
          win.el.style.visibility = '';
        } }));
      win.body.append(m);
    }
  });
})();
