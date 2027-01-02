// TrimangeesOS Max 2.8 — apps, part 1: a code editor for everything, TriCode Studio, TriLab notebooks, the Arduino / ESP32
// uploader, serial ports for TriSerial on the PC edition (+ CSV logging), TriPDF, TriSlides and Word/Excel files,
// TriKeys (passwords), TriGraph, TriMaps, TriRadio (radio + podcasts) and PC programs in TrimangeesStore.
(function () {
  const { $, $$, h, esc, fmtSize, ext, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, WM, Apps, openFile, confirmBox, dialog, promptBox, filePicker } = Tri;
  const I = Icons; const me = () => Settings.user; const api = window.TriAPI29; const ti = window.TriTileIcon;
  const iso = () => !!(window.TriNative && TriNative.iso);
  const proxy = async url => { const r = await api('/api/v29/fetch?url=' + encodeURIComponent(url)); if (!r.ok) throw new Error('Could not load (' + (r.status || 'offline') + ')'); return r.body; };
  window.TriFetch = proxy;
  const css = h('style', { text: `
  .ted { position: relative; display: flex; flex: 1; min-height: 0; background: var(--ted-bg, #14161f); color: #d8dbe6; font: 13px/1.55 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; overflow: hidden; }
  body.light .ted { --ted-bg: #fbfbfd; color: #23262f; }
  .ted .gut { flex: none; padding: 8px 8px 40px 10px; text-align: right; color: rgba(150,155,170,.55); user-select: none; overflow: hidden; white-space: pre; min-width: 38px; }
  .ted .area { position: relative; flex: 1; overflow: hidden; } .ted pre, .ted textarea { position: absolute; inset: 0; margin: 0; padding: 8px 12px 40px; font: inherit; white-space: pre; tab-size: 2; overflow: auto; border: 0; outline: none; }
  .ted pre { pointer-events: none; color: inherit; } .ted textarea { color: transparent; background: transparent; caret-color: #ff8a3d; resize: none; } .ted textarea::selection { background: rgba(255,138,61,.3); color: transparent; }
  .tk-c { color: #6b7389; font-style: italic; } .tk-s { color: #9ece6a; } .tk-n { color: #ff9e64; } .tk-k { color: #bb9af7; } .tk-f { color: #7aa2f7; } .tk-t { color: #f7768e; } .tk-a { color: #e0af68; }
  body.light .tk-s { color: #2f8a2f; } body.light .tk-k { color: #8844cc; } body.light .tk-f { color: #2a5bd7; } body.light .tk-n { color: #c2410c; } body.light .tk-t { color: #c0264c; }
  .studio { display: flex; flex: 1; min-height: 0; } .studio .tree { width: 220px; border-right: 1px solid var(--border); overflow: auto; font-size: 12.5px; padding: 6px 0; flex: none; }
  .studio .tree .n { padding: 3px 8px; display: flex; gap: 6px; align-items: center; cursor: default; white-space: nowrap; } .studio .tree .n:hover { background: var(--panel-2); } .studio .tree .n.on { background: var(--accent-soft); } .studio .tree .n svg { width: 15px; height: 15px; flex: none; }
  .studio .main { flex: 1; display: flex; flex-direction: column; min-width: 0; } .stabs { display: flex; border-bottom: 1px solid var(--border); overflow-x: auto; flex: none; } .stab { padding: 7px 10px 7px 12px; font-size: 12.5px; display: flex; gap: 6px; align-items: center; border-right: 1px solid var(--border); white-space: nowrap; cursor: default; } .stab.on { background: var(--ted-bg, #14161f); } .stab .x { opacity: .5; } .stab .x:hover { opacity: 1; }
  .studio .out { height: 34%; border-top: 1px solid var(--border); display: flex; flex-direction: column; flex: none; } .studio .out .oh { display: flex; gap: 6px; align-items: center; padding: 4px 8px; font-size: 12px; border-bottom: 1px solid var(--border); } .studio .out pre { flex: 1; margin: 0; padding: 8px 12px; overflow: auto; font: 12px/1.5 Consolas, monospace; white-space: pre-wrap; } .studio .out iframe { flex: 1; border: 0; background: #fff; }
  .lab { flex: 1; overflow: auto; padding: 16px 20px 80px; } .cell { border: 1px solid var(--border); border-radius: 10px; margin-bottom: 12px; overflow: hidden; background: var(--panel-2); } .cell.md:not(.editing) { background: none; border-color: transparent; }
  .cell .ch { display: flex; gap: 4px; align-items: center; padding: 4px 6px; font-size: 11.5px; border-bottom: 1px solid var(--border); } .cell .ch .lang { opacity: .6; margin-right: auto; padding-left: 4px; }
  .cell .ted { min-height: 60px; } .cell .res { padding: 8px 12px; font: 12px/1.5 Consolas, monospace; white-space: pre-wrap; border-top: 1px solid var(--border); max-height: 360px; overflow: auto; } .cell .res.err { color: #ff7b72; } .cell .res img { max-width: 100%; background: #fff; }
  .cell .mdv { padding: 6px 12px; line-height: 1.55; } .cell .mdv h1, .cell .mdv h2 { margin: .3em 0; }
  .pdfv { flex: 1; display: flex; min-height: 0; } .pdfv .thumbs { width: 150px; overflow: auto; border-right: 1px solid var(--border); padding: 8px; flex: none; } .pdfv .thumbs canvas { width: 100%; margin-bottom: 8px; border-radius: 3px; background: #fff; cursor: default; box-shadow: 0 1px 4px rgba(0,0,0,.3); } .pdfv .thumbs canvas.on { outline: 3px solid var(--accent); }
  .pdfv .pages { flex: 1; overflow: auto; background: #52555e; padding: 16px 0; } .pdfv .pg { margin: 0 auto 14px; background: #fff; box-shadow: 0 2px 10px rgba(0,0,0,.4); position: relative; } .pdfv .pg canvas { display: block; } .pdfv .pg .hit { position: absolute; background: rgba(255,220,0,.45); }
  .slides { flex: 1; display: flex; min-height: 0; } .slides .rail { width: 180px; overflow: auto; border-right: 1px solid var(--border); padding: 10px; flex: none; } .slides .mini { aspect-ratio: 16/9; border-radius: 6px; margin-bottom: 10px; overflow: hidden; position: relative; border: 2px solid transparent; cursor: default; } .slides .mini.on { border-color: var(--accent); } .slides .mini .sl { transform-origin: 0 0; pointer-events: none; }
  .slides .stage { flex: 1; display: grid; place-items: center; background: var(--panel-2); overflow: auto; padding: 20px; } .sl { width: 960px; height: 540px; position: relative; overflow: hidden; font-family: Inter, sans-serif; box-shadow: 0 8px 30px rgba(0,0,0,.35); flex: none; }
  .sl .box { position: absolute; outline: none; padding: 6px 10px; border: 1px dashed transparent; } .slides .stage .sl .box:hover, .slides .stage .sl .box:focus { border-color: rgba(127,127,127,.6); } .sl .box img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; } .sl .box.title { font-size: 48px; font-weight: 700; } .sl .box.body { font-size: 26px; line-height: 1.4; }
  .sl .box .rs { position: absolute; right: -6px; bottom: -6px; width: 12px; height: 12px; background: var(--accent); border-radius: 3px; cursor: se-resize; display: none; } .slides .stage .sl .box:hover .rs { display: block; }
  #present { position: fixed; inset: 0; z-index: 2147483000; background: #000; display: grid; place-items: center; } #present .sl { box-shadow: none; transform-origin: center; } #present .cnt { position: absolute; bottom: 12px; right: 18px; color: #888; font-size: 13px; }
  .pw-list { flex: 1; overflow: auto; } .pw-item { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-bottom: 1px solid var(--border); cursor: default; } .pw-item:hover { background: var(--panel-2); } .pw-item .av { width: 34px; height: 34px; border-radius: 8px; display: grid; place-items: center; font-weight: 700; color: #fff; flex: none; } .pw-item .grow { flex: 1; min-width: 0; } .pw-item b { display: block; } .pw-str { height: 5px; border-radius: 3px; background: var(--panel-3); overflow: hidden; } .pw-str i { display: block; height: 100%; }
  .gr { flex: 1; display: flex; min-height: 0; } .gr .fx { width: 280px; border-right: 1px solid var(--border); padding: 10px; overflow: auto; flex: none; display: flex; flex-direction: column; gap: 8px; } .gr .fx .f { display: flex; gap: 6px; align-items: center; } .gr .fx .f i { width: 12px; height: 12px; border-radius: 50%; flex: none; } .gr .fx .f input { flex: 1; font-family: Consolas, monospace; } .gr canvas { flex: 1; min-width: 0; cursor: grab; } .gr .info { font: 12px Consolas, monospace; }
  .mapw { flex: 1; position: relative; } .mapw .leaflet-container { position: absolute; inset: 0; background: #aad3df; } .map-side { position: absolute; left: 10px; top: 10px; z-index: 800; width: 300px; display: flex; flex-direction: column; gap: 6px; } .map-side .card { padding: 8px; background: var(--panel-solid); } .map-res { max-height: 300px; overflow: auto; } .map-res div { padding: 6px 8px; border-radius: 6px; font-size: 12.5px; cursor: default; } .map-res div:hover { background: var(--panel-2); }
  .map-layers { position: absolute; right: 10px; top: 10px; z-index: 800; display: flex; flex-direction: column; gap: 4px; } .map-layers button { height: 30px; border: 1px solid var(--border-2); background: var(--panel-solid); color: var(--text); border-radius: 6px; padding: 0 10px; font: inherit; font-size: 12px; } .map-layers button.on { background: var(--accent); color: #fff; border-color: var(--accent); }
  .rad { flex: 1; display: flex; flex-direction: column; min-height: 0; } .rad .list { flex: 1; overflow: auto; padding: 8px 14px; } .rad .it { display: flex; gap: 12px; align-items: center; padding: 8px; border-radius: 8px; cursor: default; } .rad .it:hover { background: var(--panel-2); } .rad .it img, .rad .it .ph { width: 44px; height: 44px; border-radius: 8px; object-fit: cover; background: var(--panel-3); flex: none; display: grid; place-items: center; } .rad .it .grow { flex: 1; min-width: 0; } .rad .it b { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .rad .player { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-top: 1px solid var(--border); } .rad .player audio { flex: 1; }
  .store-pc { position: absolute; inset: 0; background: var(--panel-solid); z-index: 20; overflow: auto; padding: 18px 22px; } .pc-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 10px; } .pc-app { display: flex; gap: 12px; padding: 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--panel-2); } .pc-app .ic { font-size: 30px; width: 40px; text-align: center; } .pc-app .grow { flex: 1; min-width: 0; } .pc-app b { display: block; } .pc-app .muted { font-size: 12px; }
  ` }); document.head.append(css);

  // ============================================================ the shared code editor
  const KW = {
    js: 'break case catch class const continue debugger default delete do else export extends finally for from function if import in instanceof let new of return static super switch this throw try typeof var void while with yield async await true false null undefined',
    py: 'and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield True False None self print range len',
    c: 'auto break case char const continue default do double else enum extern float for goto if int long register return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false uint8_t uint16_t uint32_t int8_t int16_t int32_t String byte boolean void setup loop include define HIGH LOW INPUT OUTPUT INPUT_PULLUP Serial delay pinMode digitalWrite digitalRead analogRead analogWrite millis'
  };
  const langOf = n => { const e = ext(n); return ['js', 'mjs', 'ts', 'json'].includes(e) ? 'js' : e === 'py' ? 'py' : ['c', 'h', 'cpp', 'hpp', 'ino', 'java', 'cs'].includes(e) ? 'c' : ['html', 'htm', 'xml', 'svg', 'tridoc'].includes(e) ? 'html' : e === 'css' ? 'css' : e === 'md' ? 'md' : 'txt'; };
  function highlight(src, lang) {
    const e = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    if (lang === 'txt' || src.length > 250000) return e(src);
    if (lang === 'html') return e(src).replace(/(&lt;!--[\s\S]*?--&gt;)|(&lt;\/?)([\w-]+)|([\w-]+)(=)("[^"]*"|'[^']*')/g, (m, c, lt, tag, at, eq, val) => c ? `<span class="tk-c">${c}</span>` : lt ? `${lt}<span class="tk-t">${tag}</span>` : `<span class="tk-a">${at}</span>${eq}<span class="tk-s">${val}</span>`);
    if (lang === 'css') return e(src).replace(/(\/\*[\s\S]*?\*\/)|("[^"]*"|'[^']*')|(#[0-9a-f]{3,8}\b|\b\d+(\.\d+)?(px|em|rem|%|s|deg)?\b)|([\w-]+)(?=\s*:)/gi, (m, c, s, n, _a, _b, p) => c ? `<span class="tk-c">${c}</span>` : s ? `<span class="tk-s">${s}</span>` : n ? `<span class="tk-n">${n}</span>` : `<span class="tk-f">${p}</span>`);
    if (lang === 'md') return e(src).replace(/^(#{1,6} .*)$/gm, '<span class="tk-k">$1</span>').replace(/(`[^`\n]+`)/g, '<span class="tk-s">$1</span>').replace(/(\*\*[^*\n]+\*\*)/g, '<span class="tk-f">$1</span>');
    const kw = new Set((KW[lang] || '').split(' '));
    const com = lang === 'py' ? '#[^\\n]*' : '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/' + (lang === 'c' ? '|#\\w+' : '');
    const re = new RegExp(`(${com})|("(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|\`(?:[^\`\\\\]|\\\\.)*\`)|(\\b\\d+(?:\\.\\d+)?\\b|\\b0x[0-9a-f]+\\b)|([A-Za-z_$][\\w$]*)(\\s*\\()?`, 'g');
    let out = '', last = 0, m;
    while ((m = re.exec(src))) { out += e(src.slice(last, m.index)); last = re.lastIndex;
      if (m[1]) out += `<span class="tk-${m[1][0] === '#' && lang === 'c' ? 'k' : 'c'}">${e(m[1])}</span>`; else if (m[2]) out += `<span class="tk-s">${e(m[2])}</span>`; else if (m[3]) out += `<span class="tk-n">${m[3]}</span>`;
      else if (kw.has(m[4])) out += `<span class="tk-k">${m[4]}</span>` + (m[5] || ''); else if (m[5]) out += `<span class="tk-f">${m[4]}</span>${m[5]}`; else out += m[4]; }
    return out + e(src.slice(last));
  }
  function editor({ value = '', lang = 'txt', onchange, grow = false } = {}) {
    const gut = h('div', { class: 'gut' }), pre = h('pre'), ta = h('textarea', { spellcheck: false, autocapitalize: 'off', autocomplete: 'off' });
    const el = h('div', { class: 'ted' }, gut, h('div', { class: 'area' }, pre, ta));
    let L = lang, raf = 0;
    const paint = () => { raf = 0; pre.innerHTML = highlight(ta.value, L) + '\n'; const n = ta.value.split('\n').length; if (gut._n !== n) { gut._n = n; gut.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n'); } if (grow) { const hh = Math.max(60, n * 20 + 24); el.style.height = hh + 'px'; } };
    const sync = () => { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; };
    ta.addEventListener('input', () => { if (!raf) raf = requestAnimationFrame(paint); onchange && onchange(ta.value); });
    ta.addEventListener('scroll', sync);
    ta.addEventListener('keydown', e => {
      const s = ta.selectionStart, en = ta.selectionEnd, v = ta.value;
      if (e.key === 'Tab') { e.preventDefault(); if (s !== en && v.slice(s, en).includes('\n')) { const a = v.lastIndexOf('\n', s - 1) + 1; const block = v.slice(a, en); const nb = e.shiftKey ? block.replace(/^ {1,2}/gm, '') : block.replace(/^/gm, '  '); ta.setRangeText(nb, a, en, 'select'); } else ta.setRangeText('  ', s, en, 'end'); ta.dispatchEvent(new Event('input')); }
      else if (e.key === 'Enter' && !e.ctrlKey) { const a = v.lastIndexOf('\n', s - 1) + 1; const ind = (v.slice(a, s).match(/^\s*/) || [''])[0]; const extra = /[{(\[:]\s*$/.test(v.slice(a, s)) ? '  ' : ''; e.preventDefault(); ta.setRangeText('\n' + ind + extra, s, en, 'end'); ta.dispatchEvent(new Event('input')); }
      else if (e.ctrlKey && e.key === '/') { e.preventDefault(); const a = v.lastIndexOf('\n', s - 1) + 1, b = v.indexOf('\n', en); const blk = v.slice(a, b < 0 ? v.length : b); const c = L === 'py' ? '# ' : L === 'html' ? null : '// '; if (!c) return; const all = blk.split('\n').every(l => l.trim().startsWith(c.trim())); ta.setRangeText(blk.split('\n').map(l => all ? l.replace(c, '').replace(c.trim(), '') : c + l).join('\n'), a, b < 0 ? v.length : b, 'select'); ta.dispatchEvent(new Event('input')); }
      else if ('([{"\''.includes(e.key) && s === en && !e.ctrlKey) { const pair = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" }[e.key]; const nx = v[s]; if ((e.key === '"' || e.key === "'") && nx === e.key) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); return; } if (!nx || /[\s)\]};,]/.test(nx)) { e.preventDefault(); ta.setRangeText(e.key + pair, s, en, 'start'); ta.setSelectionRange(s + 1, s + 1); ta.dispatchEvent(new Event('input')); } }
      else if (')]}'.includes(e.key) && v[s] === e.key && s === en) { e.preventDefault(); ta.setSelectionRange(s + 1, s + 1); }
    });
    ta.value = value; paint();
    return { el, ta, get value() { return ta.value; }, set value(v) { ta.value = v; paint(); sync(); }, set lang(l) { L = l; paint(); }, focus: () => ta.focus(), goto(line) { const p = ta.value.split('\n').slice(0, line - 1).join('\n').length + (line > 1 ? 1 : 0); ta.focus(); ta.setSelectionRange(p, p); ta.scrollTop = Math.max(0, (line - 5) * 20); } };
  }
  window.TriEditor = editor;

  // ============================================================ TriCode Studio (37)
  const ICON_FOLDER = I.A.folder();
  Apps.register('studio', { name: 'TriCode Studio', keywords: 'code editor ide project python javascript html css c arduino programming vscode studio', icon: () => ti('#2563eb', '#1e1b4b', '⌨️'), width: 1200, height: 760,
    launch(win, args) {
      let root = args.folder || (args.path ? parentPath(args.path) : `/Users/${me()}/Documents/Code`); const open = []; let cur = null;
      const tree = h('div', { class: 'tree' }), tabs = h('div', { class: 'stabs' }), edHost = h('div', { style: { flex: 1, display: 'flex', minHeight: 0 } });
      const outPre = h('pre'), outFrame = h('iframe', { sandbox: 'allow-scripts allow-modals', style: { display: 'none' } }); const outTitle = h('b', { text: 'Output' });
      const out = h('div', { class: 'out', style: { display: 'none' } }, h('div', { class: 'oh' }, outTitle, h('div', { style: { flex: 1 } }), h('button', { class: 'tbb', text: 'Clear', onclick: () => outPre.textContent = '' }), h('button', { class: 'tbb', html: I.U.x, onclick: () => out.style.display = 'none' })), outPre, outFrame);
      const runBtn = h('button', { class: 'btn primary', html: '▶ Run', title: 'Run (F5)', onclick: () => run() });
      const bar = h('div', { class: 'toolbar', style: { gap: '6px' } }, h('button', { class: 'tbb', html: I.A.folder() + 'Open folder', onclick: async () => { const f = await filePicker({ mode: 'folder', host: win.body, start: root }); if (f) { root = f; Settings.set('studioRoot', f); drawTree(); } } }),
        h('button', { class: 'tbb', html: I.U.newfile + 'New file', onclick: async () => { const n = await promptBox('New file name', 'main.py', win.body); if (!n) return; const p = joinPath(root, n); if (!(await API.exists(p))) await API.write(p, ''); await drawTree(); openPath(p); } }),
        h('button', { class: 'tbb', html: I.U.save + 'Save', title: 'Ctrl+S', onclick: () => save() }), h('button', { class: 'tbb', html: I.U.search + 'Find', title: 'Ctrl+F', onclick: () => find() }), h('div', { style: { flex: 1 } }),
        h('button', { class: 'tbb', html: I.A.terminal() + 'Terminal', onclick: () => Apps.open('terminal', { cwd: root }) }), runBtn);
      win.body.append(bar, h('div', { class: 'studio' }, tree, h('div', { class: 'main' }, tabs, edHost, out)));
      async function drawTree() {
        tree.innerHTML = ''; await API.ensureDir(root).catch(() => {});
        tree.append(h('div', { class: 'n', style: { fontWeight: 600 }, html: ICON_FOLDER + esc(baseName(root) || root) }));
        const walk = async (dir, depth) => { if (depth > 5) return; const l = (await API.list(dir).catch(() => [])).filter(i => !i.name.startsWith('.') && i.name !== 'node_modules' && i.name !== '__pycache__').sort((a, b) => (b.dir - a.dir) || a.name.localeCompare(b.name));
          for (const it of l) { const p = joinPath(dir, it.name); const n = h('div', { class: 'n' + (cur && cur.path === p ? ' on' : ''), 'data-p': p, style: { paddingLeft: 8 + depth * 14 + 'px' }, html: (it.dir ? ICON_FOLDER : I.fileIcon(it.name, false)) + esc(it.name) });
            if (it.dir) { let opened = depth < 1; const kids = h('div', { style: { display: opened ? '' : 'none' } }); n.onclick = async () => { opened = !opened; kids.style.display = opened ? '' : 'none'; if (opened && !kids.childNodes.length) { const t = tree; await walkInto(p, depth + 1, kids); } }; tree.append(n, kids); if (opened) await walkInto(p, depth + 1, kids); }
            else { n.onclick = () => openPath(p); n.oncontextmenu = e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Rename', icon: I.U.rename, run: async () => { const nn = await promptBox('Rename', it.name, win.body); if (nn) { await API.rename(p, joinPath(dir, nn)); drawTree(); } } }, { label: 'Delete', icon: I.U.trash, run: async () => { await API.trash(p, me()); drawTree(); } }]); }; tree.append(n); } } };
        const walkInto = async (dir, depth, host) => { const save = tree.append.bind(tree); tree.append = (...a) => host.append(...a); try { await walk(dir, depth); } finally { tree.append = save; } };
        await walk(root, 0);
      }
      async function openPath(p) {
        let t = open.find(x => x.path === p);
        if (!t) { let text = ''; try { text = await API.readText(p); } catch {} const ed = editor({ value: text, lang: langOf(p), onchange: () => { t.dirty = true; drawTabs(); } }); t = { path: p, ed, dirty: false }; open.push(t); }
        cur = t; edHost.innerHTML = ''; edHost.append(t.ed.el); t.ed.focus(); drawTabs(); WM.setTitle(win, baseName(p) + ' — TriCode Studio'); $$('.n', tree).forEach(n => n.classList.toggle('on', n.getAttribute('data-p') === p));
        runBtn.textContent = ['ino'].includes(ext(p)) ? '⬆ Upload to board' : '▶ Run';
      }
      function drawTabs() { tabs.innerHTML = ''; for (const t of open) tabs.append(h('div', { class: 'stab' + (t === cur ? ' on' : ''), onclick: () => openPath(t.path) }, h('span', { text: (t.dirty ? '● ' : '') + baseName(t.path) }), h('span', { class: 'x', text: '✕', onclick: async e => { e.stopPropagation(); if (t.dirty && !(await confirmBox('Close without saving?', baseName(t.path) + ' has changes.', win.body, 'Close'))) return; open.splice(open.indexOf(t), 1); if (cur === t) { cur = null; edHost.innerHTML = ''; if (open.length) openPath(open[open.length - 1].path); } drawTabs(); } }))); }
      async function save(t = cur) { if (!t) return; await API.write(t.path, t.ed.value); t.dirty = false; drawTabs(); Bus.emit('fs:changed', parentPath(t.path)); }
      async function find() { if (!cur) return; const q = await promptBox('Find', '', win.body); if (!q) return; const i = cur.ed.value.indexOf(q, cur.ed.ta.selectionEnd); const j = i >= 0 ? i : cur.ed.value.indexOf(q); if (j < 0) return Notify.push({ title: 'Not found', body: q, silent: true }); cur.ed.ta.focus(); cur.ed.ta.setSelectionRange(j, j + q.length); }
      const show = (title, frame) => { out.style.display = ''; outTitle.textContent = title; outFrame.style.display = frame ? '' : 'none'; outPre.style.display = frame ? 'none' : ''; };
      async function run() {
        if (!cur) return; await save(); const e = ext(cur.path);
        if (['html', 'htm'].includes(e)) { show('Preview', true); outFrame.srcdoc = await inlineLocal(cur.ed.value, parentPath(cur.path)); return; }
        if (e === 'py') { show('Python'); outPre.textContent = '▶ python ' + baseName(cur.path) + '\n'; const r = await api('/api/v29/python', { code: cur.ed.value, cwd: parentPath(cur.path), timeout: 60 }); outPre.textContent += (r.out || '') + (r.err ? '\n' + r.err : '') + (r.error ? r.error : '') + `\n[finished${r.code ? ' with code ' + r.code : ''}]`; outPre.scrollTop = 1e9; return; }
        if (e === 'js' || e === 'mjs') { show('JavaScript'); outPre.textContent = ''; const logs = []; const fake = { log: (...a) => logs.push(a.map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')), error: (...a) => logs.push('❌ ' + a.join(' ')), warn: (...a) => logs.push('⚠ ' + a.join(' ')) };
          try { const r = new Function('console', cur.ed.value)(fake); if (r instanceof Promise) await r; } catch (err) { logs.push('❌ ' + err.message); } outPre.textContent = logs.join('\n') || '(no output — use console.log)'; return; }
        if (e === 'ino') return Apps.open('arduino', { path: cur.path });
        if (e === 'md') { show('Preview', true); outFrame.srcdoc = '<style>body{font-family:Segoe UI,sans-serif;padding:16px}</style>' + TriMarkdown(cur.ed.value); return; }
        if (['c', 'cpp', 'sh'].includes(e)) { if (!iso()) return Notify.push({ title: 'Runs in the PC edition', body: 'Use the Terminal there: gcc, g++ and bash are installed.' }); Apps.open('terminal', { cwd: parentPath(cur.path) }); return; }
        Notify.push({ title: 'Nothing to run', body: 'Run works for .py, .js, .html, .md and Arduino .ino files.', silent: true });
      }
      async function inlineLocal(html, dir) { // make <link href="x.css"> and <script src="x.js"> from the same folder work in the preview
        const parts = await Promise.all([...html.matchAll(/<link[^>]+href="([^":]+\.css)"[^>]*>|<script[^>]+src="([^":]+\.js)"[^>]*><\/script>/g)].map(async m => [m[0], m[1] ? `<style>${await API.readText(joinPath(dir, m[1])).catch(() => '')}</style>` : `<script>${await API.readText(joinPath(dir, m[2])).catch(() => '')}<\/script>`]));
        for (const [a, b] of parts) html = html.replace(a, b); return html;
      }
      win.el.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } if (e.key === 'F5') { e.preventDefault(); run(); } if (e.ctrlKey && e.key === 'f') { e.preventDefault(); find(); } if (e.ctrlKey && e.key === 'w' && cur) { e.preventDefault(); tabs.querySelector('.stab.on .x').click(); } });
      win.onclose = () => { if (open.some(t => t.dirty)) { confirmBox('Save changes?', 'Some files have changes.', null, 'Save all').then(y => { if (y) open.filter(t => t.dirty).forEach(t => save(t)); }); } };
      win.onargs = a => a.path && openPath(a.path);
      (async () => { if (!args.folder && !args.path && Settings.get('studioRoot')) root = Settings.get('studioRoot'); if (!(await API.exists(root))) { await API.mkdir(root); await API.write(joinPath(root, 'hello.py'), 'name = "Adithya"\nfor i in range(3):\n    print(f"Hello {name}! #{i + 1}")\n'); await API.write(joinPath(root, 'index.html'), '<!doctype html>\n<h1>Hello from TriCode Studio</h1>\n<button onclick="alert(\'Hi!\')">Click me</button>\n'); } await drawTree(); if (args.path) openPath(args.path); })();
    } });
  ['py', 'js', 'mjs', 'ts', 'json', 'css', 'html', 'htm', 'c', 'h', 'cpp', 'hpp', 'ino', 'java', 'sh', 'md', 'txt', 'yml', 'yaml', 'toml', 'lua', 'rs', 'go'].forEach(e => Tri.fileApps.add('studio', [e]));

  // ============================================================ TriLab notebooks (38)
  Apps.register('trilab', { name: 'TriLab', keywords: 'notebook jupyter python javascript markdown lab science data experiment', icon: () => ti('#f59e0b', '#7c2d12', '🧪'), width: 1000, height: 760,
    launch(win, args) {
      let path = args.path || null, dirty = false; let cells = [];
      const lab = h('div', { class: 'lab' });
      const title = () => WM.setTitle(win, (dirty ? '• ' : '') + (path ? baseName(path) : 'New notebook') + ' — TriLab');
      const bar = h('div', { class: 'toolbar', style: { gap: '6px' } },
        h('button', { class: 'tbb', html: I.U.open + 'Open', onclick: async () => { const p = await filePicker({ mode: 'open', host: win.body, filter: ['trilab', 'ipynb'] }); if (p) load(p); } }), h('button', { class: 'tbb', html: I.U.save + 'Save', onclick: () => save() }),
        h('div', { class: 'sep' }), h('button', { class: 'tbb', html: '＋ Python', onclick: () => add('py') }), h('button', { class: 'tbb', html: '＋ JavaScript', onclick: () => add('js') }), h('button', { class: 'tbb', html: '＋ Text', onclick: () => add('md') }),
        h('div', { style: { flex: 1 } }), h('button', { class: 'btn primary', html: '▶▶ Run all', onclick: async () => { for (const c of cells) if (c.lang !== 'md') await runCell(c); } }));
      win.body.append(bar, lab);
      function add(lang, src = '', after) {
        const c = { lang, src, out: '' }; const i = after ? cells.indexOf(after) + 1 : cells.length; cells.splice(i, 0, c); dirty = true; title(); draw(); setTimeout(() => c.ed && c.ed.focus(), 30); return c;
      }
      function draw() {
        lab.innerHTML = '';
        for (const c of cells) {
          const box = h('div', { class: 'cell ' + c.lang + (c.editing ? ' editing' : '') });
          const ch = h('div', { class: 'ch' }, h('span', { class: 'lang', text: { py: 'Python', js: 'JavaScript', md: 'Text' }[c.lang] }),
            c.lang !== 'md' ? h('button', { class: 'tbb', html: '▶', title: 'Run (Shift+Enter)', onclick: () => runCell(c) }) : h('button', { class: 'tbb', text: c.editing ? 'Done' : 'Edit', onclick: () => { c.editing = !c.editing; draw(); } }),
            h('button', { class: 'tbb', html: I.U.up, onclick: () => { const i = cells.indexOf(c); if (i > 0) { cells.splice(i, 1); cells.splice(i - 1, 0, c); draw(); } } }), h('button', { class: 'tbb', html: I.U.chevD || '↓', onclick: () => { const i = cells.indexOf(c); if (i < cells.length - 1) { cells.splice(i, 1); cells.splice(i + 1, 0, c); draw(); } } }),
            h('button', { class: 'tbb', html: I.U.plus, title: 'Add a cell below', onclick: e => menu(e.clientX, e.clientY, [['py', 'Python'], ['js', 'JavaScript'], ['md', 'Text']].map(([l, n]) => ({ label: n, run: () => add(l, '', c) }))) }),
            h('button', { class: 'tbb', html: I.U.trash, onclick: () => { cells.splice(cells.indexOf(c), 1); dirty = true; draw(); } }));
          box.append(ch);
          if (c.lang === 'md' && !c.editing) box.append(h('div', { class: 'mdv', html: TriMarkdown(c.src || '*Empty text — press Edit*'), ondblclick: () => { c.editing = true; draw(); } }));
          else { c.ed = editor({ value: c.src, lang: c.lang === 'md' ? 'md' : c.lang, grow: true, onchange: v => { c.src = v; dirty = true; title(); } }); c.ed.ta.addEventListener('keydown', e => { if (e.shiftKey && e.key === 'Enter') { e.preventDefault(); if (c.lang === 'md') { c.editing = false; draw(); } else runCell(c).then(() => { const i = cells.indexOf(c); if (i === cells.length - 1) add(c.lang); else cells[i + 1].ed && cells[i + 1].ed.focus(); }); } }); box.append(c.ed.el); }
          if (c.out) box.append(h('div', { class: 'res' + (c.err ? ' err' : ''), html: c.html ? c.out : esc(c.out) }));
          lab.append(box);
        }
        if (!cells.length) lab.append(h('div', { class: 'empty', html: 'An empty notebook. Add a <b>Python</b>, <b>JavaScript</b> or <b>Text</b> cell from the toolbar.' }));
      }
      async function runCell(c) {
        c.out = '⏳ running…'; c.err = false; c.html = false; draw();
        if (c.lang === 'py') {
          // all Python cells above run first, so variables carry over (like Jupyter)
          const upto = cells.slice(0, cells.indexOf(c) + 1).filter(x => x.lang === 'py');
          const mark = '__TRI_CELL_' + Date.now() + '__';
          const code = upto.slice(0, -1).map(x => 'import sys, io\n_o=sys.stdout; sys.stdout=io.StringIO()\ntry:\n' + x.src.split('\n').map(l => '    ' + l).join('\n') + '\n    pass\nexcept Exception: pass\nfinally:\n    sys.stdout=_o\n').join('\n') + `\nprint(${JSON.stringify(mark)})\n` + c.src + `\ntry:\n    import matplotlib.pyplot as _plt, base64 as _b, io as _io\n    if _plt.get_fignums():\n        _buf=_io.BytesIO(); _plt.savefig(_buf, format='png', dpi=90, bbox_inches='tight'); _plt.close('all')\n        print('\\n__TRI_IMG__' + _b.b64encode(_buf.getvalue()).decode())\nexcept ImportError: pass\n`;
          const r = await api('/api/v29/python', { code, cwd: path ? parentPath(path) : `/Users/${me()}/Documents`, timeout: 60 });
          let o = (r.out || '').split(mark + '\n').pop(); const img = o.match(/__TRI_IMG__([A-Za-z0-9+/=]+)/);
          if (img) { o = o.replace(img[0], ''); c.html = true; c.out = esc(o) + `<img src="data:image/png;base64,${img[1]}">`; } else c.out = o;
          if (r.err) { c.out += (c.out ? '\n' : '') + r.err.replace(/File "\/tmp\/trilab-\d+\.py", /g, ''); c.err = !r.ok; } if (r.error) { c.out = r.error; c.err = true; }
          if (!c.out.trim()) c.out = '✓ done (no output)';
        } else {
          const logs = []; const show = (...a) => logs.push(a.map(x => typeof x === 'object' ? JSON.stringify(x, null, 1) : String(x)).join(' '));
          try { window.__lab = window.__lab || {}; const r = await (new Function('console', 'lab', `return (async () => { ${c.src}\n })()`))({ log: show, error: show, warn: show, table: show }, window.__lab); if (r !== undefined) show(r); c.out = logs.join('\n') || '✓ done (no output)'; }
          catch (e) { c.out = '❌ ' + e.message; c.err = true; }
        }
        draw();
      }
      async function save() { if (!path) { path = await filePicker({ mode: 'save', host: win.body, name: 'Notebook.trilab' }); if (!path) return; if (!/\.trilab$/.test(path)) path += '.trilab'; } await API.writeJSON(path, { trilab: 1, cells: cells.map(c => ({ lang: c.lang, src: c.src, out: c.out, html: c.html, err: c.err })) }); dirty = false; title(); Bus.emit('fs:changed', parentPath(path)); }
      async function load(p) { const j = await API.readJSON(p, null); if (!j) return Notify.push({ title: 'Could not open', body: baseName(p) });
        if (j.nbformat) cells = (j.cells || []).map(c => ({ lang: c.cell_type === 'markdown' ? 'md' : 'py', src: [].concat(c.source || []).join(''), out: (c.outputs || []).map(o => [].concat(o.text || (o.data && o.data['text/plain']) || []).join('')).join('') }));
        else cells = j.cells || []; path = p; dirty = false; title(); draw(); }
      win.el.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } });
      if (args.path) load(args.path); else { cells = [{ lang: 'md', src: '# My experiment\nWrite notes here. **Shift+Enter** runs a cell.' }, { lang: 'py', src: 'temps = [24.5, 26.1, 28.3, 27.0, 22.4]\nprint("Average:", sum(temps) / len(temps))' }, { lang: 'js', src: 'const clouds = ["cumulus", "stratus", "cirrus"];\nconsole.log(clouds.map(c => c.toUpperCase()));' }]; title(); draw(); }
    } });
  Tri.fileApps.add('trilab', ['trilab', 'ipynb'], { primary: true });

  // ============================================================ serial ports on the PC edition (40): a navigator.serial that goes through the TrimangeesOS server
  function serverSerial() {
    const pick = () => new Promise(async res => {
      const ports = await api('/api/v29/serial/ports').catch(() => []);
      if (!ports.length) { Notify.push({ title: 'No board found', body: 'Plug in the Arduino / ESP32 with a data USB cable (some cables only charge), then try again.' }); return res(null); }
      if (ports.length === 1) return res(ports[0]);
      const body = h('div', { class: 'ow-list', style: { width: '340px' } }); let chosen = null;
      ports.forEach(p => body.append(h('div', { class: 'ow-row', html: `🔌 <span><b>${esc(p.name)}</b><br><small class="muted">${esc(p.port)}</small></span>`, onclick: e => { chosen = p; body.querySelectorAll('.ow-row').forEach(x => x.classList.toggle('on', x === e.currentTarget)); } })));
      const ok = await dialog({ title: 'Choose the board', body, buttons: [{ label: 'Connect', primary: true, value: true }, { label: 'Cancel', value: false }] }); res(ok ? chosen || ports[0] : null);
    });
    class Port {
      constructor(info) { this.info = info; this.readable = null; this.writable = null; this.es = null; }
      getInfo() { return { usbVendorId: parseInt(this.info.vid, 16) || undefined, usbProductId: parseInt(this.info.pid, 16) || undefined }; }
      async open({ baudRate = 115200 } = {}) {
        const port = this.info.port; let ctl;
        this.readable = new ReadableStream({ start: c => { ctl = c; } , cancel: () => this.es && this.es.close() });
        await new Promise((ok, bad) => { this.es = new EventSource('/api/v29/serial/stream?port=' + encodeURIComponent(port) + '&baud=' + baudRate); this.es.onopen = ok; this.es.addEventListener('error', e => { if (e.data) { bad(new Error(JSON.parse(e.data))); try { ctl.error(new Error('disconnected')); } catch {} } }); this.es.onmessage = e => { const b = Uint8Array.from(atob(e.data), c => c.charCodeAt(0)); try { ctl.enqueue(b); } catch {} window.TriSerialTap && TriSerialTap(b); }; setTimeout(ok, 1500); });
        this.writable = new WritableStream({ write: async chunk => { let s = ''; const a = chunk instanceof Uint8Array ? chunk : new TextEncoder().encode(String(chunk)); for (const x of a) s += String.fromCharCode(x); await api('/api/v29/serial/write', { port, data: btoa(s), b64: true }); } });
      }
      async close() { try { this.es && this.es.close(); } catch {} this.es = null; try { this.readable && this.readable.cancel && await this.readable.cancel().catch(() => {}); } catch {} }
      async setSignals(s) { if (s && s.dataTerminalReady === false) await api('/api/v29/serial/signals', { port: this.info.port, reset: true }); }
      addEventListener() {} removeEventListener() {}
    }
    return { async requestPort() { const p = await pick(); if (!p) throw new DOMException('No port selected', 'NotFoundError'); return new Port(p); }, async getPorts() { return []; }, addEventListener() {}, removeEventListener() {}, _tri: true };
  }
  Bus.on('native:setup', () => {}); // (keeps the order of listeners stable)
  const useServerSerial = () => { if (iso() && (!navigator.serial || !navigator.serial._tri)) { try { Object.defineProperty(navigator, 'serial', { value: serverSerial(), configurable: true }); } catch {} } };
  setTimeout(useServerSerial, 3000); Bus.on('signedin', () => setTimeout(useServerSerial, 1500));
  // TriSerial: log to a CSV file and save what came in
  let logFile = null, logBuf = '', lineBuf = '';
  window.TriSerialTap = b => { const t = new TextDecoder().decode(b); lineBuf += t; const parts = lineBuf.split(/\r?\n/); lineBuf = parts.pop(); const stamp = new Date().toISOString(); for (const l of parts) { if (!l.trim()) continue; (window.__serialRecent = window.__serialRecent || []).push([stamp, l]); if (window.__serialRecent.length > 20000) window.__serialRecent.splice(0, 5000); if (logFile) logBuf += stamp + ',' + l.split(/[\s,;:\t]+/).filter(x => x !== '').join(',') + '\n'; } };
  setInterval(async () => { if (!logFile || !logBuf) return; const add = logBuf; logBuf = ''; const old = await API.readText(logFile).catch(() => 'time,values\n'); await API.write(logFile, old + add); }, 3000);
  const ser = Apps.get('serial'); if (ser && !ser._v28) { ser._v28 = true; const L = ser.launch; ser.launch = function (win, args) { useServerSerial(); const r = L.call(this, win, args);
    const logBtn = h('button', { class: 'tbb', style: { height: '28px' }, text: '⏺ Log to file', onclick: async () => { if (logFile) { Notify.push({ app: 'TriSerial', title: 'Logging stopped', body: baseName(logFile), actions: [{ label: 'Open', run: () => openFile(logFile) }] }); logFile = null; logBtn.textContent = '⏺ Log to file'; return; } const dir = `/Users/${me()}/Documents/Serial logs`; await API.ensureDir(dir).catch(() => {}); logFile = `${dir}/Serial ${TriDateName()}.csv`; await API.write(logFile, 'time,values\n'); logBtn.textContent = '■ Stop logging'; Notify.push({ app: 'TriSerial', title: 'Logging to a file', body: baseName(logFile), silent: true }); } });
    const csvBtn = h('button', { class: 'tbb', style: { height: '28px' }, text: '💾 Save as CSV', onclick: async () => { const l = window.__serialRecent || []; if (!l.length) return Notify.push({ title: 'Nothing received yet', silent: true }); const p = await filePicker({ mode: 'save', host: win.body, name: 'serial-data.csv' }); if (!p) return; await API.write(p, 'time,values\n' + l.map(([t, x]) => t + ',' + x.split(/[\s,;:\t]+/).filter(v => v !== '').join(',')).join('\n')); Notify.push({ title: 'Saved', body: baseName(p), silent: true, actions: [{ label: 'Open in TriGrid', run: () => Apps.open('grid', { path: p }) }] }); } });
    try { win.extra.append(logBtn, csvBtn); } catch {} return r; }; }

  // ============================================================ Arduino / ESP32 uploader (39)
  const BOARDS = [['arduino:avr:uno', 'Arduino Uno', 'arduino:avr'], ['arduino:avr:nano', 'Arduino Nano', 'arduino:avr'], ['arduino:avr:nano:cpu=atmega328old', 'Arduino Nano (old bootloader)', 'arduino:avr'], ['arduino:avr:mega', 'Arduino Mega 2560', 'arduino:avr'],
    ['esp32:esp32:esp32', 'ESP32 Dev Module', 'esp32:esp32'], ['esp32:esp32:XIAO_ESP32S3', 'Seeed XIAO ESP32-S3 (Sense)', 'esp32:esp32'], ['esp32:esp32:XIAO_ESP32C3', 'Seeed XIAO ESP32-C3', 'esp32:esp32'], ['esp32:esp32:esp32s3', 'ESP32-S3 Dev Module', 'esp32:esp32'], ['esp32:esp32:esp32cam', 'AI-Thinker ESP32-CAM', 'esp32:esp32'], ['arduino:mbed_rp2040:pico', 'Raspberry Pi Pico', 'arduino:mbed_rp2040']];
  const SKETCHES = { 'Blink': `// Blinks the LED on the board\nvoid setup() {\n  pinMode(LED_BUILTIN, OUTPUT);\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  digitalWrite(LED_BUILTIN, HIGH);\n  delay(500);\n  digitalWrite(LED_BUILTIN, LOW);\n  delay(500);\n  Serial.println("blink");\n}\n`,
    'Ultrasonic distance (HC-SR04)': `// HC-SR04: TRIG on pin 9, ECHO on pin 10\nconst int TRIG = 9, ECHO = 10;\nvoid setup() { Serial.begin(115200); pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); }\nvoid loop() {\n  digitalWrite(TRIG, LOW); delayMicroseconds(2);\n  digitalWrite(TRIG, HIGH); delayMicroseconds(10); digitalWrite(TRIG, LOW);\n  long us = pulseIn(ECHO, HIGH, 30000);\n  float cm = us * 0.0343 / 2;\n  Serial.print("distance:"); Serial.println(cm);\n  delay(100);\n}\n`,
    'Servo sweep': `#include <Servo.h>\nServo s;\nvoid setup() { s.attach(9); }\nvoid loop() {\n  for (int a = 0; a <= 180; a++) { s.write(a); delay(10); }\n  for (int a = 180; a >= 0; a--) { s.write(a); delay(10); }\n}\n`,
    'ESP32 Wi-Fi scan': `#include <WiFi.h>\nvoid setup() { Serial.begin(115200); WiFi.mode(WIFI_STA); }\nvoid loop() {\n  int n = WiFi.scanNetworks();\n  Serial.printf("%d networks\\n", n);\n  for (int i = 0; i < n; i++) Serial.printf("%s  %d dBm\\n", WiFi.SSID(i).c_str(), WiFi.RSSI(i));\n  delay(5000);\n}\n`,
    'Temperature to the plotter': `// Sends two numbers a line — open TriSerial → Plotter\nvoid setup() { Serial.begin(115200); }\nvoid loop() {\n  float t = 25 + 3 * sin(millis() / 2000.0);\n  int light = analogRead(A0);\n  Serial.print("temp:"); Serial.print(t); Serial.print(" light:"); Serial.println(light);\n  delay(200);\n}\n` };
  Apps.register('arduino', { name: 'TriArduino', keywords: 'arduino esp32 upload flash board sketch ino robot microcontroller xiao pico', icon: () => ti('#0e7490', '#083344', '🔌'), width: 1100, height: 760,
    launch(win, args) {
      let path = args.path || null, dirty = false;
      const ed = editor({ value: SKETCHES.Blink, lang: 'c', onchange: () => { dirty = true; title(); } });
      const title = () => WM.setTitle(win, (dirty ? '• ' : '') + (path ? baseName(path) : 'New sketch') + ' — TriArduino');
      const board = h('select', { class: 'select' }, BOARDS.map(([f, n]) => h('option', { value: f, text: n, selected: (Settings.get('ardBoard') || 'arduino:avr:uno') === f })));
      const port = h('select', { class: 'select', style: { minWidth: '180px' } }, h('option', { text: 'Looking for boards…' }));
      const outBox = h('div', { style: { maxHeight: '32%', overflow: 'auto', padding: '0 10px' } });
      const status = h('span', { class: 'small muted' });
      board.onchange = () => Settings.set('ardBoard', board.value);
      const bar = h('div', { class: 'toolbar', style: { gap: '6px', flexWrap: 'wrap' } },
        h('button', { class: 'btn', html: '✔ Check', title: 'Compile without uploading', onclick: () => build(false) }), h('button', { class: 'btn primary', html: '⬆ Upload', onclick: () => build(true) }), h('div', { class: 'sep' }), board, port, h('button', { class: 'tbb', html: I.U.refresh, title: 'Look for boards again', onclick: ports }),
        h('div', { style: { flex: 1 } }), h('button', { class: 'tbb', text: '📄 Examples', onclick: e => menu(e.clientX, e.clientY, Object.keys(SKETCHES).map(k => ({ label: k, run: async () => { if (dirty && !(await confirmBox('Replace your code?', '', win.body, 'Replace'))) return; ed.value = SKETCHES[k]; path = null; dirty = false; title(); } }))) }),
        h('button', { class: 'tbb', html: I.U.open + 'Open', onclick: async () => { const p = await filePicker({ mode: 'open', host: win.body, filter: ['ino', 'cpp', 'c', 'h'] }); if (p) load(p); } }), h('button', { class: 'tbb', html: I.U.save + 'Save', onclick: () => save() }),
        h('button', { class: 'tbb', text: '📚 Library', onclick: async () => { const l = await promptBox('Library name (e.g. "Adafruit SSD1306", "ESP32Servo")', '', win.body); if (l) { const b = h('div'); outBox.prepend(b); TriJobs.run('/api/v29/arduino', { action: 'lib', lib: l }, b); } } }),
        h('button', { class: 'tbb', text: '📈 Serial monitor', onclick: () => Apps.open('serial') }));
      win.body.append(bar, h('div', { style: { flex: 1, display: 'flex', minHeight: 0 } }, ed.el), h('div', { class: 'toolbar', style: { minHeight: '28px' } }, status), outBox);
      async function ports() { const l = await api('/api/v29/arduino/ports').catch(() => []); port.innerHTML = ''; if (!l.length) port.append(h('option', { value: '', text: 'No board plugged in' })); for (const p of l) { port.append(h('option', { value: p.port, text: (p.board || p.label) + ' · ' + p.port })); if (p.fqbn && BOARDS.some(b => b[0] === p.fqbn)) board.value = p.fqbn; } }
      async function ensure() {
        const s = await api('/api/v29/arduino').catch(() => ({}));
        if (!s.cli) { const ok = await confirmBox('Install the Arduino tools?', 'TriArduino needs arduino-cli (about 30 MB from GitHub). Then the board support for your board (Arduino: about 100 MB, ESP32: about 600 MB) is installed the first time you use it.', win.body, 'Install'); if (!ok) return false; const b = h('div'); outBox.prepend(b); return new Promise(res => TriJobs.run('/api/v29/arduino', { action: 'install-cli' }, b, ok2 => res(ok2 ? ensure() : false))); }
        const core = BOARDS.find(b => b[0] === board.value)[2]; if (!(s.cores || []).includes(core)) { const b = h('div'); outBox.prepend(b); status.textContent = 'Installing board support for ' + core + ' (first time only)…'; return new Promise(res => TriJobs.run('/api/v29/arduino', { action: 'core', core }, b, ok2 => res(ok2))); }
        return true;
      }
      async function build(upload) {
        if (!(await ensure())) return;
        if (!path) { const dir = `/Users/${me()}/Documents/Arduino`; await API.ensureDir(dir).catch(() => {}); path = `${dir}/sketch_${TriDateName().replace(/[ -]/g, '')}.ino`; }
        await save(); if (upload && !port.value) return Notify.push({ title: 'No board', body: 'Plug in the board and press ↻.' });
        const b = h('div'); outBox.innerHTML = ''; outBox.append(b); status.textContent = upload ? 'Uploading…' : 'Checking…';
        TriJobs.run('/api/v29/arduino', { action: upload ? 'upload' : 'compile', path, fqbn: board.value, port: port.value }, b, ok => { status.textContent = ok ? (upload ? '✅ Uploaded' : '✅ No errors') : '❌ Problem — see the details below'; const pre = b.querySelector('pre'); const m = pre && pre.textContent.match(/\.ino:(\d+):\d+: error: (.*)/); if (m) { status.textContent = `❌ Line ${m[1]}: ${m[2]}`; ed.goto(+m[1]); } });
      }
      async function save() { if (!path) { const p = await filePicker({ mode: 'save', host: win.body, name: 'sketch.ino', start: `/Users/${me()}/Documents` }); if (!p) return; path = /\.ino$/.test(p) ? p : p + '.ino'; } await API.write(path, ed.value); dirty = false; title(); Bus.emit('fs:changed', parentPath(path)); }
      async function load(p) { ed.value = await API.readText(p); path = p; dirty = false; title(); }
      win.el.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } if (e.ctrlKey && e.key === 'u') { e.preventDefault(); build(true); } if (e.ctrlKey && e.key === 'r') { e.preventDefault(); build(false); } });
      if (!iso()) status.textContent = 'Uploading needs the TrimangeesOS PC edition (it reaches the USB board directly).'; else ports();
      if (path) load(path); title();
    } });
  Tri.fileApps.add('arduino', ['ino'], { primary: true });

  // ============================================================ TriPDF (41)
  Apps.register('pdf', { name: 'TriPDF', keywords: 'pdf reader viewer document read print', icon: () => ti('#dc2626', '#7f1d1d', '📕'), width: 1000, height: 760,
    launch(win, args) {
      let doc = null, scale = 1.2, rot = 0, path = args.path; const pages = h('div', { class: 'pages' }), thumbs = h('div', { class: 'thumbs' });
      const pgIn = h('input', { class: 'input', style: { width: '52px', textAlign: 'center' }, value: 1 }), total = h('span', { class: 'muted small' }), zoomL = h('span', { class: 'small', style: { width: '46px', textAlign: 'center' } });
      const q = h('input', { class: 'input', placeholder: 'Find in document', style: { width: '190px' } });
      const bar = h('div', { class: 'toolbar', style: { gap: '6px' } }, h('button', { class: 'tbb', html: I.U.open + 'Open', onclick: async () => { const p = await filePicker({ mode: 'open', host: win.body, filter: ['pdf'] }); if (p) load(p); } }), h('div', { class: 'sep' }),
        h('button', { class: 'tbb', html: I.U.chevU || '↑', onclick: () => go(cur() - 1) }), pgIn, total, h('button', { class: 'tbb', html: I.U.chevD || '↓', onclick: () => go(cur() + 1) }), h('div', { class: 'sep' }),
        h('button', { class: 'tbb', html: I.U.zoomout, onclick: () => zoom(scale / 1.2) }), zoomL, h('button', { class: 'tbb', html: I.U.zoomin, onclick: () => zoom(scale * 1.2) }), h('button', { class: 'tbb', text: 'Fit width', onclick: () => fit() }), h('button', { class: 'tbb', html: I.U.rotate, onclick: () => { rot = (rot + 90) % 360; render(); } }),
        h('div', { style: { flex: 1 } }), q, h('button', { class: 'tbb', html: I.U.doc + 'Print', onclick: () => path && TriPrint.file(path) }));
      win.body.append(bar, h('div', { class: 'pdfv' }, thumbs, pages));
      const cur = () => { const all = [...pages.children]; const top = pages.scrollTop + 40; let i = 0; all.forEach((p, j) => { if (p.offsetTop <= top) i = j; }); return i + 1; };
      pages.addEventListener('scroll', Tri.debounce(() => { pgIn.value = cur(); thumbs.querySelectorAll('canvas').forEach((c, i) => c.classList.toggle('on', i === cur() - 1)); }, 60));
      pgIn.onchange = () => go(+pgIn.value);
      function go(n) { if (!doc) return; n = Math.max(1, Math.min(doc.numPages, n)); const el = pages.children[n - 1]; if (el) pages.scrollTop = el.offsetTop - 10; }
      function zoom(s) { const p = cur(); scale = Math.max(.3, Math.min(5, s)); render().then(() => go(p)); }
      async function fit() { if (!doc) return; const pg = await doc.getPage(1); const vp = pg.getViewport({ scale: 1, rotation: rot }); zoom((pages.clientWidth - 40) / vp.width); }
      let obs = null;
      async function render() {
        if (!doc) return; zoomL.textContent = Math.round(scale * 100) + '%'; pages.innerHTML = ''; obs && obs.disconnect();
        obs = new IntersectionObserver(es => es.forEach(async en => { if (!en.isIntersecting || en.target._done) return; en.target._done = true; const pg = await doc.getPage(en.target._n); const vp = pg.getViewport({ scale: scale * devicePixelRatio, rotation: rot }); const c = h('canvas', { width: vp.width, height: vp.height, style: { width: vp.width / devicePixelRatio + 'px', height: vp.height / devicePixelRatio + 'px' } }); en.target.prepend(c); await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; }), { root: pages, rootMargin: '600px' });
        const first = await doc.getPage(1); const vp1 = first.getViewport({ scale, rotation: rot });
        for (let i = 1; i <= doc.numPages; i++) { const d = h('div', { class: 'pg', style: { width: vp1.width + 'px', height: vp1.height + 'px' } }); d._n = i; pages.append(d); obs.observe(d); }
      }
      async function drawThumbs() { thumbs.innerHTML = ''; for (let i = 1; i <= Math.min(doc.numPages, 300); i++) { const c = h('canvas', { onclick: () => go(i) }); thumbs.append(c); if (i <= 40) { const pg = await doc.getPage(i); const vp = pg.getViewport({ scale: .22 }); c.width = vp.width; c.height = vp.height; pg.render({ canvasContext: c.getContext('2d'), viewport: vp }); } } }
      async function load(p) {
        path = p; try { const pdfjs = await TriLib.pdf(); doc = await pdfjs.getDocument({ data: await (await fetch(API.url(p))).arrayBuffer() }).promise; } catch (e) { pages.innerHTML = ''; pages.append(h('div', { class: 'empty', style: { color: '#fff' }, text: 'Could not open this PDF: ' + e.message })); return; }
        total.textContent = '/ ' + doc.numPages; WM.setTitle(win, baseName(p) + ' — TriPDF'); Settings.addRecent(p); await render(); setTimeout(fit, 50); drawThumbs();
      }
      let texts = null;
      q.addEventListener('keydown', async e => { if (e.key !== 'Enter' || !doc || !q.value) return; const s = q.value.toLowerCase();
        if (!texts) { texts = []; for (let i = 1; i <= doc.numPages; i++) { const t = await (await doc.getPage(i)).getTextContent(); texts.push(t.items.map(x => x.str).join(' ').toLowerCase()); } }
        const start = cur(); for (let k = 0; k < doc.numPages; k++) { const i = (start - 1 + k + (e.shiftKey ? doc.numPages - 1 : 1)) % doc.numPages; if (texts[i].includes(s)) { go(i + 1); Notify.push({ title: `Found on page ${i + 1}`, silent: true, timeout: 1500 }); return; } } Notify.push({ title: 'Not found', body: q.value, silent: true, timeout: 2000 }); });
      win.onargs = a => a.path && load(a.path);
      if (path) load(path); else pages.append(h('div', { class: 'empty', style: { color: '#ddd' }, text: 'Open a PDF file to read it.' }));
    } });
  Tri.fileApps.add('pdf', ['pdf'], { primary: true });

  // ============================================================ office (42): TriSlides + Word and Excel files
  const THEMES = { light: { bg: '#ffffff', fg: '#1f2330', ac: '#ff8a3d' }, dark: { bg: '#15171f', fg: '#f1f2f6', ac: '#ff8a3d' }, storm: { bg: 'linear-gradient(160deg,#0b1a33,#243b6b)', fg: '#eaf2ff', ac: '#6fb4ff' }, sunrise: { bg: 'linear-gradient(160deg,#ffb36b,#ff5f6d)', fg: '#2a0f12', ac: '#ffffff' }, forest: { bg: 'linear-gradient(160deg,#0f2d1f,#2e6b45)', fg: '#eefcf2', ac: '#a6f3b6' }, paper: { bg: '#f6f1e7', fg: '#3b3226', ac: '#b5541c' } };
  Apps.register('slides', { name: 'TriSlides', keywords: 'presentation slides powerpoint deck present show talk', icon: () => ti('#ea580c', '#7c2d12', '📊'), width: 1200, height: 760,
    launch(win, args) {
      let path = args.path || null, dirty = false, deck = { theme: 'light', slides: [] }, at = 0;
      const rail = h('div', { class: 'rail' }), stage = h('div', { class: 'stage' });
      const title = () => WM.setTitle(win, (dirty ? '• ' : '') + (path ? baseName(path) : 'New presentation') + ' — TriSlides');
      const themeSel = h('select', { class: 'select' }, Object.keys(THEMES).map(k => h('option', { value: k, text: k[0].toUpperCase() + k.slice(1) }))); themeSel.onchange = () => { deck.theme = themeSel.value; touch(); };
      const bar = h('div', { class: 'toolbar', style: { gap: '6px' } }, h('button', { class: 'tbb', html: I.U.open + 'Open', onclick: async () => { const p = await filePicker({ mode: 'open', host: win.body, filter: ['trislides', 'pptx'] }); if (p) load(p); } }), h('button', { class: 'tbb', html: I.U.save + 'Save', onclick: () => save() }), h('div', { class: 'sep' }),
        h('button', { class: 'tbb', html: I.U.plus + 'New slide', onclick: () => { deck.slides.splice(at + 1, 0, blank('content')); at++; touch(); } }), h('button', { class: 'tbb', text: 'T Text box', onclick: () => { cur().boxes.push({ t: 'text', x: 120, y: 200, w: 500, h: 80, s: 'New text', k: 'body' }); touch(); } }),
        h('button', { class: 'tbb', text: '🖼 Picture', onclick: async () => { const p = await filePicker({ mode: 'open', host: win.body, start: `/Users/${me()}/Pictures` }); if (!p) return; const blob = await (await fetch(API.url(p))).blob(); const r = new FileReader(); r.onload = () => { cur().boxes.push({ t: 'img', x: 520, y: 140, w: 380, h: 300, src: r.result }); touch(); }; r.readAsDataURL(blob); } }),
        h('button', { class: 'tbb', html: I.U.trash + 'Delete slide', onclick: () => { if (deck.slides.length < 2) return; deck.slides.splice(at, 1); at = Math.max(0, at - 1); touch(); } }), h('span', { class: 'small muted', text: 'Theme' }), themeSel, h('div', { style: { flex: 1 } }),
        h('button', { class: 'tbb', html: I.U.doc + 'Print / PDF', onclick: printDeck }), h('button', { class: 'btn primary', html: '▶ Present', onclick: () => present(0) }));
      win.body.append(bar, h('div', { class: 'slides' }, rail, stage));
      const blank = kind => ({ boxes: kind === 'title' ? [{ t: 'text', k: 'title', x: 80, y: 190, w: 800, h: 90, s: 'Presentation title' }, { t: 'text', k: 'body', x: 80, y: 290, w: 800, h: 60, s: 'Your name · date' }] : [{ t: 'text', k: 'title', x: 60, y: 40, w: 840, h: 80, s: 'Slide title' }, { t: 'text', k: 'body', x: 60, y: 140, w: 840, h: 340, s: '• First point\n• Second point\n• Third point' }] });
      const cur = () => deck.slides[at];
      const touch = () => { dirty = true; title(); draw(); };
      function slideEl(s, edit) {
        const th = THEMES[deck.theme] || THEMES.light; const el = h('div', { class: 'sl', style: { background: th.bg, color: th.fg } });
        for (const b of s.boxes) {
          const box = h('div', { class: 'box ' + (b.k || ''), style: { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px', color: b.k === 'title' ? th.fg : th.fg, whiteSpace: 'pre-wrap', borderBottom: b.k === 'title' ? `0` : '' } });
          if (b.t === 'img') box.append(h('img', { src: b.src })); else box.textContent = b.s;
          if (b.k === 'title' && edit !== 'mini') box.style.textShadow = 'none';
          if (edit === true) {
            if (b.t === 'text') { box.contentEditable = 'true'; box.oninput = () => { b.s = box.innerText; dirty = true; title(); drawRail(); }; }
            box.onmousedown = e => { if (e.target.classList.contains('rs') || (b.t === 'text' && document.activeElement === box && !e.altKey)) return; if (b.t === 'text' && !e.altKey && e.detail < 2) { /* click to edit; Alt+drag moves */ if (e.target === box && b.t === 'text') return; } const sx = e.clientX, sy = e.clientY, ox = b.x, oy = b.y, sc = el.getBoundingClientRect().width / 960;
              const mm = ev => { b.x = Math.round(ox + (ev.clientX - sx) / sc); b.y = Math.round(oy + (ev.clientY - sy) / sc); box.style.left = b.x + 'px'; box.style.top = b.y + 'px'; }; const mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); touch(); }; addEventListener('mousemove', mm); addEventListener('mouseup', mu); e.preventDefault(); };
            const rs = h('div', { class: 'rs' }); rs.onmousedown = e => { e.stopPropagation(); e.preventDefault(); const sx = e.clientX, sy = e.clientY, ow = b.w, oh = b.h, sc = el.getBoundingClientRect().width / 960; const mm = ev => { b.w = Math.max(40, Math.round(ow + (ev.clientX - sx) / sc)); b.h = Math.max(30, Math.round(oh + (ev.clientY - sy) / sc)); box.style.width = b.w + 'px'; box.style.height = b.h + 'px'; }; const mu = () => { removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); touch(); }; addEventListener('mousemove', mm); addEventListener('mouseup', mu); };
            box.append(rs);
            box.oncontextmenu = e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Move (or hold Alt and drag)', disabled: true }, { label: 'Delete', icon: I.U.trash, run: () => { s.boxes.splice(s.boxes.indexOf(b), 1); touch(); } }, b.t === 'text' ? { label: b.k === 'title' ? 'Make normal text' : 'Make a title', run: () => { b.k = b.k === 'title' ? 'body' : 'title'; touch(); } } : null]); };
          }
          el.append(box);
        }
        return el;
      }
      function drawRail() { rail.innerHTML = ''; deck.slides.forEach((s, i) => { const m = h('div', { class: 'mini' + (i === at ? ' on' : ''), onclick: () => { at = i; draw(); } }); const e = slideEl(s, 'mini'); e.style.transform = 'scale(' + (156 / 960) + ')'; m.append(e); m.draggable = true; m.ondragstart = ev => ev.dataTransfer.setData('text/slide', i); m.ondragover = ev => ev.preventDefault(); m.ondrop = ev => { const f = +ev.dataTransfer.getData('text/slide'); const [x] = deck.slides.splice(f, 1); deck.slides.splice(i, 0, x); at = i; touch(); }; rail.append(m); }); }
      function draw() { themeSel.value = deck.theme; drawRail(); stage.innerHTML = ''; if (!cur()) return; const e = slideEl(cur(), true); const sc = Math.min(1, (stage.clientWidth - 40) / 960, (stage.clientHeight - 40) / 540); e.style.transform = `scale(${sc})`; e.style.transformOrigin = 'center'; stage.append(e); }
      new ResizeObserver(Tri.debounce(draw, 80)).observe(stage);
      function present(i) {
        let k = i; const ov = h('div', { id: 'present' }); const cnt = h('div', { class: 'cnt' }); document.body.append(ov); ov.requestFullscreen && ov.requestFullscreen().catch(() => {});
        const show = () => { ov.innerHTML = ''; const e = slideEl(deck.slides[k], false); const sc = Math.min(innerWidth / 960, innerHeight / 540); e.style.transform = `scale(${sc})`; ov.append(e, cnt); cnt.textContent = `${k + 1} / ${deck.slides.length}`; };
        const end = () => { ov.remove(); document.removeEventListener('keydown', key, true); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
        const key = e => { e.preventDefault(); e.stopPropagation(); if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { if (k < deck.slides.length - 1) { k++; show(); } else end(); } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { if (k > 0) { k--; show(); } } else if (e.key === 'Escape') end(); else if (e.key === 'Home') { k = 0; show(); } };
        ov.onclick = () => { if (k < deck.slides.length - 1) { k++; show(); } else end(); }; document.addEventListener('keydown', key, true); show();
      }
      function printDeck() { const f = h('iframe', { style: { position: 'fixed', width: 0, height: 0, border: 0 } }); document.body.append(f); const d = f.contentDocument; d.open(); d.write(`<style>@page{size:960px 540px;margin:0}body{margin:0}.sl{page-break-after:always;position:relative;width:960px;height:540px;overflow:hidden;font-family:Inter,Segoe UI,sans-serif}.box{position:absolute;padding:6px 10px;white-space:pre-wrap}.title{font-size:48px;font-weight:700}.body{font-size:26px;line-height:1.4}img{width:100%;height:100%;object-fit:contain}</style>` + deck.slides.map(s => slideEl(s, false).outerHTML).join('')); d.close(); setTimeout(() => { f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }, 400); }
      async function save() { if (!path) { const p = await filePicker({ mode: 'save', host: win.body, name: 'Presentation.trislides' }); if (!p) return; path = /\.trislides$/.test(p) ? p : p + '.trislides'; } await API.writeJSON(path, { trislides: 1, ...deck }); dirty = false; title(); Bus.emit('fs:changed', parentPath(path)); }
      async function load(p) {
        if (/\.pptx$/i.test(p)) { // take the text out of a PowerPoint file (one slide each)
          try { const zip = await TriZip.read(await (await fetch(API.url(p))).arrayBuffer()); const sl = zip.filter(e => /^ppt\/slides\/slide\d+\.xml$/.test(e.name)).sort((a, b) => parseInt(a.name.match(/\d+/)) - parseInt(b.name.match(/\d+/)));
            deck = { theme: 'light', slides: [] }; for (const e of sl) { const x = new TextDecoder().decode(await e.get()); const paras = [...x.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map(m => [...m[1].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(t => t[1]).join('')).filter(Boolean); deck.slides.push({ boxes: [{ t: 'text', k: 'title', x: 60, y: 40, w: 840, h: 80, s: paras[0] || '' }, { t: 'text', k: 'body', x: 60, y: 140, w: 840, h: 340, s: paras.slice(1).map(l => '• ' + l).join('\n') }] }); }
            path = p.replace(/\.pptx$/i, '.trislides'); dirty = true; Notify.push({ app: 'TriSlides', title: 'Opened the text of ' + baseName(p), body: 'Pictures and layouts are not copied. Save keeps it as ' + baseName(path) + '.' });
          } catch (e) { return Notify.push({ title: 'Could not open this PowerPoint file', body: e.message }); } }
        else { const j = await API.readJSON(p, null); if (!j) return; deck = { theme: j.theme || 'light', slides: j.slides || [] }; path = p; dirty = false; }
        at = 0; title(); draw();
      }
      win.el.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 's') { e.preventDefault(); save(); } if (e.key === 'F5') { e.preventDefault(); present(e.shiftKey ? at : 0); } });
      if (args.path) load(args.path); else { deck.slides = [blank('title'), blank('content')]; title(); setTimeout(draw, 30); }
    } });
  Tri.fileApps.add('slides', ['trislides', 'pptx'], { primary: true });
  // Word and Excel files: open them in TriWrite / TriGrid (a copy in TrimangeesOS format is made next to the original)
  Tri.fileApps.add('write', ['docx'], { key: 'write-docx', primary: true, label: 'TriWrite', open: async p => { try { const m = await TriLib.mammoth(); const r = await m.convertToHtml({ arrayBuffer: await (await fetch(API.url(p))).arrayBuffer() }); const out = p.replace(/\.docx$/i, '.tridoc'); if (!(await API.exists(out))) await API.write(out, r.value); else if (!(await confirmBox('Open the Word file again?', `${baseName(out)} already exists. Replace it with a fresh copy of ${baseName(p)}?`, null, 'Replace'))) return Apps.open('write', { path: out }); else await API.write(out, r.value); Bus.emit('fs:changed', parentPath(p)); Apps.open('write', { path: out }); Notify.push({ app: 'TriWrite', title: 'Opened ' + baseName(p), body: 'Your edits are saved in ' + baseName(out) + '. The Word file stays as it was.', silent: true }); } catch (e) { Notify.push({ title: 'Could not open the Word file', body: e.message }); } } });
  Tri.fileApps.add('grid', ['xlsx', 'xls', 'ods'], { key: 'grid-xlsx', primary: true, label: 'TriGrid', open: async p => { try { const X = await TriLib.xlsx(); const wb = X.read(await (await fetch(API.url(p))).arrayBuffer()); let name = wb.SheetNames[0]; if (wb.SheetNames.length > 1) { const s = h('select', { class: 'select' }, wb.SheetNames.map(n => h('option', { value: n, text: n }))); if (!(await dialog({ title: 'Which sheet?', body: s, buttons: [{ label: 'Open', primary: true, value: true }, { label: 'Cancel', value: false }] }))) return; name = s.value; } const out = p.replace(/\.(xlsx|xls|ods)$/i, (wb.SheetNames.length > 1 ? ' - ' + name.replace(/[\\/:*?"<>|]/g, '') : '') + '.csv'); await API.write(out, X.utils.sheet_to_csv(wb.Sheets[name])); Bus.emit('fs:changed', parentPath(p)); Apps.open('grid', { path: out }); Notify.push({ app: 'TriGrid', title: 'Opened ' + baseName(p), body: 'Edits are saved in ' + baseName(out) + ' (formulas become their values).', silent: true }); } catch (e) { Notify.push({ title: 'Could not open the Excel file', body: e.message }); } } });
  Tri.fileApps.add('studio', ['csv'], {});
  window.TriOffice = { async csvToXlsx(csvPath) { const X = await TriLib.xlsx(); const wb = X.read(await API.readText(csvPath), { type: 'string' }); const out = X.write(wb, { type: 'array', bookType: 'xlsx' }); const p = csvPath.replace(/\.csv$/i, '.xlsx'); await API.write(p, new Blob([out])); Bus.emit('fs:changed', parentPath(p)); return p; } };

  // ============================================================ TriKeys: password manager (46)
  const VF = () => `/Users/${me()}/.tri/passwords.vault`;
  const enc2 = new TextEncoder(), dec2 = new TextDecoder();
  async function vkey(pw, salt) { const k = await crypto.subtle.importKey('raw', enc2.encode(pw), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  const genPw = (n = 18, sym = true) => { const cs = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789' + (sym ? '!@#$%^&*-_=+?' : ''); const a = crypto.getRandomValues(new Uint32Array(n)); return [...a].map(x => cs[x % cs.length]).join(''); };
  const strength = p => { let s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (p.length >= 16) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^\w]/.test(p)) s++; return Math.min(5, s); };
  Apps.register('passwords', { name: 'TriKeys', keywords: 'password manager passwords login vault generator keys secure', icon: () => ti('#7c3aed', '#2e1065', '🔑'), width: 820, height: 600, single: true,
    launch(win) {
      let key = null, data = null, salt = null, idle = 0;
      const body = h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 } }); win.body.append(body);
      const lockNow = () => { key = null; data = null; draw(); };
      const bump = () => { idle = Date.now(); };
      const it = setInterval(() => { if (!win.el.isConnected) return clearInterval(it); if (key && Date.now() - idle > 5 * 60000) lockNow(); }, 20000); win.el.addEventListener('mousemove', bump); win.el.addEventListener('keydown', bump);
      async function persist() { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc2.encode(JSON.stringify(data)))); await API.writeJSON(VF(), { v: 1, salt: btoa(String.fromCharCode(...salt)), iv: btoa(String.fromCharCode(...iv)), data: btoa(String.fromCharCode.apply(null, c)) }); }
      async function unlock(pw) { const f = await API.readJSON(VF(), null); salt = f ? Uint8Array.from(atob(f.salt), c => c.charCodeAt(0)) : crypto.getRandomValues(new Uint8Array(16)); key = await vkey(pw, salt);
        if (!f) { data = { items: [] }; await persist(); return true; }
        try { data = JSON.parse(dec2.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: Uint8Array.from(atob(f.iv), c => c.charCodeAt(0)) }, key, Uint8Array.from(atob(f.data), c => c.charCodeAt(0))))); bump(); return true; } catch { key = null; return false; } }
      const copy = (t, what) => { navigator.clipboard.writeText(t); Notify.push({ app: 'TriKeys', title: what + ' copied', body: 'It is cleared from the clipboard in 30 seconds.', silent: true, timeout: 2500 }); setTimeout(() => navigator.clipboard.readText().then(x => x === t && navigator.clipboard.writeText('')).catch(() => {}), 30000); };
      async function draw() {
        body.innerHTML = '';
        if (!key) { const exists = await API.exists(VF()); const pw = h('input', { class: 'input', type: 'password', placeholder: exists ? 'Master password' : 'Choose a master password', style: { width: '280px' } }); const pw2 = exists ? null : h('input', { class: 'input', type: 'password', placeholder: 'Type it again', style: { width: '280px' } });
          const go = async () => { if (!exists && (pw.value.length < 8 || pw.value !== pw2.value)) return Notify.push({ title: pw.value.length < 8 ? 'Use at least 8 characters' : 'The two passwords are different' }); if (await unlock(pw.value)) draw(); else { pw.value = ''; Notify.push({ title: 'Wrong master password' }); } };
          pw.onkeydown = e => e.key === 'Enter' && (pw2 ? pw2.focus() : go()); if (pw2) pw2.onkeydown = e => e.key === 'Enter' && go();
          body.append(h('div', { style: { margin: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center', textAlign: 'center', maxWidth: '380px' } }, h('div', { style: { fontSize: '50px' }, text: '🔑' }), h('h2', { style: { margin: 0 }, text: exists ? 'TriKeys is locked' : 'Set up TriKeys' }), h('div', { class: 'muted small', text: exists ? 'Enter your master password.' : 'One master password protects all your passwords (AES-256). If you forget it, nobody can get them back — not even TrimangeesOS.' }), pw, pw2, h('button', { class: 'btn primary', text: exists ? 'Unlock' : 'Create', onclick: go })));
          setTimeout(() => pw.focus(), 50); return; }
        const q = h('input', { class: 'input', placeholder: 'Search', style: { width: '240px' } }); const list = h('div', { class: 'pw-list' });
        const drawList = () => { list.innerHTML = ''; const s = q.value.toLowerCase(); const items = data.items.filter(x => !s || (x.site + ' ' + x.user).toLowerCase().includes(s)).sort((a, b) => a.site.localeCompare(b.site));
          if (!items.length) list.append(h('div', { class: 'empty', text: data.items.length ? 'No matches.' : 'No passwords yet. Press "Add".' }));
          for (const x of items) { const c = `hsl(${[...x.site].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 360},55%,45%)`;
            list.append(h('div', { class: 'pw-item', ondblclick: () => edit(x) }, h('div', { class: 'av', style: { background: c }, text: (x.site[0] || '?').toUpperCase() }), h('div', { class: 'grow' }, h('b', { text: x.site }), h('span', { class: 'small muted', text: x.user })),
              h('button', { class: 'btn', text: 'Copy user', onclick: () => copy(x.user, 'User name') }), h('button', { class: 'btn primary', text: 'Copy password', onclick: () => copy(x.pw, 'Password') }), h('button', { class: 'iconbtn', html: I.U.edit, onclick: () => edit(x) }))); } };
        q.oninput = drawList;
        body.append(h('div', { class: 'toolbar', style: { gap: '6px' } }, q, h('button', { class: 'btn primary', html: I.U.plus + 'Add', onclick: () => edit(null) }), h('button', { class: 'tbb', text: '🎲 Make a password', onclick: () => copy(genPw(), 'A new strong password') }), window.TriKeysCheck ? h('button', { class: 'tbb', text: '🛡 Check passwords', onclick: () => TriKeysCheck(data.items, win.body) }) : null, h('div', { style: { flex: 1 } }), h('span', { class: 'small muted', text: data.items.length + ' saved' }), h('button', { class: 'tbb', html: I.U.lock + 'Lock', onclick: lockNow })), list);
        drawList();
      }
      async function edit(x) {
        const n = x || { site: '', user: '', pw: genPw(), notes: '' };
        const site = h('input', { class: 'input', value: n.site, placeholder: 'Website or app (e.g. github.com)' }), user = h('input', { class: 'input', value: n.user, placeholder: 'User name or email' }), pw = h('input', { class: 'input', value: n.pw, style: { fontFamily: 'Consolas, monospace' } }), notes = h('textarea', { class: 'input', rows: 3, placeholder: 'Notes (optional)' }, n.notes);
        const bar = h('div', { class: 'pw-str' }, h('i')); const upd = () => { const s = strength(pw.value); bar.firstChild.style.width = s * 20 + '%'; bar.firstChild.style.background = ['#e5484d', '#e5484d', '#f76b15', '#ffc53d', '#46a758', '#46a758'][s]; }; pw.oninput = upd; upd();
        const b = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px', width: '380px' } }, site, user, h('div', { style: { display: 'flex', gap: '6px' } }, pw, h('button', { class: 'btn', text: '🎲', title: 'Make a new one', onclick: () => { pw.value = genPw(); upd(); } })), bar, notes);
        const r = await dialog({ title: x ? 'Edit' : 'Add a password', body: b, host: win.body, buttons: [{ label: 'Save', primary: true, value: 'save' }, x ? { label: 'Delete', value: 'del' } : null, { label: 'Cancel', value: null }].filter(Boolean) });
        if (r === 'del' && await confirmBox('Delete ' + n.site + '?', '', win.body, 'Delete')) { data.items = data.items.filter(i => i !== x); await persist(); return draw(); }
        if (r !== 'save' || !site.value.trim()) return;
        Object.assign(n, { site: site.value.trim(), user: user.value.trim(), pw: pw.value, notes: notes.value, t: Date.now() }); if (!x) data.items.push(n); await persist(); draw();
      }
      draw();
    } });

  // ============================================================ TriGraph: graphing calculator (47)
  const COLORS = ['#ff8a3d', '#4aa8ff', '#46d160', '#e5484d', '#b77cff', '#ffd43b', '#12a594'];
  function compile(expr, params) {
    let s = String(expr).trim().replace(/^y\s*=\s*/i, '').replace(/^f\(x\)\s*=\s*/i, '');
    if (!s) return null;
    s = s.replace(/\s+/g, '').replace(/π|pi/gi, 'PI').replace(/\^/g, '**').replace(/(\d)([a-zA-Z(])/g, '$1*$2').replace(/\)(\(|[a-zA-Z\d])/g, ')*$1').replace(/x(\()/g, 'x*$1');
    if (/[^\w+\-*/().,*]/.test(s)) throw new Error('Unknown symbol');
    const allowed = new Set(['x', 'PI', 'E', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sqrt', 'abs', 'log', 'ln', 'exp', 'floor', 'ceil', 'round', 'min', 'max', 'sinh', 'cosh', 'tanh', 'sign', 'pow', ...Object.keys(params)]);
    for (const w of s.match(/[a-zA-Z_]\w*/g) || []) if (!allowed.has(w)) throw new Error('Unknown: ' + w);
    const f = new Function('x', ...Object.keys(params), `const {PI,E,sin,cos,tan,asin,acos,atan,sqrt,abs,exp,floor,ceil,round,min,max,sinh,cosh,tanh,sign,pow}=Math; const log=Math.log10, ln=Math.log; return (${s});`);
    return x => f(x, ...Object.values(params));
  }
  Apps.register('graph', { name: 'TriGraph', keywords: 'graph graphing calculator plot function math maths equation desmos', icon: () => ti('#059669', '#064e3b', '📈'), width: 1100, height: 720,
    launch(win) {
      const st = Settings.get('graphState') || { fx: ['sin(x)', 'x^2/4 - 2', ''], params: { a: 1 } };
      let cx = 0, cy = 0, sc = 50; const cv = h('canvas'); const side = h('div', { class: 'fx' }); const info = h('div', { class: 'info muted' });
      win.body.append(h('div', { class: 'gr' }, side, cv));
      const rows = []; let fns = [];
      function drawSide() {
        side.innerHTML = ''; side.append(h('b', { text: 'Functions' }));
        st.fx.forEach((f, i) => { const inp = h('input', { class: 'input', value: f, placeholder: 'y = …  e.g. 2x+1, sin(x), a*x^2' }); const err = h('div', { class: 'small', style: { color: '#ff7b72', minHeight: '0' } });
          inp.oninput = () => { st.fx[i] = inp.value; if (i === st.fx.length - 1 && inp.value) { st.fx.push(''); drawSide(); side.querySelectorAll('input')[i].focus(); } build(); save(); };
          side.append(h('div', { class: 'f' }, h('i', { style: { background: COLORS[i % COLORS.length] } }), inp, h('button', { class: 'iconbtn', html: I.U.x, onclick: () => { st.fx.splice(i, 1); if (!st.fx.length) st.fx.push(''); drawSide(); build(); save(); } })), err); rows[i] = err; });
        side.append(h('b', { style: { marginTop: '8px' }, text: 'Sliders' }));
        for (const [k, v] of Object.entries(st.params)) { const r = h('input', { type: 'range', min: -10, max: 10, step: .1, value: v, style: { flex: 1 } }); const lbl = h('span', { style: { width: '60px', fontFamily: 'Consolas' }, text: k + ' = ' + v }); r.oninput = () => { st.params[k] = +r.value; lbl.textContent = k + ' = ' + r.value; build(); save(); }; side.append(h('div', { class: 'f' }, lbl, r)); }
        side.append(h('button', { class: 'tbb', text: '＋ slider', onclick: async () => { const n = await promptBox('Slider name (one letter, like b)', 'b', win.body); if (n && /^[a-wyz]$/.test(n)) { st.params[n] = 1; drawSide(); save(); } } }), h('div', { style: { flex: 1 } }), info, h('button', { class: 'tbb', text: 'Reset view', onclick: () => { cx = 0; cy = 0; sc = 50; plot(); } }), h('button', { class: 'tbb', text: '💾 Save picture', onclick: async () => { const p = `/Users/${me()}/Pictures/Graph ${TriDateName()}.png`; await API.write(p, await new Promise(r => cv.toBlob(r))); Notify.push({ title: 'Saved', body: baseName(p), silent: true }); } }));
        build();
      }
      const save = Tri.debounce(() => Settings.set('graphState', st), 800);
      function build() { fns = st.fx.map((f, i) => { try { const c = compile(f, st.params); if (rows[i]) rows[i].textContent = ''; return c; } catch (e) { if (rows[i]) rows[i].textContent = e.message; return null; } }); plot(); }
      let mouse = null;
      function plot() {
        const W = cv.clientWidth, H = cv.clientHeight; if (!W) return; cv.width = W * devicePixelRatio; cv.height = H * devicePixelRatio; const g = cv.getContext('2d'); g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
        const dark = !document.body.classList.contains('light'); g.fillStyle = dark ? '#12141c' : '#fff'; g.fillRect(0, 0, W, H);
        const X = x => W / 2 + (x - cx) * sc, Y = y => H / 2 - (y - cy) * sc;
        const step = [1, 2, 5, 10, 20, 50, 100].map(s => s * 10 ** Math.floor(Math.log10(40 / sc))).find(s => s * sc >= 40) || 1;
        g.lineWidth = 1; g.font = '11px Inter, sans-serif'; g.fillStyle = dark ? '#8a90a2' : '#667';
        for (let x = Math.floor((cx - W / 2 / sc) / step) * step; X(x) < W; x += step) { g.strokeStyle = dark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); if (Math.abs(x) > 1e-9) g.fillText(+x.toPrecision(4), X(x) + 3, Math.min(H - 4, Math.max(12, Y(0) + 13))); }
        for (let y = Math.floor((cy - H / 2 / sc) / step) * step; Y(y) > 0; y += step) { g.strokeStyle = dark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(W, Y(y)); g.stroke(); if (Math.abs(y) > 1e-9) g.fillText(+y.toPrecision(4), Math.min(W - 30, Math.max(3, X(0) + 4)), Y(y) - 3); }
        g.strokeStyle = dark ? '#8a90a2' : '#445'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, Y(0)); g.lineTo(W, Y(0)); g.moveTo(X(0), 0); g.lineTo(X(0), H); g.stroke();
        fns.forEach((f, i) => { if (!f) return; g.strokeStyle = COLORS[i % COLORS.length]; g.lineWidth = 2.4; g.beginPath(); let pen = false, last = null;
          for (let px = 0; px <= W; px += 1) { const x = cx + (px - W / 2) / sc; let y; try { y = f(x); } catch { y = NaN; } if (!isFinite(y) || (last !== null && Math.abs(y - last) * sc > H * 2)) { pen = false; last = null; continue; } const py = Y(y); pen ? g.lineTo(px, py) : g.moveTo(px, py); pen = true; last = y; } g.stroke(); });
        if (mouse) { const x = cx + (mouse[0] - W / 2) / sc; const txt = ['x = ' + x.toFixed(3)]; fns.forEach((f, i) => { if (!f) return; const y = f(x); if (isFinite(y)) { g.fillStyle = COLORS[i % COLORS.length]; g.beginPath(); g.arc(X(x), Y(y), 4.5, 0, 7); g.fill(); txt.push(`y${i + 1} = ${y.toFixed(3)}`); } });
          // roots near the mouse
          info.innerHTML = esc(txt.join('\n')).replace(/\n/g, '<br>'); }
      }
      cv.addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); mouse = [e.clientX - r.left, e.clientY - r.top]; if (!drag) plot(); });
      cv.addEventListener('mouseleave', () => { mouse = null; plot(); });
      let drag = null; cv.addEventListener('mousedown', e => { drag = [e.clientX, e.clientY, cx, cy]; cv.style.cursor = 'grabbing'; });
      addEventListener('mouseup', () => { drag = null; cv.style.cursor = 'grab'; });
      addEventListener('mousemove', e => { if (!drag || !cv.isConnected) return; cx = drag[2] - (e.clientX - drag[0]) / sc; cy = drag[3] + (e.clientY - drag[1]) / sc; plot(); });
      cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); const mx = cx + (e.clientX - r.left - r.width / 2) / sc, my = cy - (e.clientY - r.top - r.height / 2) / sc; const k = e.deltaY < 0 ? 1.15 : 1 / 1.15; sc = Math.max(.5, Math.min(5000, sc * k)); cx = mx - (e.clientX - r.left - r.width / 2) / sc; cy = my + (e.clientY - r.top - r.height / 2) / sc; plot(); }, { passive: false });
      new ResizeObserver(() => plot()).observe(cv); drawSide();
    } });

  // ============================================================ TriMaps (48)
  Apps.register('maps', { name: 'TriMaps', keywords: 'map maps directions route location places satellite radar navigate openstreetmap', icon: () => ti('#16a34a', '#14532d', '🗺️'), width: 1150, height: 760,
    async launch(win, args) {
      const box = h('div', { class: 'mapw' }); win.body.append(box);
      let L; try { L = await TriLib.leaflet(); } catch (e) { box.append(h('div', { class: 'empty', text: e.message })); return; }
      const city = Settings.get('city') || { lat: 12.9698, lon: 77.75 };
      const m = L.map(box, { zoomControl: true, attributionControl: true }).setView([city.lat, city.lon], 13);
      const layers = { Map: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }), Satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Esri' }), Terrain: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenTopoMap' }) };
      let base = layers[Settings.get('mapLayer') || 'Map'] || layers.Map; base.addTo(m);
      // 2.9.9.1: say so when the map pictures can't load (no internet) instead of showing an empty grey map
      const offNote = h('div', { style: { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', zIndex: 500, background: 'rgba(20,22,30,.9)', color: '#eee', padding: '14px 18px', borderRadius: '12px', textAlign: 'center', fontSize: '13px', lineHeight: 1.5, display: 'none', pointerEvents: 'none' }, html: '<div style="font-size:26px">🗺</div><b>The map needs the internet</b><div>Saved places and searches come back when you\'re online.</div>' });
      box.append(offNote); let tErr = 0, tOk = 0;
      Object.values(layers).forEach(l => { l.on('tileerror', () => { tErr++; if (tErr >= 4 && !tOk) offNote.style.display = ''; }); l.on('tileload', () => { tOk++; offNote.style.display = 'none'; }); });
      let radar = null;
      const lb = h('div', { class: 'map-layers' }); const drawLb = () => { lb.innerHTML = ''; for (const k of Object.keys(layers)) lb.append(h('button', { class: base === layers[k] ? 'on' : '', text: k, onclick: () => { m.removeLayer(base); base = layers[k]; base.addTo(m); if (radar) radar.bringToFront(); Settings.set('mapLayer', k); drawLb(); } })); lb.append(h('button', { class: radar ? 'on' : '', text: '🌧 Rain radar', onclick: toggleRadar })); }; box.append(lb); drawLb();
      async function toggleRadar() { if (radar) { m.removeLayer(radar); radar = null; return drawLb(); } try { const j = JSON.parse(await proxy('https://api.rainviewer.com/public/weather-maps.json')); const f = j.radar.past[j.radar.past.length - 1]; radar = L.tileLayer(`${j.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, { opacity: .7, maxNativeZoom: 10, maxZoom: 19, attribution: 'RainViewer' }).addTo(m); } catch (e) { Notify.push({ title: 'Radar not available', body: e.message }); } drawLb(); }
      const q = h('input', { class: 'input', placeholder: 'Search places (e.g. Lalbagh, Bengaluru)', style: { width: '100%' } }); const res = h('div', { class: 'map-res' });
      const from = h('input', { class: 'input', placeholder: 'From (blank = map centre)', style: { width: '100%' } }), to = h('input', { class: 'input', placeholder: 'To', style: { width: '100%' } }); const mode = h('select', { class: 'select' }, [['driving', '🚗 Car'], ['cycling', '🚲 Bike'], ['foot', '🚶 Walk']].map(([v, l]) => h('option', { value: v, text: l }))); const rinfo = h('div', { class: 'small' });
      const saved = Settings.get('mapPlaces') || []; const sv = h('div', { class: 'map-res' });
      const drawSaved = () => { sv.innerHTML = ''; saved.forEach((p, i) => sv.append(h('div', { text: '⭐ ' + p.name, onclick: () => { m.setView([p.lat, p.lon], 16); L.marker([p.lat, p.lon]).addTo(m).bindPopup(p.name).openPopup(); }, oncontextmenu: e => { e.preventDefault(); saved.splice(i, 1); Settings.set('mapPlaces', saved); drawSaved(); } }))); };
      box.append(h('div', { class: 'map-side' }, h('div', { class: 'card' }, q, res), h('details', { class: 'card' }, h('summary', { text: '🧭 Directions' }), h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' } }, from, to, h('div', { style: { display: 'flex', gap: '6px' } }, mode, h('button', { class: 'btn primary', text: 'Go', onclick: route })), rinfo)), h('details', { class: 'card' }, h('summary', { text: '⭐ Saved places (right-click a place on the map to save)' }), sv)));
      drawSaved();
      const geocode = async s => JSON.parse(await proxy('https://nominatim.openstreetmap.org/search?format=json&limit=8&q=' + encodeURIComponent(s)));
      let marker = null;
      q.addEventListener('keydown', async e => { if (e.key !== 'Enter' || !q.value.trim()) return; res.innerHTML = '<div class="muted">Searching…</div>'; try { const l = await geocode(q.value); res.innerHTML = ''; if (!l.length) res.append(h('div', { class: 'muted', text: 'Nothing found.' })); l.forEach(p => res.append(h('div', { text: p.display_name, onclick: () => { m.setView([+p.lat, +p.lon], 16); marker && m.removeLayer(marker); marker = L.marker([+p.lat, +p.lon]).addTo(m).bindPopup(esc(p.display_name.split(',').slice(0, 2).join(','))).openPopup(); to.value = p.display_name.split(',').slice(0, 2).join(','); } }))); } catch (err) { res.innerHTML = ''; res.append(h('div', { class: 'muted', text: err.message })); } });
      let line = null;
      async function route() {
        rinfo.textContent = 'Finding the way…';
        try { const A = from.value.trim() ? (await geocode(from.value))[0] : { lat: m.getCenter().lat, lon: m.getCenter().lng }; const B = (await geocode(to.value))[0]; if (!A || !B) throw new Error('Could not find one of the places.');
          const prof = mode.value === 'foot' ? 'foot' : mode.value === 'cycling' ? 'bike' : 'car';
          const j = JSON.parse(await proxy(`https://router.project-osrm.org/route/v1/${prof === 'car' ? 'driving' : prof}/${A.lon},${A.lat};${B.lon},${B.lat}?overview=full&geometries=geojson`)); const r = j.routes && j.routes[0]; if (!r) throw new Error('No route found.');
          line && m.removeLayer(line); line = L.geoJSON(r.geometry, { style: { color: '#ff8a3d', weight: 6, opacity: .85 } }).addTo(m); m.fitBounds(line.getBounds(), { padding: [40, 40] });
          const mins = prof === 'car' ? r.duration / 60 : r.distance / 1000 / (prof === 'bike' ? 15 : 4.8) * 60; rinfo.innerHTML = `<b>${(r.distance / 1000).toFixed(1)} km</b> · about ${mins >= 60 ? Math.floor(mins / 60) + ' h ' : ''}${Math.round(mins % 60)} min`;
        } catch (e) { rinfo.textContent = e.message; } }
      m.on('contextmenu', async e => { const n = await promptBox('Save this place as', 'My place', win.body); if (!n) return; saved.push({ name: n, lat: e.latlng.lat, lon: e.latlng.lng }); Settings.set('mapPlaces', saved); drawSaved(); L.marker(e.latlng).addTo(m).bindPopup(esc(n)).openPopup(); });
      L.circleMarker([city.lat, city.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#2b7cff', fillOpacity: 1 }).addTo(m).bindPopup(esc(city.name || 'Home'));
      new ResizeObserver(() => m.invalidateSize()).observe(box);
      if (args.q) { q.value = args.q; q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }
    } });

  // ============================================================ TriRadio: internet radio + podcasts (49)
  Apps.register('radio', { name: 'TriRadio', keywords: 'radio podcast podcasts fm music stations listen stream episodes', icon: () => ti('#db2777', '#500724', '📻'), width: 900, height: 680, single: true,
    launch(win) {
      let tab = 'radio'; const audio = h('audio', { controls: true, preload: 'none' }); const nowT = h('b', { text: 'Nothing playing' }), nowS = h('div', { class: 'small muted' });
      const list = h('div', { class: 'list' }); const top = h('div', { class: 'toolbar', style: { gap: '6px' } });
      win.body.append(h('div', { class: 'rad' }, top, list, h('div', { class: 'player' }, h('div', { style: { width: '220px' } }, nowT, nowS), audio)));
      const favs = () => Settings.get('radioFavs') || [], subs = () => Settings.get('podSubs') || [];
      const play = (url, t, s, pos) => { audio.src = url; audio.play().catch(e => Notify.push({ title: 'Could not play', body: e.message })); nowT.textContent = t; nowS.textContent = s || ''; if (pos) audio.currentTime = pos; play.key = url; };
      audio.addEventListener('timeupdate', Tri.debounce(() => { if (tab === 'pod' || play.key) { const p = Settings.get('podPos') || {}; p[play.key] = audio.currentTime; Settings.set('podPos', p); } }, 3000));
      const row = (img, t, s, onclick, extra) => h('div', { class: 'it', onclick }, img ? h('img', { src: img, loading: 'lazy', onerror: e => e.target.replaceWith(h('div', { class: 'ph', text: '📻' })) }) : h('div', { class: 'ph', text: '🎙' }), h('div', { class: 'grow' }, h('b', { text: t }), h('span', { class: 'small muted', text: s || '' })), extra || null);
      async function draw() {
        top.innerHTML = ''; list.innerHTML = '';
        top.append(...[['radio', '📻 Radio'], ['pod', '🎙 Podcasts']].map(([k, l]) => h('button', { class: 'btn' + (tab === k ? ' primary' : ''), text: l, onclick: () => { tab = k; draw(); } })));
        const q = h('input', { class: 'input', placeholder: tab === 'radio' ? 'Search stations (e.g. Radio City, BBC, lofi)' : 'Search podcasts', style: { flex: 1 } }); top.append(q);
        if (tab === 'radio') {
          const search = async s => { list.innerHTML = '<div class="muted">Loading…</div>'; try { const url = s ? `https://de1.api.radio-browser.info/json/stations/search?limit=60&hidebroken=true&order=clickcount&reverse=true&name=${encodeURIComponent(s)}` : 'https://de1.api.radio-browser.info/json/stations/search?limit=60&hidebroken=true&order=clickcount&reverse=true&countrycode=IN'; const l = JSON.parse(await proxy(url)); list.innerHTML = ''; list.append(h('div', { class: 'sec-title', text: s ? 'Stations' : 'Popular in India' })); l.forEach(st => list.append(row(st.favicon, st.name.trim(), [st.country, st.tags.split(',').slice(0, 3).join(', '), st.bitrate ? st.bitrate + ' kbps' : ''].filter(Boolean).join(' · '), () => play(st.url_resolved || st.url, st.name.trim(), st.country), h('button', { class: 'iconbtn', text: favs().some(f => f.url === (st.url_resolved || st.url)) ? '★' : '☆', onclick: e => { e.stopPropagation(); const f = favs(); const u = st.url_resolved || st.url; const i = f.findIndex(x => x.url === u); if (i >= 0) f.splice(i, 1); else f.push({ name: st.name.trim(), url: u, img: st.favicon, s: st.country }); Settings.set('radioFavs', f); e.target.textContent = i >= 0 ? '☆' : '★'; } })))); } catch (e) { list.innerHTML = ''; list.append(h('div', { class: 'empty', text: 'Could not load stations: ' + e.message })); } };
          if (favs().length) { list.append(h('div', { class: 'sec-title', text: '★ Favourites' })); favs().forEach(f => list.append(row(f.img, f.name, f.s, () => play(f.url, f.name, f.s)))); }
          q.onkeydown = e => e.key === 'Enter' && search(q.value.trim());
          const fv = [...list.childNodes]; await search(''); list.prepend(...fv);
        } else {
          const showFeed = async (feed, name, img) => { list.innerHTML = '<div class="muted">Loading episodes…</div>'; try { const x = new DOMParser().parseFromString(await proxy(feed), 'text/xml'); const items = [...x.querySelectorAll('item')].slice(0, 80); const pos = Settings.get('podPos') || {}; list.innerHTML = '';
            const subd = subs().some(s => s.feed === feed);
            list.append(h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', padding: '6px' } }, h('button', { class: 'btn', text: '← Back', onclick: draw }), h('b', { style: { flex: 1 }, text: name }), h('button', { class: 'btn' + (subd ? '' : ' primary'), text: subd ? 'Unsubscribe' : 'Subscribe', onclick: () => { const s = subs(); Settings.set('podSubs', subd ? s.filter(z => z.feed !== feed) : [...s, { feed, name, img }]); showFeed(feed, name, img); } })));
            items.forEach(it => { const en = it.querySelector('enclosure'); if (!en) return; const u = en.getAttribute('url'); const t = it.querySelector('title')?.textContent || 'Episode'; const d = it.querySelector('pubDate')?.textContent; const p = pos[u];
              list.append(row(img, t, (d ? new Date(d).toLocaleDateString() : '') + (p ? ' · resume at ' + Math.floor(p / 60) + ' min' : ''), () => play(u, t, name, p), h('button', { class: 'iconbtn', html: I.U.download, title: 'Download to Music › Podcasts', onclick: async e => { e.stopPropagation(); Notify.push({ title: 'Downloading…', body: t, silent: true }); try { const b = await (await fetch(u)).blob(); const dir = `/Users/${me()}/Music/Podcasts`; await API.ensureDir(dir).catch(() => {}); const f = `${dir}/${t.replace(/[\\/:*?"<>|]/g, '').slice(0, 80)}.mp3`; await API.write(f, b); Notify.push({ title: 'Downloaded', body: baseName(f) }); } catch (err) { Notify.push({ title: 'Download failed', body: err.message }); } } }))); }); } catch (e) { list.innerHTML = ''; list.append(h('div', { class: 'empty', text: 'Could not load the podcast: ' + e.message })); } };
          q.onkeydown = async e => { if (e.key !== 'Enter' || !q.value.trim()) return; list.innerHTML = '<div class="muted">Searching…</div>'; try { const j = JSON.parse(await proxy('https://itunes.apple.com/search?media=podcast&limit=40&term=' + encodeURIComponent(q.value))); list.innerHTML = ''; j.results.forEach(p => list.append(row(p.artworkUrl100, p.collectionName, p.artistName + ' · ' + (p.primaryGenreName || ''), () => showFeed(p.feedUrl, p.collectionName, p.artworkUrl100)))); } catch (err) { list.innerHTML = ''; list.append(h('div', { class: 'empty', text: err.message })); } };
          if (!subs().length) list.append(h('div', { class: 'empty', html: 'Search for a podcast above — science, space, stories, anything.<br>Subscribed podcasts show up here.' }));
          else { list.append(h('div', { class: 'sec-title', text: 'Subscribed' })); subs().forEach(s => list.append(row(s.img, s.name, 'Podcast', () => showFeed(s.feed, s.name, s.img)))); }
        }
      }
      Bus.on('shellev', ev => { if (ev.type === 'media' && win.el.isConnected && audio.src && !Apps.get('music')?._playing) { if (ev.k === 'play') audio.paused ? audio.play() : audio.pause(); if (ev.k === 'stop') audio.pause(); } });
      draw();
    } });

  // ============================================================ PC programs in TrimangeesStore (36)
  const CATALOG = [
    ['vlc', 'VLC', '🎬', 'Plays every video and music file', ['vlc'], 'Media'], ['libreoffice', 'LibreOffice', '📝', 'Full office suite: Writer, Calc, Impress — opens .docx .xlsx .pptx', ['libreoffice-writer', 'libreoffice-calc', 'libreoffice-impress', 'libreoffice-gtk3'], 'Office'],
    ['gimp', 'GIMP', '🖌', 'Powerful photo editor', ['gimp'], 'Graphics'], ['inkscape', 'Inkscape', '✒️', 'Vector drawing (SVG, logos, posters)', ['inkscape'], 'Graphics'], ['krita', 'Krita', '🎨', 'Digital painting', ['krita'], 'Graphics'],
    ['audacity', 'Audacity', '🎧', 'Record and edit sound', ['audacity'], 'Media'], ['obs', 'OBS Studio', '🔴', 'Record or stream your screen and camera', ['obs-studio'], 'Media'], ['kdenlive', 'Kdenlive', '🎞', 'Video editor', ['kdenlive'], 'Media'], ['shotcut', 'Shotcut', '✂️', 'Simple video editor', ['shotcut'], 'Media'],
    ['vscode', 'Visual Studio Code', '💠', 'The code editor (from Microsoft)', [], 'Coding', 'https://update.code.visualstudio.com/latest/linux-deb-x64/stable'], ['thonny', 'Thonny', '🐍', 'Python for beginners, with a debugger', ['thonny'], 'Coding'], ['geany', 'Geany', '🪶', 'Light code editor', ['geany'], 'Coding'], ['arduino', 'Arduino IDE', '♾️', 'The classic Arduino editor', ['arduino'], 'Robotics'],
    ['fritzing', 'Fritzing', '🔌', 'Draw breadboard circuits', ['fritzing'], 'Robotics'], ['kicad', 'KiCad', '🟩', 'Design printed circuit boards', ['kicad'], 'Robotics'], ['openscad', 'OpenSCAD', '📐', 'Design 3D-printable parts with code', ['openscad'], 'Robotics'], ['prusaslicer', 'PrusaSlicer', '🖨️', 'Slice STL files for 3D printers', ['prusa-slicer'], 'Robotics'], ['blender', 'Blender', '🧊', '3D modelling and animation', ['blender'], 'Graphics'],
    ['stellarium', 'Stellarium', '🌌', 'Planetarium — the real night sky', ['stellarium'], 'Science'], ['kstars', 'KStars', '🪐', 'Sky charts and telescope control', ['kstars'], 'Science'], ['marble', 'Marble', '🌍', 'Virtual globe', ['marble'], 'Science'],
    ['supertuxkart', 'SuperTuxKart', '🏎', 'Kart racing game', ['supertuxkart'], 'Games'], ['minetest', 'Minetest', '⛏', 'Block-building game (like Minecraft)', ['minetest'], 'Games'], ['0ad', '0 A.D.', '🏛', 'Strategy game', ['0ad'], 'Games'],
    ['filezilla', 'FileZilla', '📡', 'Send files to servers (FTP/SFTP)', ['filezilla'], 'Tools'], ['putty', 'PuTTY', '🖥', 'Connect to a Raspberry Pi (SSH, serial)', ['putty'], 'Tools'], ['gparted', 'GParted', '💽', 'Partition drives (careful!)', ['gparted'], 'Tools']];
  async function pcStore(host, win) {
    const pane = h('div', { class: 'store-pc' }); host.append(pane);
    const st = await api('/api/v29/store').catch(() => ({ iso: false, installed: {} }));
    const draw = () => {
      pane.innerHTML = '';
      pane.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' } }, h('button', { class: 'btn', text: '← Back to TrimangeesStore', onclick: () => pane.remove() }), h('h2', { style: { margin: 0, flex: 1 }, text: 'PC programs' })),
        h('div', { class: 'muted small', style: { marginBottom: '14px' }, text: st.iso ? 'Real programs for the PC edition, from Ubuntu. They install in the background and appear in Start like any app.' : 'These real programs install on the TrimangeesOS PC edition (the USB stick on a real PC).' }));
      for (const cat of [...new Set(CATALOG.map(c => c[5]))]) {
        pane.append(h('h3', { style: { margin: '14px 0 8px' }, text: cat }));
        const g = h('div', { class: 'pc-grid' });
        for (const [id, name, ic, desc, pk, , deb] of CATALOG.filter(c => c[5] === cat)) {
          const inst = st.installed[id]; const job = h('div');
          g.append(h('div', { class: 'pc-app' }, h('div', { class: 'ic', text: ic }), h('div', { class: 'grow' }, h('b', { text: name }), h('div', { class: 'muted', text: desc }), job,
            h('div', { style: { display: 'flex', gap: '6px', marginTop: '8px' } }, inst ? h('button', { class: 'btn primary', text: 'Open', onclick: async () => { const apps = await fetch('/api/native/apps').then(r => r.json()).catch(() => []); const a = apps.find(x => (inst.desktop || []).some(d => x.id === d.replace(/\.desktop$/, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase())) || apps.find(x => x.name.toLowerCase().includes(name.toLowerCase().split(' ')[0])); if (a) TriNative.run({ desktop: a.id }); else Notify.push({ title: 'Find it in Start', body: name }); } }) : h('button', { class: 'btn primary', text: 'Install', disabled: !st.iso, onclick: () => { TriJobs.run('/api/v29/store', { id, name, packages: pk, deb }, job, async ok => { if (ok) { Object.assign(st, await api('/api/v29/store')); window.TriNative && setTimeout(() => Bus.emit('native:setup'), 500); Notify.push({ app: 'TrimangeesStore', title: name + ' is installed', body: 'Find it in Start.' }); draw(); } }); } }),
              inst ? h('button', { class: 'btn', text: 'Uninstall', onclick: async () => { if (!(await confirmBox('Uninstall ' + name + '?', '', null, 'Uninstall'))) return; TriJobs.run('/api/v29/store', { id, name, packages: inst.packages, action: 'remove' }, job, async () => { Object.assign(st, await api('/api/v29/store')); draw(); }); } }) : null))));
        }
        pane.append(g);
      }
    };
    draw();
  }
  const store = Apps.get('store'); if (store && !store._pc) { store._pc = true; const L = store.launch; store.launch = function (win, args) { const r = L.call(this, win, args); try { win.body.style.position = 'relative'; win.extra.append(h('button', { class: 'tbb', style: { height: '28px' }, html: '🐧 PC programs', onclick: () => pcStore(win.body, win) })); if (args && args.pc) pcStore(win.body, win); } catch {} return r; }; }
})();
