// TrimangeesOS Max 2.9.9 — system tools (server side):
//  • Task Manager: real programs, per-core CPU, memory, disk and network speed, temperature (from /proc and /sys)
//  • Battery health: wear, charge cycles, power draw and a 7-day history (from /sys/class/power_supply)
//  • Disk Cleanup: finds duplicates, big files, old downloads and empty folders (the desktop moves them to the Recycle Bin)
//  • Archives: 7z / rar / tar extract and 7z compress (the 7zip program installs the first time it's needed)
//  • USB formatter: removable drives only — never the internal drives, the TrimangeesOS stick or the data drive
//  • Scanner: SANE scanners (sane-utils installs the first time it's needed)
//  • Game mode: pauses scheduled scans, backups and definition updates while you play
'use strict';
const fs = require('fs'), fsp = fs.promises, path = require('path'), crypto = require('crypto'), os = require('os');

module.exports = function ({ json, dataRoot, resolve, routes }) {
  const linux = process.platform === 'linux', ISO = linux && fs.existsSync('/opt/trimangees');
  const V = global.__triV29 || {};
  const run = V.run || (() => Promise.resolve({ ok: false, out: '', err: '' }));
  const has = V.has || (() => false);
  const rd = f => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return null; } };
  const push = ev => { try { global.__triPush && global.__triPush(ev); } catch {} };
  const busy = ms => { try { global.__triOwnBusy && global.__triOwnBusy(ms); } catch {} };
  const safeUser = u => String(u || '').replace(/[^\w .-]/g, '');
  const aptEnv = () => { const n = path.join(__dirname, 'native', 'nosync.so'); return fs.existsSync(n) ? { LD_PRELOAD: n } : {}; };
  const installJobs = {};
  function aptInstall(title, pkgs) {   // one job per package set; honest about failures
    const k = pkgs.join(' '); if (installJobs[k] && !installJobs[k].done) return installJobs[k];
    return installJobs[k] = V.job(title, async say => {
      if (!ISO) { say('Installing programs works in the PC and VirtualBox editions.'); return false; }
      const env = aptEnv();
      say('Getting the list of programs', 5);
      if (await V.stream(say, 'apt-get', ['update', '-q'], { env, quiet: true, timeout: 300000 }) !== 0) { say('Could not reach Ubuntu. Check the internet connection and try again.'); return false; }
      say('Installing ' + k, 40);
      const c = await V.stream(say, 'apt-get', ['install', '-y', '-q', '--no-install-recommends', ...pkgs], { env, quiet: true, timeout: 1800000 });
      await run('apt-get', ['clean'], { timeout: 60000 });
      say(c === 0 ? 'Ready' : 'Installing did not finish', 100); return c === 0;
    });
  }

  // =============================================================== Task Manager
  const HZ = 100, PAGE = 4096;
  let lastCpu = null, lastProc = new Map(), lastDisk = null, lastNet = null, lastT = 0;
  const uname = new Map(); try { for (const l of fs.readFileSync('/etc/passwd', 'utf8').split('\n')) { const p = l.split(':'); if (p[2]) uname.set(p[2], p[0]); } } catch {}
  function cpuTimes() { const out = []; for (const l of (rd('/proc/stat') || '').split('\n')) { if (!/^cpu\d*/.test(l)) continue; const n = l.trim().split(/\s+/).slice(1).map(Number); const idle = n[3] + (n[4] || 0); out.push({ idle, total: n.reduce((a, b) => a + b, 0) }); } return out; }
  function diskBytes() { let r = 0, w = 0; for (const l of (rd('/proc/diskstats') || '').split('\n')) { const p = l.trim().split(/\s+/); if (p.length < 14 || !/^(sd[a-z]+|nvme\d+n\d+|vd[a-z]+|mmcblk\d+)$/.test(p[2])) continue; r += +p[5] * 512; w += +p[9] * 512; } return { r, w }; }
  function netBytes() { let rx = 0, tx = 0; for (const l of (rd('/proc/net/dev') || '').split('\n').slice(2)) { const [n, rest] = l.split(':'); if (!rest || /^\s*lo$/.test(n)) continue; const p = rest.trim().split(/\s+/).map(Number); rx += p[0]; tx += p[8]; } return { rx, tx }; }
  function temps() {
    const out = []; try { for (const z of fs.readdirSync('/sys/class/thermal')) { if (!z.startsWith('thermal_zone')) continue; const t = +rd(`/sys/class/thermal/${z}/temp`); const type = rd(`/sys/class/thermal/${z}/type`) || z; if (t > 0 && t < 150000) out.push({ name: type, c: Math.round(t / 100) / 10 }); } } catch {}
    try { for (const hw of fs.readdirSync('/sys/class/hwmon')) { const d = `/sys/class/hwmon/${hw}/`; const name = rd(d + 'name') || hw; for (const f of fs.readdirSync(d)) { const m = /^temp(\d+)_input$/.exec(f); if (!m) continue; const t = +rd(d + f); if (t > 0 && t < 150000) out.push({ name: (rd(d + `temp${m[1]}_label`) || name), c: Math.round(t / 100) / 10 }); } } } catch {}
    return out.slice(0, 12);
  }
  // the OS's own processes are shown but can't be ended from here
  const PROTECT = /^(systemd|Xorg|Xwayland|dbus-daemon|NetworkManager|kthreadd|init|sshd|login|agetty|udevd|systemd-.*|polkitd|pipewire|wireplumber|pulseaudio)$/;
  function procs(dt) {
    const out = []; let ids = []; try { ids = fs.readdirSync('/proc').filter(n => /^\d+$/.test(n)); } catch {}
    const seen = new Map();
    for (const pid of ids) {
      const st = rd(`/proc/${pid}/stat`); if (!st) continue;
      const e = st.lastIndexOf(')'); const name = st.slice(st.indexOf('(') + 1, e); const f = st.slice(e + 2).split(' ');
      const ppid = +f[1], ticks = +f[11] + +f[12], rss = +f[21] * PAGE, threads = +f[17];
      if (+f[6] === 0 && ppid === 2) continue;   // kernel threads
      if (pid === '2' || ppid === 2) continue;
      const prev = lastProc.get(pid); seen.set(pid, ticks);
      const cpu = prev != null && dt > 0 ? Math.max(0, (ticks - prev) / HZ / dt * 100 / os.cpus().length) : 0;
      let cmd = ''; try { cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').filter(Boolean).join(' ').slice(0, 300); } catch {}
      if (!cmd) continue;
      const uid = ((rd(`/proc/${pid}/status`) || '').match(/^Uid:\s+(\d+)/m) || [])[1];
      out.push({ pid: +pid, ppid, name, cmd, cpu: Math.round(cpu * 10) / 10, mem: rss, threads, user: uname.get(uid) || uid, state: f[0], protected: +pid === 1 || +pid === process.pid || PROTECT.test(name) });
    }
    lastProc = seen; return out;
  }
  async function snapshot() {
    const now = Date.now() / 1000, dt = lastT ? now - lastT : 0;
    const c = cpuTimes(); let cores = [], total = 0;
    if (lastCpu && lastCpu.length === c.length) { const pct = (a, b) => { const t = a.total - b.total; return t > 0 ? Math.round((1 - (a.idle - b.idle) / t) * 1000) / 10 : 0; }; total = pct(c[0], lastCpu[0]); cores = c.slice(1).map((x, i) => pct(x, lastCpu[i + 1])); }
    const d = diskBytes(), n = netBytes();
    const disk = lastDisk && dt ? { read: Math.max(0, (d.r - lastDisk.r) / dt), write: Math.max(0, (d.w - lastDisk.w) / dt) } : { read: 0, write: 0 };
    const net = lastNet && dt ? { down: Math.max(0, (n.rx - lastNet.rx) / dt), up: Math.max(0, (n.tx - lastNet.tx) / dt) } : { down: 0, up: 0 };
    const mi = {}; for (const l of (rd('/proc/meminfo') || '').split('\n')) { const m = /^(\w+):\s+(\d+)/.exec(l); if (m) mi[m[1]] = +m[2] * 1024; }
    const list = procs(dt);
    lastCpu = c; lastDisk = d; lastNet = n; lastT = now;
    const freq = (() => { const v = []; try { for (const x of fs.readdirSync('/sys/devices/system/cpu')) { const f = rd(`/sys/devices/system/cpu/${x}/cpufreq/scaling_cur_freq`); if (f) v.push(+f); } } catch {} return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length / 1000) : null; })();
    const up = +((rd('/proc/uptime') || '0').split(' ')[0]);
    return { ok: true, cpu: total, cores, model: (os.cpus()[0] || {}).model || '', freq, uptime: up, load: os.loadavg(),
      mem: { total: mi.MemTotal || os.totalmem(), avail: mi.MemAvailable || os.freemem(), cached: (mi.Cached || 0) + (mi.Buffers || 0), swapTotal: mi.SwapTotal || 0, swapFree: mi.SwapFree || 0 },
      disk, net, temps: temps(), procs: list, count: list.length, gameMode: !!global.__triGameMode };
  }

  // =============================================================== battery health
  const BAT = () => { try { return fs.readdirSync('/sys/class/power_supply').find(n => /^BAT/.test(n)); } catch { return null; } };
  const histFile = () => path.join(dataRoot() || os.tmpdir(), '.tri-battery.json');
  function batteryInfo() {
    const b = BAT(); if (!b) return { ok: true, present: false };
    const d = `/sys/class/power_supply/${b}/`; const n = f => { const v = rd(d + f); return v == null || v === '' ? null : +v; };
    const eFull = n('energy_full') ?? n('charge_full'), eDesign = n('energy_full_design') ?? n('charge_full_design'), eNow = n('energy_now') ?? n('charge_now');
    const unitWh = n('energy_full') != null; const volt = n('voltage_now') ?? n('voltage_min_design');
    const toWh = v => v == null ? null : unitWh ? v / 1e6 : volt ? v / 1e6 * volt / 1e6 : null;
    const pw = n('power_now') != null ? n('power_now') / 1e6 : (n('current_now') != null && volt ? n('current_now') / 1e6 * volt / 1e6 : null);
    return { ok: true, present: true, name: b, maker: rd(d + 'manufacturer') || '', model: rd(d + 'model_name') || '', tech: rd(d + 'technology') || '', status: rd(d + 'status') || '',
      level: n('capacity'), cycles: n('cycle_count'), fullWh: toWh(eFull), designWh: toWh(eDesign), nowWh: toWh(eNow), watts: pw != null ? Math.abs(pw) : null,
      health: eFull && eDesign ? Math.round(eFull / eDesign * 1000) / 10 : null, volts: volt ? volt / 1e6 : null };
  }
  async function batteryLog() {
    const i = batteryInfo(); if (!i.present) return;
    let h = []; try { h = JSON.parse(await fsp.readFile(histFile(), 'utf8')); } catch {}
    h.push({ t: Date.now(), l: i.level, s: i.status[0] || '?', w: i.watts != null ? Math.round(i.watts * 10) / 10 : null });
    h = h.filter(x => Date.now() - x.t < 7 * 864e5); try { await fsp.writeFile(histFile(), JSON.stringify(h)); } catch {}
  }
  if (linux) { setTimeout(batteryLog, 60e3); setInterval(batteryLog, 10 * 60e3); }

  // =============================================================== Disk Cleanup
  const SKIPDIR = new Set(['.tri', '.keymax', 'Key-Max', '.trash', 'node_modules', '.git']);
  async function walk(dir, fn, depth = 0) {
    if (depth > 14) return; let ents; try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
    let count = 0;
    for (const e of ents) {
      const p = path.join(dir, e.name);
      if (e.isSymbolicLink()) { count++; continue; }
      if (e.isDirectory()) { if (SKIPDIR.has(e.name)) { count++; continue; } const sub = await walk(p, fn, depth + 1); if (sub === 0) fn({ type: 'emptydir', p }); count++; }
      else if (e.isFile()) { count++; fn({ type: 'file', p }); }
      else count++;
    }
    return count;
  }
  async function hashFile(p, size) {   // quick hash: start + middle + end, then full hash only for files that still match
    const fd = await fsp.open(p, 'r'); try {
      const h = crypto.createHash('sha1'); const buf = Buffer.alloc(Math.min(65536, size));
      for (const at of [0, Math.max(0, Math.floor(size / 2) - 32768), Math.max(0, size - 65536)]) { const { bytesRead } = await fd.read(buf, 0, buf.length, at); h.update(buf.subarray(0, bytesRead)); }
      return h.digest('hex');
    } finally { await fd.close(); }
  }
  async function fullHash(p) { return new Promise((res, rej) => { const h = crypto.createHash('sha1'); fs.createReadStream(p).on('data', d => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', rej); }); }
  async function cleanupScan(user, o = {}) {
    const root = dataRoot(); const home = path.join(root, 'Users', safeUser(user));
    const rel = p => '/' + path.relative(root, p).split(path.sep).join('/');
    const files = [], empties = [];
    await walk(home, x => { if (x.type === 'emptydir') empties.push(x.p); else files.push(x.p); });
    const stats = []; for (const p of files) { try { const s = await fsp.stat(p); stats.push({ p, size: s.size, mtime: s.mtimeMs }); } catch {} }
    // duplicates: same size → same quick hash → same full hash
    const bySize = new Map(); for (const s of stats) if (s.size >= (o.minDup || 1024)) { const a = bySize.get(s.size) || []; a.push(s); bySize.set(s.size, a); }
    const dups = [];
    for (const [size, group] of bySize) {
      if (group.length < 2) continue;
      const byQ = new Map(); for (const s of group) { try { const q = await hashFile(s.p, size); const a = byQ.get(q) || []; a.push(s); byQ.set(q, a); } catch {} }
      for (const g of byQ.values()) { if (g.length < 2) continue; const byF = new Map(); for (const s of g) { try { const f = await fullHash(s.p); const a = byF.get(f) || []; a.push(s); byF.set(f, a); } catch {} }
        for (const gg of byF.values()) if (gg.length > 1) { gg.sort((a, b) => a.mtime - b.mtime); dups.push({ size, files: gg.map(s => ({ path: rel(s.p), mtime: s.mtime })) }); } }
    }
    dups.sort((a, b) => b.size * (b.files.length - 1) - a.size * (a.files.length - 1));
    const big = stats.filter(s => s.size >= (o.bigMB || 200) * 1e6).sort((a, b) => b.size - a.size).slice(0, 100).map(s => ({ path: rel(s.p), size: s.size, mtime: s.mtime }));
    const dl = path.join(home, 'Downloads') + path.sep, old = Date.now() - (o.oldDays || 90) * 864e5;
    const oldDl = stats.filter(s => s.p.startsWith(dl) && s.mtime < old).sort((a, b) => b.size - a.size).map(s => ({ path: rel(s.p), size: s.size, mtime: s.mtime }));
    const empty = empties.filter(p => !/\/(Desktop|Documents|Downloads|Pictures|Music|Videos)$/.test(p) && p !== home).map(rel);
    return { ok: true, files: stats.length, dups: dups.slice(0, 300), big, oldDl, empty };
  }

  // =============================================================== archives (7-Zip)
  const SEVEN = () => ['7zz', '7z', '7za'].find(c => has(c));
  const ARCH = /\.(7z|rar|zip|tar|tgz|tbz2|txz|gz|bz2|xz|zst|iso|cab|arj|lzh|wim)$/i;
  function uniq(p) { if (!fs.existsSync(p)) return p; const ext = path.extname(p), base = p.slice(0, p.length - ext.length); for (let i = 2; ; i++) { const q = `${base} (${i})${ext}`; if (!fs.existsSync(q)) return q; } }
  function archiveJob(title, args, cwd, out, after) {
    return V.job(title, async say => {
      const bin = SEVEN(); if (!bin) { say('7-Zip is not installed yet.'); return false; }
      busy(120e3); let pct = 0;
      const code = await V.stream(say, bin, args, { cwd, quiet: true, timeout: 6 * 3600e3, onLine: l => { const m = /(\d+)%/.exec(l); if (m && +m[1] !== pct) { pct = +m[1]; say(null, pct); } else if (/^(ERROR|WARNING|Can not|Wrong password)/i.test(l)) say(l); } });
      busy(10e3);
      if (after) { try { out = (await after(code === 0)) || out; } catch (e) { say(e.message); } }
      if (code === 0) { say('Done — ' + out, 100); return true; }
      say(code === 2 ? 'The archive is damaged, or the password is wrong.' : 'Stopped with code ' + code); return false;
    });
  }

  // =============================================================== USB formatter
  const TEST_USB = process.env.TRI_TEST && process.env.TRI_TEST_USB;   // tests: a loop device that stands in for a USB stick
  async function usbDisks() {
    const r = await run('lsblk', ['-J', '-b', '-o', 'NAME,PATH,SIZE,TYPE,RM,HOTPLUG,TRAN,LABEL,FSTYPE,MOUNTPOINTS,MODEL,VENDOR']);
    let j; try { j = JSON.parse(r.out); } catch { return []; }
    const root = dataRoot() || ''; const mounts = (rd('/proc/mounts') || '').split('\n').map(l => l.split(' '));
    const liveDevs = mounts.filter(m => m[1] === '/run/live/medium' || m[1] === '/cdrom' || m[1] === '/' || m[1] === '/boot' || m[1] === '/boot/efi' || m[1] === '/mnt/trimangees' || (root && (root === m[1] || root.startsWith(m[1] + '/')) && m[1] !== '/')).map(m => m[0]);
    const out = [];
    for (const d of j.blockdevices || []) {
      const isTest = TEST_USB && d.path === TEST_USB;
      if (d.type !== 'disk' && !isTest) continue;
      const removable = isTest || ((d.rm === true || d.rm === '1' || d.hotplug === true || d.hotplug === '1') && d.tran === 'usb');
      if (!removable) continue;   // internal drives (C:, D:, the NVMe/SATA disks) never show up here
      const parts = d.children || []; const all = [d, ...parts];
      const system = all.some(p => liveDevs.includes(p.path) || (p.mountpoints || []).some(mp => mp && (mp === '/' || mp.startsWith('/run/live') || mp === '/mnt/trimangees' || (root && root.startsWith(mp + '/')))));
      if (system) continue;       // the TrimangeesOS stick and the data drive are never offered
      out.push({ dev: d.path, name: d.name, size: +d.size, model: [d.vendor, d.model].filter(Boolean).join(' ').trim() || 'USB drive',
        parts: parts.map(p => ({ dev: p.path, label: p.label || '', fs: p.fstype || '', size: +p.size, mounted: (p.mountpoints || []).filter(Boolean)[0] || null })) });
    }
    return out;
  }
  const FS = { exfat: ['mkfs.exfat', 'exfatprogs', 'exfat'], fat32: ['mkfs.vfat', 'dosfstools', 'fat32'], ntfs: ['mkfs.ntfs', 'ntfs-3g', 'ntfs'], ext4: ['mkfs.ext4', 'e2fsprogs', 'ext4'] };
  function formatJob(disk, fsKind, label) {
    return V.job('Formatting ' + disk.model, async say => {
      const [mk, pkg] = FS[fsKind];
      if (!has(mk)) { say(`Installing ${pkg}`, 5); const j = aptInstall('Installing ' + pkg, [pkg]); while (!j.done) await new Promise(r => setTimeout(r, 1000)); if (!j.ok || !has(mk)) { say('Could not install ' + pkg); return false; } }
      say('Unmounting', 10);
      for (const p of disk.parts) if (p.mounted) { const r = await run('umount', [p.dev], { timeout: 30000 }); if (!r.ok) { say('Could not unmount ' + p.dev + ' — close anything that is using it and try again.'); return false; } }
      say('Wiping the old layout', 20);
      await run('wipefs', ['-a', disk.dev], { timeout: 60000 });
      const type = fsKind === 'ext4' ? 'ext4' : fsKind === 'ntfs' ? 'ntfs' : 'fat32';
      let r = await run('parted', ['-s', disk.dev, 'mklabel', 'msdos', 'mkpart', 'primary', type, '1MiB', '100%'], { timeout: 60000 });
      if (!r.ok) { say('Could not make a new partition: ' + (r.err || '').slice(0, 200)); return false; }
      await run('partprobe', [disk.dev], { timeout: 30000 }); await run('udevadm', ['settle'], { timeout: 30000 });
      let part = null; for (let i = 0; i < 30 && !part; i++) { const l = await run('lsblk', ['-J', '-o', 'PATH,TYPE', disk.dev]); try { part = (JSON.parse(l.out).blockdevices[0].children || [])[0]?.path; } catch {} if (!part) { const guess = disk.dev + (/\d$/.test(disk.dev) ? 'p1' : '1'); if (fs.existsSync(guess)) part = guess; else await new Promise(r => setTimeout(r, 500)); } }
      if (!part) { say('The new partition did not appear.'); return false; }
      say('Formatting as ' + fsKind.toUpperCase(), 50);
      const lab = label.replace(/[^\w -]/g, '').slice(0, fsKind === 'fat32' ? 11 : 16) || 'USB';
      const args = fsKind === 'exfat' ? ['-n', lab, part] : fsKind === 'fat32' ? ['-F', '32', '-n', lab.toUpperCase(), part] : fsKind === 'ntfs' ? ['-f', '-L', lab, part] : ['-F', '-L', lab, part];
      r = await run(mk, args, { timeout: 1800000 });
      if (!r.ok) { say('Formatting failed: ' + (r.err || r.out).slice(0, 300)); return false; }
      await run('sync', [], { timeout: 120000 });
      say(`Done — ${disk.model} is now ${fsKind.toUpperCase()} “${lab}”`, 100); push({ type: 'usbformatted', dev: disk.dev }); return true;
    });
  }

  // =============================================================== scanner (SANE)
  async function scanners() {
    if (!has('scanimage')) return { ok: true, installed: false, devices: [] };
    const r = await run('scanimage', ['-f', '%d|%v %m|%t%n'], { timeout: 40000 });
    return { ok: true, installed: true, devices: r.out.split('\n').filter(Boolean).map(l => { const [id, name, type] = l.split('|'); return { id, name: name.trim(), type }; }) };
  }

  // =============================================================== game mode
  function gameMode(on) { global.__triGameMode = !!on; push({ type: 'gamemode', on: !!on }); return { ok: true, on: !!on }; }

  // =============================================================== one-time tidy-up (2.9.9)
  // Before 2.9.9 some apps made their folder again each time ("Cloud (2)", "Screenshots (3)" …) because "make folder"
  // always picks a new name. Those copies are empty: remove only empty ones whose original folder is still there.
  const DUPNAMES = new Set(['Cloud', 'Code', 'Screenshots', 'Videos', 'Screen recordings', 'Fonts', 'Arduino', 'TermiGuide Playground', 'notes']);
  async function tidyDupFolders() {
    const root = dataRoot(); if (!root) return; const mark = path.join(root, '.tri-tidy-299'); if (fs.existsSync(mark)) return;
    let n = 0;
    const scan = async (dir, depth) => { if (depth > 3) return; let ents; try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
      const names = new Set(ents.filter(e => e.isDirectory()).map(e => e.name));
      for (const e of ents) { if (!e.isDirectory() || e.name.startsWith('.')) continue; const m = /^(.+) \((\d+)\)$/.exec(e.name); const p = path.join(dir, e.name);
        if (m && DUPNAMES.has(m[1]) && names.has(m[1])) { try { if (!(await fsp.readdir(p)).length) { await fsp.rmdir(p); n++; continue; } } catch {} }
        await scan(p, depth + 1); } };
    for (const u of (() => { try { return fs.readdirSync(path.join(root, 'Users')); } catch { return []; } })()) await scan(path.join(root, 'Users', u), 0);
    try { fs.writeFileSync(mark, new Date().toISOString() + ' removed ' + n + '\n'); } catch {}
    if (n) console.log('[v299] removed ' + n + ' empty duplicate folders');
  }
  setTimeout(() => tidyDupFolders().catch(() => {}), 8000);

  // =============================================================== routes
  const must = b => { if (!b) throw new Error('Missing request'); return b; };
  return {
    'GET /api/v299/perf': async () => snapshot(),
    'POST /api/v299/kill': async req => {
      const b = must(await json(req)); const pid = b.pid | 0;
      if (pid <= 1 || pid === process.pid || pid === process.ppid) return { ok: false, error: 'TrimangeesOS needs this one to keep running.' };
      const name = ((rd(`/proc/${pid}/stat`) || '').match(/\((.*)\)/) || [])[1] || '';
      if (PROTECT.test(name)) return { ok: false, error: `${name} is part of the system, so it can't be ended here.` };
      try { process.kill(pid, b.force ? 'SIGKILL' : 'SIGTERM'); } catch (e) { return { ok: false, error: e.code === 'ESRCH' ? 'It has already closed.' : e.message }; }
      if (!b.force) setTimeout(() => { try { process.kill(pid, 0); process.kill(pid, 'SIGKILL'); } catch {} }, 4000);
      return { ok: true };
    },
    'GET /api/v299/battery': async () => { const i = batteryInfo(); let hist = []; try { hist = JSON.parse(await fsp.readFile(histFile(), 'utf8')); } catch {} return { ...i, hist }; },
    'POST /api/v299/cleanup': async req => { const b = must(await json(req)); return cleanupScan(b.user, b); },
    'GET /api/v299/archive': async () => ({ ok: true, installed: !!SEVEN(), supported: ISO }),
    'POST /api/v299/archive': async req => {
      const b = must(await json(req));
      if (b.action === 'install') {   // 7zip, then the RAR decoder (7zip-rar, from Ubuntu's multiverse) if it's offered — RAR needs it
        const j = V.job('Installing 7-Zip', async say => { const a = aptInstall('Installing 7-Zip', ['7zip']); while (!a.done) await new Promise(r => setTimeout(r, 800)); a.log.forEach(l => say(l)); if (!a.ok) return false;
          const r = await run('apt-get', ['install', '-y', '-q', '--no-install-recommends', '7zip-rar'], { env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive', ...aptEnv() }, timeout: 600000 });
          say(r.ok ? 'RAR support added' : 'RAR support isn\'t offered by this Ubuntu, so .rar files may not open (7z, zip, tar and the rest work).', 100); return true; });
        return { ok: true, job: j.id }; }
      if (!SEVEN()) return { ok: false, error: 'Install 7-Zip first.', needInstall: true };
      if (b.action === 'list') {
        const r = await run(SEVEN(), ['l', '-slt', '-ba', '-p' + (b.password || ''), resolve(b.path)], { timeout: 120000 });
        if (!r.ok) return { ok: false, error: /password|encrypted/i.test(r.out + r.err) ? 'This archive needs a password.' : 'Could not read the archive.', needPassword: /password|encrypted/i.test(r.out + r.err) };
        const items = []; let cur = {}; for (const l of r.out.split('\n')) { if (!l.trim()) { if (cur.Path) items.push({ path: cur.Path, size: +cur.Size || 0, dir: cur.Folder === '+' || /D/.test(cur.Attributes || '') }); cur = {}; continue; } const i = l.indexOf(' = '); if (i > 0) cur[l.slice(0, i)] = l.slice(i + 3); }
        if (cur.Path) items.push({ path: cur.Path, size: +cur.Size || 0, dir: cur.Folder === '+' });
        return { ok: true, items: items.slice(0, 5000), count: items.length };
      }
      if (b.action === 'extract') {
        const src = resolve(b.path); if (!ARCH.test(src) && !b.any) return { ok: false, error: 'That is not an archive 7-Zip knows.' };
        const base = path.basename(src).replace(/\.(tar\.)?[^.]+$/, '');
        const to = b.to ? resolve(b.to) : uniq(path.join(path.dirname(src), base)); await fsp.mkdir(to, { recursive: true });
        // an archive with one folder at the top goes straight next to the archive (no "Proj (2)/Proj")
        const info = { to };
        const after = async ok => {
          const kids = await fsp.readdir(to).catch(() => []);
          if (!ok) { if (!kids.length) await fsp.rmdir(to).catch(() => {}); return; }
          if (kids.length === 1 && !b.to && (await fsp.stat(path.join(to, kids[0]))).isDirectory()) {
            const tmp = to + '.tri-x'; await fsp.rename(to, tmp); const dest = uniq(path.join(path.dirname(to), kids[0])); await fsp.rename(path.join(tmp, kids[0]), dest); await fsp.rmdir(tmp); info.to = dest; return path.basename(dest);
          }
        };
        const j = archiveJob('Extracting ' + path.basename(src), ['x', '-y', '-bsp1', '-bb0', '-p' + (b.password || ''), '-o' + to, src], path.dirname(src), path.basename(to), after);
        j.result = info;
        return { ok: true, job: j.id, to: '/' + path.relative(dataRoot(), to).split(path.sep).join('/') };
      }
      if (b.action === 'compress') {
        const srcs = (b.paths || []).map(p => resolve(p)); if (!srcs.length) return { ok: false, error: 'Nothing chosen' };
        const fmt = b.format === 'zip' ? 'zip' : b.format === 'tar' ? 'tar' : '7z';
        const dir = path.dirname(srcs[0]); const out = uniq(b.out ? resolve(b.out) : path.join(dir, (srcs.length === 1 ? path.basename(srcs[0]) : path.basename(dir) || 'Archive') + '.' + fmt));
        const args = ['a', '-t' + fmt, '-bsp1', '-bb0', '-mx' + (b.level | 0 || 5)]; if (b.password && fmt !== 'tar') { args.push('-p' + b.password); if (fmt === '7z') args.push('-mhe=on'); }
        args.push(out, ...srcs.map(s => path.relative(dir, s) || '.'));
        const j = archiveJob('Compressing to ' + path.basename(out), args, dir, path.basename(out));
        return { ok: true, job: j.id, out: '/' + path.relative(dataRoot(), out).split(path.sep).join('/') };
      }
      return { ok: false, error: 'Unknown action' };
    },
    'GET /api/v299/usb': async () => ({ ok: true, supported: ISO || !!TEST_USB, disks: (ISO || TEST_USB) ? await usbDisks() : [] }),
    'POST /api/v299/usb/format': async req => {
      const b = must(await json(req));
      if (!ISO && !TEST_USB) return { ok: false, error: 'Formatting works in the PC and VirtualBox editions.' };
      if (!FS[b.fs]) return { ok: false, error: 'Choose a format' };
      const disk = (await usbDisks()).find(d => d.dev === b.dev);   // the list is rebuilt here, so only a removable, non-system drive can pass
      if (!disk) return { ok: false, error: 'That drive is not a removable USB drive (or it was unplugged).' };
      if (String(b.confirm || '').trim().toUpperCase() !== 'FORMAT') return { ok: false, error: 'Type FORMAT to confirm' };
      const j = formatJob(disk, b.fs, String(b.label || 'USB')); return { ok: true, job: j.id };
    },
    'GET /api/v299/scanner': async () => ({ ...(await scanners()), supported: ISO }),
    'POST /api/v299/scanner': async req => {
      const b = must(await json(req));
      if (b.action === 'install') { const j = aptInstall('Installing scanner support', ['sane-utils', 'sane-airscan']); return { ok: true, job: j.id }; }
      if (!has('scanimage')) return { ok: false, error: 'Install scanner support first.', needInstall: true };
      const dir = resolve(`/Users/${safeUser(b.user)}/Pictures/Scans`); await fsp.mkdir(dir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19); const out = path.join(dir, `Scan ${stamp}.png`);
      const args = ['--format=png', '--output-file=' + out, '--resolution', String([75, 150, 200, 300, 600].includes(+b.dpi) ? +b.dpi : 200), '--mode', b.mode === 'Gray' ? 'Gray' : b.mode === 'Lineart' ? 'Lineart' : 'Color'];
      if (b.device) args.unshift('-d', String(b.device));
      busy(60e3); const r = await run('scanimage', args, { timeout: 300000 });
      if (!r.ok || !fs.existsSync(out)) return { ok: false, error: (r.err || 'The scanner did not answer.').split('\n').filter(Boolean).pop() };
      return { ok: true, path: '/' + path.relative(dataRoot(), out).split(path.sep).join('/') };
    },
    'POST /api/v299/gamemode': async req => { const b = must(await json(req)); return gameMode(b.on); },
    'GET /api/v299/gamemode': async () => ({ ok: true, on: !!global.__triGameMode }),
    'POST /api/v299/xkey': async req => {   // on-screen keyboard → real desktop programs (PC programs) through xdotool
      const b = must(await json(req)); if (!ISO) return { ok: false, error: 'PC edition only' };
      if (!has('xdotool')) return { ok: false, needInstall: true };
      const X = { DISPLAY: process.env.DISPLAY || ':0' };
      const r = b.text != null ? await run('xdotool', ['type', '--delay', '8', '--', String(b.text).slice(0, 2000)], { env: X }) : await run('xdotool', ['key', '--', String(b.key).replace(/[^\w+]/g, '')], { env: X });
      return { ok: r.ok };
    },
    'POST /api/v299/xkey/install': async () => { const j = aptInstall('Installing xdotool', ['xdotool']); return { ok: true, job: j.id }; }
  };
};
