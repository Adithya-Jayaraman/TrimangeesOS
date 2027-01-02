// TrimangeesOS Max 1.3 — new-file templates, ZIP files, TriWrite (rich documents) and TriGrid (spreadsheets)
(function () {
  const { $$, h, esc, ext, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, Apps, promptBox, confirmBox, filePicker } = Tri;
  const I = Icons;
  const me = () => Settings.user;
  const today = () => new Date().toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });

  // ---------- extra file-type icons ----------
  const doc = (color, label) => `<svg viewBox="0 0 48 48"><path d="M11 4h18l10 10v27a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill="#f3f5fb"/><path d="M29 4v7a3 3 0 0 0 3 3h7z" fill="#c9d1e4"/><rect x="6" y="26" width="30" height="12" rx="3" fill="${color}"/><text x="21" y="35" font-size="${label.length > 4 ? 6 : 7.5}" font-family="Inter,Segoe UI,sans-serif" font-weight="700" fill="#fff" text-anchor="middle">${label}</text></svg>`;
  Object.assign(I.F, {
    tridoc: () => doc('#2f7de1', 'TRIDOC'), csv: () => doc('#22a05b', 'CSV'), md: () => doc('#5d6680', 'MD'), py: () => doc('#3572a5', 'PY'), js: () => doc('#c9a400', 'JS'),
    css: () => doc('#7a5cff', 'CSS'), c: () => doc('#555f75', 'C'), cpp: () => doc('#00599c', 'C++'), java: () => doc('#b07219', 'JAVA'), bat: () => doc('#444b60', 'BAT'), sh: () => doc('#2a9d8f', 'SH'),
    xml: () => doc('#e06c2b', 'XML'), yml: () => doc('#cb171e', 'YAML'), ini: () => doc('#8b96b0', 'INI'), url: () => doc('#3d9bff', 'LINK'), vcf: () => doc('#ff8a3d', 'CARD'), ics: () => doc('#e0344d', 'EVENT'),
    svg: () => doc('#ff9a3c', 'SVG'), todo: () => doc('#36c98e', 'TO-DO')
  });
  const oldIcon = I.fileIcon;
  I.fileIcon = (name, isDir) => {
    if (isDir) return oldIcon(name, isDir);
    const n = name.toLowerCase(), e = (n.split('.').pop() || '');
    if (n.endsWith('.todo.md')) return I.F.todo();
    const map = { tridoc: 'tridoc', csv: 'csv', md: 'md', py: 'py', js: 'js', css: 'css', c: 'c', h: 'c', cpp: 'cpp', java: 'java', bat: 'bat', cmd: 'bat', sh: 'sh', xml: 'xml', yml: 'yml', yaml: 'yml', ini: 'ini', cfg: 'ini', url: 'url', vcf: 'vcf', ics: 'ics' };
    return map[e] ? I.F[map[e]]() : oldIcon(name, isDir);
  };

  // ---------- open with the right app ----------
  const oldOpen = Tri.openFile;
  Tri.openFile = window.TriOpenFile = function (path, isDir) {
    if (isDir) return oldOpen(path, isDir);
    const e = ext(path);
    if (e === 'tridoc') { Settings.addRecent(path); return Apps.open('write', { path }); }
    if (['csv', 'tsv'].includes(e)) { Settings.addRecent(path); return Apps.open('grid', { path }); }
    if (e === 'zip') return TriZip.view(path);
    if (e === 'url') return API.readText(path).then(t => { const m = /^URL=(.+)$/mi.exec(t); m ? Apps.open('browser', { url: m[1].trim() }) : Apps.open('notepad', { path }); });
    return oldOpen(path, isDir);
  };

  // ---------- new-file templates ----------
  const T = [
    // group, name, file name, icon key, content (string or fn), open after
    ['Documents', 'Text document', 'New text document.txt', 'txt', ''],
    ['Documents', 'Rich document', 'New document.tridoc', 'tridoc', () => `<h1>Untitled document</h1><p>Start writing here…</p>`],
    ['Documents', 'Letter', 'New letter.tridoc', 'tridoc', () => `<p style="text-align:right">${esc(Settings.user)}<br>${today()}</p><p>Dear …,</p><p>I am writing to …</p><p>Yours sincerely,<br>${esc(Settings.user)}</p>`],
    ['Documents', 'Markdown note', 'New note.md', 'md', () => `# New note\n\n_${today()}_\n\n- First point\n- Second point\n`],
    ['Documents', 'To-do list', 'To-do.todo.md', 'todo', () => `# To-do — ${today()}\n\n- [ ] First thing\n- [ ] Second thing\n- [x] Something already done\n`],
    ['Documents', 'Storm-spotting log', 'Storm log.md', 'md', () => `# Storm log — ${today()}\n\n| Time | Cloud | Direction | Notes |\n|------|-------|-----------|-------|\n|      |       |           |       |\n`],
    ['Data', 'Spreadsheet', 'New spreadsheet.csv', 'csv', 'Item,Amount\nFirst,10\nSecond,20\nTotal,=SUM(B2:B3)\n'],
    ['Data', 'JSON data', 'data.json', 'json', '{\n  "name": "example",\n  "items": []\n}\n'],
    ['Data', 'Contact card', 'Contact.vcf', 'vcf', 'BEGIN:VCARD\nVERSION:3.0\nFN:Full name\nTEL:+91 \nEMAIL:\nEND:VCARD\n'],
    ['Data', 'Calendar event', 'Event.ics', 'ics', () => { const d = new Date(Date.now() + 864e5).toISOString().replace(/[-:]/g, '').slice(0, 15); return `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:New event\nDTSTART:${d}\nDTEND:${d}\nLOCATION:\nEND:VEVENT\nEND:VCALENDAR\n`; }],
    ['Data', 'XML file', 'data.xml', 'xml', '<?xml version="1.0" encoding="UTF-8"?>\n<items>\n  <item name="example" />\n</items>\n'],
    ['Data', 'YAML file', 'config.yml', 'yml', 'name: example\nitems:\n  - first\n  - second\n'],
    ['Data', 'Settings file', 'settings.ini', 'ini', '[general]\nname=example\n'],
    ['Code & web', 'Web page', 'New page.html', 'html', () => `<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <title>My page</title>\n  <style>\n    body { font-family: sans-serif; margin: 40px; }\n  </style>\n</head>\n<body>\n  <h1>Hello from TrimangeesOS Max</h1>\n  <p>Edit me in TriCode or TriPad.</p>\n</body>\n</html>\n`],
    ['Code & web', 'Web app project', 'My web app', 'folder', 'project'],
    ['Code & web', 'Python script', 'script.py', 'py', '# Python script\n\ndef main():\n    print("Hello from TrimangeesOS Max!")\n\n\nif __name__ == "__main__":\n    main()\n'],
    ['Code & web', 'JavaScript', 'script.js', 'js', '// JavaScript\nconsole.log("Hello from TrimangeesOS Max!");\n'],
    ['Code & web', 'CSS style sheet', 'style.css', 'css', 'body {\n  font-family: sans-serif;\n  background: #fff;\n}\n'],
    ['Code & web', 'C program', 'program.c', 'c', '#include <stdio.h>\n\nint main(void) {\n    printf("Hello from TrimangeesOS Max!\\n");\n    return 0;\n}\n'],
    ['Code & web', 'C++ program', 'program.cpp', 'cpp', '#include <iostream>\n\nint main() {\n    std::cout << "Hello from TrimangeesOS Max!" << std::endl;\n    return 0;\n}\n'],
    ['Code & web', 'Java program', 'Main.java', 'java', 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from TrimangeesOS Max!");\n    }\n}\n'],
    ['Code & web', 'Arduino / ESP32 sketch', 'sketch.ino', 'cpp', 'void setup() {\n  Serial.begin(115200);\n  pinMode(LED_BUILTIN, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(LED_BUILTIN, HIGH);\n  delay(500);\n  digitalWrite(LED_BUILTIN, LOW);\n  delay(500);\n}\n'],
    ['Code & web', 'Batch script (Windows)', 'script.bat', 'bat', '@echo off\necho Hello from TrimangeesOS Max!\npause\n'],
    ['Code & web', 'Shell script', 'script.sh', 'sh', '#!/bin/bash\necho "Hello from TrimangeesOS Max!"\n'],
    ['Media', 'Blank picture', 'New picture.png', 'image', 'png'],
    ['Media', 'Vector drawing (SVG)', 'drawing.svg', 'svg', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">\n  <rect width="400" height="300" fill="#8cc2ff"/>\n  <circle cx="320" cy="70" r="36" fill="#ffd23d"/>\n  <path d="M0 300 L120 150 L200 230 L270 170 L400 300 Z" fill="#2c4a8a"/>\n</svg>\n'],
    ['Media', 'Sound recording', '', 'audio', 'recorder'],
    ['Media', 'Photo or video', '', 'video', 'camera'],
    ['Other', 'Folder', 'New folder', 'folder', 'folder'],
    ['Other', 'Internet shortcut', 'Website.url', 'url', 'url']
  ];
  const tIcon = k => k === 'folder' ? I.A.folder() : (I.F[k] ? I.F[k]() : I.fileIcon('x.' + k));

  async function uniquePath(dir, name) {
    if (!(await API.exists(joinPath(dir, name)))) return joinPath(dir, name);
    const dot = name.lastIndexOf('.') > 0 && !name.endsWith('.todo.md') ? name.lastIndexOf('.') : (name.endsWith('.todo.md') ? name.length - 8 : name.length);
    for (let i = 2; ; i++) { const n = name.slice(0, dot) + ` (${i})` + name.slice(dot); if (!(await API.exists(joinPath(dir, n)))) return joinPath(dir, n); }
  }
  // create one template in `dir`; returns the new path (or null)
  async function create(t, dir, host) {
    const [, label, def, , content] = t;
    if (content === 'recorder') { Apps.open('recorder'); return null; }
    if (content === 'camera') { Apps.open('camera'); return null; }
    let name = await promptBox('New ' + label.toLowerCase(), def, host, 'Name:'); if (!name) return null;
    name = name.trim(); if (/[\\/:*?"<>|]/.test(name)) { Notify.push({ title: 'Names can\'t contain  \\ / : * ? " < > |' }); return null; }
    const want = def.includes('.') && !name.includes('.') ? name + def.slice(def.indexOf('.')) : name;
    if (content === 'folder') { const r = await API.mkdir(joinPath(dir, want)); return joinPath(dir, r.name || want); }
    if (content === 'project') {
      const r = await API.mkdir(joinPath(dir, want)); const p = joinPath(dir, r.name || want);
      await API.write(p + '/index.html', `<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <title>${esc(r.name || want)}</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <h1>${esc(r.name || want)}</h1>\n  <button id="btn">Click me</button>\n  <p id="out"></p>\n  <script src="script.js"></script>\n</body>\n</html>\n`);
      await API.write(p + '/style.css', 'body {\n  font-family: sans-serif;\n  margin: 40px;\n  background: #f5f7ff;\n}\nbutton {\n  padding: 10px 18px;\n  border-radius: 8px;\n  border: 0;\n  background: #ff8a3d;\n  color: #fff;\n  font-size: 16px;\n}\n');
      await API.write(p + '/script.js', 'let clicks = 0;\ndocument.getElementById("btn").onclick = () => {\n  clicks++;\n  document.getElementById("out").textContent = "Clicked " + clicks + " time(s)!";\n};\n');
      return p;
    }
    const path = await uniquePath(dir, want);
    if (content === 'png') {
      const sizeSel = await Tri.dialog({ title: 'Picture size', host, body: h('div', { class: 'muted', text: 'Pick a size for the blank picture.' }), buttons: [{ label: '1280 × 720', primary: true, value: [1280, 720] }, { label: '1920 × 1080', value: [1920, 1080] }, { label: '800 × 800', value: [800, 800] }, { label: 'Cancel', value: null }] });
      if (!sizeSel) return null;
      const c = h('canvas', { width: sizeSel[0], height: sizeSel[1] }); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      await API.write(path, await new Promise(r => c.toBlob(r, 'image/png'))); return path;
    }
    if (content === 'url') {
      const u = await promptBox('Internet shortcut', 'https://', host, 'Web address:'); if (!u) return null;
      await API.write(path, `[InternetShortcut]\nURL=${/^\w+:/.test(u) ? u : 'https://' + u}\n`); return path;
    }
    await API.write(path, typeof content === 'function' ? content() : content); return path;
  }
  // the "New" gallery
  async function gallery(dir, host) {
    const groups = [...new Set(T.map(t => t[0]))]; let chosen = null;
    const q = h('input', { class: 'input', placeholder: 'Search file types', style: { width: '100%', marginBottom: '10px' } });
    const box = h('div', { style: { maxHeight: '420px', overflowY: 'auto', width: '640px', maxWidth: '78vw' } });
    const draw = () => {
      box.innerHTML = ''; const f = q.value.trim().toLowerCase();
      for (const g of groups) {
        const items = T.filter(t => t[0] === g && (!f || (t[1] + ' ' + t[2]).toLowerCase().includes(f))); if (!items.length) continue;
        box.append(h('div', { class: 'subt', style: { margin: '8px 0 6px' }, text: g }));
        const grid = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '6px' } });
        for (const t of items) grid.append(h('div', { class: 'newtile', onclick: () => { chosen = t; box.closest('.dialog').querySelector('.dfoot .btn').click(); } },
          h('div', { class: 'nt-i', html: tIcon(t[3]) }), h('div', {}, h('b', { text: t[1] }), h('small', { text: t[2] ? (t[2].includes('.') ? '.' + t[2].split('.').slice(t[2].endsWith('.todo.md') ? -2 : -1).join('.') : 'folder') : 'opens app' }))));
        box.append(grid);
      }
    };
    q.oninput = draw; draw();
    const pr = Tri.dialog({ title: 'Create a new file', body: h('div', {}, q, box), host, buttons: [{ label: 'Cancel', value: null }] });
    const dlg = box.closest('.dialog'); if (dlg) { dlg.style.width = 'min(720px, 92vw)'; dlg.style.maxWidth = 'none'; } setTimeout(() => q.focus(), 50);
    await pr;
    if (!chosen) return null;
    return create(chosen, dir, host);
  }
  const QUICK = ['Folder', 'Text document', 'Rich document', 'Spreadsheet', 'Web page', 'Markdown note', 'Python script'];
  window.TriNew = { templates: T, create, gallery, quick: QUICK.map(n => T.find(t => t[1] === n)), icon: tIcon, uniquePath };

  // ======================================================================
  // ZIP files — made and opened right here (no extra software)
  // ======================================================================
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const pipe = async (data, Stream, mode) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new Stream(mode))).arrayBuffer());
  const dosTime = ms => { const d = new Date(ms); return [((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff, (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff]; };
  const TriZip = {
    // entries: [{ name: 'folder/file.txt', data: Uint8Array, mtime }]  (folders end with '/')
    async make(entries, onStep) {
      const parts = [], central = []; let off = 0; const enc = new TextEncoder();
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i]; onStep && onStep(i, entries.length, e.name);
        const name = enc.encode(e.name), raw = e.data || new Uint8Array(0), dir = e.name.endsWith('/');
        let comp = raw, method = 0;
        if (!dir && raw.length > 64) { const d = await pipe(raw, CompressionStream, 'deflate-raw'); if (d.length < raw.length) { comp = d; method = 8; } }
        const crc = dir ? 0 : crc32(raw), [tm, dt] = dosTime(e.mtime || Date.now());
        const lh = new DataView(new ArrayBuffer(30));
        lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, method, true); lh.setUint16(10, tm, true); lh.setUint16(12, dt, true);
        lh.setUint32(14, crc, true); lh.setUint32(18, comp.length, true); lh.setUint32(22, raw.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
        parts.push(lh.buffer, name, comp);
        const ch = new DataView(new ArrayBuffer(46));
        ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true); ch.setUint16(12, tm, true); ch.setUint16(14, dt, true);
        ch.setUint32(16, crc, true); ch.setUint32(20, comp.length, true); ch.setUint32(24, raw.length, true); ch.setUint16(28, name.length, true); ch.setUint32(38, dir ? 16 : 0, true); ch.setUint32(42, off, true);
        central.push(ch.buffer, name); off += 30 + name.length + comp.length;
      }
      const cSize = central.reduce((s, p) => s + p.byteLength, 0);
      const end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true); end.setUint32(12, cSize, true); end.setUint32(16, off, true);
      return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
    },
    // returns [{ name, size, csize, dir, get(): Promise<Uint8Array> }]
    async read(buf) {
      const b = new Uint8Array(buf), v = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = -1;
      for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
      if (e < 0) throw new Error('This is not a ZIP file, or it is damaged.');
      const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = []; const dec = new TextDecoder();
      for (let k = 0; k < n; k++) {
        if (v.getUint32(p, true) !== 0x02014b50) break;
        const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), size = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
        const name = dec.decode(b.subarray(p + 46, p + 46 + nl)).replace(/\\/g, '/');
        out.push({ name, size, csize, dir: name.endsWith('/'), get: async () => {
          const data = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true); const raw = b.subarray(data, data + csize);
          if (method === 0) return raw.slice(); if (method === 8) return pipe(raw, DecompressionStream, 'deflate-raw');
          throw new Error(name + ' uses a compression TrimangeesOS Max can\'t open (method ' + method + ').');
        } });
        p += 46 + nl + xl + cl;
      }
      return out;
    },
    // gather files (and folders) from TriFS paths
    async collect(paths) {
      const list = [];
      async function add(p, rel) {
        const st = await API.stat(p);
        if (st.dir) { list.push({ name: rel + '/', mtime: st.mtime }); for (const c of await API.list(p)) await add(joinPath(p, c.name), rel + '/' + c.name); }
        else list.push({ path: p, name: rel, size: st.size, mtime: st.mtime });
      }
      for (const p of paths) await add(p, baseName(p));
      return list;
    },
    async compress(paths, dir, host) {
      const files = await this.collect(paths); const total = files.reduce((s, f) => s + (f.size || 0), 0);
      if (total > 1.5e9) return Notify.push({ title: 'Too big to zip here', body: 'ZIP files over 1.5 GB need more memory than TrimangeesOS Max can use.' });
      const def = paths.length === 1 ? baseName(paths[0]).replace(/\.[^.]+$/, '') + '.zip' : 'Archive.zip';
      const n = await promptBox('Compress to ZIP', def, host, 'ZIP file name:'); if (!n) return;
      const prog = Notify.push({ app: 'Files', icon: I.A.explorer(), title: 'Compressing…', body: `${files.length} item(s)`, silent: true, timeout: 2500 });
      for (const f of files) if (f.path) f.data = new Uint8Array(await (await fetch(API.url(f.path))).arrayBuffer());
      const blob = await this.make(files);
      const out = await uniquePath(dir, n.toLowerCase().endsWith('.zip') ? n : n + '.zip'); await API.write(out, blob);
      Notify.dismiss && prog && Notify.dismiss(prog);
      Notify.push({ app: 'Files', icon: I.A.explorer(), title: 'ZIP file ready', body: `${baseName(out)} · ${Tri.fmtSize(blob.size)} (was ${Tri.fmtSize(total)})`, silent: true });
      Bus.emit('fs:changed', dir); return out;
    },
    async extract(zipPath, toDir) {
      const entries = await this.read(await (await fetch(API.url(zipPath))).arrayBuffer());
      const r = await API.mkdir(joinPath(toDir || parentPath(zipPath), baseName(zipPath).replace(/\.zip$/i, ''))); const dest = joinPath(toDir || parentPath(zipPath), r.name);
      let n = 0;
      for (const e of entries) {
        const safe = e.name.split('/').filter(x => x && x !== '..' && x !== '.').join('/'); if (!safe) continue;
        if (e.dir) { await API.ensureDir(joinPath(dest, safe)).catch(() => {}); continue; }
        await API.write(joinPath(dest, safe), new Blob([await e.get()])); n++;
      }
      Bus.emit('fs:changed', parentPath(dest)); Notify.push({ app: 'Files', icon: I.A.explorer(), title: 'Extracted', body: `${n} file(s) into ${baseName(dest)}`, silent: true, actions: [{ label: 'Open folder', primary: true, run: () => Apps.open('explorer', { path: dest }) }] });
      return dest;
    },
    async view(zipPath) {
      let entries; try { entries = await this.read(await (await fetch(API.url(zipPath))).arrayBuffer()); } catch (e) { return Notify.push({ title: 'Can\'t open ZIP', body: e.message }); }
      const files = entries.filter(e => !e.dir);
      const list = h('div', { style: { maxHeight: '360px', overflowY: 'auto', width: '560px', maxWidth: '78vw' } },
        files.slice(0, 400).map(e => h('div', { class: 'sitem', style: { padding: '4px 8px' }, html: I.fileIcon(e.name, false) + `<div><b>${esc(e.name.split('/').pop())}</b><small>${esc(e.name)} · ${Tri.fmtSize(e.size)}</small></div>` })));
      const raw = files.reduce((s, e) => s + e.size, 0), comp = files.reduce((s, e) => s + e.csize, 0);
      const v = await Tri.dialog({ title: baseName(zipPath), body: h('div', {}, h('div', { class: 'muted small', style: { marginBottom: '8px' }, text: `${files.length} files · ${Tri.fmtSize(raw)} unpacked · saved ${raw ? Math.round((1 - comp / raw) * 100) : 0}% space` }), list),
        buttons: [{ label: 'Extract all', primary: true, value: 'x' }, { label: 'Close', value: null }] });
      if (v === 'x') this.extract(zipPath);
    }
  };
  window.TriZip = TriZip;

  // ======================================================================
  // TriWrite — rich documents (.tridoc)
  // ======================================================================
  Apps.register('write', {
    name: 'TriWrite', keywords: 'write word document rich text letter essay tridoc', width: 980, height: 700,
    icon: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="twg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5aa8ff"/><stop offset="1" stop-color="#2f5de1"/></linearGradient></defs><rect x="6" y="5" width="36" height="38" rx="7" fill="url(#twg)"/><rect x="13" y="13" width="22" height="3" rx="1.5" fill="#fff"/><rect x="13" y="20" width="22" height="2.4" rx="1.2" fill="#cfe2ff"/><rect x="13" y="25.5" width="22" height="2.4" rx="1.2" fill="#cfe2ff"/><rect x="13" y="31" width="14" height="2.4" rx="1.2" fill="#cfe2ff"/><path d="M33 26l6-6 3 3-6 6-4 1z" fill="#ffd23d"/></svg>`,
    launch(win, args) {
      let path = args.path || null, dirty = false;
      const page = h('div', { class: 'tw-page', contentEditable: 'true', spellcheck: true });
      const exec = (c, v = null) => { page.focus(); document.execCommand(c, false, v); upd(); };
      const b = (html, title, fn) => h('button', { class: 'tbb', title, html, onmousedown: e => e.preventDefault(), onclick: fn });
      const style = h('select', { class: 'select', style: { width: '130px' }, onchange: e => { exec('formatBlock', e.target.value); } }, [['p', 'Normal text'], ['h1', 'Title'], ['h2', 'Heading'], ['h3', 'Subheading'], ['blockquote', 'Quote'], ['pre', 'Code']].map(([v, t]) => h('option', { value: v, text: t })));
      const font = h('select', { class: 'select', style: { width: '120px' }, onchange: e => exec('fontName', e.target.value) }, ['Inter', 'Georgia', 'Times New Roman', 'Arial', 'Courier New', 'Comic Sans MS'].map(f => h('option', { value: f, text: f })));
      const size = h('select', { class: 'select', style: { width: '64px' }, onchange: e => exec('fontSize', e.target.value) }, [['2', '10'], ['3', '12'], ['4', '14'], ['5', '18'], ['6', '24'], ['7', '32']].map(([v, t]) => h('option', { value: v, text: t, selected: v === '3' })));
      const color = h('input', { type: 'color', value: '#e0344d', title: 'Text colour', style: { width: '30px', height: '28px', border: 0, background: 'none' }, oninput: e => exec('foreColor', e.target.value) });
      const mark = h('input', { type: 'color', value: '#fff176', title: 'Highlight', style: { width: '30px', height: '28px', border: 0, background: 'none' }, oninput: e => exec('hiliteColor', e.target.value) });
      const bar = h('div', { class: 'toolbar', style: { flexWrap: 'wrap', gap: '4px' } },
        b(I.U.save + 'Save', 'Save (Ctrl+S)', () => save()), b(I.U.more, 'More', e => menu(e.clientX, e.clientY + 10, [{ label: 'Open…', icon: I.U.open, run: openDoc }, { label: 'Save as…', icon: I.U.save, run: () => save(true) }, '-', { label: 'Save as Word (.docx)…', icon: I.U.save, run: () => save('docx') }, { label: 'Export as web page (.html)', icon: I.F.html(), run: () => exportAs('html') }, { label: 'Export as plain text (.txt)', icon: I.F.txt(), run: () => exportAs('txt') }, { label: 'Print or save as PDF', icon: I.F.pdf(), run: printDoc }])),
        h('div', { class: 'sep' }), b(I.U.undo, 'Undo', () => exec('undo')), h('div', { class: 'sep' }), style, font, size,
        b('<b>B</b>', 'Bold (Ctrl+B)', () => exec('bold')), b('<i>I</i>', 'Italic (Ctrl+I)', () => exec('italic')), b('<u>U</u>', 'Underline (Ctrl+U)', () => exec('underline')), b('<s>S</s>', 'Strikethrough', () => exec('strikeThrough')), color, mark,
        h('div', { class: 'sep' }), b('• List', 'Bullet list', () => exec('insertUnorderedList')), b('1. List', 'Numbered list', () => exec('insertOrderedList')),
        b('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 10h10M4 14h16M4 18h10"/></svg>', 'Align left', () => exec('justifyLeft')), b('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M7 10h10M4 14h16M7 18h10"/></svg>', 'Centre', () => exec('justifyCenter')), b('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M10 10h10M4 14h16M10 18h10"/></svg>', 'Align right', () => exec('justifyRight')),
        h('div', { class: 'sep' }), b(I.U.globe, 'Link', async () => { const sel = document.getSelection(); const r = sel.rangeCount ? sel.getRangeAt(0) : null; const u = await promptBox('Insert link', 'https://', win.body); if (u) { if (r) { sel.removeAllRanges(); sel.addRange(r); } exec('createLink', u); } }),
        b(I.U.pics, 'Picture from the pendrive', async () => { const sel = document.getSelection(); const r = sel.rangeCount ? sel.getRangeAt(0) : null; const p = await filePicker({ host: win.body, start: `/Users/${me()}/Pictures`, filter: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'] }); if (!p) return; const blob = await (await fetch(API.url(p))).blob(); if (blob.size > 6e6) return Notify.push({ title: 'Picture too large', body: 'Pick a picture under 6 MB.' }); const data = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); }); if (r) { sel.removeAllRanges(); sel.addRange(r); } exec('insertHTML', `<img src="${data}" style="max-width:100%">`); }),
        b('⊞ Table', 'Insert a table', () => exec('insertHTML', '<table class="tw-t"><tr><th>Heading</th><th>Heading</th><th>Heading</th></tr>' + '<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>'.repeat(2) + '</table><p><br></p>')),
        b('☐ Checklist', 'Checklist item', () => exec('insertHTML', '<div class="tw-check"><input type="checkbox"> To do</div>')),
        b('— Line', 'Horizontal line', () => exec('insertHorizontalRule')));
      const status = h('div', { class: 'status-bar' });
      win.body.append(bar, h('div', { class: 'tw-wrap' }, page), status);
      page.addEventListener('click', e => { if (e.target.type === 'checkbox') { e.target.toggleAttribute('checked', e.target.checked); upd(); } });
      function upd(clean) { if (!clean) dirty = true; const t = page.innerText.trim(); status.textContent = `${t ? t.split(/\s+/).length : 0} words · ${t.length} characters${path ? '   ·   ' + path : ''}${dirty ? '   ·   unsaved' : ''}`; WM.setTitle(win, (dirty ? '● ' : '') + (path ? baseName(path) : 'Untitled') + ' — TriWrite'); }
      const { WM } = Tri;
      page.addEventListener('input', () => upd());
      page.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(e.shiftKey); } });
      const clean = html => html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '');
      let fromWord = false;
      async function load(p) { try { if (/\.docx$/i.test(p)) { page.innerHTML = clean(await TriOfficeIO.docxToHtml(p)); fromWord = true; } else { const t = await API.readText(p); page.innerHTML = clean(t.replace(/^<!--tridoc[^>]*-->\s*/, '')); fromWord = false; } path = p; dirty = false; upd(true); } catch (e) { Notify.push({ title: 'Can\'t open', body: e.message }); } }
      async function save(as) {
        if (!path || as) { const n = await promptBox('Save document', path ? baseName(path) : (as === 'docx' ? 'Document.docx' : 'Document.tridoc'), win.body, `End the name with .docx for a Word file that opens anywhere, or .tridoc for TriWrite:`); if (!n) return; path = joinPath(path ? parentPath(path) : `/Users/${me()}/Documents`, /\.(tridoc|docx)$/i.test(n) ? n : n + (as === 'docx' ? '.docx' : '.tridoc')); }
        if (/\.docx$/i.test(path)) {   // 3.0: a real Word file
          if (fromWord && !as) { const kept = await TriOfficeIO.keepOriginal(path); if (kept) Notify.push({ app: 'TriWrite', title: 'Kept the original Word file', body: baseName(kept) + ' — in case it used Word features TriWrite doesn\'t know (comments, tracked changes, page layout).', silent: true, timeout: 7000 }); }
          try { await API.write(path, await TriOfficeIO.htmlToDocx(page, baseName(path).replace(/\.docx$/i, ''))); } catch (e) { return Notify.push({ app: 'TriWrite', title: 'Could not save as Word', body: e.message }); }
        } else await API.write(path, '<!--tridoc 1-->\n' + page.innerHTML);
        dirty = false; upd(true); Bus.emit('fs:changed', parentPath(path)); Settings.addRecent(path);
      }
      async function openDoc() { const p = await filePicker({ host: win.body, start: `/Users/${me()}/Documents`, filter: ['tridoc', 'docx'] }); if (p) load(p); }
      const fullHTML = () => `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(path ? baseName(path) : 'Document')}</title><style>body{font-family:Inter,Segoe UI,sans-serif;max-width:780px;margin:40px auto;line-height:1.6;color:#222}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:6px 10px}blockquote{border-left:4px solid #ff8a3d;margin:0;padding:4px 14px;color:#555}pre{background:#f3f5fb;padding:10px;border-radius:6px}</style></head><body>${page.innerHTML}</body></html>`;
      async function exportAs(kind) {
        const base = (path ? baseName(path) : 'Document').replace(/\.tridoc$/i, '');
        const out = await TriNew.uniquePath(path ? parentPath(path) : `/Users/${me()}/Documents`, base + '.' + kind);
        await API.write(out, kind === 'html' ? fullHTML() : page.innerText); Bus.emit('fs:changed', parentPath(out));
        Notify.push({ app: 'TriWrite', title: 'Exported', body: baseName(out) + ' is next to your document.', silent: true });
      }
      function printDoc() { if (window.TriPrint && TriPrint.preview) return TriPrint.preview(page.innerHTML, path ? baseName(path) : 'Document'); printDocOld(); }
      function printDocOld() { const f = h('iframe', { style: { position: 'fixed', width: 0, height: 0, border: 0 } }); document.body.append(f); f.contentDocument.write(fullHTML()); f.contentDocument.close(); setTimeout(() => { f.contentWindow.print(); setTimeout(() => f.remove(), 1000); }, 300); }
      win.onclose = () => !dirty || confirm('Close without saving your document?');
      if (args.path) load(args.path); else { page.innerHTML = '<h1>Untitled document</h1><p><br></p>'; upd(true); }
      setTimeout(() => page.focus(), 100);
    }
  });

  // ======================================================================
  // TriGrid — simple spreadsheets saved as .csv (Excel opens them too)
  // ======================================================================
  const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const colIndex = s => s.toUpperCase().split('').reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  function parseCSV(t, sep) {
    sep = sep || (t.split('\n')[0].split('\t').length > t.split('\n')[0].split(',').length ? '\t' : ',');
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return { rows, sep };
  }
  const toCSV = (rows, sep) => rows.map(r => r.map(c => /[",\n\t]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c).join(sep)).join('\n') + '\n';
  Apps.register('grid', {
    name: 'TriGrid', keywords: 'spreadsheet csv excel table grid sheet sum', width: 1040, height: 660,
    icon: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="tgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4fd18b"/><stop offset="1" stop-color="#1a8a4e"/></linearGradient></defs><rect x="6" y="5" width="36" height="38" rx="7" fill="url(#tgg)"/><path d="M12 15h24M12 22h24M12 29h24M12 36h24M20 12v27M28 12v27" stroke="#fff" stroke-width="2" opacity=".85"/><rect x="12" y="12" width="24" height="6" rx="1.5" fill="#fff" opacity=".35"/></svg>`,
    launch(win, args) {
      let path = args.path || null, dirty = false, sep = ',', data = [], cur = { r: 0, c: 0 };
      const ROWS = () => Math.max(40, data.length + 10), COLS = () => Math.max(12, ...data.map(r => r.length), 0) + 2;
      const get = (r, c) => (data[r] && data[r][c]) || '';
      const set = (r, c, v) => { while (data.length <= r) data.push([]); while (data[r].length <= c) data[r].push(''); data[r][c] = v; dirty = true; };
      // formulas: =SUM(A1:B3), =AVERAGE, =MIN, =MAX, =COUNT, plus + - * / ( ) and cell references
      function val(r, c, seen = new Set()) {
        const raw = get(r, c); if (!raw.startsWith('=')) { const n = Number(raw.replace(/,/g, '')); return raw.trim() !== '' && !isNaN(n) ? n : raw; }
        const key = r + ':' + c; if (seen.has(key)) return '#LOOP'; seen.add(key);
        const num = (rr, cc) => { const v = val(rr, cc, new Set(seen)); return typeof v === 'number' ? v : 0; };
        const range = (a, b) => { const m1 = /^([A-Z]+)(\d+)$/i.exec(a), m2 = /^([A-Z]+)(\d+)$/i.exec(b); const out = []; const r1 = Math.min(+m1[2], +m2[2]) - 1, r2 = Math.max(+m1[2], +m2[2]) - 1, c1 = Math.min(colIndex(m1[1]), colIndex(m2[1])), c2 = Math.max(colIndex(m1[1]), colIndex(m2[1])); for (let i = r1; i <= r2; i++) for (let j = c1; j <= c2; j++) { const v = val(i, j, new Set(seen)); if (typeof v === 'number') out.push(v); } return out; };
        try {
          let ex = raw.slice(1).toUpperCase();
          ex = ex.replace(/(SUM|AVERAGE|AVG|MIN|MAX|COUNT)\(([A-Z]+\d+):([A-Z]+\d+)\)/g, (_, f, a, b) => { const l = range(a, b); const r = { SUM: l.reduce((s, x) => s + x, 0), AVERAGE: l.length ? l.reduce((s, x) => s + x, 0) / l.length : 0, AVG: l.length ? l.reduce((s, x) => s + x, 0) / l.length : 0, MIN: l.length ? Math.min(...l) : 0, MAX: l.length ? Math.max(...l) : 0, COUNT: l.length }[f]; return '(' + r + ')'; });
          ex = ex.replace(/\b([A-Z]+)(\d+)\b/g, (_, a, n) => '(' + num(+n - 1, colIndex(a)) + ')');
          if (!/^[\d\s+\-*/().,eE]*$/.test(ex)) return '#ERROR';
          const v = Function('"use strict";return (' + ex + ')')(); return typeof v === 'number' && isFinite(v) ? Math.round(v * 1e10) / 1e10 : '#ERROR';
        } catch { return '#ERROR'; }
      }
      const fx = h('input', { class: 'input', style: { flex: 1, fontFamily: 'Consolas, monospace' }, placeholder: 'Type a value or a formula like =SUM(B2:B10)' });
      const ref = h('div', { class: 'input', style: { width: '64px', textAlign: 'center', display: 'grid', placeItems: 'center' } });
      const table = h('table', { class: 'tg' }); const scroller = h('div', { style: { flex: 1, overflow: 'auto', background: 'var(--win-content)' } }, table);
      // 3.0: Excel workbooks stay workbooks — every sheet is kept, and you can switch sheets here
      let book = null, sheet = null, fromExcel = false;
      const sheetSel = h('select', { class: 'select', style: { display: 'none', maxWidth: '160px' }, title: 'Sheet', onchange: async () => { await stash(); sheet = sheetSel.value; data = TriOfficeIO.sheetRows(await TriOfficeIO.lib.xlsx(), book.Sheets[sheet]); cur = { r: 0, c: 0 }; draw(); } });
      async function stash() { if (book && sheet) { const X = await TriOfficeIO.lib.xlsx(); book.Sheets[sheet] = TriOfficeIO.rowsToSheet(X, data, book.Sheets[sheet]); } }
      const showSheets = () => { sheetSel.innerHTML = ''; if (!book || book.SheetNames.length < 2) { sheetSel.style.display = 'none'; return; } sheetSel.style.display = ''; book.SheetNames.forEach(n => sheetSel.append(h('option', { value: n, text: '📄 ' + n, selected: n === sheet }))); };
      const status = h('div', { class: 'status-bar' });
      win.body.append(h('div', { class: 'toolbar', style: { gap: '6px' } },
        h('button', { class: 'tbb', html: I.U.save + 'Save', onclick: () => save() }), h('button', { class: 'tbb', html: I.U.more, onclick: e => menu(e.clientX, e.clientY + 10, [{ label: 'Open…', icon: I.U.open, run: openFile }, { label: 'Save as…', icon: I.U.save, run: () => save(true) }, { label: 'Save as Excel (.xlsx)…', icon: I.U.save, run: () => save('xlsx') }, '-', { label: 'Insert row above', icon: I.U.plus, run: () => { data.splice(cur.r, 0, []); dirty = true; draw(); } }, { label: 'Delete row', icon: I.U.trash, run: () => { data.splice(cur.r, 1); dirty = true; draw(); } }, { label: 'Sort rows by this column (A→Z)', icon: I.U.sort, run: () => sortBy(false) }, { label: 'Sort rows by this column (Z→A)', icon: I.U.sort, run: () => sortBy(true) }, '-', { label: 'Chart this column…', icon: I.U.chart || I.U.sort, run: () => chart() }]) }),
        h('div', { class: 'sep' }), sheetSel, ref, fx), scroller, status);
      function sortBy(desc) { const head = data.slice(0, 1), body = data.slice(1).filter(r => r.some(x => x)); body.sort((a, b) => { const x = a[cur.c] || '', y = b[cur.c] || ''; const nx = Number(x), ny = Number(y); const r = !isNaN(nx) && !isNaN(ny) && x !== '' && y !== '' ? nx - ny : x.localeCompare(y); return desc ? -r : r; }); data = [...head, ...body]; dirty = true; draw(); }
      function show(r, c) { const v = val(r, c); return typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: 6 }) : v; }
      function draw() {
        table.innerHTML = ''; const nc = COLS(), nr = ROWS();
        table.append(h('tr', {}, h('th', { class: 'corner' }), ...Array.from({ length: nc }, (_, c) => h('th', { text: colName(c) }))));
        for (let r = 0; r < nr; r++) {
          const tr = h('tr', {}, h('th', { text: r + 1 }));
          for (let c = 0; c < nc; c++) { const v = show(r, c); tr.append(h('td', { 'data-r': r, 'data-c': c, text: v, class: (typeof val(r, c) === 'number' ? 'num' : '') + (r === cur.r && c === cur.c ? ' on' : '') + (r === 0 && get(r, c) ? ' head' : '') })); }
          table.append(tr);
        }
        pick(cur.r, cur.c, true); title();
      }
      function title() { Tri.WM.setTitle(win, (dirty ? '● ' : '') + (path ? baseName(path) : 'New spreadsheet') + ' — TriGrid'); }
      function cell(r, c) { return table.querySelector(`td[data-r="${r}"][data-c="${c}"]`); }
      function pick(r, c, noScroll) {
        const old = cell(cur.r, cur.c); if (old) old.classList.remove('on');
        cur = { r: Math.max(0, r), c: Math.max(0, c) }; if (cur.r >= ROWS() - 2 || cur.c >= COLS() - 1) return draw();
        const td = cell(cur.r, cur.c); if (td) { td.classList.add('on'); if (!noScroll) td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
        ref.textContent = colName(cur.c) + (cur.r + 1); fx.value = get(cur.r, cur.c);
        const nums = data.flatMap((row, i) => row.map((_, j) => val(i, j))).filter(v => typeof v === 'number');
        status.textContent = `${path || 'Not saved yet'}   ·   Sum of all numbers: ${nums.reduce((s, x) => s + x, 0).toLocaleString()}   ·   Tip: start with = for a formula (SUM, AVERAGE, MIN, MAX, COUNT)`;
      }
      function commit(v) { set(cur.r, cur.c, v); draw(); }
      function edit(initial) {
        const td = cell(cur.r, cur.c); if (!td) return;
        const inp = h('input', { class: 'tg-edit', value: initial != null ? initial : get(cur.r, cur.c) }); td.textContent = ''; td.append(inp); inp.focus();
        if (initial == null) inp.select(); else inp.setSelectionRange(inp.value.length, inp.value.length);
        let done = false; const fin = (move) => { if (done) return; done = true; commit(inp.value); if (move) { pick(cur.r + move[0], cur.c + move[1]); scroller.focus({ preventScroll: true }); } };
        inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin([1, 0]); else if (e.key === 'Tab') { e.preventDefault(); fin([0, e.shiftKey ? -1 : 1]); } else if (e.key === 'Escape') { done = true; draw(); scroller.focus({ preventScroll: true }); } else if (e.ctrlKey && e.key === 's') { e.preventDefault(); fin(); save(e.shiftKey); } };
        inp.onblur = () => fin();
      }
      table.addEventListener('mousedown', e => { const td = e.target.closest('td'); if (td && !td.querySelector('input')) { pick(+td.dataset.r, +td.dataset.c); } });
      table.addEventListener('dblclick', e => { if (e.target.closest('td')) edit(); });
      fx.addEventListener('keydown', e => { if (e.key === 'Enter') { commit(fx.value); pick(cur.r + 1, cur.c); scroller.focus(); } });
      scroller.tabIndex = 0;
      scroller.addEventListener('keydown', e => {
        if (e.target !== scroller) return;
        const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0], Tab: [0, e.shiftKey ? -1 : 1] }[e.key];
        if (mv) { e.preventDefault(); pick(cur.r + mv[0], cur.c + mv[1]); return; }
        if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(e.shiftKey); return; }
        if (e.ctrlKey && e.key === 'c') { navigator.clipboard.writeText(get(cur.r, cur.c)).catch(() => {}); return; }
        if (e.ctrlKey && e.key === 'v') { navigator.clipboard.readText().then(t => { const p = parseCSV(t, '\t').rows; p.forEach((row, i) => row.forEach((v, j) => set(cur.r + i, cur.c + j, v))); draw(); }).catch(() => {}); return; }
        if (e.key === 'Delete' || e.key === 'Backspace') { commit(''); return; }
        if (e.key === 'F2') { e.preventDefault(); edit(); return; }
        if (e.key.length === 1 && !e.ctrlKey && !e.altKey) { e.preventDefault(); edit(e.key); }
      });
      // 3.2: a bar, line or pie chart of the column you're in (labels from column A, the title from row 1)
      function chart() {
        const c = cur.c, lc = c === 0 ? null : 0; const rows = []; for (let r = 1; r < data.length; r++) { const v = val(r, c); if (String(get(r, c)).startsWith('=') && lc !== null && !get(r, lc)) continue;   /* a total row */ if (typeof v === 'number') rows.push([lc === null ? String(r) : String(get(r, lc) || r), v]); }
        if (!rows.length) return Notify.push({ app: 'TriGrid', title: 'No numbers to chart', body: 'Click a cell in a column of numbers first.' });
        const name = get(0, c) || colName(c); const kind = Tri.h('select', { class: 'select' }, [['bar', 'Bars'], ['line', 'Line'], ['pie', 'Pie']].map(([v, t]) => Tri.h('option', { value: v, text: t })));
        const cv = Tri.h('canvas', { width: 640, height: 360, style: { width: '640px', maxWidth: '100%', background: '#fff', borderRadius: '8px' } });
        const COLORS = ['#ff8a3d', '#3d9bff', '#46a758', '#a56bff', '#e5484d', '#ffc53d', '#14b8a6', '#ec4899'];
        const paint = () => { const x = cv.getContext('2d'); x.clearRect(0, 0, 640, 360); x.fillStyle = '#fff'; x.fillRect(0, 0, 640, 360); x.fillStyle = '#222'; x.font = '600 16px Inter, sans-serif'; x.fillText(name, 20, 28); x.font = '12px Inter, sans-serif';
          const max = Math.max(...rows.map(r => r[1]), 0), min = Math.min(...rows.map(r => r[1]), 0); const L = 60, R = 620, T = 50, B = 320, span = (max - min) || 1, y = v => B - (v - min) / span * (B - T);
          if (kind.value === 'pie') { const tot = rows.reduce((s, r) => s + Math.max(0, r[1]), 0) || 1; let a = -Math.PI / 2; rows.forEach((r, i) => { const d = Math.max(0, r[1]) / tot * Math.PI * 2; x.beginPath(); x.moveTo(230, 190); x.arc(230, 190, 125, a, a + d); x.fillStyle = COLORS[i % COLORS.length]; x.fill(); a += d; x.fillRect(400, 60 + i * 20, 12, 12); x.fillStyle = '#222'; x.fillText(`${r[0]} (${Math.round(Math.max(0, r[1]) / tot * 100)}%)`, 418, 70 + i * 20); }); return; }
          x.strokeStyle = '#ccc'; x.beginPath(); x.moveTo(L, T); x.lineTo(L, B); x.lineTo(R, B); x.stroke(); x.fillStyle = '#555'; x.fillText(String(Math.round(max * 100) / 100), 8, T + 4); x.fillText(String(Math.round(min * 100) / 100), 8, B);
          const w = (R - L) / rows.length;
          if (kind.value === 'bar') rows.forEach((r, i) => { x.fillStyle = COLORS[0]; const top = y(Math.max(0, r[1])), bot = y(Math.min(0, r[1])); x.fillRect(L + i * w + w * .15, top, w * .7, Math.max(1, bot - top)); });
          else { x.strokeStyle = COLORS[1]; x.lineWidth = 2.5; x.beginPath(); rows.forEach((r, i) => { const px = L + i * w + w / 2; i ? x.lineTo(px, y(r[1])) : x.moveTo(px, y(r[1])); }); x.stroke(); rows.forEach((r, i) => { x.fillStyle = COLORS[1]; x.beginPath(); x.arc(L + i * w + w / 2, y(r[1]), 3.5, 0, 7); x.fill(); }); }
          x.fillStyle = '#444'; rows.forEach((r, i) => { if (rows.length <= 16 || i % Math.ceil(rows.length / 16) === 0) { x.save(); x.translate(L + i * w + w / 2, B + 12); x.rotate(rows.length > 8 ? .5 : 0); x.fillText(String(r[0]).slice(0, 12), -10, 0); x.restore(); } }); };
        kind.onchange = paint; paint();
        Tri.dialog({ title: 'Chart: ' + name, host: win.body, body: Tri.h('div', {}, Tri.h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '10px' } }, Tri.h('span', { class: 'small', text: 'Type' }), kind, Tri.h('button', { class: 'btn', text: 'Save as picture', onclick: () => cv.toBlob(async b => { const out = joinPath(path ? parentPath(path) : `/Users/${me()}/Pictures`, (name || 'Chart').replace(/[\\/:*?"<>|]/g, '') + ' chart.png'); await API.write(out, b); Bus.emit('fs:changed', parentPath(out)); Notify.push({ app: 'TriGrid', title: 'Saved ' + baseName(out), silent: true }); }) })), cv), buttons: [{ label: 'Close', value: true, primary: true }] });
      }
      async function load(p) { try {
          if (/\.(xlsx|xls|ods)$/i.test(p)) { const X = await TriOfficeIO.lib.xlsx(); book = await TriOfficeIO.readBook(p); sheet = book.SheetNames[0]; data = TriOfficeIO.sheetRows(X, book.Sheets[sheet]); fromExcel = true; }
          else { const t = await API.readText(p); const r = parseCSV(t, ext(p) === 'tsv' ? '\t' : null); data = r.rows; sep = r.sep; book = null; sheet = null; fromExcel = false; }
          path = p; dirty = false; showSheets(); draw(); } catch (e) { Notify.push({ title: 'Can\'t open', body: e.message }); } }
      async function save(as) {
        if (!path || as) { const n = await promptBox('Save spreadsheet', path ? baseName(path) : (as === 'xlsx' ? 'Spreadsheet.xlsx' : 'Spreadsheet.csv'), win.body, 'End the name with .xlsx for an Excel workbook, or .csv for a simple table:'); if (!n) return; path = joinPath(path ? parentPath(path) : `/Users/${me()}/Documents`, /\.(csv|tsv|xlsx|ods)$/i.test(n) ? n : n + (as === 'xlsx' ? '.xlsx' : '.csv')); }
        while (data.length && !data[data.length - 1].some(x => x)) data.pop();
        if (/\.(xlsx|xls|ods)$/i.test(path)) {
          const X = await TriOfficeIO.lib.xlsx(); if (!book) { book = X.utils.book_new(); sheet = 'Sheet1'; book.SheetNames.push(sheet); book.Sheets[sheet] = {}; }
          await stash(); if (fromExcel && !as) { const kept = await TriOfficeIO.keepOriginal(path); if (kept) Notify.push({ app: 'TriGrid', title: 'Kept the original Excel file', body: baseName(kept) + ' — in case it had charts or Excel-only features TriGrid doesn\'t show.', silent: true, timeout: 7000 }); }
          try { await TriOfficeIO.writeBook(path, book); } catch (e) { return Notify.push({ app: 'TriGrid', title: 'Could not save the workbook', body: e.message }); }
        } else await API.write(path, toCSV(data.map(r => { const x = [...r]; while (x.length && !x[x.length - 1]) x.pop(); return x; }), sep));
        dirty = false; title(); pick(cur.r, cur.c, true); Bus.emit('fs:changed', parentPath(path)); Settings.addRecent(path); showSheets();
        Notify.push({ app: 'TriGrid', title: 'Saved', body: baseName(path) + (/\.csv$/i.test(path) ? ' — Excel can open it too.' : ''), silent: true, timeout: 2500 });
      }
      async function openFile() { const p = await filePicker({ host: win.body, start: `/Users/${me()}/Documents`, filter: ['csv', 'tsv', 'xlsx', 'xls', 'ods'] }); if (p) load(p); }
      win.onclose = () => !dirty || confirm('Close without saving your spreadsheet?');
      if (args.path) load(args.path); else { data = [['Item', 'Amount'], ['', '']]; draw(); }
      setTimeout(() => scroller.focus(), 100);
    }
  });
})();
