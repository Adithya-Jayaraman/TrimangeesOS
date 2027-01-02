// TrimangeesOS Max 2.6 — desktops and windows, Files tabs / dual pane / batch rename / Open with / tags / versions / previews,
// jump lists, drag onto the taskbar, snap assist, keys and gestures from the PC, and the screen recorder.
(function () {
  const { $, $$, h, esc, fmtSize, fmtDate, ext, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, WM, Apps, openFile, promptBox, confirmBox, dialog } = Tri;
  const I = Icons; const me = () => Settings.user;
  const api = (u, b) => b === undefined ? fetch(u, { cache: 'no-store' }).then(r => r.json()) : fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
  window.TriAPI29 = api;

  const css = h('style', { text: `
  .window .tb-extra .ftabs { display: flex; align-items: flex-end; gap: 2px; height: 100%; padding-top: 6px; min-width: 0; overflow: hidden; }
  .ftab { display: flex; align-items: center; gap: 7px; height: 30px; max-width: 210px; min-width: 90px; padding: 0 6px 0 10px; border-radius: 8px 8px 0 0; font-size: 12.5px; color: var(--text-2); cursor: default; position: relative; }
  .ftab:hover { background: var(--panel-2); } .ftab.on { background: var(--win, var(--panel-solid)); color: var(--text); box-shadow: 0 -1px 0 var(--border) inset; }
  .ftab svg { width: 15px; height: 15px; flex: none; } .ftab span { flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ftab .x { width: 20px; height: 20px; border: 0; background: none; color: inherit; border-radius: 4px; display: grid; place-items: center; opacity: .6; padding: 0; } .ftab .x:hover { background: var(--panel-3); opacity: 1; } .ftab .x svg { width: 11px; height: 11px; }
  .ftab.drag-l::before, .ftab.drag-r::after { content: ''; position: absolute; top: 6px; bottom: 6px; width: 2px; background: var(--accent); } .ftab.drag-l::before { left: -2px; } .ftab.drag-r::after { right: -2px; }
  .ftab-add { width: 28px; height: 28px; margin-bottom: 1px; border: 0; background: none; color: var(--text-2); border-radius: 6px; display: grid; place-items: center; flex: none; } .ftab-add:hover { background: var(--panel-3); } .ftab-add svg { width: 15px; height: 15px; } .ftab-add.on { color: var(--accent); }
  .files-tabbed > .ftab-area { flex: 1; display: flex; min-height: 0; } .ftab-page { flex: 1; display: flex; min-width: 0; min-height: 0; } .ftab-page.hide { display: none; }
  .fpane { flex: 1; display: flex; flex-direction: column; min-width: 0; min-height: 0; outline: none; position: relative; }
  .ftab-page.fdual .fpane + .fpane { border-left: 2px solid var(--border); } .ftab-page.fdual .fpane.act::after { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 2px; background: var(--accent); z-index: 3; }
  .ftab-page.fdual .fpane .sidenav { width: 150px; } .ftab-page.fdual .fpane .xprev { display: none !important; }
  .ftags { display: inline-flex; gap: 3px; margin-left: 6px; vertical-align: middle; } .ftags i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; box-shadow: 0 0 0 1px rgba(0,0,0,.25); }
  .fitem .ftags { position: absolute; top: 6px; right: 6px; margin: 0; } .fitem { position: relative; }
  .navtag { display: flex; align-items: center; gap: 10px; } .navtag i { width: 10px; height: 10px; border-radius: 50%; flex: none; margin: 0 3px; }
  .br-grid { display: grid; grid-template-columns: 130px 1fr; gap: 8px 10px; align-items: center; margin: 8px 0 12px; } .br-list { max-height: 260px; overflow: auto; border: 1px solid var(--border); border-radius: 8px; font-size: 12.5px; }
  .br-list div { display: grid; grid-template-columns: 1fr 24px 1fr; gap: 6px; padding: 5px 10px; border-bottom: 1px solid var(--border); } .br-list div:last-child { border: 0; } .br-list .bad { color: #ff7b72; } .br-list .same { opacity: .5; }
  .ow-list { max-height: 330px; overflow: auto; display: flex; flex-direction: column; gap: 2px; margin: 10px 0; } .ow-row { display: flex; align-items: center; gap: 12px; padding: 7px 10px; border-radius: 6px; cursor: default; } .ow-row:hover { background: var(--panel-2); } .ow-row.on { background: var(--accent-soft); } .ow-row svg, .ow-row img { width: 26px; height: 26px; }
  .vh-row { display: flex; align-items: center; gap: 10px; padding: 8px 4px; border-bottom: 1px solid var(--border); } .vh-row b { flex: 1; font-weight: 500; }
  .fs-filters { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 14px 0; } .fs-filters button { height: 26px; padding: 0 10px; border-radius: 13px; border: 1px solid var(--border-2); background: var(--panel-2); color: var(--text-2); font: inherit; font-size: 12px; } .fs-filters button.on { background: var(--accent); border-color: var(--accent); color: #fff; }
  .fs-hit { margin: 0 8px; } .fs-hit small mark { background: rgba(255,200,60,.35); color: inherit; border-radius: 2px; padding: 0 1px; }
  .xp-md { overflow: auto; font-size: 12.5px; line-height: 1.5; padding: 4px 2px; max-height: 100%; } .xp-md h1, .xp-md h2, .xp-md h3 { margin: .5em 0 .3em; font-size: 1.15em; } .xp-md code { background: rgba(127,127,127,.18); padding: 0 3px; border-radius: 3px; } .xp-md pre { background: rgba(0,0,0,.25); padding: 6px; border-radius: 6px; overflow: auto; } .xp-md img { max-width: 100%; }
  .xp-code { font: 11.5px/1.45 'Cascadia Code', Consolas, monospace; overflow: auto; margin: 0; counter-reset: ln; white-space: pre; max-height: 100%; } .xp-code span { display: block; } .xp-code span::before { counter-increment: ln; content: counter(ln); display: inline-block; width: 30px; margin-right: 10px; text-align: right; opacity: .35; }
  .xp-table { border-collapse: collapse; font-size: 11.5px; } .xp-table td { border: 1px solid var(--border); padding: 2px 6px; white-space: nowrap; max-width: 160px; overflow: hidden; text-overflow: ellipsis; } .xp-table tr:first-child td { font-weight: 600; background: var(--panel-2); }
  .xp-font { font-size: 22px; line-height: 1.35; padding: 8px; word-break: break-word; }
  #tri-osd { position: fixed; left: 50%; bottom: 74px; transform: translateX(-50%); z-index: 99990; background: var(--panel-solid); border: 1px solid var(--border-2); border-radius: 12px; box-shadow: var(--shadow); padding: 12px 16px; display: flex; align-items: center; gap: 14px; min-width: 240px; transition: opacity .2s; pointer-events: none; }
  #tri-osd svg { width: 22px; height: 22px; flex: none; } #tri-osd .bar { flex: 1; height: 4px; border-radius: 2px; background: var(--panel-3); overflow: hidden; } #tri-osd .bar i { display: block; height: 100%; background: var(--accent); } #tri-osd b { width: 34px; text-align: right; font-size: 13px; }
  .snap-assist { position: fixed; z-index: 70000; background: rgba(15,18,28,.62); backdrop-filter: blur(18px); border-radius: 10px; border: 1px solid rgba(255,255,255,.15); display: flex; flex-wrap: wrap; align-content: flex-start; gap: 14px; padding: 18px; overflow: auto; animation: pop .15s; }
  .snap-assist .sa-card { width: 220px; cursor: default; border-radius: 8px; padding: 6px; color: #fff; } .snap-assist .sa-card:hover { background: rgba(255,255,255,.12); }
  .snap-assist .sa-card .tt { display: flex; gap: 7px; align-items: center; font-size: 12.5px; margin-bottom: 6px; white-space: nowrap; overflow: hidden; } .snap-assist .sa-card .tt svg { width: 16px; height: 16px; flex: none; }
  .snap-assist .sa-card .nat, .snap-assist .thumb-box { width: 208px; height: 130px; border-radius: 6px; overflow: hidden; background: rgba(0,0,0,.3); display: grid; place-items: center; position: relative; }
  .snap-assist .thumb-box > * { position: absolute; left: 0; top: 0; transform-origin: 0 0; pointer-events: none; }
  .snap-assist .sa-head { width: 100%; color: rgba(255,255,255,.75); font-size: 13px; }
  #desk-toast { position: fixed; left: 50%; top: 40%; transform: translate(-50%, -50%); z-index: 99990; background: var(--panel-solid); border: 1px solid var(--border-2); border-radius: 14px; padding: 16px 26px; font-size: 18px; font-weight: 600; box-shadow: var(--shadow); pointer-events: none; transition: opacity .25s; }
  #rec-bar { display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 6px 0 10px; border-radius: 17px; background: #c4372b; color: #fff; font-size: 12.5px; font-weight: 600; margin-right: 6px; } #rec-bar i { width: 9px; height: 9px; border-radius: 50%; background: #fff; animation: recblink 1s infinite; } #rec-bar.paused i { animation: none; opacity: .5; }
  #rec-bar button { height: 24px; border: 0; border-radius: 12px; background: rgba(255,255,255,.2); color: #fff; font: inherit; font-size: 12px; padding: 0 9px; } #rec-bar button:hover { background: rgba(255,255,255,.32); }
  @keyframes recblink { 50% { opacity: .2; } }
  .rec-area { position: fixed; inset: 0; z-index: 99995; cursor: crosshair; background: rgba(0,0,0,.35); } .rec-area .sel { position: absolute; border: 2px dashed #fff; background: rgba(255,255,255,.06); box-shadow: 0 0 0 9999px rgba(0,0,0,.35); } .rec-area .hint { position: absolute; left: 50%; top: 28px; transform: translateX(-50%); color: #fff; background: rgba(0,0,0,.6); padding: 8px 16px; border-radius: 18px; font-size: 13px; }
  .rec-count { position: fixed; inset: 0; z-index: 99996; display: grid; place-items: center; pointer-events: none; font-size: 140px; font-weight: 700; color: #fff; text-shadow: 0 6px 30px rgba(0,0,0,.6); }
  .tv-card .thumb.live { position: relative; overflow: hidden; } .tv-card .thumb.live .thumb-box { position: absolute; inset: 0; } .tv-card .thumb.live .thumb-box > * { position: absolute; left: 0; top: 0; transform-origin: 0 0; pointer-events: none; }
  .tv-desks .desk.dropping .dthumb { outline: 2px solid var(--accent); } .tv-desks .desk .dname { outline: none; border-radius: 4px; padding: 0 4px; } .tv-desks .desk .dname[contenteditable=true] { background: rgba(255,255,255,.15); }
  ` }); document.head.append(css);

  // ============================================================ helpers
  const tileIcon = (c1, c2, glyph) => `<svg viewBox="0 0 48 48"><defs><linearGradient id="ti${c1.slice(1)}${c2.slice(1)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="10" fill="url(#ti${c1.slice(1)}${c2.slice(1)})"/><text x="24" y="31.5" text-anchor="middle" font-size="20" font-family="Segoe UI Emoji, Noto Color Emoji, sans-serif">${glyph}</text></svg>`;
  window.TriTileIcon = tileIcon;
  const dateName = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`; };
  window.TriDateName = dateName;
  // a tiny Markdown → HTML (used by previews, TriLab and the Cloud Book reader)
  function md(src) {
    const e = s => esc(s);
    const inline = s => e(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*]+)\*/g, '$1<i>$2</i>').replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2">').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank">$1</a>');
    const out = []; let list = null, code = null;
    for (const raw of String(src).split('\n')) {
      if (code !== null) { if (/^```/.test(raw)) { out.push('<pre><code>' + e(code) + '</code></pre>'); code = null; } else code += (code ? '\n' : '') + raw; continue; }
      if (/^```/.test(raw)) { if (list) { out.push('</' + list + '>'); list = null; } code = ''; continue; }
      const m = raw.match(/^(#{1,6})\s+(.*)/), li = raw.match(/^\s*([-*+]|\d+\.)\s+(.*)/);
      if (li) { const t = /\d/.test(li[1]) ? 'ol' : 'ul'; if (list !== t) { if (list) out.push('</' + list + '>'); out.push('<' + t + '>'); list = t; } out.push('<li>' + inline(li[2]) + '</li>'); continue; }
      if (list) { out.push('</' + list + '>'); list = null; }
      if (m) out.push(`<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`);
      else if (/^>\s?/.test(raw)) out.push('<blockquote>' + inline(raw.replace(/^>\s?/, '')) + '</blockquote>');
      else if (/^(---|\*\*\*)\s*$/.test(raw)) out.push('<hr>');
      else if (raw.trim()) out.push('<p>' + inline(raw) + '</p>');
    }
    if (code !== null) out.push('<pre><code>' + e(code) + '</code></pre>'); if (list) out.push('</' + list + '>');
    return out.join('\n');
  }
  window.TriMarkdown = md;
  // libraries loaded only when needed
  const libs = {};
  const loadScript = src => libs[src] || (libs[src] = new Promise((res, rej) => { const s = h('script', { src }); s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.append(s); }));
  window.TriLib = {
    script: loadScript,
    css: href => { if (!document.querySelector(`link[href="${href}"]`)) document.head.append(h('link', { rel: 'stylesheet', href })); },
    pdf: async () => { if (libs.pdf) return libs.pdf; libs.pdf = import('/lib/pdfjs/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = '/lib/pdfjs/pdf.worker.min.mjs'; return m; }); return libs.pdf; },
    xlsx: async () => { await loadScript('/lib/office/xlsx.full.min.js'); return window.XLSX; },
    mammoth: async () => { await loadScript('/lib/office/mammoth.browser.min.js'); return window.mammoth; },
    leaflet: async () => { window.TriLib.css('/lib/leaflet/leaflet.css'); await loadScript('/lib/leaflet/leaflet.js'); return window.L; },
    three: async () => { const [T, S, O] = await Promise.all([import('/lib/three/three.module.min.js'), import('/lib/three/STLLoader.js'), import('/lib/three/OrbitControls.js')]); return { THREE: T, STLLoader: S.STLLoader, OrbitControls: O.OrbitControls }; }
  };
  const bytes = async p => (await fetch(API.url(p))).arrayBuffer();

  // ============================================================ tags (21)
  const TAG_DEFS = [['red', 'Red', '#e5484d'], ['orange', 'Orange', '#f76b15'], ['yellow', 'Yellow', '#ffc53d'], ['green', 'Green', '#46a758'], ['blue', 'Blue', '#0090ff'], ['purple', 'Purple', '#8e4ec6'], ['grey', 'Grey', '#8b8d98']];
  let TAGS = { names: {}, files: {} };
  const tagFile = () => `/Users/${me()}/.tri/tags.json`;
  const saveTags = Tri.debounce(() => API.writeJSON(tagFile(), TAGS).catch(() => {}), 300);
  async function loadTags() { TAGS = { names: {}, files: {}, ...(await API.readJSON(tagFile(), {})) }; Bus.emit('tags'); }
  function setTag(paths, t, on) { for (const p of paths) { const l = new Set(TAGS.files[p] || []); on ? l.add(t) : l.delete(t); if (l.size) TAGS.files[p] = [...l]; else delete TAGS.files[p]; } saveTags(); Bus.emit('tags'); }
  // keep tags when files are renamed or moved
  const wrapApi = () => {
    if (!window.API || API.__tags) return; API.__tags = true;
    const moveTag = (from, to) => { let ch = false; for (const k of Object.keys(TAGS.files)) { if (k === from || k.startsWith(from + '/')) { TAGS.files[to + k.slice(from.length)] = TAGS.files[k]; delete TAGS.files[k]; ch = true; } } if (ch) { saveTags(); } };
    const R = API.rename.bind(API), M = API.move.bind(API);
    API.rename = async (a, b) => { const r = await R(a, b); if (r && r.ok !== false) moveTag(a, b); return r; };
    API.move = async (a, dir) => { const r = await M(a, dir); if (r && r.ok !== false) moveTag(a, joinPath(dir, baseName(a))); return r; };
  };

  // ============================================================ TriFiles: what the Files app calls
  const TF = window.TriFiles = {
    tagsOf: p => TAGS.files[p] || [],
    tagColor: t => (TAG_DEFS.find(d => d[0] === t) || [, , '#888'])[2],
    tagName: t => TAGS.names[t] || (TAG_DEFS.find(d => d[0] === t) || [, t])[1],
    filesWithTag: t => Object.keys(TAGS.files).filter(p => TAGS.files[p].includes(t)).sort(),
    setTag,
    tagItems(paths, redraw) {
      return [...TAG_DEFS.map(([id, , c]) => ({ label: TF.tagName(id), icon: `<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="5" fill="${c}"/></svg>`, checked: paths.every(p => TF.tagsOf(p).includes(id)), run: () => { setTag(paths, id, !paths.every(p => TF.tagsOf(p).includes(id))); redraw && redraw(); } })), '-',
        { label: 'Remove all tags', icon: I.U.x, run: () => { for (const p of paths) delete TAGS.files[p]; saveTags(); Bus.emit('tags'); } }, { label: 'Rename tags…', icon: I.U.rename, run: renameTags }];
    },
    navTags(nav, onClick) {
      const used = TAG_DEFS.filter(([id]) => Object.values(TAGS.files).some(l => l.includes(id))); if (!used.length) return;
      nav.append(h('div', { class: 'navsep' }), h('div', { class: 'small muted', style: { padding: '4px 12px' }, text: 'Tags' }));
      for (const [id, , c] of used) nav.append(h('div', { class: 'navi navtag', html: `<i style="background:${c}"></i>${esc(TF.tagName(id))}`, onclick: () => onClick(id) }));
    },
    batchRename, openWithItems, chooseApp, versions: versionHistory, searchResults, preview
  };
  async function renameTags() {
    const body = h('div', {}, h('div', { class: 'muted small', text: 'Give the colours names, like "School" or "Robotics".' }), ...TAG_DEFS.map(([id, n, c]) => h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', marginTop: '8px' } }, h('i', { style: { width: '14px', height: '14px', borderRadius: '50%', background: c, flex: 'none' } }), h('input', { class: 'input', 'data-t': id, value: TF.tagName(id), style: { flex: 1 } }))));
    if (!(await dialog({ title: 'Tag names', body, buttons: [{ label: 'Save', primary: true, value: true }, { label: 'Cancel', value: false }] }))) return;
    body.querySelectorAll('input[data-t]').forEach(i => { const v = i.value.trim(); const def = TAG_DEFS.find(d => d[0] === i.getAttribute('data-t'))[1]; if (v && v !== def) TAGS.names[i.getAttribute('data-t')] = v; else delete TAGS.names[i.getAttribute('data-t')]; });
    saveTags(); Bus.emit('tags');
  }

  // ============================================================ batch rename (20)
  let lastBatch = null;
  async function batchRename(paths, host, done) {
    paths = paths.slice().sort((a, b) => baseName(a).localeCompare(baseName(b), undefined, { numeric: true }));
    const mode = h('select', { class: 'select' }, [['number', 'Same name, numbered'], ['replace', 'Find and replace'], ['add', 'Add text before / after'], ['case', 'Change capitals'], ['date', 'Add the date it was changed']].map(([v, l]) => h('option', { value: v, text: l })));
    const a = h('input', { class: 'input', value: 'Photo' }), b = h('input', { class: 'input', value: '1' });
    const la = h('span', { class: 'muted small' }), lb = h('span', { class: 'muted small' });
    const keepExt = h('input', { type: 'checkbox', checked: true });
    const list = h('div', { class: 'br-list' }); const info = h('div', { class: 'small muted', style: { marginTop: '6px' } });
    const stats = {}; await Promise.all(paths.map(async p => { try { stats[p] = await API.stat(p); } catch { stats[p] = {}; } }));
    const split = n => { const i = n.lastIndexOf('.'); return i > 0 ? [n.slice(0, i), n.slice(i)] : [n, '']; };
    function compute() {
      const m = mode.value; const pad = String(paths.length + (+b.value || 1) - 1).length;
      la.textContent = { number: 'New name', replace: 'Find', add: 'Before the name', case: 'Change to', date: 'Date format' }[m];
      lb.textContent = { number: 'Start at', replace: 'Replace with', add: 'After the name', case: '', date: '' }[m];
      b.style.display = ['case', 'date'].includes(m) ? 'none' : ''; lb.style.display = b.style.display;
      if (m === 'case' && !/^(lower|UPPER|Title)$/.test(a.value)) a.value = 'Title';
      if (m === 'date' && !/YYYY/.test(a.value)) a.value = 'YYYY-MM-DD ';
      return paths.map((p, i) => {
        const [base, ex] = split(baseName(p)); const E = keepExt.checked ? ex : ''; const B = keepExt.checked ? base : baseName(p); let n = B;
        if (m === 'number') n = `${a.value}${a.value ? ' ' : ''}(${String((+b.value || 1) + i).padStart(pad, '0')})`;
        if (m === 'replace' && a.value) n = B.split(a.value).join(b.value);
        if (m === 'add') n = a.value + B + b.value;
        if (m === 'case') n = a.value === 'lower' ? B.toLowerCase() : a.value === 'UPPER' ? B.toUpperCase() : B.toLowerCase().replace(/(^|[\s_-])(\p{L})/gu, (x, s, c) => s + c.toUpperCase());
        if (m === 'date') { const d = new Date(stats[p].mtime || Date.now()), P = x => String(x).padStart(2, '0'); n = a.value.replace('YYYY', d.getFullYear()).replace('MM', P(d.getMonth() + 1)).replace('DD', P(d.getDate())).replace('hh', P(d.getHours())).replace('mm', P(d.getMinutes())) + B; }
        return n + E;
      });
    }
    function draw() {
      const nn = compute(); list.innerHTML = ''; let bad = 0; const seen = new Map();
      nn.forEach((n, i) => { const k = parentPath(paths[i]) + '/' + n.toLowerCase(); seen.set(k, (seen.get(k) || 0) + 1); });
      nn.forEach((n, i) => { const k = parentPath(paths[i]) + '/' + n.toLowerCase(); const isBad = !n.trim() || /[\\/:*?"<>|]/.test(n) || seen.get(k) > 1; if (isBad) bad++;
        list.append(h('div', { class: isBad ? 'bad' : n === baseName(paths[i]) ? 'same' : '' }, h('span', { text: baseName(paths[i]) }), h('span', { text: '→' }), h('span', { text: n + (isBad ? '  (can\'t use this name)' : '') }))); });
      info.textContent = bad ? `${bad} name(s) clash or use characters that aren't allowed.` : `${paths.length} items will be renamed.`; ok.disabled = !!bad;
    }
    const grid = h('div', { class: 'br-grid' }, h('span', { class: 'muted small', text: 'How' }), mode, la, a, lb, b, h('span'), h('label', { class: 'small', style: { display: 'flex', gap: '6px', alignItems: 'center' } }, keepExt, 'Keep the file extensions (.jpg, .txt…)'));
    const body = h('div', { style: { width: '560px', maxWidth: '80vw' } }, grid, list, info);
    let ok; const back = h('div', { class: host ? 'dialog-back' : 'sys-dialog-back' });
    const close = () => back.remove();
    ok = h('button', { class: 'btn primary', text: 'Rename', onclick: async () => {
      const nn = compute(); const undo = []; close();
      // two steps, so names can swap without clashing
      const tmp = paths.map((p, i) => ({ p, t: joinPath(parentPath(p), '.~tri' + i + '~' + nn[i]), n: joinPath(parentPath(p), nn[i]) })).filter((x, i) => nn[i] !== baseName(paths[i]));
      for (const x of tmp) await API.rename(x.p, x.t);
      for (const x of tmp) { const r = await API.rename(x.t, x.n); if (r && r.ok === false) await API.rename(x.t, x.p); else undo.push([x.n, x.p]); }
      lastBatch = undo; done && done(); Bus.emit('fs:changed');
      Notify.push({ app: 'Files', icon: I.A.explorer(), title: `Renamed ${undo.length} item(s)`, silent: true, timeout: 8000, actions: [{ label: 'Undo', run: async () => { for (const [a2, b2] of lastBatch || []) await API.rename(a2, b2); lastBatch = null; done && done(); Bus.emit('fs:changed'); } }] });
    } });
    const d = h('div', { class: 'dialog' }, h('div', { class: 'dbody' }, h('h3', { text: `Rename ${paths.length} items` }), body), h('div', { class: 'dfoot' }, ok, h('button', { class: 'btn', text: 'Cancel', onclick: close })));
    back.append(d); (host || document.body).append(back);
    [mode, a, b, keepExt].forEach(x => x.addEventListener('input', draw)); mode.addEventListener('change', () => { a.value = { number: 'Photo', replace: '', add: '', case: 'Title', date: 'YYYY-MM-DD ' }[mode.value]; b.value = mode.value === 'number' ? '1' : ''; draw(); });
    back.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    draw(); a.focus();
  }

  // ============================================================ Open with (8) + default apps
  function openWithItems(p) {
    const e = ext(p); const all = Tri.fileApps.for(e); const def = Tri.appForFile(p);
    const items = all.map(x => ({ label: (x.label || Apps.get(x.app).name) + (def && def.key === x.key ? '  (default)' : ''), icon: Apps.icon(x.app), run: () => Tri.fileApps.run(x, p) }));
    if (window.TriNative && TriNative.iso && ['html', 'htm', 'pdf', 'svg', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'txt', 'json', 'mp4', 'webm', 'mp3'].includes(e)) items.push({ label: 'Google Chrome', icon: Apps.icon('chrome'), run: async () => { const r = await api('/api/fs/real?path=' + encodeURIComponent(p)); api('/api/native/run', { app: 'chrome', url: 'file://' + r.real }); } });
    if (window.TriNative && TriNative.iso && ['exe', 'msi', 'bat'].includes(e)) items.push({ label: 'Windows (Wine)', icon: I.U.apps, run: () => TriNative.runPath(p) });
    items.push('-', { label: 'Choose another app…', icon: I.U.apps, run: () => chooseApp(p) });
    return items;
  }
  async function chooseApp(p) {
    const e = ext(p); const reg = Tri.fileApps.for(e); const others = Apps.all().filter(a => !reg.some(r => r.app === a.id) && !a.installed);
    let pick = null; const always = h('input', { type: 'checkbox' });
    const row = (label, icon, val) => { const r = h('div', { class: 'ow-row', html: icon + `<span>${esc(label)}</span>` }); r.onclick = () => { pick = val; list.querySelectorAll('.ow-row').forEach(x => x.classList.toggle('on', x === r)); }; r.ondblclick = () => { pick = val; go(); }; return r; };
    const list = h('div', { class: 'ow-list' }, reg.length ? h('div', { class: 'small muted', text: 'Suggested' }) : null, ...reg.map(x => row(x.label || Apps.get(x.app).name, Apps.icon(x.app), x)), h('div', { class: 'small muted', style: { marginTop: '8px' }, text: 'Other apps' }), ...others.map(a => row(a.name, Apps.icon(a.id), { app: a.id, key: a.id, exts: [e] })));
    const body = h('div', { style: { width: '400px' } }, h('div', { class: 'muted small', text: `How do you want to open ${baseName(p)}?` }), list, e ? h('label', { class: 'small', style: { display: 'flex', gap: '8px', alignItems: 'center' } }, always, `Always use this app for .${e} files`) : null);
    const back = h('div', { class: 'sys-dialog-back' }); const close = () => back.remove();
    function go() {
      if (!pick) return; close();
      if (!reg.includes(pick)) { Tri.fileApps.add(pick.app, [e], { key: pick.key }); const x = { ...(Settings.get('extraFileApps') || {}) }; x[e] = [...new Set([...(x[e] || []), pick.app])]; Settings.set('extraFileApps', x); }
      if (always.checked) Settings.set('defaultApps', { ...(Settings.get('defaultApps') || {}), [e]: pick.key });
      Tri.fileApps.run(pick, p);
    }
    back.append(h('div', { class: 'dialog' }, h('div', { class: 'dbody' }, h('h3', { text: 'Open with' }), body), h('div', { class: 'dfoot' }, h('button', { class: 'btn primary', text: 'Open', onclick: go }), h('button', { class: 'btn', text: 'Cancel', onclick: close }))));
    document.body.append(back);
  }
  Bus.on('signedin', () => { const x = Settings.get('extraFileApps') || {}; for (const [e, apps] of Object.entries(x)) for (const a of apps) if (Apps.get(a)) Tri.fileApps.add(a, [e]); });
  // Settings → Default apps
  (window.TriSettingsPages = window.TriSettingsPages || []).push(['defaultapps', 'Default apps', I.U.apps, ({ main, title, sub, row, refresh }) => {
    title('Default apps'); sub('Which app opens each kind of file when you double-click it.');
    const exts = [...new Set(Tri.fileApps.list.flatMap(x => x.exts === '*' ? [] : x.exts))].sort();
    const d = Settings.get('defaultApps') || {};
    for (const e of exts) {
      const all = Tri.fileApps.for(e); if (all.length < 2) continue;
      const cur = Tri.appForFile('x.' + e);
      const s = h('select', { class: 'select' }, h('option', { value: '', text: 'Automatic' + (cur && !d[e] ? ' (' + (cur.label || Apps.get(cur.app).name) + ')' : '') }), all.map(x => h('option', { value: x.key, text: x.label || Apps.get(x.app).name, selected: d[e] === x.key })));
      s.onchange = () => { const n = { ...(Settings.get('defaultApps') || {}) }; if (s.value) n[e] = s.value; else delete n[e]; Settings.set('defaultApps', n); };
      main.append(row(I.fileIcon('x.' + e, false), '.' + e, (cur ? 'Now: ' + (cur.label || Apps.get(cur.app).name) : 'Now: built-in choice'), s));
    }
    main.append(h('button', { class: 'btn', style: { marginTop: '12px' }, text: 'Reset all to automatic', onclick: () => { Settings.set('defaultApps', {}); refresh(); } }));
  }]);

  // ============================================================ version history (23)
  async function versionHistory(p, host, done) {
    const list = await api('/api/v29/versions?path=' + encodeURIComponent(p)).catch(() => []);
    const body = h('div', { style: { width: '460px', maxHeight: '55vh', overflow: 'auto' } });
    if (!list.length) body.append(h('div', { class: 'muted', html: `No older versions of <b>${esc(baseName(p))}</b> yet.<br><br>TrimangeesOS keeps a copy every time you save over a file in your folders (at most one every 2 minutes, the last 20).` }));
    for (const v of list) body.append(h('div', { class: 'vh-row' }, h('span', { html: I.fileIcon(p, false), style: { width: '22px' } }), h('b', { text: new Date(v.t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) }), h('span', { class: 'muted small', text: fmtSize(v.size) }),
      h('button', { class: 'btn', text: 'Open', onclick: () => openFile(v.path) }),
      h('button', { class: 'btn primary', text: 'Restore', onclick: async () => { if (!(await confirmBox('Restore this version?', `The file will go back to how it was on ${new Date(v.t).toLocaleString()}. The current version is kept in the history, so you can undo this.`, host, 'Restore'))) return; const r = await api('/api/v29/versions', { path: p, id: v.id }); back.remove(); Notify.push({ app: 'Files', icon: I.A.explorer(), title: r.ok ? 'Restored' : 'Could not restore', body: baseName(p), silent: true }); done && done(); Bus.emit('fs:changed', parentPath(p)); } })));
    const back = h('div', { class: host ? 'dialog-back' : 'sys-dialog-back' });
    back.append(h('div', { class: 'dialog' }, h('div', { class: 'dbody' }, h('h3', { text: 'Version history — ' + baseName(p) }), body), h('div', { class: 'dfoot' }, h('button', { class: 'btn', text: 'Close', onclick: () => back.remove() }))));
    (host || document.body).append(back);
  }

  // ============================================================ search in Files: names + inside files + filters (14)
  const KINDS = { docs: /\.(txt|md|tridoc|docx?|pdf|odt|rtf|csv|xlsx?|pptx?|trigrid|html?)$/i, pics: /\.(png|jpe?g|gif|webp|bmp|svg|heic)$/i, music: /\.(mp3|wav|ogg|m4a|flac|opus|aac)$/i, videos: /\.(mp4|webm|mkv|mov|avi)$/i, code: /\.(js|ts|py|c|cpp|h|ino|java|css|json|sh|rs|go|lua)$/i };
  function searchResults(main, { q, where, names, inside, go, openFile: of }) {
    let kind = 'all', when = 'any'; const stats = {};
    const mark = (t, s) => { const i = t.toLowerCase().indexOf(s.toLowerCase()); return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + s.length)) + '</mark>' + esc(t.slice(i + s.length)); };
    async function draw() {
      main.innerHTML = '';
      const f = h('div', { class: 'fs-filters' }, ...[['all', 'All'], ['folders', 'Folders'], ['docs', 'Documents'], ['pics', 'Pictures'], ['music', 'Music'], ['videos', 'Videos'], ['code', 'Code']].map(([k, l]) => h('button', { class: kind === k ? 'on' : '', text: l, onclick: () => { kind = k; draw(); } })),
        h('span', { style: { width: '12px' } }), ...[['any', 'Any time'], ['today', 'Today'], ['week', 'This week'], ['month', 'This month']].map(([k, l]) => h('button', { class: when === k ? 'on' : '', text: l, onclick: async () => { when = k; if (k !== 'any') await loadStats(); draw(); } })));
      main.append(f);
      const lim = { any: 0, today: (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return +d; })(), week: Date.now() - 7 * 864e5, month: Date.now() - 30 * 864e5 }[when];
      const ok = r => (kind === 'all' || (kind === 'folders' ? r.dir : !r.dir && KINDS[kind] && KINDS[kind].test(r.name))) && (!lim || (stats[r.path] && stats[r.path].mtime >= lim));
      const N = names.filter(ok), G = inside.filter(r => ok({ ...r, dir: false }) && !N.some(n => n.path === r.path));
      main.append(h('div', { class: 'sec-title', style: { padding: '12px 14px 4px' }, text: `${N.length + G.length} result(s) for "${q}" in ${where}` }));
      if (!N.length && !G.length) main.append(h('div', { class: 'empty', text: 'Nothing found. Try fewer words, or another filter.' }));
      if (N.length && G.length) main.append(h('div', { class: 'small muted', style: { padding: '4px 16px' }, text: 'Names' }));
      N.forEach(r => main.append(h('div', { class: 'sitem fs-hit', html: I.fileIcon(r.name, r.dir) + `<div><b>${mark(r.name, q)}</b><small>${esc(r.path)}</small></div>`, onclick: () => r.dir ? go(r.path) : of(r.path), oncontextmenu: e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Open', icon: I.U.open, run: () => r.dir ? go(r.path) : of(r.path) }, { label: 'Open file location', icon: I.A.explorer(), run: () => go(parentPath(r.path)) }]); } })));
      if (G.length) main.append(h('div', { class: 'small muted', style: { padding: '10px 16px 4px' }, text: 'Words inside files' }));
      G.forEach(r => main.append(h('div', { class: 'sitem fs-hit', html: I.fileIcon(r.name, false) + `<div><b>${esc(r.name)} <span class="muted small">· ${r.count} match${r.count > 1 ? 'es' : ''}</span></b><small>${r.at ? '…' : ''}${mark(r.snippet, q)}…</small></div>`, onclick: () => of(r.path), oncontextmenu: e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Open', icon: I.U.open, run: () => of(r.path) }, { label: 'Open file location', icon: I.A.explorer(), run: () => go(parentPath(r.path)) }]); } })));
    }
    async function loadStats() { await Promise.all([...names, ...inside].filter(r => !stats[r.path]).slice(0, 200).map(async r => { try { stats[r.path] = await API.stat(r.path); } catch { stats[r.path] = {}; } })); }
    draw();
  }

  // ============================================================ previews (18)
  const CODE = ['js', 'ts', 'py', 'c', 'h', 'cpp', 'hpp', 'ino', 'java', 'css', 'json', 'sh', 'bat', 'ps1', 'rs', 'go', 'lua', 'xml', 'yml', 'yaml', 'ini', 'toml'];
  async function preview(e, p, it, box, meta, btns, alive) {
    try {
      if (e === 'md' || e === 'markdown') { const t = await API.readText(p); if (!alive()) return true; box.classList.add('text'); box.append(h('div', { class: 'xp-md', html: md(t.slice(0, 200000)) })); return true; }
      if (CODE.includes(e) && it.size < 1e6) { const t = await API.readText(p); if (!alive()) return true; const pre = h('pre', { class: 'xp-code' }); t.slice(0, 40000).split('\n').slice(0, 800).forEach(l => pre.append(h('span', { text: l || ' ' }))); box.append(pre); return true; }
      if ((e === 'csv' || e === 'tsv') && it.size < 5e6) { const t = await API.readText(p); if (!alive()) return true; const sep = e === 'tsv' ? '\t' : (t.split('\n')[0].split(';').length > t.split('\n')[0].split(',').length ? ';' : ','); const tb = h('table', { class: 'xp-table' }); t.split(/\r?\n/).slice(0, 60).forEach(l => l && tb.append(h('tr', {}, l.split(sep).slice(0, 12).map(c => h('td', { text: c.replace(/^"|"$/g, '') }))))); box.append(h('div', { style: { overflow: 'auto', maxHeight: '100%' } }, tb)); meta.insertBefore(h('div', { class: 'muted small', text: (t.split('\n').filter(Boolean).length - 1) + ' rows' }), btns); return true; }
      if (['ttf', 'otf', 'woff', 'woff2'].includes(e)) { const f = new FontFace('xp' + Date.now(), await bytes(p)); await f.load(); document.fonts.add(f); if (!alive()) return true; box.append(h('div', { class: 'xp-font', style: { fontFamily: f.family }, html: 'Aa Bb Cc 123<br>The quick brown fox jumps over the lazy dog.<br><span style="font-size:14px">ಕನ್ನಡ · हिन्दी · 0123456789 !?&</span>' })); btns.append(h('button', { class: 'btn', text: 'Install font', onclick: () => window.TriFonts && TriFonts.install(p) })); return true; }
      if (e === 'pdf') { const pdfjs = await TriLib.pdf(); const doc = await pdfjs.getDocument({ data: await bytes(p) }).promise; const pg = await doc.getPage(1); const vp = pg.getViewport({ scale: 1 }); const sc = Math.min(2, 520 / vp.width); const v2 = pg.getViewport({ scale: sc }); const c = h('canvas', { width: v2.width, height: v2.height, style: { width: '100%', background: '#fff', borderRadius: '4px' } }); await pg.render({ canvasContext: c.getContext('2d'), viewport: v2 }).promise; if (!alive()) return true; box.append(c); meta.insertBefore(h('div', { class: 'muted small', text: doc.numPages + ' page' + (doc.numPages > 1 ? 's' : '') }), btns); return true; }
      if (e === 'docx') { const m = await TriLib.mammoth(); const r = await m.convertToHtml({ arrayBuffer: await bytes(p) }); if (!alive()) return true; box.append(h('iframe', { sandbox: '', class: 'xp-frame', srcdoc: '<style>body{font-family:Segoe UI,sans-serif;font-size:12px;margin:10px;color:#222;background:#fff}img{max-width:100%}</style>' + r.value.slice(0, 300000) })); return true; }
      if (e === 'xlsx' || e === 'xls' || e === 'ods') { const X = await TriLib.xlsx(); const wb = X.read(await bytes(p)); const sh = wb.Sheets[wb.SheetNames[0]]; const rows = X.utils.sheet_to_json(sh, { header: 1 }).slice(0, 60); if (!alive()) return true; const tb = h('table', { class: 'xp-table' }); rows.forEach(r => tb.append(h('tr', {}, [...r].slice(0, 12).map(c => h('td', { text: c == null ? '' : String(c) }))))); box.append(h('div', { style: { overflow: 'auto', maxHeight: '100%' } }, tb)); meta.insertBefore(h('div', { class: 'muted small', text: wb.SheetNames.length + ' sheet(s): ' + wb.SheetNames.slice(0, 4).join(', ') }), btns); return true; }
      if (e === 'stl' && window.TriSTL) { await TriSTL.preview(p, box); return true; }
      // 3.0: PowerPoint slides and a sound waveform
      if (e === 'pptx' && window.TriOfficeIO) { const d = await TriOfficeIO.pptxToDeck(p); if (!alive()) return true; const wrap = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px', padding: '8px', overflow: 'auto', maxHeight: '100%' } });
        d.slides.slice(0, 12).forEach((s, i) => { const sl = h('div', { style: { position: 'relative', width: '100%', aspectRatio: '16/9', background: '#fff', color: '#222', borderRadius: '6px', overflow: 'hidden', flex: 'none', boxShadow: '0 2px 10px rgba(0,0,0,.25)' } });
          s.boxes.forEach(b => sl.append(b.t === 'img' ? h('img', { src: b.src, style: { position: 'absolute', left: b.x / 9.6 + '%', top: b.y / 5.4 + '%', width: b.w / 9.6 + '%', height: b.h / 5.4 + '%', objectFit: 'contain' } }) : h('div', { text: b.s || '', style: { position: 'absolute', left: b.x / 9.6 + '%', top: b.y / 5.4 + '%', width: b.w / 9.6 + '%', fontSize: b.k === 'title' ? '13px' : '8px', fontWeight: b.k === 'title' ? 700 : 400, whiteSpace: 'pre-wrap', overflow: 'hidden' } })));
          wrap.append(h('div', { class: 'small muted', text: 'Slide ' + (i + 1) }), sl); });
        box.append(wrap); return true; }
      if (['mp3', 'wav', 'ogg', 'm4a', 'flac', 'opus', 'aac'].includes(e) && it.size < 60e6) { const ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 44100, 44100); const buf = await ac.decodeAudioData(await bytes(p)); if (!alive()) return true;
        const cv = h('canvas', { width: 520, height: 140, style: { width: '100%', height: '140px', display: 'block', background: 'var(--panel-2)', borderRadius: '8px' } }); const x = cv.getContext('2d'); const ch = buf.getChannelData(0); const step = Math.ceil(ch.length / 520);
        x.fillStyle = getComputedStyle(document.body).getPropertyValue('--accent') || '#ff8a3d'; for (let i = 0; i < 520; i++) { let mn = 1, mx = -1; for (let j = i * step; j < (i + 1) * step && j < ch.length; j++) { const v = ch[j]; if (v < mn) mn = v; if (v > mx) mx = v; } x.fillRect(i, 70 + mn * 66, 1, Math.max(1, (mx - mn) * 66)); }
        const au = h('audio', { controls: true, src: API.url(p), style: { width: '100%', marginTop: '8px' } }); box.append(h('div', { style: { padding: '10px' } }, cv, au, h('div', { class: 'small muted', style: { marginTop: '6px' }, text: `${Math.floor(buf.duration / 60)}:${String(Math.round(buf.duration % 60)).padStart(2, '0')} long` }))); return true; }
    } catch (err) { console.warn('[preview]', err); }
    return false;
  }

  // ============================================================ Files tabs and dual pane (16, 17)
  window.TriFilesTabs = {
    mount(win, args, paneFn) {
      win.body.classList.add('files-tabbed');
      const strip = h('div', { class: 'ftabs' }); win.extra.append(strip); win.titleEl.style.display = 'none'; win.extra.style.flex = '1'; win.extra.style.minWidth = '0';
      const area = h('div', { class: 'ftab-area' }); win.body.append(area);
      const tabs = []; let cur = null; const closed = [];
      const save = Tri.debounce(() => { if (!win.el.isConnected || win._noSave) return; Settings.set('filesTabs', { tabs: tabs.map(t => t.panes.map(p => p.pane && p.pane.cwd).filter(Boolean)), i: tabs.indexOf(cur) }); }, 600);
      function mkPane(tab, path) {
        const pw = Object.create(win); const box = h('div', { class: 'fpane' }); tab.page.append(box);
        let label = 'Files';
        pw.body = box; pw.el = box; pw.onclose = null; pw.onargs = null; pw.tb = win.tb;
        pw.titleEl = { set textContent(t) { label = t; pw.label = t; if (tab.active === pw) { tab.label = t; drawStrip(); if (cur === tab) { win.title = t; Bus.emit('wins'); } } save(); }, get textContent() { return label; } };
        paneFn(pw, { path });
        const act = () => { if (tab.active !== pw) { tab.active = pw; tab.label = pw.label; markActive(tab); drawStrip(); if (cur === tab) { win.title = pw.label; Bus.emit('wins'); } } };
        box.addEventListener('mousedown', act, true); box.addEventListener('focusin', act);
        return pw;
      }
      function markActive(tab) { tab.panes.forEach(p => p.body.classList.toggle('act', p === tab.active && tab.panes.length > 1)); }
      function newTab(path, activate = true, at) {
        const tab = { page: h('div', { class: 'ftab-page' }), panes: [], label: 'Files' };
        area.append(tab.page); const pw = mkPane(tab, path || `/Users/${me()}`); tab.panes.push(pw); tab.active = pw; tab.label = pw.label || 'Files';
        if (at != null) tabs.splice(at, 0, tab); else tabs.push(tab);
        if (activate || !cur) select(tab); else { tab.page.classList.add('hide'); drawStrip(); }
        return tab;
      }
      function select(tab) { cur = tab; tabs.forEach(t => t.page.classList.toggle('hide', t !== tab)); win.title = tab.label; drawStrip(); Bus.emit('wins'); save(); setTimeout(() => { try { tab.active.body.focus({ preventScroll: true }); } catch {} }, 0); }
      function closeTab(tab) {
        if (tabs.length === 1) { WM.close(win); return; }
        closed.push(tab.panes.map(p => p.pane && p.pane.cwd)); tab.panes.forEach(p => { try { p.onclose && p.onclose(); } catch {} }); tab.page.remove();
        const i = tabs.indexOf(tab); tabs.splice(i, 1); if (cur === tab) select(tabs[Math.min(i, tabs.length - 1)]); else drawStrip(); save();
      }
      function toggleDual(tab = cur) {
        if (tab.panes.length > 1) { const p2 = tab.panes.pop(); try { p2.onclose && p2.onclose(); } catch {} p2.body.remove(); tab.active = tab.panes[0]; tab.page.classList.remove('fdual'); }
        else { tab.page.classList.add('fdual'); const p2 = mkPane(tab, tab.active.pane ? tab.active.pane.cwd : undefined); tab.panes.push(p2); tab.active = p2; }
        markActive(tab); drawStrip(); save();
      }
      let dragFrom = -1;
      function drawStrip() {
        strip.innerHTML = '';
        tabs.forEach((t, i) => {
          const el = h('div', { class: 'ftab' + (t === cur ? ' on' : ''), draggable: true, title: t.panes.map(p => p.pane ? 'TRIMANGEES' + p.pane.cwd : '').join('  |  '), html: (t.panes.length > 1 ? I.U.snapL || I.U.grid : I.A.folder()) + `<span>${esc(t.label || 'Files')}</span>` },
            h('button', { class: 'x', title: 'Close tab (Ctrl+W)', html: I.U.x, onclick: e => { e.stopPropagation(); closeTab(t); } }));
          el.addEventListener('mousedown', e => { if (e.button === 1) { e.preventDefault(); closeTab(t); } else if (e.button === 0 && !e.target.closest('.x')) select(t); });
          el.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); menu(e.clientX, e.clientY, [{ label: 'New tab', icon: I.U.plus, key: 'Ctrl+T', run: () => newTab(undefined, true, i + 1) }, { label: 'Duplicate tab', icon: I.U.copy, run: () => newTab(t.active.pane && t.active.pane.cwd, true, i + 1) }, { label: t.panes.length > 1 ? 'Single pane' : 'Dual pane', icon: I.U.grid, run: () => toggleDual(t) }, '-', { label: 'Close other tabs', icon: I.U.close, disabled: tabs.length < 2, run: () => tabs.filter(x => x !== t).forEach(closeTab) }, { label: 'Close tab', icon: I.U.close, key: 'Ctrl+W', run: () => closeTab(t) }]); });
          el.addEventListener('dragstart', e => { dragFrom = i; e.dataTransfer.setData('text/tri-tab', String(i)); });
          el.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/tri-tab')) { e.preventDefault(); const r = el.getBoundingClientRect(); const right = e.clientX > r.left + r.width / 2; el.classList.toggle('drag-r', right); el.classList.toggle('drag-l', !right); } else if (e.dataTransfer.types.includes('text/tri-path')) { e.preventDefault(); clearTimeout(el._t); el._t = setTimeout(() => t !== cur && select(t), 500); } });
          el.addEventListener('dragleave', () => { el.classList.remove('drag-l', 'drag-r'); clearTimeout(el._t); });
          el.addEventListener('drop', e => { el.classList.remove('drag-l', 'drag-r'); if (!e.dataTransfer.types.includes('text/tri-tab')) return; e.preventDefault(); const r = el.getBoundingClientRect(); let to = i + (e.clientX > r.left + r.width / 2 ? 1 : 0); const [m] = tabs.splice(dragFrom, 1); if (dragFrom < to) to--; tabs.splice(to, 0, m); drawStrip(); save(); });
          strip.append(el);
        });
        strip.append(h('button', { class: 'ftab-add', title: 'New tab (Ctrl+T)', html: I.U.plus, onclick: () => newTab() }), h('button', { class: 'ftab-add' + (cur && cur.panes.length > 1 ? ' on' : ''), title: 'Dual pane — two folders side by side (F3)', html: `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M8 2.5v11"/></svg>`, onclick: () => toggleDual() }));
      }
      win.el.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT' && !(e.ctrlKey && /^[twTW]$/.test(e.key))) return;
        if (e.ctrlKey && !e.shiftKey && (e.key === 't' || e.key === 'T')) { e.preventDefault(); newTab(); }
        else if (e.ctrlKey && (e.key === 'w' || e.key === 'W')) { e.preventDefault(); e.stopPropagation(); closeTab(cur); }
        else if (e.ctrlKey && e.shiftKey && (e.key === 'T' || e.key === 't')) { e.preventDefault(); const l = closed.pop(); if (l) { const t = newTab(l[0]); if (l[1]) { toggleDual(t); t.panes[1].pane.go(l[1]); } } }
        else if (e.ctrlKey && e.key === 'Tab') { e.preventDefault(); const i = tabs.indexOf(cur); select(tabs[(i + (e.shiftKey ? -1 : 1) + tabs.length) % tabs.length]); }
        else if (e.ctrlKey && /^[1-9]$/.test(e.key)) { e.preventDefault(); const t = e.key === '9' ? tabs[tabs.length - 1] : tabs[+e.key - 1]; if (t) select(t); }
        else if (e.key === 'F3') { e.preventDefault(); toggleDual(); }
        else if (e.ctrlKey && (e.key === 'f' || e.key === 'F' || e.key === 'e' || e.key === 'E')) { e.preventDefault(); cur.active.pane && cur.active.pane.focusSearch(); }
      }, true);
      win.onargs = a => { if (a.path) { if (a.newTab === false && cur) cur.active.pane.go(a.path); else newTab(a.path); } };
      win.onclose = () => { save(); win._noSave = true; tabs.forEach(t => t.panes.forEach(p => { try { p.onclose && p.onclose(); } catch {} })); };
      const saved = Settings.get('filesTabs');
      if (!args.path && Settings.get('filesRestoreTabs') !== false && saved && saved.tabs && saved.tabs.length) {
        saved.tabs.forEach((l, i) => { const t = newTab(l[0], i === saved.i); if (l[1]) { toggleDual(t); setTimeout(() => t.panes[1].pane && t.panes[1].pane.go(l[1]), 50); } });
        if (!cur) select(tabs[0]);
      } else newTab(args.path);
    }
  };

  // ============================================================ jump lists (5)
  window.TriJump = {
    items(appId) {
      const pins = (Settings.get('jumpPins') || {})[appId] || [];
      const can = p => Tri.fileApps.for(ext(p)).some(x => x.app === appId) || (Tri.appForFile(p) || {}).app === appId;
      const recent = (Settings.get('recent') || []).map(r => r.path).filter(p => can(p) && !pins.includes(p)).slice(0, 8);
      const entry = x => (Tri.fileApps.for(ext(x)).find(f => f.app === appId)) || { app: appId };
      const mk = (p, pinned) => ({ label: baseName(p), icon: I.fileIcon(p, false), run: () => Tri.fileApps.run(entry(p), p), sub: [
        { label: 'Open', run: () => Tri.fileApps.run(entry(p), p) },
        { label: pinned ? 'Unpin from this list' : 'Pin to this list', run: () => { const all = { ...(Settings.get('jumpPins') || {}) }; const l = all[appId] || []; all[appId] = pinned ? l.filter(x => x !== p) : [p, ...l].slice(0, 10); Settings.set('jumpPins', all); } },
        { label: 'Open file location', run: () => Apps.open('explorer', { path: parentPath(p) }) },
        pinned ? null : { label: 'Remove from this list', run: () => Settings.set('recent', (Settings.get('recent') || []).filter(r => r.path !== p)) }].filter(Boolean) });
      const out = [];
      if (pins.length) out.push({ label: 'Pinned', disabled: true }, ...pins.map(p => mk(p, true)));
      if (recent.length) out.push({ label: 'Recent', disabled: true }, ...recent.map(p => mk(p, false)));
      return out;
    }
  };
  // drop an app from Start onto the taskbar to pin it (6)
  document.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/tri-app') && e.target.closest && e.target.closest('#taskbar')) e.preventDefault(); });
  document.addEventListener('drop', e => { if (!e.dataTransfer.types.includes('text/tri-app') || !e.target.closest || !e.target.closest('#taskbar')) return; e.preventDefault(); const id = e.dataTransfer.getData('text/tri-app'); const p = Settings.get('pinned') || []; if (id && !p.includes(id)) { Settings.set('pinned', [...p, id]); Notify.push({ title: 'Pinned to the taskbar', body: (Apps.get(id) || {}).name || id, silent: true, timeout: 2500 }); } });

  // ============================================================ snap assist (3)
  const LAYOUTS = [['left', 'right'], ['l23', 'r13'], ['l13', 'r23'], ['t1', 't2', 't3'], ['tl', 'tr', 'bl', 'br']];
  const zoneBox = z => { const A = WM.area(); const W = A.w, H = A.h; return { left: [0, 0, W / 2, H], right: [W / 2, 0, W / 2, H], tl: [0, 0, W / 2, H / 2], tr: [W / 2, 0, W / 2, H / 2], bl: [0, H / 2, W / 2, H / 2], br: [W / 2, H / 2, W / 2, H / 2], t1: [0, 0, W / 3, H], t2: [W / 3, 0, W / 3, H], t3: [2 * W / 3, 0, W / 3, H], l23: [0, 0, 2 * W / 3, H], r13: [2 * W / 3, 0, W / 3, H], l13: [0, 0, W / 3, H], r23: [W / 3, 0, 2 * W / 3, H] }[z]; };
  const origSnap = WM.snap.bind(WM);
  let assisting = false;
  WM.snap = function (win, zone, noAssist) {
    origSnap(win, zone); if (zone !== 'max') win.snapZone = zone;
    if (noAssist || assisting || Settings.get('snapAssist') === false || zone === 'max') return;
    const lay = LAYOUTS.find(l => l.includes(zone)); if (!lay) return;
    setTimeout(() => assist(lay, win), 260);
  };
  const origRestore = WM.restore.bind(WM); WM.restore = function (w) { w.snapZone = null; return origRestore(w); };
  const origMax = WM.maximize.bind(WM); WM.maximize = function (w, n) { w.snapZone = null; return origMax(w, n); };
  function assist(lay, first) {
    $$('.snap-assist').forEach(x => x.remove());
    const filled = new Set(WM.wins.filter(w => w.desk === WM.desk && w.state === 'snap' && w.snapZone && lay.includes(w.snapZone)).map(w => w.snapZone));
    const free = lay.filter(z => !filled.has(z)); if (!free.length) return;
    const used = new Set(WM.wins.filter(w => w.state === 'snap' && lay.includes(w.snapZone)));
    const others = WM.wins.filter(w => w.desk === WM.desk && !used.has(w) && w !== first);
    const nat = (window.TriNative && TriNative.iso && TriNative.windows || []).filter(w => !window.TriDesks || TriDesks.onDesk(w.id));
    if (!others.length && !nat.length) return;
    const z = free[0]; const b = zoneBox(z);
    const box = h('div', { class: 'snap-assist', style: { left: b[0] + 8 + 'px', top: b[1] + 8 + 'px', width: b[2] - 16 + 'px', height: b[3] - 16 + 'px' } }, h('div', { class: 'sa-head', text: 'Choose a window for this space — or press Esc' }));
    const done = () => { box.remove(); document.removeEventListener('keydown', key, true); document.removeEventListener('mousedown', out, true); };
    const next = () => { done(); setTimeout(() => assist(lay, first), 240); };
    for (const w of others) { const c = h('div', { class: 'sa-card', onclick: () => { assisting = true; WM.focus(w); WM.snap(w, z, true); assisting = false; next(); } }, h('div', { class: 'tt', html: w.icon + `<span>${esc(w.title)}</span>` }), window.TriPreview ? TriPreview(w) : h('div', { class: 'nat', html: w.icon })); box.append(c); }
    for (const w of nat) box.append(h('div', { class: 'sa-card', onclick: async () => { await api('/api/v29/native-move', { id: w.id, zone: z }); done(); } }, h('div', { class: 'tt', html: (/chrome/i.test(w.cls) ? Apps.icon('chrome') : I.U.apps) + `<span>${esc(w.title)}</span>` }), h('div', { class: 'nat', html: /chrome/i.test(w.cls) ? Apps.icon('chrome') : I.U.apps })));
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); done(); } };
    const out = e => { if (!box.contains(e.target)) done(); };
    document.body.append(box); document.addEventListener('keydown', key, true); setTimeout(() => document.addEventListener('mousedown', out, true), 50);
  }

  // ============================================================ virtual desktops (2): names, backgrounds, Chrome / Windows programs, keys
  const D = window.TriDesks = {
    map: {},   // native window id → desktop
    names: () => Settings.get('deskNames') || [],
    name: i => D.names()[i] || 'Desktop ' + (i + 1),
    rename(i, n) { const l = D.names().slice(); l[i] = n; Settings.set('deskNames', l); },
    onDesk: id => (D.map[id] ?? WM.desk) === WM.desk,
    nativeMenu(w) {
      const z = (label, zone) => ({ label, run: () => api('/api/v29/native-move', { id: w.id, zone }) });
      return [{ label: 'Snap', icon: I.U.snapL || I.U.grid, sub: [z('Left half', 'left'), z('Right half', 'right'), z('Top left', 'tl'), z('Top right', 'tr'), z('Bottom left', 'bl'), z('Bottom right', 'br'), z('Left third', 't1'), z('Middle third', 't2'), z('Right third', 't3')] },
        WM.desks > 1 ? { label: 'Move to desktop', icon: I.U.taskview, sub: Array.from({ length: WM.desks }, (_, i) => ({ label: D.name(i), checked: (D.map[w.id] ?? WM.desk) === i, run: () => { D.map[w.id] = i; D.sync(); } })) } : null];
    },
    hidden: new Set(),
    async sync() {
      const all = (window.TriNative && TriNative.windows) || []; if (!all.length) return;
      const hide = all.filter(w => (D.map[w.id] ?? WM.desk) !== WM.desk && !D.hidden.has(w.id)).map(w => w.id);
      const show = all.filter(w => (D.map[w.id] ?? WM.desk) === WM.desk && D.hidden.has(w.id)).map(w => w.id);
      hide.forEach(id => D.hidden.add(id)); show.forEach(id => D.hidden.delete(id));
      if (hide.length || show.length) await api('/api/v29/native-show', { hide, show }).catch(() => {});
    }
  };
  Bus.on('native:wins', wins => { for (const w of wins) if (D.map[w.id] == null) D.map[w.id] = WM.desk; for (const k of Object.keys(D.map)) if (!wins.some(w => w.id === k)) { delete D.map[k]; D.hidden.delete(k); } });
  let wallLock = false;
  Bus.on('desk', () => {
    D.sync(); toast(D.name(WM.desk));
    const walls = Settings.get('deskWalls') || {}; const w = walls[WM.desk] ?? walls[0];
    if (w && w !== Settings.get('wallpaper')) { wallLock = true; Settings.set('wallpaper', w); wallLock = false; }
    Settings.set('desks', WM.desks);
  });
  Bus.on('setting:wallpaper', v => { if (wallLock || WM.desks < 2) return; const walls = { ...(Settings.get('deskWalls') || {}) }; walls[WM.desk] = v; Settings.set('deskWalls', walls); });
  Bus.on('signedin', () => { const n = Settings.get('desks'); if (n > 1) WM.desks = Math.min(n, 12); wrapApi(); loadTags(); });
  const origRemoveDesk = WM.removeDesk.bind(WM);
  WM.removeDesk = function (i) {
    if (WM.desks <= 1) return;
    for (const k of Object.keys(D.map)) { if (D.map[k] === i) D.map[k] = Math.max(0, i - 1); else if (D.map[k] > i) D.map[k]--; }
    const names = D.names().slice(); names.splice(i, 1); Settings.set('deskNames', names);
    const walls = Settings.get('deskWalls') || {}; const nw = {}; Object.keys(walls).forEach(k => { const j = +k; if (j < i) nw[j] = walls[k]; else if (j > i) nw[j - 1] = walls[k]; }); Settings.set('deskWalls', nw);
    origRemoveDesk(i);
  };
  let toastT = 0;
  function toast(t) { let el = $('#desk-toast'); if (!el) { el = h('div', { id: 'desk-toast' }); document.body.append(el); } el.textContent = t; el.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => { el.style.opacity = 0; }, 900); }
  // Win+Ctrl+F4 closes a desktop; Win+Ctrl+Shift+←/→ moves the window along
  document.addEventListener('keydown', e => {
    if (!me() || $('#lock') || !e.metaKey || !e.ctrlKey) return;
    if (e.key === 'F4') { e.preventDefault(); e.stopPropagation(); WM.removeDesk(WM.desk); }
    else if (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); e.stopPropagation(); const w = WM.active; const to = WM.desk + (e.key === 'ArrowRight' ? 1 : -1); if (!w || to < 0) return; if (to >= WM.desks) WM.desks++; w.desk = to; WM.switchDesk(to); WM.focus(w); }
  }, true);

  // ============================================================ keys, Fn keys and gestures from the PC (31, 32)
  let osdT = 0;
  const OSD_IC = { volume: v => v.muted || !v.value ? I.U.mute : I.U.vol, brightness: () => I.U.sun, mic: () => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`, touchpad: () => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15h18M12 15v5"/></svg>`, airplane: () => I.U.plane };
  function osd(ev) {
    let el = $('#tri-osd'); if (!el) { el = h('div', { id: 'tri-osd' }); document.body.append(el); }
    const ic = (OSD_IC[ev.kind] || (() => ''))(ev);
    if (ev.kind === 'volume' || ev.kind === 'brightness') { const v = ev.kind === 'volume' && ev.muted ? 0 : ev.value; el.innerHTML = ic + `<div class="bar"><i style="width:${Math.min(100, v)}%"></i></div><b>${ev.kind === 'volume' && ev.muted ? '🔇' : Math.round(v)}</b>`; }
    else el.innerHTML = ic + `<span>${{ mic: ev.muted ? 'Microphone off' : 'Microphone on', touchpad: ev.on ? 'Touchpad on' : 'Touchpad off', airplane: ev.on ? 'Airplane mode on' : 'Airplane mode off' }[ev.kind] || ''}</span>`;
    el.style.opacity = 1; clearTimeout(osdT); osdT = setTimeout(() => el.style.opacity = 0, 1400);
    if (ev.kind === 'volume') Bus.emit('volume', ev);
  }
  window.TriOSD = osd;
  const keyDown = (key, mods = {}) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, metaKey: !!mods.meta, ctrlKey: !!mods.ctrl, shiftKey: !!mods.shift }));
  Bus.on('shellev', ev => {
    if (!me() || $('#lock') && ev.type !== 'wake') return;
    if (ev.type === 'osd') return osd(ev);
    if (ev.type === 'key') {
      const k = ev.k;
      if (k.startsWith('snap-')) return keyDown({ 'snap-left': 'ArrowLeft', 'snap-right': 'ArrowRight', 'snap-up': 'ArrowUp', 'snap-down': 'ArrowDown' }[k], { meta: true });
      if (k === 'desk-prev') return WM.switchDesk(WM.desk - 1); if (k === 'desk-next') return WM.switchDesk(WM.desk + 1); if (k === 'desk-new') return WM.addDesk();
      if (k === 'taskview') return Shell.toggleTaskView(); if (k === 'print') return window.TriSnip ? TriSnip.start() : Apps.open('snip'); if (k === 'calc') return Apps.open('calc'); if (k === 'record') return Recorder.start();
    }
    if (ev.type === 'gesture') {
      const f = ev.fingers, d = ev.dir;
      if (d === 'up') return $('#taskview') ? null : Shell.toggleTaskView();
      if (d === 'down') { if ($('#taskview')) return Shell.toggleTaskView(); return WM.showDesktop(); }
      if (f >= 4) return WM.switchDesk(WM.desk + (d === 'left' ? 1 : -1));
      // three fingers sideways: switch to the last window, like Windows
      const l = WM.wins.filter(w => w.desk === WM.desk && w.state !== 'min').sort((a, b) => b.el.style.zIndex - a.el.style.zIndex); if (l[1]) WM.focus(l[1]);
    }
    if (ev.type === 'wake' && Settings.get('lockOnWake') !== false && me() && !$('#lock')) Shell.lock();
  });

  // ============================================================ screen recorder (11)
  const Recorder = window.TriRecorder = {
    busy: false,
    async start(opts = {}) {
      if (this.busy) return;
      const mode = opts.mode || await pickMode(); if (!mode) return;
      let crop = null;   // [x, y, w, h] in page pixels
      if (mode.kind === 'area') { crop = await drawArea(); if (!crop) return; }
      if (mode.kind === 'window') { const w = mode.win; if (w.native) { const g = (await api('/api/v29/native-geom').catch(() => [])).find(x => x.id === w.id); if (g) crop = ['screen', g.x, g.y, g.w, g.h]; } else { const b = w.el.getBoundingClientRect(); crop = [b.left, b.top, b.width, b.height]; } }
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: 'desktop', maxFrameRate: 30 } } }); }
      catch (e) { return Notify.push({ app: 'Screen Recorder', title: 'Could not record the screen', body: e.message }); }
      let mic = null; if (mode.mic) { try { mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { Notify.push({ app: 'Screen Recorder', title: 'No microphone', body: 'Recording without sound.', silent: true }); } }
      // countdown
      for (const n of [3, 2, 1]) { const c = h('div', { class: 'rec-count', text: n }); document.body.append(c); await new Promise(r => setTimeout(r, 800)); c.remove(); }
      const vt = stream.getVideoTracks()[0]; const vs = vt.getSettings(); let out = stream;
      let timer = 0, canvas = null;
      if (crop) {
        const video = h('video', { muted: true, playsinline: true }); video.srcObject = stream; await video.play();
        const sx = vs.width / screen.width, sy = vs.height / screen.height;
        let x, y, w, hh;
        if (crop[0] === 'screen') [x, y, w, hh] = crop.slice(1);   // already in screen pixels
        else { x = (crop[0] + (window.screenX || 0)) * sx; y = (crop[1] + (window.screenY || 0)) * sy; w = crop[2] * sx; hh = crop[3] * sy; }
        x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y));
        w = Math.max(64, Math.round(w / 2) * 2); hh = Math.max(64, Math.round(hh / 2) * 2);
        canvas = h('canvas', { width: w, height: hh }); const ctx = canvas.getContext('2d');
        const draw = () => { ctx.drawImage(video, x, y, w, hh, 0, 0, w, hh); };
        timer = setInterval(draw, 1000 / 30); draw();
        out = canvas.captureStream(30);
      }
      const tracks = [...out.getVideoTracks(), ...(mic ? mic.getAudioTracks() : [])];
      const ms = new MediaStream(tracks);
      const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(ms, { mimeType: mime, videoBitsPerSecond: 6e6 }); const chunks = [];
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      this.busy = true; const t0 = Date.now(); let pausedFor = 0, pauseAt = 0;
      const bar = h('div', { id: 'rec-bar' }, h('i'), h('span', { text: '0:00' }), h('button', { text: 'Pause', onclick: () => { if (rec.state === 'recording') { rec.pause(); pauseAt = Date.now(); bar.classList.add('paused'); bar.children[2].textContent = 'Resume'; } else { rec.resume(); pausedFor += Date.now() - pauseAt; bar.classList.remove('paused'); bar.children[2].textContent = 'Pause'; } } }), h('button', { text: '■ Stop', onclick: () => stop() }));
      const right = $('#taskbar .tb-right'); right && right.prepend(bar);
      const tick = setInterval(() => { if (rec.state !== 'recording') return; const s = Math.floor((Date.now() - t0 - pausedFor) / 1000); bar.children[1].textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 500);
      const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
      vt.onended = stop; this.stop = stop;
      rec.onstop = async () => {
        clearInterval(tick); clearInterval(timer); bar.remove(); stream.getTracks().forEach(t => t.stop()); mic && mic.getTracks().forEach(t => t.stop()); this.busy = false;
        const blob = new Blob(chunks, { type: 'video/webm' }); const dir = `/Users/${me()}/Videos/Screen recordings`; await API.ensureDir(dir).catch(() => {});
        const p = `${dir}/Recording ${dateName()}.webm`; await API.write(p, blob); Bus.emit('fs:changed', dir);
        Notify.push({ app: 'Screen Recorder', icon: Apps.icon('screenrec'), title: 'Recording saved', body: `${baseName(p)} · ${fmtSize(blob.size)}`, timeout: 12000, actions: [{ label: 'Play', primary: true, run: () => openFile(p) }, { label: 'Open folder', run: () => Apps.open('explorer', { path: dir }) }] });
      };
      rec.start(1000);
    }
  };
  async function pickMode() {
    const nat = (window.TriNative && TriNative.iso && TriNative.windows) || [];
    const wins = [...WM.wins.filter(w => w.state !== 'min' && w.app !== 'screenrec').map(w => ({ label: w.title, icon: w.icon, win: w })), ...nat.map(w => ({ label: w.title, icon: /chrome/i.test(w.cls) ? Apps.icon('chrome') : I.U.apps, win: { native: true, id: w.id } }))];
    const mic = h('input', { type: 'checkbox', checked: Settings.get('recMic') !== false });
    const wsel = h('select', { class: 'select', style: { width: '100%' } }, wins.map((w, i) => h('option', { value: i, text: w.label })));
    let kind = 'screen';
    const opt = (k, t, s) => h('label', { style: { display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '8px 0', cursor: 'default' } }, h('input', { type: 'radio', name: 'rk', checked: k === 'screen', onchange: () => { kind = k; wsel.disabled = k !== 'window'; } }), h('div', {}, h('b', { text: t }), h('div', { class: 'muted small', text: s })));
    const body = h('div', { style: { width: '380px' } }, opt('screen', 'Full screen', 'Everything on the screen'), opt('window', 'One window', 'Only the window you choose'), h('div', { style: { margin: '0 0 6px 26px' } }, wsel), opt('area', 'An area', 'Drag a box around what to record'),
      h('label', { class: 'small', style: { display: 'flex', gap: '8px', alignItems: 'center', marginTop: '10px' } }, mic, 'Record my voice from the microphone'),
      h('div', { class: 'muted small', style: { marginTop: '10px' }, text: 'Stop with the red button on the taskbar. Videos go to Videos › Screen recordings. Shortcut: Win+Shift+R' }));
    wsel.disabled = true; if (!wins.length) wsel.append(h('option', { text: 'No windows open' }));
    const r = await dialog({ title: 'Screen Recorder', body, buttons: [{ label: 'Start recording', primary: true, value: true }, { label: 'Cancel', value: null }] });
    if (!r) return null; Settings.set('recMic', mic.checked);
    if (kind === 'window' && !wins[+wsel.value]) return null;
    return { kind, mic: mic.checked, win: kind === 'window' ? wins[+wsel.value].win : null };
  }
  function drawArea() {
    return new Promise(res => {
      const ov = h('div', { class: 'rec-area' }, h('div', { class: 'hint', text: 'Drag a box around what to record · Esc to cancel' })); const sel = h('div', { class: 'sel', style: { display: 'none' } }); ov.append(sel); document.body.append(ov);
      let sx, sy;
      ov.onmousedown = e => { sx = e.clientX; sy = e.clientY; sel.style.display = 'block'; const mm = ev => { Object.assign(sel.style, { left: Math.min(sx, ev.clientX) + 'px', top: Math.min(sy, ev.clientY) + 'px', width: Math.abs(ev.clientX - sx) + 'px', height: Math.abs(ev.clientY - sy) + 'px' }); };
        const mu = ev => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); ov.remove(); const w = Math.abs(ev.clientX - sx), hh = Math.abs(ev.clientY - sy); res(w > 20 && hh > 20 ? [Math.min(sx, ev.clientX), Math.min(sy, ev.clientY), w, hh] : null); };
        addEventListener('mousemove', mm); addEventListener('mouseup', mu); };
      const key = e => { if (e.key === 'Escape') { ov.remove(); document.removeEventListener('keydown', key, true); res(null); } }; document.addEventListener('keydown', key, true);
    });
  }
  Apps.register('screenrec', { name: 'Screen Recorder', keywords: 'record screen video capture recording clip tutorial', icon: () => tileIcon('#e5484d', '#8a1c2c', '⏺️'), hidden: false,
    launch(win) { setTimeout(() => WM.close(win), 0); Recorder.busy ? Recorder.stop() : Recorder.start(); } });
  document.addEventListener('keydown', e => { if (me() && !$('#lock') && e.metaKey && e.shiftKey && (e.key === 'R' || e.key === 'r')) { e.preventDefault(); e.stopPropagation(); Recorder.busy ? Recorder.stop() : Recorder.start(); } }, true);
  // a Record button in Snip
  const snip = Apps.get('snip'); if (snip && !snip._rec) { snip._rec = true; const L = snip.launch; snip.launch = function (win, args) { const r = L.call(this, win, args); try { win.extra && win.extra.append(h('button', { class: 'tbb', style: { height: '28px' }, html: '⏺ Record video', onclick: () => { WM.close(win); setTimeout(() => Recorder.start(), 200); } })); } catch {} return r; }; }
})();
