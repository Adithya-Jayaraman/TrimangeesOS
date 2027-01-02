// TrimangeesOS Max 2.9.6 — safety and sharing.
//  • Protected folders: if some program changes lots of your files at once (what ransomware does), it is frozen and you decide.
//  • Web protection: known malware and phishing sites are blocked for every browser and program (hosts file).
//  • Scheduled TriGuard scans and scheduled backups to a USB drive (only what changed is copied).
//  • Copy text from pictures (Tesseract OCR).
//  • Phone link (a page on your phone, opened with a QR code) and Nearby share between TrimangeesOS PCs on the same Wi-Fi.
'use strict';
const fs = require('fs'), fsp = fs.promises, path = require('path'), cp = require('child_process'), crypto = require('crypto'), os = require('os'), http = require('http'), dgram = require('dgram');

module.exports = function ({ json, dataRoot, resolve, routes }) {
  const V = global.__triV29 || {}, TG = () => global.__triGuard;
  const linux = process.platform === 'linux', ISO = linux && fs.existsSync('/opt/trimangees');
  const push = ev => { try { global.__triPush && global.__triPush(ev); } catch {} };
  const has = bin => { try { cp.execFileSync('sh', ['-c', 'command -v ' + bin], { stdio: 'ignore' }); return true; } catch { return false; } };
  const run = V.run || ((cmd, args, o = {}) => new Promise(res => cp.execFile(cmd, args, { timeout: o.timeout || 15000, maxBuffer: 64 << 20 }, (e, out, err) => res({ ok: !e, out: String(out || ''), err: String(err || '') }))));
  const SD = () => path.join(dataRoot(), 'TriGuard'); const SF = () => path.join(SD(), 'safety.json');
  const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
  const DEF = { prot: { on: true, extra: [], allowed: [] }, web: { on: true, allow: [], last: 0, count: 0, ok: null }, sched: { on: true, day: 0, hour: 19, last: 0 }, backup: { on: false, every: 'week', uuid: '', label: '', last: 0, ok: null, msg: '' }, nearby: { visible: false, name: '' } };
  const S = () => { const s = readJ(SF(), {}); const o = {}; for (const k of Object.keys(DEF)) o[k] = { ...DEF[k], ...(s[k] || {}) }; return o; };
  const setS = (k, patch) => { const s = S(); s[k] = { ...s[k], ...patch }; fs.mkdirSync(SD(), { recursive: true }); fs.writeFileSync(SF(), JSON.stringify(s, null, 1)); return s[k]; };
  const users = () => { try { return fs.readdirSync(path.join(dataRoot(), 'Users'), { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'Public').map(d => d.name); } catch { return []; } };
  const safeName = n => String(n || 'file').replace(/[\\/:*?"<>|\x00-\x1f]/g, '_').replace(/^\.+/, '').slice(0, 180) || 'file';
  const uniq = f => { if (!fs.existsSync(f)) return f; const e = path.extname(f), b = f.slice(0, f.length - e.length); for (let i = 2; ; i++) if (!fs.existsSync(`${b} (${i})${e}`)) return `${b} (${i})${e}`; };

  // ================================================================== protected folders
  // TrimangeesOS's own file actions are marked "busy" so only changes by other programs count
  const busy = []; const markBusy = ms => { const t = Date.now(); busy.push([t - 1500, t + ms]); while (busy.length > 200) busy.shift(); };
  global.__triOwnBusy = markBusy;
  const isOwn = t => busy.some(([a, b]) => t >= a && t <= b);
  for (const k of Object.keys(routes)) if (/^POST \/api\/(fs\/|v29\/versions|v29\/backup-restore|v292\/quarantine|v292\/threat)/.test(k)) {
    const f = routes[k]; routes[k] = async (...a) => { markBusy(4000); try { const r = await f(...a); markBusy(4000);
      if (r && r.job && V.jobs) { const iv = setInterval(() => { const j = V.jobs[r.job]; markBusy(6000); if (!j || j.done) clearInterval(iv); }, 3000); }
      return r; } finally { markBusy(3000); } };
  }
  const RANSOM = /\.(locked|encrypted|enc|crypt|crypted|cry|crypz|cryptolocker|wncry|wcry|wnry|locky|zepto|odin|cerber\d?|aesir|thor|zzzzz|micro|vvv|ccc|ecc|exx|ezz|xyz|abc|aaa|zzz|xxx|ttt|lol|r5a|kraken|darkness|nochance|oops|rokku|lockbit|conti|ryuk|djvu|stop|pay|ransom)$/i;
  const watchers = new Map(); let events = [], alertOpen = null, frozen = [];
  function protRoots() {
    const s = S().prot; const root = dataRoot(); const out = [];
    for (const u of users()) for (const f of ['Documents', 'Pictures', 'Desktop', 'Music', 'Videos']) out.push(path.join(root, 'Users', u, f));
    for (const e of s.extra || []) { try { const r = resolve(e); if (r.startsWith(root + path.sep)) out.push(r); } catch {} }
    return out.filter(p => fs.existsSync(p));
  }
  function watchDir(d, depth = 0) {
    if (watchers.size > 3000 || watchers.has(d) || /[\\/]\.tri([\\/]|$)/.test(d)) return;
    let w; try { w = fs.watch(d, (ev, name) => onEvent(d, ev, name)); } catch { return; }
    w.on('error', () => { try { w.close(); } catch {} watchers.delete(d); }); watchers.set(d, w);
    if (depth > 12) return;
    let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch {}
    for (const e of l) if (e.isDirectory() && !e.name.startsWith('.')) watchDir(path.join(d, e.name), depth + 1);
  }
  function onEvent(dir, ev, name) {
    if (!name) return; const t = Date.now(); if (isOwn(t) || alertOpen) return;
    const full = path.join(dir, name);
    if (ev === 'rename') { try { if (fs.statSync(full).isDirectory()) watchDir(full); } catch {} }
    events.push({ t, f: full, ev }); if (events.length > 5000) events = events.slice(-2000);
    checkBurst();
  }
  const checkBurst = (() => { let tm = null; return () => { if (tm) return; tm = setTimeout(() => { tm = null; burst(); }, 300); }; })();
  function burst() {
    const now = Date.now(); events = events.filter(e => now - e.t < 25000 && !isOwn(e.t));
    // a brand-new file counts a third (unzipping or cloning makes many); changing, renaming or deleting existing files counts fully
    const first = new Map(); for (const e of events) if (!first.has(e.f)) first.set(e.f, e.ev);
    let score = 0; for (const [f, ev] of first) score += ev === 'rename' && fs.existsSync(f) && !RANSOM.test(f) ? 1 / 3 : 1;
    const files = [...first.keys()]; const bad = files.filter(f => RANSOM.test(f));
    if (score >= 40 || bad.length >= 3) freeze(files, bad);
  }
  function procs() {
    const out = [];
    for (const pid of fs.readdirSync('/proc').filter(x => /^\d+$/.test(x))) {
      if (+pid === process.pid || +pid === process.ppid || +pid <= 2) continue;
      let cmd = '', exe = '', uid = -1;
      try { cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').replace(/\0/g, ' ').trim(); exe = fs.readlinkSync(`/proc/${pid}/exe`); } catch { continue; }
      try { uid = +((fs.readFileSync(`/proc/${pid}/status`, 'utf8').match(/^Uid:\s+(\d+)/m) || [])[1]); } catch {}
      out.push({ pid: +pid, cmd, exe, uid });
    }
    return out;
  }
  const SAFE = /(\/opt\/trimangees\/(electron|system)|Xorg|\/Xvfb|openbox|pipewire|wireplumber|pulseaudio|dbus-|systemd|\/sbin\/|polkit|NetworkManager|wpa_supplicant|bluetoothd|cupsd|avahi|udisksd|gvfs|xdg-desktop-portal|at-spi|ibus|lightdm|getty|login|sshd|cron|rsyslog|clamscan|freshclam)/;
  function ioOf(pid) { try { const t = fs.readFileSync(`/proc/${pid}/io`, 'utf8'); return +((t.match(/syscw:\s*(\d+)/) || [])[1] || 0) + +((t.match(/write_bytes:\s*(\d+)/) || [])[1] || 0) / 65536; } catch { return 0; } }
  function fdHit(p, roots) {
    try { for (const fd of fs.readdirSync(`/proc/${p.pid}/fd`)) { let t; try { t = fs.readlinkSync(`/proc/${p.pid}/fd/${fd}`); } catch { continue; } if (!roots.some(r => t.startsWith(r + '/'))) continue;
      const fl = parseInt((fs.readFileSync(`/proc/${p.pid}/fdinfo/${fd}`, 'utf8').match(/flags:\s*(\d+)/) || [])[1] || '0', 8); if (fl & 3) return true; } } catch {}
    try { const cwd = fs.readlinkSync(`/proc/${p.pid}/cwd`); if (roots.some(r => cwd === r || cwd.startsWith(r + '/'))) return true; } catch {}
    return false;
  }
  // watch for ~1.5 s: who has files open for writing in the protected folders, and who is writing the most
  async function suspects(roots) {
    const list = procs().filter(p => !SAFE.test(p.exe + ' ' + p.cmd));
    const io0 = new Map(list.map(p => [p.pid, ioOf(p.pid)])); const hit = new Map();
    for (let k = 0; k < 8; k++) { for (const p of list) if (!hit.has(p.pid) && fdHit(p, roots)) hit.set(p.pid, p); if (hit.size) break; await new Promise(r => setTimeout(r, 60)); }
    if (hit.size) return [...hit.values()];
    const busyW = list.map(p => ({ p, d: ioOf(p.pid) - (io0.get(p.pid) || 0) })).filter(x => x.d > 8).sort((a, b) => b.d - a.d);
    if (busyW.length) return busyW.slice(0, 2).map(x => x.p);
    return list.filter(p => /\.exe\b|wine(server|64|-preloader)?\b/i.test(p.cmd));     // Windows programs are the usual culprits
  }
  let freezing = false;
  async function freeze(files, bad) {
    if (alertOpen || freezing) return; freezing = true;
    try {
    const roots = protRoots(); const sus = await suspects(roots); const allowed = S().prot.allowed || [];
    const act = sus.filter(p => !allowed.includes(p.exe));
    if (sus.length && !act.length) { events = []; return; }          // only programs you allowed
    if (!act.length) { events = []; TG() && TG().log({ kind: 'protect', files: files.length, progs: [], note: 'no program found' }); push({ type: 'triguard-protect', id: Date.now().toString(36), files: files.length, sample: files.slice(0, 8).map(f => '/' + path.relative(dataRoot(), f).split(path.sep).join('/')), ransomExt: bad.length, progs: [], unknown: true }); alertOpen = { id: 'u', progs: [] }; setTimeout(() => { if (alertOpen && alertOpen.id === 'u') alertOpen = null; }, 60e3); return; }
    for (const p of act) { try { process.kill(p.pid, 'SIGSTOP'); } catch {} }
    frozen = act; events = [];
    const root = dataRoot();
    alertOpen = { id: Date.now().toString(36), t: Date.now(), files: files.length, sample: files.slice(0, 8).map(f => '/' + path.relative(root, f).split(path.sep).join('/')), ransomExt: bad.length,
      progs: act.map(p => ({ pid: p.pid, name: (p.cmd.match(/[^\\/ ]+\.exe/i) || [path.basename(p.exe)])[0], exe: p.exe, cmd: p.cmd.slice(0, 160) })) };
    TG() && TG().log({ kind: 'protect', files: files.length, progs: alertOpen.progs.map(p => p.name) });
    push({ type: 'triguard-protect', ...alertOpen });
    } finally { freezing = false; }
  }
  function protDecide(action) {
    const a = alertOpen; if (!a) return { ok: true };
    for (const p of frozen) { try { process.kill(p.pid, action === 'stop' ? 'SIGKILL' : 'SIGCONT'); } catch {} }
    if (action === 'allow') { const s = S().prot; setS('prot', { allowed: [...new Set([...(s.allowed || []), ...frozen.map(p => p.exe)])] }); }
    TG() && TG().log({ kind: 'protect-decision', action, progs: a.progs.map(p => p.name) });
    frozen = []; alertOpen = null; events = []; return { ok: true };
  }
  function protStart() {
    if (!ISO) return; for (const w of watchers.values()) { try { w.close(); } catch {} } watchers.clear();
    if (!S().prot.on) return; for (const r of protRoots()) watchDir(r);
  }

  // ================================================================== web protection (hosts file)
  const LISTS = [
    ['Malware sites (URLhaus)', ['https://malware-filter.pages.dev/urlhaus-filter-hosts-online.txt', 'https://curbengh.github.io/malware-filter/urlhaus-filter-hosts-online.txt', 'https://malware-filter.gitlab.io/malware-filter/urlhaus-filter-hosts-online.txt']],
    ['Phishing and scam sites', ['https://malware-filter.pages.dev/phishing-filter-hosts.txt', 'https://curbengh.github.io/malware-filter/phishing-filter-hosts.txt', 'https://malware-filter.gitlab.io/malware-filter/phishing-filter-hosts.txt']]
  ];
  const WEBF = () => path.join(SD(), 'web-block.txt');
  const M0 = '# >>> TriGuard web protection (managed by TrimangeesOS — do not edit between these lines)', M1 = '# <<< TriGuard web protection';
  const DOM = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  async function fetchText(urls) { for (const u of urls) { try { const r = await fetch(u, { signal: AbortSignal.timeout(60000) }); if (r.ok) { const t = await r.text(); if (t.length > 100) return t; } } catch {} } return null; }
  async function webUpdate(say = () => {}) {
    const set = new Set(); let got = 0;
    for (const [name, urls] of LISTS) { say('Downloading ' + name); const t = await fetchText(urls); if (!t) { say('Could not download ' + name); continue; } got++;
      for (const l of t.split('\n')) { const x = l.replace(/#.*/, '').trim().split(/\s+/); const d = (x.length > 1 ? x[1] : x[0] || '').toLowerCase(); if (DOM.test(d) && d !== 'localhost') set.add(d); if (set.size > 250000) break; } }
    if (!got) { setS('web', { ok: false, last: Date.now() }); return false; }
    fs.mkdirSync(SD(), { recursive: true }); fs.writeFileSync(WEBF(), [...set].join('\n'));
    setS('web', { ok: true, last: Date.now(), count: set.size }); await webApply(); say(`Blocking ${set.size.toLocaleString()} dangerous sites`); return true;
  }
  async function webApply() {
    if (!ISO) return false;
    const s = S().web; let hosts = ''; try { hosts = fs.readFileSync('/etc/hosts', 'utf8'); } catch { return false; }
    const i = hosts.indexOf(M0), j = hosts.indexOf(M1); if (i >= 0 && j > i) hosts = hosts.slice(0, i) + hosts.slice(j + M1.length + 1);
    hosts = hosts.replace(/\n*$/, '\n');
    if (s.on) { let list = []; try { list = fs.readFileSync(WEBF(), 'utf8').split('\n').filter(Boolean); } catch {}
      const allow = new Set((s.allow || []).map(x => x.toLowerCase()));
      const lines = list.filter(d => !allow.has(d) && ![...allow].some(a => d.endsWith('.' + a))).map(d => '0.0.0.0 ' + d);
      if (lines.length) hosts += M0 + '\n' + lines.join('\n') + '\n' + M1 + '\n'; }
    const tmp = '/etc/hosts.triguard'; fs.writeFileSync(tmp, hosts); fs.renameSync(tmp, '/etc/hosts');
    return true;
  }
  function webCheck(host) {
    host = String(host || '').toLowerCase().replace(/^https?:\/\//, '').split(/[/:?#]/)[0]; if (!DOM.test(host)) return { ok: false, error: 'Type a site address, like example.com' };
    let list; try { list = new Set(fs.readFileSync(WEBF(), 'utf8').split('\n')); } catch { list = new Set(); }
    const parts = host.split('.'); let hit = null; for (let i = 0; i < parts.length - 1; i++) { const d = parts.slice(i).join('.'); if (list.has(d)) { hit = d; break; } }
    const allowed = (S().web.allow || []).some(a => host === a || host.endsWith('.' + a));
    return { ok: true, host, blocked: !!hit && !allowed, listed: !!hit, match: hit, allowed };
  }

  // ================================================================== scheduled scans and backups
  const due = (last, every) => Date.now() - last > every;
  async function schedule() {
    if (global.__triGameMode) return;   // 2.9.9: game mode pauses scheduled scans, backups and updates
    if (!ISO) return; const s = S(); const g = TG(); const now = new Date();
    // weekly (or daily) quick scan at the chosen hour; catches up later the same week if the PC was off
    if (g && s.sched.on && g.installed() && g.hasDefs() && !(g.active && !g.active.done)) {
      const slot = new Date(now); slot.setHours(s.sched.hour, 0, 0, 0); if (s.sched.day !== 'daily') slot.setDate(slot.getDate() - ((slot.getDay() - s.sched.day + 7) % 7)); if (slot > now) slot.setDate(slot.getDate() - (s.sched.day === 'daily' ? 1 : 7));
      if (s.sched.last < slot.getTime()) { setS('sched', { last: Date.now() }); try { g.scan({ kind: 'quick', user: '*', quiet: true }); } catch {} }
    }
    // automatic backup when the chosen drive is plugged in and a backup is due
    const b = s.backup;
    if (b.on && b.uuid && !backupJob && due(b.last, b.every === 'day' ? 20 * 3600e3 : 6.5 * 864e5)) { const d = await findDrive(b.uuid); if (d) startBackup(d, true); }
  }
  async function findDrive(uuid) {
    const list = V.backupDrives ? await V.backupDrives() : []; for (const d of list) { const r = await run('lsblk', ['-no', 'UUID', d.path]); if (r.out.trim() === uuid) return d; } return null;
  }
  let backupJob = null;
  function startBackup(d, auto) {
    if (!V.job) throw new Error('Needs the 2.9 system parts');
    backupJob = V.job(auto ? 'Automatic backup' : 'Backing up', async say => {
      try {
        if (!has('rsync')) { say('Backups need rsync (part of the PC extras).'); return false; }
        const mp = await V.mountFor(d.path); const base = path.join(mp, 'TrimangeesOS-Backups'); const mirror = path.join(base, 'Mirror');
        const older = path.join(base, 'Older', new Date().toISOString().slice(0, 10)); fs.mkdirSync(mirror, { recursive: true });
        const fat = /vfat|exfat|ntfs/.test(d.fstype || '');
        say('Copying what changed since the last backup to ' + (d.label || d.path), 5);
        const args = [fat ? '-rt' : '-a', '--modify-window=2', '--delete', '--backup', '--backup-dir=' + older, '--exclude', 'Users/*/.tri/versions/', '--exclude', 'Users/*/Key-Max/', '--exclude', 'TriGuard/', '--info=progress2', '--no-inc-recursive',
          path.join(dataRoot(), 'Users') , path.join(dataRoot(), 'Apps'), mirror + '/'];
        let last = 0;
        const code = await V.stream(say, 'rsync', args.filter(Boolean), { quiet: true, timeout: 8 * 3600e3, onLine: l => { const m = l.match(/(\d+)%/); if (m && Date.now() - last > 1500) { last = Date.now(); say(null, 5 + Math.round(+m[1] * .9)); } } });
        // keep 30 days of older copies
        try { for (const e of fs.readdirSync(path.join(base, 'Older'))) if (/^\d{4}-\d\d-\d\d$/.test(e) && Date.now() - new Date(e).getTime() > 30 * 864e5) fs.rmSync(path.join(base, 'Older', e), { recursive: true, force: true }); } catch {}
        await run('sync', [], { timeout: 600000 });
        const ok = code === 0 || code === 24; setS('backup', { last: Date.now(), ok, msg: ok ? 'Backed up to ' + (d.label || d.path) : 'The backup stopped (code ' + code + ')' });
        TG() && TG().log({ kind: 'backup', ok, drive: d.label || d.path, auto: !!auto });
        if (auto) push({ type: 'triguard-backup', ok, drive: d.label || d.path });
        say(ok ? 'Backup done' : 'The backup did not finish (code ' + code + ')', 100); return ok;
      } catch (e) { setS('backup', { ok: false, msg: e.message }); say(e.message); return false; }
      finally { setTimeout(() => backupJob = null, 1000); }
    });
    return backupJob;
  }

  // ================================================================== copy text from pictures
  let ocrJob = null;
  async function ocr(file, lang) {
    if (!has('tesseract')) throw new Error('needs-install');
    const l = /^[a-z_+]{3,40}$/.test(lang || '') ? lang : 'eng';
    const r = await run('tesseract', [file, 'stdout', '-l', l, '--psm', '3'], { timeout: 120000 });
    if (!r.ok && !r.out) throw new Error((r.err || 'Could not read the picture').split('\n').slice(-3).join(' ').slice(0, 200));
    return r.out.replace(/\f/g, '').replace(/\n{3,}/g, '\n\n').trim();
  }
  function ocrInstall() {
    if (ocrJob && !ocrJob.done) return ocrJob;
    return ocrJob = V.job('Installing text recognition', async say => {
      const nosync = path.join(__dirname, 'native', 'nosync.so'); const env = fs.existsSync(nosync) ? { LD_PRELOAD: nosync } : {};
      say('Getting the list of programs', 5); await V.stream(say, 'apt-get', ['update', '-q'], { env, quiet: true, timeout: 300000 });
      say('Installing Tesseract (about 10 MB)', 30);
      const c = await V.stream(say, 'apt-get', ['install', '-y', '-q', '--no-install-recommends', 'tesseract-ocr', 'tesseract-ocr-eng'], { env, quiet: true, timeout: 1800000 });
      await run('apt-get', ['clean'], { timeout: 60000 }); say(c === 0 ? 'Ready' : 'Installing did not finish', 100); return c === 0;
    });
  }

  // ================================================================== Phone link and Nearby share (a small server on the local network)
  const LPORT = 7788, UPORT = 7789;
  let lan = null, phone = null, lastUse = 0, offers = {}, nearbyOn = false, udp = null;
  const myId = crypto.randomBytes(6).toString('hex');
  const ips = () => { const out = []; for (const [n, l] of Object.entries(os.networkInterfaces())) for (const a of l || []) if (a.family === 'IPv4' && !a.internal && !/^(docker|veth|br-|virbr|lxc|tun|tap)/.test(n)) out.push({ n, ip: a.address, mask: a.netmask }); return out.sort((a, b) => (/^w/.test(b.n) - /^w/.test(a.n))); };
  const pcName = () => S().nearby.name || (os.hostname() === 'trimangees' || !os.hostname() ? (users()[0] ? users()[0] + '\'s PC' : 'TrimangeesOS PC') : os.hostname());
  async function fw(open) { if (!ISO || !has('ufw')) return; const st = await run('ufw', ['status']); if (!/Status: active/.test(st.out)) return;
    for (const r of [LPORT + '/tcp', UPORT + '/udp']) await run('ufw', [open ? 'allow' : 'delete', ...(open ? [r, 'comment', 'TrimangeesOS sharing'] : ['allow', r])]); }
  function lanStart() {
    if (lan) return Promise.resolve(true);
    return new Promise(res => { lan = http.createServer(lanHandle); lan.on('error', () => { lan = null; res(false); }); lan.listen(LPORT, '0.0.0.0', () => { fw(true); res(true); }); });
  }
  function lanMaybeStop() { if (lan && !phone && !nearbyOn && !Object.values(offers).some(o => o.state === 'sending')) { lan.close(); lan = null; fw(false); } }
  setInterval(() => { if (phone && Date.now() - lastUse > 30 * 60e3) { phone = null; push({ type: 'phonelink', state: 'off', why: 'idle' }); lanMaybeStop(); } }, 60e3);
  const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>
    body{font-family:system-ui,sans-serif;margin:0;background:#11131c;color:#eee}header{padding:18px 20px;background:linear-gradient(135deg,#ff8a3d,#c2410c);font-weight:700;font-size:19px}
    main{padding:16px 18px;max-width:640px;margin:auto}.card{background:#1c1f2c;border-radius:14px;padding:16px;margin-bottom:14px}.btn{display:block;width:100%;padding:15px;border:0;border-radius:12px;background:#ff8a3d;color:#1a0d00;font-size:17px;font-weight:700}
    .row{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #2a2e3e}.row a{margin-left:auto;color:#ffb07a;font-weight:600;text-decoration:none}.muted{color:#9aa0b3;font-size:13px}progress{width:100%;height:10px}</style></head><body><header>${title}</header><main>${body}</main></body></html>`;
  function sendJSON(res, code, o) { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); }
  function saveUpload(req, dir, name, max = 4e9) {
    return new Promise((ok, bad) => {
      fs.mkdirSync(dir, { recursive: true }); const f = uniq(path.join(dir, safeName(name))); const out = fs.createWriteStream(f); let n = 0;
      req.on('data', c => { n += c.length; if (n > max) { req.destroy(); out.destroy(); fs.rm(f, () => {}); bad(new Error('too big')); } });
      req.pipe(out); out.on('finish', () => ok({ f, n })); out.on('error', bad); req.on('error', bad);
    });
  }
  async function lanHandle(req, res) {
    try {
      const u = new URL(req.url, 'http://x'); const seg = u.pathname.split('/').filter(Boolean);
      // ---------- phone link: /p/<token>/...
      if (seg[0] === 'p') {
        if (!phone || seg[1] !== phone.token) { res.writeHead(403, { 'Content-Type': 'text/html' }); return res.end(page('Phone link is off', '<div class="card">Open <b>Phone link</b> on your TrimangeesOS PC and scan the new QR code.</div>')); }
        lastUse = Date.now();
        if (req.method === 'GET' && !seg[2]) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(page('📱 ' + pcName(), PHONE_HTML)); }
        if (req.method === 'GET' && seg[2] === 'list') return sendJSON(res, 200, { pc: pcName(), files: phone.files.map((f, i) => ({ i, name: path.basename(f), size: (() => { try { return fs.statSync(f).size; } catch { return 0; } })() })) });
        if (req.method === 'GET' && seg[2] === 'dl') { const f = phone.files[+seg[3]]; if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
          res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': fs.statSync(f).size, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(f))}` }); return fs.createReadStream(f).pipe(res); }
        if (req.method === 'POST' && seg[2] === 'up') { const name = u.searchParams.get('name') || 'photo.jpg';
          const dir = path.join(dataRoot(), 'Users', phone.user, 'Downloads', 'From phone'); const r = await saveUpload(req, dir, name);
          push({ type: 'phonelink', state: 'got', name: path.basename(r.f), size: r.n, path: '/' + path.relative(dataRoot(), r.f).split(path.sep).join('/') }); return sendJSON(res, 200, { ok: true }); }
      }
      // ---------- nearby share: /n/...
      if (seg[0] === 'n') {
        if (req.method === 'GET' && seg[1] === 'hello') return sendJSON(res, 200, { id: myId, name: pcName(), visible: nearbyOn });
        if (!nearbyOn && !(seg[1] === 'recv' && offers[seg[2]])) return sendJSON(res, 403, { ok: false, error: 'not visible' });
        if (req.method === 'POST' && seg[1] === 'offer') { const b = await json(req); const id = crypto.randomBytes(8).toString('hex');
          const files = (b.files || []).slice(0, 500).map(f => ({ name: safeName(f.name), size: +f.size || 0 }));
          offers[id] = { id, from: String(b.from || 'A TrimangeesOS PC').slice(0, 60), files, state: 'waiting', token: crypto.randomBytes(12).toString('hex'), t: Date.now(), got: 0 };
          push({ type: 'nearby-offer', id, from: offers[id].from, files: files.length, size: files.reduce((a, f) => a + f.size, 0), names: files.slice(0, 4).map(f => f.name) });
          setTimeout(() => { if (offers[id] && offers[id].state === 'waiting') offers[id].state = 'declined'; }, 120e3);
          return sendJSON(res, 200, { ok: true, id }); }
        if (req.method === 'GET' && seg[1] === 'offer') { const o = offers[seg[2]]; if (!o) return sendJSON(res, 404, { ok: false }); return sendJSON(res, 200, { ok: true, state: o.state, token: o.state === 'accepted' ? o.token : undefined }); }
        if (req.method === 'POST' && seg[1] === 'recv') { const o = offers[seg[2]]; if (!o || o.state !== 'accepted' || seg[3] !== o.token) return sendJSON(res, 403, { ok: false });
          const f = o.files[+seg[4]]; if (!f) return sendJSON(res, 400, { ok: false });
          const r = await saveUpload(req, path.join(dataRoot(), 'Users', o.user, 'Downloads', 'Nearby share'), f.name, Math.max(f.size * 1.01 + 1024, 1024));
          o.got++; o.paths = (o.paths || []).concat('/' + path.relative(dataRoot(), r.f).split(path.sep).join('/'));
          if (o.got >= o.files.length) { o.state = 'done'; push({ type: 'nearby-done', id: o.id, from: o.from, n: o.got, paths: o.paths.slice(0, 20) }); }
          return sendJSON(res, 200, { ok: true }); }
      }
      res.writeHead(404); res.end();
    } catch (e) { try { sendJSON(res, 500, { ok: false, error: e.message }); } catch {} }
  }
  function udpStart() {
    if (udp) return; udp = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    udp.on('message', (m, r) => { if (!nearbyOn) return; if (String(m) === 'TRI-NEARBY?') { const b = Buffer.from(JSON.stringify({ tri: 1, id: myId, name: pcName(), port: LPORT })); udp.send(b, r.port, r.address); } });
    udp.on('error', () => { try { udp.close(); } catch {} udp = null; });
    udp.bind(UPORT, () => { try { udp.setBroadcast(true); } catch {} });
  }
  async function discover() {
    const found = new Map(); const s = dgram.createSocket('udp4');
    s.on('message', (m, r) => { try { const o = JSON.parse(String(m)); if (o.tri && o.id !== myId) found.set(o.id, { id: o.id, name: o.name, ip: r.address, port: o.port }); } catch {} });
    await new Promise(r => s.bind(0, r)); s.setBroadcast(true);
    const targets = new Set(['255.255.255.255']); for (const a of ips()) { const ip = a.ip.split('.').map(Number), m = a.mask.split('.').map(Number); targets.add(ip.map((x, i) => (x & m[i]) | (~m[i] & 255)).join('.')); }
    for (let k = 0; k < 3; k++) { for (const t of targets) s.send('TRI-NEARBY?', UPORT, t); await new Promise(r => setTimeout(r, 600)); }
    s.close(); return [...found.values()];
  }
  function sendFiles(dev, list, from) {   // list: real paths
    return V.job('Sending to ' + dev.name, async (say, jb) => {
      const files = list.filter(f => fs.existsSync(f) && fs.statSync(f).isFile()).map(f => ({ f, name: path.basename(f), size: fs.statSync(f).size }));
      if (!files.length) { say('Nothing to send'); return false; }
      const base = `http://${dev.ip}:${dev.port}`;
      const r = await (await fetch(base + '/n/offer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from, files: files.map(x => ({ name: x.name, size: x.size })) }) })).json();
      if (!r.ok) { say('That PC is not accepting files now.'); return false; }
      say('Waiting for ' + dev.name + ' to accept…', 3); let st;
      for (let i = 0; i < 125; i++) { st = await (await fetch(base + '/n/offer/' + r.id)).json(); if (st.state !== 'waiting') break; await new Promise(x => setTimeout(x, 1000)); }
      if (!st || st.state !== 'accepted') { say(st && st.state === 'declined' ? dev.name + ' said no, or did not answer.' : 'No answer.'); return false; }
      const total = files.reduce((a, f) => a + f.size, 0) || 1; let done = 0;
      for (let i = 0; i < files.length; i++) { const x = files[i]; say('Sending ' + x.name);
        const okSend = await new Promise(ok => { const q = http.request({ host: dev.ip, port: dev.port, method: 'POST', path: `/n/recv/${r.id}/${st.token}/${i}`, headers: { 'Content-Length': x.size } }, rs => { rs.resume(); ok(rs.statusCode === 200); });
          q.on('error', () => ok(false)); let sent = 0; const rd = fs.createReadStream(x.f); rd.on('data', c => { sent += c.length; jb.pct = Math.round((done + sent) / total * 100); }); rd.pipe(q); });
        if (!okSend) { say('Sending ' + x.name + ' failed.'); return false; } done += x.size; say(null, Math.round(done / total * 100)); }
      say(`Sent ${files.length} file(s)`, 100); return true;
    });
  }

  // ================================================================== start-up
  if (ISO) {
    setTimeout(() => { protStart(); webApply().catch(() => {}); }, 12000);
    setInterval(() => { if (S().prot.on && watchers.size < 5) protStart(); }, 5 * 60e3);
    setTimeout(schedule, 4 * 60e3); setInterval(schedule, 10 * 60e3);
    setInterval(async () => { const w = S().web; if (w.on && Date.now() - w.last > 864e5) await webUpdate().catch(() => {}); }, 30 * 60e3);
    setTimeout(async () => { const w = S().web; if (w.on && !w.count) await webUpdate().catch(() => {}); }, 5 * 60e3);
  }
  setTimeout(() => { if (S().nearby.visible) { nearbyOn = true; lanStart(); udpStart(); } }, 15000);

  // ================================================================== routes
  const rel = p => '/' + path.relative(dataRoot(), p).split(path.sep).join('/');
  return {
    'GET /api/v296/state': async () => { const s = S();
      return { ok: true, iso: ISO, prot: { ...s.prot, watching: watchers.size, roots: protRoots().map(rel), alert: alertOpen }, web: { ...s.web, file: fs.existsSync(WEBF()) }, sched: s.sched, backup: { ...s.backup, running: backupJob ? backupJob.id : null },
        ocr: ISO && has('tesseract'), nearby: { ...s.nearby, on: nearbyOn, name: pcName() }, phone: phone ? { on: true, url: phone.url } : { on: false } }; },
    'POST /api/v296/settings': async req => { const b = await json(req); const s = S();
      if (b.prot) { setS('prot', { on: b.prot.on !== undefined ? !!b.prot.on : s.prot.on, extra: Array.isArray(b.prot.extra) ? b.prot.extra.map(String).slice(0, 20) : s.prot.extra, allowed: Array.isArray(b.prot.allowed) ? b.prot.allowed.map(String) : s.prot.allowed }); protStart(); }
      if (b.web) { setS('web', { on: b.web.on !== undefined ? !!b.web.on : s.web.on, allow: Array.isArray(b.web.allow) ? b.web.allow.map(x => String(x).toLowerCase().trim()).filter(x => DOM.test(x)).slice(0, 500) : s.web.allow }); await webApply().catch(() => {}); if (S().web.on && !S().web.count) webUpdate().catch(() => {}); }
      if (b.sched) setS('sched', { on: b.sched.on !== undefined ? !!b.sched.on : s.sched.on, day: b.sched.day === 'daily' ? 'daily' : b.sched.day !== undefined ? clampInt(b.sched.day, 0, 6) : s.sched.day, hour: b.sched.hour !== undefined ? clampInt(b.sched.hour, 0, 23) : s.sched.hour });
      if (b.backup) { const d = b.backup.dev ? (V.backupDrives ? (await V.backupDrives()).find(x => x.path === b.backup.dev) : null) : null;
        const uuid = d ? (await run('lsblk', ['-no', 'UUID', d.path])).out.trim() : undefined;
        setS('backup', { on: b.backup.on !== undefined ? !!b.backup.on : s.backup.on, every: ['day', 'week'].includes(b.backup.every) ? b.backup.every : s.backup.every, ...(d ? { uuid, label: d.label, fstype: d.fstype } : {}) }); }
      if (b.nearby) { const v = b.nearby.visible !== undefined ? !!b.nearby.visible : s.nearby.visible; setS('nearby', { visible: v, name: b.nearby.name !== undefined ? String(b.nearby.name).slice(0, 40) : s.nearby.name });
        nearbyOn = v; if (v) { await lanStart(); udpStart(); } else { if (udp) { try { udp.close(); } catch {} udp = null; } lanMaybeStop(); } }
      return { ok: true };
    },
    'POST /api/v296/protect': async req => { const b = await json(req); if (b.test && process.env.TRI_TEST) { await freeze(Array.from({ length: 40 }, (_, i) => path.join(protRoots()[0] || dataRoot(), 'test' + i + '.locked')), ['x', 'y', 'z']); return { ok: true, alert: alertOpen }; } return protDecide(b.action); },
    'POST /api/v296/web-update': async () => { if (!V.job) return { ok: false }; const j = V.job('Updating web protection', say => webUpdate(say)); return { ok: true, job: j.id }; },
    'GET /api/v296/web-check': async (req, u) => webCheck(u.searchParams.get('host')),
    'POST /api/v296/backup-now': async req => { const b = await json(req); const s = S().backup; let d = b.dev ? (await V.backupDrives()).find(x => x.path === b.dev) : s.uuid ? await findDrive(s.uuid) : null;
      if (!d) return { ok: false, error: 'Plug in your backup drive first.' }; if (backupJob) return { ok: true, job: backupJob.id }; return { ok: true, job: startBackup(d, false).id }; },
    'POST /api/v296/backup-restore': async req => { const b = await json(req); const s = S().backup; const d = s.uuid ? await findDrive(s.uuid) : null; if (!d) return { ok: false, error: 'Plug in your backup drive first.' };
      const j = V.job('Restoring from the automatic backup', async say => { markBusy(3600e3); try { const mp = await V.mountFor(d.path); const mirror = path.join(mp, 'TrimangeesOS-Backups', 'Mirror');
        const src = b.path ? path.join(mirror, String(b.path).replace(/^\/+/, '')) : null; if (src && !src.startsWith(mirror + path.sep)) return false;
        say('Copying files back (nothing newer is overwritten)', 5);
        const code = await V.stream(say, 'rsync', ['-rt', '--update', src || path.join(mirror, 'Users'), src ? path.dirname(path.join(dataRoot(), String(b.path).replace(/^\/+/, ''))) + '/' : dataRoot() + '/'], { quiet: true, timeout: 8 * 3600e3 });
        say(code === 0 ? 'Restored' : 'Did not finish (code ' + code + ')', 100); return code === 0; } finally { markBusy(5000); } });
      return { ok: true, job: j.id }; },
    'POST /api/v296/ocr': async req => { const b = await json(req); if (!ISO) return { ok: false, error: 'Copying text from pictures works on the PC and VirtualBox editions.' };
      let file = null, tmp = null;
      try { if (b.path) file = resolve(b.path); else if (b.data) { tmp = path.join(os.tmpdir(), 'tri-ocr-' + Date.now() + '.png'); fs.writeFileSync(tmp, Buffer.from(String(b.data).replace(/^data:[^,]+,/, ''), 'base64')); file = tmp; }
        if (!file) return { ok: false }; return { ok: true, text: await ocr(file, b.lang) }; }
      catch (e) { return e.message === 'needs-install' ? { ok: false, install: true } : { ok: false, error: e.message }; } finally { if (tmp) fs.rm(tmp, () => {}); } },
    'POST /api/v296/ocr-install': async () => ISO ? { ok: true, job: ocrInstall().id } : { ok: false },
    'POST /api/v296/phone': async (req, u) => { const b = await json(req);
      if (b.on === false) { phone = null; lanMaybeStop(); return { ok: true }; }
      const user = String(b.user || '').replace(/[^\w .-]/g, ''); if (!user) return { ok: false, error: 'No user' };
      if (!(await lanStart())) return { ok: false, error: 'Could not open the sharing port ' + LPORT + '.' };
      const ip = ips()[0]; if (!ip) { phone = null; lanMaybeStop(); return { ok: false, error: 'Connect to Wi-Fi first.' }; }
      if (!phone || phone.user !== user) phone = { token: crypto.randomBytes(12).toString('base64url'), user, files: [] };
      if (Array.isArray(b.send)) for (const p of b.send.slice(0, 100)) { const r = resolve(String(p)); if (fs.existsSync(r) && fs.statSync(r).isFile() && !phone.files.includes(r)) phone.files.push(r); }
      if (Array.isArray(b.unsend)) phone.files = phone.files.filter(f => !b.unsend.includes(rel(f)));
      lastUse = Date.now(); phone.url = `http://${ip.ip}:${LPORT}/p/${phone.token}`;
      return { ok: true, url: phone.url, files: phone.files.map(rel), all: ips().map(x => x.ip) }; },
    'GET /api/v296/nearby': async () => ({ ok: true, devices: await discover() }),
    'POST /api/v296/nearby-send': async req => { const b = await json(req); const dev = b.dev; if (!dev || !/^[\d.]+$/.test(dev.ip || '')) return { ok: false };
      const files = (b.paths || []).map(p => resolve(String(p))).filter(p => p.startsWith(dataRoot() + path.sep));
      return { ok: true, job: sendFiles({ ip: dev.ip, port: +dev.port || LPORT, name: String(dev.name || 'PC') }, files, String(b.from || pcName())).id }; },
    'POST /api/v296/nearby-answer': async req => { const b = await json(req); const o = offers[b.id]; if (!o || o.state !== 'waiting') return { ok: false };
      o.state = b.accept ? 'accepted' : 'declined'; o.user = String(b.user || users()[0] || 'Public').replace(/[^\w .-]/g, ''); return { ok: true }; }
  };
  function clampInt(v, a, b) { v = parseInt(v, 10); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a; }
};

const PHONE_HTML = `
<div class="card"><div style="font-weight:600;margin-bottom:10px">Send to the PC</div>
<input id="f" type="file" multiple style="display:none"><button class="btn" onclick="f.click()">📷 Choose photos or files</button>
<div id="st" class="muted" style="margin-top:10px">They go to Downloads › From phone on the PC.</div><progress id="pg" value="0" max="1" style="display:none"></progress></div>
<div class="card"><div style="font-weight:600">From the PC</div><div id="l" class="muted" style="margin-top:6px">Nothing yet. On the PC, press "Send to phone".</div></div>
<script>
const base = location.pathname.replace(/\\/$/, '');
f.onchange = async () => { const fs = [...f.files]; if (!fs.length) return; pg.style.display = 'block'; let done = 0; const total = fs.reduce((a, x) => a + x.size, 0) || 1;
  for (const x of fs) { st.textContent = 'Sending ' + x.name + '…';
    await new Promise((ok, bad) => { const r = new XMLHttpRequest(); r.open('POST', base + '/up?name=' + encodeURIComponent(x.name)); r.upload.onprogress = e => pg.value = (done + e.loaded) / total; r.onload = () => r.status == 200 ? ok() : bad(); r.onerror = bad; r.send(x); }).catch(() => st.textContent = 'Could not send ' + x.name);
    done += x.size; }
  pg.value = 1; st.textContent = '✅ Sent ' + fs.length + ' file(s) to the PC.'; f.value = ''; };
async function list() { try { const j = await (await fetch(base + '/list', { cache: 'no-store' })).json(); if (!j.files.length) return;
  l.innerHTML = ''; for (const x of j.files) { const d = document.createElement('div'); d.className = 'row'; const s = document.createElement('span'); s.textContent = x.name + ' · ' + (x.size > 1e6 ? (x.size / 1e6).toFixed(1) + ' MB' : Math.ceil(x.size / 1e3) + ' KB');
    const a = document.createElement('a'); a.href = base + '/dl/' + x.i; a.textContent = 'Download'; d.append(s, a); l.append(d); } } catch {} }
list(); setInterval(list, 4000);
</script>`;
