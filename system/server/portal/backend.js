// TrimangeesOS Max 2.5 — the "choose a file" window for Chrome and other Linux programs.
// Programs ask the standard Linux file-chooser service (xdg-desktop-portal) for a file; it asks this back end,
// which opens the TrimangeesOS picker (your Documents, Downloads, Pictures… on your TrimangeesOS drive).
// Runs as the desktop user on the desktop's session message bus.
'use strict';
const path = require('path');
const cp = require('child_process');
const dbus = require('dbus-next');
const { Variant } = dbus;
const Iface = dbus.interface.Interface;

const ELECTRON = process.env.TRI_ELECTRON || '/opt/trimangees/electron/electron';
const PICKER_APP = path.join(__dirname, 'picker');

// run the picker window; resolves to { paths: [...] } or null when cancelled
function runPicker(opts) {
  return new Promise(res => {
    const args = ['--no-sandbox', '--class=trimangees-picker', PICKER_APP, '--tri-picker=' + Buffer.from(JSON.stringify(opts)).toString('base64')];
    let out = '';
    const p = cp.spawn(ELECTRON, args, { env: { ...process.env, ELECTRON_DISABLE_SECURITY_WARNINGS: '1' } });
    p.stdout.on('data', d => out += d);
    if (process.env.TRI_PICKER_DEBUG) p.stderr.on('data', d => console.error('[picker-window]', String(d).trim().slice(0, 300)));
    p.on('exit', (code) => { if (process.env.TRI_PICKER_DEBUG) console.log('[tri-portal] picker exited', code, out.slice(-200)); const m = /TRI-PICKER-RESULT (.*)/.exec(out); try { res(m ? JSON.parse(m[1]) : null); } catch { res(null); } });
    p.on('error', () => res(null));
  });
}
const bytesToPath = v => { try { return Buffer.from(v).toString('utf8').replace(/\0+$/, ''); } catch { return ''; } };
const opt = (o, k) => (o && o[k] !== undefined ? o[k].value : undefined);
function filtersOf(o) {   // [(name, [(type, pattern)])] → list of extensions we can show
  const f = opt(o, 'filters'); if (!Array.isArray(f)) return null;
  const exts = [];
  for (const [, rules] of f) for (const [type, pat] of rules || []) if (type === 0 && /^\*\.[\w]+$/.test(pat)) exts.push(pat.slice(2).toLowerCase());
  return exts.length ? [...new Set(exts)] : null;
}
const toUris = paths => paths.map(p => 'file://' + p.split('/').map(encodeURIComponent).join('/'));

class FileChooser extends Iface {
  async OpenFile(handle, appId, parent, title, options) {
    if (process.env.TRI_PICKER_DEBUG) console.log('[tri-portal] OpenFile', appId, title);
    const r = await runPicker({ mode: opt(options, 'directory') ? 'folder' : 'open', title: title || 'Open', multiple: !!opt(options, 'multiple'), filter: filtersOf(options), app: appId,
      folder: opt(options, 'current_folder') ? bytesToPath(opt(options, 'current_folder')) : '' });
    if (!r || !r.paths || !r.paths.length) return [1, {}];
    return [0, { uris: new Variant('as', toUris(r.paths)) }];
  }
  async SaveFile(handle, appId, parent, title, options) {
    const r = await runPicker({ mode: 'save', title: title || 'Save as', name: opt(options, 'current_name') || '', filter: filtersOf(options), app: appId,
      folder: opt(options, 'current_folder') ? bytesToPath(opt(options, 'current_folder')) : '' });
    if (!r || !r.paths || !r.paths.length) return [1, {}];
    return [0, { uris: new Variant('as', toUris(r.paths)) }];
  }
  async SaveFiles(handle, appId, parent, title, options) {
    const r = await runPicker({ mode: 'folder', title: title || 'Choose a folder to save in', app: appId });
    if (!r || !r.paths || !r.paths.length) return [1, {}];
    const files = (opt(options, 'files') || []).map(bytesToPath).filter(Boolean);
    return [0, { uris: new Variant('as', toUris(files.map(f => path.join(r.paths[0], path.basename(f))))) }];
  }
}
FileChooser.configureMembers({
  methods: {
    OpenFile: { inSignature: 'osssa{sv}', outSignature: 'ua{sv}' },
    SaveFile: { inSignature: 'osssa{sv}', outSignature: 'ua{sv}' },
    SaveFiles: { inSignature: 'osssa{sv}', outSignature: 'ua{sv}' },
  },
});

(async () => {
  const bus = dbus.sessionBus();
  await bus.requestName('org.freedesktop.impl.portal.desktop.trimangees', 0);
  bus.export('/org/freedesktop/portal/desktop', new FileChooser('org.freedesktop.impl.portal.FileChooser'));
  console.log('[tri-portal] ready');
  if (process.env.TRI_PICKER_TEST) {   // self-test: answer one OpenFile directly
    const r = await new FileChooser('x').OpenFile('/x', 'test', '', 'Test', {}); console.log('[tri-portal] test result', JSON.stringify(r));
  }
})().catch(e => { console.error('[tri-portal] failed:', e.message); process.exit(1); });
