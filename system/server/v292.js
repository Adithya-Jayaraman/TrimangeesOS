// TrimangeesOS Max 2.9.2 — TriGuard antivirus (PC and VirtualBox editions).
// Uses ClamAV from Ubuntu. Virus definitions (fingerprints of known viruses) live on the TrimangeesOS stick,
// in TrimangeesOS-Max/TriGuard/db. "Lite" leaves out ClamAV's big main list (about 60 MB instead of about 230 MB).
// Scans only ever look at your TrimangeesOS files and at USB drives — never the computer's own drives (C:, D:).
'use strict';
const fs = require('fs'), fsp = fs.promises, path = require('path'), cp = require('child_process'), crypto = require('crypto'), os = require('os');

module.exports = function ({ json, dataRoot, resolve, routes }) {
  const V = global.__triV29 || {};
  const linux = process.platform === 'linux';
  const ISO = linux && fs.existsSync('/opt/trimangees');
  const push = ev => { try { global.__triPush && global.__triPush(ev); } catch {} };
  const has = bin => { try { cp.execFileSync('sh', ['-c', 'command -v ' + bin], { stdio: 'ignore' }); return true; } catch { return false; } };
  const run = V.run || ((cmd, args, o = {}) => new Promise(res => cp.execFile(cmd, args, { timeout: o.timeout || 15000, maxBuffer: 16 << 20 }, (e, out, err) => res({ ok: !e, out: String(out || ''), err: String(err || '') }))));

  // ------------------------------------------------------------------ where TriGuard keeps things
  const G = () => dataRoot() && path.join(dataRoot(), 'TriGuard');
  const DB = () => path.join(G(), 'db'), QDIR = () => path.join(G(), 'quarantine');
  const SF = () => path.join(G(), 'settings.json'), HF = () => path.join(G(), 'history.json');
  const DEFAULTS = { mode: 'lite', autoDownloads: true, usbPrompt: true, installers: true, autoQuarantine: true, updateEvery: 'day', lastUpdate: 0, lastUpdateOk: null, lastScan: null, allowed: {} };
  const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
  const settings = () => ({ ...DEFAULTS, ...readJ(SF(), {}) });
  const save = s => { fs.mkdirSync(G(), { recursive: true }); fs.writeFileSync(SF(), JSON.stringify(s, null, 1)); };
  const setS = patch => { const s = { ...settings(), ...patch }; save(s); return s; };
  const history = () => readJ(HF(), []);
  const log = e => { try { const h = history(); h.unshift({ t: Date.now(), ...e }); fs.mkdirSync(G(), { recursive: true }); fs.writeFileSync(HF(), JSON.stringify(h.slice(0, 300))); } catch {} };

  const installed = () => has('clamscan') && has('freshclam');
  const dbFiles = () => { try { return fs.readdirSync(DB()).filter(f => /\.(cvd|cld|cud)$/.test(f)).map(f => { const st = fs.statSync(path.join(DB(), f)); return { name: f, size: st.size, date: st.mtimeMs }; }); } catch { return []; } };
  const hasDefs = () => dbFiles().some(f => /^daily\./.test(f.name)) || (!!process.env.TRIGUARD_TEST && fs.existsSync(path.join(DB(), 'test.hdb')));
  const freeBytes = p => { try { const s = fs.statfsSync(p); return s.bavail * s.bsize; } catch { return Infinity; } };

  // a path the person can read: /Users/... for TrimangeesOS files, "USB drive (LABEL)/..." for USB drives
  const shown = (real, drives = []) => {
    const root = dataRoot() || '';
    if (root && (real === root || real.startsWith(root + path.sep))) return '/' + path.relative(root, real).split(path.sep).join('/');
    const d = drives.find(x => x.mnt && real.startsWith(x.mnt + '/')); if (d) return `USB drive (${d.label || d.name})/` + path.relative(d.mnt, real);
    return real;
  };
  const sha = f => new Promise(res => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', d => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', () => res(null)); });

  // ------------------------------------------------------------------ USB drives (removable only; never internal drives, the stick we started from, or the data drive)
  async function usbDrives() {
    if (!ISO) return [];
    const r = await run('lsblk', ['-J', '-b', '-o', 'NAME,PATH,SIZE,TYPE,RM,HOTPLUG,TRAN,LABEL,FSTYPE,MOUNTPOINTS,MODEL']);
    let j; try { j = JSON.parse(r.out); } catch { return []; }
    const root = dataRoot() || '', out = [];
    const mounts = (fs.readFileSync('/proc/mounts', 'utf8')).split('\n').map(l => l.split(' '));
    const liveDev = (mounts.find(m => m[1] === '/run/live/medium') || [])[0] || '';
    const dataDev = (mounts.filter(m => m[1] && root.startsWith(m[1] + '/') || m[1] === root).sort((a, b) => b[1].length - a[1].length)[0] || [])[0] || '';
    const walk = (n, rem, model) => {
      for (const p of n.children || []) {
        const mp = (p.mountpoints || []).filter(Boolean);
        const skip = p.path === liveDev || p.path === dataDev || mp.some(m => m === '/' || m.startsWith('/run/live') || m === '/mnt/trimangees' || (root && root.startsWith(m + '/')));
        if (rem && !skip && p.fstype && /vfat|exfat|ntfs|ext[234]|iso9660|udf/.test(p.fstype)) out.push({ dev: p.path, name: p.name, label: p.label || '', size: +p.size, fstype: p.fstype, mounted: mp[0] || null, model });
        walk(p, rem, model);
      }
    };
    for (const d of j.blockdevices || []) {
      const rem = d.rm === true || d.rm === '1' || d.hotplug === true || d.hotplug === '1' || d.tran === 'usb';
      if (!rem) continue;                                      // C:, D: and every other internal drive are never touched
      if (d.path === liveDev || (d.children || []).some(c => c.path === liveDev || c.path === dataDev)) continue;
      walk(d, true, (d.model || 'USB drive').trim());
    }
    return out;
  }
  const ourMounts = {};
  async function mountUsb(dev, rw) {
    const d = (await usbDrives()).find(x => x.dev === dev); if (!d) throw new Error('That USB drive is not plugged in.');
    if (d.mounted && !ourMounts[dev]) { d.mnt = d.mounted; if (rw) await run('mount', ['-o', 'remount,rw', d.mounted], { timeout: 20000 }); return d; }
    const mp = '/run/triguard/' + d.name; fs.mkdirSync(mp, { recursive: true });
    if (ourMounts[dev]) { if (rw) await run('mount', ['-o', 'remount,rw', mp], { timeout: 20000 }); d.mnt = mp; return d; }
    const opts = [rw ? 'rw' : 'ro', 'nosuid', 'nodev', 'noexec']; if (/vfat|exfat|ntfs/.test(d.fstype)) opts.push('uid=1000', 'gid=1000');
    const r = await run('mount', ['-o', opts.join(','), dev, mp], { timeout: 30000 });
    if (!r.ok) throw new Error('Could not open the USB drive: ' + (r.err || '').slice(0, 160));
    ourMounts[dev] = mp; d.mnt = mp; return d;
  }
  async function unmountUsb(dev) { const mp = ourMounts[dev]; if (!mp) return; await run('umount', [mp], { timeout: 20000 }); delete ourMounts[dev]; try { fs.rmdirSync(mp); } catch {} }

  // ------------------------------------------------------------------ installing ClamAV and getting definitions
  let installJob = null, updateJob = null;
  const needJob = () => { if (!V.job) throw new Error('TriGuard needs the 2.9 system parts.'); };
  function install() {
    needJob(); if (installJob && !installJob.done) return installJob;
    return installJob = V.job('Setting up TriGuard', async say => {
      if (!ISO) { say('TriGuard works on the TrimangeesOS PC and VirtualBox editions.'); return false; }
      const nosync = path.join(__dirname, 'native', 'nosync.so'); const env = fs.existsSync(nosync) ? { LD_PRELOAD: nosync } : {};
      if (!installed()) {
        say('Getting the list of programs from Ubuntu', 5);
        if (await V.stream(say, 'apt-get', ['update', '-q'], { env, quiet: true, timeout: 300000 }) !== 0) { say('Could not reach Ubuntu. Check the internet connection and try again.'); return false; }
        say('Installing the ClamAV virus scanner (about 20 MB)', 20);
        const code = await V.stream(say, 'apt-get', ['install', '-y', '-q', '--no-install-recommends', '-o', 'Dpkg::Options::=--force-unsafe-io', 'clamav', 'clamav-freshclam'], { env, quiet: true, timeout: 1800000 });
        if (code !== 0) { say('Installing went wrong (code ' + code + '). Try again later.'); return false; }
        await run('apt-get', ['clean'], { timeout: 60000 });
      }
      // ClamAV's own updater would download the full list into memory every hour — TriGuard updates on its own schedule instead
      await run('systemctl', ['disable', '--now', 'clamav-freshclam'], { timeout: 30000 });
      say('ClamAV is installed', 45);
      const ok = await updateDefs(say, 45);
      if (ok) say('TriGuard is ready', 100);
      return ok;
    });
  }
  function writeConf(s) {
    const f = path.join(G(), 'freshclam.conf'); fs.mkdirSync(DB(), { recursive: true });
    fs.writeFileSync(f, [
      'DatabaseDirectory ' + DB(), 'DatabaseOwner root', 'Foreground yes', 'LogVerbose no', 'LogTime no',
      'DatabaseMirror database.clamav.net', 'MaxAttempts 3', 'ConnectTimeout 30', 'ReceiveTimeout 0',
      'ScriptedUpdates yes', 'Bytecode yes', 'TestDatabases no', 'CompressLocalDatabase no',
      fs.existsSync('/etc/clamav/certs') ? 'CVDCertsDirectory /etc/clamav/certs' : '',
      s.mode === 'lite' ? 'ExcludeDatabase main' : ''].filter(Boolean).join('\n') + '\n');
    return f;
  }
  async function updateDefs(say, base = 0) {
    const s = settings(); fs.mkdirSync(DB(), { recursive: true });
    const need = s.mode === 'lite' ? 180e6 : 600e6;
    if (freeBytes(G()) < need) { say(`Not enough free space on the stick: TriGuard needs about ${Math.round(need / 1e6)} MB free to update.`); setS({ lastUpdateOk: false }); return false; }
    if (s.mode === 'lite') for (const f of ['main.cvd', 'main.cld']) { try { fs.unlinkSync(path.join(DB(), f)); } catch {} }
    const conf = writeConf(s);
    say(s.mode === 'lite' ? 'Downloading Lite virus definitions (about 60 MB the first time, small top-ups after)' : 'Downloading Full virus definitions (about 230 MB the first time, small top-ups after)', base + 5);
    let n = 0;
    const code = await V.stream(say, 'freshclam', ['--config-file=' + conf, '--stdout', '--show-progress'], { timeout: 3600000, quiet: true, onLine: l => {
      if (/updated|up.to.date|Downloading|Testing|database/i.test(l) && !/%/.test(l)) say(l.replace(/^\S+ \S+ -> /, ''));
      n++; if (n % 20 === 0) say(null, Math.min(base + 50, 95));
    } });
    const ok = (code === 0 || code === 1) && hasDefs();
    setS({ lastUpdate: Date.now(), lastUpdateOk: ok });
    log({ kind: 'update', ok, mode: s.mode, size: dbFiles().reduce((a, f) => a + f.size, 0) });
    if (!ok) say([11, 17, 52, 57, 58, 59, 62].includes(code) ? 'Could not reach the ClamAV servers. Check the internet connection and try again.' : 'Updating the definitions did not finish (code ' + code + ').');
    else say('Virus definitions are up to date', 100);
    return ok;
  }
  function update() {
    needJob(); if (updateJob && !updateJob.done) return updateJob;
    return updateJob = V.job('Updating virus definitions', say => installed() ? updateDefs(say) : (say('Set up TriGuard first.'), false));
  }

  // ------------------------------------------------------------------ quarantine: the file is scrambled, locked away and removed from where it was
  const scramble = b => { for (let i = 0; i < b.length; i++) b[i] ^= 0xA5; return b; };
  async function quarantine(real, virus, info = {}) {
    fs.mkdirSync(QDIR(), { recursive: true });
    const id = Date.now().toString(36) + crypto.randomBytes(3).toString('hex');
    const buf = scramble(await fsp.readFile(real));
    await fsp.writeFile(path.join(QDIR(), id + '.q'), buf);
    const meta = { id, orig: real, shown: info.shown || real, virus, t: Date.now(), size: buf.length, drive: info.drive || null, hash: info.hash || await sha(real) };
    await fsp.writeFile(path.join(QDIR(), id + '.json'), JSON.stringify(meta));
    await fsp.unlink(real);
    return meta;
  }
  const qList = () => { try { return fs.readdirSync(QDIR()).filter(f => f.endsWith('.json')).map(f => readJ(path.join(QDIR(), f), null)).filter(Boolean).sort((a, b) => b.t - a.t); } catch { return []; } };
  async function restore(id, allow) {
    const m = qList().find(x => x.id === id); if (!m) throw new Error('Not in quarantine');
    let to = m.orig, root = dataRoot();
    if (m.drive) { try { const d = await mountUsb(m.drive, true); to = path.join(d.mnt, path.relative(m.mountedAt || d.mnt, m.orig)); } catch { to = null; } }
    const inData = to && root && to.startsWith(root + path.sep);
    if (!to || (!m.drive && !inData) || !fs.existsSync(path.dirname(to))) {       // its folder is gone: put it in Downloads
      let user = (m.shown.match(/^\/Users\/([^/]+)/) || [])[1]; if (!user) { try { user = fs.readdirSync(path.join(root, 'Users'), { withFileTypes: true }).find(d => d.isDirectory() && !d.name.startsWith('.')).name; } catch { user = 'Public'; } }
      const dir = path.join(root, 'Users', user, 'Downloads', 'Restored by TriGuard'); fs.mkdirSync(dir, { recursive: true }); to = path.join(dir, path.basename(m.orig));
    }
    if (fs.existsSync(to)) to = to.replace(/(\.[^./]+)?$/, ' (restored)$1');
    await fsp.writeFile(to, scramble(await fsp.readFile(path.join(QDIR(), id + '.q'))));
    for (const e of ['.q', '.json']) await fsp.unlink(path.join(QDIR(), id + e)).catch(() => {});
    if (allow && m.hash) { const s = settings(); s.allowed[m.hash] = { name: path.basename(m.orig), virus: m.virus, t: Date.now() }; save(s); }
    if (m.drive) unmountUsb(m.drive);
    log({ kind: 'restore', file: m.shown, virus: m.virus, allowed: !!allow });
    return { ok: true, to: shown(to) };
  }
  async function qDelete(id) { for (const e of ['.q', '.json']) await fsp.unlink(path.join(QDIR(), id + e)).catch(() => {}); }

  // ------------------------------------------------------------------ scanning
  const scans = {}; let active = null;
  function countFiles(roots, cap = 400000) {
    let n = 0; const skip = G();
    const walk = d => { let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of ents) { if (n > cap) return; const p = path.join(d, e.name); if (p === skip) continue; if (e.isDirectory()) walk(p); else if (e.isFile()) n++; } };
    for (const r of roots) { try { const st = fs.statSync(r); if (st.isDirectory()) walk(r); else n++; } catch {} }
    return n;
  }
  function scan({ kind, paths = [], drive = null, user = '', quiet = false }) {
    needJob();
    if (!installed() || !hasDefs()) throw new Error('Set up TriGuard first (it needs its virus definitions).');
    if (active && !active.done && !quiet) throw new Error('A scan is already running.');
    const titles = { quick: 'Quick scan', full: 'Full scan', custom: 'Custom scan', usb: 'USB drive scan', file: 'Checking a file', auto: 'Checking new downloads' };
    const res = { kind, files: 0, threats: [], started: Date.now(), roots: [] };
    let child = null;
    const j = V.job(titles[kind] || 'Scan', async (say, jb) => {
      jb.result = res; const root = dataRoot(); const s = settings();
      let roots = [], drives = [];
      if (kind === 'quick') { let us = [user]; if (user === '*') { try { us = fs.readdirSync(path.join(root, 'Users'), { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.')).map(d => d.name); } catch { us = []; } }
        roots = us.flatMap(u => ['Downloads', 'Desktop', 'Documents'].map(f => path.join(root, 'Users', u, f))).concat(path.join(root, 'Apps')); }
      else if (kind === 'full') { roots = [root]; for (const d of await usbDrives()) { try { drives.push(await mountUsb(d.dev, false)); } catch (e) { say('Skipped ' + (d.label || d.dev) + ': ' + e.message); } } roots.push(...drives.map(d => d.mnt)); }
      else if (kind === 'usb') { const d = await mountUsb(drive, false); drives.push(d); roots = [d.mnt]; }
      else roots = paths.map(p => resolve(p));                  // custom / file / auto: only TrimangeesOS files
      roots = roots.filter(r => fs.existsSync(r));
      res.roots = roots.map(r => shown(r, drives));
      if (!roots.length) { say('Nothing to scan.', 100); return true; }
      say('Counting files', 2); const total = Math.max(1, countFiles(roots)); res.total = total;
      say(`Scanning ${total.toLocaleString()} file(s) with ${s.mode === 'lite' ? 'Lite' : 'Full'} definitions (loading them takes a moment)`, 4);
      const args = ['-r', '--database=' + DB(), '--stdout', '--no-summary', '--follow-dir-symlinks=0', '--follow-file-symlinks=0', '--cross-fs=yes',
        '--max-filesize=200M', '--max-scansize=400M', '--exclude-dir=' + '^' + G().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), ...roots];
      const found = [];
      const code = await new Promise(done => {
        child = cp.spawn('nice', ['-n', '10', 'clamscan', ...args]); let buf = '';
        const onData = d => { buf += d; const lines = buf.split('\n'); buf = lines.pop(); for (const l of lines) {
          const m = l.match(/^(.*): (.+) FOUND$/); if (m) { found.push({ real: m[1], virus: m[2] }); say('⚠ ' + shown(m[1], drives) + ' — ' + m[2]); }
          if (/: (OK|Empty file|.+ FOUND)$/.test(l)) { res.files++; if (res.files % 50 === 0) { jb.pct = Math.min(99, 5 + Math.round(res.files / total * 94)); res.current = shown(l.replace(/: [^:]+$/, ''), drives); } }
        } };
        child.stdout.on('data', onData); child.stderr.on('data', d => { const t = String(d).trim(); if (t && !/^LibClamAV Warning/.test(t)) say(t.slice(0, 300)); });
        child.on('close', c => done(c)); child.on('error', e => { say(e.message); done(2); });
      });
      child = null;
      if (res.cancelled) { say('Stopped.'); }
      // what to do with each threat
      for (const f of found) {
        const hash = await sha(f.real); const t = { file: shown(f.real, drives), virus: f.virus, action: 'found' };
        if (hash && s.allowed[hash]) { t.action = 'allowed'; res.threats.push(t); continue; }
        if (s.autoQuarantine) {
          try {
            const d = drives.find(x => f.real.startsWith(x.mnt + '/'));
            if (d) await mountUsb(d.dev, true);
            const meta = await quarantine(f.real, f.virus, { shown: t.file, drive: d ? d.dev : null, hash });
            if (d) { meta.mountedAt = d.mnt; fs.writeFileSync(path.join(QDIR(), meta.id + '.json'), JSON.stringify(meta)); }
            t.action = 'quarantined'; t.id = meta.id;
          } catch (e) { t.action = 'found'; t.error = e.message; }
        } else t.real = f.real;
        res.threats.push(t);
      }
      for (const d of drives) await unmountUsb(d.dev);
      res.ended = Date.now(); res.code = code;
      const real = res.threats.filter(t => t.action !== 'allowed');
      if (kind !== 'auto' || real.length) log({ kind: 'scan', scan: kind, files: res.files, threats: real.length, list: real.slice(0, 50), cancelled: !!res.cancelled, roots: res.roots });
      if (kind !== 'auto' && kind !== 'file') setS({ lastScan: { t: Date.now(), kind, files: res.files, threats: real.length } });
      if (real.length) push({ type: 'triguard', threats: real.length, list: real.slice(0, 5), kind });
      say(res.cancelled ? `Stopped after ${res.files.toLocaleString()} file(s).` : real.length ? `Found ${real.length} threat(s) in ${res.files.toLocaleString()} file(s).` : `No threats found in ${res.files.toLocaleString()} file(s).`, 100);
      return code === 0 || code === 1 || !!res.cancelled;      // clamscan: 0 = clean, 1 = something found
    });
    j.cancel = () => { res.cancelled = true; try { child && child.kill('SIGTERM'); } catch {} };
    scans[j.id] = j; if (!quiet) active = j;
    return j;
  }

  // ------------------------------------------------------------------ watching Downloads, USB drives and the definitions schedule
  const watchers = {}; const pending = new Map(); let dlTimer = null;
  function watchDownloads() {
    const root = dataRoot(); if (!ISO || !root) return;
    const s = settings(); const want = s.autoDownloads && installed() && hasDefs();
    let users = []; try { users = fs.readdirSync(path.join(root, 'Users'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name); } catch {}
    for (const u of users) {
      const dir = path.join(root, 'Users', u, 'Downloads');
      if (want && !watchers[dir] && fs.existsSync(dir)) {
        try { watchers[dir] = fs.watch(dir, (ev, name) => { if (!name || /\.(crdownload|part|tmp|download)$|^\./i.test(name)) return; pending.set(path.join(dir, name), { u, t: Date.now() }); clearTimeout(dlTimer); dlTimer = setTimeout(checkDownloads, 4000); }); } catch {}
      }
      if (!want && watchers[dir]) { try { watchers[dir].close(); } catch {} delete watchers[dir]; }
    }
  }
  const sizes = new Map();
  async function checkDownloads() {
    const ready = [];
    for (const [f, info] of pending) {
      let st; try { st = fs.statSync(f); } catch { pending.delete(f); continue; }
      if (!st.isFile()) { pending.delete(f); continue; }
      if (sizes.get(f) === st.size && Date.now() - st.mtimeMs > 2500) { ready.push(f); pending.delete(f); sizes.delete(f); } else sizes.set(f, st.size);
    }
    if (pending.size) dlTimer = setTimeout(checkDownloads, 3000);
    if (!ready.length) return;
    const root = dataRoot();
    try { scan({ kind: 'auto', paths: ready.map(f => '/' + path.relative(root, f).split(path.sep).join('/')), quiet: true }); } catch {}
  }
  let known = null;
  async function watchUsb() {
    if (!ISO) return;
    const list = await usbDrives().catch(() => []); const now = new Set(list.map(d => d.dev));
    if (known) for (const d of list) if (!known.has(d.dev) && !ourMounts[d.dev]) { const s = settings(); if (s.usbPrompt && installed() && hasDefs()) push({ type: 'triguard-usb', dev: d.dev, label: d.label || d.model || 'USB drive', size: d.size }); }
    known = now;
  }
  let lastAuto = 0;
  async function schedule() {
    if (global.__triGameMode) return;   // 2.9.9: game mode pauses scheduled scans, backups and updates
    if (!ISO || !installed() || (updateJob && !updateJob.done) || (installJob && !installJob.done)) return;
    const s = settings(); const every = { day: 864e5, week: 7 * 864e5 }[s.updateEvery]; if (!every) return;
    if (Date.now() - s.lastUpdate < every || Date.now() - lastAuto < 3600e3) return;
    lastAuto = Date.now();
    const online = await new Promise(r => require('dns').lookup('database.clamav.net', e => r(!e)));
    if (online) update();
  }
  if (ISO) {
    setTimeout(() => { watchDownloads(); watchUsb(); }, 15000);
    setInterval(watchDownloads, 60000); setInterval(watchUsb, 5000); setInterval(schedule, 10 * 60000); setTimeout(schedule, 3 * 60000);
  }

  global.__triGuard = { scan, settings, setS, save, installed, hasDefs, usbDrives, mountUsb, unmountUsb, log, G, ISO, get active() { return active; } };

  // ------------------------------------------------------------------ routes
  const userOf = u => { const n = u.searchParams.get('user') || ''; if (n && !/^[\w .-]+$/.test(n)) throw new Error('Bad user'); return n; };
  const jobView = j => ({ ok: true, id: j.id, title: j.title, done: j.done, success: j.ok, pct: j.pct, result: j.result || null, log: j.log.slice(-6) });
  return {
    'GET /api/v292/state': async () => {
      const s = settings(); const files = dbFiles();
      return { ok: true, supported: ISO, installed: ISO && installed(), ready: ISO && installed() && hasDefs(), mode: s.mode, settings: { ...s, allowed: undefined }, allowedCount: Object.keys(s.allowed || {}).length,
        defs: { files, size: files.reduce((a, f) => a + f.size, 0), date: files.reduce((a, f) => Math.max(a, f.date), 0) },
        lastUpdate: s.lastUpdate, lastUpdateOk: s.lastUpdateOk, lastScan: s.lastScan, quarantine: qList().length,
        scanning: active && !active.done ? active.id : null, installing: installJob && !installJob.done ? installJob.id : null, updating: updateJob && !updateJob.done ? updateJob.id : null };
    },
    'POST /api/v292/settings': async req => {
      const b = await json(req); const p = {};
      if (['lite', 'full'].includes(b.mode)) p.mode = b.mode;
      for (const k of ['autoDownloads', 'usbPrompt', 'installers', 'autoQuarantine']) if (typeof b[k] === 'boolean') p[k] = b[k];
      if (['day', 'week', 'manual'].includes(b.updateEvery)) p.updateEvery = b.updateEvery;
      const before = settings().mode; const s = setS(p); watchDownloads();
      let job = null; if (p.mode && p.mode !== before && installed()) job = update().id;   // switching Lite/Full downloads the right list
      return { ok: true, job };
    },
    'POST /api/v292/install': async () => { if (!ISO) return { ok: false, error: 'TriGuard works on the TrimangeesOS PC and VirtualBox editions.' }; return { ok: true, job: install().id }; },
    'POST /api/v292/update': async () => { if (!ISO) return { ok: false, error: 'Not on this edition' }; return { ok: true, job: update().id }; },
    'POST /api/v292/scan': async (req, u) => {
      const b = await json(req); const kind = ['quick', 'full', 'custom', 'usb', 'file'].includes(b.kind) ? b.kind : 'quick';
      if (!ISO) return { ok: false, error: 'TriGuard works on the TrimangeesOS PC and VirtualBox editions.' };
      try { const j = scan({ kind, paths: (b.paths || []).map(String).slice(0, 200), drive: b.drive, user: userOf(u) || String(b.user || ''), quiet: kind === 'file' }); return { ok: true, job: j.id }; }
      catch (e) { return { ok: false, error: e.message }; }
    },
    'GET /api/v292/job': async (req, u) => { const id = u.searchParams.get('id'); const j = scans[id] || (V.jobs || {})[id]; return j ? jobView(j) : { ok: false }; },
    'POST /api/v292/stop': async req => { const b = await json(req); const j = scans[b.id]; if (j && !j.done) j.cancel(); return { ok: true }; },
    'GET /api/v292/drives': async () => ({ ok: true, drives: (await usbDrives()).map(d => ({ dev: d.dev, label: d.label || d.model, size: d.size, fstype: d.fstype })) }),
    'GET /api/v292/quarantine': async () => ({ ok: true, items: qList().map(m => ({ id: m.id, file: m.shown, virus: m.virus, t: m.t, size: m.size, usb: !!m.drive })) }),
    'POST /api/v292/quarantine': async req => {
      const b = await json(req);
      if (b.action === 'restore') return restore(String(b.id), !!b.allow);
      if (b.action === 'delete') { await qDelete(String(b.id)); log({ kind: 'delete', n: 1 }); return { ok: true }; }
      if (b.action === 'deleteAll') { const l = qList(); for (const m of l) await qDelete(m.id); log({ kind: 'delete', n: l.length }); return { ok: true, n: l.length }; }
      return { ok: false };
    },
    'POST /api/v292/threat': async req => {       // a threat that was found but not quarantined (automatic quarantine off)
      const b = await json(req); const real = String(b.real || ''); const root = dataRoot();
      if (!real.startsWith(root + path.sep)) return { ok: false, error: 'Only TrimangeesOS files' };
      if (b.action === 'quarantine') { const m = await quarantine(real, String(b.virus || 'Threat'), { shown: shown(real) }); return { ok: true, id: m.id }; }
      if (b.action === 'delete') { await fsp.unlink(real); log({ kind: 'delete', n: 1 }); return { ok: true }; }
      return { ok: false };
    },
    'GET /api/v292/history': async () => ({ ok: true, items: history() }),
    'POST /api/v292/allowed': async req => { const b = await json(req); const s = settings(); if (b.clear) s.allowed = {}; save(s); return { ok: true }; }
  };
};
