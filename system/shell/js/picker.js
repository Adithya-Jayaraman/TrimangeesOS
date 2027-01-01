// TrimangeesOS Max 2.5 — the file picker that Chrome and other programs open ("Open", "Save as", "Choose folder").
(async () => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let opts = {}; try { opts = JSON.parse(atob(location.hash.slice(1))); } catch {}
  const mode = opts.mode || 'open';   // open | save | folder
  const done = paths => { document.title = 'TRI-DONE:' + JSON.stringify(paths ? { paths } : null); };
  const st = await TriAPI.init();
  const user = st.currentUser;
  const home = user ? `/Users/${user}` : '/';
  const ext = n => (n.includes('.') ? n.split('.').pop().toLowerCase() : '');
  const join = (a, b) => (a === '/' ? '' : a) + '/' + b;
  const parent = p => p.replace(/\/[^/]+$/, '') || '/';
  const size = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(0) + ' KB' : b < 1073741824 ? (b / 1048576).toFixed(1) + ' MB' : (b / 1073741824).toFixed(2) + ' GB';
  const when = t => { const d = new Date(t); return d.toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
  const TYPES = { jpg: 'JPEG image', jpeg: 'JPEG image', png: 'PNG image', gif: 'GIF image', webp: 'WebP image', svg: 'SVG image', pdf: 'PDF document', txt: 'Text document', md: 'Markdown', html: 'Web page', htm: 'Web page',
    doc: 'Word document', docx: 'Word document', xls: 'Excel sheet', xlsx: 'Excel sheet', ppt: 'PowerPoint', pptx: 'PowerPoint', zip: 'Zip archive', mp3: 'MP3 audio', wav: 'Wave audio', mp4: 'MP4 video', mkv: 'Video', webm: 'Video',
    exe: 'Program', msi: 'Installer', py: 'Python file', js: 'JavaScript', json: 'JSON file', csv: 'CSV file', ino: 'Arduino sketch', stl: '3D model' };
  const typeOf = it => it.dir ? 'File folder' : (TYPES[ext(it.name)] || (ext(it.name) ? ext(it.name).toUpperCase() + ' file' : 'File'));
  const isImg = n => /^(jpe?g|png|gif|webp|bmp|svg)$/.test(ext(n));

  $('#logo').innerHTML = Icons.A.folder ? Icons.A.folder() : '';
  const title = opts.title || ({ open: 'Open', save: 'Save as', folder: 'Choose a folder' })[mode];
  $('#title').textContent = title + (opts.app ? ' — ' + opts.app.replace(/^com\.google\./, '').replace(/\.desktop$/, '') : '');
  $('#ok').textContent = ({ open: 'Open', save: 'Save', folder: 'Select folder' })[mode];
  [['#back', 'back'], ['#fwd', 'chevR'], ['#up', 'up'], ['#newf', 'newfolder']].forEach(([s, i]) => $(s).innerHTML = Icons.U[i] || ({ back: '←', chevR: '→', up: '↑', newfolder: '+' })[i]);
  if (!Icons.U.back) $('#back').textContent = '←';
  $('#name').value = opts.name || '';
  if (mode === 'folder') { $('#name').placeholder = 'The folder you are in is chosen'; $('#name').disabled = true; }

  // type filter
  const filt = opts.filter && opts.filter.length ? opts.filter : null;
  if (filt) $('#type').append(new Option(`Matching files (${filt.map(e => '*.' + e).join(', ').slice(0, 60)})`, 'f'));
  $('#type').append(new Option('All files', 'all'));
  if (mode === 'folder') $('#type').style.visibility = 'hidden';

  // places
  const places = [['Desktop', 'desktop'], ['Documents', 'doc'], ['Downloads', 'dl'], ['Pictures', 'pics'], ['Music', 'music'], ['Videos', 'videos']];
  const side = $('#side');
  side.innerHTML = `<div class="h">Quick access</div>` + places.map(([n, i]) => `<div class="nav" data-p="${esc(join(home, n))}">${Icons.U[i] || ''}<span>${n}</span></div>`).join('') +
    `<div class="h">This drive</div><div class="nav" data-p="${esc(home)}">${Icons.U.user || Icons.U.home || ''}<span>${esc(user || 'Home')}</span></div><div class="nav" data-p="/">${Icons.A.drive ? Icons.A.drive() : ''}<span>TrimangeesOS drive</span></div>`;
  let recent = []; try { recent = JSON.parse(localStorage.getItem('pickerRecent') || '[]'); } catch {}
  if (recent.length) side.insertAdjacentHTML('beforeend', `<div class="h">Recent folders</div>` + recent.slice(0, 5).map(p => `<div class="nav" data-p="${esc(p)}">${Icons.A.folder()}<span>${esc(p.split('/').pop() || '/')}</span></div>`).join(''));
  side.onclick = e => { const n = e.target.closest('[data-p]'); if (n) go(n.dataset.p); };

  // state
  let cwd = null, items = [], sel = new Set(), anchor = null, hist = [], hi = -1, sort = { k: 'name', d: 1 }, busy = 0;
  async function go(p, fromHist) {
    const my = ++busy;
    let list; try { list = await API.list(p); } catch { if (p !== home) return go(home); list = []; }
    if (my !== busy) return;
    cwd = p; items = list.filter(i => !i.name.startsWith('.')); sel.clear(); anchor = null; $('#q').value = '';
    if (!fromHist) { hist = hist.slice(0, hi + 1); hist.push(p); hi = hist.length - 1; }
    side.querySelectorAll('.nav').forEach(n => n.classList.toggle('on', n.dataset.p === p));
    draw();
  }
  function shown() {
    const q = $('#q').value.trim().toLowerCase(), all = $('#type').value === 'all';
    return items.filter(i => (!q || i.name.toLowerCase().includes(q)) && (mode !== 'folder' || i.dir) && (i.dir || all || !filt || filt.includes(ext(i.name))))
      .sort((a, b) => (b.dir - a.dir) || sort.d * (sort.k === 'size' ? (a.size || 0) - (b.size || 0) : sort.k === 'date' ? (a.mtime || 0) - (b.mtime || 0) : sort.k === 'type' ? typeOf(a).localeCompare(typeOf(b)) : a.name.localeCompare(b.name, undefined, { numeric: true })));
  }
  function draw() {
    // path bar
    const parts = cwd.split('/').filter(Boolean);
    $('#crumbs').innerHTML = `<span data-p="/">TrimangeesOS</span>` + parts.map((x, i) => `<i>›</i><span data-p="/${esc(parts.slice(0, i + 1).join('/'))}">${esc(x)}</span>`).join('');
    $('#back').disabled = hi <= 0; $('#fwd').disabled = hi >= hist.length - 1; $('#up').disabled = cwd === '/';
    const rows = shown();
    const arrow = k => sort.k === k ? (sort.d > 0 ? ' ▲' : ' ▼') : '';
    $('#list').innerHTML = rows.length ? `<table><thead><tr><th data-s="name">Name${arrow('name')}</th><th data-s="date">Date modified${arrow('date')}</th><th data-s="type">Type${arrow('type')}</th><th data-s="size">Size${arrow('size')}</th></tr></thead><tbody>` +
      rows.map(it => `<tr class="it${sel.has(it.name) ? ' sel' : ''}" data-n="${esc(it.name)}"><td class="n">${!it.dir && isImg(it.name) ? `<img loading="lazy" src="${esc(API.url(join(cwd, it.name)))}">` : Icons.fileIcon(it.name, it.dir)}<span>${esc(it.name)}</span></td><td class="m">${it.mtime ? when(it.mtime) : ''}</td><td class="m">${esc(typeOf(it))}</td><td class="m">${it.dir ? '' : size(it.size || 0)}</td></tr>`).join('') + '</tbody></table>'
      : `<div id="empty">${$('#q').value ? 'No matches in this folder.' : mode === 'folder' ? 'No folders here. Press Select folder to choose this one.' : 'This folder is empty.'}</div>`;
    updOk();
  }
  $('#crumbs').onclick = e => { const s = e.target.closest('[data-p]'); if (s) go(s.dataset.p); };
  $('#list').onclick = e => {
    const th = e.target.closest('th'); if (th) { const k = th.dataset.s; sort = { k, d: sort.k === k ? -sort.d : 1 }; return draw(); }
    const tr = e.target.closest('tr.it'); if (!tr) { sel.clear(); return draw(); }
    const n = tr.dataset.n, rows = shown().map(i => i.name);
    if (e.shiftKey && anchor && opts.multiple) { const a = rows.indexOf(anchor), b = rows.indexOf(n); sel = new Set(rows.slice(Math.min(a, b), Math.max(a, b) + 1)); }
    else if ((e.ctrlKey || e.metaKey) && opts.multiple) { sel.has(n) ? sel.delete(n) : sel.add(n); anchor = n; }
    else { sel = new Set([n]); anchor = n; }
    const it = items.find(i => i.name === n);
    if (it && !it.dir && mode !== 'folder') $('#name').value = sel.size > 1 ? [...sel].filter(x => !items.find(i => i.name === x).dir).map(x => `"${x}"`).join(' ') : n;
    draw();
  };
  $('#list').ondblclick = e => { const tr = e.target.closest('tr.it'); if (!tr) return; const it = items.find(i => i.name === tr.dataset.n); if (!it) return; if (it.dir) go(join(cwd, it.name)); else if (mode !== 'folder') finish(); };
  $('#q').oninput = draw; $('#type').onchange = draw;
  $('#back').onclick = () => { if (hi > 0) go(hist[--hi], true); };
  $('#fwd').onclick = () => { if (hi < hist.length - 1) go(hist[++hi], true); };
  $('#up').onclick = () => cwd !== '/' && go(parent(cwd));
  $('#name').oninput = updOk;
  function updOk() { $('#ok').disabled = mode === 'folder' ? false : mode === 'save' ? !$('#name').value.trim() : !($('#name').value.trim() || [...sel].some(n => { const i = items.find(x => x.name === n); return i && !i.dir; })); }

  // small message / question box
  function ask(text, withInput, def = '') { return new Promise(res => { const m = $('#msg'), inp = m.querySelector('input'); m.querySelector('p').textContent = text; inp.style.display = withInput ? 'block' : 'none'; inp.value = def; m.style.display = 'grid';
    const [ok, no] = m.querySelectorAll('.r button'); const end = v => { m.style.display = 'none'; ok.onclick = no.onclick = inp.onkeydown = null; res(v); };
    ok.onclick = () => end(withInput ? inp.value.trim() || null : true); no.onclick = () => end(withInput ? null : false); inp.onkeydown = e => { if (e.key === 'Enter') ok.click(); if (e.key === 'Escape') no.click(); };
    setTimeout(() => (withInput ? inp : ok).focus(), 30); }); }
  $('#newf').onclick = async () => { const n = await ask('Name of the new folder', true, 'New folder'); if (!n) return; await API.mkdir(join(cwd, n.replace(/[\\/:*?"<>|]/g, ''))).catch(() => {}); await go(cwd, true); };

  const real = async p => (await fetch('/api/fs/real?path=' + encodeURIComponent(p)).then(r => r.json())).path;
  async function finish() {
    let picks = [];
    if (mode === 'folder') {
      const one = [...sel].map(n => items.find(i => i.name === n)).find(i => i && i.dir);
      picks = [one ? join(cwd, one.name) : cwd];
    } else if (mode === 'save') {
      let n = $('#name').value.trim().replace(/^"|"$/g, ''); if (!n) return;
      if (n.includes('/')) { await go(n.startsWith('/') ? parent(n) : join(cwd, parent(n))); n = n.split('/').pop(); }
      if (filt && !ext(n) && $('#type').value === 'f') n += '.' + filt[0];
      const ex = items.find(i => i.name.toLowerCase() === n.toLowerCase());
      if (ex && ex.dir) return go(join(cwd, ex.name));
      if (ex && !await ask(`"${n}" already exists. Do you want to replace it?`)) return;
      picks = [join(cwd, n)];
    } else {
      const typed = $('#name').value.trim();
      const names = sel.size ? [...sel] : (typed.match(/"[^"]+"|[^\s"]+/g) || []).map(x => x.replace(/"/g, ''));
      const chosen = names.map(n => items.find(i => i.name === n) || { name: n, dir: false });
      if (chosen.length === 1 && chosen[0].dir) return go(join(cwd, chosen[0].name));
      picks = chosen.filter(c => !c.dir).map(c => join(cwd, c.name));
      if (!picks.length) return;
      if (!opts.multiple) picks = picks.slice(0, 1);
    }
    try { localStorage.setItem('pickerRecent', JSON.stringify([cwd, ...recent.filter(p => p !== cwd)].slice(0, 8))); localStorage.setItem('pickerLast', cwd); } catch {}
    done(await Promise.all(picks.map(real)));
  }
  $('#ok').onclick = finish;
  $('#cancel').onclick = $('#x').onclick = () => done(null);
  addEventListener('keydown', e => {
    if ($('#msg').style.display === 'grid') return;
    if (e.key === 'Escape') done(null);
    else if (e.key === 'Enter' && document.activeElement.id !== 'q') { e.preventDefault(); finish(); }
    else if (e.key === 'Backspace' && !/INPUT|SELECT/.test(document.activeElement.tagName)) $('#up').click();
    else if (e.altKey && e.key === 'ArrowLeft') $('#back').click();
    else if (e.altKey && e.key === 'ArrowRight') $('#fwd').click();
    else if ((e.ctrlKey || e.metaKey) && e.key === 'f') { e.preventDefault(); $('#q').focus(); }
  });

  // where to start: the folder the program asked for (if it is on the TrimangeesOS drive), else the last one, else Documents / Downloads
  let start = null;
  if (opts.folder) { try { start = (await fetch('/api/fs/fromreal?real=' + encodeURIComponent(opts.folder)).then(r => r.json())).path; } catch {} }
  if (!start) start = localStorage.getItem('pickerLast');
  if (!start) start = join(home, mode === 'save' ? 'Downloads' : 'Documents');
  await go(start);
  if (mode === 'save') { const n = $('#name'); n.focus(); const dot = n.value.lastIndexOf('.'); n.setSelectionRange(0, dot > 0 ? dot : n.value.length); }
})();
