// TrimangeesOS Max 2.2 — Terminal: a real Linux terminal (bash) for the desktop user "tri".
// Uses util-linux `script` to give bash a real pseudo-terminal, so colours, progress bars, nano, top etc. work.
// Output is streamed to the Terminal app (server-sent events); keystrokes come back by POST.
'use strict';
const cp = require('child_process');
const fs = require('fs');
const crypto = require('crypto');

module.exports = function ({ json, resolve }) {
  const sessions = new Map();
  const supported = process.platform === 'linux' && (() => { try { cp.execFileSync('which', ['script'], { stdio: 'ignore' }); return true; } catch { return false; } })();
  const isRoot = process.getuid && process.getuid() === 0;
  const hasTri = (() => { try { return fs.readFileSync('/etc/passwd', 'utf8').split('\n').some(l => l.startsWith('tri:')); } catch { return false; } })();

  // find the pseudo-terminal bash is using, to change its size later
  function findPts(pid, depth = 0) {
    if (depth > 4) return null;
    try { const t = fs.readlinkSync(`/proc/${pid}/fd/0`); if (/^\/dev\/pts\/\d+$/.test(t)) return t; } catch {}
    let kids = [];
    try { for (const task of fs.readdirSync(`/proc/${pid}/task`)) kids.push(...fs.readFileSync(`/proc/${pid}/task/${task}/children`, 'utf8').trim().split(/\s+/).filter(Boolean)); } catch {}
    for (const k of kids) { const r = findPts(k, depth + 1); if (r) return r; }
    return null;
  }
  function resize(s, cols, rows) {
    cols = Math.max(20, Math.min(500, cols | 0)); rows = Math.max(5, Math.min(200, rows | 0));
    s.cols = cols; s.rows = rows;
    if (!s.pts) s.pts = findPts(s.p.pid);
    if (s.pts) cp.execFile('stty', ['-F', s.pts, 'rows', String(rows), 'cols', String(cols)], () => {});
  }
  function push(s, buf) {
    s.buf.push(buf); s.bufLen += buf.length;
    while (s.bufLen > 256 * 1024 && s.buf.length > 1) s.bufLen -= s.buf.shift().length;   // keep the last 256 KB for reconnecting
    const msg = 'data: ' + buf.toString('base64') + '\n\n';
    for (const r of s.clients) r.write(msg);
  }

  function start({ cwd, cols = 100, rows = 30 }) {
    if (!supported) return { ok: false, error: 'The Linux terminal works when TrimangeesOS runs as its own system (from the USB stick or in VirtualBox). On Windows, use TriShell.' };
    let dir = '/home/tri';
    try { if (cwd) { const d = resolve(cwd); if (d && fs.statSync(d).isDirectory()) dir = d; } } catch {}
    if (!fs.existsSync(dir)) dir = process.env.HOME || '/';
    const inner = `stty rows ${rows | 0} cols ${cols | 0} 2>/dev/null; exec bash -l`;
    const env = { TERM: 'xterm-256color', COLORTERM: 'truecolor', LANG: 'C.UTF-8', TRI_TERMINAL: '1' };
    let cmd, args;
    if (isRoot && hasTri) { cmd = 'runuser'; args = ['-u', 'tri', '--', 'env', 'HOME=/home/tri', 'USER=tri', 'LOGNAME=tri', 'SHELL=/bin/bash', ...Object.entries(env).map(([k, v]) => k + '=' + v), 'script', '-qfec', inner, '/dev/null']; }
    else { cmd = 'script'; args = ['-qfec', inner, '/dev/null']; }
    const p = cp.spawn(cmd, args, { cwd: dir, env: { ...process.env, ...env }, detached: true });
    const id = crypto.randomBytes(8).toString('hex');
    const s = { id, p, buf: [], bufLen: 0, clients: new Set(), cols, rows, pts: null, exited: false };
    p.stdout.on('data', d => push(s, d));
    p.stderr.on('data', d => push(s, d));
    p.on('exit', code => { s.exited = true; for (const r of s.clients) { r.write('event: exit\ndata: ' + (code || 0) + '\n\n'); r.end(); } setTimeout(() => sessions.delete(id), 30000); });
    sessions.set(id, s);
    setTimeout(() => resize(s, cols, rows), 400);
    return { ok: true, id };
  }

  // live output: GET /api/term/stream?id=…
  function stream(req, res, u) {
    const s = sessions.get(u.searchParams.get('id'));
    if (!s) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('no such terminal'); }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write(': hello\n\n');
    if (s.bufLen) res.write('data: ' + Buffer.concat(s.buf).toString('base64') + '\n\n');
    if (s.exited) { res.write('event: exit\ndata: 0\n\n'); return res.end(); }
    s.clients.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => { clearInterval(ping); s.clients.delete(res); });
  }

  return {
    stream,
    routes: {
      'GET /api/term/info': async () => ({ ok: true, supported }),
      'POST /api/term/start': async (req) => start(await json(req)),
      'POST /api/term/input': async (req) => {
        const { id, data } = await json(req); const s = sessions.get(id);
        if (!s || s.exited) return { ok: false };
        s.p.stdin.write(Buffer.from(String(data || ''), 'utf8'));
        return { ok: true };
      },
      'POST /api/term/resize': async (req) => { const { id, cols, rows } = await json(req); const s = sessions.get(id); if (s) resize(s, cols, rows); return { ok: !!s }; },
      'POST /api/term/kill': async (req) => {
        const { id } = await json(req); const s = sessions.get(id);
        if (s && !s.exited) { try { process.kill(-s.p.pid, 'SIGHUP'); } catch { try { s.p.kill('SIGHUP'); } catch {} } }
        return { ok: true };
      },
    },
  };
};
