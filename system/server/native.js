// TrimangeesOS Max — native programs on the ISO: Google Chrome, Windows .exe programs (through Wine),
// and the windows they open. Only does anything when running on the TrimangeesOS Linux ISO.
'use strict';
const fs = require('fs'), fsp = fs.promises, path = require('path'), cp = require('child_process'), os = require('os');

const ON_ISO = process.platform === 'linux' && fs.existsSync('/opt/trimangees/native');
const USER = 'tri', HOME = '/home/tri';
let setupProc = null;
// used by the updater: stop a running install (it starts again by itself later and repairs where it stopped)
global.__triStopNativeSetup = () => { if (!setupProc) return false; try { process.kill(-setupProc.pid, 'SIGTERM'); } catch {} return true; };
const LOG = '/var/log/tri-native.log';
const busAddr = () => { try { return fs.readFileSync(HOME + '/.cache/tri-dbus', 'utf8').trim(); } catch { return ''; } };
const ENV = () => ({ ...process.env, ...(busAddr() ? { DBUS_SESSION_BUS_ADDRESS: busAddr() } : {}), XDG_CURRENT_DESKTOP: 'trimangees', GTK_USE_PORTAL: '1', HOME, USER, LOGNAME: USER, DISPLAY: ':0', XAUTHORITY: HOME + '/.Xauthority', WINEDEBUG: '-all', WINEDLLOVERRIDES: 'mscoree,mshtml=', LANG: 'en_US.UTF-8', XDG_RUNTIME_DIR: '/run/user/1000' });
const has = bin => { try { cp.execFileSync('sh', ['-c', 'command -v ' + bin], { stdio: 'ignore' }); return true; } catch { return false; } };
const runOut = (cmd, args) => new Promise(res => cp.execFile(cmd, args, { env: ENV(), timeout: 5000, maxBuffer: 4 << 20 }, (e, out) => res(e ? '' : String(out))));
let setup = null;   // { what, started, done, ok, code }

function persistent() {
  try { const m = fs.readFileSync('/proc/mounts', 'utf8'); return /\/run\/live\/persistence\//.test(m) || fs.existsSync('/run/live/persistence') && fs.readdirSync('/run/live/persistence').length > 0; } catch { return false; }
}
function asUser(cmd, args, opts = {}) {
  // start a program on the screen as the user "tri", detached from the server
  const p = cp.spawn('runuser', ['-u', USER, '--', cmd, ...args], { env: ENV(), cwd: opts.cwd || HOME, detached: true, stdio: ['ignore', fs.openSync('/tmp/tri-native-run.log', 'a'), fs.openSync('/tmp/tri-native-run.log', 'a')] });
  p.unref(); return p.pid;
}
// .desktop files: Chrome, and everything Wine programs add to the "Start menu"
function desktopFiles() {
  const dirs = ['/usr/share/applications', HOME + '/.local/share/applications'];
  const out = [];
  const walk = d => { let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of l) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.desktop')) out.push(p); } };
  dirs.forEach(walk);
  const apps = [];
  for (const f of out) {
    let t = ''; try { t = fs.readFileSync(f, 'utf8'); } catch { continue; }
    const sec = t.split(/^\[/m).find(s => s.startsWith('Desktop Entry]')) || '';
    const get = k => (sec.match(new RegExp('^' + k + '=(.*)$', 'm')) || [])[1];
    if (get('NoDisplay') === 'true' || get('Type') !== 'Application') continue;
    const exec = get('Exec') || ''; const isWine = /wine/i.test(exec) || f.includes('/wine/'); const isChrome = /google-chrome/.test(exec);
    let fromStore = false; try { const st = JSON.parse(fs.readFileSync('/opt/trimangees/store-installed.json', 'utf8')); const ids = new Set(Object.values(st).flatMap(x => [].concat(x.desktop || [])).filter(Boolean)); fromStore = ids.has(path.basename(f)); } catch {}
    if (!isWine && !isChrome && !fromStore) continue;   // only the programs people installed, not system tools
    if (isWine && /uninstall/i.test(get('Name') || '')) continue;
    apps.push({ id: path.basename(f, '.desktop').replace(/[^a-z0-9]+/gi, '-').toLowerCase(), file: f, name: get('Name') || path.basename(f, '.desktop'), icon: get('Icon') || '', kind: isChrome ? 'chrome' : fromStore && !isWine ? 'linux' : 'windows' });
  }
  return apps;
}
function iconFile(name) {
  if (!name) return null; if (name.startsWith('/') && fs.existsSync(name)) return name;
  const bases = [HOME + '/.local/share/icons/hicolor', '/usr/share/icons/hicolor', '/opt/google/chrome'];
  for (const sz of ['256x256', '128x128', '64x64', '48x48', '32x32']) for (const b of bases.slice(0, 2)) { const p = `${b}/${sz}/apps/${name}.png`; if (fs.existsSync(p)) return p; }
  for (const p of [`/usr/share/pixmaps/${name}.png`, `/usr/share/pixmaps/${name}.xpm`, `/usr/share/icons/hicolor/512x512/apps/${name}.png`]) if (p.endsWith('.png') && fs.existsSync(p)) return p;
  for (const p of [`/opt/google/chrome/product_logo_256.png`, `/opt/google/chrome/product_logo_128.png`]) if (name === 'google-chrome' && fs.existsSync(p)) return p;
  return null;
}
function execLine(file) {
  const t = fs.readFileSync(file, 'utf8'); const sec = t.split(/^\[/m).find(s => s.startsWith('Desktop Entry]')) || '';
  let e = (sec.match(/^Exec=(.*)$/m) || [])[1] || ''; e = e.replace(/ ?%[fFuUick]/g, '').trim();
  const cwd = (sec.match(/^Path=(.*)$/m) || [])[1];
  return { cmd: e, cwd };
}

module.exports = function nativeRoutes({ resolve, json }) {
  if (!ON_ISO) return {
    'GET /api/native/status': async () => ({ iso: false })
  };
  return {
    'GET /api/native/status': async () => {
      let log = ''; try { log = fs.readFileSync(LOG, 'utf8').split('\n').filter(l => /^(STEP|FAIL|OK|DONE|NOTE|PROGRESS)/.test(l)).slice(-40).join('\n'); } catch {}
      let detail = ''; try { detail = fs.readFileSync('/var/log/tri-native-detail.log', 'utf8').split('\n').filter(l => l.trim() && !/^(Selecting|Preparing|Unpacking|\(Reading|Get:|Hit:|Fetched)/.test(l)).slice(-12).join('\n'); } catch {}
      let free = 0; try { free = +cp.execFileSync('df', ['-Pm', '/']).toString().split('\n')[1].split(/\s+/)[3]; } catch {}
      return { iso: true, persistent: persistent(), chrome: has('google-chrome-stable') || has('google-chrome'), wine: has('wine'), sound: has('pulseaudio'), tools: has('git') && has('gcc') && has('pip3') && fs.existsSync('/usr/libexec/xdg-desktop-portal'), setup, log, detail, free, online: await new Promise(r => require('dns').lookup('github.com', e => r(!e))) };
    },
    // install Chrome and/or Windows-program support (needs internet; runs as root)
    'POST /api/native/setup': async (req) => {
      const b = await json(req); const what = (b.what || ['chrome', 'wine']).filter(x => ['chrome', 'wine', 'tools'].includes(x));
      const toolsOnly = what.length === 1 && what[0] === 'tools';
      if (setup && !setup.done) return { ok: false, error: 'Already installing' };
      fs.writeFileSync(LOG, ''); setup = { what, started: Date.now(), done: false };
      let script = toolsOnly ? path.join(__dirname, 'tools-setup.sh') : fs.existsSync(path.join(__dirname, 'native-setup.sh')) ? path.join(__dirname, 'native-setup.sh') : '/opt/trimangees/native/setup.sh';
      // 2.0.7: run a copy from memory. Running it straight from the pendrive kept a file in System/ open,
      // and Windows then refused to rename System/ when an update was installed.
      try { const run = '/run/tri-native'; fs.rmSync(run, { recursive: true, force: true }); fs.mkdirSync(run + '/native', { recursive: true });
        fs.copyFileSync(script, run + '/setup.sh'); const ns = path.join(path.dirname(script), 'native', 'nosync.so'); if (fs.existsSync(ns)) fs.copyFileSync(ns, run + '/native/nosync.so');
        script = run + '/setup.sh'; } catch (e) { console.error('[native] copy setup', e.message); }
      const p = cp.spawn('/bin/bash', [script, ...what], { cwd: '/', detached: true, env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive' }, stdio: ['ignore', fs.openSync(LOG, 'a'), fs.openSync(LOG, 'a')] });
      setupProc = p;
      p.on('exit', code => { setup.done = true; setup.ok = code === 0; setup.code = code; setupProc = null; });
      return { ok: true };
    },
    // start a program: chrome, an .exe/.msi from TriFS, an installed app, or a Wine tool
    'POST /api/native/run': async (req) => {
      const b = await json(req);
      if (b.app === 'chrome') { const bin = has('google-chrome-stable') ? 'google-chrome-stable' : 'google-chrome'; if (!has(bin)) return { ok: false, error: 'Chrome is not installed yet' }; return { ok: true, pid: asUser(bin, ['--no-first-run', '--password-store=basic', ...(b.url ? [b.url] : [])]) }; }
      // 3.0: PC programs (LibreOffice, VLC …) start without Windows app support, and can open a file of yours
      if (b.desktop) { const apps = desktopFiles(); const a = apps.find(x => x.id === b.desktop); if (!a) return { ok: false, error: 'Not found' }; let { cmd, cwd } = execLine(a.file);
        if (b.file) { const real = resolve(b.file); if (!fs.existsSync(real)) return { ok: false, error: 'File not found' }; cmd += " '" + real.replace(/'/g, "'\\''") + "'"; }
        return { ok: true, pid: asUser('sh', ['-c', cmd], { cwd: cwd && fs.existsSync(cwd) ? cwd : HOME }) }; }
      if (!has('wine')) return { ok: false, error: 'Windows program support is not installed yet', needs: 'wine' };
      if (b.tool) { const t = { config: ['winecfg'], explorer: ['wine', 'explorer'], uninstall: ['wine', 'uninstaller'], notepad: ['wine', 'notepad'] }[b.tool]; if (!t) return { ok: false }; return { ok: true, pid: asUser(t[0], t.slice(1)) }; }
      if (b.path) {
        const real = resolve(b.path); if (!fs.existsSync(real)) return { ok: false, error: 'File not found' };
        const ext = path.extname(real).toLowerCase();
        // Wine is happier running an installer from a normal Linux folder than from the shared pendrive, so copy small ones first
        let run = real; try { const st = fs.statSync(real); if (st.size < 1.5e9) { const dir = path.join(HOME, '.cache', 'tri-installers'); fs.mkdirSync(dir, { recursive: true }); run = path.join(dir, path.basename(real)); fs.copyFileSync(real, run); cp.execFileSync('chown', ['-R', USER + ':' + USER, path.join(HOME, '.cache')]); } } catch { run = real; }
        if (ext === '.msi') return { ok: true, pid: asUser('wine', ['msiexec', '/i', run], { cwd: path.dirname(run) }) };
        if (ext === '.bat' || ext === '.cmd') return { ok: true, pid: asUser('wine', ['cmd', '/c', run], { cwd: path.dirname(run) }) };
        return { ok: true, pid: asUser('wine', [run], { cwd: path.dirname(run) }) };
      }
      return { ok: false, error: 'Nothing to run' };
    },
    'GET /api/native/apps': async () => desktopFiles().map(a => ({ id: a.id, name: a.name, kind: a.kind, icon: iconFile(a.icon) ? '/api/native/icon?id=' + encodeURIComponent(a.id) : null })),
    'GET /api/native/icon': async (req, u) => { const a = desktopFiles().find(x => x.id === u.searchParams.get('id')); const f = a && iconFile(a.icon); return f ? { data: 'data:image/png;base64,' + fs.readFileSync(f).toString('base64') } : { data: null }; },
    // native windows on the screen (for the TrimangeesOS taskbar)
    'GET /api/native/windows': async () => {
      const out = await runOut('wmctrl', ['-lx']); const act = (await runOut('xdotool', ['getactivewindow'])).trim();
      return out.split('\n').filter(Boolean).map(l => { const m = l.match(/^(0x[0-9a-f]+)\s+(-?\d+)\s+(\S+)\s+\S+\s+(.*)$/i); if (!m) return null; return { id: m[1], desk: +m[2], cls: m[3], title: m[4], active: act && parseInt(act) === parseInt(m[1], 16) }; })
        .filter(w => w && w.desk >= 0 && !/trimangeesos|electron|openbox/i.test(w.cls) && w.title && !/^(Wine System Tray|Default IME|MSCTFIME UI|Chrome Legacy Window|Wine Desktop|Program Manager)$/i.test(w.title) && !/^explorer\.exe/i.test(w.cls));
    },
    'POST /api/native/window': async (req) => {
      const b = await json(req); if (!/^0x[0-9a-f]+$/i.test(b.id || '')) return { ok: false };
      if (b.action === 'activate') await runOut('wmctrl', ['-ia', b.id]);
      else if (b.action === 'minimize') await runOut('xdotool', ['windowminimize', String(parseInt(b.id, 16))]);
      else if (b.action === 'close') await runOut('wmctrl', ['-ic', b.id]);
      else if (b.action === 'maximize') await runOut('wmctrl', ['-ir', b.id, '-b', 'add,maximized_vert,maximized_horz']);
      return { ok: true };
    }
  };
};
