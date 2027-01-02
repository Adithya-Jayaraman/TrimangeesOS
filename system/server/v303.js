// TrimangeesOS Max 3.0.3 — sound: choose the speakers / headphones and the microphone, volume for each app,
// and switch to Bluetooth headphones by themselves when they connect. Plus: which file types each PC program opens.
'use strict';
const fs = require('fs'), path = require('path');
module.exports = function ({ json, dataRoot, resolve, routes }) {
  const V = global.__triV29 || {}; const run = V.run || (() => Promise.resolve({ ok: false, out: '', err: '' }));
  const ISO = fs.existsSync('/opt/trimangees'); const HOME = ISO ? '/home/tri' : (process.env.HOME || '/root');
  const X = { XDG_RUNTIME_DIR: '/run/user/1000', PULSE_RUNTIME_PATH: '/run/user/1000/pulse', HOME };
  const pactl = args => ISO ? run('runuser', ['-u', 'tri', '--', 'env', ...Object.entries(X).map(([k, v]) => k + '=' + v), 'pactl', ...args], { timeout: 8000 }) : run('pactl', args, { timeout: 8000 });
  const pjson = async what => { const r = await pactl(['-f', 'json', 'list', what]); if (!r.ok) return null; try { return JSON.parse(r.out); } catch { return null; } };
  const vol = o => { const v = o && o.volume && Object.values(o.volume)[0]; return v ? parseInt(String(v.value_percent || '0'), 10) : null; };
  async function state() {
    const [sinks, sources, inputs, info] = await Promise.all([pjson('sinks'), pjson('sources'), pjson('sink-inputs'), pactl(['get-default-sink'])]);
    if (!sinks) return { ok: true, available: false };
    const defSink = (info.out || '').trim(); const defSrc = ((await pactl(['get-default-source'])).out || '').trim();
    return { ok: true, available: true,
      outputs: sinks.map(s => ({ name: s.name, label: s.description, volume: vol(s), muted: !!s.mute, bt: /^bluez/.test(s.name), def: s.name === defSink })),
      inputs: (sources || []).filter(s => !/\.monitor$/.test(s.name)).map(s => ({ name: s.name, label: s.description, volume: vol(s), muted: !!s.mute, bt: /^bluez/.test(s.name), def: s.name === defSrc })),
      apps: (inputs || []).map(i => ({ id: i.index, app: (i.properties && (i.properties['application.name'] || i.properties['media.name'])) || 'App', volume: vol(i), muted: !!i.mute })) };
  }
  // Bluetooth headphones: when a new Bluetooth output appears, make it the one that plays (if the user wants that)
  const cfgF = () => path.join(dataRoot() || '/tmp', '.tri-sound.json');
  const cfg = () => { try { return { btAuto: true, ...JSON.parse(fs.readFileSync(cfgF(), 'utf8')) }; } catch { return { btAuto: true }; } };
  let known = null;
  if (ISO) setInterval(async () => { const s = await pjson('sinks'); if (!s) return; const names = new Set(s.map(x => x.name));
    if (known && cfg().btAuto) for (const n of names) if (!known.has(n) && /^bluez/.test(n)) { await pactl(['set-default-sink', n]); try { global.__triPush && global.__triPush({ type: 'sound', msg: 'Playing through ' + (s.find(x => x.name === n).description || 'Bluetooth') }); } catch {} }
    known = names; }, 4000);

  // PC programs: the file types each one says it opens (from its .desktop MimeType line)
  const MIME_EXT = { 'application/pdf': ['pdf'], 'text/plain': ['txt', 'log'], 'text/html': ['html', 'htm'], 'text/csv': ['csv'], 'image/png': ['png'], 'image/jpeg': ['jpg', 'jpeg'], 'image/gif': ['gif'], 'image/webp': ['webp'], 'image/svg+xml': ['svg'], 'image/bmp': ['bmp'], 'image/tiff': ['tif', 'tiff'],
    'audio/mpeg': ['mp3'], 'audio/x-wav': ['wav'], 'audio/wav': ['wav'], 'audio/flac': ['flac'], 'audio/ogg': ['ogg'], 'audio/mp4': ['m4a'], 'video/mp4': ['mp4'], 'video/x-matroska': ['mkv'], 'video/webm': ['webm'], 'video/quicktime': ['mov'], 'video/x-msvideo': ['avi'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'], 'application/msword': ['doc'], 'application/vnd.oasis.opendocument.text': ['odt'], 'application/rtf': ['rtf'],
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['xlsx'], 'application/vnd.ms-excel': ['xls'], 'application/vnd.oasis.opendocument.spreadsheet': ['ods'],
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['pptx'], 'application/vnd.ms-powerpoint': ['ppt'], 'application/vnd.oasis.opendocument.presentation': ['odp'],
    'application/zip': ['zip'], 'application/x-7z-compressed': ['7z'], 'application/vnd.rar': ['rar'], 'application/x-rar': ['rar'], 'application/x-tar': ['tar'], 'application/gzip': ['gz'], 'model/stl': ['stl'], 'text/x-python': ['py'], 'application/x-kicad-project': ['kicad_pro'], 'application/x-fritzing': ['fzz'] };
  function fileTypes() {
    const out = []; const dirs = ['/usr/share/applications', HOME + '/.local/share/applications', '/var/lib/snapd/desktop/applications'];
    for (const d of dirs) { let l = []; try { l = fs.readdirSync(d); } catch { continue; }
      for (const f of l) { if (!f.endsWith('.desktop')) continue; let t = ''; try { t = fs.readFileSync(path.join(d, f), 'utf8'); } catch { continue; } const sec = t.split(/^\[/m).find(s => s.startsWith('Desktop Entry]')) || '';
        if (/^NoDisplay=true/m.test(sec) || /^Type=(?!Application)/m.test(sec)) continue; const mt = (sec.match(/^MimeType=(.*)$/m) || [])[1]; if (!mt) continue;
        const exts = [...new Set(mt.split(';').flatMap(m => MIME_EXT[m.trim()] || []))]; if (!exts.length) continue;
        out.push({ id: f.replace(/\.desktop$/, ''), name: (sec.match(/^Name=(.*)$/m) || [])[1] || f, exts }); } }
    return out;
  }

  return {
    'GET /api/v303/sound': async () => ({ ...(await state()), btAuto: cfg().btAuto }),
    'POST /api/v303/sound': async req => { const b = await json(req);
      if (b.btAuto !== undefined) { fs.writeFileSync(cfgF(), JSON.stringify({ ...cfg(), btAuto: !!b.btAuto })); return { ok: true }; }
      const safe = s => String(s).replace(/[^\w.:@-]/g, '');
      const r = b.output ? await pactl(['set-default-sink', safe(b.output)]) : b.input ? await pactl(['set-default-source', safe(b.input)])
        : b.app != null && b.volume != null ? await pactl(['set-sink-input-volume', String(b.app | 0), Math.max(0, Math.min(150, b.volume | 0)) + '%'])
        : b.app != null && b.mute != null ? await pactl(['set-sink-input-mute', String(b.app | 0), b.mute ? '1' : '0'])
        : b.device && b.volume != null ? await pactl([b.kind === 'input' ? 'set-source-volume' : 'set-sink-volume', safe(b.device), Math.max(0, Math.min(150, b.volume | 0)) + '%'])
        : { ok: false, err: 'Nothing to change' };
      return { ok: r.ok, error: r.ok ? undefined : (r.err || '').trim().slice(0, 200) };
    },
    'GET /api/v303/filetypes': async () => ({ ok: true, apps: fileTypes() })
  };
};
