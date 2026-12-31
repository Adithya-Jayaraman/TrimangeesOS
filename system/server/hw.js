// TrimangeesOS Max 2.1 — real PC hardware: Wi-Fi, screen brightness, volume.
// Only does anything on Linux (the ISO). Passwords go straight to NetworkManager and are never logged.
'use strict';
const cp = require('child_process');
const fs = require('fs');

module.exports = function ({ json }) {
  if (process.platform !== 'linux') return {};
  const run = (cmd, args, opts = {}) => new Promise(res => cp.execFile(cmd, args, { timeout: opts.timeout || 20000, env: { ...process.env, ...(opts.env || {}) } },
    (err, out, errOut) => res({ ok: !err, out: String(out || ''), err: String(errOut || (err && err.message) || '') })));
  const has = c => { try { cp.execFileSync('which', [c], { stdio: 'ignore' }); return true; } catch { return false; } };
  // nmcli -t escapes ':' inside values as '\:'
  const split = line => line.split(/(?<!\\):/).map(s => s.replace(/\\:/g, ':').replace(/\\\\/g, '\\'));
  const asTri = (cmd, args) => run('runuser', ['-u', 'tri', '--', cmd, ...args], { env: { XDG_RUNTIME_DIR: '/run/user/1000', PULSE_RUNTIME_PATH: '/run/user/1000/pulse' } });

  async function wifiDevice() {
    const r = await run('nmcli', ['-t', '-f', 'DEVICE,TYPE,STATE', 'device']);
    const d = r.out.trim().split('\n').map(split).find(x => x[1] === 'wifi');
    return d ? { name: d[0], state: d[2] } : null;
  }

  return {
    // Wi-Fi: is there a card, is the radio on, what is around, what are we connected to
    'GET /api/hw/wifi': async (req, u) => {
      if (!has('nmcli')) return { ok: true, device: null, networks: [] };
      const dev = await wifiDevice();
      if (!dev) return { ok: true, device: null, networks: [] };
      const radio = (await run('nmcli', ['radio', 'wifi'])).out.trim() === 'enabled';
      let networks = [];
      if (radio) {
        const rescan = u && u.searchParams && u.searchParams.get('rescan') === '1' ? 'yes' : 'auto';
        const r = await run('nmcli', ['-t', '-f', 'IN-USE,SSID,SIGNAL,SECURITY', 'device', 'wifi', 'list', '--rescan', rescan], { timeout: 30000 });
        const seen = new Map();
        for (const line of r.out.trim().split('\n').filter(Boolean)) {
          const [inUse, ssid, signal, security] = split(line);
          if (!ssid) continue;
          const n = { ssid, signal: +signal || 0, secure: !!security && security !== '--', security: security || '', connected: inUse === '*' };
          const prev = seen.get(ssid);
          if (!prev || n.connected || (!prev.connected && n.signal > prev.signal)) seen.set(ssid, n);
        }
        networks = [...seen.values()].sort((a, b) => (b.connected - a.connected) || (b.signal - a.signal));
      }
      const saved = (await run('nmcli', ['-t', '-f', 'NAME,TYPE', 'connection', 'show'])).out.trim().split('\n').map(split).filter(x => /wireless/.test(x[1] || '')).map(x => x[0]);
      return { ok: true, device: dev.name, state: dev.state, radio, networks, saved };
    },
    'POST /api/hw/wifi/connect': async (req) => {
      const { ssid, password, hidden } = await json(req);
      if (!ssid) return { ok: false, error: 'No network name' };
      const dev = await wifiDevice(); if (!dev) return { ok: false, error: 'No Wi-Fi card found' };
      // a saved network: just bring it up
      const saved = (await run('nmcli', ['-t', '-f', 'NAME', 'connection', 'show'])).out.split('\n').includes(ssid);
      let r;
      if (saved && !password) r = await run('nmcli', ['--wait', '40', 'connection', 'up', 'id', ssid], { timeout: 50000 });
      else {
        if (saved) await run('nmcli', ['connection', 'delete', 'id', ssid]);
        const a = ['--wait', '40', 'device', 'wifi', 'connect', ssid, 'ifname', dev.name];
        if (password) a.push('password', password);
        if (hidden) a.push('hidden', 'yes');
        r = await run('nmcli', a, { timeout: 50000 });
      }
      if (r.ok) return { ok: true };
      const msg = (r.err + r.out).replace(/password\s+\S+/gi, 'password ***');
      if (/secrets were required|wrong|802-11-wireless-security|psk/i.test(msg)) {
        await run('nmcli', ['connection', 'delete', 'id', ssid]);   // do not keep a wrong password
        return { ok: false, needsPassword: true, error: 'Wrong password, or this network needs one.' };
      }
      if (/IP configuration|ip-config|timeout|timed out|Command failed/i.test(msg))
        return { ok: false, error: 'The password was accepted, but the network did not give this computer an address. Restart the router or try again.' };
      if (/No network with SSID/i.test(msg)) return { ok: false, error: 'That network is out of range now. Press Scan again.' };
      return { ok: false, error: msg.split('\n').filter(Boolean).pop() || 'Could not connect' };
    },
    'POST /api/hw/wifi/disconnect': async () => { const dev = await wifiDevice(); if (!dev) return { ok: false }; const r = await run('nmcli', ['device', 'disconnect', dev.name]); return { ok: r.ok }; },
    'POST /api/hw/wifi/forget': async (req) => { const { ssid } = await json(req); const r = await run('nmcli', ['connection', 'delete', 'id', String(ssid || '')]); return { ok: r.ok }; },
    'POST /api/hw/wifi/radio': async (req) => { const { on } = await json(req); await run('rfkill', ['unblock', 'wifi']); const r = await run('nmcli', ['radio', 'wifi', on ? 'on' : 'off']); return { ok: r.ok }; },

    // screen brightness (laptops). null when the screen has no adjustable backlight (desktop monitors, VMs)
    'GET /api/hw/brightness': async () => {
      if (!has('brightnessctl')) return { ok: true, level: null };
      const r = await run('brightnessctl', ['-m', '-c', 'backlight']);
      const m = r.out.trim().split('\n')[0]?.split(',');
      return m && m.length >= 5 ? { ok: true, level: parseInt(m[3], 10), device: m[0] } : { ok: true, level: null };
    },
    'POST /api/hw/brightness': async (req) => {
      const { level } = await json(req);
      const r = await run('brightnessctl', ['-q', '-c', 'backlight', 'set', Math.max(5, Math.min(100, level | 0)) + '%']);
      return { ok: r.ok };
    },

    // volume through the sound service (PulseAudio runs as the user "tri"); falls back to ALSA
    'GET /api/volume': async () => {
      const v = await asTri('pactl', ['get-sink-volume', '@DEFAULT_SINK@']), m = await asTri('pactl', ['get-sink-mute', '@DEFAULT_SINK@']);
      const p = /(\d+)%/.exec(v.out);
      if (v.ok && p) return { ok: true, level: +p[1], muted: /yes/.test(m.out) };
      const r = await run('amixer', ['get', 'Master']); const a = /\[(\d+)%\].*\[(on|off)\]/.exec(r.out);
      return a ? { ok: true, level: +a[1], muted: a[2] === 'off' } : { ok: false };
    },
    'POST /api/volume': async (req) => {
      const { level, muted } = await json(req); const lv = Math.max(0, Math.min(100, level | 0));
      const v = await asTri('pactl', ['set-sink-volume', '@DEFAULT_SINK@', lv + '%']);
      if (v.ok) { if (muted !== undefined) await asTri('pactl', ['set-sink-mute', '@DEFAULT_SINK@', muted ? '1' : '0']); return { ok: true }; }
      const a = ['set', 'Master', lv + '%']; if (muted !== undefined) a.push(muted ? 'mute' : 'unmute');
      const r = await run('amixer', a); return { ok: r.ok };
    },
  };
};
