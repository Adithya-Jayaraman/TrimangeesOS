// TrimangeesOS Max 2.1.1 — screens and mouse pointer on a real PC.
//  * Laptops with two graphics chips (Acer Nitro 5 and most gaming laptops): the HDMI port is wired to the
//    NVIDIA chip while the picture is drawn by the Intel/AMD chip. Windows joins them by itself; here we
//    switch that on ("reverse PRIME") so the HDMI port works.
//  * Watches for a monitor being plugged in or out and sets it up the way you chose:
//    duplicate (same picture on both), external only, or laptop only.
//  * Mouse pointer size for the whole system.
'use strict';
const cp = require('child_process');
const fs = require('fs');

module.exports = function ({ json }) {
  if (process.platform !== 'linux' || !fs.existsSync('/opt/trimangees')) return {};
  const CFG = '/opt/trimangees/display.json';
  const load = () => { try { return { mode: 'mirror', cursor: 24, ...JSON.parse(fs.readFileSync(CFG, 'utf8')) }; } catch { return { mode: 'mirror', cursor: 24 }; } };
  const save = c => { try { fs.writeFileSync(CFG, JSON.stringify(c)); } catch {} };
  const ENV = { DISPLAY: ':0', XAUTHORITY: '/home/tri/.Xauthority', HOME: '/home/tri' };
  // run an X program as the desktop user
  const x = (cmd, args, timeout = 15000) => new Promise(res => cp.execFile('runuser', ['-u', 'tri', '--', 'env', ...Object.entries(ENV).map(([k, v]) => k + '=' + v), cmd, ...args],
    { timeout }, (err, out, e) => res({ ok: !err, out: String(out || ''), err: String(e || (err && err.message) || '') })));
  const internal = n => /^(eDP|LVDS|DSI)/i.test(n);

  async function query() {
    const r = await x('xrandr', ['--query']);
    if (!r.ok) return null;
    const outs = []; let cur = null;
    for (const line of r.out.split('\n')) {
      const m = /^(\S+) (connected|disconnected)( primary)?\s*(?:(\d+)x(\d+)\+(\d+)\+(\d+))?/.exec(line);
      if (m) { cur = { name: m[1], connected: m[2] === 'connected', primary: !!m[3], on: !!m[4], width: +m[4] || 0, height: +m[5] || 0, x: +m[6] || 0, y: +m[7] || 0, modes: [], preferred: null, internal: internal(m[1]) }; outs.push(cur); continue; }
      const mm = /^\s+(\d+x\d+)\S*\s+(.*)$/.exec(line);
      if (mm && cur) { cur.modes.push(mm[1]); if (/\+/.test(mm[2]) && !cur.preferred) cur.preferred = mm[1]; }
    }
    return outs;
  }
  async function providers() {
    const r = await x('xrandr', ['--listproviders']);
    return r.out.split('\n').map(l => /Provider (\d+):.*cap: (0x[0-9a-f]+)[^,]*, ?(.*?)crtcs.*name:(.*)$/i.exec(l)).filter(Boolean)
      .map(m => ({ id: +m[1], cap: parseInt(m[2], 16), capText: m[3], name: m[4].trim() }));
  }
  // join the second graphics chip's ports (HDMI on the NVIDIA chip) to the main one
  let linked = '';
  async function linkChips() {
    const p = await providers();
    if (p.length < 2) return p;
    const key = p.map(q => q.id + q.name).join('|');
    if (key === linked) return p;
    for (const q of p.slice(1)) {
      // capability bit 2 = "Sink Output": this chip can show what another chip draws
      if (q.cap & 2) await x('xrandr', ['--setprovideroutputsource', String(q.id), String(p[0].id)]);
    }
    linked = key;
    await new Promise(r => setTimeout(r, 800));
    return p;
  }
  async function apply(mode) {
    const outs = await query(); if (!outs) return { ok: false, error: 'The screen system is not running' };
    const conn = outs.filter(o => o.connected);
    const lap = conn.find(o => o.internal) || conn[0];
    const ext = conn.find(o => o !== lap);
    if (!lap) return { ok: false, error: 'No screen found' };
    const best = o => o.preferred || o.modes[0];
    const args = [];
    if (!ext) args.push('--output', lap.name, '--auto', '--primary');
    else if (mode === 'external') args.push('--output', ext.name, '--mode', best(ext), '--primary', '--pos', '0x0', '--output', lap.name, '--off');
    else if (mode === 'laptop') args.push('--output', lap.name, '--auto', '--primary', '--output', ext.name, '--off');
    else {   // duplicate: the external screen shows the whole laptop picture, scaled to fit
      const lm = best(lap) || '1920x1080';
      args.push('--output', lap.name, '--mode', lm, '--primary', '--pos', '0x0', '--output', ext.name, '--mode', best(ext), '--pos', '0x0', '--scale-from', lm);
    }
    let r = await x('xrandr', args);
    if (!r.ok && ext && mode !== 'laptop' && mode !== 'external') r = await x('xrandr', ['--output', lap.name, '--auto', '--primary', '--output', ext.name, '--auto', '--same-as', lap.name]);
    return { ok: r.ok, error: r.ok ? null : r.err.split('\n').filter(Boolean).pop() };
  }

  // watch for monitors being plugged in or out
  let last = null, busy = false;
  setInterval(async () => {
    if (busy) return; busy = true;
    try {
      await linkChips();
      const outs = await query();
      if (outs) {
        const now = outs.filter(o => o.connected).map(o => o.name).sort().join(',');
        if (last !== null && now !== last) await apply(load().mode);
        else if (last === null && outs.filter(o => o.connected).length > 1) await apply(load().mode);
        last = now;
      }
    } catch (e) { /* the desktop may not be up yet */ }
    busy = false;
  }, 3000);

  // mouse pointer size: for TrimangeesOS itself and every program started afterwards
  async function setCursor(size, restartDesktop) {
    const s = [24, 32, 40, 48, 64, 96].reduce((a, b) => Math.abs(b - size) < Math.abs(a - size) ? b : a);
    const c = load(); c.cursor = s; save(c);
    try {
      fs.writeFileSync('/home/tri/.Xresources', `Xcursor.theme: Adwaita\nXcursor.size: ${s}\n`);
      fs.mkdirSync('/home/tri/.config/gtk-3.0', { recursive: true });
      fs.writeFileSync('/home/tri/.config/gtk-3.0/settings.ini', `[Settings]\ngtk-cursor-theme-name=Adwaita\ngtk-cursor-theme-size=${s}\n`);
      fs.writeFileSync('/home/tri/.config/trimangees-cursor', String(s));
      cp.execFileSync('chown', ['-R', 'tri:tri', '/home/tri/.Xresources', '/home/tri/.config/gtk-3.0', '/home/tri/.config/trimangees-cursor']);
    } catch (e) { return { ok: false, error: e.message }; }
    await x('xrdb', ['-merge', '/home/tri/.Xresources']);
    await x('xsetroot', ['-cursor_name', 'left_ptr']);
    // the desktop reads the pointer size when it starts, so start it again (takes a few seconds)
    if (restartDesktop) setTimeout(() => { try { fs.writeFileSync('/tmp/tri-planned-restart', ''); cp.execFileSync('chown', ['tri:tri', '/tmp/tri-planned-restart']); cp.execFileSync('pkill', ['-f', 'class=trimangeesos-max-host']); } catch {} }, 600);
    return { ok: true, size: s };
  }

  return {
    'GET /api/display': async () => {
      const p = await linkChips().catch(() => []);
      const outs = await query();
      return { ok: !!outs, mode: load().mode, cursor: load().cursor, outputs: (outs || []).filter(o => o.connected || o.on), chips: p.map(q => q.name) };
    },
    'POST /api/display': async (req) => {
      const b = await json(req); const c = load();
      if (b.mode) { c.mode = ['mirror', 'external', 'laptop'].includes(b.mode) ? b.mode : 'mirror'; save(c); return apply(c.mode); }
      if (b.cursor) return setCursor(+b.cursor, b.restart !== false);
      return { ok: false };
    },
  };
};
