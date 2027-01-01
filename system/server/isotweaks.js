// TrimangeesOS Max 2.0.2 / 2.0.6 — small fixes to the ISO itself, applied by the system server (root) every start,
// so a .triupdate can improve the ISO without reinstalling it. Each fix is safe to run again and again.
'use strict';
const fs = require('fs');

const SESSION = '/opt/trimangees/session.sh';
const MARK = '# TRI-SESSION-V6';
const session = `#!/bin/bash
${MARK}
# TrimangeesOS Max graphical session (runs as user "tri" inside X) — written by the system server (isotweaks.js)
xset s off -dpms s noblank 2>/dev/null

# 2.5: a session message bus, and "use the TrimangeesOS file picker" for every program started from here
export XDG_CURRENT_DESKTOP=trimangees GTK_USE_PORTAL=1
if [ -z "$DBUS_SESSION_BUS_ADDRESS" ]; then eval "$(dbus-launch --sh-syntax --exit-with-x11)"; fi
dbus-update-activation-environment DISPLAY XAUTHORITY XDG_CURRENT_DESKTOP GTK_USE_PORTAL 2>/dev/null
mkdir -p "$HOME/.cache"; echo "$DBUS_SESSION_BUS_ADDRESS" > "$HOME/.cache/tri-dbus"

# wait for the system server (it also mounts the pendrive)
for i in $(seq 1 120); do curl -s -o /dev/null http://127.0.0.1:7777/api/status && break; sleep 0.5; done

# screen size: the one chosen in Settings, otherwise the biggest common one that works
OUT=$(xrandr | awk '/ connected/{print $1; exit}')
SAVED=$(sed -n 's/.*"resolution": *"\\([0-9]*x[0-9]*\\)".*/\\1/p' /mnt/trimangees/TrimangeesOS-Max/.machine.json 2>/dev/null)
for m in $SAVED 1920x1080 1600x900 1366x768 1280x800 1280x720; do
  xrandr --output "$OUT" --mode "$m" 2>/dev/null && break
done

# sound server (if installed) — started here so it is ready before the desktop
command -v pulseaudio >/dev/null && pulseaudio --check 2>/dev/null || { command -v pulseaudio >/dev/null && pulseaudio --start --exit-idle-time=-1 2>/dev/null; }

# a small window manager for Chrome and Windows programs (the TrimangeesOS desktop stays underneath)
[ -f "$HOME/.config/openbox/rc.xml" ] || { mkdir -p "$HOME/.config/openbox"; cp /etc/skel/.config/openbox/rc.xml "$HOME/.config/openbox/"; }
openbox --config-file "$HOME/.config/openbox/rc.xml" &
sleep 1

# 2.0.6: let Chromium choose. It uses a real graphics card when VirtualBox offers one (3D acceleration on)
# and fast CPU drawing otherwise. (2.0.2 forced GPU drawing, which without a graphics card was much slower.)
# The flags are read again every time the desktop starts, so a later update can change them without a reboot.
FLAGS_FILE=/opt/trimangees/electron-flags
FAILS=0
# 2.1.1: mouse pointer size chosen in Settings
[ -f "$HOME/.Xresources" ] && xrdb -merge "$HOME/.Xresources"
xsetroot -cursor_name left_ptr 2>/dev/null
while true; do
  CS=$(cat "$HOME/.config/trimangees-cursor" 2>/dev/null); export XCURSOR_THEME=Adwaita XCURSOR_SIZE=\${CS:-24}
  GPU=$(cat "$FLAGS_FILE" 2>/dev/null)
  [ -f "$HOME/.config/trimangees-nogpu" ] && GPU="--disable-gpu"
  T0=$(date +%s)
  /opt/trimangees/electron/electron --no-sandbox --class=trimangeesos-max-host $GPU /opt/trimangees/host
  if [ -f /tmp/tri-planned-restart ]; then rm -f /tmp/tri-planned-restart; FAILS=0; sleep 1; continue; fi
  if [ $(( $(date +%s) - T0 )) -lt 25 ]; then FAILS=$((FAILS + 1)); else FAILS=0; fi
  if [ $FAILS -ge 2 ] && [ ! -f "$HOME/.config/trimangees-nogpu" ]; then touch "$HOME/.config/trimangees-nogpu"; FAILS=0; fi
  sleep 1
done
`;

module.exports = function applyIsoTweaks() {
  if (process.platform !== 'linux' || !fs.existsSync('/opt/trimangees')) return;
  const done = [];
  try {
    const cur = fs.existsSync(SESSION) ? fs.readFileSync(SESSION, 'utf8') : '';
    if (!cur.includes(MARK)) { fs.writeFileSync(SESSION, session, { mode: 0o755 }); done.push('session'); }
  } catch (e) { console.error('[isotweaks] session', e.message); }
  try {   // 2.0.6: the old 'no GPU' marker came from the forced-GPU mode; start fresh once
    const m = '/home/tri/.config/trimangees-nogpu', once = '/opt/trimangees/.nogpu-reset-206';
    if (!fs.existsSync(once)) { try { fs.unlinkSync(m); } catch {} fs.writeFileSync(once, ''); }
    if (!fs.existsSync('/opt/trimangees/electron-flags')) fs.writeFileSync('/opt/trimangees/electron-flags', '');
  } catch (e) { console.error('[isotweaks] flags', e.message); }
  try {   // 2.2.1: internet names (DNS). The ISO was built with the build machine's own DNS servers baked into
    // /etc/resolv.conf, which do not exist anywhere else: Wi-Fi connected, but no program could find any website.
    // Hand it back to NetworkManager, which uses the DNS server your router gives.
    const RC = '/etc/resolv.conf', NMRC = '/run/NetworkManager/resolv.conf';
    let link = ''; try { link = fs.readlinkSync(RC); } catch {}
    let txt = ''; try { txt = fs.readFileSync(RC, 'utf8'); } catch {}
    if (link !== NMRC && (!link || /203\.0\.113\.|10\.255\.255\.53/.test(txt))) {
      fs.mkdirSync('/etc/NetworkManager/conf.d', { recursive: true });
      fs.writeFileSync('/etc/NetworkManager/conf.d/90-trimangees-dns.conf', '[main]\ndns=default\nrc-manager=symlink\n');
      try { fs.unlinkSync(RC); } catch {}
      fs.symlinkSync(NMRC, RC);
      require('child_process').execFile('nmcli', ['general', 'reload'], () => {});
      done.push('dns: now from NetworkManager');
    }
  } catch (e) { console.error('[isotweaks] dns', e.message); }
  try {   // 2.2: the clock. Windows keeps a PC's hardware clock in local time; tell Linux the same (real PCs only),
    // so the time is right and Windows' clock is left alone. VirtualBox gives UTC, so VMs are not changed.
    const cp = require('child_process');
    let virt = 'none'; try { virt = cp.execFileSync('systemd-detect-virt', { encoding: 'utf8' }).trim(); } catch (e) { virt = String((e.stdout || 'none')).trim() || 'none'; }
    let adj = ''; try { adj = fs.readFileSync('/etc/adjtime', 'utf8'); } catch {}
    if (virt === 'none' && !/LOCAL/.test(adj)) { fs.writeFileSync('/etc/adjtime', '0.0 0 0.0\n0\nLOCAL\n'); done.push('clock: hardware clock is local time'); }
    // this boot: if the clock was read as UTC, it is off by the time-zone offset; set it from GitHub once online
    const sync = n => {
      const rq = require('https').request('https://github.com/', { method: 'HEAD', timeout: 10000 }, res => {
        const t = Date.parse(res.headers.date || ''); res.resume();
        if (t && Math.abs(t - Date.now()) > 90 * 1000) cp.execFile('date', ['-u', '-s', '@' + Math.round(t / 1000)], () => console.log('[isotweaks] clock set from GitHub'));
      });
      rq.on('error', () => { if (n < 40) setTimeout(() => sync(n + 1), 45000); });
      rq.on('timeout', () => rq.destroy(new Error('timeout')));
      rq.end();
    };
    if (!process.env.TRI_BUILD) setTimeout(() => sync(0), 15000);   // not while an ISO is being built
  } catch (e) { console.error('[isotweaks] clock', e.message); }
  try {   // sound fix, if PulseAudio is installed
    const pa = '/etc/pulse/default.pa';
    if (fs.existsSync(pa)) { const t = fs.readFileSync(pa, 'utf8'); if (/^load-module module-udev-detect$/m.test(t)) { fs.writeFileSync(pa, t.replace(/^load-module module-udev-detect$/m, 'load-module module-udev-detect tsched=0')); done.push('pulse'); } }
  } catch (e) { console.error('[isotweaks] pulse', e.message); }
  if (done.length) console.log('[isotweaks] applied:', done.join(', '));
};
