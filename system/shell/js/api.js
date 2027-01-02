// TrimangeesOS Max — API layer
// Talks to the system server (inside the VM). If no server is found (e.g. opened as a plain web page),
// it switches to Demo mode: an in-memory TriFS so the desktop can still be tried out.
(function () {
  const enc = encodeURIComponent;
  const J = r => r.json();

  const Remote = {
    demo: false,
    async get(p) { const r = await fetch(p, { cache: 'no-store' }); if (!r.ok && r.status !== 200) { const e = await r.json().catch(() => ({})); throw new Error(e.error || r.statusText); } return r.json(); },
    async post(p, body) { const r = await fetch(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || r.statusText); return j; },
    status() { return this.get('/api/status'); },
    sys() { return this.get('/api/sys'); },
    net() { return this.get('/api/net'); },
    rescan() { return this.post('/api/drive/rescan'); },
    guest() { return this.post('/api/drive/guest'); },
    accounts() { return this.get('/api/accounts'); },
    login(name, pin) { return this.post('/api/accounts/login', { name, pin }); },
    logout() { return this.post('/api/accounts/logout'); },
    setPin(name, oldPin, pin) { return this.post('/api/accounts/setpin', { name, oldPin, pin }); },
    list(path) { return this.get('/api/fs/list?path=' + enc(path)); },
    stat(path) { return this.get('/api/fs/stat?path=' + enc(path)); },
    async exists(path) { return (await this.get('/api/fs/exists?path=' + enc(path))).exists; },
    url(path) { return '/api/fs/read?path=' + enc(path) + '&t=' + Date.now(); },
    async readText(path) { const r = await fetch('/api/fs/read?path=' + enc(path), { cache: 'no-store' }); if (!r.ok) throw new Error('Cannot open ' + path); return r.text(); },
    async readJSON(path, fallback) {
      let text; try { text = await this.readText(path); } catch { return fallback; }   // missing: use the default
      try { return JSON.parse(text); } catch {}
      // 2.4: the file is there but broken (cut off by a power cut or a pulled stick): use the last good copy
      const i = path.lastIndexOf('/'), bak = path.slice(0, i + 1) + '.' + path.slice(i + 1) + '.bak';
      try { const v = JSON.parse(await this.readText(bak)); console.warn('[TrimangeesOS] restored from backup:', path); this.write(path, JSON.stringify(v, null, 2)).catch(() => {}); return v; } catch { return fallback; }
    },
    async write(path, data) { const r = await fetch('/api/fs/write?path=' + enc(path), { method: 'POST', body: data }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Write failed'); return true; },
    writeJSON(path, obj) { return this.write(path, JSON.stringify(obj, null, 2)); },
    mkdir(path) { return this.post('/api/fs/mkdir', { path }); },
    // 2.9.9: make a folder only if it isn't there yet (mkdir itself always makes a new "Name (2)" next to an existing one)
    async ensureDir(path) { if (await this.exists(path).catch(() => false)) return { ok: true, name: path.split('/').pop(), existed: true }; return this.mkdir(path); },
    rename(from, to) { return this.post('/api/fs/rename', { from, to }); },
    move(from, toDir) { return this.post('/api/fs/move', { from, toDir }); },
    copy(from, toDir) { return this.post('/api/fs/copy', { from, toDir }); },
    del(path) { return this.post('/api/fs/delete', { path }); },
    trash(path, user) { return this.post('/api/fs/trash', { path, user }); },
    restore(user, item) { return this.post('/api/fs/restore', { user, item }); },
    search(path, q) { return this.get('/api/fs/search?path=' + enc(path) + '&q=' + enc(q)); },
    term(cmd, cwd) { return this.post('/api/term', { cmd, cwd }); },
    power(action) { return this.post('/api/power', { action }); },
    display() { return this.get('/api/display'); },
    setDisplay(mode) { return this.post('/api/display', { mode }); },
    volume() { return this.get('/api/volume'); },
    setVolume(level, muted) { return this.post('/api/volume', { level, muted }); },
    updInfo() { return this.get('/api/update/info'); },
    driveUsage() { return this.get('/api/drive/usage'); },
    grep(path, q) { return this.get('/api/fs/grep?path=' + enc(path) + '&q=' + enc(q)); },
    backups(user) { return this.get('/api/backup/list?user=' + enc(user)); },
    backupCreate(o) { return this.post('/api/backup/create', o); },
    backupRestore(o) { return this.post('/api/backup/restore', o); },
    backupDelete(o) { return this.post('/api/backup/delete', o); },
    updScan() { return this.get('/api/update/scan'); },
    driveSpeed() { return this.post('/api/drive/speedtest'); },
    driveCheck() { return this.post('/api/drive/check'); },
    driveCleanup(what) { return this.post('/api/drive/cleanup', { what }); },
    async updApplyFile(path, remove) { return this.post('/api/update/apply?path=' + enc(path) + (remove ? '&remove=1' : '')); },
    async updUpload(blob) { const r = await fetch('/api/update/apply', { method: 'POST', body: blob }); const j = await r.json(); if (!r.ok) throw new Error(j.error); return j; },
    updRollback() { return this.post('/api/update/rollback'); },
    updFactory() { return this.post('/api/update/factory'); },
    updCheck(repo) { return this.post('/api/update/check', { repo }); },
    updDownload(url, name) { return this.post('/api/update/download', { url, name }); },
    appUrl(file) { return '/apps/' + enc(file); }
  };

  // ---------------- Demo backend (in-memory) ----------------
  const files = new Map();   // path -> { dir, data (string|Blob), mtime }
  const now = () => Date.now();
  function norm(p) { p = ('/' + (p || '')).replace(/\\/g, '/').replace(/\/+/g, '/'); if (p.length > 1) p = p.replace(/\/$/, ''); return p; }
  function parent(p) { p = norm(p); return p.lastIndexOf('/') <= 0 ? '/' : p.slice(0, p.lastIndexOf('/')); }
  function base(p) { return norm(p).split('/').pop(); }
  function mk(p) { p = norm(p); if (files.has(p)) return; if (p !== '/') mk(parent(p)); files.set(p, { dir: true, mtime: now() }); }
  function put(p, data) { mk(parent(p)); files.set(norm(p), { dir: false, data, mtime: now() }); }
  function uniq(p) { if (!files.has(norm(p))) return norm(p); const d = parent(p), n = base(p), i = n.lastIndexOf('.'); const b = i > 0 ? n.slice(0, i) : n, e = i > 0 ? n.slice(i) : ''; for (let k = 2; ; k++) { const c = norm(d + '/' + b + ' (' + k + ')' + e); if (!files.has(c)) return c; } }
  function children(p) { p = norm(p); const pre = p === '/' ? '/' : p + '/'; return [...files.keys()].filter(k => k !== p && k.startsWith(pre) && !k.slice(pre.length).includes('/')); }
  function moveTree(a, b) { a = norm(a); b = norm(b); for (const k of [...files.keys()]) if (k === a || k.startsWith(a + '/')) { const v = files.get(k); files.delete(k); files.set(b + k.slice(a.length), v); } }
  function copyTree(a, b) { a = norm(a); b = norm(b); for (const k of [...files.keys()]) if (k === a || k.startsWith(a + '/')) files.set(b + k.slice(a.length), { ...files.get(k), mtime: now() }); }
  const size = v => v.dir ? 0 : (typeof v.data === 'string' ? new Blob([v.data]).size : (v.data && v.data.size) || 0);
  const blobUrls = new Map();
  const demoPins = {};

  (function seed() {
    for (const d of ['/Apps', '/Updates', '/RecycleBin']) mk(d);
    for (const u of ['Adithya', 'Tarun', 'Arjun']) {
      for (const f of ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos', '.tri']) mk(`/Users/${u}/${f}`);
      mk('/RecycleBin/' + u);
      put(`/Users/${u}/Documents/Welcome to TrimangeesOS Max.txt`, `Hi ${u}!\n\nThis is DEMO mode — files here vanish when the page reloads.\nInside the VirtualBox VM everything is saved on the TRIMANGEES pendrive.\n\nShortcuts:  Win = Start · Win+E = Files · Win+I = Settings · Win+L = Lock\n            Win+Tab = Task View · Win+Arrows = Snap · Alt+Tab = Switch\n`);
      put(`/Users/${u}/Documents/Storm log.txt`, '19 Dec — towering cumulus building over Whitefield by 3 pm.\nAnvil spreading east. Possible Cb by evening.\n');
      mk(`/Users/${u}/Documents/Projects`);
      put(`/Users/${u}/Desktop/Ideas.txt`, 'TrimangeesOS Max ideas:\n- TriMeet video calls\n- TriKeep sticky notes  ✔\n');
    }
    put('/Apps/apps.json', '[]');
  })();

  const Demo = {
    demo: true,
    async status() { return { product: 'TrimangeesOS Max', version: '1.0.0', systemFrom: 'demo (web preview)', drive: { ok: true, demo: true, root: 'Demo memory', source: 'Browser memory (demo)', total: 64e9, free: 51e9 }, hostname: 'trimangees-demo', platform: 'web', pendingUpdates: [] }; },
    async sys() { const m = 8 * 2 ** 30; return { cpu: 6 + Math.round(Math.random() * 14), cpus: 4, cpuModel: 'Virtual CPU (demo)', mem: { total: m, free: m * (0.55 + Math.random() * 0.05) }, uptime: performance.now() / 1000, kernel: 'demo', arch: 'x64', battery: null, disk: { total: 64e9, free: 51e9 } }; },
    async net() { return { connected: navigator.onLine, interfaces: [{ name: 'web', ip: '—' }] }; },
    async rescan() { return { ok: true }; }, async guest() { return { ok: true }; },
    async accounts() { return [{ name: 'Adithya', color: '#ff8a3d', hasPin: !!demoPins.Adithya }, { name: 'Tarun', color: '#3d9bff', hasPin: !!demoPins.Tarun }, { name: 'Arjun', color: '#36c98e', hasPin: !!demoPins.Arjun }]; },
    async login(name, pin) { if (demoPins[name]) return demoPins[name] === pin ? { ok: true } : { ok: false, error: 'That PIN is incorrect. Try again.' }; if (!/^\d{4,8}$/.test(pin || '')) return { ok: false, needPin: true, error: 'Create a 4–8 digit PIN first.' }; demoPins[name] = pin; return { ok: true }; },
    async logout() { return { ok: true }; },
    async setPin(name, oldPin, pin) { if (demoPins[name] && demoPins[name] !== oldPin) return { ok: false, error: 'Current PIN is wrong.' }; demoPins[name] = pin; return { ok: true }; },
    async list(p) { if (!files.has(norm(p))) throw new Error('Folder not found'); return children(p).map(k => { const v = files.get(k); return { name: base(k), dir: v.dir, size: size(v), mtime: v.mtime }; }); },
    async stat(p) { const v = files.get(norm(p)); if (!v) throw new Error('Not found'); return { dir: v.dir, size: size(v), mtime: v.mtime }; },
    async exists(p) { return files.has(norm(p)); },
    url(p) { const v = files.get(norm(p)); if (!v || v.dir) return ''; const key = norm(p) + ':' + v.mtime; if (!blobUrls.has(key)) blobUrls.set(key, URL.createObjectURL(typeof v.data === 'string' ? new Blob([v.data], { type: 'text/plain' }) : v.data)); return blobUrls.get(key); },
    async readText(p) { const v = files.get(norm(p)); if (!v || v.dir) throw new Error('Cannot open ' + p); return typeof v.data === 'string' ? v.data : v.data.text(); },
    async readJSON(p, fb) { try { return JSON.parse(await this.readText(p)); } catch { return fb; } },
    async write(p, data) { put(p, data instanceof Blob || typeof data === 'string' ? data : new Blob([data])); return true; },
    writeJSON(p, o) { return this.write(p, JSON.stringify(o, null, 2)); },
    async mkdir(p) { const u = uniq(p); mk(u); return { ok: true, name: base(u) }; },
    async ensureDir(p) { if (files.has(norm(p))) return { ok: true, name: base(p), existed: true }; return this.mkdir(p); },
    async rename(a, b) { if (files.has(norm(b))) return { ok: false, error: 'An item with that name already exists.' }; moveTree(a, b); return { ok: true }; },
    async move(a, dir) { moveTree(a, uniq(dir + '/' + base(a))); return { ok: true }; },
    async copy(a, dir) { copyTree(a, uniq(dir + '/' + base(a))); return { ok: true }; },
    async del(p) { for (const k of [...files.keys()]) if (k === norm(p) || k.startsWith(norm(p) + '/')) files.delete(k); return { ok: true }; },
    async trash(p, user) { const id = now() + '-' + Math.random().toString(36).slice(2, 6) + '__' + base(p); const dst = `/RecycleBin/${user}/${id}`; moveTree(p, dst); files.get(dst).original = norm(p); return { ok: true }; },
    async restore(user, item) { const src = `/RecycleBin/${user}/${item}`; const v = files.get(src); const orig = (v && v.original) || `/Users/${user}/Desktop/${item.replace(/^\d+-\w+__/, '')}`; moveTree(src, uniq(orig)); return { ok: true }; },
    async search(p, q) { q = q.toLowerCase(); const pre = norm(p) === '/' ? '/' : norm(p) + '/'; return [...files.keys()].filter(k => k.startsWith(pre) && base(k).toLowerCase().includes(q) && !k.includes('/.') && !k.startsWith('/RecycleBin')).slice(0, 60).map(k => ({ name: base(k), dir: files.get(k).dir, path: k })); },
    async term(cmd, cwd) {
      cwd = cwd || '/'; const [c, ...a] = cmd.trim().split(/\s+/); const arg = a.join(' ');
      const r = (out, nc) => ({ out, code: 0, cwd: nc || cwd });
      switch (c) {
        case 'help': return r('Demo terminal commands: help, ls, cd, pwd, cat, echo, mkdir, touch, date, whoami, neofetch, clear\nThe real VM terminal runs bash with every Linux command.\n');
        case 'ls': return r(children(arg ? (arg.startsWith('/') ? arg : cwd + '/' + arg) : cwd).map(k => base(k) + (files.get(k).dir ? '/' : '')).join('  ') + '\n');
        case 'pwd': return r(cwd + '\n');
        case 'cd': { const t = !arg ? '/' : arg === '..' ? parent(cwd) : norm(arg.startsWith('/') ? arg : cwd + '/' + arg); return files.has(t) && files.get(t).dir ? r('', t) : { out: 'cd: no such directory: ' + arg + '\n', code: 1, cwd }; }
        case 'cat': try { return r(await this.readText(arg.startsWith('/') ? arg : cwd + '/' + arg) + '\n'); } catch { return { out: 'cat: ' + arg + ': not found\n', code: 1, cwd }; }
        case 'echo': return r(arg + '\n'); case 'date': return r(new Date().toString() + '\n'); case 'whoami': return r('tri\n');
        case 'mkdir': mk(norm(cwd + '/' + arg)); return r(''); case 'touch': put(norm(cwd + '/' + arg), ''); return r('');
        case 'neofetch': return r('        /\\        tri@trimangees-demo\n       /  \\       ------------------\n      / /\\ \\      OS: TrimangeesOS Max 1.0.0 "Alpenglow"\n     / /  \\ \\     Kernel: web preview\n    /_/____\\_\\    Shell: TriTerminal\n                  Storage: TRIMANGEES pendrive\n');
        default: return { out: c + ': command not available in demo mode (works in the VM)\n', code: 127, cwd };
      }
    },
    async power() { return { ok: false, error: 'Demo mode — nothing to power off.' }; },
    async display() { return { ok: false, modes: [] }; }, async setDisplay() { return { ok: false }; },
    async volume() { return { ok: false }; }, async setVolume() { return { ok: false }; },
    async grep(p, q) { q = q.toLowerCase(); const out = []; for (const [k, v] of files) if (!v.dir && k.startsWith(p) && typeof v.data === 'string' && v.data.toLowerCase().includes(q)) { const i = v.data.toLowerCase().indexOf(q); out.push({ name: k.split('/').pop(), path: k, count: 1, snippet: v.data.slice(Math.max(0, i - 40), i + 60) }); } return out; },
    async backups() { return []; }, async backupCreate() { return { ok: false, error: 'Restore points work on the pendrive, not in the demo.' }; }, async backupRestore() { return { ok: false }; }, async backupDelete() { return { ok: true }; }, async updScan() { return []; },
    async driveUsage() { const t = 32 * 2 ** 30, used = [...files.values()].reduce((s, v) => s + (v.dir ? 0 : size(v)), 0); return { ok: true, total: t, free: t - used - 3e9, used: used + 3e9, other: 3e9, files: files.size, parts: [{ key: 'user:Adithya', label: "Adithya's files", color: '#ff8a3d', bytes: used }, { key: 'system', label: 'System & app cache', color: '#ffd23d', bytes: 0 }] }; },
    async driveSpeed() { await new Promise(r => setTimeout(r, 900)); return { ok: true, write: 38.4, read: 112.7, verified: true }; },
    async driveCheck() { return { ok: true, checked: 4, fixed: [], missing: [] }; },
    async driveCleanup() { return { ok: true, removed: 0 }; },
    async updInfo() { return { version: '1.0.0', from: 'demo', history: [], canRollback: false, pending: [] }; },
    async updApplyFile() { throw new Error('Updates install inside the VM.'); }, async updUpload() { throw new Error('Updates install inside the VM.'); },
    async updRollback() { return { ok: false, error: 'Demo' }; }, async updFactory() { return { ok: false }; },
    async updCheck() { return { ok: true, latest: null, newer: false }; }, async updDownload() { return { ok: false }; },
    appUrl(file) { return this.url('/Apps/' + file); }
  };

  window.TriAPI = {
    async init() {
      try {
        const r = await fetch('/api/status', { cache: 'no-store' });
        if (r.ok && (r.headers.get('content-type') || '').includes('json')) { const s = await r.json(); if (s.product) { window.API = Remote; return s; } }
      } catch {}
      window.API = Demo; return Demo.status();
    }
  };
})();
