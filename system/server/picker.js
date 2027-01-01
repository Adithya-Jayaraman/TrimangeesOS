// TrimangeesOS Max 2.5 — make Chrome, Wine and other Linux programs use TrimangeesOS folders and the TrimangeesOS picker.
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

module.exports = function ({ dataRoot }) {
  if (process.platform !== 'linux' || !fs.existsSync('/opt/trimangees')) return { onLogin() {} };
  const HOME = '/home/tri';
  const busFile = path.join(HOME, '.cache', 'tri-dbus');
  const writeIfDiff = (f, txt) => { try { if (fs.readFileSync(f, 'utf8') === txt) return; } catch {} fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); };
  const chownTri = (...ps) => { try { cp.execFileSync('chown', ['-R', 'tri:tri', ...ps.filter(p => fs.existsSync(p))]); } catch {} };

  // 1. the system file-chooser service asks the TrimangeesOS back end
  try {
    writeIfDiff('/usr/share/xdg-desktop-portal/portals/trimangees.portal', '[portal]\nDBusName=org.freedesktop.impl.portal.desktop.trimangees\nInterfaces=org.freedesktop.impl.portal.FileChooser\nUseIn=trimangees\n');
    writeIfDiff('/usr/share/xdg-desktop-portal/trimangees-portals.conf', '[preferred]\ndefault=trimangees\norg.freedesktop.impl.portal.FileChooser=trimangees\n');
  } catch (e) { console.error('[picker] portal files', e.message); }

  // 2. keep the back end running on the desktop's session bus
  let proc = null;
  const start = () => {
    if (proc) return;
    let bus = ''; try { bus = fs.readFileSync(busFile, 'utf8').trim(); } catch {}
    if (!bus) return;
    const env = ['DISPLAY=:0', 'XAUTHORITY=' + HOME + '/.Xauthority', 'HOME=' + HOME, 'DBUS_SESSION_BUS_ADDRESS=' + bus, 'XDG_CURRENT_DESKTOP=trimangees'];
    proc = cp.spawn('runuser', ['-u', 'tri', '--', 'env', ...env, process.execPath, path.join(__dirname, 'portal', 'backend.js')], { stdio: ['ignore', 'ignore', 'pipe'] });
    proc.stderr.on('data', d => console.error('[picker]', String(d).trim()));
    proc.on('exit', () => { proc = null; });
  };
  setInterval(start, 8000); setTimeout(start, 3000);

  // 3. when someone signs in: their TrimangeesOS folders become the standard folders for every program
  function onLogin(user) {
    const root = dataRoot(); if (!root || !user) return;
    const u = path.join(root, 'Users', user);
    const dirs = { DESKTOP: 'Desktop', DOCUMENTS: 'Documents', DOWNLOAD: 'Downloads', PICTURES: 'Pictures', MUSIC: 'Music', VIDEOS: 'Videos' };
    try {
      for (const d of Object.values(dirs)) fs.mkdirSync(path.join(u, d), { recursive: true });
      writeIfDiff(path.join(HOME, '.config', 'user-dirs.dirs'), Object.entries(dirs).map(([k, d]) => `XDG_${k}_DIR="${path.join(u, d)}"`).join('\n') + '\n');
      // bookmarks for any GTK dialog that still appears
      writeIfDiff(path.join(HOME, '.config', 'gtk-3.0', 'bookmarks'), Object.values(dirs).map(d => 'file://' + encodeURI(path.join(u, d)) + ' ' + d).join('\n') + '\n');
      // dark look for GTK programs, keeping the pointer size from Settings
      const si = path.join(HOME, '.config', 'gtk-3.0', 'settings.ini');
      let ini = ''; try { ini = fs.readFileSync(si, 'utf8'); } catch {}
      if (!/gtk-application-prefer-dark-theme/.test(ini)) writeIfDiff(si, (ini.trim() ? ini.trim() + '\n' : '[Settings]\n') + 'gtk-application-prefer-dark-theme=1\n');
      // Windows programs (Wine): My Documents, Downloads… are the same folders
      const wu = path.join(HOME, '.wine', 'drive_c', 'users', 'tri');
      if (fs.existsSync(wu)) for (const [w, d] of [['Desktop', 'Desktop'], ['Documents', 'Documents'], ['Downloads', 'Downloads'], ['Pictures', 'Pictures'], ['Music', 'Music'], ['Videos', 'Videos']]) {
        const l = path.join(wu, w); let isLink = false; try { isLink = fs.lstatSync(l).isSymbolicLink(); } catch {}
        try { if (isLink || !fs.existsSync(l) || fs.readdirSync(l).length === 0) { fs.rmSync(l, { recursive: true, force: true }); fs.symlinkSync(path.join(u, d), l); } } catch {}
      }
      chownTri(path.join(HOME, '.config'));
    } catch (e) { console.error('[picker] folders', e.message); }
  }
  return { onLogin };
};
