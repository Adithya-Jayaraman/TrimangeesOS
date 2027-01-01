// TrimangeesOS Max 1.5 — the connected OS:
//  • TriOS SDK bridge: HTML apps (library apps, your own apps, TriCode previews) can use files, storage,
//    notifications, the weather, mail, other apps and TriShell — see /sdk/tri.js
//  • TriShell: a terminal built into the OS that reaches everything (works the same on Windows and in the VM)
//  • TrimangeesStore Library: 100 built-in apps to install
(function () {
  const { $, $$, h, esc, fmtSize, joinPath, baseName, parentPath, Settings, Bus, Notify, menu, WM, Apps, promptBox, confirmBox, filePicker } = Tri;
  const I = Icons;
  const me = () => Settings.user;

  // ====================================================================== SDK bridge
  const appData = {}; const subs = new Map(); const runAllowed = new Set();
  const frameOf = src => [...document.querySelectorAll('iframe')].find(f => f.contentWindow === src);
  const winOf = el => WM.wins.find(w => w.el && w.el.contains(el));
  const appName = (fr, key) => { const w = winOf(fr); return (w && (w.title || (Apps.list[w.appId] || {}).name)) || key; };
  async function dataFile(key) { const p = `/Users/${me()}/.tri/appdata/${key.replace(/[^\w.-]/g, '_')}.json`; if (!appData[p]) appData[p] = await API.readJSON(p, {}); return p; }
  const saveData = Tri.debounce(p => API.writeJSON(p, appData[p]).catch(() => {}), 300);
  const OPS = {
    user: () => me(),
    theme: () => ({ dark: !document.body.classList.contains('light'), accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#ff8a3d' }),
    'store.get': async ({ k, d }, c) => { const p = await dataFile(c.key); return k in appData[p] ? appData[p][k] : d; },
    'store.set': async ({ k, v }, c) => { const p = await dataFile(c.key); appData[p][k] = v; saveData(p); return true; },
    'store.all': async (a, c) => { const p = await dataFile(c.key); return appData[p]; },
    'fs.read': ({ p }) => API.readText(p),
    'fs.write': async ({ p, data }) => { await API.write(p, data); Bus.emit('fs:changed', parentPath(p)); return p; },
    'fs.list': async ({ p }) => (await API.list(p)).map(x => ({ name: x.name, dir: x.dir, size: x.size, mtime: x.mtime })),
    'fs.save': async ({ name, data }) => { const p = await TriNew.uniquePath(`/Users/${me()}/Downloads`, String(name).replace(/[\\/:*?"<>|]/g, '_')); await API.write(p, data); Bus.emit('fs:changed', parentPath(p)); Notify.push({ title: 'Saved to Downloads', body: baseName(p), silent: true, actions: [{ label: 'Show', primary: true, run: () => Apps.open('explorer', { path: parentPath(p) }) }] }); return p; },
    pick: (o, c) => filePicker({ title: o.title, filter: o.filter, start: o.start || `/Users/${me()}/Documents`, host: (winOf(c.fr) || {}).body }),
    notify: ({ title, body }, c) => { Notify.push({ app: c.name, icon: c.icon, title: String(title || ''), body: String(body || ''), actions: [{ label: 'Open', run: () => { const w = winOf(c.fr); if (w) WM.focus(w); } }] }); return true; },
    open: ({ app, args }) => { if (String(app).startsWith('lib:')) return TriLibrary.open(app.slice(4)); Apps.open(app, args || {}); return true; },
    weather: async () => TriWeather.get() || (await TriWeather.load(), TriWeather.get()),
    sky: () => { const w = TriWeather.get(); return w && window.TriSky ? TriSky.forecast(w) : null; },
    place: () => Settings.get('city') || null,
    'mail.send': async (m, c) => { const to = [].concat(m.to || []); if (!(await confirmBox(`${c.name} wants to send a mail`, `To: ${to.join(', ') || '—'}\nSubject: ${m.subject || ''}\n\n${String(m.body || '').slice(0, 300)}`, null, 'Send'))) throw new Error('You cancelled'); return TriMailService.send({ to, subject: m.subject || '', body: m.body || '' }); },
    clipboard: async ({ t }) => { await navigator.clipboard.writeText(String(t)); return true; },
    speak: ({ t }) => { TriAccess.readAloud(String(t)); return true; },
    share: async (s, c) => share(s, c),
    run: async ({ cmd }, c) => {
      if (!runAllowed.has(c.key) && !(Settings.get('sdkRun') || []).includes(c.key)) {
        const v = await Tri.dialog({ title: `Let ${c.name} use TriShell?`, body: h('div', { class: 'muted', style: { maxWidth: '420px', lineHeight: 1.5 }, text: `It wants to run: ${cmd}\n\nTriShell commands can open apps and change your files.` }), buttons: [{ label: 'Always allow', primary: true, value: 'always' }, { label: 'Allow once', value: 'once' }, { label: 'Don\'t allow', value: null }] });
        if (!v) throw new Error('You did not allow it'); if (v === 'always') Settings.set('sdkRun', [...(Settings.get('sdkRun') || []), c.key]); else runAllowed.add(c.key);
      }
      return TriShell.capture(cmd);
    },
    install: async ({ name, html, icon }, c) => { if (!html || !(await confirmBox(`Install "${name || 'an app'}"?`, `${c.name} wants to install a new app into Start.`, null, 'Install'))) throw new Error('Not installed'); const f = await TriStoreAPI.install(name || 'My app', (name || 'app').replace(/[^\w -]/g, '') + '.html', html, icon || null); return f; },
    title: ({ t }, c) => { const w = winOf(c.fr); if (w) WM.setTitle(w, String(t)); return true; },
    subscribe: ({ ev }, c) => { if (!subs.has(c.src)) subs.set(c.src, new Set()); subs.get(c.src).add(ev); }
  };
  addEventListener('message', async e => {
    const d = e.data; if (!d || d.triOS !== 1 || !d.op) return;
    const fr = frameOf(e.source); if (!fr) return;
    const key = fr.dataset.app || (fr.closest('.window') && winOf(fr) ? (winOf(fr).appId || 'app') : 'app');
    const c = { fr, key, src: e.source, name: appName(fr, key), icon: Apps.icon(winOf(fr) ? winOf(fr).appId : '') };
    const reply = (value, error) => { if (d.id) try { e.source.postMessage({ triOS: 1, reply: d.id, value, error }, '*'); } catch { e.source.postMessage({ triOS: 1, reply: d.id, error: 'Could not send the answer' }, '*'); } };
    const op = OPS[d.op]; if (!op) return reply(null, 'Unknown request: ' + d.op);
    try { reply(await op(d.args || {}, c)); } catch (err) { reply(null, err.message || String(err)); }
  });
  const broadcast = (ev, value) => { for (const [src, evs] of subs) { if (!evs.has(ev)) continue; try { src.postMessage({ triOS: 1, event: ev, value }, '*'); } catch { subs.delete(src); } } };
  Bus.on('weather', w => broadcast('weather', w));
  Bus.on('settings', () => broadcast('theme', OPS.theme()));
  async function share(s, c) {
    const text = (s.title ? s.title + '\n\n' : '') + (s.text || '') + (s.url ? '\n' + s.url : '');
    const v = await Tri.dialog({ title: 'Share from ' + (c ? c.name : 'app'), body: h('div', { class: 'muted', style: { maxWidth: '420px', whiteSpace: 'pre-wrap' }, text: text.slice(0, 400) }), buttons: [{ label: 'TriMail', primary: true, value: 'mail' }, { label: 'TriKeep note', value: 'keep' }, { label: 'Copy', value: 'copy' }, { label: 'Save as file', value: 'file' }, { label: 'Cancel', value: null }] });
    if (v === 'mail') Apps.open('mail', { compose: { to: [], subject: s.title || '', body: text } });
    if (v === 'keep') { const f = `/Users/${me()}/.tri/keep.json`; const notes = await API.readJSON(f, []); notes.unshift({ id: Date.now().toString(36), text, color: '#ffd23d', t: Date.now() }); await API.writeJSON(f, notes); Notify.push({ title: 'Added to TriKeep', silent: true }); }
    if (v === 'copy') { await navigator.clipboard.writeText(text); Notify.push({ title: 'Copied', silent: true, timeout: 2000 }); }
    if (v === 'file') await OPS['fs.save']({ name: (s.title || 'Shared') + '.txt', data: text });
    return v;
  }
  window.TriShare = share;

  // tag installed-app iframes with their app key so their data stays separate
  const oldLoad = Apps.loadInstalled.bind(Apps);
  Apps.loadInstalled = async function () {
    await oldLoad();
    for (const [id, a] of Object.entries(Apps.list)) if (a.installed && !a.__tagged) { const L = a.launch; a.__tagged = true; a.launch = (win, args) => { L(win, args); const f = win.body.querySelector('iframe'); if (f) { f.dataset.app = a.file.replace(/\.html?$/i, ''); f.title = a.name; } }; }
  };
  setTimeout(() => Apps.loadInstalled().catch(() => {}), 500);

  // ====================================================================== Library
  const TriLibrary = {
    idx: null,
    async index() { if (!this.idx) { try { this.idx = await (await fetch('/library/index.json')).json(); } catch { this.idx = { apps: [] }; } } return this.idx; },
    async installed() { return (await API.readJSON('/Apps/apps.json', [])).filter(a => a.libId); },
    async install(id) {
      const a = (await this.index()).apps.find(x => x.id === id); if (!a) throw new Error('No library app called ' + id);
      const html = await (await fetch('/library/' + id + '.html')).text();
      const old = (await this.installed()).find(x => x.libId === id);
      return TriStoreAPI.install(a.name, old ? old.file : id + '.html', html, a.iconData, { libId: id, version: a.version, category: a.cat, desc: a.desc });
    },
    async open(id) { const l = (await this.installed()).find(x => x.libId === id); if (l) return Apps.open('x:' + l.file); const f = await this.install(id); Apps.open('x:' + f); },
    async render(box, ctx) {
      const idx = await this.index(); const inst = await this.installed(); const byId = Object.fromEntries(inst.map(a => [a.libId, a]));
      const cats = [...new Set(idx.apps.map(a => a.cat))]; const cat = ctx.cat || 'All'; const q = (ctx.q || '').toLowerCase();
      box.append(h('div', { class: 'st-hero', style: { background: 'linear-gradient(120deg,#1b2a52,#3d6bd8 45%,#ff8a3d)' } },
        h('div', {}, h('div', { style: { fontSize: '30px', fontWeight: 700 }, text: `${idx.apps.length} apps for sky watchers` }), h('div', { style: { opacity: .9, maxWidth: '600px', marginTop: '6px', lineHeight: 1.5 }, text: 'Clouds, lightning, wind, rain, storms and sky optics: calculators, field guides, quizzes, simulations, games and trackers. Install what you like — each one is a real HTML app saved on your pendrive.' }),
          h('div', { style: { display: 'flex', gap: '10px', marginTop: '16px' } }, h('span', { class: 'k-chip st-ghost', style: { padding: '6px 14px', borderRadius: '8px' }, text: `${inst.length} installed` }), h('button', { class: 'btn st-ghost', html: I.U.terminal ? I.U.terminal + 'Install from TriShell' : 'TriShell', onclick: () => Apps.open('trishell', { run: 'lib' }) }))),
        h('div', { class: 'st-hero-art', style: { fontSize: '120px', opacity: .35 }, text: '⛈️' })));
      box.append(h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px', alignItems: 'center' } }, ['All', ...cats].map(c => h('button', { class: 'ml-chip' + (cat === c ? ' on' : ''), text: c + (c === 'All' ? '' : ' · ' + idx.apps.filter(a => a.cat === c).length), onclick: () => ctx.set({ cat: c }) })),
        h('div', { style: { flex: 1 } }), cat !== 'All' ? h('button', { class: 'btn', text: `Install all ${cat}`, onclick: async e => { e.target.disabled = true; const list = idx.apps.filter(a => a.cat === cat && !byId[a.id]); for (const [i, a] of list.entries()) { e.target.textContent = `Installing ${i + 1}/${list.length}…`; await this.install(a.id); } Notify.push({ app: 'TrimangeesStore', title: `${list.length} apps installed`, body: cat, silent: true }); ctx.redraw(); } }) : null));
      const grid = h('div', { class: 'st-grid', style: { gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' } });
      for (const a of idx.apps.filter(a => (cat === 'All' || a.cat === cat) && (!q || `${a.name} ${a.desc} ${a.cat}`.toLowerCase().includes(q)))) {
        const l = byId[a.id]; const upd = l && l.version !== a.version;
        const btn = h('button', { class: 'btn' + (l && !upd ? '' : ' primary'), style: { minWidth: '84px', justifyContent: 'center' }, text: upd ? 'Update' : l ? 'Open' : 'Install', onclick: async () => {
          if (l && !upd) return Apps.open('x:' + l.file); btn.disabled = true; btn.textContent = '…';
          try { const f = await this.install(a.id); if (!l) Notify.push({ app: 'TrimangeesStore', icon: `<img src="${a.iconData}">`, title: a.name + ' installed', body: 'It\'s in Start now.', silent: true, timeout: 3000, actions: [{ label: 'Open', primary: true, run: () => Apps.open('x:' + f) }] }); ctx.redraw(); } catch (e) { btn.disabled = false; btn.textContent = 'Install'; Notify.push({ title: 'Couldn\'t install', body: e.message }); } } });
        grid.append(h('div', { class: 'card st-card', style: { minHeight: '150px' } },
          h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center' } }, h('img', { src: a.iconData, style: { width: '44px', height: '44px', flex: 'none' } }), h('div', { style: { minWidth: 0, flex: 1 } }, h('b', { class: 'st-name', text: a.name }), h('div', { class: 'small muted', text: a.cat }))),
          h('div', { class: 'small st-desc', text: a.desc }),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', marginTop: 'auto' } }, h('span', { class: 'small muted', style: { flex: 1 }, text: l ? '✓ Installed' : fmtSize(a.size) }),
            l ? h('button', { class: 'tbb', html: I.U.more, onclick: e => menu(e.clientX, e.clientY, [{ label: 'Open', icon: I.U.open, run: () => Apps.open('x:' + l.file) }, { label: 'Pin to taskbar', icon: I.U.pin, run: () => Settings.set('pinned', [...new Set([...Settings.get('pinned'), 'x:' + l.file])]) }, { label: 'Remix in TriCode', icon: Apps.icon('code'), run: () => Apps.open('code', { path: '/Apps/' + l.file }) }, '-', { label: 'Uninstall', icon: I.U.trash, run: async () => { await TriStoreAPI.uninstall(l.file); ctx.redraw(); } }]) }) : null, btn)));
      }
      box.append(grid);
    }
  };
  window.TriLibrary = TriLibrary;

  // ====================================================================== TriShell
  const C = { dim: '#7d869e', ok: '#5cf2a8', err: '#ff8a8a', acc: '#ffb36b', dir: '#6ab8ff', app: '#c49bff', warn: '#ffd23d' };
  function resolvePath(p, cwd) {
    if (!p) return cwd; p = String(p).replace(/\\/g, '/').replace(/^"|"$/g, '');
    if (p === '~' || p.startsWith('~/')) p = `/Users/${me()}` + p.slice(1); else if (/^TRIMANGEES/i.test(p)) p = p.replace(/^TRIMANGEES:?/i, '') || '/'; else if (!p.startsWith('/')) p = cwd.replace(/\/$/, '') + '/' + p;
    const out = []; for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') out.pop(); else out.push(s); } return '/' + out.join('/');
  }
  const split = line => { const out = []; let cur = '', q = null; for (const ch of line) { if (q) { if (ch === q) q = null; else cur += ch; } else if (ch === '"' || ch === "'") q = ch; else if (/\s/.test(ch)) { if (cur) out.push(cur), cur = ''; } else cur += ch; } if (cur) out.push(cur); return out; };
  const appFind = name => { name = String(name || '').toLowerCase(); const all = Object.entries(Apps.list).filter(([, a]) => !a.hidden); return (all.find(([id, a]) => id.toLowerCase() === name || a.name.toLowerCase() === name) || all.find(([id, a]) => a.name.toLowerCase().replace(/\s+/g, '').includes(name.replace(/\s+/g, ''))) || [])[0]; };
  const kindIcon = f => f.dir ? '📁' : /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(f.name) ? '🖼️' : /\.(mp3|wav|ogg|m4a|flac)$/i.test(f.name) ? '🎵' : /\.(mp4|webm|mov|mkv)$/i.test(f.name) ? '🎬' : /\.html?$/i.test(f.name) ? '🌐' : /\.zip$/i.test(f.name) ? '🗜️' : /\.(csv|tsv)$/i.test(f.name) ? '📊' : /\.trish$/i.test(f.name) ? '⚙️' : /\.(py|js|css|c|cpp|java|ino|json)$/i.test(f.name) ? '💻' : '📄';
  const CMDS = {};
  const def = (names, help, fn, usage) => names.split(' ').forEach((n, i) => CMDS[n] = { help, fn, usage, alias: i > 0 ? names.split(' ')[0] : null });
  // --- files
  def('ls dir', 'List files', async (a, x) => { const long = a.includes('-l'); const p = resolvePath(a.find(s => !s.startsWith('-')), x.cwd); const l = (await API.list(p)).filter(f => a.includes('-a') || !f.name.startsWith('.')).sort((m, n) => (n.dir - m.dir) || m.name.localeCompare(n.name)); if (!l.length) return x.out('(empty)', C.dim); if (long) l.forEach(f => x.out(`${f.dir ? 'd' : '-'}  ${(f.dir ? '' : fmtSize(f.size)).padStart(9)}  ${new Date(f.mtime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }).padEnd(17)}  ${f.name}${f.dir ? '/' : ''}`, f.dir ? C.dir : null, joinPath(p, f.name))); else x.cols(l.map(f => [kindIcon(f) + ' ' + f.name, f.dir ? C.dir : /\.(html?)$/i.test(f.name) ? C.app : null, joinPath(p, f.name)])); { const nd = l.filter(f => f.dir).length, nf = l.filter(f => !f.dir).length; x.out(`${nd} folder${nd === 1 ? '' : 's'}, ${nf} file${nf === 1 ? '' : 's'}`, C.dim); } }, 'ls [-l] [-a] [folder]');
  def('cd', 'Change folder', async (a, x) => { const p = resolvePath(a[0] || '~', x.cwd); const st = await API.stat(p).catch(() => null); if (!st || !st.dir) throw new Error('No such folder: ' + p); x.cwd = p; }, 'cd <folder>   (cd .. goes up, cd ~ goes home)');
  def('pwd', 'Show the current folder', (a, x) => x.out('TRIMANGEES' + x.cwd));
  def('tree', 'Show folders as a tree', async (a, x) => { const p = resolvePath(a[0], x.cwd); let n = 0; async function walk(d, pre, depth) { const l = (await API.list(d)).filter(f => !f.name.startsWith('.')); for (const [i, f] of l.entries()) { if (n++ > 300) return; const last = i === l.length - 1; x.out(pre + (last ? '└─ ' : '├─ ') + f.name, f.dir ? C.dir : null); if (f.dir && depth < 3) await walk(joinPath(d, f.name), pre + (last ? '   ' : '│  '), depth + 1); } } x.out(p, C.dir); await walk(p, '', 1); }, 'tree [folder]');
  def('cat type', 'Show what is in a text file', async (a, x) => { for (const f of a) x.out(await API.readText(resolvePath(f, x.cwd))); }, 'cat <file>');
  def('head', 'Show the first lines of a file', async (a, x) => { const n = a[0] === '-n' ? +a[1] : 10; const f = a[a.length - 1]; x.out((await API.readText(resolvePath(f, x.cwd))).split('\n').slice(0, n).join('\n')); }, 'head [-n 20] <file>');
  def('touch new', 'Create an empty file', async (a, x) => { for (const f of a) { const p = resolvePath(f, x.cwd); if (!(await API.exists(p))) await API.write(p, ''); } x.changed(); }, 'touch <file>');
  def('mkdir md', 'Create a folder', async (a, x) => { for (const f of a) await API.mkdir(resolvePath(f, x.cwd)); x.changed(); }, 'mkdir <name>');
  def('rm del', 'Move files to the Recycle Bin', async (a, x) => { for (const f of a.filter(s => !s.startsWith('-'))) { const p = resolvePath(f, x.cwd); if (/^\/(Users\/\w+)?$/.test(p) || /^\/(System|Apps|Backups)$/.test(p)) throw new Error('Refusing to remove ' + p); await API.trash(p, me()); x.out('Moved to Recycle Bin: ' + baseName(p), C.dim); } x.changed(); }, 'rm <file or folder>   (you can restore it from the Recycle Bin)');
  def('cp copy', 'Copy into a folder', async (a, x) => { const to = resolvePath(a.pop(), x.cwd); for (const f of a) await API.copy(resolvePath(f, x.cwd), to); x.changed(); }, 'cp <file...> <folder>');
  def('mv move', 'Move into a folder, or rename', async (a, x) => { const to = resolvePath(a[a.length - 1], x.cwd); const st = await API.stat(to).catch(() => null); if (a.length === 2 && !(st && st.dir)) await API.rename(resolvePath(a[0], x.cwd), to); else for (const f of a.slice(0, -1)) await API.move(resolvePath(f, x.cwd), to); x.changed(); }, 'mv <file> <new name>  or  mv <file...> <folder>');
  def('write echo', 'Print text (add > file to save it)', (a, x) => x.out(a.join(' ')), 'echo Hello > hello.txt   (>> adds to the end)');
  def('find', 'Find files by name', async (a, x) => { const r = await API.search(resolvePath(a[1] || '~', x.cwd), a[0] || ''); if (!r.length) return x.out('Nothing found.', C.dim); r.slice(0, 60).forEach(f => x.out('TRIMANGEES' + f.path, f.dir ? C.dir : null, f.path)); }, 'find <name> [folder]');
  def('grep search', 'Find text inside files', async (a, x) => { const r = await API.grep(resolvePath(a[1] || '~', x.cwd), a[0] || ''); if (!r.length) return x.out('No file contains that.', C.dim); r.forEach(f => { x.out(`${f.path}  (${f.count}×)`, C.acc, f.path); x.out('   …' + f.snippet + '…', C.dim); }); }, 'grep <text> [folder]');
  def('open start', 'Open a file, folder, app or website', async (a, x) => { const t = a.join(' '); if (/^https?:\/\//.test(t) || /^[\w-]+\.(com|org|in|net|io)/.test(t)) return Apps.open('browser', { url: /^https?:/.test(t) ? t : 'https://' + t }); const p = resolvePath(t || '.', x.cwd); const st = await API.stat(p).catch(() => null); if (st) return Tri.openFile(p, st.dir); const id = appFind(t); if (id) return Apps.open(id); throw new Error('Nothing called ' + t); }, 'open <file | folder | app | website>');
  def('edit notepad', 'Edit a file in TriPad', (a, x) => Apps.open('notepad', a[0] ? { path: resolvePath(a[0], x.cwd) } : {}), 'edit <file>');
  def('code', 'Open TriCode', (a, x) => Apps.open('code', a[0] ? { path: resolvePath(a[0], x.cwd) } : {}), 'code [file.html]');
  def('explorer files', 'Open this folder in Files', (a, x) => Apps.open('explorer', { path: resolvePath(a[0], x.cwd) }));
  def('zip', 'Compress into a ZIP file', async (a, x) => { if (!a.length) throw new Error('Name some files'); await TriZip.compress(a.map(f => resolvePath(f, x.cwd)), x.cwd, x.win && x.win.body); x.changed(); }, 'zip <files or folders...>');
  def('unzip', 'Extract a ZIP file', async (a, x) => { const d = await TriZip.extract(resolvePath(a[0], x.cwd)); x.out('Extracted to ' + d, C.ok); x.changed(); }, 'unzip <file.zip>');
  def('du disk df', 'Pendrive space', async (a, x) => { const u = await API.driveUsage(); if (!u.ok) throw new Error('No pendrive'); x.out(`${fmtSize(u.free)} free of ${fmtSize(u.total)} (${Math.round(u.used / u.total * 100)}% used)`, C.ok); u.parts.filter(p => p.bytes).sort((m, n) => n.bytes - m.bytes).forEach(p => x.out(`  ${fmtSize(p.bytes).padStart(9)}  ${p.label}`)); });
  // --- apps & store
  def('apps', 'List apps', (a, x) => { const l = Apps.all().filter(p => !a[0] || p.name.toLowerCase().includes(a[0].toLowerCase())); x.cols(l.map(p => [p.name, p.installed ? C.app : C.ok, null])); x.out(`${l.length} apps · "run <name>" opens one`, C.dim); });
  def('run launch', 'Open an app (or run a .trish script)', async (a, x) => { if (a[0] && /\.trish$/i.test(a[0])) return CMDS.source.fn(a, x); const id = appFind(a.join(' ')); if (!id) throw new Error('No app called ' + a.join(' ') + '. Try: apps'); Apps.open(id); x.out('Opened ' + Apps.list[id].name, C.dim); }, 'run <app name>');
  def('ps windows', 'List open windows', (a, x) => { WM.wins.forEach((w, i) => x.out(`${String(i + 1).padStart(2)}  ${w.title || w.appId}${w.state === 'min' ? '  (minimised)' : ''}`)); if (!WM.wins.length) x.out('No windows open.', C.dim); });
  def('kill close', 'Close a window by number (or "all")', (a, x) => { if (a[0] === 'all') { WM.wins.filter(w => w !== x.win).forEach(w => WM.close(w)); return; } const w = WM.wins[+a[0] - 1]; if (!w) throw new Error('No window ' + a[0]); WM.close(w); }, 'kill <number | all>');
  def('lib library', 'The TrimangeesStore library of 100 apps', async (a, x) => {
    const idx = await TriLibrary.index(); const inst = await TriLibrary.installed(); const has = new Set(inst.map(i => i.libId)); const [sub, ...rest] = a;
    if (sub === 'install' || sub === 'add') { const ids = rest[0] === 'all' ? idx.apps.map(p => p.id) : rest[0] === 'cat' ? idx.apps.filter(p => p.cat.toLowerCase().startsWith(rest.slice(1).join(' ').toLowerCase())).map(p => p.id) : rest; for (const id of ids) { const p = idx.apps.find(q => q.id === id || q.name.toLowerCase() === id.toLowerCase()); if (!p) { x.out('Not in the library: ' + id, C.err); continue; } await TriLibrary.install(p.id); x.out('✓ Installed ' + p.name, C.ok); } return; }
    if (sub === 'remove' || sub === 'uninstall') { for (const id of rest) { const l = inst.find(i => i.libId === id); if (l) { await TriStoreAPI.uninstall(l.file); x.out('Removed ' + l.name, C.dim); } } return; }
    if (sub === 'open') return TriLibrary.open(rest[0]);
    if (sub === 'cats') { const c = {}; idx.apps.forEach(p => c[p.cat] = (c[p.cat] || 0) + 1); Object.entries(c).forEach(([k, v]) => x.out(`  ${String(v).padStart(3)}  ${k}`)); return; }
    const q = (sub === 'search' ? rest.join(' ') : sub || '').toLowerCase(); let cat = null;
    for (const p of idx.apps.filter(p => !q || `${p.id} ${p.name} ${p.cat} ${p.desc}`.toLowerCase().includes(q))) { if (p.cat !== cat) { cat = p.cat; x.out('\n' + cat, C.acc); } x.out(`  ${has.has(p.id) ? '✓' : ' '} ${p.icon} ${p.id.padEnd(16)} ${p.name}`, has.has(p.id) ? C.ok : null); }
    x.out('\nlib install <id>   lib install cat <category>   lib open <id>   lib remove <id>   lib cats', C.dim);
  }, 'lib [search words] | lib install <id...> | lib install cat Games | lib open <id> | lib remove <id> | lib cats');
  def('store', 'Open TrimangeesStore', (a, x) => Apps.open('store', a[0] ? { tab: a[0] } : {}), 'store [library|discover|installed]');
  def('install', 'Install an .html file (or a library app) as an app', async (a, x) => { const t = a[0]; if (!t) throw new Error('install <file.html | library id>'); const p = resolvePath(t, x.cwd); if (/\.html?$/i.test(t) && await API.exists(p)) { const html = await API.readText(p); const name = a[1] || TriStoreUtil.nameFromHtml(html, baseName(p)); await TriStoreAPI.install(name, baseName(p), html, TriStoreUtil.iconFromHtml(html)); return x.out('✓ Installed ' + name + ' — it is in Start', C.ok); } return CMDS.lib.fn(['install', ...a], x); }, 'install <file.html> [name]  or  install <library id>');
  def('uninstall', 'Remove an installed app', async (a, x) => { const l = (await API.readJSON('/Apps/apps.json', [])).find(p => p.name.toLowerCase() === a.join(' ').toLowerCase() || p.file === a[0] || p.libId === a[0]); if (!l) throw new Error('Not installed: ' + a.join(' ')); await TriStoreAPI.uninstall(l.file); x.out('Removed ' + l.name, C.dim); });
  // --- people & messages
  def('notify', 'Show a notification', (a, x) => Notify.push({ app: 'TriShell', icon: I.A.terminal(), title: a[0] || 'TriShell', body: a.slice(1).join(' ') }), 'notify "Title" message');
  def('mail', 'TriMail: inbox, or send a mail', async (a, x) => {
    if (a[0] === 'send') { const to = (a[1] || '').split(',').filter(Boolean); const dash = a.indexOf('--'); const subject = a.slice(2, dash < 0 ? 3 : dash).join(' '); const body = dash < 0 ? a.slice(3).join(' ') : a.slice(dash + 1).join(' '); if (!to.length) throw new Error('mail send <Tarun,Arjun> <subject> -- <message>'); const r = await TriMailService.send({ to, subject, body }); return x.out(r.queued ? 'Saved to the outbox (offline)' : '✓ Sent to ' + to.join(', '), C.ok); }
    await TriMailService.open(); const l = Object.values(TriMailService.data.msgs).filter(m => m.folder === 'inbox').sort((m, n) => n.t - m.t).slice(0, 15); if (!l.length) return x.out('Inbox is empty.', C.dim); l.forEach(m => x.out(`${m.read ? ' ' : '●'} ${new Date(m.t).toLocaleDateString()}  ${m.from.padEnd(8)} ${m.subject || '(no subject)'}`, m.read ? null : C.acc));
  }, 'mail   |   mail send Tarun,Arjun "Subject" -- message');
  def('whoami', 'Who is signed in', (a, x) => x.out(me()));
  def('users', 'List accounts', async (a, x) => (await API.accounts().catch(() => [{ name: 'Adithya' }, { name: 'Tarun' }, { name: 'Arjun' }])).forEach(u => x.out(u.name + (u.name === me() ? '  (you)' : ''))));
  // --- weather & sky
  def('weather', 'Current weather and forecast', async (a, x) => { const w = TriWeather.get() || (await TriWeather.load(), TriWeather.get()); if (!w) throw new Error('No forecast (offline?)'); const c = w.current; const city = (Settings.get('city') || {}).name || ''; x.out(`${city}: ${Math.round(c.temperature_2m)}°C, feels ${Math.round(c.apparent_temperature)}°C · humidity ${c.relative_humidity_2m}% · wind ${Math.round(c.wind_speed_10m)} km/h${c.pressure_msl ? ' · ' + Math.round(c.pressure_msl) + ' hPa' : ''}${w.offline ? '  (saved, offline)' : ''}`, C.ok); if (w.daily) w.daily.time.slice(0, 5).forEach((d, i) => x.out(`  ${new Date(d).toLocaleDateString([], { weekday: 'short' })}  ${Math.round(w.daily.temperature_2m_max[i])}° / ${Math.round(w.daily.temperature_2m_min[i])}°  rain ${w.daily.precipitation_probability_max[i]}%`)); });
  def('sky clouds', 'Which clouds to look for', (a, x) => { const w = TriWeather.get(); const f = w && TriSky.forecast(w); if (!f) throw new Error('No forecast yet'); if (!f.list.length) return x.out(f.clear ? 'Clear skies ahead.' : 'Not much cloud expected.', C.dim); f.list.forEach(c => x.out(`  ${c.name.padEnd(14)} ${c.label.padEnd(12)} ~${c.at}  · ${c.why}`, c.score >= 70 ? C.warn : null)); });
  // --- system
  def('settings', 'Read or change a setting', (a, x) => { if (!a[0]) return Apps.open('settings'); if (a[0] === 'get') return x.out(JSON.stringify(Settings.get(a[1]))); if (a[0] === 'set') { let v = a.slice(2).join(' '); try { v = JSON.parse(v); } catch {} Settings.set(a[1], v); return x.out(`${a[1]} = ${JSON.stringify(v)}`, C.ok); } Apps.open('settings', { page: a[0] }); }, 'settings [page] | settings get <key> | settings set <key> <value>');
  def('theme', 'Dark or light mode', (a, x) => { Settings.set('theme', a[0] === 'light' ? 'light' : a[0] === 'dark' ? 'dark' : Settings.get('theme') === 'dark' ? 'light' : 'dark'); x.out('Theme: ' + Settings.get('theme'), C.ok); }, 'theme [dark|light]');
  def('wallpaper', 'Set the wallpaper', (a, x) => { if (!a[0] || a[0] === 'default') Settings.set('wallpaper', 'alpenglow'); else Settings.set('wallpaper', resolvePath(a[0], x.cwd)); }, 'wallpaper <picture> | wallpaper default');
  def('night', 'Night light on/off', (a, x) => { Settings.set('nightMode', 'manual'); Settings.set('nightLight', a[0] ? a[0] === 'on' : !Settings.get('nightLight')); x.out('Night light ' + (Settings.get('nightLight') ? 'on' : 'off'), C.ok); }, 'night [on|off]');
  def('focus dnd', 'Focus (do not disturb) on/off', (a, x) => { Settings.set('focus', a[0] ? a[0] === 'on' : !Settings.get('focus')); x.out('Focus ' + (Settings.get('focus') ? 'on' : 'off'), C.ok); });
  def('volume', 'Set the volume (VM)', async (a, x) => { const r = await API.setVolume(+a[0]).catch(e => ({ ok: false, error: e.message })); x.out(r.ok === false ? r.error || 'Not available here' : 'Volume ' + a[0], r.ok === false ? C.err : C.ok); }, 'volume <0-100>');
  def('lock', 'Lock the screen', () => Shell.lock());
  def('logout signout', 'Sign out', () => Shell.signOut());
  def('restart reboot', 'Restart TrimangeesOS Max', () => Shell.power('restart'));
  def('shutdown poweroff', 'Shut down (shutdown eject = also eject the pendrive)', a => Shell.power('shutdown', { eject: a[0] === 'eject' }));
  def('backup', 'Restore points', async (a, x) => { if (a[0] === 'now') { const r = await API.backupCreate({ user: me(), keep: Settings.get('backupKeep') || 5, note: 'From TriShell' }); return x.out(r.ok ? `✓ Restore point made (${fmtSize(r.bytes)})` : r.error, r.ok ? C.ok : C.err); } const l = await API.backups(me()); if (!l.length) return x.out('No restore points yet. "backup now" makes one.', C.dim); l.forEach(b => x.out(`  ${new Date(b.time).toLocaleString()}  ${fmtSize(b.bytes).padStart(9)}  ${b.note || ''}`)); }, 'backup | backup now');
  def('update', 'TriUpdate: version and updates', async (a, x) => { const s = Shell.status || {}; x.out(`TrimangeesOS Max ${s.version} (${s.systemFrom || 'built-in'})`, C.ok); const f = await API.updScan().catch(() => []); if (!f.length) return x.out('No .triupdate files found on the pendrive.', C.dim); f.forEach(u => x.out(`  ${u.name}  ${u.path}`, C.acc)); if (a[0] === 'install' && f[0]) { x.out('Installing ' + f[0].name + ' — TrimangeesOS Max will restart…', C.warn); await API.updApplyFile(f[0].path, true); } }, 'update | update install');
  def('sysinfo neofetch about', 'About this system', async (a, x) => { const s = Shell.status || {}, d = s.drive || {}; const idx = await TriLibrary.index(); const logo = ['      /\\      ', '     /  \\     ', '    / /\\ \\    ', '   / /  \\ \\   ', '  /_/____\\_\\  ']; const info = [`${me()}@trimangees`, `OS: TrimangeesOS Max ${s.version || ''} "Alpenglow"`, `Host: ${s.host === 'exe' ? 'Windows app' : s.host === 'vm' ? 'VirtualBox (Linux)' : s.host || 'browser'}`, `Pendrive: ${d.ok ? fmtSize(d.free) + ' free of ' + fmtSize(d.total) : 'not found'}`, `Apps: ${Apps.all().length} (${idx.apps.length} in the library)`, `Windows open: ${WM.wins.length}`]; logo.forEach((l, i) => x.out(l + (info[i] || ''), i < 1 ? C.acc : null)); info.slice(logo.length).forEach(l => x.out(' '.repeat(14) + l)); });
  // --- handy
  def('clip', 'Copy text to the clipboard (or show history)', async (a, x) => { if (a.length) { await navigator.clipboard.writeText(a.join(' ')); return x.out('Copied.', C.ok); } TriAccess.clipPanel(); });
  def('say speak', 'Read text aloud', a => TriAccess.readAloud(a.join(' ')), 'say <text>');
  def('calc', 'Calculator', (a, x) => { const e = a.join(' ').replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**'); if (!/^[\d\s+\-*/().,%e*]+$|Math\./.test(e)) throw new Error('Only numbers and + - * / ^ ( )'); x.out(String(Function('"use strict";return (' + e.replace(/,/g, '') + ')')()), C.ok); }, 'calc 12 * (3 + 4)');
  def('date time', 'Date and time', (a, x) => x.out(new Date().toLocaleString([], { dateStyle: 'full', timeStyle: 'medium' })));
  def('history', 'Commands you typed', (a, x) => x.hist.forEach((c, i) => x.out(String(i + 1).padStart(4) + '  ' + c)));
  def('sleep wait', 'Wait some seconds (useful in scripts)', a => new Promise(r => setTimeout(r, Math.min(600, +a[0] || 1) * 1000)), 'sleep <seconds>');
  def('source', 'Run a .trish script (one command per line)', async (a, x) => { const p = resolvePath(a[0], x.cwd); const lines = (await API.readText(p)).split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')); for (const l of lines) { x.out('› ' + l, C.dim); await TriShell.exec(l, x); } }, 'source script.trish   (lines starting with # are comments)');
  def('sh bash cmd', 'Run a command in the computer\'s own shell', async (a, x) => { if (API.demo) throw new Error('Not in the demo'); const r = await API.term(a.join(' '), (Shell.status.drive.root || '') + x.cwd); if (r.out) x.out(r.out.replace(/\x1b\[[0-9;]*m/g, '').replace(/\n$/, ''), r.code ? C.err : null); }, 'sh <command>  — bash in the VM, cmd on Windows');
  def('js', 'Run JavaScript inside the OS (for experts)', async (a, x) => { const v = await Function('Tri', 'API', 'Apps', 'Settings', '"use strict";return (async () => (' + a.join(' ') + '))()')(Tri, API, Apps, Settings); x.out(typeof v === 'string' ? v : JSON.stringify(v, null, 1) ?? 'undefined', C.ok); }, 'js 1 + 1   or   js Settings.get("theme")');
  def('help ?', 'List commands', (a, x) => {
    if (a[0]) { const c = CMDS[a[0]]; if (!c) throw new Error('No command ' + a[0]); x.out(`${a[0]} — ${c.help}`, C.acc); if (c.usage) x.out('  ' + c.usage); return; }
    const groups = { Files: 'ls cd pwd tree cat head touch mkdir rm cp mv echo find grep open edit code explorer zip unzip du', 'Apps & store': 'apps run ps kill lib store install uninstall', 'People & weather': 'mail notify whoami users weather sky', System: 'settings theme wallpaper night focus volume lock logout restart shutdown backup update sysinfo', Handy: 'clip say calc date history sleep source sh js clear help guide' };
    for (const [g, l] of Object.entries(groups)) { x.out('\n' + g, C.acc); x.cols(l.split(' ').map(n => [n, C.ok, null]), 12); }
    x.out('\nType "help <command>" for details. Tab completes names. Use > to save output to a file, | grep to filter, && to chain.', C.dim);
  });
  def('clear cls', 'Clear the screen', (a, x) => x.clear());
  def('exit', 'Close TriShell', (a, x) => x.win && WM.close(x.win));

  async function exec(line, x) {
    line = line.trim(); if (!line) return;
    if (line.includes('&&')) { for (const part of line.split('&&')) await exec(part, x); return; }
    let redirect = null; const m = /\s(>>?)\s*("[^"]+"|\S+)\s*$/.exec(line); if (m && !line.startsWith('js ')) { redirect = { append: m[1] === '>>', file: m[2].replace(/"/g, '') }; line = line.slice(0, m.index); }
    let filter = null; const pm = /\|\s*(grep|head|count)\s*(.*)$/.exec(line); if (pm) { filter = { k: pm[1], v: pm[2].trim() }; line = line.slice(0, pm.index).trim(); }
    const [name, ...args] = split(line); const cmd = CMDS[name.toLowerCase()];
    if (!cmd) { const id = appFind(line); if (id) { Apps.open(id); return x.out('Opened ' + Apps.list[id].name, C.dim); } throw new Error(`Unknown command "${name}". Type help to see them all.`); }
    if (!redirect && !filter) return cmd.fn(args, x);
    const buf = []; const sub = { ...x, out: (t, col) => buf.push(String(t)), cols: l => l.forEach(i => buf.push(i[0])), clear() {} };
    await cmd.fn(args, sub); let text = buf.join('\n').split('\n');
    if (filter) text = filter.k === 'grep' ? text.filter(l => l.toLowerCase().includes(filter.v.toLowerCase())) : filter.k === 'head' ? text.slice(0, +filter.v || 10) : [String(text.filter(Boolean).length)];
    if (redirect) { const p = resolvePath(redirect.file, x.cwd); const prev = redirect.append ? await API.readText(p).catch(() => '') : ''; await API.write(p, prev + text.join('\n') + '\n'); x.out(`Saved to ${baseName(p)}`, C.dim); x.changed(); }
    else text.forEach(l => x.out(l));
  }
  const TriShell = {
    exec, commands: CMDS, resolvePath, split,
    // run a command and return its text output (used by apps through the SDK)
    async capture(line, cwd) { const buf = []; const x = { cwd: cwd || `/Users/${me()}`, hist: [], win: null, out: t => buf.push(String(t)), cols: l => buf.push(l.map(i => i[0]).join('  ')), clear() {}, changed() { Bus.emit('fs:changed'); } }; try { await TriShell.exec(line, x); } catch (e) { buf.push('Error: ' + e.message); } return buf.join('\n'); }
  };
  window.TriShell = TriShell;

  // the terminal window
  Apps.register('trishell', {   // 2.2: was 'TriTerminal'; 'Terminal' is now the real Linux terminal
    name: 'TriShell', keywords: 'trishell triterminal friendly console command shell talk', icon: () => I.A.terminal(), width: 900, height: 560, contentBg: false,
    launch(win, args) {
      win.body.style.background = '#0c0f17';
      const out = h('div', { class: 'tsh', tabIndex: -1 }); const promptEl = h('span', { class: 'tsh-p' }); const inp = h('input', { class: 'tsh-in', spellcheck: false, autocomplete: 'off' });
      const line = h('div', { class: 'tsh-line' }, promptEl, inp); out.append(line); win.body.append(out);
      const hist = Settings.get('shHistory') || []; let hi = hist.length;
      const x = { cwd: args.cwd || `/Users/${me()}`, hist, win,
        out(t, color, path) { const s = h('div', { class: 'tsh-o', text: String(t) }); if (color) s.style.color = color; if (path) { s.classList.add('tsh-link'); s.title = 'Click to open'; s.onclick = async () => { const st = await API.stat(path).catch(() => null); if (st) Tri.openFile(path, st.dir); }; } out.insertBefore(s, line); out.scrollTop = out.scrollHeight; },
        cols(items, w) { const width = w || Math.min(28, Math.max(...items.map(i => i[0].length)) + 2); const row = h('div', { class: 'tsh-o tsh-cols', style: { gridTemplateColumns: `repeat(auto-fill, minmax(${width}ch, 1fr))` } }); for (const [t, c, p] of items) { const s = h('span', { text: t }); if (c) s.style.color = c; if (p) { s.classList.add('tsh-link'); s.onclick = async () => { const st = await API.stat(p).catch(() => null); if (st) Tri.openFile(p, st.dir); }; } row.append(s); } out.insertBefore(row, line); out.scrollTop = out.scrollHeight; },
        clear() { while (out.firstChild !== line) out.firstChild.remove(); }, changed() { Bus.emit('fs:changed'); }
      };
      const setPrompt = () => { const home = `/Users/${me()}`; const where = x.cwd === home ? 'Home' : x.cwd.startsWith(home + '/') ? x.cwd.slice(home.length + 1).split('/').slice(-2).join(' › ') : (x.cwd === '/' ? 'TRIMANGEES' : x.cwd.split('/').pop()); promptEl.title = 'TRIMANGEES' + x.cwd; promptEl.innerHTML = `<span style="color:#ff9b5c">${esc(me())}</span> <span style="color:#7d869e">in</span> <span style="color:#6ab8ff">📁 ${esc(where)}</span> <span style="color:#5cf2a8">›</span>`; };
      x.out(`Hi ${me()}! 👋  I'm TriShell. Tell me what you want in plain English — or use short commands if you like.`, C.acc);
      x.out('Try:  show my files  ·  make a folder called storms  ·  open hail dodge  ·  is it going to rain?  ·  help', C.dim);
      setPrompt();
      async function run(c) {
        x.out(promptEl.textContent + ' ' + c, '#fff');
        if (c.trim()) { hist.push(c); if (hist.length > 200) hist.shift(); hi = hist.length; Settings.set('shHistory', hist); }
        inp.disabled = true; line.style.opacity = .5;
        try { await TriShell.exec(c, x); } catch (e) { x.out(e.message, C.err); }
        if (!win.el.isConnected) return; inp.disabled = false; line.style.opacity = 1; setPrompt(); inp.focus(); out.scrollTop = out.scrollHeight;
      }
      async function complete() {
        const v = inp.value; const parts = split(v); const last = v.endsWith(' ') ? '' : (parts[parts.length - 1] || '');
        let opts;
        if (parts.length <= 1 && !v.endsWith(' ')) opts = Object.keys(CMDS).filter(k => k.startsWith(last));
        else if (parts[0] === 'run' || parts[0] === 'launch') opts = Apps.all().map(a => a.name).filter(n => n.toLowerCase().startsWith(last.toLowerCase()));
        else if (parts[0] === 'lib' && parts.length >= 2) opts = (await TriLibrary.index()).apps.map(a => a.id).filter(n => n.startsWith(last));
        else { const dir = last.includes('/') ? last.slice(0, last.lastIndexOf('/') + 1) : ''; const base = last.slice(dir.length); const l = await API.list(resolvePath(dir || '.', x.cwd)).catch(() => []); opts = l.filter(f => f.name.toLowerCase().startsWith(base.toLowerCase())).map(f => dir + f.name + (f.dir ? '/' : '')); }
        if (opts.length === 1) { const o = opts[0].includes(' ') ? `"${opts[0]}"` : opts[0]; inp.value = v.slice(0, v.length - last.length) + o + (o.endsWith('/') ? '' : ' '); }
        else if (opts.length > 1) { x.out(promptEl.textContent + ' ' + v, '#888'); x.cols(opts.slice(0, 80).map(o => [o, null, null])); }
      }
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { const c = inp.value; inp.value = ''; run(c); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) inp.value = hist[--hi]; }
        else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length - 1) inp.value = hist[++hi]; else { hi = hist.length; inp.value = ''; } }
        else if (e.key === 'Tab') { e.preventDefault(); complete(); }
        else if (e.ctrlKey && e.key === 'l') { e.preventDefault(); x.clear(); }
        else if (e.ctrlKey && e.key === 'c' && !getSelection().toString()) { x.out(promptEl.textContent + ' ' + inp.value + '^C', '#888'); inp.value = ''; }
      });
      out.addEventListener('mouseup', () => { if (!getSelection().toString()) inp.focus(); });
      win.onargs = a => { if (a.cwd) { x.cwd = a.cwd; setPrompt(); } if (a.run) run(a.run); if (a.type) { inp.value = a.type; inp.focus(); } };
      setTimeout(() => { inp.focus(); if (args.run) run(args.run); if (args.type) inp.value = args.type; }, 100);
    }
  });

  // "Open in TriShell" from Files, and ">" commands from Search
  document.addEventListener('contextmenu', () => {}, true);
  window.TriOpenTerminal = path => Apps.open('trishell', { cwd: path });
})();
