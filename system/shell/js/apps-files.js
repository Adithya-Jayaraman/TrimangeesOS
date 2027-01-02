// TrimangeesOS Max — Files, TriPad, Photos, Media Player
(function () {
  const { $, $$, h, esc, fmtSize, fmtDate, ext, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, WM, Apps, openFile, promptBox, confirmBox, filePicker } = Tri;
  const I = Icons;
  const me = () => Settings.user;
  let clipboard = null; // { mode: 'copy'|'cut', paths: [] }

  // ============================ FILE EXPLORER ============================
  Apps.register('explorer', {
    name: 'Files', keywords: 'explorer folder files pendrive drive tabs dual pane', icon: () => I.A.explorer(), width: 1120, height: 680,
    launch(win, args) { return window.TriFilesTabs ? TriFilesTabs.mount(win, args, filesPane) : filesPane(win, args); }
  });
  function filesPane(win, args) {
    {
      let cwd = args.path || `/Users/${me()}`, hist = [cwd], hi = 0, view = Settings.get('explorerView') || 'grid', sel = new Set(), items = [], sortBy = 'name', filterQ = '';
      const homeOf = f => `/Users/${me()}/${f}`;
      const places = [
        ['Home', I.U.home, `/Users/${me()}`], '-', ['Desktop', I.U.desktop, homeOf('Desktop')], ['Documents', I.U.doc, homeOf('Documents')], ['Downloads', I.U.dl, homeOf('Downloads')],
        ['Pictures', I.U.pics, homeOf('Pictures')], ['Music', I.U.music, homeOf('Music')], ['Videos', I.U.videos, homeOf('Videos')], '-',
        ['TRIMANGEES', I.A.drive(), '/'], ['Installed apps', I.U.apps, '/Apps'], ['Updates', I.A.update(), '/Updates'], ['Recycle Bin', I.A.recycle(), '/RecycleBin/' + me()]];
      const nav = h('div', { class: 'sidenav' });
      const back = h('button', { class: 'iconbtn', html: I.U.back, onclick: () => go(hist[--hi], true) });
      const fwd = h('button', { class: 'iconbtn', html: I.U.fwd, onclick: () => go(hist[++hi], true) });
      const up = h('button', { class: 'iconbtn', html: I.U.up, onclick: () => go(parentPath(cwd)) });
      const crumbs = h('div', { class: 'input', style: { flex: 1, display: 'flex', alignItems: 'center', gap: '2px', overflow: 'hidden', cursor: 'text' } });
      const search = h('input', { class: 'input', placeholder: 'Search', style: { width: '220px' } });
      const bar1 = h('div', { class: 'toolbar', style: { gap: '6px' } }, back, fwd, up, h('button', { class: 'iconbtn', html: I.U.refresh, onclick: () => load() }), crumbs, search);
      const newItems = () => [...TriNew.quick.map(t => ({ label: t[1], icon: TriNew.icon(t[3]), run: () => makeNew(t) })), '-', { label: 'More file types…', icon: I.U.plus, key: 'Ctrl+N', run: () => makeNew() }];
      const newBtn = h('button', { class: 'tbb primary-tbb', html: I.U.plus + 'New ' + I.U.chevD, onclick: e => menu(e.clientX, e.clientY + 10, newItems()) });
      const actBtns = {
        cut: h('button', { class: 'tbb', title: 'Cut', html: I.U.cut, onclick: () => setClip('cut') }), copy: h('button', { class: 'tbb', title: 'Copy', html: I.U.copy, onclick: () => setClip('copy') }),
        paste: h('button', { class: 'tbb', title: 'Paste', html: I.U.paste, onclick: paste }), rename: h('button', { class: 'tbb', title: 'Rename', html: I.U.rename, onclick: () => rename() }),
        del: h('button', { class: 'tbb', title: 'Delete', html: I.U.trash, onclick: () => del() })
      };
      const viewItems = () => [{ label: 'Large icons', checked: view === 'grid', run: () => setView('grid') }, { label: 'Medium icons', checked: view === 'med', run: () => setView('med') }, { label: 'Tiles', checked: view === 'tiles', run: () => setView('tiles') }, { label: 'Details', checked: view === 'list', run: () => setView('list') }, { label: 'Gallery (pictures by month)', checked: view === 'gallery', run: () => setView('gallery') }, '-', { label: 'Preview pane', checked: showPrev, key: 'Alt+P', run: togglePrev }];
      const viewBtn = h('button', { class: 'tbb', html: I.U.grid + 'View ' + I.U.chevD, onclick: e => menu(e.clientX, e.clientY + 10, viewItems()) });
      const prevBtn = h('button', { class: 'tbb', title: 'Preview pane (Alt+P)', html: I.U.preview + 'Preview', onclick: () => togglePrev() });
      const zipBtn = h('button', { class: 'tbb', title: 'Compress the selected items to a ZIP file', html: I.U.zip + 'Zip', onclick: () => sel.size && TriZip.compress([...sel], cwd, win.body).then(() => load()) });
      const sortBtn = h('button', { class: 'tbb', html: I.U.sort + 'Sort ' + I.U.chevD, onclick: e => menu(e.clientX, e.clientY + 10, ['name', 'date', 'size', 'type'].map(s => ({ label: 'By ' + s, icon: sortBy === s ? I.U.check : null, run: () => { sortBy = s; render(); } }))) });
      const binBtns = h('span', { style: { display: 'none', gap: '4px' } }, h('button', { class: 'tbb', html: I.U.restart + 'Restore', onclick: restore }), h('button', { class: 'tbb', html: I.U.trash + 'Empty Recycle Bin', onclick: emptyBin }));
      const bar2 = h('div', { class: 'toolbar' }, newBtn, h('div', { class: 'sep' }), actBtns.cut, actBtns.copy, actBtns.paste, actBtns.rename, actBtns.del, zipBtn, h('div', { class: 'sep' }), sortBtn, viewBtn, prevBtn, binBtns,
        h('div', { style: { flex: 1 } }), h('button', { class: 'tbb', html: I.U.upload + 'Import from PC', title: 'Copy files from the computer you are using into this folder', onclick: importFiles }), h('button', { class: 'tbb', html: I.A.terminal() + 'Terminal', onclick: () => Apps.open('terminal', { cwd }) }));
      const main = h('div', { style: { flex: 1, overflow: 'auto', position: 'relative' } });
      const sb = h('div', { class: 'status-bar' });
      let showPrev = !!Settings.get('explorerPreview'); const prev = h('div', { class: 'xprev' });
      win.body.append(bar1, bar2, h('div', { class: 'split' }, nav, h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, borderLeft: '1px solid var(--border)' } }, main), prev), sb);
      function togglePrev() { showPrev = !showPrev; Settings.set('explorerPreview', showPrev); drawPrev(); }
      const pins = () => (Settings.get('quickAccess') || []);
      function drawNav() {
        nav.innerHTML = '';
        const all = [...places.slice(0, 1), ...pins().map(p => [baseName(p) || 'TRIMANGEES', I.U.pin, p, true]), ...places.slice(1)];
        if (pins().length) all.splice(1 + pins().length, 0, '-');
        for (const p of all) {
        if (p === '-') { nav.append(h('div', { class: 'navsep' })); continue; }
        const n = h('div', { class: 'navi', html: p[1] + esc(p[0]), onclick: () => go(p[2]) }); n.dataset.path = p[2];
        n.addEventListener('dragover', e => { e.preventDefault(); n.classList.add('drop'); }); n.addEventListener('dragleave', () => n.classList.remove('drop'));
        n.addEventListener('drop', e => { e.preventDefault(); n.classList.remove('drop'); dropOn(e, p[2]); });
        if (p[3]) n.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); menu(e.clientX, e.clientY, [{ label: 'Unpin from Quick access', icon: I.U.pin, run: () => { Settings.set('quickAccess', pins().filter(x => x !== p[2])); drawNav(); render(); } }]); });
        nav.append(n);
        }
        if (window.TriFiles) TriFiles.navTags(nav, t => showTag(t));
      }
      drawNav();
      const offTags = Bus.on('tags', () => { drawNav(); if (win.el.isConnected) render(); });
      async function showTag(t) {
        const list = TriFiles.filesWithTag(t); main.innerHTML = '';
        main.append(h('div', { class: 'sec-title', style: { padding: '12px 14px 4px' }, html: `<i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${TriFiles.tagColor(t)};margin-right:6px"></i>Tagged "${esc(TriFiles.tagName(t))}"` }));
        if (!list.length) main.append(h('div', { class: 'empty', text: 'No files have this tag yet. Right-click a file → Tags.' }));
        list.forEach(p => main.append(h('div', { class: 'sitem', style: { margin: '0 8px' }, html: I.fileIcon(p, false) + `<div><b>${esc(baseName(p))}</b><small>${esc(parentPath(p))}</small></div>`, onclick: () => openFile(p), oncontextmenu: e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Open', icon: I.U.open, run: () => openFile(p) }, { label: 'Open file location', icon: I.A.explorer(), run: () => go(parentPath(p)) }, { label: 'Remove this tag', icon: I.U.x, run: () => { TriFiles.setTag([p], t, false); showTag(t); } }]); } })));
        WM.setTitle(win, 'Tag: ' + TriFiles.tagName(t));
      }
      const isBin = () => cwd.startsWith('/RecycleBin');
      const isRoot = () => cwd === '/';
      function setView(v) { view = v; Settings.set('explorerView', v); render(); }
      async function go(p, fromHist) { cwd = p.replace(/\/+$/, '') || '/'; if (!fromHist) { hist = hist.slice(0, hi + 1); hist.push(cwd); hi = hist.length - 1; } sel.clear(); search.value = ''; filterQ = ''; await load(); }
      go = Tri.serial(go);
      win.onargs = a => a.path && go(a.path);
      async function load() {
        try { items = (await API.list(cwd)).filter(i => !i.name.startsWith('.') && !(cwd === '/' && /^System(\.old|\.new|\.swap)?$/.test(i.name))); }
        catch (e) { items = []; main.innerHTML = ''; main.append(h('div', { class: 'empty', text: e.message })); }
        render();
      }
      load = Tri.serial(load);
      function sorted() {
        let list = items.filter(i => !filterQ || i.name.toLowerCase().includes(filterQ));
        const cmp = { name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), date: (a, b) => b.mtime - a.mtime, size: (a, b) => b.size - a.size, type: (a, b) => ext(a.name).localeCompare(ext(b.name)) }[sortBy];
        return list.sort((a, b) => (b.dir - a.dir) || cmp(a, b));
      }
      const display = n => isBin() ? n.replace(/^\d+-\w+__/, '') : n;
      function render() {
        WM.setTitle(win, cwd === '/' ? 'TRIMANGEES (pendrive)' : baseName(cwd) || 'Files');
        back.disabled = hi <= 0; fwd.disabled = hi >= hist.length - 1; up.disabled = cwd === '/';
        $$('.navi', nav).forEach(n => n.classList.toggle('on', n.dataset.path === cwd));
        binBtns.style.display = isBin() ? 'inline-flex' : 'none'; actBtns.paste.disabled = !clipboard;
        // breadcrumbs
        crumbs.innerHTML = ''; crumbs.append(h('span', { html: I.A.drive(), style: { width: '16px', flex: 'none' } }));
        const parts = cwd.split('/').filter(Boolean); let acc = '';
        crumbs.append(h('button', { class: 'tbb', style: { height: '24px' }, text: 'TRIMANGEES', onclick: () => go('/') }));
        for (const p of parts) { acc += '/' + p; const target = acc; crumbs.append(h('span', { html: I.U.chevR, style: { width: '12px', flex: 'none', opacity: .6 } }), h('button', { class: 'tbb', style: { height: '24px' }, text: p, onclick: () => go(target) })); }
        crumbs.ondblclick = async () => { const p = await promptBox('Go to folder', cwd, win.body); if (p) go(p); };
        main.innerHTML = '';
        const list = sorted();
        if (isRoot()) {
          const st = Shell.status; const d = st && st.drive;
          if (d && d.total) main.append(h('div', { class: 'card', style: { margin: '14px', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '16px' } }, h('div', { html: I.A.drive(), style: { width: '48px' } }),
            h('div', { style: { flex: 1 } }, h('b', { text: 'TRIMANGEES pendrive' }), h('div', { class: 'bar', style: { margin: '8px 0 4px' } }, h('i', { style: { width: Math.round((1 - d.free / d.total) * 100) + '%' } })), h('div', { class: 'small muted', text: `${fmtSize(d.free)} free of ${fmtSize(d.total)} · ${d.source || ''}` }))));
        }
        if (!list.length) { main.append(h('div', { class: 'empty', text: filterQ ? 'No items match your search.' : isBin() ? 'The Recycle Bin is empty.' : 'This folder is empty.' })); }
        if (view === 'gallery' && list.length) {   // 3.0: pictures and videos grouped by the month they were taken / saved
          const PIC = /\.(png|jpe?g|gif|webp|bmp|svg|heic|mp4|webm|mov|mkv)$/i; const other = list.filter(it => it.dir || !PIC.test(it.name)); const pics = list.filter(it => !it.dir && PIC.test(it.name)).sort((a, b) => (b.mtime || 0) - (a.mtime || 0));
          if (other.length) { const g = h('div', { class: 'filegrid med' }); other.forEach(it => g.append(itemEl(it, true))); main.append(g); }
          let month = '', g = null; for (const it of pics) { const m = new Date(it.mtime || 0).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); if (m !== month) { month = m; main.append(h('div', { class: 'subt', style: { margin: '14px 16px 4px' }, text: m })); g = h('div', { class: 'filegrid' }); main.append(g); } g.append(itemEl(it, true)); }
          if (!pics.length) main.append(h('div', { class: 'empty', text: 'No pictures in this folder.' }));
        } else if (view !== 'list') {
          const g = h('div', { class: 'filegrid' + (view === 'med' ? ' med' : view === 'tiles' ? ' tiles' : '') });
          for (const it of list) g.append(itemEl(it, true));
          main.append(g);
        } else if (list.length) {
          const t = h('table', { class: 'filelist' }, h('tr', {}, ['Name', 'Date modified', 'Type', 'Size'].map((c, i) => h('th', { text: c, onclick: () => { sortBy = ['name', 'date', 'type', 'size'][i]; render(); } }))));
          for (const it of list) t.append(itemEl(it, false));
          main.append(t);
        }
        updStatus(); drawPrev();
      }
      function updStatus() {
        const list = sorted(); const chosen = items.filter(i => sel.has(joinPath(cwd, i.name)));
        const bytes = chosen.filter(i => !i.dir).reduce((s, i) => s + i.size, 0);
        sb.textContent = `${list.length} item${list.length === 1 ? '' : 's'}` + (chosen.length ? `   ·   ${chosen.length} selected${bytes ? '  ·  ' + fmtSize(bytes) : ''}` : '');
      }
      // ---- preview pane ----
      let prevToken = 0;
      async function drawPrev() {
        prev.style.display = showPrev ? 'flex' : 'none'; prevBtn.classList.toggle('on', showPrev); if (!showPrev) return;
        const tok = ++prevToken; prev.innerHTML = '';
        const p = sel.size === 1 ? [...sel][0] : null; const it = p && items.find(i => joinPath(cwd, i.name) === p);
        if (!it) { prev.append(h('div', { class: 'xp-empty', html: I.U.preview + `<div>${sel.size > 1 ? sel.size + ' items selected' : 'Select a file to preview it'}</div>` })); return; }
        const e = ext(it.name); const url = API.url(p); const box = h('div', { class: 'xp-box' });
        const meta = h('div', { class: 'xp-meta' }, h('b', { text: display(it.name) }), h('div', { class: 'muted small', text: it.dir ? 'Folder' : `${(e.toUpperCase() || 'File')} file · ${fmtSize(it.size)}` }), h('div', { class: 'muted small', text: 'Modified ' + fmtDate(it.mtime) }));
        prev.append(box, meta);
        const btns = h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '10px' } }, h('button', { class: 'btn primary', text: it.dir ? 'Open folder' : 'Open', onclick: () => openItem(it, p) }));
        meta.append(btns);
        if (it.dir) { box.innerHTML = I.A.folder(); box.classList.add('icon'); try { const c = await API.list(p); if (tok === prevToken) meta.insertBefore(h('div', { class: 'muted small', text: `${c.filter(x => !x.name.startsWith('.')).length} items inside` }), btns); } catch {} return; }
        if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(e)) { box.append(h('img', { src: url, alt: '' })); return; }
        if (['mp3', 'wav', 'ogg', 'm4a', 'flac'].includes(e)) { box.innerHTML = I.fileIcon(it.name); box.classList.add('icon'); meta.append(h('audio', { src: url, controls: true, style: { width: '100%', marginTop: '10px' } })); return; }
        if (['mp4', 'webm', 'mov', 'mkv'].includes(e)) { box.append(h('video', { src: url, controls: true, style: { width: '100%' } })); return; }
        if (e === 'html' || e === 'htm') { box.append(h('iframe', { src: 'about:blank', sandbox: '', class: 'xp-frame' })); if (e !== 'pdf') { const t = await API.readText(p).catch(() => ''); if (tok === prevToken) box.firstChild.srcdoc = t.slice(0, 400000); } return; }
        if (e === 'tridoc') { const t = await API.readText(p).catch(() => ''); if (tok !== prevToken) return; box.append(h('iframe', { sandbox: '', class: 'xp-frame', srcdoc: '<style>body{font-family:sans-serif;font-size:12px;margin:10px;color:#222;background:#fff}img{max-width:100%}</style>' + t.slice(0, 400000) })); return; }
        if (window.TriFiles) { const done = await TriFiles.preview(e, p, it, box, meta, btns, () => tok === prevToken); if (done) return; }
        if (e === 'zip') { box.innerHTML = I.fileIcon(it.name); box.classList.add('icon'); try { const en = await TriZip.read(await (await fetch(url)).arrayBuffer()); if (tok !== prevToken) return; meta.insertBefore(h('div', { class: 'muted small', text: `${en.filter(x => !x.dir).length} files inside` }), btns); btns.append(h('button', { class: 'btn', text: 'Extract all', onclick: () => TriZip.extract(p).then(() => load()) })); } catch {} return; }
        if (it.size < 2e6 && !['exe', 'msi', 'triupdate', 'docx', 'xlsx', 'pptx', '7z', 'rar'].includes(e)) {
          const t = await API.readText(p).catch(() => null); if (tok !== prevToken || t == null) return;
          if (/[\x00-\x08\x0e-\x1f]/.test(t.slice(0, 2000))) { box.innerHTML = I.fileIcon(it.name); box.classList.add('icon'); return; }
          box.append(h('pre', { class: 'xp-text', text: t.slice(0, 6000) + (t.length > 6000 ? '\n…' : '') })); return;
        }
        box.innerHTML = I.fileIcon(it.name); box.classList.add('icon');
      }
      drawPrev = Tri.serial(drawPrev);
      function itemEl(it, grid) {
        const p = joinPath(cwd, it.name); const isImg = /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(it.name) && it.size < 15e6;
        const icon = isImg && grid ? `<img src="${API.url(p)}" loading="lazy" alt="">` : I.fileIcon(it.name, it.dir);
        const el = grid ? h('div', { class: 'fitem', title: it.name }, h('div', { class: 'fi', html: icon }), h('div', { class: 'fn', text: display(it.name) }), view === 'tiles' ? h('div', { class: 'ft', text: it.dir ? 'Folder' : `${(ext(it.name).toUpperCase() || 'File')} · ${fmtSize(it.size)}` }) : null)
          : h('tr', { class: 'frow' }, h('td', { html: icon + `<span>${esc(display(it.name))}</span>` }), h('td', { class: 'muted', text: fmtDate(it.mtime) }), h('td', { class: 'muted', text: it.dir ? 'Folder' : (ext(it.name).toUpperCase() || 'File') + ' file' }), h('td', { class: 'muted', text: it.dir ? '' : fmtSize(it.size) }));
        el.dataset.path = p; if (sel.has(p)) el.classList.add('sel');
        if (window.TriFiles) { const tg = TriFiles.tagsOf(p); if (tg.length) { const dots = h('span', { class: 'ftags' }, tg.map(t => h('i', { style: { background: TriFiles.tagColor(t) }, title: TriFiles.tagName(t) }))); (grid ? el : el.firstChild).append(dots); } }
        el.addEventListener('mousedown', e => {
          if (e.button === 2 && sel.has(p)) return;
          if (e.ctrlKey) sel.has(p) ? sel.delete(p) : sel.add(p); else if (!sel.has(p) || e.button === 0) { sel.clear(); sel.add(p); }
          $$('[data-path]', main).forEach(x => x.classList.toggle('sel', sel.has(x.dataset.path))); updStatus(); drawPrev();
        });
        el.addEventListener('dblclick', () => isBin() ? restore() : openItem(it, p));
        el.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); itemMenu(e, it, p); });
        el.draggable = true; el.addEventListener('dragstart', e => { e.dataTransfer.setData('text/tri-path', p); e.dataTransfer.setData('text/tri-paths', JSON.stringify(sel.has(p) ? [...sel] : [p])); });
        if (it.dir) { el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('drop'); }); el.addEventListener('dragleave', () => el.classList.remove('drop')); el.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); el.classList.remove('drop'); dropOn(e, p); }); }
        return el;
      }
      function openItem(it, p) { if (it.dir) go(p); else openFile(p); }
      function itemMenu(e, it, p) {
        const ex = ext(it.name);
        if (isBin()) return menu(e.clientX, e.clientY, [{ label: 'Restore', icon: I.U.restart, run: restore }, { label: 'Delete permanently', icon: I.U.trash, run: () => del(true) }]);
        menu(e.clientX, e.clientY, [
          { label: 'Open', icon: I.U.open, run: () => openItem(it, p) },
          !it.dir ? { label: 'Open with', icon: I.U.apps, sub: window.TriFiles ? TriFiles.openWithItems(p) : [] } : null,
          ex === 'zip' ? { label: 'Extract all', icon: I.U.zip, run: () => TriZip.extract(p).then(() => load()) } : { label: 'Compress to ZIP file', icon: I.U.zip, run: () => TriZip.compress(sel.has(p) ? [...sel] : [p], cwd, win.body).then(() => load()) },
          it.dir ? { label: pins().includes(p) ? 'Unpin from Quick access' : 'Pin to Quick access', icon: I.U.pin, run: () => { Settings.set('quickAccess', pins().includes(p) ? pins().filter(x => x !== p) : [...pins(), p]); drawNav(); render(); } } : null,
          ['html', 'htm'].includes(ex) ? { label: 'Install as app', icon: I.A.store(), run: () => Apps.open('store', { install: p }) } : null,
          ['png', 'jpg', 'jpeg', 'webp'].includes(ex) ? { label: 'Set as desktop background', icon: I.U.pics, run: () => Settings.set('wallpaper', p) } : null,
          it.dir ? { label: 'Open in Terminal', icon: I.A.terminal(), run: () => Apps.open('terminal', { cwd: p }) } : null,
          '-', { label: 'Cut', icon: I.U.cut, key: 'Ctrl+X', run: () => setClip('cut') }, { label: 'Copy', icon: I.U.copy, key: 'Ctrl+C', run: () => setClip('copy') },
          { label: 'Duplicate', icon: I.U.copy, key: 'Ctrl+D', run: () => API.copy(p, cwd).then(changed) }, { label: 'Copy path', icon: I.U.link || I.U.copy, run: () => navigator.clipboard.writeText('TRIMANGEES' + p.replace(/\//g, '\\')).then(() => Notify.push({ title: 'Path copied', body: 'TRIMANGEES' + p.replace(/\//g, '\\'), silent: true, timeout: 2500 })) },
          { label: 'Rename', icon: I.U.rename, key: 'F2', run: () => rename(p) }, { label: 'Delete', icon: I.U.trash, key: 'Del', run: () => del() },
          window.TriFiles ? { label: 'Tags', icon: I.U.flag, sub: TriFiles.tagItems(sel.has(p) ? [...sel] : [p], () => render()) } : null,
          !it.dir && window.TriFiles ? { label: 'Version history', icon: I.U.clockU || I.U.restart, run: () => TriFiles.versions(p, win.body, changed) } : null,
          !it.dir && window.TriPrint ? { label: 'Print', icon: I.U.doc, key: 'Ctrl+P', run: () => TriPrint.file(p) } : null,
          it.dir && window.TriKeyMax && !/\/Key-Max(\/|$)/.test(p) && /^\/Users\/[^/]+\/./.test(p) ? { label: 'Lock with Key-Max…', icon: I.U.lock || I.U.shield, run: () => TriKeyMax.lockFolder(p) } : null,
          window.TriGuard ? { label: 'Scan with TriGuard', icon: I.U.shield, run: () => TriGuard.scanPaths(sel.has(p) ? [...sel] : [p]) } : null,
          !it.dir && window.TriOCR && /\.(png|jpe?g|webp|bmp|gif|tiff?)$/i.test(it.name) ? { label: 'Copy text from picture', icon: I.U.copy, run: () => TriOCR.fromFile(p, win.body) } : null,
          !it.dir && window.TriNearby ? { label: 'Send to a nearby PC', icon: I.U.share || I.U.globe, run: () => TriNearby.send((sel.has(p) ? [...sel] : [p]).filter(x => !x.endsWith('/'))) } : null,
          ...(window.TriFilesExtra || []).flatMap(f => { try { return f(p, it, sel) || []; } catch { return []; } }),
          '-', { label: 'Properties', icon: I.U.info, run: () => props(it, p) }]);
      }
      async function props(it, p) {
        const body = h('div', {}, h('div', { style: { display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '14px' }, html: `<div style="width:48px">${I.fileIcon(it.name, it.dir)}</div><b>${esc(display(it.name))}</b>` }),
          ...[['Type', it.dir ? 'Folder' : (ext(it.name).toUpperCase() || 'File')], ['Location', 'TRIMANGEES' + cwd], ['Size', it.dir ? '—' : fmtSize(it.size) + ` (${it.size.toLocaleString()} bytes)`], ['Modified', fmtDate(it.mtime)]].map(([k, v]) => h('div', { style: { display: 'flex', gap: '12px', padding: '4px 0' } }, h('span', { class: 'muted', style: { width: '80px' }, text: k }), h('span', { text: v }))));
        if (it.dir) { const sz = h('span', { text: 'Counting…' }); body.append(h('div', { style: { display: 'flex', gap: '12px', padding: '4px 0' } }, h('span', { class: 'muted', style: { width: '80px' }, text: 'Contains' }), sz));
          (async () => { let n = 0, b = 0, d = 0; const t0 = Date.now(); async function walk(q) { if (Date.now() - t0 > 15000) return; for (const c of await API.list(q).catch(() => [])) { if (c.dir) { d++; await walk(joinPath(q, c.name)); } else { n++; b += c.size; } } } await walk(p); sz.textContent = `${n.toLocaleString()} files, ${d.toLocaleString()} folders · ${fmtSize(b)}`; })(); }
        Tri.dialog({ title: 'Properties', body, host: win.body, buttons: [{ label: 'OK', primary: true, value: true }] });
      }
      function setClip(mode) { if (!sel.size) return; clipboard = { mode, paths: [...sel] }; render(); Notify.push({ title: mode === 'cut' ? 'Cut' : 'Copied', body: `${sel.size} item(s) — paste anywhere with Ctrl+V`, silent: true, timeout: 2500 }); }
      async function paste() {
        if (!clipboard) return;
        if (window.TriTransfer) await TriTransfer.run(clipboard.paths, cwd, { move: clipboard.mode === 'cut' });   // 3.0: progress, pause, replace / skip / keep both
        else for (const p of clipboard.paths) { if (clipboard.mode === 'cut') { if (parentPath(p) !== cwd) await API.move(p, cwd); } else await API.copy(p, cwd); }
        if (clipboard.mode === 'cut') clipboard = null; changed();
      }
      async function dropOn(e, dir) {
        if (e.dataTransfer.files && e.dataTransfer.files.length) { for (const f of e.dataTransfer.files) await API.write(joinPath(dir, f.name), f); changed(); return; }
        let paths = []; try { paths = JSON.parse(e.dataTransfer.getData('text/tri-paths') || '[]'); } catch {}
        if (!paths.length) { const p = e.dataTransfer.getData('text/tri-path'); if (p) paths = [p]; }
        const ok = paths.filter(p => p !== dir && parentPath(p) !== dir && !dir.startsWith(p + '/'));
        if (dir.startsWith('/RecycleBin')) { for (const p of ok) await API.trash(p, me()); }
        else if (window.TriTransfer) await TriTransfer.run(ok, dir, { move: !e.ctrlKey });
        else for (const p of ok) e.ctrlKey ? await API.copy(p, dir) : await API.move(p, dir);
        changed();
      }
      main.addEventListener('dragover', e => e.preventDefault());
      main.addEventListener('drop', e => { e.preventDefault(); dropOn(e, cwd); });
      async function makeNew(t) {
        const p = t ? await TriNew.create(t, cwd, win.body) : await TriNew.gallery(cwd, win.body); if (!p) return;
        await load(); sel.clear(); sel.add(p); render(); Bus.emit('fs:changed', cwd);
        const e = ext(p); if (['tridoc', 'csv', 'md', 'txt', 'py', 'js', 'css', 'c', 'cpp', 'java', 'ino', 'png', 'svg', 'json', 'xml', 'yml', 'ini', 'bat', 'sh', 'vcf', 'ics', 'html'].includes(e)) e === 'png' ? Apps.open('paint', { path: p }) : e === 'html' ? Apps.open('code', { path: p }) : ['tridoc', 'csv'].includes(e) ? openFile(p) : Apps.open('notepad', { path: p });
      }
      async function newFolder() { const n = await promptBox('New folder', 'New folder', win.body); if (n) { await API.mkdir(joinPath(cwd, n)); changed(); } }
      async function newFile(def, content = '') { const n = await promptBox('New file', def, win.body); if (n) { if (await API.exists(joinPath(cwd, n))) return Notify.push({ title: 'That name is taken' }); await API.write(joinPath(cwd, n), content); changed(); } }
      async function rename(p) {
        if ((!p || sel.has(p)) && sel.size > 1 && window.TriFiles) return TriFiles.batchRename([...sel], win.body, changed);
        p = p || [...sel][0]; if (!p) return; const old = baseName(p);
        const n = await promptBox('Rename', old, win.body); if (!n || n === old) return;
        if (/[\\/:*?"<>|]/.test(n)) return Notify.push({ title: 'Names can\'t contain  \\ / : * ? " < > |' });
        const r = await API.rename(p, joinPath(cwd, n)); if (r.ok === false) Notify.push({ title: r.error }); changed();
      }
      async function del(permanent) {
        if (!sel.size) return;
        if (permanent || isBin()) { if (!(await confirmBox('Delete permanently?', `${sel.size} item(s) will be removed from the pendrive for good.`, win.body, 'Delete'))) return; for (const p of sel) await API.del(p); }
        else for (const p of sel) await API.trash(p, me());
        sel.clear(); changed();
      }
      async function restore() { for (const p of sel) await API.restore(me(), baseName(p)); sel.clear(); changed(); Bus.emit('fs:changed'); }
      async function emptyBin() { if (!(await confirmBox('Empty Recycle Bin?', 'Everything here will be deleted from the pendrive for good.', win.body, 'Delete'))) return; for (const it of items) await API.del(joinPath(cwd, it.name)); changed(); }
      function importFiles() {
        const f = h('input', { type: 'file', multiple: true, style: { display: 'none' } });
        f.onchange = async () => { for (const file of f.files) await API.write(joinPath(cwd, file.name), file); changed(); f.remove(); };
        document.body.append(f); f.click();
      }
      function changed() { load(); Bus.emit('fs:changed', cwd); }
      const off = Bus.on('fs:changed', d => { if (d !== cwd && win.el.isConnected) load(); });
      win.onclose = () => { off(); offTags(); };
      search.addEventListener('input', Tri.debounce(async () => {
        const q = search.value.trim().toLowerCase();
        if (!q) { filterQ = ''; return render(); }
        if (q.length < 3) { filterQ = q; return render(); }
        const [res, inside] = await Promise.all([API.search(cwd, q), API.grep(cwd, q).catch(() => [])]); filterQ = '';
        if (window.TriFiles) return TriFiles.searchResults(main, { q: search.value, where: baseName(cwd) || 'TRIMANGEES', names: res, inside, go, openFile });
        main.innerHTML = ''; main.append(h('div', { class: 'sec-title', style: { padding: '12px 14px 4px' }, text: `Results for "${search.value}" in ${baseName(cwd) || 'TRIMANGEES'}` }));
        if (!res.length) main.append(h('div', { class: 'empty', text: 'Nothing found.' }));
        res.forEach(r => main.append(h('div', { class: 'sitem', style: { margin: '0 8px' }, html: I.fileIcon(r.name, r.dir) + `<div><b>${esc(r.name)}</b><small>${esc(r.path)}</small></div>`, ondblclick: () => r.dir ? go(r.path) : openFile(r.path), onclick: () => r.dir ? go(r.path) : openFile(r.path) })));
      }, 250));
      main.addEventListener('mousedown', e => { if (e.target === main || e.target.classList.contains('filegrid')) { sel.clear(); $$('[data-path]', main).forEach(x => x.classList.remove('sel')); } });
      main.addEventListener('contextmenu', e => { if (e.target.closest('[data-path]')) return; e.preventDefault(); menu(e.clientX, e.clientY, [
        { label: 'View', icon: I.U.grid, sub: viewItems() },
        { label: 'Sort by', icon: I.U.sort, sub: ['name', 'date', 'size', 'type'].map(s => ({ label: s[0].toUpperCase() + s.slice(1), checked: sortBy === s, run: () => { sortBy = s; render(); } })) },
        { label: 'Refresh', icon: I.U.refresh, run: load }, '-', { label: 'Paste', icon: I.U.paste, disabled: !clipboard, key: 'Ctrl+V', run: paste },
        { label: 'New', icon: I.U.plus, sub: newItems() },
        { label: 'Open in TriShell', icon: I.U.terminal || I.A.terminal(), run: () => TriOpenTerminal(cwd) },
        '-', { label: 'Open in Terminal', icon: I.A.terminal(), run: () => Apps.open('terminal', { cwd }) }]); });
      win.el.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT') return;
        if (e.key === 'Delete') del(e.shiftKey); if (e.key === 'F2') rename(); if (e.key === 'Backspace' || (e.altKey && e.key === 'ArrowUp')) go(parentPath(cwd));
        if (e.ctrlKey && e.key === 'c') setClip('copy'); if (e.ctrlKey && e.key === 'x') setClip('cut'); if (e.ctrlKey && e.key === 'v') paste();
        if (e.ctrlKey && e.key === 'a') { e.preventDefault(); items.forEach(i => sel.add(joinPath(cwd, i.name))); render(); }
        if (e.ctrlKey && e.shiftKey && e.key === 'N') newFolder(); else if (e.ctrlKey && (e.key === 'n' || e.key === 'N')) { e.preventDefault(); makeNew(); }
        if (e.ctrlKey && e.key === 'd' && sel.size) { e.preventDefault(); Promise.all([...sel].map(p => API.copy(p, cwd))).then(changed); }
        if (e.altKey && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); togglePrev(); }
        if (e.key === 'Enter' && sel.size === 1) { const p = [...sel][0]; const it = items.find(i => joinPath(cwd, i.name) === p); if (it) openItem(it, p); }
      });
      win.el.tabIndex = -1;
      // 2.9: what the tabs / dual pane need to know about this pane
      win.pane = { get cwd() { return cwd; }, go: p => go(p), focusSearch: () => search.focus(), selected: () => [...sel], reload: () => load(), batchRename: () => sel.size > 1 && TriFiles.batchRename([...sel], win.body, changed) };
      load();
    }
  }

  // ============================ TRIPAD (text editor) ============================
  Apps.register('notepad', {
    name: 'TriPad', keywords: 'notepad text editor write', icon: () => I.A.notepad(), width: 820, height: 580,
    launch(win, args) {
      let path = args.path || null, dirty = false, wrap = true, size = 14;
      const ta = h('textarea', { spellcheck: false, style: { flex: 1, resize: 'none', border: 0, outline: 'none', background: 'transparent', padding: '16px 20px', font: `${size}px/1.6 "Cascadia Code", "JetBrains Mono", Consolas, monospace`, color: 'var(--text)', whiteSpace: 'pre-wrap' } });
      const sb = h('div', { class: 'status-bar' });
      const tb = h('div', { class: 'toolbar' },
        h('button', { class: 'tbb', html: 'File ' + I.U.chevD, onclick: e => menu(e.clientX, e.clientY + 8, [{ label: 'New', key: 'Ctrl+N', icon: I.U.newfile, run: newDoc }, { label: 'New window', icon: I.U.plus, run: () => Apps.open('notepad') }, { label: 'Open…', key: 'Ctrl+O', icon: I.U.open, run: openDoc }, '-', { label: 'Save', key: 'Ctrl+S', icon: I.U.save, run: save }, { label: 'Save as…', key: 'Ctrl+Shift+S', icon: I.U.save, run: () => save(true) }, '-', { label: 'Print', key: 'Ctrl+P', icon: I.U.doc, run: printDoc }]) }),
        h('button', { class: 'tbb', html: 'Edit ' + I.U.chevD, onclick: e => menu(e.clientX, e.clientY + 8, [{ label: 'Find…', key: 'Ctrl+F', icon: I.U.search, run: find }, { label: 'Replace…', key: 'Ctrl+H', icon: I.U.edit, run: replace }, '-', { label: 'Time / date', key: 'F5', icon: I.U.clockU, run: () => insert(new Date().toLocaleString()) }, { label: 'Select all', key: 'Ctrl+A', run: () => ta.select() }]) }),
        h('button', { class: 'tbb', html: 'View ' + I.U.chevD, onclick: e => menu(e.clientX, e.clientY + 8, [{ label: 'Zoom in', key: 'Ctrl++', icon: I.U.zoomin, run: () => zoom(1) }, { label: 'Zoom out', key: 'Ctrl+-', icon: I.U.zoomout, run: () => zoom(-1) }, { label: (wrap ? '✓ ' : '') + 'Word wrap', run: () => { wrap = !wrap; ta.style.whiteSpace = wrap ? 'pre-wrap' : 'pre'; } }]) }),
        h('div', { style: { flex: 1 } }), h('button', { class: 'tbb', html: I.U.save + 'Save', onclick: () => save() }));
      win.body.append(tb, ta, sb);
      const title = () => WM.setTitle(win, (dirty ? '• ' : '') + (path ? baseName(path) : 'Untitled') + ' — TriPad');
      const stat = () => { const v = ta.value, pos = ta.selectionStart, line = v.slice(0, pos).split('\n').length, col = pos - v.lastIndexOf('\n', pos - 1); sb.textContent = `Ln ${line}, Col ${col}   ·   ${v.length} characters   ·   ${size * 100 / 14 | 0}%   ·   UTF-8`; };
      ta.addEventListener('input', () => { if (!dirty) { dirty = true; title(); } stat(); }); ta.addEventListener('click', stat); ta.addEventListener('keyup', stat);
      function insert(t) { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); ta.focus(); }
      function zoom(d) { size = Math.max(8, Math.min(40, size + d * 2)); ta.style.fontSize = size + 'px'; stat(); }
      async function load(p) { try { ta.value = await API.readText(p); path = p; dirty = false; title(); stat(); Settings.addRecent(p); } catch (e) { Notify.push({ title: 'Could not open file', body: e.message }); } }
      async function confirmLose() { if (!dirty) return true; const r = await Tri.dialog({ title: 'Save changes?', body: `Do you want to save changes to ${path ? baseName(path) : 'Untitled'}?`, host: win.body, buttons: [{ label: 'Save', primary: true, value: 'save' }, { label: "Don't save", value: 'no' }, { label: 'Cancel', value: null }] }); if (r === 'save') return save(); return r === 'no'; }
      async function newDoc() { if (await confirmLose()) { ta.value = ''; path = null; dirty = false; title(); stat(); } }
      async function openDoc() { if (!(await confirmLose())) return; const p = await filePicker({ mode: 'open', host: win.body }); if (p) load(p); }
      async function save(as) {
        if (!path || as) { const p = await filePicker({ mode: 'save', name: path ? baseName(path) : 'Untitled.txt', host: win.body, start: path ? parentPath(path) : undefined }); if (!p) return false; path = p; }
        await API.write(path, ta.value); dirty = false; title(); Bus.emit('fs:changed', parentPath(path)); Settings.addRecent(path); return true;
      }
      function printDoc() { const w = window.open('', '_blank'); if (!w) return; w.document.write(`<pre style="font:13px monospace;white-space:pre-wrap">${esc(ta.value)}</pre>`); w.print(); w.close(); }
      async function find() { const q = await promptBox('Find', ta.value.substring(ta.selectionStart, ta.selectionEnd), win.body); if (!q) return; const i = ta.value.toLowerCase().indexOf(q.toLowerCase(), ta.selectionEnd); const j = i < 0 ? ta.value.toLowerCase().indexOf(q.toLowerCase()) : i; if (j < 0) return Notify.push({ title: `Cannot find "${q}"`, silent: true, timeout: 2000 }); ta.focus(); ta.setSelectionRange(j, j + q.length); }
      async function replace() { const q = await promptBox('Find what', '', win.body); if (!q) return; const r = await promptBox('Replace with', '', win.body); if (r == null) return; const n = ta.value.split(q).length - 1; ta.value = ta.value.split(q).join(r); ta.dispatchEvent(new Event('input')); Notify.push({ title: `Replaced ${n} time(s)`, silent: true, timeout: 2000 }); }
      ta.addEventListener('keydown', e => {
        if (e.key === 'Tab') { e.preventDefault(); insert('    '); }
        if (e.ctrlKey && e.key.toLowerCase() === 's') { e.preventDefault(); save(e.shiftKey); }
        if (e.ctrlKey && e.key.toLowerCase() === 'o') { e.preventDefault(); openDoc(); } if (e.ctrlKey && e.key.toLowerCase() === 'n') { e.preventDefault(); newDoc(); }
        if (e.ctrlKey && e.key.toLowerCase() === 'f') { e.preventDefault(); find(); } if (e.ctrlKey && e.key.toLowerCase() === 'h') { e.preventDefault(); replace(); }
        if (e.ctrlKey && (e.key === '=' || e.key === '+')) { e.preventDefault(); zoom(1); } if (e.ctrlKey && e.key === '-') { e.preventDefault(); zoom(-1); }
        if (e.key === 'F5') { e.preventDefault(); insert(new Date().toLocaleString()); }
      });
      win.onclose = () => { if (dirty) { confirmLose().then(ok => { if (ok) { dirty = false; WM.close(win); } }); return false; } };
      win.onargs = a => a.path && load(a.path);
      if (path) load(path); else { title(); stat(); }
      setTimeout(() => ta.focus(), 100);
    }
  });

  // ============================ PHOTOS ============================
  Apps.register('photos', {
    name: 'Photos', keywords: 'images pictures viewer gallery', icon: () => I.A.photos(), width: 980, height: 660, contentBg: false,
    launch(win, args) {
      let list = [], idx = 0, zoom = 1, rot = 0, folder = args.path ? parentPath(args.path) : `/Users/${me()}/Pictures`;
      const img = h('img', { style: { maxWidth: '100%', maxHeight: '100%', transition: 'transform .2s', userSelect: 'none', boxShadow: '0 10px 40px rgba(0,0,0,.4)' }, draggable: false });
      const stage = h('div', { style: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: 'rgba(0,0,0,.55)', position: 'relative' } }, img);
      const prev = h('button', { class: 'iconbtn', style: { position: 'absolute', left: '14px', background: 'var(--panel)', width: '40px', height: '40px' }, html: I.U.chevL, onclick: () => show(idx - 1) });
      const next = h('button', { class: 'iconbtn', style: { position: 'absolute', right: '14px', background: 'var(--panel)', width: '40px', height: '40px' }, html: I.U.chevR, onclick: () => show(idx + 1) });
      stage.append(prev, next);
      const strip = h('div', { style: { height: '78px', display: 'flex', gap: '6px', padding: '8px', overflowX: 'auto', background: 'var(--win)', flex: 'none' } });
      const info = h('span', { class: 'small muted' });
      const tb = h('div', { class: 'toolbar', style: { background: 'var(--win)' } },
        h('button', { class: 'tbb', html: I.U.zoomin, onclick: () => setZoom(zoom * 1.25) }), h('button', { class: 'tbb', html: I.U.zoomout, onclick: () => setZoom(zoom / 1.25) }), h('button', { class: 'tbb', text: '1:1', onclick: () => setZoom(1) }),
        h('button', { class: 'tbb', html: I.U.rotate, onclick: () => { rot += 90; apply(); } }), h('div', { class: 'sep' }),
        h('button', { class: 'tbb', html: I.U.pen + 'Edit', onclick: () => list[idx] && !/\.(gif|svg)$/i.test(list[idx]) && TriPhotoEdit(list[idx], win.body, () => loadFolder(list[idx])) }),
        h('button', { class: 'tbb', html: I.U.pics + 'Set as background', onclick: () => list[idx] && Settings.set('wallpaper', list[idx]) }),
        window.TriOCR ? h('button', { class: 'tbb', text: '🔤 Copy text', title: 'Copy the words in this picture', onclick: () => list[idx] && TriOCR.fromFile(list[idx], win.body) }) : null,
        h('button', { class: 'tbb', html: I.U.trash, title: 'Delete', onclick: async () => { if (!list[idx]) return; await API.trash(list[idx], me()); list.splice(idx, 1); Bus.emit('fs:changed', folder); show(Math.min(idx, list.length - 1)); thumbs(); } }),
        h('button', { class: 'tbb', html: I.U.open + 'Open folder', onclick: async () => { const p = await filePicker({ title: 'Choose a picture', host: win.body, start: folder, filter: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'] }); if (p) { folder = parentPath(p); await loadFolder(p); } } }),
        h('button', { class: 'tbb', html: I.U.play + 'Slideshow', onclick: slideshow }), h('div', { style: { flex: 1 } }), info);
      win.body.append(tb, stage, strip);
      const apply = () => img.style.transform = `scale(${zoom}) rotate(${rot}deg)`;
      const setZoom = z => { zoom = Math.max(.1, Math.min(8, z)); apply(); };
      stage.addEventListener('wheel', e => { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.1 : 0.9)); });
      function show(i) {
        if (!list.length) { img.removeAttribute('src'); info.textContent = 'No pictures in this folder'; stage.querySelector('.empty')?.remove(); stage.append(h('div', { class: 'empty', style: { position: 'absolute', color: '#fff' }, text: 'Put pictures in your Pictures folder, or open a folder.' })); return; }
        stage.querySelector('.empty')?.remove();
        idx = (i + list.length) % list.length; zoom = 1; rot = 0; apply(); img.src = API.url(list[idx]);
        WM.setTitle(win, baseName(list[idx]) + ' — Photos'); info.textContent = `${idx + 1} / ${list.length}`;
        $$('img', strip).forEach((t, j) => t.style.outline = j === idx ? '2px solid var(--accent)' : 'none');
      }
      function thumbs() { strip.innerHTML = ''; list.forEach((p, j) => strip.append(h('img', { src: API.url(p), loading: 'lazy', style: { height: '62px', width: '90px', objectFit: 'cover', borderRadius: '6px', cursor: 'pointer', flex: 'none' }, onclick: () => show(j) }))); }
      async function loadFolder(start) {
        let items = []; try { items = await API.list(folder); } catch {}
        list = items.filter(i => !i.dir && /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(i.name)).sort((a, b) => a.name.localeCompare(b.name)).map(i => joinPath(folder, i.name));
        thumbs(); show(Math.max(0, list.indexOf(start)));
      }
      let ss; function slideshow() { if (ss) { clearInterval(ss); ss = null; return; } ss = setInterval(() => show(idx + 1), 3000); }
      win.onclose = () => clearInterval(ss);
      win.el.tabIndex = -1; win.el.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
      loadFolder(args.path);
    }
  });

  // ============================ MEDIA PLAYER ============================
  Apps.register('media', {
    name: 'Media Player', keywords: 'music video audio player mp3 mp4', icon: () => I.A.media(), width: 900, height: 600,
    launch(win, args) {
      let queue = [], idx = -1, shuffle = false, repeat = false;
      const video = h('video', { style: { width: '100%', height: '100%', background: '#000', display: 'none' } });
      const art = h('div', { style: { width: '220px', height: '220px', borderRadius: '18px', background: 'linear-gradient(135deg,var(--accent),#7a5cff)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 20px 50px rgba(0,0,0,.4)' }, html: `<div style="width:90px;color:#fff">${I.U.music}</div>` });
      const nowT = h('div', { style: { fontSize: '20px', fontWeight: 600, marginTop: '18px' }, text: 'Nothing playing' }), nowS = h('div', { class: 'muted', text: 'Open music or videos from your pendrive' });
      const audioView = h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } }, art, nowT, nowS);
      const stage = h('div', { style: { flex: 1, display: 'flex', minHeight: 0, position: 'relative' } }, audioView, video);
      const qList = h('div', { style: { width: '260px', borderLeft: '1px solid var(--border)', overflowY: 'auto', padding: '8px', flex: 'none' } });
      const seek = h('input', { type: 'range', min: 0, max: 1000, value: 0 }); const tcur = h('span', { class: 'small muted', text: '0:00' }), tdur = h('span', { class: 'small muted', text: '0:00' });
      const playBtn = h('button', { class: 'iconbtn', style: { width: '44px', height: '44px', background: 'var(--accent)', color: '#1a0d00', borderRadius: '50%' }, html: I.U.play, onclick: toggle });
      const shufB = h('button', { class: 'iconbtn', html: I.U.shuffle, onclick: () => { shuffle = !shuffle; shufB.style.color = shuffle ? 'var(--accent)' : ''; } });
      const repB = h('button', { class: 'iconbtn', html: I.U.repeat, onclick: () => { repeat = !repeat; repB.style.color = repeat ? 'var(--accent)' : ''; } });
      const volR = h('input', { type: 'range', min: 0, max: 100, value: 80, style: { maxWidth: '110px', '--p': '80%' } });
      const controls = h('div', { style: { padding: '10px 18px 14px', borderTop: '1px solid var(--border)', flex: 'none' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, tcur, seek, tdur),
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginTop: '6px', position: 'relative' } }, shufB, h('button', { class: 'iconbtn', html: I.U.prev, onclick: () => play(idx - 1) }), playBtn, h('button', { class: 'iconbtn', html: I.U.next, onclick: () => play(idx + 1) }), repB,
          h('div', { style: { position: 'absolute', right: 0, display: 'flex', alignItems: 'center', gap: '6px' }, html: `<span style="width:17px">${I.U.vol}</span>` }, volR),
          h('button', { class: 'tbb', style: { position: 'absolute', left: 0 }, html: I.U.open + 'Open', onclick: async () => { const p = await filePicker({ host: win.body, start: `/Users/${me()}/Music`, filter: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'mp4', 'webm', 'mkv', 'mov'] }); if (p) loadFrom(p); } })));
      win.body.append(h('div', { class: 'split' }, h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 } }, stage), qList), controls);
      const audio = new Audio(); let el = audio;
      const fmt = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';
      const isVid = p => /\.(mp4|webm|mkv|mov)$/i.test(p);
      function bind(m) { m.ontimeupdate = () => { if (!m.duration) return; seek.value = m.currentTime / m.duration * 1000; seek.style.setProperty('--p', seek.value / 10 + '%'); tcur.textContent = fmt(m.currentTime); tdur.textContent = fmt(m.duration); }; m.onended = () => repeat ? (m.currentTime = 0, m.play()) : play(shuffle ? Math.floor(Math.random() * queue.length) : idx + 1); m.onplay = () => playBtn.innerHTML = I.U.pause; m.onpause = () => playBtn.innerHTML = I.U.play; }
      bind(audio); bind(video);
      seek.oninput = () => { if (el.duration) el.currentTime = seek.value / 1000 * el.duration; };
      volR.oninput = () => { audio.volume = video.volume = volR.value / 100; volR.style.setProperty('--p', volR.value + '%'); };
      function toggle() { if (idx < 0 && queue.length) return play(0); el.paused ? el.play() : el.pause(); }
      function play(i) {
        if (!queue.length) return; if (i >= queue.length && !repeat) { if (i >= queue.length) i = 0; } idx = (i + queue.length) % queue.length; const p = queue[idx];
        audio.pause(); video.pause(); const v = isVid(p); el = v ? video : audio;
        video.style.display = v ? 'block' : 'none'; audioView.style.display = v ? 'none' : 'flex';
        el.src = API.url(p); el.play().catch(() => {}); nowT.textContent = baseName(p).replace(/\.[^.]+$/, ''); nowS.textContent = parentPath(p).split('/').pop();
        WM.setTitle(win, nowT.textContent + ' — Media Player'); drawQueue();
      }
      function drawQueue() { qList.innerHTML = ''; qList.append(h('div', { class: 'sec-title', text: 'Play queue' })); if (!queue.length) qList.append(h('div', { class: 'muted small', style: { padding: '8px 10px' }, text: 'Empty' }));
        queue.forEach((p, j) => qList.append(h('div', { class: 'sitem' + (j === idx ? ' kb' : ''), html: (isVid(p) ? I.F.video() : I.F.audio()) + `<div><b style="${j === idx ? 'color:var(--accent)' : ''}">${esc(baseName(p))}</b></div>`, onclick: () => play(j) }))); }
      async function loadFrom(p) {
        const dir = parentPath(p); let items = []; try { items = await API.list(dir); } catch {}
        queue = items.filter(i => !i.dir && /\.(mp3|wav|ogg|m4a|flac|mp4|webm|mkv|mov)$/i.test(i.name)).map(i => joinPath(dir, i.name)).sort();
        if (!queue.includes(p)) queue.unshift(p); play(queue.indexOf(p));
      }
      win.onargs = a => a.path && loadFrom(a.path);
      win.onclose = () => { audio.pause(); audio.src = ''; video.pause(); };
      if (args.path) loadFrom(args.path); else drawQueue();
    }
  });
})();
