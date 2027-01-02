// TrimangeesOS Max 2.5 — battery and power modes, Recycle Bin auto-empty, and server → desktop events (Alt+Tab on a real PC).
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

module.exports = function ({ json, dataRoot }) {
  const linux = process.platform === 'linux';
  const rd = f => { try { return fs.readFileSync(f, 'utf8').trim(); } catch { return null; } };

  // ---------- battery ----------
  function battery() {
    if (!linux) return null;
    let b; try { b = fs.readdirSync('/sys/class/power_supply').find(n => /^BAT/.test(n)); } catch {}
    if (!b) return null;
    const d = '/sys/class/power_supply/' + b + '/';
    const level = parseInt(rd(d + 'capacity'), 10), status = rd(d + 'status') || 'Unknown';
    // time left: energy (µWh) / power (µW), or charge (µAh) / current (µA)
    const en = +rd(d + 'energy_now') || +rd(d + 'charge_now'), full = +rd(d + 'energy_full') || +rd(d + 'charge_full'), pw = Math.abs(+rd(d + 'power_now') || +rd(d + 'current_now'));
    let minutes = null;
    if (pw > 0 && en) minutes = status === 'Charging' ? Math.round((full - en) / pw * 60) : status === 'Discharging' ? Math.round(en / pw * 60) : null;
    if (minutes !== null && (minutes < 0 || minutes > 48 * 60)) minutes = null;
    let ac = null; try { const a = fs.readdirSync('/sys/class/power_supply').find(n => /^(AC|ADP|ACAD)/.test(n)); if (a) ac = rd('/sys/class/power_supply/' + a + '/online') === '1'; } catch {}
    return { level, status, charging: status === 'Charging' || (ac === true && status !== 'Discharging'), minutes, pluggedIn: ac };
  }

  // ---------- power modes ----------
  const MODES = { saver: { gov: 'powersave', epp: 'power' }, balanced: { gov: 'schedutil', epp: 'balance_power' }, performance: { gov: 'performance', epp: 'performance' } };
  let mode = 'balanced';
  function setMode(m) {
    if (!MODES[m]) return { ok: false };
    mode = m;
    if (!linux) return { ok: true, mode, note: 'On Windows, the Windows power mode is used.' };
    let cpus = 0;
    try {
      for (const c of fs.readdirSync('/sys/devices/system/cpu').filter(n => /^cpu\d+$/.test(n))) {
        const base = `/sys/devices/system/cpu/${c}/cpufreq/`;
        const avail = (rd(base + 'scaling_available_governors') || '').split(/\s+/);
        const gov = avail.includes(MODES[m].gov) ? MODES[m].gov : (m === 'balanced' ? (avail.includes('ondemand') ? 'ondemand' : avail.includes('powersave') ? 'powersave' : null) : null);
        if (gov) { try { fs.writeFileSync(base + 'scaling_governor', gov); cpus++; } catch {} }
        if (fs.existsSync(base + 'energy_performance_preference')) { try { fs.writeFileSync(base + 'energy_performance_preference', MODES[m].epp); } catch {} }
      }
    } catch {}
    return { ok: true, mode, cpus };
  }

  // ---------- Recycle Bin: empty items older than N days (0 = never) ----------
  const binCfg = () => { const r = dataRoot(); return r ? path.join(r, 'RecycleBin', '.settings.json') : null; };
  const binDays = () => { try { const d = JSON.parse(fs.readFileSync(binCfg(), 'utf8')).days; return Number.isFinite(d) ? d : 30; } catch { return 30; } };
  function emptyOld() {
    const r = dataRoot(); const days = binDays(); if (!r || !days) return 0;
    const cut = Date.now() - days * 86400e3; let n = 0;
    let users = []; try { users = fs.readdirSync(path.join(r, 'RecycleBin')).filter(u => !u.startsWith('.')); } catch {}
    for (const u of users) {
      const bin = path.join(r, 'RecycleBin', u), idx = path.join(bin, '.index.json');
      let m = {}; try { m = JSON.parse(fs.readFileSync(idx, 'utf8')); } catch { continue; }
      let changed = false;
      for (const [item, rec] of Object.entries(m)) if (rec && rec.deleted && rec.deleted < cut) { try { fs.rmSync(path.join(bin, item), { recursive: true, force: true }); } catch {} delete m[item]; changed = true; n++; }
      if (changed) { try { fs.writeFileSync(idx, JSON.stringify(m)); } catch {} }
    }
    if (n) console.log('[recycle] emptied', n, 'items older than', days, 'days');
    return n;
  }
  setTimeout(emptyOld, 60e3); setInterval(emptyOld, 6 * 3600e3);

  // ---------- server → desktop events (long-poll) ----------
  let waiters = [], queue = [];
  const push = ev => { if (waiters.length) { waiters.splice(0).forEach(w => w(ev)); } else { queue.push(ev); queue = queue.slice(-20); } };
  global.__triPush = push;
  const raiseDesktop = () => { if (linux) cp.execFile('runuser', ['-u', 'tri', '--', 'env', 'DISPLAY=:0', 'XAUTHORITY=/home/tri/.Xauthority', 'wmctrl', '-x', '-a', 'trimangeesos-max-host'], () => {}); };

  // on a real PC, openbox catches Alt+Tab before TrimangeesOS sees it: let it hand the key to TrimangeesOS instead
  if (linux && fs.existsSync('/opt/trimangees')) {
    try {
      const rc = '/home/tri/.config/openbox/rc.xml'; let x = fs.readFileSync(rc, 'utf8');
      const curl = k => `<keybind key="${k}"><action name="Execute"><command>curl -s -m 2 -X POST "http://127.0.0.1:7777/api/shell/key?k=${k === 'A-Tab' ? 'alttab' : 'alttab-back'}"</command></action></keybind>`;
      let changed = false;
      if (x.includes('<keybind key="A-Tab"><action name="NextWindow"/></keybind>')) { x = x.replace('<keybind key="A-Tab"><action name="NextWindow"/></keybind>', curl('A-Tab') + '\n    ' + curl('A-S-Tab')); changed = true; }
      if (changed) { fs.writeFileSync(rc, x); cp.execFile('runuser', ['-u', 'tri', '--', 'env', 'DISPLAY=:0', 'openbox', '--reconfigure'], () => {}); }
    } catch {}
  }

  return {
    'GET /api/hw/battery': async () => ({ ok: true, battery: battery(), mode }),
    'POST /api/hw/power-mode': async (req) => setMode((await json(req)).mode),
    'GET /api/recycle/settings': async () => ({ days: binDays() }),
    'POST /api/recycle/settings': async (req) => { const { days } = await json(req); const f = binCfg(); if (!f) return { ok: false }; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify({ days: Math.max(0, Math.min(3650, days | 0)) })); return { ok: true, emptied: emptyOld() }; },
    'GET /api/shell/wait': async () => queue.length ? { ev: queue.shift() } : new Promise(res => { const w = ev => res({ ev }); waiters.push(w); setTimeout(() => { waiters = waiters.filter(x => x !== w); res({ ev: null }); }, 25000); }),
    'POST /api/shell/key': async (req, u) => { const k = u.searchParams.get('k'); if (!/^[a-z-]+$/.test(k || '')) return { ok: false }; if (k.startsWith('alttab')) raiseDesktop(); push({ type: 'key', k }); return { ok: true }; },
  };
};
