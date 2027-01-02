// TrimangeesOS Max — system server
// Serves the desktop shell and gives it access to the pendrive (TriFS), the terminal,
// power, display, sound and the TriUpdate engine. Uses only Node built-ins (no npm install).
'use strict';
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.bmp': 'image/bmp', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.flac': 'audio/flac', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.mkv': 'video/x-matroska', '.mov': 'video/quicktime', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.csv': 'text/csv; charset=utf-8'
};
const ACCOUNTS = [
  { name: 'Adithya', color: '#ff8a3d' },
  { name: 'Tarun', color: '#3d9bff' },
  { name: 'Arjun', color: '#36c98e' }
];
const USER_FOLDERS = ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos'];

function run(cmd, args, opts = {}) {
  return new Promise(res => {
    execFile(cmd, args, { timeout: opts.timeout || 15000, maxBuffer: 8 << 20, env: opts.env || process.env }, (err, out, errOut) =>
      res({ ok: !err, out: String(out || ''), err: String(errOut || (err && err.message) || '') }));
  });
}
function cmpVer(a, b) {
  const pa = String(a).split('.').map(n => parseInt(n, 10) || 0), pb = String(b).split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);   // 2.9.9.1 > 2.9.9
  return 0;
}

exports.start = function start(opts) {
  let drive = opts.drive;
  let guest = false;               // true when running without the pendrive (temporary storage)
  const sys = opts.sys;
  const isLinux = process.platform === 'linux';
  const hasTriUser = isLinux && fs.existsSync('/home/tri');
  let currentUser = null;
  const tokens = new Map();         // token -> account name

  const dataRoot = () => drive.ok ? drive.root : (guest ? path.join(os.tmpdir(), 'trimangees-guest') : null);

  async function ensureLayout() {
    const root = dataRoot(); if (!root) return;
    for (const d of ['Apps', 'Updates', 'RecycleBin', 'Users']) await fsp.mkdir(path.join(root, d), { recursive: true });
    for (const a of ACCOUNTS) {
      for (const f of USER_FOLDERS) await fsp.mkdir(path.join(root, 'Users', a.name, f), { recursive: true });
      await fsp.mkdir(path.join(root, 'Users', a.name, '.tri'), { recursive: true });
      await fsp.mkdir(path.join(root, 'RecycleBin', a.name), { recursive: true });
      const welcome = path.join(root, 'Users', a.name, 'Documents', 'Welcome to TrimangeesOS Max.txt');
      if (!fs.existsSync(welcome)) {
        await fsp.writeFile(welcome, `Hi ${a.name}!\n\nEverything you save in TrimangeesOS Max lives on the TRIMANGEES pendrive,\nin the folder TrimangeesOS-Max\\Users\\${a.name}. You can open these files from Windows too.\n\nShortcuts:  Win = Start · Win+E = Files · Win+I = Settings · Win+L = Lock\n            Win+Tab = Task View · Win+Arrows = Snap · Alt+Tab = Switch · Ctrl+Shift+Esc = Task Manager\n`);
      }
    }
    const appsJson = path.join(root, 'Apps', 'apps.json');
    if (!fs.existsSync(appsJson)) await fsp.writeFile(appsJson, '[]');
  }

  // ---------- path safety: every TriFS path is relative to the data root ----------
  function resolve(p) {
    const root = dataRoot();
    if (!root) throw Object.assign(new Error('No drive'), { code: 'NODRIVE' });
    const clean = path.normalize('/' + String(p || '/').replace(/\\/g, '/')).replace(/^([/\\])+/, '');
    const full = path.resolve(root, clean);
    if (full !== root && !full.startsWith(root + path.sep)) throw new Error('Path outside TriFS');
    return full;
  }

  // ---------- helpers ----------
  function send(res, code, body, type = 'application/json; charset=utf-8') {
    res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
  }
  function readBody(req, limit = 4 * 1024 * 1024 * 1024) {
    return new Promise((ok, bad) => {
      const chunks = []; let size = 0;
      req.on('data', c => { size += c.length; if (size > limit) { bad(new Error('Too large')); req.destroy(); } else chunks.push(c); });
      req.on('end', () => ok(Buffer.concat(chunks)));
      req.on('error', bad);
    });
  }
  async function json(req) { const b = await readBody(req, 50 * 1024 * 1024); return b.length ? JSON.parse(b.toString('utf8')) : {}; }
  function serveFile(req, res, file, download) {
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) return send(res, 404, { error: 'Not found' });
      const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
      const range = req.headers.range;
      const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
      if (download) headers['Content-Disposition'] = 'attachment; filename="' + path.basename(file).replace(/"/g, '') + '"';
      if (range) {                       // needed for seeking in videos / music
        const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
        const start = m[1] ? parseInt(m[1], 10) : 0;
        const end = m[2] ? parseInt(m[2], 10) : st.size - 1;
        res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
        fs.createReadStream(file, { start, end }).pipe(res);
      } else {
        res.writeHead(200, { ...headers, 'Content-Length': st.size });
        fs.createReadStream(file).pipe(res);
      }
    });
  }
  function diskInfo() {
    const root = dataRoot();
    try { const s = fs.statfsSync(root); return { total: s.blocks * s.bsize, free: s.bavail * s.bsize }; }
    catch { return { total: 0, free: 0 }; }
  }
  // Old unpacked copies of the Windows app (TrimangeesOS-Max-runtime\<version>) left behind by earlier versions.
  // Only folders that the launcher made (they hold ready.txt) and only on the pendrive, never on C:.
  function runtimeInfo() {
    const rtRoot = process.env.TRI_RUNTIME_ROOT, cur = process.env.TRI_RUNTIME_CUR;
    if (!rtRoot || !cur || path.basename(rtRoot) !== 'TrimangeesOS-Max-runtime' || /^c:/i.test(rtRoot)) return { root: null, old: [] };
    let old = [];
    try { old = fs.readdirSync(rtRoot).map(n => path.join(rtRoot, n)).filter(d => path.resolve(d) !== path.resolve(cur) && fs.existsSync(path.join(d, 'ready.txt'))); } catch {}
    return { root: rtRoot, old };
  }
  async function readJSON(f, def) { try { return JSON.parse(await fsp.readFile(f, 'utf8')); } catch { return def; } }
  // 2.4: save like Windows does — write a temporary file, flush it to the drive, then swap it in.
  // A power cut or a pulled USB stick can no longer leave a half-written file. For .json files the previous
  // good copy is kept as a hidden ".name.bak" next to it, and /api/fs/read falls back to it if a file is broken.
  async function safeWrite(f, data) {
    const tmp = path.join(path.dirname(f), '.' + path.basename(f) + '.' + process.pid + '.tmp');
    const fh = await fsp.open(tmp, 'w');
    try { await fh.writeFile(data); await fh.sync().catch(() => {}); } finally { await fh.close(); }
    if (/\.json$/i.test(f) && fs.existsSync(f)) {
      try { const old = await fsp.readFile(f, 'utf8'); JSON.parse(old); await fsp.writeFile(path.join(path.dirname(f), '.' + path.basename(f) + '.bak'), old); } catch {}
    }
    try { await fsp.rename(tmp, f); }
    catch { await fsp.copyFile(tmp, f); await fsp.unlink(tmp).catch(() => {}); }   // some USB file systems refuse to rename over a file
  }
  global.__triSafeWrite = safeWrite;
  async function copyRecursive(src, dst) {
    const st = await fsp.stat(src);
    if (st.isDirectory()) {
      await fsp.mkdir(dst, { recursive: true });
      for (const n of await fsp.readdir(src)) await copyRecursive(path.join(src, n), path.join(dst, n));
    } else await fsp.copyFile(src, dst);
  }
  async function uniqueName(full) {
    if (!fs.existsSync(full)) return full;
    const dir = path.dirname(full), ext = path.extname(full), base = path.basename(full, ext);
    for (let i = 2; ; i++) { const c = path.join(dir, `${base} (${i})${ext}`); if (!fs.existsSync(c)) return c; }
  }
  async function moveAny(src, dst) {
    try { await fsp.rename(src, dst); }
    catch (e) { await copyRecursive(src, dst); await fsp.rm(src, { recursive: true, force: true }); } // across mounts
  }

  // ---------- accounts (PINs stored hashed on the pendrive) ----------
  const accFile = () => path.join(dataRoot(), 'Users', 'accounts.json');
  async function loadAcc() { try { return JSON.parse(await fsp.readFile(accFile(), 'utf8')); } catch { return {}; } }
  async function saveAcc(a) { await fsp.writeFile(accFile(), JSON.stringify(a, null, 2)); }
  const hashPin = (pin, salt) => crypto.scryptSync(String(pin), salt, 32).toString('hex');

  // ---------- CPU usage sampling ----------
  let lastCpu = os.cpus().map(c => c.times), cpuPct = 0;
  setInterval(() => {
    const now = os.cpus().map(c => c.times); let idle = 0, total = 0;
    now.forEach((t, i) => { const p = lastCpu[i] || t; const tt = Object.keys(t).reduce((s, k) => s + t[k] - p[k], 0); total += tt; idle += t.idle - p.idle; });
    cpuPct = total ? Math.round(100 * (1 - idle / total)) : 0; lastCpu = now;
  }, 1500).unref();

  // ---------- terminal ----------
  async function term(cmd, cwd) {
    const root = dataRoot();
    let dir = cwd && fs.existsSync(cwd) ? cwd : (root || os.homedir());
    if (process.platform === 'win32') {
      const m = /^\s*cd\s+(.+)$/i.exec(cmd);
      if (m) { const t = path.resolve(dir, m[1].replace(/"/g, '')); if (fs.existsSync(t)) return { out: '', code: 0, cwd: t }; return { out: 'The system cannot find the path specified.\n', code: 1, cwd: dir }; }
      return new Promise(ok => execFile('cmd', ['/c', cmd], { cwd: dir, timeout: 60000, maxBuffer: 4 << 20 }, (e, o, er) => ok({ out: String(o) + String(er), code: e ? (e.code || 1) : 0, cwd: dir })));
    }
    const marker = '__TRICWD__' + crypto.randomBytes(4).toString('hex');
    const script = `cd ${JSON.stringify(dir)} 2>/dev/null\n${cmd}\n__rc=$?\nprintf '\\n${marker}%s\\n' "$(pwd)"\nexit $__rc`;
    const [bin, args] = hasTriUser ? ['runuser', ['-u', 'tri', '--', 'bash', '-c', script]] : ['bash', ['-c', script]];
    return new Promise(ok => {
      const p = spawn(bin, args, { env: { ...process.env, TERM: 'dumb', HOME: hasTriUser ? '/home/tri' : os.homedir(), COLUMNS: '120' } });
      let out = '';
      const add = d => { if (out.length < 1 << 20) out += d.toString(); };
      p.stdout.on('data', add); p.stderr.on('data', add);
      const t = setTimeout(() => { p.kill('SIGKILL'); out += '\n[TriTerminal] Stopped after 60 seconds.\n'; }, 60000);
      p.on('close', code => {
        clearTimeout(t);
        const i = out.lastIndexOf('\n' + marker);
        let newCwd = dir;
        if (i > -1) { newCwd = out.slice(i + marker.length + 1).trim() || dir; out = out.slice(0, i); }
        ok({ out, code, cwd: newCwd });
      });
    });
  }

  // ---------- display / sound (Linux VM) ----------
  const xEnv = { ...process.env, DISPLAY: ':0', XAUTHORITY: '/home/tri/.Xauthority' };
  async function xrandr(args) {
    return hasTriUser ? run('runuser', ['-u', 'tri', '--', 'env', 'DISPLAY=:0', 'XAUTHORITY=/home/tri/.Xauthority', 'xrandr', ...args])
                      : run('xrandr', args, { env: xEnv });
  }
  async function machineSet(key, val) {
    const root = dataRoot(); if (!root) return;
    const f = path.join(root, '.machine.json'); let m = {};
    try { m = JSON.parse(await fsp.readFile(f, 'utf8')); } catch {}
    m[key] = val; await fsp.writeFile(f, JSON.stringify(m, null, 2));
  }

  // ---------- TriUpdate engine ----------
  const updRoot = () => path.join(dataRoot(), 'System');
  async function updHistory() { try { return JSON.parse(await fsp.readFile(path.join(dataRoot(), 'Updates', 'history.json'), 'utf8')); } catch { return []; } }
  async function applyUpdate(pkgFile) {
    const work = path.join(os.tmpdir(), 'triupdate-' + Date.now());
    await fsp.mkdir(work, { recursive: true });
    try {
      const x = await run('tar', ['-xzf', pkgFile, '-C', work], { timeout: 120000 });
      if (!x.ok) throw new Error('This is not a valid .triupdate file (could not unpack it).');
      const man = JSON.parse(await fsp.readFile(path.join(work, 'manifest.json'), 'utf8').catch(() => { throw new Error('manifest.json is missing from the update.'); }));
      if (man.product !== 'TrimangeesOS Max') throw new Error('This update is for "' + man.product + '", not TrimangeesOS Max.');
      if (!fs.existsSync(path.join(work, 'shell', 'index.html')) || !fs.existsSync(path.join(work, 'server', 'server.js')))
        throw new Error('The update is incomplete (needs shell/ and server/).');
      if (man.minVersion && cmpVer(sys.version, man.minVersion) < 0) throw new Error('Install version ' + man.minVersion + ' first.');
      await fsp.writeFile(path.join(work, 'version.json'), JSON.stringify({ product: man.product, version: man.version, codename: man.codename || '', date: man.date || '' }, null, 2));
      await fsp.rm(path.join(work, 'manifest.json'), { force: true });
      // Stage on the pendrive, then swap. Only System/ changes — Users/, Apps/, Updates/ are never touched.
      const root = dataRoot(), next = path.join(root, 'System.new'), cur = updRoot(), old = path.join(root, 'System.old');
      await fsp.rm(next, { recursive: true, force: true });
      await copyRecursive(work, next);
      // 2.9: a restore point of the version that is running now (the newest 3 are kept)
      if (global.__triMakeRestorePoint) await global.__triMakeRestorePoint(cur, sys.version).catch(e => console.error('[restore point]', e.message));
      await fsp.rm(old, { recursive: true, force: true }).catch(() => {});
      // 2.0.7: Windows (the pendrive in VirtualBox) refuses to rename a folder while any file in it is open.
      // Stop a running Chrome/Windows-apps install first, try a few times, and if it still refuses, update in place.
      if (global.__triStopNativeSetup && global.__triStopNativeSetup()) await new Promise(r => setTimeout(r, 2500));
      const tryRename = async (a, b) => { for (let i = 0; i < 6; i++) { try { await fsp.rename(a, b); return true; } catch (e) { if (i === 5) return false; await new Promise(r => setTimeout(r, 1500)); } } };
      let swapped = !fs.existsSync(cur) || await tryRename(cur, old);
      if (swapped) { if (!await tryRename(next, cur)) { await copyRecursive(next, cur); await fsp.rm(next, { recursive: true, force: true }).catch(() => {}); } }
      else {   // in place: keep a copy for rollback, then write the new files over the old ones
        if (!fs.existsSync(old)) await copyRecursive(cur, old).catch(() => {});
        await copyRecursive(next, cur);
        await fsp.rm(next, { recursive: true, force: true }).catch(() => {});
      }
      const hist = await updHistory();
      hist.unshift({ version: man.version, from: sys.version, date: new Date().toISOString(), notes: man.notes || '' });
      await fsp.writeFile(path.join(root, 'Updates', 'history.json'), JSON.stringify(hist.slice(0, 50), null, 2));
      return { ok: true, version: man.version, notes: man.notes || '' };
    } finally { fsp.rm(work, { recursive: true, force: true }).catch(() => {}); }
  }
  function restartSoon() { setTimeout(() => process.exit(75), 700); } // systemd (VM) or the app (exe) restarts us

  // ---------- routes ----------
  const routes = {
    'GET /api/status': async () => {
      const root = dataRoot();
      let pending = [];
      if (root) try { pending = (await fsp.readdir(path.join(root, 'Updates'))).filter(f => f.endsWith('.triupdate')); } catch {}
      return {
        product: 'TrimangeesOS Max', version: sys.version, systemFrom: sys.from, safeMode: !!sys.safeMode, safeBoot: !!global.__triSafeBoot,
        drive: { ok: drive.ok, guest, root, source: drive.source || null, reason: drive.reason || null, ...(root ? diskInfo() : {}) },
        hostname: os.hostname(), platform: process.platform, host: process.env.TRI_HOST || (isLinux ? 'vm' : 'folder'), pendingUpdates: pending, currentUser
      };
    },
    'POST /api/drive/rescan': async () => {
      drive = opts.findDrive(); if (drive.ok) { guest = false; await ensureLayout(); }
      return { ok: drive.ok, reason: drive.reason };
    },
    'POST /api/drive/guest': async () => { guest = true; await ensureLayout(); return { ok: true }; },
    'GET /api/sys': async () => {
      let battery = null;
      try { const b = fs.readdirSync('/sys/class/power_supply').find(n => n.startsWith('BAT'));
        if (b) battery = { level: parseInt(fs.readFileSync(`/sys/class/power_supply/${b}/capacity`, 'utf8'), 10), status: fs.readFileSync(`/sys/class/power_supply/${b}/status`, 'utf8').trim() }; } catch {}
      return { cpu: cpuPct, cpus: os.cpus().length, cpuModel: (os.cpus()[0] || {}).model, mem: { total: os.totalmem(), free: os.freemem() },
        uptime: os.uptime(), kernel: os.release(), arch: os.arch(), battery, disk: dataRoot() ? diskInfo() : null };
    },
    'GET /api/net': async () => {
      const ifs = os.networkInterfaces(); const list = [];
      for (const [n, a] of Object.entries(ifs)) for (const x of a) if (!x.internal && x.family === 'IPv4') list.push({ name: n, ip: x.address });
      return { connected: list.length > 0, interfaces: list };
    },

    // accounts
    'GET /api/accounts': async () => { const a = dataRoot() ? await loadAcc() : {}; return ACCOUNTS.map(x => ({ ...x, hasPin: !!(a[x.name] && a[x.name].hash) })); },
    'POST /api/accounts/login': async (req) => {
      const { name, pin } = await json(req); const acc = ACCOUNTS.find(a => a.name === name); if (!acc) return { ok: false, error: 'Unknown account' };
      const all = await loadAcc(); const rec = all[name];
      if (rec && rec.hash) { if (hashPin(pin, rec.salt) !== rec.hash) return { ok: false, error: 'That PIN is incorrect. Try again.' }; }
      else { if (!/^\d{4,8}$/.test(String(pin || ''))) return { ok: false, needPin: true, error: 'Create a 4–8 digit PIN first.' };
        const salt = crypto.randomBytes(8).toString('hex'); all[name] = { salt, hash: hashPin(pin, salt) }; await saveAcc(all); }
      const token = crypto.randomBytes(16).toString('hex'); tokens.set(token, name); currentUser = name; try { triPicker.onLogin(name); } catch {} return { ok: true, token };
    },
    'POST /api/accounts/setpin': async (req) => {
      const { name, oldPin, pin } = await json(req); const all = await loadAcc(); const rec = all[name];
      if (rec && rec.hash && hashPin(oldPin, rec.salt) !== rec.hash) return { ok: false, error: 'Current PIN is wrong.' };
      if (!/^\d{4,8}$/.test(String(pin))) return { ok: false, error: 'PIN must be 4–8 digits.' };
      const salt = crypto.randomBytes(8).toString('hex'); all[name] = { salt, hash: hashPin(pin, salt) }; await saveAcc(all); return { ok: true };
    },
    'POST /api/accounts/logout': async () => { currentUser = null; return { ok: true }; },

    // TriFS
    'GET /api/fs/list': async (req, u) => {
      const dir = resolve(u.searchParams.get('path')); const out = [];
      for (const ent of await fsp.readdir(dir, { withFileTypes: true })) {
        try { const st = await fsp.stat(path.join(dir, ent.name)); out.push({ name: ent.name, dir: st.isDirectory(), size: st.size, mtime: st.mtimeMs }); } catch {}
      }
      return out;
    },
    'GET /api/fs/stat': async (req, u) => { const st = await fsp.stat(resolve(u.searchParams.get('path'))); return { dir: st.isDirectory(), size: st.size, mtime: st.mtimeMs }; },
    'GET /api/fs/exists': async (req, u) => ({ exists: fs.existsSync(resolve(u.searchParams.get('path'))) }),
    // 2.5: the file picker for Chrome and other programs hands them real paths on the drive
    'GET /api/fs/real': async (req, u) => ({ path: resolve(u.searchParams.get('path') || '/') }),
    'GET /api/fs/fromreal': async (req, u) => { const root = dataRoot(); const r = path.resolve(u.searchParams.get('real') || ''); if (!root || !(r + path.sep).startsWith(path.resolve(root) + path.sep)) return { path: null }; return { path: '/' + path.relative(root, r).split(path.sep).join('/') }; },
    'POST /api/fs/write': async (req, u) => { const f = resolve(u.searchParams.get('path')); await fsp.mkdir(path.dirname(f), { recursive: true }); const body = await readBody(req); if (global.__triKeepVersion && fs.existsSync(f)) await global.__triKeepVersion(f); await safeWrite(f, body); return { ok: true }; },
    'POST /api/fs/mkdir': async (req) => { const { path: p } = await json(req); const f = await uniqueName(resolve(p)); await fsp.mkdir(f, { recursive: true }); return { ok: true, name: path.basename(f) }; },
    'POST /api/fs/rename': async (req) => { const { from, to } = await json(req); const t = resolve(to); if (fs.existsSync(t)) return { ok: false, error: 'An item with that name already exists.' }; await moveAny(resolve(from), t); return { ok: true }; },
    'POST /api/fs/move': async (req) => { const { from, toDir } = await json(req); const src = resolve(from); const dst = await uniqueName(path.join(resolve(toDir), path.basename(src))); await moveAny(src, dst); return { ok: true }; },
    'POST /api/fs/copy': async (req) => { const { from, toDir } = await json(req); const src = resolve(from); const dst = await uniqueName(path.join(resolve(toDir), path.basename(src))); await copyRecursive(src, dst); return { ok: true }; },
    'POST /api/fs/delete': async (req) => { const { path: p } = await json(req); const f = resolve(p); if (f === dataRoot()) throw new Error('Refusing to delete the drive root'); await fsp.rm(f, { recursive: true, force: true }); return { ok: true }; },
    'POST /api/fs/trash': async (req) => {
      const { path: p, user } = await json(req); const src = resolve(p);
      if (global.__triKeyMaxPath && global.__triKeyMaxPath(src)) { await fsp.rm(src, { recursive: true, force: true }); return { ok: true, permanent: true }; }   // Key-Max: no readable copy in the Recycle Bin
      const bin = resolve('/RecycleBin/' + (user || 'Shared'));
      await fsp.mkdir(bin, { recursive: true });
      const id = Date.now() + '-' + crypto.randomBytes(3).toString('hex'); const dst = path.join(bin, id + '__' + path.basename(src));
      await moveAny(src, dst);
      const idx = path.join(bin, '.index.json'); let m = {}; try { m = JSON.parse(await fsp.readFile(idx, 'utf8')); } catch {}
      m[path.basename(dst)] = { original: p, deleted: Date.now() }; await fsp.writeFile(idx, JSON.stringify(m)); return { ok: true };
    },
    'POST /api/fs/restore': async (req) => {
      const { user, item } = await json(req); const bin = resolve('/RecycleBin/' + user); const idx = path.join(bin, '.index.json');
      let m = {}; try { m = JSON.parse(await fsp.readFile(idx, 'utf8')); } catch {}
      const rec = m[item]; const orig = rec ? rec.original : '/Users/' + user + '/Desktop/' + item.replace(/^\d+-\w+__/, '');
      const dst = await uniqueName(resolve(orig)); await fsp.mkdir(path.dirname(dst), { recursive: true });
      await moveAny(path.join(bin, item), dst); delete m[item]; await fsp.writeFile(idx, JSON.stringify(m)); return { ok: true };
    },
    // ---------- search inside files (1.4) ----------
    'GET /api/fs/grep': async (req, u) => {
      const base = resolve(u.searchParams.get('path') || '/'); const q = (u.searchParams.get('q') || '').toLowerCase(); const out = []; const t0 = Date.now();
      const TEXT = /\.(txt|md|markdown|rtf|html?|tridoc|trish|csv|tsv|json|js|ts|css|py|c|h|cpp|java|ino|xml|ya?ml|ini|log|bat|sh|vcf|ics|svg|url|tex|srt|lua|rb|go|rs|kt|swift)$/i;
      async function walk(d, depth) {
        if (depth > 7 || out.length >= 80 || Date.now() - t0 > 6000) return;
        let ents; try { ents = await fsp.readdir(d, { withFileTypes: true }); } catch { return; }
        for (const e of ents) {
          if (e.name.startsWith('.') || ['System', 'System.old', 'RecycleBin', 'Backups', 'node_modules'].includes(e.name)) continue;
          const full = path.join(d, e.name);
          if (e.isDirectory()) { await walk(full, depth + 1); continue; }
          if (!TEXT.test(e.name)) continue;
          let st; try { st = await fsp.stat(full); } catch { continue; } if (st.size > 2e6) continue;
          let t; try { t = await fsp.readFile(full, 'utf8'); } catch { continue; }
          if (/\.(html?|tridoc|svg)$/i.test(e.name)) t = t.replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
          const i = t.toLowerCase().indexOf(q); if (i < 0) continue;
          const count = t.toLowerCase().split(q).length - 1;
          out.push({ name: e.name, path: '/' + path.relative(dataRoot(), full).split(path.sep).join('/'), count, snippet: t.slice(Math.max(0, i - 50), i + q.length + 70).replace(/\s+/g, ' ').trim(), at: Math.max(0, i - 50) > 0 });
          if (out.length >= 80) return;
        }
      }
      if (q.length >= 2) await walk(base, 0);
      return out.sort((a, b) => b.count - a.count);
    },
    // ---------- restore points (1.4) ----------
    'GET /api/backup/list': async (req, u) => {
      const user = u.searchParams.get('user'); const root = dataRoot(); if (!root || !ACCOUNTS.find(a => a.name === user)) return [];
      const dir = path.join(root, 'Backups', user); let ids = []; try { ids = await fsp.readdir(dir); } catch {}
      const out = [];
      for (const id of ids) { const m = await readJSON(path.join(dir, id, 'backup.json'), null); if (m) out.push({ id, ...m }); }
      return out.sort((a, b) => b.time - a.time);
    },
    'POST /api/backup/create': async (req) => {
      const { user, folders, keep = 5, note = '' } = await json(req); const root = dataRoot();
      if (!root || !ACCOUNTS.find(a => a.name === user)) return { ok: false, error: 'Unknown account' };
      const src = path.join(root, 'Users', user); const list = (folders || ['Desktop', 'Documents', 'Pictures', 'Music', '.tri']).filter(f => /^[\w. ]+$/.test(f) && fs.existsSync(path.join(src, f)));
      let need = 0; async function sz(p) { let st; try { st = await fsp.stat(p); } catch { return 0; } if (!st.isDirectory()) return st.size; let s = 0; for (const n of await fsp.readdir(p)) s += await sz(path.join(p, n)); return s; }
      for (const f of list) need += await sz(path.join(src, f));
      const di = diskInfo(); if (di.free && need * 1.2 + 200e6 > di.free) return { ok: false, error: `Not enough space on the pendrive (needs ${Math.round(need / 1048576)} MB).` };
      const id = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19); const dst = path.join(root, 'Backups', user, id);
      for (const f of list) await copyRecursive(path.join(src, f), path.join(dst, f));
      const meta = { time: Date.now(), folders: list, bytes: need, note }; await fsp.writeFile(path.join(dst, 'backup.json'), JSON.stringify(meta));
      // keep only the newest `keep` restore points
      const all = (await fsp.readdir(path.join(root, 'Backups', user))).sort().reverse();
      for (const old of all.slice(Math.max(1, keep))) await fsp.rm(path.join(root, 'Backups', user, old), { recursive: true, force: true });
      return { ok: true, id, ...meta };
    },
    'POST /api/backup/restore': async (req) => {
      // copies the files of a restore point back; files made since then are kept, changed files go back to how they were
      const { user, id, folder } = await json(req); const root = dataRoot();
      if (!root || !ACCOUNTS.find(a => a.name === user) || !/^[\w-]+$/.test(id || '')) return { ok: false, error: 'Bad request' };
      const snap = path.join(root, 'Backups', user, id); if (!fs.existsSync(snap)) return { ok: false, error: 'Restore point not found' };
      const list = folder ? [folder].filter(f => /^[\w. ]+$/.test(f)) : (await fsp.readdir(snap)).filter(n => n !== 'backup.json');
      let n = 0; async function cp(s, d) { const st = await fsp.stat(s); if (st.isDirectory()) { await fsp.mkdir(d, { recursive: true }); for (const x of await fsp.readdir(s)) await cp(path.join(s, x), path.join(d, x)); } else { await fsp.copyFile(s, d); n++; } }
      for (const f of list) if (fs.existsSync(path.join(snap, f))) await cp(path.join(snap, f), path.join(root, 'Users', user, f));
      return { ok: true, files: n };
    },
    'POST /api/backup/delete': async (req) => {
      const { user, id } = await json(req); const root = dataRoot();
      if (!root || !ACCOUNTS.find(a => a.name === user) || !/^[\w-]+$/.test(id || '')) return { ok: false };
      await fsp.rm(path.join(root, 'Backups', user, id), { recursive: true, force: true }); return { ok: true };
    },
    // .triupdate files waiting in Updates/ or a user's Downloads
    'GET /api/update/scan': async () => {
      const root = dataRoot(); if (!root) return [];
      const dirs = [path.join(root, 'Updates'), ...ACCOUNTS.map(a => path.join(root, 'Users', a.name, 'Downloads')), ...ACCOUNTS.map(a => path.join(root, 'Users', a.name, 'Desktop'))];
      const out = [];
      for (const d of dirs) { let ents = []; try { ents = await fsp.readdir(d); } catch {} for (const n of ents) if (/\.triupdate$/i.test(n)) { const m = /(\d+(?:\.\d+){2,3})/.exec(n); out.push({ name: n, version: m ? m[1] : null, path: '/' + path.relative(root, path.join(d, n)).split(path.sep).join('/') }); } }
      return out;
    },
    'GET /api/fs/search': async (req, u) => {
      const base = resolve(u.searchParams.get('path') || '/'); const q = (u.searchParams.get('q') || '').toLowerCase(); const out = [];
      async function walk(d, depth) {
        if (depth > 6 || out.length >= 60) return;
        let ents; try { ents = await fsp.readdir(d, { withFileTypes: true }); } catch { return; }
        for (const e of ents) {
          if (e.name.startsWith('.') || e.name === 'System' || e.name === 'System.old' || e.name === 'RecycleBin') continue;
          const full = path.join(d, e.name);
          if (e.name.toLowerCase().includes(q)) out.push({ name: e.name, dir: e.isDirectory(), path: '/' + path.relative(dataRoot(), full).split(path.sep).join('/') });
          if (e.isDirectory()) await walk(full, depth + 1);
        }
      }
      if (q) await walk(base, 0); return out;
    },

    // terminal
    'POST /api/term': async (req) => { const { cmd, cwd } = await json(req); return term(String(cmd || ''), cwd); },

    // power
    'POST /api/power': async (req) => {
      const { action } = await json(req);
      if (process.env.TRI_HOST === 'exe') { setTimeout(() => process.exit(action === 'restart' ? 77 : 76), 400); return { ok: true }; }
      if (!isLinux) return { ok: false, error: 'Power control only works inside the VM.' };
      setTimeout(() => run('systemctl', [action === 'restart' ? 'reboot' : 'poweroff']), 600); return { ok: true };
    },

    // display
    'GET /api/display': async () => {
      const r = await xrandr(['-q']); if (!r.ok) return { ok: false, modes: [] };
      const modes = []; let current = null, output = null;
      for (const line of r.out.split('\n')) {
        const o = /^(\S+) connected/.exec(line); if (o && !output) output = o[1];
        const m = /^\s+(\d+x\d+)\s+(.*)$/.exec(line); if (m && output) { if (!modes.includes(m[1])) modes.push(m[1]); if (m[2].includes('*')) current = m[1]; }
      }
      return { ok: true, output, modes, current };
    },
    'POST /api/display': async (req) => {
      const { mode } = await json(req); if (!/^\d+x\d+$/.test(mode)) return { ok: false };
      const q = await routes['GET /api/display'](); if (!q.output) return { ok: false, error: 'No display found' };
      const r = await xrandr(['--output', q.output, '--mode', mode]); if (r.ok) await machineSet('resolution', mode);
      return { ok: r.ok, error: r.err };
    },

    // sound
    'GET /api/volume': async () => { const r = await run('amixer', ['get', 'Master']); const m = /\[(\d+)%\].*\[(on|off)\]/.exec(r.out); return m ? { ok: true, level: +m[1], muted: m[2] === 'off' } : { ok: false }; },
    'POST /api/volume': async (req) => { const { level, muted } = await json(req); const a = ['set', 'Master', Math.max(0, Math.min(100, level | 0)) + '%']; if (muted !== undefined) a.push(muted ? 'mute' : 'unmute'); const r = await run('amixer', a); return { ok: r.ok }; },

    // TriUpdate
    'GET /api/update/info': async () => {
      const root = dataRoot(); let pending = [];
      if (root) try { pending = (await fsp.readdir(path.join(root, 'Updates'))).filter(f => f.endsWith('.triupdate')); } catch {}
      return { version: sys.version, from: sys.from, safeMode: !!sys.safeMode, history: root ? await updHistory() : [],
        canRollback: !!root && (fs.existsSync(path.join(root, 'System.old', 'version.json')) || fs.existsSync(path.join(root, 'System', 'version.json'))), pending };
    },
    'POST /api/update/apply': async (req, u) => {
      let file = u.searchParams.get('path');
      if (file) file = resolve(file);
      else { file = path.join(os.tmpdir(), 'upload-' + Date.now() + '.triupdate'); await fsp.writeFile(file, await readBody(req)); }
      const r = await applyUpdate(file);
      if (u.searchParams.get('path') && u.searchParams.get('remove') === '1') {      // move installed package out of the inbox
        const done = path.join(dataRoot(), 'Updates', 'Installed'); await fsp.mkdir(done, { recursive: true });
        await moveAny(file, await uniqueName(path.join(done, path.basename(file)))).catch(() => {});
      }
      if (u.searchParams.get('restart') !== '0') restartSoon();
      return r;
    },
    'POST /api/update/rollback': async () => {
      const root = dataRoot(), cur = updRoot(), old = path.join(root, 'System.old'), tmp = path.join(root, 'System.swap');
      if (!fs.existsSync(old)) {        // first update ever: "previous version" is the built-in one
        if (!fs.existsSync(cur)) return { ok: false, error: 'Nothing to roll back to.' };
        await fsp.rename(cur, old); restartSoon(); return { ok: true };
      }
      await fsp.rm(tmp, { recursive: true, force: true });
      if (fs.existsSync(cur)) await fsp.rename(cur, tmp);
      await fsp.rename(old, cur);
      if (fs.existsSync(tmp)) await fsp.rename(tmp, old);
      restartSoon(); return { ok: true };
    },
    'POST /api/update/factory': async () => {   // use the version built into the ISO again (keeps all user data)
      const root = dataRoot(); await fsp.rm(path.join(root, 'System.old'), { recursive: true, force: true });
      if (fs.existsSync(updRoot())) await fsp.rename(updRoot(), path.join(root, 'System.old'));
      restartSoon(); return { ok: true };
    },
    'POST /api/update/check': async (req) => {
      const { repo } = await json(req);
      const r = await fetch(`https://api.github.com/repos/${repo || 'Adithya-Jayaraman/TrimangeesOS'}/releases?per_page=30`, { headers: { 'User-Agent': 'TriUpdate', Accept: 'application/vnd.github+json' } });
      if (!r.ok) return { ok: false, error: 'GitHub said ' + r.status };
      const rels = await r.json();
      for (const rel of rels.filter(r => /^max-v\d/.test(r.tag_name || '') && !r.draft).sort((a, b) => cmpVer(b.tag_name.slice(5), a.tag_name.slice(5)))) {
        const asset = (rel.assets || []).find(a => /max.*\.triupdate$/i.test(a.name) || a.name.endsWith('.triupdate'));
        if (asset) {
          const v = (rel.tag_name || '').replace(/^[^\d]*/, '');
          return { ok: true, latest: v, newer: cmpVer(v, sys.version) > 0, url: asset.browser_download_url, name: asset.name, notes: rel.body || '' };
        }
      }
      return { ok: true, latest: null, newer: false };
    },
    'POST /api/update/download': async (req) => {
      const { url, name } = await json(req);
      if (!/^https:\/\/(github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//.test(url)) return { ok: false, error: 'Only GitHub downloads are allowed.' };
      const r = await fetch(url, { headers: { 'User-Agent': 'TriUpdate' }, redirect: 'follow' });
      if (!r.ok) return { ok: false, error: 'Download failed: ' + r.status };
      const file = path.join(dataRoot(), 'Updates', path.basename(name || 'update.triupdate'));
      await fsp.writeFile(file, Buffer.from(await r.arrayBuffer()));
      return { ok: true, path: '/Updates/' + path.basename(file) };
    },
    // ---------- pendrive health (1.3) ----------
    'GET /api/drive/usage': async () => {
      const root = dataRoot(); if (!root) return { ok: false };
      const t0 = Date.now(); let files = 0;
      async function size(p) {
        let st; try { st = await fsp.lstat(p); } catch { return 0; }
        if (!st.isDirectory()) { files++; return st.size; }
        if (Date.now() - t0 > 20000) return 0;
        let sum = 0; let ents = []; try { ents = await fsp.readdir(p); } catch {}
        for (const n of ents) sum += await size(path.join(p, n));
        return sum;
      }
      const parts = [];
      for (const a of ACCOUNTS) parts.push({ key: 'user:' + a.name, label: a.name + "'s files", color: a.color, bytes: await size(path.join(root, 'Users', a.name)) });
      parts.push({ key: 'apps', label: 'Installed apps', color: '#9b6bff', bytes: await size(path.join(root, 'Apps')) });
      parts.push({ key: 'bin', label: 'Recycle Bin', color: '#8b96b0', bytes: await size(path.join(root, 'RecycleBin')) });
      parts.push({ key: 'updates', label: 'Update files', color: '#2bd4c9', bytes: await size(path.join(root, 'Updates')) });
      const sysBytes = (await size(path.join(root, 'System'))) + (await size(path.join(root, '.app-data')));
      parts.push({ key: 'system', label: 'System & app cache', color: '#ffd23d', bytes: sysBytes });
      parts.push({ key: 'oldsystem', label: 'Previous system (for rollback)', color: '#c48a2a', bytes: await size(path.join(root, 'System.old')), clean: true });
      const rt = runtimeInfo(); let oldRt = 0;
      for (const d of rt.old) oldRt += await size(d);
      if (rt.root) parts.push({ key: 'app', label: 'TrimangeesOS Max app (Windows)', color: '#5d7bff', bytes: await size(process.env.TRI_RUNTIME_CUR) });
      if (oldRt) parts.push({ key: 'runtime', label: 'Old app versions', color: '#e0344d', bytes: oldRt, clean: true, count: rt.old.length });
      const di = diskInfo(); const known = parts.reduce((s, p) => s + p.bytes, 0);
      return { ok: true, total: di.total, free: di.free, used: di.total - di.free, other: Math.max(0, di.total - di.free - known), parts, files, partial: Date.now() - t0 > 20000 };
    },
    'POST /api/drive/speedtest': async () => {
      const root = dataRoot(); if (!root) return { ok: false, error: 'No pendrive' };
      const f = path.join(root, '.tri-speedtest.tmp'); const size = 32 * 1024 * 1024; const buf = crypto.randomBytes(1024 * 1024);
      try {
        let t = process.hrtime.bigint(); const fd = await fsp.open(f, 'w');
        for (let i = 0; i < 32; i++) await fd.write(buf); await fd.sync(); await fd.close();
        const w = Number(process.hrtime.bigint() - t) / 1e9;
        t = process.hrtime.bigint(); const rd = await fsp.open(f, 'r'); const rb = Buffer.alloc(1024 * 1024); let ok = true;
        for (let i = 0; i < 32; i++) { await rd.read(rb, 0, rb.length, i * rb.length); if (i === 7 && !rb.equals(buf)) ok = false; } await rd.close();
        const r = Number(process.hrtime.bigint() - t) / 1e9;
        return { ok: true, write: size / w / 1048576, read: size / r / 1048576, verified: ok };
      } finally { await fsp.rm(f, { force: true }); }
    },
    'POST /api/drive/check': async () => {
      const root = dataRoot(); if (!root) return { ok: false, error: 'No pendrive' };
      const out = { checked: 0, fixed: [], missing: [] };
      for (const a of ACCOUNTS) for (const f of USER_FOLDERS) if (!fs.existsSync(path.join(root, 'Users', a.name, f))) out.missing.push(`Users/${a.name}/${f}`);
      await ensureLayout();
      const jsons = [path.join(root, 'Apps', 'apps.json')];
      for (const a of ACCOUNTS) { const d = path.join(root, 'Users', a.name, '.tri'); try { for (const n of await fsp.readdir(d)) if (n.endsWith('.json')) jsons.push(path.join(d, n)); } catch {} }
      for (const j of jsons) {
        out.checked++;
        try { JSON.parse(await fsp.readFile(j, 'utf8')); }
        catch (e) { if (e.code === 'ENOENT') continue; const bad = j + '.broken-' + Date.now(); await fsp.rename(j, bad); if (j.endsWith('apps.json')) await fsp.writeFile(j, '[]'); out.fixed.push(path.relative(root, j).split(path.sep).join('/')); }
      }
      return { ok: true, ...out };
    },
    'POST /api/drive/cleanup': async (req) => {
      const { what } = await json(req); const root = dataRoot(); if (!root) return { ok: false, error: 'No pendrive' };
      if (what === 'oldsystem') { await fsp.rm(path.join(root, 'System.old'), { recursive: true, force: true }); return { ok: true }; }
      if (what === 'runtime') { const rt = runtimeInfo(); for (const d of rt.old) await fsp.rm(d, { recursive: true, force: true }).catch(() => {}); return { ok: true, removed: rt.old.length }; }
      return { ok: false, error: 'Unknown clean-up' };
    },
    'GET /api/downloads-dir': async () => ({ dir: dataRoot() && currentUser ? path.join(dataRoot(), 'Users', currentUser, 'Downloads') : os.tmpdir() })
  };

  try { require('./isotweaks.js')(); } catch (e) { console.error('[isotweaks]', e.message); }
  try { Object.assign(routes, require('./native.js')({ resolve, json })); } catch (e) { console.error('[native]', e.message); }
  try { Object.assign(routes, require('./hw.js')({ json })); } catch (e) { console.error('[hw]', e.message); }
  try { Object.assign(routes, require('./display.js')({ json })); } catch (e) { console.error('[display]', e.message); }
  let triPicker = { onLogin() {} }; try { triPicker = require('./picker.js')({ dataRoot }); } catch (e) { console.error('[picker]', e.message); }
  try { Object.assign(routes, require('./v25.js')({ json, dataRoot })); } catch (e) { console.error('[v25]', e.message); }
  try { Object.assign(routes, require('./v29.js')({ json, dataRoot, resolve, routes, deps: { copyRecursive, updRoot, restartSoon, sys } })); } catch (e) { console.error('[v29]', e.message); }
  try { Object.assign(routes, require('./v292.js')({ json, dataRoot, resolve, routes })); } catch (e) { console.error('[v292]', e.message); }
  try { Object.assign(routes, require('./v296.js')({ json, dataRoot, resolve, routes })); } catch (e) { console.error('[v296]', e.message); }
  try { Object.assign(routes, require('./v297.js')({ json, dataRoot, resolve, routes })); } catch (e) { console.error('[v297]', e.message); }
  try { Object.assign(routes, require('./v299.js')({ json, dataRoot, resolve, routes })); } catch (e) { console.error('[v299]', e.message); }
  try { Object.assign(routes, require('./v300.js')({ json, dataRoot, resolve, routes })); } catch (e) { console.error('[v300]', e.message); }
  try { Object.assign(routes, require('./v303.js')({ json, dataRoot, resolve, routes })); } catch (e) { console.error('[v303]', e.message); }
  let linuxTerm = null; try { linuxTerm = require('./term.js')({ json, resolve }); Object.assign(routes, linuxTerm.routes); } catch (e) { console.error('[term]', e.message); }

  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://localhost');
    // Only accept local connections (the desktop runs on this same machine)
    const ip = req.socket.remoteAddress || '';
    if (!/^(::1|127\.|::ffff:127\.)/.test(ip) && !process.env.TRI_ALLOW_LAN) return send(res, 403, { error: 'Local only' });
    try {
      const key = req.method + ' ' + u.pathname;
      if (linuxTerm && req.method === 'GET' && u.pathname === '/api/term/stream') return linuxTerm.stream(req, res, u);
      if (req.method === 'GET' && u.pathname === '/api/v29/serial/stream' && global.__triSerialStream) return global.__triSerialStream(req, res, u);
      if (routes[key]) return send(res, 200, await routes[key](req, u));
      if (req.method === 'GET' && u.pathname === '/api/fs/read') return serveFile(req, res, resolve(u.searchParams.get('path')), u.searchParams.get('download') === '1');
      if (req.method === 'GET' && u.pathname.startsWith('/apps/')) return serveFile(req, res, resolve('/Apps/' + decodeURIComponent(u.pathname.slice(6))));
      if (req.method === 'GET') {   // the desktop shell itself
        const shellRoot = path.join(sys.root, 'shell');
        let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
        const f = path.resolve(shellRoot, '.' + p);
        if (!f.startsWith(shellRoot)) return send(res, 403, { error: 'No' });
        return serveFile(req, res, f);
      }
      send(res, 404, { error: 'Unknown route' });
    } catch (e) {
      send(res, e.code === 'NODRIVE' ? 409 : 500, { error: e.message, code: e.code });
    }
  });

  ensureLayout().catch(e => console.error(e)).then(() => {
    server.listen(opts.port, '127.0.0.1', () => console.log(`[TrimangeesOS Max] ${sys.version} ready on http://127.0.0.1:${opts.port}`));
  });
  // keep trying to find the pendrive if it was not there at boot
  if (!drive.ok) {
    const t = setInterval(async () => { if (drive.ok) return clearInterval(t); const d = opts.findDrive(); if (d.ok) { drive = d; guest = false; await ensureLayout(); console.log('[TriBoot] drive found later:', d.root);
        try { const v = JSON.parse(fs.readFileSync(path.join(d.root, 'System', 'version.json'), 'utf8')); if (cmpVer(v.version, sys.version) > 0) { console.log('[TriBoot] newer system on pendrive, restarting'); restartSoon(); } } catch {} } }, 5000);
    t.unref();
  }
};
