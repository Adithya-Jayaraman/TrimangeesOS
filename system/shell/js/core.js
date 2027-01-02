// TrimangeesOS Max — core: helpers, settings, window manager, notifications, menus, dialogs, app registry
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v;
      else if (k === 'style' && typeof v === 'object') { for (const [sk, sv] of Object.entries(v)) { if (sv == null) continue; if (sk.startsWith('--')) e.style.setProperty(sk, sv); else e.style[sk] = sv; } }
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) e.append(kid.nodeType ? kid : document.createTextNode(kid));
    return e;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1073741824).toFixed(2) + ' GB';
  const fmtDate = t => { const d = new Date(t); return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); };
  const ext = n => { const i = n.lastIndexOf('.'); return i > 0 ? n.slice(i + 1).toLowerCase() : ''; };
  const joinPath = (a, b) => (a.replace(/\/$/, '') + '/' + b).replace(/\/+/g, '/');
  const parentPath = p => { const i = p.replace(/\/$/, '').lastIndexOf('/'); return i <= 0 ? '/' : p.slice(0, i); };
  const baseName = p => p.replace(/\/$/, '').split('/').pop();
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  // 2.4: run an async screen-drawing function one at a time. Calls that arrive while it is drawing are
  // merged into one more run with the newest arguments, so a list can never be drawn twice on top of itself.
  const serial = fn => { let running = null, again = false, args = [];
    return function (...a) { args = a; const self = this; if (running) { again = true; return running; }
      running = (async () => { try { do { again = false; await fn.apply(self, args); } while (again); } finally { running = null; } })();
      return running; }; };

  // ---------------- per-user settings, saved on the pendrive ----------------
  const DEFAULTS = {
    theme: 'dark', accent: '#ff8a3d', wallpaper: 'builtin:alpenglow', transparency: true, taskbarAlign: 'center', autohide: false,
    pinned: ['explorer', 'browser', 'store', 'settings', 'notepad', 'terminal', 'photos', 'calc'],
    startPinned: ['explorer', 'browser', 'settings', 'store', 'notepad', 'terminal', 'photos', 'media', 'paint', 'calc', 'clock', 'calendar', 'weather', 'keep', 'taskmgr', 'update', 'snip', 'help'],
    clock24: false, showSeconds: false, nightLight: false, brightness: 100, focus: false, desktopIcons: true, iconPositions: {},
    recent: [], city: { name: 'Whitefield, Bengaluru', lat: 12.9698, lon: 77.7500 }, homepage: 'tri://start', soundOn: true,
    browserBookmarks: [{ t: 'Wikipedia', u: 'https://en.wikipedia.org' }, { t: 'Zoom Earth', u: 'https://zoom.earth' }, { t: 'GitHub', u: 'https://github.com' }, { t: 'Open-Meteo', u: 'https://open-meteo.com' }]
  };
  const Settings = {
    user: null, data: { ...DEFAULTS },
    file() { return `/Users/${this.user}/.tri/settings.json`; },
    async load(user) { this.user = user; const d = await API.readJSON(this.file(), {}); this.data = { ...DEFAULTS, ...d }; return this.data; },
    get(k) { return this.data[k]; },
    set(k, v) { this.data[k] = v; this.save(); Bus.emit('setting:' + k, v); Bus.emit('settings'); },
    save: debounce(function () { if (Settings.user) API.writeJSON(Settings.file(), Settings.data).catch(() => {}); }, 400),
    addRecent(path) { const r = this.data.recent.filter(x => x.path !== path); r.unshift({ path, t: Date.now() }); this.set('recent', r.slice(0, 12)); }
  };

  // tiny event bus
  const Bus = { m: {}, on(e, f) { (this.m[e] = this.m[e] || []).push(f); return () => this.m[e] = this.m[e].filter(x => x !== f); }, emit(e, d) { (this.m[e] || []).forEach(f => { try { f(d); } catch (err) { console.error(err); } }); } };

  // ---------------- sounds (generated, no files needed) ----------------
  let actx;
  function sound(kind) {
    if (!Settings.get('soundOn')) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (kind === 'boot') { // warm rising chord for start-up
        [[196, 0], [294, .08], [392, .2], [494, .34], [587, .5], [784, .7]].forEach(([f, t], i) => {
          const o = actx.createOscillator(), g = actx.createGain(); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.value = f;
          const s0 = actx.currentTime + t; g.gain.setValueAtTime(0, s0); g.gain.linearRampToValueAtTime(i < 2 ? .07 : .06, s0 + .25); g.gain.exponentialRampToValueAtTime(.0001, s0 + 2.6);
          o.connect(g).connect(actx.destination); o.start(s0); o.stop(s0 + 2.7);
        });
        return;
      }
      const notes = { notify: [[880, 0], [1318, .09]], startup: [[392, 0], [523, .14], [659, .28], [988, .44]], error: [[220, 0], [196, .12]], lock: [[660, 0], [440, .1]], logon: [[523, 0], [784, .12]] }[kind] || [[700, 0]];
      // 2.9: sound schemes (Settings → Themes → Sounds)
      const sc = { classic: [1, 'sine', 1], soft: [.75, 'triangle', .75], chime: [1.5, 'sine', 1], retro: [1, 'square', .3], low: [.5, 'sine', 1.2] }[Settings.get('soundScheme') || 'classic'] || [1, 'sine', 1];
      if (Settings.get('soundScheme') === 'quiet' && kind === 'notify') return;
      notes.forEach(([f, t]) => {
        const o = actx.createOscillator(), g = actx.createGain(); o.type = sc[1]; o.frequency.value = f * sc[0];
        g.gain.setValueAtTime(0, actx.currentTime + t); g.gain.linearRampToValueAtTime(.12 * sc[2], actx.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + t + (kind === 'startup' ? .9 : .4));
        o.connect(g).connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + 1);
      });
    } catch {}
  }

  // 2.4: keep a short log of errors in /Users/<you>/.tri/errors.log, for fixing problems later
  const errBuf = [];
  const flushErr = debounce(() => { if (!Settings.user || !errBuf.length || !window.API || API.demo) return; const lines = errBuf.splice(0).join('\n') + '\n';
    const f = `/Users/${Settings.user}/.tri/errors.log`; API.readText(f).catch(() => '').then(old => API.write(f, (old + lines).slice(-60000))).catch(() => {}); }, 3000);
  function logError(msg) { errBuf.push(new Date().toISOString() + ' ' + String(msg).slice(0, 1500)); flushErr(); }
  window.addEventListener('error', e => { if (e.message && !/ResizeObserver loop/.test(e.message)) logError((e.error && e.error.stack) || e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
  window.addEventListener('unhandledrejection', e => { const r = e.reason; if (r && /Failed to fetch|NetworkError|AbortError|Load failed/.test(String(r.message || r))) return; logError('promise: ' + ((r && r.stack) || r)); });

  // ---------------- notifications ----------------
  const Notify = {
    list: [],
    push({ app = 'TrimangeesOS', icon, title, body = '', actions = [], silent = false, timeout = 6000 }) {
      // 2.4: the same notification twice within a minute is shown once (it used to stack up duplicates)
      const dupe = this.list.find(x => x.title === title && x.body === body && x.app === app && Date.now() - x.t < 60000);
      if (dupe) return dupe;
      const n = { id: Math.random().toString(36).slice(2), app, icon: icon || Icons.A.logo(), title, body, t: Date.now() };
      this.list.unshift(n); Bus.emit('notify', n);
      if (Settings.get('focus')) return n;
      if (!silent) sound('notify');
      const t = h('div', { class: 'toast' },
        h('div', { class: 'nh', html: n.icon + `<span>${esc(app)}</span>` }), h('b', { text: title }), body ? h('div', { class: 'muted', text: body }) : null,
        actions.length ? h('div', { class: 'acts' }, actions.map(a => h('button', { class: 'btn' + (a.primary ? ' primary' : ''), text: a.label, onclick: e => { e.stopPropagation(); a.run(); close(); } }))) : null,
        h('button', { class: 'iconbtn x', style: { position: 'absolute', top: '8px', right: '8px', width: '26px', height: '26px' }, html: Icons.U.x, onclick: e => { e.stopPropagation(); close(); } }));
      const close = () => { t.classList.add('out'); setTimeout(() => t.remove(), 250); };
      $('#toasts').append(t); if (timeout) setTimeout(close, timeout + actions.length * 4000);
      return n;
    },
    remove(id) { this.list = this.list.filter(n => n.id !== id); Bus.emit('notify'); },
    clear() { this.list = []; Bus.emit('notify'); }
  };

  // ---------------- context menu ----------------
  let ctxEl = null;
  function closeMenu() { if (ctxEl) { ctxEl.remove(); ctxEl = null; } }
  function menu(x, y, items, iconRow) {
    closeMenu();
    const m = h('div', { class: 'ctx' });
    if (iconRow) m.append(h('div', { class: 'iconrow' }, iconRow.map(i => h('button', { class: 'iconbtn', title: i.label, html: i.icon, onclick: () => { closeMenu(); i.run(); } }))));
    for (const it of items) {
      if (!it) continue;
      if (it === '-') { m.append(h('div', { class: 'sep' })); continue; }
      const row = h('div', { class: 'mi' + (it.disabled ? ' dis' : '') }, it.icon ? h('span', { html: it.icon }) : h('span', { class: 'nosvg' }), h('span', { text: it.label }), it.key ? h('span', { class: 'k', text: it.key }) : it.sub ? h('span', { class: 'k', html: Icons.U.chevR }) : null);
      if (it.sub) row.addEventListener('mouseenter', () => {
        $$('.ctx.subm').forEach(s => s.remove());
        const r = row.getBoundingClientRect(); const s = h('div', { class: 'ctx subm' });
        it.sub.forEach(si => si === '-' ? s.append(h('div', { class: 'sep' })) : s.append(h('div', { class: 'mi', onclick: () => { closeMenu(); $$('.ctx.subm').forEach(x => x.remove()); si.run(); } }, si.icon ? h('span', { html: si.icon }) : h('span', { class: 'nosvg' }), h('span', { text: si.label }), si.checked ? h('span', { class: 'k', html: Icons.U.check }) : null)));
        document.body.append(s); const sw = s.offsetWidth;
        s.style.left = (r.right + sw > innerWidth ? r.left - sw : r.right) + 'px'; s.style.top = Math.min(r.top - 4, innerHeight - s.offsetHeight - 8) + 'px';
      });
      else row.addEventListener('mouseenter', () => $$('.ctx.subm').forEach(s => s.remove()));
      if (it.run) row.addEventListener('click', () => { closeMenu(); $$('.ctx.subm').forEach(s => s.remove()); it.run(); });
      m.append(row);
    }
    document.body.append(m); ctxEl = m;
    m.style.left = Math.min(x, innerWidth - m.offsetWidth - 6) + 'px'; m.style.top = Math.min(y, innerHeight - m.offsetHeight - 6) + 'px';
  }
  document.addEventListener('mousedown', e => { if (ctxEl && !e.target.closest('.ctx')) { closeMenu(); $$('.ctx.subm').forEach(s => s.remove()); } }, true);

  // ---------------- dialogs (inside a window, or system-wide) ----------------
  function dialog({ title, body, input, value = '', buttons = [{ label: 'OK', primary: true, value: true }, { label: 'Cancel', value: null }], host, type }) {
    return new Promise(res => {
      const back = h('div', { class: host ? 'dialog-back' : 'sys-dialog-back' });
      const inp = input ? h('input', { class: 'input', style: { width: '100%', marginTop: '12px' }, value, type: type || 'text' }) : null;
      const done = v => { back.remove(); res(v); };
      const d = h('div', { class: 'dialog' }, h('div', { class: 'dbody' }, h('h3', { text: title }), body ? (body.nodeType ? body : h('div', { class: 'muted', html: body })) : null, inp),
        h('div', { class: 'dfoot' }, buttons.map(b => h('button', { class: 'btn' + (b.primary ? ' primary' : '') + (b.danger ? ' danger' : ''), text: b.label, onclick: () => done(b.value === true && inp ? inp.value : b.value) }))));
      back.append(d); (host || document.body).append(back);
      if (inp) { inp.focus(); const dot = value.lastIndexOf('.'); inp.setSelectionRange(0, dot > 0 ? dot : value.length); inp.addEventListener('keydown', e => { if (e.key === 'Enter') done(inp.value); if (e.key === 'Escape') done(null); }); }
      back.addEventListener('keydown', e => { if (e.key === 'Escape') done(null); });
    });
  }
  const confirmBox = (title, body, host, okLabel = 'Yes') => dialog({ title, body, host, buttons: [{ label: okLabel, primary: true, value: true }, { label: 'Cancel', value: false }] });
  const promptBox = (title, value, host, body) => dialog({ title, body, input: true, value, host });

  // file picker dialog (open / save) — a mini Explorer
  function filePicker({ mode = 'open', title, start, name = '', filter, host }) {
    return new Promise(async res => {
      let cwd = start || `/Users/${Settings.user}/Documents`; let picked = null;
      const back = h('div', { class: host ? 'dialog-back' : 'sys-dialog-back' });
      const list = h('div', { style: { height: '300px', overflow: 'auto', background: 'var(--win-content)', borderRadius: '6px', border: '1px solid var(--border)' } });
      const pathEl = h('div', { class: 'small muted', style: { margin: '6px 0' } });
      const nameIn = h('input', { class: 'input', style: { flex: '1' }, value: name });
      const places = ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos'].map(f => h('div', { class: 'navi', html: Icons.U[{ Desktop: 'desktop', Documents: 'doc', Downloads: 'dl', Pictures: 'pics', Music: 'music', Videos: 'videos' }[f]] + f, onclick: () => go(`/Users/${Settings.user}/${f}`) }));
      async function go(p) {
        cwd = p; picked = null; pathEl.textContent = 'TRIMANGEES' + p; list.innerHTML = '';
        let items = []; try { items = await API.list(p); } catch {}
        items = items.filter(i => !i.name.startsWith('.')).sort((a, b) => (b.dir - a.dir) || a.name.localeCompare(b.name));
        if (p !== '/') list.append(h('div', { class: 'sitem', html: Icons.U.up + '<b>..</b>', ondblclick: () => go(parentPath(p)), onclick: () => go(parentPath(p)) }));
        for (const it of items) {
          if (!it.dir && ((filter && !filter.includes(ext(it.name))) || mode === 'folder')) continue;
          const row = h('div', { class: 'sitem', html: Icons.fileIcon(it.name, it.dir) + `<div><b>${esc(it.name)}</b><small>${it.dir ? 'Folder' : fmtSize(it.size)}</small></div>` });
          row.onclick = () => { $$('.sitem', list).forEach(x => x.classList.remove('kb')); row.classList.add('kb'); if (!it.dir) { nameIn.value = it.name; picked = joinPath(p, it.name); } else if (mode === 'folder') picked = joinPath(p, it.name); };
          row.ondblclick = () => it.dir ? go(joinPath(p, it.name)) : finish();
          list.append(row);
        }
      }
      go = serial(go);
      const finish = () => { if (mode === 'folder') { back.remove(); return res(picked || cwd); } const n = nameIn.value.trim(); if (!n) return; back.remove(); res(joinPath(cwd, n)); };
      const d = h('div', { class: 'dialog', style: { width: 'min(720px,94%)' } },
        h('div', { class: 'dbody' }, h('h3', { text: title || (mode === 'save' ? 'Save as' : mode === 'folder' ? 'Choose a folder' : 'Open') }),
          h('div', { style: { display: 'flex', gap: '12px' } }, h('div', { style: { width: '170px' } }, places), h('div', { style: { flex: '1', minWidth: '0' } }, pathEl, list))),
        h('div', { class: 'dfoot', style: { alignItems: 'center' } }, mode === 'folder' ? h('span', { class: 'small muted', style: { flex: '1' }, text: 'Open a folder, or click one, then press Choose' }) : [h('span', { class: 'small', text: 'File name' }), nameIn],
          h('button', { class: 'btn primary', style: { flex: 'none' }, text: mode === 'save' ? 'Save' : mode === 'folder' ? 'Choose' : 'Open', onclick: finish }),
          h('button', { class: 'btn', style: { flex: 'none' }, text: 'Cancel', onclick: () => { back.remove(); res(null); } })));
      nameIn.addEventListener('keydown', e => e.key === 'Enter' && finish());
      back.append(d); (host || document.body).append(back); go(cwd);
    });
  }

  // ---------------- window manager ----------------
  const WM = {
    wins: [], z: 100, desk: 0, desks: 1, active: null,
    area() { const tb = Settings.get('autohide') ? 0 : 50; return { w: innerWidth, h: innerHeight - tb }; },
    create(opts) {
      const id = 'w' + Math.random().toString(36).slice(2, 9);
      const A = WM.area();
      const w = Math.min(opts.width || 900, A.w - 40), hh = Math.min(opts.height || 600, A.h - 40);
      const off = (WM.wins.length % 8) * 26;
      const win = { id, app: opts.app, title: opts.title || '', icon: opts.icon, desk: WM.desk, state: 'normal', onclose: opts.onclose, x: opts.x ?? Math.max(10, (A.w - w) / 2 - 80 + off), y: opts.y ?? Math.max(10, (A.h - hh) / 2 - 40 + off), w, h: hh };
      const el = h('div', { class: 'window', id, style: { left: win.x + 'px', top: win.y + 'px', width: w + 'px', height: hh + 'px', zIndex: ++WM.z } });
      const ctl = h('div', { class: 'wctl', onmousedown: e => { if (e.target.closest('button')) e.preventDefault(); } },
        h('button', { title: 'Minimize', html: Icons.U.min, onclick: e => { e.stopPropagation(); WM.minimize(win); } }),
        opts.resizable === false ? null : win.maxBtn = h('button', { title: 'Maximize', html: Icons.U.max, onclick: e => { e.stopPropagation(); WM.toggleMax(win); } }),
        h('button', { class: 'close', title: 'Close', html: Icons.U.close, onclick: e => { e.stopPropagation(); WM.close(win); } }));
      const tb = h('div', { class: 'titlebar' }, h('div', { class: 'ticon', html: opts.icon || '' }), win.titleEl = h('div', { class: 'title', text: win.title }), win.extra = h('div', { class: 'tb-extra' }), ctl);
      const body = h('div', { class: 'wbody' + (opts.contentBg === false ? '' : ' content-bg') });
      el.append(tb, body);
      if (opts.resizable !== false) for (const d of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) el.append(h('div', { class: 'resizer ' + d, onmousedown: e => WM.startResize(e, win, d) }));
      win.el = el; win.body = body; win.tb = tb;
      el.addEventListener('mousedown', () => WM.focus(win), true);
      tb.addEventListener('mousedown', e => { if (e.button === 0 && !e.target.closest('button, input, .tb-extra')) WM.startDrag(e, win); });
      tb.addEventListener('dblclick', e => { if (!e.target.closest('button, input') && opts.resizable !== false) WM.toggleMax(win); });
      tb.addEventListener('contextmenu', e => { e.preventDefault(); menu(e.clientX, e.clientY, [
        { label: 'Restore', icon: Icons.U.restore, disabled: win.state === 'normal', run: () => WM.restore(win) },
        { label: 'Minimize', icon: Icons.U.min, run: () => WM.minimize(win) },
        { label: 'Maximize', icon: Icons.U.max, disabled: win.state === 'max', run: () => WM.maximize(win) },
        { label: 'Move to desktop', icon: Icons.U.taskview, sub: Array.from({ length: WM.desks }, (_, i) => ({ label: 'Desktop ' + (i + 1), checked: win.desk === i, run: () => { win.desk = i; WM.applyDesk(); } })) },
        '-', { label: 'Close', icon: Icons.U.close, key: 'Alt+F4', run: () => WM.close(win) }]); });
      // snap layouts flyout on hovering maximize
      if (win.maxBtn) { let t; win.maxBtn.addEventListener('mouseenter', () => { t = setTimeout(() => WM.snapFlyout(win), 520); }); win.maxBtn.addEventListener('mouseleave', () => clearTimeout(t)); }
      $('#windows').append(el); WM.wins.push(win); WM.focus(win);
      if (opts.max) WM.maximize(win, true);
      Bus.emit('wins'); return win;
    },
    setTitle(win, t) { win.title = t; win.titleEl.textContent = t; Bus.emit('wins'); },
    focus(win) {
      if (!win) { WM.active = null; WM.wins.forEach(w => w.el.classList.add('inactive')); Bus.emit('wins'); return; }
      if (win.desk !== WM.desk) WM.switchDesk(win.desk);
      if (win.state === 'min') WM.unminimize(win);
      if (WM.active === win && +win.el.style.zIndex === WM.z) return;
      win.el.style.zIndex = ++WM.z; WM.active = win;
      WM.wins.forEach(w => w.el.classList.toggle('inactive', w !== win)); Bus.emit('wins');
    },
    topVisible() { return WM.wins.filter(w => w.desk === WM.desk && w.state !== 'min').sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0] || null; },
    close(win) {
      if (win.onclose && win.onclose() === false) return;
      win.el.classList.add('closing'); setTimeout(() => win.el.remove(), 180);
      WM.wins = WM.wins.filter(w => w !== win); if (WM.active === win) WM.focus(WM.topVisible()); Bus.emit('wins');
    },
    minimize(win) { win.prevState = win.state === 'min' ? win.prevState : win.state; win.state = 'min'; win.el.classList.add('min'); if (WM.active === win) WM.focus(WM.topVisible()); Bus.emit('wins'); },
    unminimize(win) { win.state = win.prevState || 'normal'; win.el.classList.remove('min'); },
    place(win, r, anim = true) { if (anim) { win.el.classList.add('anim'); setTimeout(() => win.el.classList.remove('anim'), 230); } Object.assign(win.el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); },
    maximize(win, noAnim) { if (win.state === 'normal') win.saved = { x: win.x, y: win.y, w: win.w, h: win.h }; win.state = 'max'; win.el.classList.add('max'); const A = WM.area(); WM.place(win, { x: 0, y: 0, w: A.w, h: A.h }, !noAnim); if (win.maxBtn) win.maxBtn.innerHTML = Icons.U.restore; Bus.emit('wins'); },
    restore(win) { const s = win.saved || win; win.state = 'normal'; win.el.classList.remove('max'); Object.assign(win, s); WM.place(win, s); if (win.maxBtn) win.maxBtn.innerHTML = Icons.U.max; Bus.emit('wins'); },
    toggleMax(win) { win.state === 'normal' ? WM.maximize(win) : WM.restore(win); },
    snap(win, zone) {
      const A = WM.area(); const W = A.w, H = A.h;
      const zones = { left: [0, 0, W / 2, H], right: [W / 2, 0, W / 2, H], tl: [0, 0, W / 2, H / 2], tr: [W / 2, 0, W / 2, H / 2], bl: [0, H / 2, W / 2, H / 2], br: [W / 2, H / 2, W / 2, H / 2],
        t1: [0, 0, W / 3, H], t2: [W / 3, 0, W / 3, H], t3: [2 * W / 3, 0, W / 3, H], l23: [0, 0, 2 * W / 3, H], r13: [2 * W / 3, 0, W / 3, H], l13: [0, 0, W / 3, H], r23: [W / 3, 0, 2 * W / 3, H] };
      if (zone === 'max') return WM.maximize(win);
      const z = zones[zone]; if (!z) return;
      if (win.state === 'normal') win.saved = { x: win.x, y: win.y, w: win.w, h: win.h };
      win.state = 'snap'; win.el.classList.remove('max'); WM.place(win, { x: z[0], y: z[1], w: z[2], h: z[3] }); if (win.maxBtn) win.maxBtn.innerHTML = Icons.U.max; Bus.emit('wins');
    },
    snapFlyout(win) {
      $$('.snap-flyout').forEach(f => f.remove());
      const layouts = [
        { cols: '1fr 1fr', rows: '1fr', z: ['left', 'right'] }, { cols: '2fr 1fr', rows: '1fr', z: ['l23', 'r13'] }, { cols: '1fr 1fr 1fr', rows: '1fr', z: ['t1', 't2', 't3'] },
        { cols: '1fr 1fr', rows: '1fr 1fr', z: ['tl', 'tr', 'bl', 'br'] }, { cols: '1fr 2fr', rows: '1fr', z: ['l13', 'r23'] }, { cols: '1fr', rows: '1fr', z: ['max'] }];
      const f = h('div', { class: 'snap-flyout' }, layouts.map(l => h('div', { class: 'snap-layout', style: { gridTemplateColumns: l.cols, gridTemplateRows: l.rows } }, l.z.map(z => h('i', { onclick: () => { f.remove(); WM.snap(win, z); } })))));
      document.body.append(f);
      const r = win.maxBtn.getBoundingClientRect(); f.style.left = Math.min(r.left - 120, innerWidth - f.offsetWidth - 8) + 'px'; f.style.top = (r.bottom + 6) + 'px';
      const kill = e => { if (!f.contains(e.relatedTarget) && e.relatedTarget !== win.maxBtn && !win.maxBtn.contains(e.relatedTarget)) { f.remove(); win.maxBtn.removeEventListener('mouseleave', kill); f.removeEventListener('mouseleave', kill); } };
      win.maxBtn.addEventListener('mouseleave', kill); f.addEventListener('mouseleave', kill);
    },
    startDrag(e, win) {
      const sx = e.clientX, sy = e.clientY; let moved = false; let zone = null;
      const shield = h('div', { class: 'drag-shield' }); document.body.append(shield);
      const pv = $('#snap-preview'); const A = WM.area();
      const mm = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        if (!moved && (win.state === 'max' || win.state === 'snap')) { // pull a maximized window back to normal size under the cursor
          const s = win.saved || { w: win.w, h: win.h }; const ratio = (sx - win.el.offsetLeft) / win.el.offsetWidth;
          win.state = 'normal'; win.el.classList.remove('max'); if (win.maxBtn) win.maxBtn.innerHTML = Icons.U.max;
          win.w = s.w; win.h = s.h; win.x = sx - s.w * ratio; win.y = 0; WM.place(win, win, false); Bus.emit('wins');
        }
        if (!moved) { win.ox = win.x = win.el.offsetLeft; win.oy = win.y = win.el.offsetTop; win.el.classList.add('dragging'); }
        moved = true;
        // 2.0.6: move the window at most once per screen frame (mouse events can come much faster than frames)
        win.x = win.ox + dx; win.y = Math.max(0, win.oy + dy);
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; win.el.style.left = win.x + 'px'; win.el.style.top = win.y + 'px'; });
        const x = ev.clientX, y = ev.clientY, m = 8, c = 60;
        zone = y <= m ? (x < c ? 'tl' : x > A.w - c ? 'tr' : 'max') : x <= m ? (y < c ? 'tl' : y > A.h - c ? 'bl' : 'left') : x >= A.w - m ? (y < c ? 'tr' : y > A.h - c ? 'br' : 'right') : null;
        if (zone) { const W = A.w, H = A.h; const r = { max: [0, 0, W, H], left: [0, 0, W / 2, H], right: [W / 2, 0, W / 2, H], tl: [0, 0, W / 2, H / 2], tr: [W / 2, 0, W / 2, H / 2], bl: [0, H / 2, W / 2, H / 2], br: [W / 2, H / 2, W / 2, H / 2] }[zone];
          Object.assign(pv.style, { left: r[0] + 8 + 'px', top: r[1] + 8 + 'px', width: r[2] - 16 + 'px', height: r[3] - 16 + 'px' }); pv.classList.add('on'); }
        else pv.classList.remove('on');
      };
      let raf = 0;
      const mu = () => { shield.remove(); removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); pv.classList.remove('on');
        if (raf) cancelAnimationFrame(raf), raf = 0;
        if (moved) { win.el.style.left = win.x + 'px'; win.el.style.top = win.y + 'px'; win.el.classList.remove('dragging'); }
        if (moved && zone) WM.snap(win, zone); };
      addEventListener('mousemove', mm); addEventListener('mouseup', mu);
    },
    startResize(e, win, dir) {
      e.preventDefault(); e.stopPropagation(); WM.focus(win);
      const sx = e.clientX, sy = e.clientY, o = { x: win.el.offsetLeft, y: win.el.offsetTop, w: win.el.offsetWidth, h: win.el.offsetHeight };
      const shield = h('div', { class: 'drag-shield', style: { cursor: dir + '-resize' } }); document.body.append(shield);
      win.state = 'normal';
      const mm = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy; let { x, y, w, h: hh } = o;
        if (dir.includes('e')) w = Math.max(320, o.w + dx); if (dir.includes('s')) hh = Math.max(200, o.h + dy);
        if (dir.includes('w')) { w = Math.max(320, o.w - dx); x = o.x + o.w - w; } if (dir.includes('n')) { hh = Math.max(200, o.h - dy); y = Math.max(0, o.y + o.h - hh); }
        Object.assign(win, { x, y, w, h: hh }); WM.place(win, win, false); Bus.emit('resize:' + win.id);
      };
      const mu = () => { shield.remove(); removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); };
      addEventListener('mousemove', mm); addEventListener('mouseup', mu);
    },
    // virtual desktops
    applyDesk() { WM.wins.forEach(w => w.el.style.display = w.desk === WM.desk ? '' : 'none'); Bus.emit('wins'); },
    switchDesk(i) { WM.desk = Math.max(0, Math.min(WM.desks - 1, i)); WM.applyDesk(); WM.active = WM.topVisible(); Bus.emit('desk'); },
    addDesk() { WM.desks++; WM.switchDesk(WM.desks - 1); },
    removeDesk(i) { if (WM.desks <= 1) return; WM.wins.forEach(w => { if (w.desk === i) w.desk = Math.max(0, i - 1); else if (w.desk > i) w.desk--; }); WM.desks--; WM.switchDesk(Math.min(WM.desk, WM.desks - 1)); },
    showDesktop() { const vis = WM.wins.filter(w => w.desk === WM.desk && w.state !== 'min'); if (vis.length) { WM._hidden = vis; vis.forEach(w => WM.minimize(w)); } else if (WM._hidden) { WM._hidden.forEach(w => { WM.unminimize(w); }); WM.focus(WM._hidden[WM._hidden.length - 1]); WM._hidden = null; } },
    closeAll() { [...WM.wins].forEach(w => { w.onclose = null; w.el.remove(); }); WM.wins = []; WM.active = null; Bus.emit('wins'); }
  };
  addEventListener('resize', () => WM.wins.forEach(w => { if (w.state === 'max') WM.maximize(w, true); }));

  // ---------------- app registry ----------------
  const Apps = {
    list: {},
    register(id, def) { this.list[id] = { id, ...def }; },
    get(id) { return this.list[id]; },
    all() { return Object.values(this.list).filter(a => !a.hidden).sort((a, b) => a.name.localeCompare(b.name)); },
    icon(id) { const a = this.list[id]; return a ? (typeof a.icon === 'function' ? a.icon() : a.icon) : Icons.A.htmlapp(); },
    open(id, args = {}) {
      const a = this.list[id]; if (!a) return Notify.push({ title: 'App not found', body: id });
      if (a.single) { const ex = WM.wins.find(w => w.app === id); if (ex) { WM.focus(ex); ex.onargs && ex.onargs(args); return ex; } }
      const win = WM.create({ app: id, title: a.name, icon: Apps.icon(id), width: a.width, height: a.height, resizable: a.resizable, contentBg: a.contentBg, max: a.max });
      // 2.4: an app that fails (now or while it loads) shows a Windows-style problem panel instead of a broken window
      const crashed = e => { console.error(e); logError(a.name + ': ' + (e && e.stack || e));
        if (!win.el.isConnected) return;
        if (win.body.querySelector('*:not(.spinner):not(.empty)') && win.body.textContent.trim().length > 20) return;   // it drew its window already: keep it, the error is logged
        win.body.innerHTML = '';
        win.body.append(h('div', { class: 'empty', style: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', height: '100%', textAlign: 'center', padding: '24px' } },
          h('div', { style: { fontSize: '42px' }, text: '😕' }), h('b', { style: { fontSize: '16px' }, text: a.name + ' ran into a problem' }),
          h('div', { class: 'muted small', style: { maxWidth: '420px' }, text: (e && e.message || String(e)).slice(0, 200) }),
          h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn primary', text: 'Restart app', onclick: () => { WM.close(win); setTimeout(() => Apps.open(id, args), 50); } }), h('button', { class: 'btn', text: 'Close', onclick: () => WM.close(win) })))); };
      try { const r = a.launch(win, args); if (r && typeof r.catch === 'function') r.catch(crashed); } catch (e) { crashed(e); }
      return win;
    },
    async loadInstalled() {
      for (const k of Object.keys(this.list)) if (this.list[k].installed) delete this.list[k];
      const list = await API.readJSON('/Apps/apps.json', []);
      for (const app of list) {
        this.register('x:' + app.file, { name: app.name, installed: true, file: app.file, width: app.width || 1100, height: app.height || 720, icon: app.iconData ? `<img src="${app.iconData}" alt="">` : Icons.A.htmlapp(),
          launch: async win => { win.body.classList.remove('content-bg'); const allow = window.TriAppPerms ? await TriAppPerms.allowFor(app, win) : 'camera; microphone; clipboard-read; clipboard-write; fullscreen; geolocation; autoplay'; const f = h('iframe', { src: API.appUrl(app.file), allow, allowfullscreen: true }); win.body.append(f); } });
      }
      Bus.emit('apps');
    }
  };

  // 2.9: which apps can open which files — used by Open with, default apps and jump lists. Apps add themselves with Tri.fileApps.add().
  const IMG = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'], AUD = ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'opus', 'aac'], VID = ['mp4', 'webm', 'mkv', 'mov'];
  const TXT = ['txt', 'md', 'log', 'csv', 'json', 'xml', 'yml', 'yaml', 'ini', 'cfg', 'conf', 'js', 'ts', 'css', 'html', 'htm', 'py', 'c', 'h', 'cpp', 'hpp', 'java', 'ino', 'sh', 'bat', 'ps1', 'rs', 'go', 'lua', 'svg', 'tsv', 'vcf', 'ics', 'toml'];
  const fileApps = {
    list: [],
    add(app, exts, o = {}) {   // same app + key again: its file types are added to the ones it already has
      const key = o.key || app, ex = this.list.find(x => x.app === app && x.key === key);
      if (ex) { if (exts === '*' || ex.exts === '*') ex.exts = '*'; else ex.exts = [...new Set([...ex.exts, ...exts])]; if (o.label) ex.label = o.label; if (o.open) ex.open = o.open; if (o.primary) ex.primary = true; return; }
      this.list.push({ app, exts: exts === '*' ? '*' : [...exts], key, label: o.label, open: o.open, primary: !!o.primary }); },
    for(e) { e = (e || '').toLowerCase(); return this.list.filter(x => Apps.get(x.app) && (x.exts === '*' || x.exts.includes(e))); },
    run(entry, path) { Settings.addRecent(path); if (entry.open) return entry.open(path); return Apps.open(entry.app, { path }); }
  };
  fileApps.add('notepad', TXT); fileApps.add('code', TXT.filter(x => !['csv', 'vcf', 'ics', 'log'].includes(x)));
  fileApps.add('write', ['tridoc', 'txt', 'md', 'html', 'htm']); fileApps.add('grid', ['csv', 'tsv', 'trigrid']);
  fileApps.add('photos', IMG); fileApps.add('paint', ['png', 'jpg', 'jpeg', 'webp', 'bmp']); fileApps.add('media', [...AUD, ...VID]);
  fileApps.add('browser', ['html', 'htm', 'pdf', 'svg', ...IMG, 'txt', 'json', 'xml'], { open: p => Apps.open('browser', { url: API.url(p), title: baseName(p) }) });
  function appForFile(path) { const e = ext(path); const d = (Settings.get('defaultApps') || {})[e]; const all = fileApps.for(e); return (d && all.find(x => x.key === d)) || all.find(x => x.primary) || null; }

  // file associations
  function openFile(path, isDir) {
    if (isDir) return Apps.open('explorer', { path });
    const e = ext(path);
    Settings.addRecent(path);
    { const f = appForFile(path); if (f) return fileApps.run(f, path); }
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(e)) return Apps.open('photos', { path });
    if (['mp3', 'wav', 'ogg', 'm4a', 'flac', 'mp4', 'webm', 'mkv', 'mov'].includes(e)) return Apps.open('media', { path });
    if (['html', 'htm', 'pdf'].includes(e)) return Apps.open('browser', { url: API.url(path), title: baseName(path) });
    if (e === 'triupdate') return Apps.open('update', { file: path });
    if (['exe', 'msi', 'bat'].includes(e) && window.TriNative && TriNative.iso) return TriNative.runPath(path);
    if (['exe', 'msi'].includes(e)) return Notify.push({ title: 'Windows programs', body: baseName(path) + ' is a Windows .exe. TrimangeesOS Max runs HTML apps — install those from TrimangeesStore.' });
    return Apps.open('notepad', { path });
  }

  // 2.4: icons drawn with colour gradients share names like "tsg"; when two copies are on screen and the first is hidden,
  // the browser loses the gradient and the others draw blank or black. Give every icon's gradients their own names.
  (() => {
    let n = 0; const SEL = 'svg linearGradient[id], svg radialGradient[id], svg filter[id], svg clipPath[id], svg mask[id], svg pattern[id], svg symbol[id]';
    const ATTRS = ['fill', 'stroke', 'filter', 'clip-path', 'mask', 'href', 'xlink:href', 'style'];
    const fix = root => {
      const found = root.matches && root.matches(SEL) ? [root] : [];
      if (root.querySelectorAll) found.push(...root.querySelectorAll(SEL));
      const bySvg = new Map();
      for (const d of found) { if (d.dataset.uq) continue; const svg = d.ownerSVGElement || d.closest('svg'); if (!svg) continue; (bySvg.get(svg) || bySvg.set(svg, []).get(svg)).push(d); }
      for (const [svg, defs] of bySvg) {
        const map = {};
        for (const d of defs) { const nid = d.id.replace(/_u\d+$/, '') + '_u' + (++n); map[d.id] = nid; d.id = nid; d.dataset.uq = '1'; }
        svg.querySelectorAll('*').forEach(el => { for (const a of ATTRS) { const v = el.getAttribute(a); if (!v || !v.includes('#')) continue;
          let nv = v; for (const [o, m] of Object.entries(map)) { nv = nv.split('url(#' + o + ')').join('url(#' + m + ')').split('url("#' + o + '")').join('url(#' + m + ')'); if (nv === '#' + o) nv = '#' + m; }
          if (nv !== v) el.setAttribute(a, nv); } });
      }
    };
    new MutationObserver(ms => { for (const m of ms) for (const node of m.addedNodes) if (node.nodeType === 1) fix(node); }).observe(document.documentElement, { childList: true, subtree: true });
    if (document.body) fix(document.body); else addEventListener('DOMContentLoaded', () => fix(document.body));
  })();

  // 2.4: when the screen size changes (external monitor, resolution), pull windows back into view
  addEventListener('resize', debounce(() => {
    const W = innerWidth, H = innerHeight - 48;
    for (const w of WM.wins) {
      if (!w.el || w.state !== 'normal') continue;
      const el = w.el; let width = el.offsetWidth, height = el.offsetHeight, x = el.offsetLeft, y = el.offsetTop;
      if (width > W - 20) { width = W - 20; el.style.width = width + 'px'; }
      if (height > H - 10) { height = H - 10; el.style.height = height + 'px'; }
      const nx = Math.min(Math.max(0, x), W - Math.min(width, 160)), ny = Math.min(Math.max(0, y), H - 40);
      if (nx !== x) { w.x = Math.max(0, Math.min(nx, W - width)); el.style.left = w.x + 'px'; }
      if (ny !== y) { w.y = ny; el.style.top = ny + 'px'; }
      if (width !== w.w) w.w = width; if (height !== w.h) w.h = height;
    }
  }, 250));

  window.Tri = { $, $$, h, esc, fmtSize, fmtDate, ext, joinPath, parentPath, baseName, debounce, serial, Settings, Bus, Notify, menu, closeMenu, dialog, confirmBox, promptBox, filePicker, WM, Apps, openFile, sound, fileApps, appForFile };
})();
