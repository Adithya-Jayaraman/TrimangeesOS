// TrimangeesOS Max 2.9 — the real-PC side of 2.6 to 2.9:
// window keys and Fn keys, touchpad gestures, sleep and wake, Bluetooth, printers, cameras and microphones,
// the PC extras install, making another TrimangeesOS stick, firewall, health check, crash reports, boot menu,
// restore points, full backup, Storage Sense, file versions, Python and Arduino for TriLab / the uploader,
// the real app store (apt), and a small web fetcher for apps that read RSS feeds and lists.
'use strict';
const fs = require('fs'), fsp = fs.promises, path = require('path'), cp = require('child_process'), os = require('os'), crypto = require('crypto'), dns = require('dns');

module.exports = function ({ json, dataRoot, resolve, routes, deps }) {
  const linux = process.platform === 'linux';
  const ISO = linux && fs.existsSync('/opt/trimangees');
  const HOME = '/home/tri';
  const push = ev => { try { global.__triPush && global.__triPush(ev); } catch {} };
  const has = bin => { try { cp.execFileSync('sh', ['-c', 'command -v ' + bin], { stdio: 'ignore' }); return true; } catch { return false; } };
  const X = { DISPLAY: ':0', XAUTHORITY: HOME + '/.Xauthority', XDG_RUNTIME_DIR: '/run/user/1000', PULSE_RUNTIME_PATH: '/run/user/1000/pulse', HOME };
  const run = (cmd, args, o = {}) => new Promise(res => cp.execFile(cmd, args, { timeout: o.timeout || 15000, maxBuffer: 16 << 20, env: { ...process.env, ...(o.env || {}) }, cwd: o.cwd }, (e, out, err) => res({ ok: !e, code: e ? (e.code ?? 1) : 0, out: String(out || ''), err: String(err || '') })));
  const asTri = (cmd, args, o = {}) => ISO ? run('runuser', ['-u', 'tri', '--', 'env', ...Object.entries(X).map(([k, v]) => k + '=' + v), cmd, ...args], o) : run(cmd, args, o);
  const rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };

  // ------------------------------------------------------------------ jobs (long tasks the desktop watches)
  const jobs = {};
  function job(title, fn) {
    const id = 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const j = jobs[id] = { id, title, log: [], done: false, ok: null, pct: null, started: Date.now() };
    const say = (t, pct) => { if (t) { j.log.push(String(t)); if (j.log.length > 400) j.log.splice(0, 100); } if (pct != null) j.pct = pct; };
    Promise.resolve().then(() => fn(say, j)).then(r => { j.ok = r !== false; }, e => { j.ok = false; say('Error: ' + (e && e.message || e)); }).finally(() => { j.done = true; push({ type: 'job', id, ok: j.ok }); });
    return j;
  }
  // run a command and stream its lines into a job
  const stream = (say, cmd, args, o = {}) => new Promise(res => {
    const p = cp.spawn(cmd, args, { env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive', ...(o.env || {}) }, cwd: o.cwd });
    let buf = '';
    const line = d => { buf += d; const parts = buf.split(/\r?\n|\r/); buf = parts.pop(); parts.forEach(l => { l = l.trim(); if (l) { if (o.onLine) o.onLine(l); if (!o.quiet) say(l); } }); };
    p.stdout.on('data', line); p.stderr.on('data', line);
    const t = o.timeout ? setTimeout(() => { try { p.kill('SIGKILL'); } catch {} }, o.timeout) : null;
    p.on('close', code => { if (t) clearTimeout(t); if (buf.trim()) say(buf.trim()); res(code); });
    p.on('error', e => { say(e.message); res(127); });
  });

  global.__triV29 = { job, jobs, stream, run, has, ISO, backupDrives: () => backupDrives(), mountFor: d => mountFor(d) };   // shared with later parts (TriGuard)

  // ------------------------------------------------------------------ PC extras (installed once, in the background)
  const EXTRAS = 'bluez cups cups-client cups-filters cups-ipp-utils avahi-daemon ipp-usb v4l-utils xinput libinput-tools ufw rsync zip dosfstools lm-sensors smartmontools xprintidle';
  const extrasState = () => ({ bluetooth: has('bluetoothctl'), printers: has('lpstat'), gestures: has('libinput'), firewall: has('ufw'), installer: has('mkfs.vfat') && has('rsync'), camera: has('v4l2-ctl'), sensors: has('sensors') });
  let extrasJob = null;
  function installExtras() {
    if (extrasJob && !extrasJob.done) return extrasJob;
    return extrasJob = job('PC extras (Bluetooth, printers, gestures, firewall…)', async say => {
      if (!ISO) { say('Only needed on the TrimangeesOS PC edition.'); return false; }
      const nosync = path.join(__dirname, 'native', 'nosync.so'); const env = fs.existsSync(nosync) ? { LD_PRELOAD: nosync } : {};
      say('Getting the list of programs from Ubuntu', 5);
      if (await stream(say, 'apt-get', ['update', '-q'], { env, quiet: true, timeout: 300000 }) !== 0) { say('Could not reach Ubuntu. Check the internet connection and try again.'); return false; }
      say('Installing Bluetooth, printer, camera, touchpad, firewall and disk tools', 20);
      let n = 0; const code = await stream(say, 'apt-get', ['install', '-y', '-q', '--no-install-recommends', '-o', 'Dpkg::Options::=--force-unsafe-io', ...EXTRAS.split(' ')], { env, quiet: true, timeout: 1800000, onLine: l => { if (/^(Unpacking|Setting up) /.test(l)) { n++; say(null, Math.min(95, 20 + n)); } } });
      if (code !== 0) { say('Installing went wrong (code ' + code + '). It will try again next time.'); return false; }
      for (const s of ['bluetooth', 'cups', 'avahi-daemon']) await run('systemctl', ['enable', '--now', s], { timeout: 30000 });
      await run('apt-get', ['clean']); fs.writeFileSync('/opt/trimangees/extras-ok', new Date().toISOString());
      startGestures(); say('Done', 100); return true;
    });
  }

  // ------------------------------------------------------------------ keys: Win+arrows, Win+Ctrl+arrows and Fn keys from anywhere (even over Chrome)
  const KEYS = { 'W-Left': 'snap-left', 'W-Right': 'snap-right', 'W-Up': 'snap-up', 'W-Down': 'snap-down', 'W-C-Left': 'desk-prev', 'W-C-Right': 'desk-next', 'W-C-d': 'desk-new', 'W-Tab': 'taskview',
    XF86MonBrightnessUp: 'bright-up', XF86MonBrightnessDown: 'bright-down', XF86AudioRaiseVolume: 'vol-up', XF86AudioLowerVolume: 'vol-down', XF86AudioMute: 'vol-mute', XF86AudioMicMute: 'mic-mute',
    XF86TouchpadToggle: 'touchpad', XF86WLAN: 'airplane', XF86RFKill: 'airplane', Print: 'print', XF86Calculator: 'calc', XF86Sleep: 'sleep', 'W-S-r': 'record', XF86AudioPlay: 'media-play', XF86AudioPause: 'media-play', XF86AudioNext: 'media-next', XF86AudioPrev: 'media-prev', XF86AudioStop: 'media-stop' };
  function bindKeys() {
    if (!ISO) return;
    const rc = HOME + '/.config/openbox/rc.xml'; let x = rd(rc); if (!x || x.includes('TRI-KEYS-29b')) return;
    const b = Object.entries(KEYS).map(([k, v]) => `<keybind key="${k}"><action name="Execute"><command>curl -s -m 2 -X POST "http://127.0.0.1:7777/api/v29/key?k=${v}"</command></action></keybind>`).join('\n    ');
    // take out openbox's own bindings for the same keys, then add ours
    for (const k of Object.keys(KEYS)) x = x.replace(new RegExp(`<keybind key="${k.replace(/[-]/g, '\\-')}">[\\s\\S]*?</keybind>`, 'g'), '');
    x = x.replace('</keyboard>', `<!-- TRI-KEYS-29b -->\n    ${b}\n  </keyboard>`);
    fs.writeFileSync(rc, x); asTri('openbox', ['--reconfigure']);
  }
  async function screenSize() { const r = await asTri('xdotool', ['getdisplaygeometry']); const m = r.out.trim().split(/\s+/).map(Number); return m.length === 2 && m[0] ? { w: m[0], h: m[1] } : { w: 1920, h: 1080 }; }
  async function activeNative() {
    const a = (await asTri('xdotool', ['getactivewindow'])).out.trim(); if (!a) return null;
    const cls = (await asTri('xprop', ['-id', a, 'WM_CLASS'])).out;
    if (/trimangeesos|trimangees-picker|openbox/i.test(cls) || !cls) return null;
    return '0x' + (+a).toString(16);
  }
  async function moveNative(id, r) {
    await asTri('wmctrl', ['-ir', id, '-b', 'remove,maximized_vert,maximized_horz']);
    await asTri('wmctrl', ['-ir', id, '-e', `0,${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${Math.round(r.h)}`]);
  }
  const zoneRect = (z, W, H) => ({ left: [0, 0, W / 2, H], right: [W / 2, 0, W / 2, H], tl: [0, 0, W / 2, H / 2], tr: [W / 2, 0, W / 2, H / 2], bl: [0, H / 2, W / 2, H / 2], br: [W / 2, H / 2, W / 2, H / 2] })[z];
  const nativeSnap = {};   // window id → zone
  async function snapNative(id, k) {
    const S = await screenSize(); const W = S.w, H = S.h - 50; const cur = nativeSnap[id] || 'normal';
    const next = { 'snap-left': { normal: 'left', right: 'normal', max: 'left', tl: 'left', bl: 'left', left: 'left' }, 'snap-right': { normal: 'right', left: 'normal', max: 'right', tr: 'right', br: 'right', right: 'right' },
      'snap-up': { normal: 'max', left: 'tl', right: 'tr', bl: 'left', br: 'right', max: 'max' }, 'snap-down': { max: 'normal', normal: 'min', left: 'bl', right: 'br', tl: 'left', tr: 'right' } }[k][cur] || 'normal';
    nativeSnap[id] = next;
    if (next === 'max') return asTri('wmctrl', ['-ir', id, '-b', 'add,maximized_vert,maximized_horz']);
    if (next === 'min') { nativeSnap[id] = 'normal'; return asTri('xdotool', ['windowminimize', String(parseInt(id, 16))]); }
    if (next === 'normal') { await asTri('wmctrl', ['-ir', id, '-b', 'remove,maximized_vert,maximized_horz']); return moveNative(id, { x: W * .15, y: H * .1, w: W * .7, h: H * .8 }); }
    const z = zoneRect(next, W, H); return moveNative(id, { x: z[0], y: z[1], w: z[2], h: z[3] });
  }
  async function vol(dir) {
    if (dir === 'mute') await asTri('pactl', ['set-sink-mute', '@DEFAULT_SINK@', 'toggle']);
    else await asTri('pactl', ['set-sink-volume', '@DEFAULT_SINK@', dir > 0 ? '+5%' : '-5%']);
    const v = (await asTri('pactl', ['get-sink-volume', '@DEFAULT_SINK@'])).out.match(/(\d+)%/), m = /yes/.test((await asTri('pactl', ['get-sink-mute', '@DEFAULT_SINK@'])).out);
    return { value: v ? Math.min(150, +v[1]) : 0, muted: m };
  }
  async function bright(dir) {
    await run('brightnessctl', ['set', dir > 0 ? '+5%' : '5%-']);
    const cur = +(await run('brightnessctl', ['g'])).out.trim(), max = +(await run('brightnessctl', ['m'])).out.trim();
    return max ? Math.round(cur / max * 100) : 0;
  }
  async function onKey(k) {
    if (k.startsWith('snap-')) { const id = await activeNative(); if (id) return snapNative(id, k); return push({ type: 'key', k }); }
    if (k === 'vol-up' || k === 'vol-down' || k === 'vol-mute') { const v = await vol(k === 'vol-mute' ? 'mute' : k === 'vol-up' ? 1 : -1); return push({ type: 'osd', kind: 'volume', ...v }); }
    if (k === 'bright-up' || k === 'bright-down') return push({ type: 'osd', kind: 'brightness', value: await bright(k === 'bright-up' ? 1 : -1) });
    if (k === 'mic-mute') { await asTri('pactl', ['set-source-mute', '@DEFAULT_SOURCE@', 'toggle']); const m = /yes/.test((await asTri('pactl', ['get-source-mute', '@DEFAULT_SOURCE@'])).out); return push({ type: 'osd', kind: 'mic', muted: m }); }
    if (k === 'touchpad') { const on = await touchpad.toggle(); return push({ type: 'osd', kind: 'touchpad', on }); }
    if (k === 'airplane') { const r = await run('rfkill', ['list']); const blocked = /Soft blocked: yes/.test(r.out); await run('rfkill', [blocked ? 'unblock' : 'block', 'all']); return push({ type: 'osd', kind: 'airplane', on: !blocked }); }
    if (k === 'sleep') return sleepNow();
    if (k.startsWith('media-')) return push({ type: 'media', k: k.slice(6) });
    if (k.startsWith('desk-') || k === 'taskview' || k === 'print' || k === 'calc' || k === 'record') { raise(); return push({ type: 'key', k }); }
  }
  const raise = () => { if (ISO) asTri('wmctrl', ['-x', '-a', 'trimangeesos-max-host']); };

  // ------------------------------------------------------------------ touchpad: settings and gestures
  const TPF = '/opt/trimangees/touchpad.json';
  const touchpad = {
    cfg() { try { return { tap: true, natural: false, speed: 0, gestures: true, on: true, ...JSON.parse(rd(TPF) || '{}') }; } catch { return { tap: true, natural: false, speed: 0, gestures: true, on: true }; } },
    async ids() { const r = await asTri('xinput', ['list', '--name-only']); return r.out.split('\n').filter(n => /touchpad|trackpad|synaptics|elan|glidepoint/i.test(n)).map(n => n.trim()); },
    async apply() {
      if (!has('xinput')) return false; const c = this.cfg();
      for (const n of await this.ids()) {
        await asTri('xinput', ['set-prop', n, 'libinput Tapping Enabled', c.tap ? '1' : '0']);
        await asTri('xinput', ['set-prop', n, 'libinput Natural Scrolling Enabled', c.natural ? '1' : '0']);
        await asTri('xinput', ['set-prop', n, 'libinput Accel Speed', String(Math.max(-1, Math.min(1, c.speed)))]);
        await asTri('xinput', [c.on ? 'enable' : 'disable', n]);
      }
      return true;
    },
    save(c) { fs.writeFileSync(TPF, JSON.stringify({ ...this.cfg(), ...c })); return this.apply(); },
    async toggle() { const on = !this.cfg().on; await this.save({ on }); return on; }
  };
  let gest = null;
  function startGestures() {
    if (!ISO || gest || !has('libinput')) return;
    gest = cp.spawn('libinput', ['debug-events'], { stdio: ['ignore', 'pipe', 'ignore'] });
    let acc = null, buf = '';
    gest.stdout.on('data', d => {
      buf += d; const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) {
        const m = l.match(/GESTURE_SWIPE_(BEGIN|UPDATE|END)\s+\S+\s+(\d+)\s*(-?[\d.]+)?\/\s*(-?[\d.]+)?/);
        if (!m) continue;
        if (m[1] === 'BEGIN') acc = { f: +m[2], x: 0, y: 0 };
        else if (m[1] === 'UPDATE' && acc) { acc.x += +m[3] || 0; acc.y += +m[4] || 0; }
        else if (m[1] === 'END' && acc) {
          const a = acc; acc = null; if (/cancelled/.test(l) || !touchpad.cfg().gestures || a.f < 3) continue;
          const dir = Math.abs(a.x) > Math.abs(a.y) ? (a.x > 0 ? 'right' : 'left') : (a.y > 0 ? 'down' : 'up');
          if (Math.max(Math.abs(a.x), Math.abs(a.y)) < 40) continue;
          raise(); push({ type: 'gesture', fingers: a.f, dir });
        }
      }
    });
    gest.on('close', () => { gest = null; setTimeout(startGestures, 10000); });
  }

  // ------------------------------------------------------------------ sleep and wake
  const POWF = '/opt/trimangees/power.json';
  const powCfg = () => { try { return { lid: 'suspend', idleSleep: 30, screenOff: 10, ...JSON.parse(rd(POWF) || '{}') }; } catch { return { lid: 'suspend', idleSleep: 30, screenOff: 10 }; } };
  async function applyPower() {
    if (!ISO) return; const c = powCfg();
    fs.mkdirSync('/etc/systemd/logind.conf.d', { recursive: true });
    const conf = `[Login]\nHandleLidSwitch=${c.lid}\nHandleLidSwitchExternalPower=${c.lid === 'poweroff' ? 'suspend' : c.lid}\nHandleLidSwitchDocked=ignore\nHandleSuspendKey=suspend\nHandlePowerKey=ignore\n`;
    if (rd('/etc/systemd/logind.conf.d/trimangees.conf') !== conf) { fs.writeFileSync('/etc/systemd/logind.conf.d/trimangees.conf', conf); run('systemctl', ['kill', '-s', 'HUP', 'systemd-logind']); }
    const s = c.screenOff ? c.screenOff * 60 : 0;
    await asTri('xset', ['s', 'off']); await asTri('xset', s ? ['dpms', String(s), String(s), String(s)] : ['-dpms']);
  }
  function sleepNow() { push({ type: 'sleeping' }); setTimeout(() => run('systemctl', ['suspend']), 900); }
  // notice waking up: the clock jumps
  let last = Date.now();
  setInterval(() => { const n = Date.now(); if (n - last > 25000) push({ type: 'wake', away: n - last }); last = n; }, 5000).unref();
  // the lid: tell the desktop (for "just lock")
  let lidOpen = null;
  if (ISO) setInterval(() => { let st = null; try { for (const d of fs.readdirSync('/proc/acpi/button/lid')) st = /open/.test(rd('/proc/acpi/button/lid/' + d + '/state') || '') ; } catch { return; } if (st !== null && lidOpen !== null && st !== lidOpen) push({ type: 'lid', open: st }); lidOpen = st; }, 2000).unref();
  // idle sleep (xprintidle sees mouse and keys in every program)
  if (ISO) setInterval(async () => {
    const c = powCfg(); if (!c.idleSleep || !has('xprintidle')) return;
    const idle = +(await asTri('xprintidle', [])).out.trim(); if (!idle) return;
    let bat = false; try { bat = fs.readdirSync('/sys/class/power_supply').some(n => /^(AC|ADP|ACAD)/.test(n) && rd('/sys/class/power_supply/' + n + '/online').trim() === '0'); } catch {}
    const limit = (bat ? c.idleSleep : c.idleSleep * 2) * 60000;   // twice as long when plugged in
    if (idle > limit && !global.__triKeepAwake) sleepNow();
  }, 60000).unref();

  // ------------------------------------------------------------------ Bluetooth
  const bt = (...a) => run('bluetoothctl', a, { timeout: 20000 });
  const MAC = /^[0-9A-F]{2}(:[0-9A-F]{2}){5}$/i;
  async function btDevices() {
    const all = (await bt('devices')).out, paired = (await bt('devices', 'Paired')).out, conn = (await bt('devices', 'Connected')).out;
    const parse = t => t.split('\n').map(l => l.match(/^Device (\S+) (.*)$/)).filter(Boolean).map(m => ({ mac: m[1], name: m[2] }));
    const P = new Set(parse(paired).map(d => d.mac)), C = new Set(parse(conn).map(d => d.mac));
    const out = [];
    for (const d of parse(all)) {
      const info = (await bt('info', d.mac)).out; const icon = (info.match(/Icon: (\S+)/) || [])[1] || ''; const bat = (info.match(/Battery Percentage: \S+ \((\d+)\)/) || [])[1];
      if (d.name.replace(/-/g, ':') === d.mac && !P.has(d.mac)) continue;   // nameless gadgets nearby
      out.push({ ...d, kind: icon, paired: P.has(d.mac), connected: C.has(d.mac), battery: bat ? +bat : null });
    }
    return out.sort((a, b) => (b.connected - a.connected) || (b.paired - a.paired) || a.name.localeCompare(b.name));
  }

  // ------------------------------------------------------------------ printers (CUPS, driverless)
  async function printers() {
    const p = (await run('lpstat', ['-p'])).out, v = (await run('lpstat', ['-v'])).out, d = (await run('lpstat', ['-d'])).out;
    const def = (d.match(/destination: (\S+)/) || [])[1];
    return p.split('\n').map(l => l.match(/^printer (\S+) (?:is )?(idle|now printing|disabled)?/)).filter(Boolean).map(m => ({ name: m[1], state: m[2] || 'ready', uri: ((v.match(new RegExp('device for ' + m[1] + ': (\\S+)')) || [])[1]) || '', default: m[1] === def }));
  }

  // ------------------------------------------------------------------ making another TrimangeesOS stick (never internal drives)
  async function disks() {
    const r = await run('lsblk', ['-J', '-b', '-o', 'NAME,PATH,SIZE,TYPE,RM,HOTPLUG,TRAN,MODEL,VENDOR,LABEL,MOUNTPOINTS,PKNAME']);
    let j; try { j = JSON.parse(r.out); } catch { return []; }
    const live = (rd('/proc/mounts') || '').split('\n').find(l => l.split(' ')[1] === '/run/live/medium'); const liveDev = live ? live.split(' ')[0] : '';
    const out = [];
    for (const d of j.blockdevices || []) {
      if (d.type !== 'disk') continue;
      const removable = d.rm === true || d.rm === '1' || d.hotplug === true || d.hotplug === '1' || d.tran === 'usb';
      if (!removable) continue;                                   // internal drives (C:, D:) are never offered
      const parts = d.children || [];
      if (parts.some(p => p.path === liveDev) || d.path === liveDev) continue;   // the stick we started from
      if (parts.some(p => (p.mountpoints || []).some(m => m && (m === '/' || m.startsWith('/run/live') || m === '/mnt/trimangees')))) continue;
      out.push({ path: d.path, size: +d.size, model: [d.vendor, d.model].filter(Boolean).join(' ').trim() || 'USB drive', labels: parts.map(p => p.label).filter(Boolean), tran: d.tran });
    }
    return out;
  }
  function makeStick(dev, copyFiles, say) {
    return (async () => {
      const list = await disks(); const d = list.find(x => x.path === dev); if (!d) throw new Error('That drive is not a removable USB drive (or it is the one TrimangeesOS started from).');
      if (!fs.existsSync('/run/live/medium/live/filesystem.squashfs')) throw new Error('Could not find the TrimangeesOS system files on this stick.');
      if (!has('mkfs.vfat') || !has('rsync')) throw new Error('Install the PC extras first (Settings → Real PC).');
      const used = +(await run('du', ['-sb', '/run/live/medium'])).out.split('\t')[0] || 2e9;
      const p1 = Math.max(4096, Math.ceil(used / 1048576) + 1024);
      if (d.size < (p1 + 1024) * 1048576) throw new Error('This drive is too small. It needs at least ' + Math.ceil((p1 + 1024) / 1024) + ' GB.');
      say('Unmounting ' + dev, 2); for (let i = 1; i < 10; i++) await run('umount', ['-l', dev + i]).catch(() => {}); await run('umount', ['-l', dev + 'p1']);
      say('Making partitions', 6);
      await run('wipefs', ['-a', dev], { timeout: 30000 }); await run('sgdisk', ['-Z', dev], { timeout: 30000 });
      let r = await run('sgdisk', ['-n', '1:2048:+' + p1 + 'M', '-t', '1:0700', '-c', '1:TRIMANGEES', '-n', '2:0:0', '-t', '2:8300', '-c', '2:persistence', dev], { timeout: 30000 });
      if (!r.ok) throw new Error('Could not make partitions: ' + r.err.slice(0, 200));
      await run('partprobe', [dev]); await new Promise(x => setTimeout(x, 2500));
      const part = n => fs.existsSync(dev + n) ? dev + n : dev + 'p' + n;
      say('Formatting', 10);
      r = await run('mkfs.vfat', ['-F', '32', '-n', 'TRIMANGEES', part(1)], { timeout: 120000 }); if (!r.ok) throw new Error('Formatting failed: ' + r.err.slice(0, 200));
      r = await run('mkfs.ext4', ['-F', '-L', 'persistence', part(2)], { timeout: 600000 }); if (!r.ok) throw new Error('Formatting failed: ' + r.err.slice(0, 200));
      const m1 = '/run/tri-newstick1', m2 = '/run/tri-newstick2'; fs.mkdirSync(m1, { recursive: true }); fs.mkdirSync(m2, { recursive: true });
      await run('mount', [part(1), m1]); await run('mount', [part(2), m2]);
      fs.writeFileSync(m2 + '/persistence.conf', '/ union\n');
      say('Copying TrimangeesOS (this takes a few minutes)', 15);
      await stream(say, 'rsync', ['-rt', '--info=progress2', '--no-inc-recursive', '/run/live/medium/', m1 + '/'], { quiet: true, timeout: 3600000, onLine: l => { const m = l.match(/(\d+)%/); if (m) say(null, 15 + Math.round(+m[1] * (copyFiles ? .5 : .8))); } });
      if (copyFiles && dataRoot()) { say('Copying your files', 70); await stream(say, 'rsync', ['-rt', '--exclude', 'System.old', '--exclude', 'RestorePoints', dataRoot() + '/', m1 + '/TrimangeesOS-Max/'], { quiet: true, timeout: 7200000 }); }
      say('Finishing (writing everything to the stick)', 96);
      await run('sync', [], { timeout: 600000 }); await run('umount', [m1], { timeout: 120000 }); await run('umount', [m2], { timeout: 120000 });
      say('Done. This stick starts on PCs with UEFI (every PC from the last 10 years).', 100); return true;
    })();
  }

  // ------------------------------------------------------------------ health check
  async function health() {
    const out = []; const add = (id, name, state, text, fix) => out.push({ id, name, state, text, fix });
    const root = dataRoot();
    try { const s = fs.statfsSync ? fs.statfsSync(root || '/') : null; if (s) { const free = s.bavail * s.bsize, tot = s.blocks * s.bsize; add('space', 'Free space', free < 1e9 ? 'bad' : free < 4e9 ? 'warn' : 'ok', `${(free / 1e9).toFixed(1)} GB free of ${(tot / 1e9).toFixed(0)} GB`, free < 4e9 ? 'storage' : null); } } catch {}
    const mem = os.freemem() / os.totalmem(); add('memory', 'Memory', mem < .08 ? 'warn' : 'ok', `${(os.freemem() / 1e9).toFixed(1)} GB free of ${(os.totalmem() / 1e9).toFixed(1)} GB`, mem < .08 ? 'taskmgr' : null);
    let temp = null; try { for (const z of fs.readdirSync('/sys/class/thermal')) { if (!z.startsWith('thermal_zone')) continue; const t = +rd('/sys/class/thermal/' + z + '/temp') / 1000; if (t > 0 && t < 130) temp = Math.max(temp || 0, t); } } catch {}
    if (temp != null) add('temp', 'Temperature', temp > 90 ? 'bad' : temp > 80 ? 'warn' : 'ok', Math.round(temp) + ' °C' + (temp > 80 ? ' — clean the vents, use it on a hard surface' : ''), null);
    try { const b = fs.readdirSync('/sys/class/power_supply').find(n => /^BAT/.test(n)); if (b) { const d = '/sys/class/power_supply/' + b + '/'; const f = +rd(d + 'energy_full') || +rd(d + 'charge_full'), fd = +rd(d + 'energy_full_design') || +rd(d + 'charge_full_design'); if (f && fd) { const hp = Math.round(f / fd * 100); add('battery', 'Battery health', hp < 50 ? 'bad' : hp < 70 ? 'warn' : 'ok', hp + '% of its original capacity', null); } } } catch {}
    const net = await new Promise(r => dns.lookup('github.com', e => r(!e)));
    add('dns', 'Internet names (DNS)', net ? 'ok' : 'warn', net ? 'Working' : 'Cannot look up web addresses — not connected, or the DNS setting is broken', net ? null : 'dns');
    if (ISO) {
      add('portal', 'File picker for Chrome', (await run('pgrep', ['-f', 'portal/backend.js'])).ok ? 'ok' : 'warn', (await run('pgrep', ['-f', 'portal/backend.js'])).ok ? 'Running' : 'Not running (it starts by itself within a minute after signing in)', null);
      const snd = (await asTri('pactl', ['info'])).ok; add('sound', 'Sound', snd ? 'ok' : 'bad', snd ? 'Working' : 'The sound service is not running', snd ? null : 'sound');
      const per = /\/run\/live\/persistence\//.test(rd('/proc/mounts') || ''); add('persist', 'Saving settings between restarts', per ? 'ok' : 'warn', per ? 'Working' : 'This stick has no "persistence" space, so installed programs are forgotten on restart', null);
      const ex = extrasState(); const miss = Object.entries(ex).filter(([, v]) => !v).map(([k]) => k);
      add('extras', 'PC extras', miss.length ? 'warn' : 'ok', miss.length ? 'Not installed yet: ' + miss.join(', ') : 'Installed', miss.length ? 'extras' : null);
    }
    let errs = 0; try { const u = fs.readdirSync(path.join(root, 'Users')); for (const n of u) { const t = rd(path.join(root, 'Users', n, '.tri', 'errors.log')) || ''; errs += t.split('\n').filter(l => { const m = l.match(/^\[?(\d{4}-\d\d-\d\dT[\d:.]+Z)/); return m && Date.now() - Date.parse(m[1]) < 86400000; }).length; } } catch {}
    add('errors', 'App problems (last 24 hours)', errs > 20 ? 'warn' : 'ok', errs ? errs + ' recorded' : 'None', errs ? 'crash' : null);
    return out;
  }

  // ------------------------------------------------------------------ boot menu entries on the stick
  const grubFiles = () => ['/run/live/medium/boot/grub/grub.cfg', '/run/live/medium/EFI/BOOT/grub.cfg', '/run/live/medium/boot/grub/loopback.cfg'].filter(f => fs.existsSync(f));
  function bootMenu(on) {
    const done = [];
    for (const f of grubFiles()) {
      let t = rd(f); if (t == null) continue;
      t = t.replace(/\n?# TRI-RECOVERY-BEGIN[\s\S]*?# TRI-RECOVERY-END\n?/g, '\n');
      if (on) {
        const m = t.match(/menuentry "[^"]*" \{\s*\n\s*linux (\S+) ([^\n]*)\n\s*initrd ([^\n]*)\n\s*\}/);
        if (!m) continue;
        const e = (title, arg) => `menuentry "${title}" {\n  linux ${m[1]} ${m[2].replace(/\bquiet\b|\bsplash\b/g, '').trim()} ${arg}\n  initrd ${m[3]}\n}\n`;
        t += `\n# TRI-RECOVERY-BEGIN\n${e('TrimangeesOS Max — go back to the previous version', 'tri.boot=previous')}${e('TrimangeesOS Max — safe start (no startup apps or extras)', 'tri.boot=safe')}# TRI-RECOVERY-END\n`;
      }
      try { fs.writeFileSync(f, t); done.push(f); } catch (e) { }
    }
    return done;
  }
  const cmdline = rd('/proc/cmdline') || '';
  global.__triSafeBoot = /\btri\.boot=safe\b/.test(cmdline);
  if (/\btri\.boot=previous\b/.test(cmdline)) {
    const mark = '/run/tri-previous-done';
    if (!fs.existsSync(mark)) { fs.writeFileSync(mark, '1'); setTimeout(async () => { try { const rp = await restorePoints(); if (rp[0]) await restoreFrom(rp[0].id); else if (routes['POST /api/update/rollback']) await routes['POST /api/update/rollback']({ on() {} }, new URL('http://x/')); } catch (e) { console.error('[v29] previous', e.message); } }, 1500); }
  }

  // ------------------------------------------------------------------ restore points (made before every update)
  const rpDir = () => dataRoot() && path.join(dataRoot(), 'RestorePoints');
  async function restorePoints() {
    const d = rpDir(); if (!d || !fs.existsSync(d)) return [];
    const out = [];
    for (const n of await fsp.readdir(d)) { const v = rd(path.join(d, n, 'version.json')); if (!v) continue; try { const j = JSON.parse(v); const st = await fsp.stat(path.join(d, n)); out.push({ id: n, version: j.version, date: (rd(path.join(d, n, '.made')) || st.mtime.toISOString()).trim() }); } catch {} }
    return out.sort((a, b) => b.date.localeCompare(a.date));
  }
  global.__triMakeRestorePoint = async (cur, version) => {
    const d = rpDir(); if (!d || !fs.existsSync(cur)) return;
    await fsp.mkdir(d, { recursive: true });
    const id = (version || 'unknown') + '_' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    await deps.copyRecursive(cur, path.join(d, id)); fs.writeFileSync(path.join(d, id, '.made'), new Date().toISOString());
    const all = await restorePoints(); for (const r of all.slice(3)) await fsp.rm(path.join(d, r.id), { recursive: true, force: true }).catch(() => {});
  };
  async function restoreFrom(id) {
    if (!/^[\w.-]+$/.test(id)) throw new Error('Bad restore point');
    const src = path.join(rpDir(), id); if (!fs.existsSync(path.join(src, 'server', 'server.js'))) throw new Error('That restore point is incomplete.');
    const root = dataRoot(), cur = deps.updRoot(), old = path.join(root, 'System.old');
    await fsp.rm(old, { recursive: true, force: true }).catch(() => {});
    try { await fsp.rename(cur, old); } catch { await deps.copyRecursive(cur, old); }
    if (fs.existsSync(cur)) await deps.copyRecursive(src, cur); else await deps.copyRecursive(src, cur);
    deps.restartSoon(); return true;
  }

  // ------------------------------------------------------------------ full backup to another drive
  async function backupDrives() {
    const r = await run('lsblk', ['-J', '-b', '-o', 'NAME,PATH,SIZE,TYPE,RM,HOTPLUG,TRAN,LABEL,FSTYPE,MOUNTPOINTS,FSAVAIL']); let j; try { j = JSON.parse(r.out); } catch { return []; }
    const out = []; const dr = dataRoot() || '';
    const walk = (d, rem) => { for (const p of d.children || []) { const mp = (p.mountpoints || []).filter(Boolean); if (p.type === 'part' && rem && p.fstype && /vfat|exfat|ntfs|ext4/.test(p.fstype) && !mp.some(m => m === '/' || m.startsWith('/run/live') || dr.startsWith(m + '/') || m === '/mnt/trimangees')) out.push({ path: p.path, label: p.label || 'USB drive', fstype: p.fstype, size: +p.size, mounted: mp[0] || null }); walk(p, rem); } };
    for (const d of j.blockdevices || []) walk(d, d.rm === true || d.rm === '1' || d.hotplug === true || d.hotplug === '1' || d.tran === 'usb');
    if (!linux) return [];
    return out;
  }
  async function mountFor(dev) {
    const bd = (await backupDrives()).find(b => b.path === dev); if (!bd) throw new Error('That drive is not available.');
    if (bd.mounted) return bd.mounted;
    const mp = '/run/tri-backup-' + path.basename(dev); fs.mkdirSync(mp, { recursive: true });
    const r = await run('mount', bd.fstype === 'vfat' || bd.fstype === 'exfat' || bd.fstype === 'ntfs' ? ['-o', 'uid=1000,gid=1000', dev, mp] : [dev, mp], { timeout: 30000 });
    if (!r.ok) throw new Error('Could not open the drive: ' + r.err.slice(0, 160)); return mp;
  }

  // ------------------------------------------------------------------ Storage Sense
  async function du(p) { let n = 0; const walk = async d => { let l = []; try { l = await fsp.readdir(d, { withFileTypes: true }); } catch { return; } for (const e of l) { const f = path.join(d, e.name); if (e.isDirectory()) await walk(f); else { try { n += (await fsp.stat(f)).size; } catch {} } } }; try { const s = await fsp.stat(p); if (!s.isDirectory()) return s.size; } catch { return 0; } await walk(p); return n; }
  async function oldFiles(dir, days) { const out = []; const lim = Date.now() - days * 86400000; let l = []; try { l = await fsp.readdir(dir); } catch { return out; } for (const n of l) { if (n.startsWith('.')) continue; try { const s = await fsp.stat(path.join(dir, n)); if (s.mtimeMs < lim && s.atimeMs < lim) out.push({ name: n, size: s.isDirectory() ? await du(path.join(dir, n)) : s.size }); } catch {} } return out; }
  async function sense(user, days = 30) {
    const root = dataRoot(); if (!root) return null; const U = path.join(root, 'Users', user);
    const items = [];
    const add = (id, name, size, note) => items.push({ id, name, size, note });
    add('bin', 'Recycle Bin', await du(path.join(root, 'RecycleBin', user)), 'Things you deleted');
    const dl = await oldFiles(path.join(U, 'Downloads'), days); add('downloads', `Downloads not opened for ${days} days`, dl.reduce((s, x) => s + x.size, 0), dl.length + ' item(s)');
    add('versions', 'Older versions of your files', await du(path.join(U, '.tri', 'versions')), 'Version history');
    add('oldsystem', 'Previous TrimangeesOS version', await du(path.join(root, 'System.old')), 'Used by "go back"');
    add('restorepoints', 'Restore points (keeps the newest)', Math.max(0, await du(path.join(root, 'RestorePoints')) - ((await restorePoints())[0] ? await du(path.join(root, 'RestorePoints', (await restorePoints())[0].id)) : 0)), 'Made before updates');
    add('installed-updates', 'Installed update files', await du(path.join(root, 'Updates', 'Installed')), '.triupdate files already installed');
    add('thumbs', 'Temporary files', await du(path.join(U, '.tri', 'tmp')), 'Safe to delete');
    const folders = [];
    for (const f of ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos']) folders.push({ name: f, size: await du(path.join(U, f)) });
    return { items, folders };
  }
  async function senseClean(user, what, days = 30) {
    const root = dataRoot(); const U = path.join(root, 'Users', user); let freed = 0;
    const rm = async p => { const s = await du(p); await fsp.rm(p, { recursive: true, force: true }).catch(() => {}); freed += s; };
    for (const w of what) {
      if (w === 'bin') { const d = path.join(root, 'RecycleBin', user); for (const n of await fsp.readdir(d).catch(() => [])) if (!n.startsWith('.')) await rm(path.join(d, n)); }
      if (w === 'downloads') for (const f of await oldFiles(path.join(U, 'Downloads'), days)) { await fsp.mkdir(path.join(root, 'RecycleBin', user), { recursive: true }); const to = path.join(root, 'RecycleBin', user, Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '__' + f.name); await fsp.rename(path.join(U, 'Downloads', f.name), to).catch(() => {}); freed += f.size; }
      if (w === 'versions') await rm(path.join(U, '.tri', 'versions'));
      if (w === 'oldsystem') await rm(path.join(root, 'System.old'));
      if (w === 'restorepoints') { const rp = await restorePoints(); for (const r of rp.slice(1)) await rm(path.join(root, 'RestorePoints', r.id)); }
      if (w === 'installed-updates') await rm(path.join(root, 'Updates', 'Installed'));
      if (w === 'thumbs') await rm(path.join(U, '.tri', 'tmp'));
    }
    return freed;
  }

  // ------------------------------------------------------------------ file versions (kept automatically when a file is saved over)
  const SKIP = /\.(zip|7z|rar|mp4|mkv|mov|webm|avi|mp3|flac|wav|iso|img|exe|msi|triupdate|bin|tar|gz)$/i;
  global.__triKeepVersion = async full => {
    try {
      const root = dataRoot(); if (!root) return; const rel = path.relative(root, full).split(path.sep);
      if (rel[0] !== 'Users' || rel.length < 4 || rel.slice(2).some(p => p.startsWith('.')) || SKIP.test(full)) return;
      const st = await fsp.stat(full).catch(() => null); if (!st || !st.isFile() || st.size > 25e6 || st.size === 0) return;
      const vdir = path.join(root, 'Users', rel[1], '.tri', 'versions', crypto.createHash('sha1').update(rel.slice(2).join('/')).digest('hex').slice(0, 16));
      await fsp.mkdir(vdir, { recursive: true });
      const list = (await fsp.readdir(vdir)).filter(n => /^\d+\./.test(n)).sort();
      const lastT = list.length ? +list[list.length - 1].split('.')[0] : 0;
      if (Date.now() - lastT < 120000) return;   // auto-saves: keep at most one version every 2 minutes
      await fsp.copyFile(full, path.join(vdir, Date.now() + path.extname(full)));
      await fsp.writeFile(path.join(vdir, 'path.txt'), '/' + rel.join('/'));
      for (const n of list.slice(0, Math.max(0, list.length + 1 - 20))) await fsp.unlink(path.join(vdir, n)).catch(() => {});
    } catch {}
  };
  function versionsOf(p) {
    const root = dataRoot(); const rel = p.replace(/^\/+/, '').split('/'); if (rel[0] !== 'Users' || rel.length < 3) return { dir: null, list: [] };
    const vdir = path.join(root, 'Users', rel[1], '.tri', 'versions', crypto.createHash('sha1').update(rel.slice(2).join('/')).digest('hex').slice(0, 16));
    let list = []; try { list = fs.readdirSync(vdir).filter(n => /^\d+\./.test(n)).sort().reverse().map(n => ({ id: n, t: +n.split('.')[0], size: fs.statSync(path.join(vdir, n)).size, path: '/' + path.relative(root, path.join(vdir, n)).split(path.sep).join('/') })); } catch {}
    return { dir: vdir, list };
  }

  // ------------------------------------------------------------------ Arduino / ESP32 (arduino-cli)
  const ACLI_DIR = ISO ? '/opt/trimangees/arduino' : path.join(os.homedir(), '.trimangees-arduino');
  const acli = () => { const f = path.join(ACLI_DIR, process.platform === 'win32' ? 'arduino-cli.exe' : 'arduino-cli'); return fs.existsSync(f) ? f : has('arduino-cli') ? 'arduino-cli' : null; };
  const ACFG = ['--config-file', path.join(ACLI_DIR, 'arduino-cli.yaml')];
  const ESP_URL = 'https://espressif.github.io/arduino-esp32/package_esp32_index.json';
  async function getJSON(url) { const r = await fetch(url, { headers: { 'User-Agent': 'TrimangeesOS' } }); if (!r.ok) throw new Error(url + ' → ' + r.status); return r.json(); }

  // ------------------------------------------------------------------ app store (Ubuntu programs)
  const STORE_F = '/opt/trimangees/store-installed.json';
  const storeList = () => { try { return JSON.parse(rd(STORE_F) || '{}'); } catch { return {}; } };

  // ------------------------------------------------------------------ serial ports (TriSerial, the Arduino uploader, robots) — Linux
  const serials = {};
  function serialPorts() {
    const out = []; let l = []; try { l = fs.readdirSync('/dev').filter(n => /^tty(USB|ACM)\d+$/.test(n)); } catch {}
    for (const n of l) { const sys = '/sys/class/tty/' + n + '/device'; let prod = '', vid = '', pid = '';
      try { let d = fs.realpathSync(sys); for (let i = 0; i < 5 && d !== '/'; i++, d = path.dirname(d)) { if (fs.existsSync(d + '/idVendor')) { vid = rd(d + '/idVendor').trim(); pid = rd(d + '/idProduct').trim(); prod = ((rd(d + '/manufacturer') || '').trim() + ' ' + (rd(d + '/product') || '').trim()).trim(); break; } } } catch {}
      const guess = { '10c4': 'CP210x (ESP32)', '1a86': 'CH340 (Arduino clone / ESP32)', '0403': 'FTDI', '2341': 'Arduino', '303a': 'Espressif ESP32-S3/C3', '2e8a': 'Raspberry Pi Pico' }[vid];
      out.push({ port: '/dev/' + n, name: prod || guess || n, vid, pid, busy: !!serials['/dev/' + n] }); }
    return out;
  }
  global.__triSerialStream = (req, res, u) => {
    const port = u.searchParams.get('port') || ''; const baud = String(parseInt(u.searchParams.get('baud'), 10) || 115200);
    if (!/^\/dev\/tty(USB|ACM)\d+$/.test(port) || !fs.existsSync(port)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    cp.execFile('stty', ['-F', port, baud, 'raw', '-echo', '-echoe', '-echok', '-hupcl', 'cs8', '-cstopb', '-parenb'], err => {
      if (err) { res.write('event: error\ndata: ' + JSON.stringify(err.message) + '\n\n'); return res.end(); }
      if (serials[port]) { try { serials[port].rs.destroy(); } catch {} }
      const rs = fs.createReadStream(port, { highWaterMark: 256 }); serials[port] = { rs };
      rs.on('data', d => res.write('data: ' + d.toString('base64') + '\n\n'));
      rs.on('error', e => { res.write('event: error\ndata: ' + JSON.stringify(e.message) + '\n\n'); res.end(); });
      const ka = setInterval(() => res.write(': k\n\n'), 15000);
      res.on('close', () => { clearInterval(ka); try { rs.destroy(); } catch {} if (serials[port] && serials[port].rs === rs) delete serials[port]; });
    });
  };

  // ------------------------------------------------------------------ start-up
  if (ISO) setTimeout(() => { try { bindKeys(); } catch (e) { console.error('[v29] keys', e.message); } touchpad.apply().catch(() => {}); applyPower().catch(() => {}); startGestures(); }, 8000);

  const mustISO = () => { if (!ISO) throw new Error('This works on the TrimangeesOS PC edition (the ISO).'); };
  const userOf = u => { const n = u.searchParams.get('user') || ''; if (!/^[\w .-]+$/.test(n)) throw new Error('Bad user'); return n; };

  return {
    'GET /api/v29/serial/ports': async () => linux ? serialPorts() : [],
    'POST /api/v29/serial/write': async req => { const b = await json(req); if (!/^\/dev\/tty(USB|ACM)\d+$/.test(b.port || '')) return { ok: false }; await fsp.appendFile(b.port, Buffer.from(String(b.data || ''), b.b64 ? 'base64' : 'utf8')); return { ok: true }; },
    'POST /api/v29/serial/signals': async req => { const b = await json(req); if (!/^\/dev\/tty(USB|ACM)\d+$/.test(b.port || '')) return { ok: false }; if (b.reset) { await run('stty', ['-F', b.port, 'hupcl']); const fd = fs.openSync(b.port, 'r+'); fs.closeSync(fd); await run('stty', ['-F', b.port, '-hupcl']); } return { ok: true }; },
    'GET /api/v29/state': async () => ({ iso: ISO, extras: extrasState(), extrasJob: extrasJob && { id: extrasJob.id, done: extrasJob.done, ok: extrasJob.ok }, safeBoot: !!global.__triSafeBoot, platform: process.platform }),
    'POST /api/v29/key': async (req, u) => { const k = u.searchParams.get('k'); if (!/^[a-z-]+$/.test(k || '')) return { ok: false }; await onKey(k); return { ok: true }; },
    'GET /api/v29/job': async (req, u) => { const j = jobs[u.searchParams.get('id')]; if (!j) return { ok: false }; const from = +u.searchParams.get('from') || 0; return { ok: true, title: j.title, done: j.done, success: j.ok, pct: j.pct, log: j.log.slice(from), n: j.log.length }; },
    'POST /api/v29/extras': async () => { mustISO(); const j = installExtras(); return { ok: true, job: j.id }; },

    // windows of Chrome and Windows programs
    'POST /api/v29/native-move': async req => { mustISO(); const b = await json(req); if (!/^0x[0-9a-f]+$/i.test(b.id || '')) return { ok: false }; if (b.zone) { const S = await screenSize(); const W = S.w, H = S.h - 50; if (b.zone === 'max') await asTri('wmctrl', ['-ir', b.id, '-b', 'add,maximized_vert,maximized_horz']); else { const z = zoneRect(b.zone, W, H) || { left: [0, 0, W / 3, H], t1: [0, 0, W / 3, H], t2: [W / 3, 0, W / 3, H], t3: [2 * W / 3, 0, W / 3, H], l23: [0, 0, 2 * W / 3, H], r13: [2 * W / 3, 0, W / 3, H], l13: [0, 0, W / 3, H], r23: [W / 3, 0, 2 * W / 3, H] }[b.zone]; if (z) await moveNative(b.id, { x: z[0], y: z[1], w: z[2], h: z[3] }); } nativeSnap[b.id] = b.zone; } else if (b.rect) await moveNative(b.id, b.rect); return { ok: true }; },
    'POST /api/v29/native-show': async req => { mustISO(); const b = await json(req); for (const id of b.hide || []) if (/^0x[0-9a-f]+$/i.test(id)) await asTri('xdotool', ['windowminimize', String(parseInt(id, 16))]); for (const id of b.show || []) if (/^0x[0-9a-f]+$/i.test(id)) await asTri('wmctrl', ['-ia', id]); if (b.show && b.show.length) setTimeout(raise, 300); return { ok: true }; },
    'GET /api/v29/native-geom': async () => { if (!ISO) return []; const r = await asTri('wmctrl', ['-lG']); return r.out.split('\n').map(l => l.match(/^(0x[0-9a-f]+)\s+-?\d+\s+(-?\d+)\s+(-?\d+)\s+(\d+)\s+(\d+)/i)).filter(Boolean).map(m => ({ id: m[1], x: +m[2], y: +m[3], w: +m[4], h: +m[5] })); },

    // touchpad, power
    'GET /api/v29/touchpad': async () => ({ ...touchpad.cfg(), found: ISO && has('xinput') ? (await touchpad.ids()).length > 0 : false, xinput: has('xinput'), gesturesReady: !!gest }),
    'POST /api/v29/touchpad': async req => { mustISO(); const b = await json(req); await touchpad.save({ tap: !!b.tap, natural: !!b.natural, speed: +b.speed || 0, gestures: !!b.gestures, on: b.on !== false }); return { ok: true }; },
    'GET /api/v29/power': async () => powCfg(),
    'POST /api/v29/power': async req => { const b = await json(req); const c = { ...powCfg(), ...b }; if (!['suspend', 'ignore', 'poweroff', 'lock'].includes(c.lid)) c.lid = 'suspend'; if (ISO) { fs.writeFileSync(POWF, JSON.stringify(c)); await applyPower(); } return { ok: true }; },
    'POST /api/v29/sleep': async () => { mustISO(); sleepNow(); return { ok: true }; },
    'POST /api/v29/keepawake': async req => { const b = await json(req); global.__triKeepAwake = !!b.on; return { ok: true }; },

    // Bluetooth
    'GET /api/v29/bt': async () => { if (!has('bluetoothctl')) return { ok: false, missing: true }; const s = (await bt('show')).out; return { ok: true, adapter: /Controller/.test(s), powered: /Powered: yes/.test(s), discovering: /Discovering: yes/.test(s), name: (s.match(/Alias: (.*)/) || [])[1], devices: /Controller/.test(s) ? await btDevices() : [] }; },
    'POST /api/v29/bt': async req => {
      mustISO(); const b = await json(req); const a = b.action, mac = b.mac;
      if (a === 'power') { await run('rfkill', ['unblock', 'bluetooth']); return { ok: (await bt('power', b.on ? 'on' : 'off')).ok }; }
      if (a === 'scan') { await bt('power', 'on'); await run('bluetoothctl', ['--timeout', '10', 'scan', 'on'], { timeout: 15000 }); return { ok: true, devices: await btDevices() }; }
      if (!MAC.test(mac || '')) return { ok: false, error: 'Bad device' };
      if (a === 'pair') { await bt('agent', 'NoInputNoOutput'); await bt('default-agent'); const p = await run('bluetoothctl', ['--agent', 'NoInputNoOutput', 'pair', mac], { timeout: 30000 }); await bt('trust', mac); const c = await bt('connect', mac); return { ok: c.ok || /Connection successful|already connected/i.test(c.out), msg: (p.out + c.out).split('\n').filter(l => /fail|success|error/i.test(l)).slice(-2).join(' ') }; }
      if (a === 'connect') { const c = await bt('connect', mac); return { ok: /Connection successful/i.test(c.out) || c.ok, msg: c.out.split('\n').slice(-2).join(' ') }; }
      if (a === 'disconnect') return { ok: (await bt('disconnect', mac)).ok };
      if (a === 'remove') return { ok: (await bt('remove', mac)).ok };
      return { ok: false };
    },

    // printers
    'GET /api/v29/printers': async () => has('lpstat') ? { ok: true, printers: await printers(), jobs: (await run('lpstat', ['-o'])).out.split('\n').filter(Boolean).map(l => { const m = l.match(/^(\S+)\s+(\S+)\s+(\d+)/); return m && { id: m[1], user: m[2], size: +m[3] }; }).filter(Boolean) } : { ok: false, missing: true },
    'GET /api/v29/printers/find': async () => { mustISO(); const r = await run('lpinfo', ['--include-schemes', 'dnssd,usb,ipp,ipps', '-v'], { timeout: 30000 }); return r.out.split('\n').map(l => l.match(/^\S+\s+(\S+)/)).filter(Boolean).map(m => m[1]).filter(u => !/^(usb|ipp|ipps|dnssd)$/.test(u)).map(uri => ({ uri, name: decodeURIComponent((uri.match(/\/\/([^/?]+)/) || [])[1] || uri).replace(/\._.*$/, '').replace(/[^\w.-]+/g, '_').slice(0, 40) })); },
    'POST /api/v29/printers': async req => {
      mustISO(); const b = await json(req); const n = String(b.name || '').replace(/[^\w.-]/g, '_').slice(0, 40);
      if (b.action === 'add') { if (!/^(dnssd|ipp|ipps|usb|socket|lpd):\/\//.test(b.uri || '')) return { ok: false, error: 'Bad printer address' }; let r = await run('lpadmin', ['-p', n, '-E', '-v', b.uri, '-m', 'everywhere'], { timeout: 60000 }); if (!r.ok) r = await run('lpadmin', ['-p', n, '-E', '-v', b.uri, '-m', 'raw'], { timeout: 60000 }); if (r.ok && b.makeDefault) await run('lpadmin', ['-d', n]); return { ok: r.ok, error: r.err.slice(0, 300) }; }
      if (b.action === 'default') return { ok: (await run('lpadmin', ['-d', n])).ok };
      if (b.action === 'remove') return { ok: (await run('lpadmin', ['-x', n])).ok };
      if (b.action === 'cancel') return { ok: (await run('cancel', [String(b.job || '').replace(/[^\w-]/g, '')])).ok };
      if (b.action === 'print') { const f = resolve(b.path); const args = [...(n ? ['-d', n] : []), '-n', String(Math.max(1, Math.min(50, b.copies | 0 || 1)))]; if (b.sides === 'two') args.push('-o', 'sides=two-sided-long-edge'); if (b.mono) args.push('-o', 'print-color-mode=monochrome'); if (b.pages) args.push('-P', String(b.pages).replace(/[^\d,-]/g, '')); args.push(f); const r = await run('lp', args, { timeout: 60000 }); return { ok: r.ok, msg: (r.out || r.err).trim().slice(0, 200) }; }
      if (b.action === 'test') { const r = await run('lp', ['-d', n, '/usr/share/cups/data/testprint'], { timeout: 60000 }); return { ok: r.ok, msg: (r.out || r.err).trim().slice(0, 200) }; }
      return { ok: false };
    },
    'POST /api/v29/print-data': async (req, u) => {   // print a page the desktop made (PDF bytes)
      mustISO(); const chunks = []; for await (const c of req) chunks.push(c); const f = path.join(os.tmpdir(), 'tri-print-' + Date.now() + '.pdf'); fs.writeFileSync(f, Buffer.concat(chunks));
      const n = (u.searchParams.get('printer') || '').replace(/[^\w.-]/g, ''); const r = await run('lp', [...(n ? ['-d', n] : []), '-n', String(Math.max(1, +u.searchParams.get('copies') || 1)), f], { timeout: 60000 }); setTimeout(() => fs.unlink(f, () => {}), 120000); return { ok: r.ok, msg: (r.out || r.err).trim().slice(0, 200) };
    },

    // cameras and microphones
    'GET /api/v29/av': async () => {
      const cams = []; try { for (const v of fs.readdirSync('/sys/class/video4linux')) { const n = (rd('/sys/class/video4linux/' + v + '/name') || v).trim(); if (!cams.some(c => c.name === n)) cams.push({ dev: '/dev/' + v, name: n }); } } catch {}
      let mics = [], def = '', spk = [], defS = '';
      if (ISO) { const r = await asTri('pactl', ['list', 'short', 'sources']); mics = r.out.split('\n').map(l => l.split('\t')).filter(p => p[1] && !/\.monitor$/.test(p[1])).map(p => ({ id: p[1], state: p[4] })); def = (await asTri('pactl', ['get-default-source'])).out.trim(); const s = await asTri('pactl', ['list', 'short', 'sinks']); spk = s.out.split('\n').map(l => l.split('\t')).filter(p => p[1]).map(p => ({ id: p[1] })); defS = (await asTri('pactl', ['get-default-sink'])).out.trim(); }
      const mv = ISO ? (await asTri('pactl', ['get-source-volume', '@DEFAULT_SOURCE@'])).out.match(/(\d+)%/) : null, mm = ISO ? /yes/.test((await asTri('pactl', ['get-source-mute', '@DEFAULT_SOURCE@'])).out) : false;
      return { cams, mics, defaultMic: def, speakers: spk, defaultSpeaker: defS, micVolume: mv ? +mv[1] : null, micMuted: mm };
    },
    'POST /api/v29/av': async req => { mustISO(); const b = await json(req); const safe = s => /^[\w.:@-]+$/.test(s || '');
      if (b.mic && safe(b.mic)) await asTri('pactl', ['set-default-source', b.mic]);
      if (b.speaker && safe(b.speaker)) await asTri('pactl', ['set-default-sink', b.speaker]);
      if (b.micVolume != null) await asTri('pactl', ['set-source-volume', '@DEFAULT_SOURCE@', Math.max(0, Math.min(150, b.micVolume | 0)) + '%']);
      if (b.micMuted != null) await asTri('pactl', ['set-source-mute', '@DEFAULT_SOURCE@', b.micMuted ? '1' : '0']);
      return { ok: true }; },

    // another TrimangeesOS stick
    'GET /api/v29/disks': async () => { mustISO(); return disks(); },
    'POST /api/v29/makestick': async req => { mustISO(); const b = await json(req); if (b.confirm !== 'ERASE') return { ok: false, error: 'Not confirmed' }; const j = job('Making a TrimangeesOS stick on ' + b.dev, say => makeStick(b.dev, !!b.copyFiles, say)); return { ok: true, job: j.id }; },

    // firewall
    'GET /api/v29/firewall': async () => { if (!has('ufw')) return { ok: false, missing: true }; const r = await run('ufw', ['status', 'verbose']); return { ok: true, on: /Status: active/.test(r.out), text: r.out.trim(), rules: r.out.split('\n').filter(l => /ALLOW|DENY|REJECT/.test(l)).map(l => l.trim()) }; },
    'POST /api/v29/firewall': async req => { mustISO(); const b = await json(req);
      if (b.action === 'on') { await run('ufw', ['default', 'deny', 'incoming']); await run('ufw', ['default', 'allow', 'outgoing']); await run('ufw', ['allow', 'in', 'on', 'lo']); return { ok: (await run('ufw', ['--force', 'enable'], { timeout: 30000 })).ok }; }
      if (b.action === 'off') return { ok: (await run('ufw', ['disable'])).ok };
      if (b.action === 'allow' || b.action === 'deny') { const p = String(b.port || '').replace(/[^\d/a-z:]/gi, ''); if (!p) return { ok: false }; return { ok: (await run('ufw', [b.action, p])).ok }; }
      if (b.action === 'delete') { const p = String(b.rule || '').replace(/[^\w/ :.-]/g, '').split(/\s+/).filter(Boolean); const w = /DENY/.test(b.rule) ? 'deny' : 'allow'; return { ok: (await run('ufw', ['--force', 'delete', w, p[0]])).ok }; }
      return { ok: false }; },

    // health, crash reports, boot menu
    'GET /api/v29/health': async () => health(),
    'POST /api/v29/fix': async req => { const b = await json(req);
      if (b.id === 'dns' && ISO) { try { fs.unlinkSync('/etc/resolv.conf'); } catch {} fs.symlinkSync('/run/NetworkManager/resolv.conf', '/etc/resolv.conf'); await run('nmcli', ['general', 'reload']); return { ok: true }; }
      if (b.id === 'sound' && ISO) { await asTri('pulseaudio', ['-k']); await new Promise(r => setTimeout(r, 1500)); await asTri('pulseaudio', ['--start']); return { ok: true }; }
      return { ok: false }; },
    'GET /api/v29/report': async (req, u) => {
      const user = userOf(u); const root = dataRoot();
      const errs = (rd(path.join(root, 'Users', user, '.tri', 'errors.log')) || '').split('\n').slice(-200).join('\n');
      const srv = ISO ? (await run('journalctl', ['-b', '--no-pager', '-n', '150', '-u', 'trimangees*', '-o', 'short-iso'], { timeout: 10000 })).out : '';
      const nat = (rd('/var/log/tri-native.log') || '').split('\n').slice(-40).join('\n');
      const info = `TrimangeesOS Max ${(deps.sys && deps.sys.version) || ''} · ${os.type()} ${os.release()} · ${os.cpus()[0] && os.cpus()[0].model} · ${(os.totalmem() / 1e9).toFixed(1)} GB RAM · ${new Date().toISOString()}`;
      return { info, errors: errs, server: srv.slice(-20000), native: nat };
    },
    'GET /api/v29/bootmenu': async () => ({ ok: grubFiles().length > 0, on: grubFiles().some(f => (rd(f) || '').includes('TRI-RECOVERY-BEGIN')), files: grubFiles().length }),
    'POST /api/v29/bootmenu': async req => { mustISO(); const b = await json(req); const d = bootMenu(!!b.on); return { ok: d.length > 0, files: d.length }; },

    // restore points
    'GET /api/v29/restorepoints': async () => restorePoints(),
    'POST /api/v29/restorepoints': async req => { const b = await json(req);
      if (b.action === 'make') { await global.__triMakeRestorePoint(deps.updRoot(), deps.sys && deps.sys.version); return { ok: true }; }
      if (b.action === 'restore') return { ok: await restoreFrom(b.id) };
      if (b.action === 'delete' && /^[\w.-]+$/.test(b.id)) { await fsp.rm(path.join(rpDir(), b.id), { recursive: true, force: true }); return { ok: true }; }
      return { ok: false }; },

    // full backup to another drive
    'GET /api/v29/backup-drives': async () => { const l = await backupDrives(); for (const d of l) { const mp = d.mounted; d.backups = []; if (mp) { try { d.backups = fs.readdirSync(path.join(mp, 'TrimangeesOS-Backups')).filter(n => n.endsWith('.tar.gz')).sort().reverse(); } catch {} } } return l; },
    'POST /api/v29/backup-full': async req => { const b = await json(req);
      const j = job('Full backup', async say => {
        const mp = await mountFor(b.dev); const dir = path.join(mp, 'TrimangeesOS-Backups'); fs.mkdirSync(dir, { recursive: true });
        const name = 'TrimangeesOS-backup-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.tar.gz';
        say('Backing up Users and installed apps to ' + b.dev, 5);
        const code = await stream(say, 'tar', ['-czf', path.join(dir, name), '-C', dataRoot(), '--exclude', 'Users/*/.tri/versions', '--exclude', 'Users/*/Key-Max', 'Users', 'Apps'], { quiet: true, timeout: 6 * 3600000 });
        if (code !== 0) { say('The backup did not finish (code ' + code + ').'); return false; }
        await run('sync', [], { timeout: 600000 }); const s = fs.statSync(path.join(dir, name)).size; say(`Saved ${name} (${(s / 1e6).toFixed(0)} MB)`, 100); return true;
      }); return { ok: true, job: j.id }; },
    'POST /api/v29/backup-restore': async req => { const b = await json(req); if (!/^[\w.-]+\.tar\.gz$/.test(b.name || '')) return { ok: false };
      const j = job('Restoring a backup', async say => { const mp = await mountFor(b.dev); const f = path.join(mp, 'TrimangeesOS-Backups', b.name);
        say('Restoring (files with the same name are replaced; nothing else is deleted)', 5);
        const code = await stream(say, 'tar', ['-xzf', f, '-C', dataRoot()], { quiet: true, timeout: 6 * 3600000 }); if (code === 0) say('Done', 100); return code === 0; }); return { ok: true, job: j.id }; },

    // Storage Sense
    'GET /api/v29/sense': async (req, u) => sense(userOf(u), +u.searchParams.get('days') || 30),
    'POST /api/v29/sense': async (req, u) => { const b = await json(req); return { ok: true, freed: await senseClean(userOf(u), b.what || [], b.days || 30) }; },

    // file versions
    'GET /api/v29/versions': async (req, u) => versionsOf(u.searchParams.get('path') || '').list,
    'POST /api/v29/versions': async req => { const b = await json(req); const { list } = versionsOf(b.path); const v = list.find(x => x.id === b.id); if (!v) return { ok: false };
      const full = resolve(b.path); await global.__triKeepVersion(full).catch(() => {}); await fsp.copyFile(resolve(v.path), full); return { ok: true }; },

    // Python for TriLab
    'POST /api/v29/python': async req => { const b = await json(req); const py = has('python3') ? 'python3' : has('python') ? 'python' : null; if (!py) return { ok: false, error: 'Python is not installed. On the PC edition it comes with the developer tools.' };
      const f = path.join(os.tmpdir(), 'trilab-' + Date.now() + '.py'); fs.writeFileSync(f, String(b.code || ''));
      let cwd = os.tmpdir(); try { if (b.cwd) cwd = resolve(b.cwd); } catch {}
      const r = ISO ? await run('runuser', ['-u', 'tri', '--', py, f], { timeout: (b.timeout || 30) * 1000, cwd, env: { MPLBACKEND: 'Agg', HOME } }) : await run(py, [f], { timeout: (b.timeout || 30) * 1000, cwd, env: { MPLBACKEND: 'Agg' } });
      fs.unlink(f, () => {}); return { ok: r.ok, out: r.out.slice(0, 200000), err: r.err.slice(0, 50000), code: r.code }; },

    // Arduino / ESP32
    'GET /api/v29/arduino': async () => { const c = acli(); if (!c) return { ok: true, cli: false }; const cores = (await run(c, [...ACFG, 'core', 'list', '--format', 'json'], { timeout: 30000 })).out; let list = []; try { const j = JSON.parse(cores); list = (j.platforms || j || []).map(p => p.id); } catch {} return { ok: true, cli: true, cores: list }; },
    'GET /api/v29/arduino/ports': async () => { const c = acli(); const out = []; if (c) { const r = await run(c, [...ACFG, 'board', 'list', '--format', 'json'], { timeout: 20000 }); try { const j = JSON.parse(r.out); for (const p of (j.detected_ports || j || [])) { const port = p.port || p; if (!port.address) continue; const b = (p.matching_boards || [])[0]; out.push({ port: port.address, label: port.label || port.address, board: b ? b.name : null, fqbn: b ? b.fqbn : null }); } } catch {} } if (!out.length && linux) { try { for (const n of fs.readdirSync('/dev')) if (/^tty(USB|ACM)\d+$/.test(n)) out.push({ port: '/dev/' + n, label: '/dev/' + n, board: null, fqbn: null }); } catch {} } return out; },
    'POST /api/v29/arduino': async req => {
      const b = await json(req);
      if (b.action === 'install-cli') { const j = job('Installing arduino-cli', async say => {
        fs.mkdirSync(ACLI_DIR, { recursive: true }); say('Finding the latest arduino-cli on GitHub', 5);
        const rel = await getJSON('https://api.github.com/repos/arduino/arduino-cli/releases/latest');
        const want = process.platform === 'win32' ? /Windows_64bit\.zip$/ : /Linux_64bit\.tar\.gz$/; const a = (rel.assets || []).find(x => want.test(x.name)); if (!a) throw new Error('No download for this computer.');
        say('Downloading ' + a.name, 20); const buf = Buffer.from(await (await fetch(a.browser_download_url)).arrayBuffer()); const f = path.join(ACLI_DIR, a.name); fs.writeFileSync(f, buf);
        say('Unpacking', 60); const x = process.platform === 'win32' ? await run('tar', ['-xf', f, '-C', ACLI_DIR]) : await run('tar', ['-xzf', f, '-C', ACLI_DIR]); fs.unlinkSync(f); if (!x.ok) throw new Error('Could not unpack: ' + x.err);
        const c = acli(); fs.writeFileSync(path.join(ACLI_DIR, 'arduino-cli.yaml'), `board_manager:\n  additional_urls:\n    - ${ESP_URL}\ndirectories:\n  data: ${path.join(ACLI_DIR, 'data')}\n  downloads: ${path.join(ACLI_DIR, 'staging')}\n  user: ${path.join(ACLI_DIR, 'user')}\n`);
        say('Getting the list of boards', 80); await stream(say, c, [...ACFG, 'core', 'update-index'], { timeout: 600000 });
        if (ISO) await run('usermod', ['-aG', 'dialout', 'tri']);
        say('arduino-cli is ready', 100); return true; }); return { ok: true, job: j.id }; }
      const c = acli(); if (!c) return { ok: false, error: 'Install arduino-cli first.' };
      if (b.action === 'core') { const core = String(b.core || ''); if (!/^[\w-]+:[\w-]+$/.test(core)) return { ok: false }; const j = job('Installing board support ' + core, async say => (await stream(say, c, [...ACFG, 'core', 'install', core], { timeout: 3600000 })) === 0); return { ok: true, job: j.id }; }
      if (b.action === 'lib') { const l = String(b.lib || '').replace(/[^\w .@-]/g, ''); const j = job('Installing library ' + l, async say => (await stream(say, c, [...ACFG, 'lib', 'install', l], { timeout: 600000 })) === 0); return { ok: true, job: j.id }; }
      if (b.action === 'compile' || b.action === 'upload') {
        const fqbn = String(b.fqbn || ''); if (!/^[\w-]+:[\w-]+:[\w-]+(:[\w=,-]+)?$/.test(fqbn)) return { ok: false, error: 'Pick a board' };
        // arduino-cli wants the sketch in a folder of the same name
        const src = resolve(b.path); const name = path.basename(src).replace(/\.ino$/i, ''); const dir = path.join(os.tmpdir(), 'tri-sketch-' + Date.now(), name); fs.mkdirSync(dir, { recursive: true });
        const sdir = path.dirname(src); for (const n of fs.readdirSync(sdir)) if (/\.(ino|h|hpp|c|cpp)$/i.test(n)) fs.copyFileSync(path.join(sdir, n), path.join(dir, n === path.basename(src) ? name + '.ino' : n));
        const args = [...ACFG, 'compile', '--fqbn', fqbn, ...(b.action === 'upload' ? ['--upload', '-p', String(b.port || '').replace(/[^\w/.:-]/g, '')] : []), dir];
        const j = job((b.action === 'upload' ? 'Uploading ' : 'Checking ') + name, async say => { const code = await stream(say, c, args, { timeout: 1200000 }); say(code === 0 ? (b.action === 'upload' ? '✅ Uploaded to the board' : '✅ Compiled with no errors') : '❌ Failed (code ' + code + ')'); return code === 0; }); return { ok: true, job: j.id };
      }
      return { ok: false };
    },

    // app store: Ubuntu programs (PC edition)
    'GET /api/v29/store': async () => ({ iso: ISO, installed: storeList() }),
    'POST /api/v29/store': async req => { mustISO(); const b = await json(req); const pk = (b.packages || []).filter(p => /^[a-z0-9][a-z0-9+.-]+$/.test(p)); if (!pk.length && !b.deb) return { ok: false };
      const id = String(b.id || pk[0] || 'app').replace(/[^\w.-]/g, '');
      const j = job((b.action === 'remove' ? 'Removing ' : 'Installing ') + (b.name || id), async say => {
        const nosync = path.join(__dirname, 'native', 'nosync.so'); const env = fs.existsSync(nosync) ? { LD_PRELOAD: nosync } : {};
        if (b.action === 'remove') { const code = await stream(say, 'apt-get', ['remove', '-y', '-q', ...pk], { env, timeout: 1200000 }); const l = storeList(); delete l[id]; fs.writeFileSync(STORE_F, JSON.stringify(l)); return code === 0; }
        say('Getting the list of programs', 5); await stream(say, 'apt-get', ['update', '-q'], { env, quiet: true, timeout: 300000 });
        let code, debPkg = null;
        if (b.deb) { if (!/^https:\/\//.test(b.deb)) throw new Error('Bad download'); say('Downloading', 15); const f = path.join(os.tmpdir(), id + '.deb'); fs.writeFileSync(f, Buffer.from(await (await fetch(b.deb)).arrayBuffer())); debPkg = (await run('dpkg-deb', ['-f', f, 'Package'])).out.trim() || null; say('Installing', 50); code = await stream(say, 'apt-get', ['install', '-y', '-q', f], { env, quiet: true, timeout: 1800000 }); fs.unlink(f, () => {}); }
        else { let n = 0; say('Installing', 15); code = await stream(say, 'apt-get', ['install', '-y', '-q', '--no-install-recommends', '-o', 'Dpkg::Options::=--force-unsafe-io', ...pk], { env, quiet: true, timeout: 3600000, onLine: l => { if (/^(Unpacking|Setting up) /.test(l)) { n++; say(null, Math.min(95, 15 + n * 2)); } if (/^E: /.test(l)) say(l); } }); }
        if (code !== 0) { say('Installing went wrong (code ' + code + ').'); return false; }
        // which Start-menu entries the packages added
        const desk = []; for (const p of pk.length ? pk : [debPkg].filter(Boolean)) { const r = await run('dpkg', ['-L', p]); desk.push(...r.out.split('\n').filter(l => /^\/usr\/share\/applications\/[^/]+\.desktop$/.test(l)).map(l => path.basename(l))); }
        const l = storeList(); l[id] = { name: b.name || id, packages: pk.length ? pk : [debPkg].filter(Boolean), desktop: desk, t: Date.now() }; fs.writeFileSync(STORE_F, JSON.stringify(l)); await run('apt-get', ['clean']); say('Installed', 100); return true;
      }); return { ok: true, job: j.id }; },

    // fetch a web page / feed for apps (podcasts, radio, maps search)
    'GET /api/v29/fetch': async (req, u) => {
      const url = u.searchParams.get('url') || ''; if (!/^https?:\/\//i.test(url)) throw new Error('Only web addresses');
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
      try { const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'TrimangeesOS/2.9 (+https://github.com/Adithya-Jayaraman/TrimangeesOS)' }, redirect: 'follow' }); const txt = await r.text(); return { ok: r.ok, status: r.status, type: r.headers.get('content-type') || '', body: txt.slice(0, 8e6) }; }
      finally { clearTimeout(t); }
    }
  };
};
