// TrimangeesOS Max — the desktop shell
(function () {
  const { $, $$, h, esc, fmtSize, Settings, Bus, Notify, menu, WM, Apps, openFile, joinPath, baseName, sound } = Tri;
  const I = Icons;
  let status = null, user = null, accounts = [];
  const WALLS = {
    'builtin:alpenglow': { name: 'Alpenglow', css: 'url(wallpapers/alpenglow.jpg)' },
    'builtin:aurora': { name: 'Aurora', css: 'radial-gradient(ellipse at 20% 0%, #2be0b0 0%, transparent 45%), radial-gradient(ellipse at 80% 10%, #7a5cff 0%, transparent 50%), linear-gradient(180deg, #071226, #0a1d3a 60%, #02060f)' },
    'builtin:anvil': { name: 'Anvil Dusk', css: 'radial-gradient(ellipse 80% 50% at 50% 35%, #ffb36b 0%, #ff5f6d 30%, transparent 70%), linear-gradient(180deg, #2b1b4a, #5a2d5c 45%, #1a1030)' },
    'builtin:space': { name: 'Universe 3', css: 'radial-gradient(1px 1px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 70% 60%, #fff, transparent), radial-gradient(2px 2px at 40% 80%, #cdf, transparent), radial-gradient(1px 1px at 85% 20%, #fff, transparent), radial-gradient(ellipse at 70% 40%, #3b1d6e 0%, transparent 55%), radial-gradient(ellipse at 20% 70%, #0e4a6e 0%, transparent 50%), #03040b' },
    'builtin:mint': { name: 'Glacier', css: 'linear-gradient(135deg, #a8edea 0%, #6aa9e0 50%, #3a4fb0 100%)' },
    'builtin:ember': { name: 'Ember', css: 'linear-gradient(160deg, #1b0f0a, #5a1e0e 40%, #ff6a3d 100%)' }
  };
  window.TriWalls = WALLS;
  const wallCSS = w => WALLS[w] ? WALLS[w].css : (w && w.startsWith('/') ? `url("${API.url(w)}")` : WALLS['builtin:alpenglow'].css);

  // ======================== BOOT ========================
  async function boot() {
    const t0 = Date.now(), fill = $('#bootfill'), msg = $('#bootmsg');
    const step = (pct, text) => { if (fill) fill.style.width = pct + '%'; if (msg) msg.textContent = text; };
    if (localStorage.getItem('tri-boot-sound') !== 'off') setTimeout(() => sound('boot'), 250);
    step(12, 'Finding your TRIMANGEES pendrive…');
    status = await TriAPI.init();
    if (API.demo) document.title = 'TrimangeesOS Max — Demo';
    await new Promise(r => setTimeout(r, 500));
    const d = status && status.drive;
    step(48, API.demo ? 'Demo mode — nothing is saved' : d && d.ok ? `Pendrive found${d.source ? ' · ' + d.source : ''}` : 'Pendrive not found yet');
    await new Promise(r => setTimeout(r, 650));
    step(76, `Loading system ${status.version || ''}${status.safeMode ? ' (safe mode)' : ''}…`);
    await new Promise(r => setTimeout(r, 650));
    step(100, 'Welcome');
    await new Promise(r => setTimeout(r, Math.max(350, 3300 - (Date.now() - t0))));
    $('#boot').style.opacity = 0; setTimeout(() => $('#boot').remove(), 700);
    showLock();
  }

  // ======================== LOCK / SIGN-IN ========================
  let lockTimer;
  async function showLock() {
    document.body.classList.remove('light');
    const lock = h('div', { id: 'lock' });
    const lastWall = localStorage.getItem('tri-last-wall') || 'builtin:alpenglow';
    const lbg = h('div', { class: 'bg' }); const lcss = wallCSS(lastWall); if (lcss.startsWith('url')) { lbg.style.backgroundImage = lcss; lbg.style.backgroundSize = 'cover'; lbg.style.backgroundPosition = 'center'; } else lbg.style.background = lcss; lock.append(lbg);
    const clock = h('div', { class: 'clock' }, h('div', { class: 't' }), h('div', { class: 'd' }));
    const tick = () => { const d = new Date(); clock.firstChild.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }); clock.querySelector('.d').textContent = d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }); };
    tick(); lockTimer = setInterval(tick, 1000);
    lock.append(clock, h('div', { class: 'hint', text: 'Click or press any key to sign in' }), h('div', { class: 'lock-status', html: I.U.wifi + I.U.battery }));
    const box = h('div', { class: 'signin-box' }); lock.append(box);
    const users = h('div', { class: 'users' }); lock.append(users);
    $('#app').append(lock);
    try { status = await API.status(); accounts = await API.accounts(); } catch { accounts = []; }
    let sel = accounts.find(a => a.name === localStorage.getItem('tri-last-user')) || accounts[0];
    const renderUsers = () => { users.innerHTML = ''; accounts.forEach(a => users.append(h('button', { class: a === sel ? 'on' : '', onclick: () => { sel = a; renderUsers(); renderBox(); } }, h('div', { class: 'avatar', style: { '--c': a.color }, text: a.name[0] }), a.name))); };
    const renderBox = () => {
      box.innerHTML = '';
      if (!status.drive.ok && !status.drive.guest) {
        box.append(h('div', { class: 'avatar big-avatar', html: I.A.drive() }), h('div', { class: 'uname', text: 'Plug in your TRIMANGEES pendrive' }),
          h('div', { class: 'nodrive', html: 'All your files and settings live on the pendrive, so TrimangeesOS Max needs it to sign in.<br>In VirtualBox, check the shared folder named <b>TRIMANGEES</b> points at the pendrive (see the README).' },
            h('div', {}, h('button', { class: 'btn primary', text: 'Try again', onclick: async () => { await API.rescan(); status = await API.status(); accounts = await API.accounts(); sel = accounts[0]; renderUsers(); renderBox(); } }),
              h('button', { class: 'btn', text: 'Use temporary guest storage', onclick: async () => { await API.guest(); status = await API.status(); renderBox(); Notify.push({ title: 'Guest storage', body: 'Files will be lost at shutdown. Plug in the pendrive to keep them.' }); } }))));
        return;
      }
      const pin = h('input', { class: 'pin', type: 'password', inputmode: 'numeric', maxlength: 8, placeholder: sel.hasPin ? 'PIN' : 'Create a 4–8 digit PIN', autocomplete: 'off' });
      const msg = h('div', { class: 'pin-msg', text: sel.hasPin ? '' : `Welcome, ${sel.name}! Choose a PIN you'll use to sign in.` });
      const go = async () => {
        const r = await API.login(sel.name, pin.value).catch(e => ({ ok: false, error: e.message }));
        if (!r.ok) { msg.textContent = r.error; pin.value = ''; pin.animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 260 }); sound('error'); return; }
        localStorage.setItem('tri-last-user', sel.name); clearInterval(lockTimer); signIn(sel);
      };
      pin.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      box.append(h('div', { class: 'avatar big-avatar', style: { '--c': sel.color }, text: sel.name[0] }), h('div', { class: 'uname', text: sel.name }),
        h('div', { class: 'pinwrap' }, pin, h('button', { class: 'pin-go', html: I.U.fwd, onclick: go })), msg);
      if (API.demo) box.append(h('div', { class: 'pin-msg', style: { opacity: .7 }, text: 'Demo mode: any 4-digit PIN works (e.g. 1234).' }));
      setTimeout(() => pin.focus(), 350);
    };
    const enter = () => { if (lock.classList.contains('signin')) return; lock.classList.add('signin'); renderUsers(); renderBox(); };
    lock.addEventListener('click', enter);
    lock._key = e => { if (!lock.classList.contains('signin')) { enter(); } else if (e.key === 'Escape' && document.activeElement.tagName !== 'INPUT') lock.classList.remove('signin'); };
    document.addEventListener('keydown', lock._key);
  }

  async function signIn(acc) {
    user = acc;
    const lock = $('#lock'); document.removeEventListener('keydown', lock._key);
    if (Tri.WM.wins.length && Settings.user === acc.name) { lock.style.transition = 'opacity .35s'; lock.style.opacity = 0; setTimeout(() => lock.remove(), 350); sound('logon'); return; } // unlocking
    Tri.WM.closeAll();
    await Settings.load(acc.name);
    localStorage.setItem('tri-last-wall', Settings.get('wallpaper'));
    localStorage.setItem('tri-boot-sound', Settings.get('bootSound') === false ? 'off' : 'on');
    applySettings(); buildDesktop(); await Apps.loadInstalled(); renderTaskbar(); await renderIcons();
    lock.style.transition = 'opacity .45s'; lock.style.opacity = 0; setTimeout(() => lock.remove(), 450);
    sound('startup');
    Bus.emit('signedin', acc.name);
    setTimeout(() => {
      if (isExe()) Notify.push({ title: 'Tip: leaving full screen', body: 'Press F11, or use the power button in Start → Full screen on / off. Ctrl+Shift+Space opens Start.', silent: true, timeout: 12000 });
      Notify.push({ title: `Welcome, ${acc.name}`, body: API.demo ? 'You are in demo mode — nothing is saved. Inside VirtualBox, everything saves to your pendrive.' : `Saving to ${status.drive.source || 'the pendrive'}.`, silent: true });
      if (status.pendingUpdates && status.pendingUpdates.length) Notify.push({ app: 'TriUpdate', icon: I.A.update(), title: 'Update ready to install', body: status.pendingUpdates[0] + ' is in the Updates folder on your pendrive.', actions: [{ label: 'Install now', primary: true, run: () => Apps.open('update', { file: '/Updates/' + status.pendingUpdates[0] }) }, { label: 'Later', run: () => {} }], timeout: 15000 });
      if (status.safeMode) Notify.push({ app: 'TriUpdate', icon: I.A.update(), title: 'Started in safe mode', body: 'The installed update failed to start, so the built-in version is running. Open TriUpdate to roll back or reinstall.' });
    }, 900);
    if (!API.demo) API.display().then(d => { const want = Settings.get('resolution'); if (d.ok && want && d.current !== want) API.setDisplay(want); }).catch(() => {});
  }

  function lockScreen() { closeFlyouts(); sound('lock'); showLock(); }
  async function signOut() { closeFlyouts(); await API.logout().catch(() => {}); Tri.WM.closeAll(); Settings.user = null; $('#desktop')?.remove(); $('#taskbar')?.remove(); showLock(); }

  // ======================== SETTINGS → LOOK ========================
  function applySettings() {
    const s = Settings.data;
    document.body.classList.toggle('light', s.theme === 'light');
    document.body.classList.toggle('no-transparency', !s.transparency);
    document.body.classList.toggle('night', !!s.nightLight);
    document.body.classList.toggle('tb-left-align', s.taskbarAlign === 'left');
    document.documentElement.style.setProperty('--accent', s.accent);
    document.documentElement.style.setProperty('--accent-soft', s.accent + '2e');
    $('#dimmer').style.opacity = (100 - s.brightness) / 100 * 0.7;
    const wp = $('#wallpaper'); const css = wallCSS(s.wallpaper);
    wp.style.background = ''; if (css.startsWith('url')) { wp.style.backgroundImage = css; wp.style.backgroundSize = 'cover'; wp.style.backgroundPosition = 'center'; } else wp.style.background = css;
    localStorage.setItem('tri-last-wall', s.wallpaper);
    const tb = $('#taskbar'); if (tb) tb.classList.toggle('autohide', !!s.autohide);
    if ($('#icons')) $('#icons').style.display = s.desktopIcons ? '' : 'none';
  }
  Bus.on('settings', () => { applySettings(); });
  Bus.on('setting:pinned', () => renderTaskbar());
  Bus.on('setting:startPinned', () => renderStart());

  // ======================== DESKTOP ========================
  function buildDesktop() {
    $('#desktop')?.remove(); $('#taskbar')?.remove();
    const desk = h('div', { id: 'desktop' }, h('div', { id: 'icons' }), h('div', { id: 'snap-preview' }), h('div', { id: 'windows' }));
    $('#app').append(desk);
    buildTaskbar(); buildFlyouts();
    desk.addEventListener('contextmenu', e => { if (e.target.closest('.window, .dicon')) return; e.preventDefault(); desktopMenu(e.clientX, e.clientY); });
    // rubber-band selection
    desk.addEventListener('mousedown', e => {
      if (e.button !== 0 || e.target.closest('.window, .dicon')) return;
      $$('.dicon.sel').forEach(d => d.classList.remove('sel'));
      const sx = e.clientX, sy = e.clientY; const r = h('div', { id: 'selrect' }); desk.append(r);
      const mm = ev => { const x = Math.min(sx, ev.clientX), y = Math.min(sy, ev.clientY), w = Math.abs(ev.clientX - sx), hh = Math.abs(ev.clientY - sy); Object.assign(r.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' });
        $$('.dicon').forEach(d => { const b = d.getBoundingClientRect(); d.classList.toggle('sel', b.right > x && b.left < x + w && b.bottom > y && b.top < y + hh); }); };
      const mu = () => { r.remove(); removeEventListener('mousemove', mm); removeEventListener('mouseup', mu); };
      addEventListener('mousemove', mm); addEventListener('mouseup', mu);
    });
    // drop files from the host computer onto the desktop (works in the browser preview and Electron)
    desk.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files') || (e.dataTransfer.types.includes('text/tri-deskicon') && !e.target.closest('.window'))) e.preventDefault(); });
    desk.addEventListener('drop', e => {
      const n = e.dataTransfer.getData('text/tri-deskicon'); if (!n || e.target.closest('.window')) return;
      const tgt = e.target.closest('.dicon'); if (tgt && tgt.dataset.name !== n && tgt.dataset.path) return;   // dropped on a folder: that folder handles it
      e.preventDefault();
      const box = $('#icons'); const r = box.getBoundingClientRect(); const sz = { small: [70, 84], medium: [90, 104], large: [116, 132] }[Settings.get('deskIconSize') || 'medium'];
      const col = Math.max(0, Math.floor((e.clientX - r.left) / sz[0])), row = Math.max(0, Math.floor((e.clientY - r.top) / sz[1]));
      const pos = { ...(Settings.get('deskPos') || {}) };
      // fill in where every icon is now, so the others stay put
      for (const el of box.children) if (!pos[el.dataset.name]) { const b = el.getBoundingClientRect(); pos[el.dataset.name] = [Math.round((b.left - r.left) / sz[0]), Math.round((b.top - r.top) / sz[1])]; }
      const taken = Object.entries(pos).find(([k, v]) => k !== n && v[0] === col && v[1] === row);
      if (taken) pos[taken[0]] = pos[n] || [col, row + 1];
      pos[n] = [col, row]; Settings.set('deskAuto', false); Settings.set('deskPos', pos); renderIcons();
    });
    desk.addEventListener('drop', async e => {
      if (!e.dataTransfer.files.length || e.target.closest('.window')) return; e.preventDefault();   // 2.9: a file dropped on a window belongs to that window only
      for (const f of e.dataTransfer.files) {
        if (f.name.endsWith('.triupdate')) { Apps.open('update', { blob: f, name: f.name }); continue; }
        await API.write(`/Users/${user.name}/Desktop/${f.name}`, f);
      }
      renderIcons();
    });
  }
  const deskPath = () => `/Users/${user.name}/Desktop`;
  async function renderIcons() {
    const box = $('#icons'); if (!box) return; box.innerHTML = '';
    const sys = [{ name: 'This PC', icon: I.A.pc(), run: () => Apps.open('explorer', { path: '/' }) }, { name: 'Recycle Bin', icon: I.A.recycle(), run: () => Apps.open('explorer', { path: '/RecycleBin/' + user.name }), bin: true },
      { name: 'TrimangeesStore', icon: I.A.store(), run: () => Apps.open('store') }, { name: 'Trimangees Browser', icon: I.A.browser(), run: () => Apps.open('browser') }];
    try { const bin = await API.list('/RecycleBin/' + user.name); if (bin.filter(b => !b.name.startsWith('.')).length) sys[1].icon = I.A.recycleFull(); } catch {}
    let items = []; try { items = (await API.list(deskPath())).filter(i => !i.name.startsWith('.')); } catch {}
    { const by = Settings.get('deskSort') || 'name'; const cmp = { name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), date: (a, b) => b.mtime - a.mtime, size: (a, b) => b.size - a.size, type: (a, b) => (a.name.split('.').pop()).localeCompare(b.name.split('.').pop()) || a.name.localeCompare(b.name) }[by] || ((a, b) => a.name.localeCompare(b.name));
      items.sort((a, b) => (b.dir - a.dir) || cmp(a, b)); }
    box.className = 'isz-' + (Settings.get('deskIconSize') || 'medium');
    const mkIcon = (name, icon, run, ctx, path) => {
      const d = h('div', { class: 'dicon', tabindex: 0 }, h('div', { class: 'ic', html: icon }), h('div', { class: 'lbl', text: name }));
      d.addEventListener('mousedown', e => { if (!e.ctrlKey) $$('.dicon.sel').forEach(x => x !== d && x.classList.remove('sel')); d.classList.add('sel'); });
      d.addEventListener('dblclick', run); d.addEventListener('keydown', e => e.key === 'Enter' && run());
      d.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); menu(e.clientX, e.clientY, ctx); });
      if (path) { d.draggable = true; d.addEventListener('dragstart', e => e.dataTransfer.setData('text/tri-path', path)); }
      return d;
    };
    for (const s of sys) { const el = mkIcon(s.name, s.icon, s.run, [{ label: 'Open', icon: I.U.open, run: s.run }, s.bin ? { label: 'Empty Recycle Bin', icon: I.U.trash, run: emptyBin } : null]); el.dataset.name = ':' + s.name; el.draggable = true; el.addEventListener('dragstart', e => e.dataTransfer.setData('text/tri-deskicon', el.dataset.name)); box.append(el); }
    for (const it of items) {
      const p = joinPath(deskPath(), it.name);
      const isImg = /\.(png|jpe?g|gif|webp)$/i.test(it.name);
      const icon = isImg ? `<img src="${API.url(p)}" style="object-fit:cover;border-radius:4px" alt="">` : I.fileIcon(it.name, it.dir);
      const el = mkIcon(it.name, icon, () => openFile(p, it.dir), [
        { label: 'Open', icon: I.U.open, run: () => openFile(p, it.dir) }, !it.dir ? { label: 'Open with TriPad', icon: I.U.edit, run: () => Apps.open('notepad', { path: p }) } : null, '-',
        { label: 'Rename', icon: I.U.rename, key: 'F2', run: async () => { const n = await Tri.promptBox('Rename', it.name); if (n && n !== it.name) { const r = await API.rename(p, joinPath(deskPath(), n)); if (r.ok === false) Notify.push({ title: r.error }); renderIcons(); } } },
        { label: 'Delete', icon: I.U.trash, key: 'Del', run: async () => { await API.trash(p, user.name); renderIcons(); } },
        { label: 'Show in Files', icon: I.A.explorer(), run: () => Apps.open('explorer', { path: deskPath() }) }]);
      el.dataset.path = p; el.dataset.name = it.name;
      if (it.dir) { el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('sel'); }); el.addEventListener('dragleave', () => el.classList.remove('sel')); el.addEventListener('drop', async e => { e.preventDefault(); e.stopPropagation(); const src = e.dataTransfer.getData('text/tri-path'); if (src && src !== p) { await API.move(src, p); renderIcons(); } }); }
      el.addEventListener('dragstart', e => e.dataTransfer.setData('text/tri-deskicon', it.name));
      box.append(el);
    }
    // 2.9: icons you moved stay where you put them (unless "Auto arrange" is on)
    if (!Settings.get('deskAuto')) { const pos = Settings.get('deskPos') || {}; for (const el of box.children) { const q = pos[el.dataset.name]; if (q) { el.style.gridColumn = q[0] + 1; el.style.gridRow = q[1] + 1; } } }
  }
  renderIcons = Tri.serial(renderIcons);
  Bus.on('fs:changed', dir => { if (!dir || dir === deskPath() || dir.startsWith('/RecycleBin')) renderIcons(); });
  async function emptyBin() {
    if (!(await Tri.confirmBox('Empty Recycle Bin?', 'Everything in the Recycle Bin will be permanently deleted from the pendrive.', null, 'Delete'))) return;
    for (const it of await API.list('/RecycleBin/' + user.name)) await API.del('/RecycleBin/' + user.name + '/' + it.name);
    renderIcons(); Bus.emit('fs:changed', '/RecycleBin/' + user.name);
  }
  function desktopMenu(x, y) {
    menu(x, y, [
      { label: 'View', icon: I.U.grid, sub: [
        ...[['large', 'Large icons'], ['medium', 'Medium icons'], ['small', 'Small icons']].map(([k, l]) => ({ label: l, checked: (Settings.get('deskIconSize') || 'medium') === k, run: () => { Settings.set('deskIconSize', k); renderIcons(); } })), '-',
        { label: 'Auto arrange icons', checked: !!Settings.get('deskAuto'), run: () => { Settings.set('deskAuto', !Settings.get('deskAuto')); if (Settings.get('deskAuto')) Settings.set('deskPos', {}); renderIcons(); } },
        '-',
        { label: 'Show desktop icons', checked: Settings.get('desktopIcons'), run: () => Settings.set('desktopIcons', !Settings.get('desktopIcons')) }] },
      { label: 'Sort by', icon: I.U.sort, sub: [['name', 'Name'], ['size', 'Size'], ['type', 'Item type'], ['date', 'Date modified']].map(([k, l]) => ({ label: l, checked: (Settings.get('deskSort') || 'name') === k, run: () => { Settings.set('deskSort', k); Settings.set('deskPos', {}); renderIcons(); } })) },
      { label: 'Refresh', icon: I.U.refresh, run: renderIcons },
      { label: 'New', icon: I.U.plus, sub: [
        { label: 'Sticky note', icon: I.U.newfile, run: () => window.TriStickies && TriStickies.add() },
        { label: 'Task (TriPlanner)', icon: I.U.newfile, run: () => Apps.open('planner') },
        { label: 'Folder', icon: I.U.newfolder, run: async () => { const n = await Tri.promptBox('New folder', 'New folder'); if (n) { await API.mkdir(joinPath(deskPath(), n)); renderIcons(); } } },
        { label: 'Text document', icon: I.U.newfile, run: async () => { const n = await Tri.promptBox('New text document', 'New text document.txt'); if (n) { await API.write(joinPath(deskPath(), n), ''); renderIcons(); } } }] },
      '-', { label: 'Display settings', icon: I.U.display, run: () => Apps.open('settings', { page: 'system' }) },
      { label: 'Personalize', icon: I.U.palette, run: () => Apps.open('settings', { page: 'personal' }) },
      '-', { label: 'Open in Terminal', icon: I.A.terminal(), run: () => Apps.open('terminal', { cwd: deskPath() }) },
      { label: 'Next wallpaper', icon: I.U.pics, run: () => { const k = Object.keys(WALLS); Settings.set('wallpaper', k[(k.indexOf(Settings.get('wallpaper')) + 1) % k.length]); } }]);
  }

  // ======================== TASKBAR ========================
  function buildTaskbar() {
    const tb = h('div', { id: 'taskbar' },
      h('div', { class: 'tb-left' }, h('div', { class: 'tb-weather', id: 'tb-weather', onclick: () => toggleFly('widgets') }, h('div', { class: 'wi', html: I.W.partly() }), h('div', {}, h('b', { text: '—°' }), h('small', { text: 'Weather' })))),
      h('div', { class: 'tb-center', id: 'tb-center' }),
      h('div', { class: 'tb-right' },
        h('div', { class: 'tray', id: 'tb-drive', title: 'TRIMANGEES pendrive', onclick: () => toggleFly('drivefly'), html: I.U.usb || I.A.drive() }),
        h('div', { class: 'tray', id: 'tray', onclick: () => toggleFly('quick'), html: `<span id="tray-net">${I.U.wifi}</span><span id="tray-vol">${I.U.vol}</span><span id="tray-bat"></span>` }),
        h('div', { class: 'tb-clock', id: 'tb-clock', onclick: () => toggleFly('notif') }, h('div', { class: 'ct' }), h('div', { class: 'cd' })),
        h('div', { class: 'show-desktop', title: 'Show desktop', onclick: () => WM.showDesktop() })));
    $('#app').append(tb);
    tb.addEventListener('contextmenu', e => { e.preventDefault(); if (e.target.closest('.tbtn.app')) return; menu(e.clientX, e.clientY, [{ label: 'Task Manager', icon: I.A.taskmgr(), key: 'Ctrl+Shift+Esc', run: () => Apps.open('taskmgr') }, '-', { label: 'Taskbar settings', icon: I.U.gear, run: () => Apps.open('settings', { page: 'personal' }) }]); });
    tickClock(); setInterval(tickClock, 1000); updateTray(); setInterval(updateTray, 15000); loadWeather(); setInterval(loadWeather, 20 * 60000);
  }
  function tickClock() {
    const c = $('#tb-clock'); if (!c) return; const d = new Date();
    // 2.9: only touch the clock when its text really changes (redrawing it every second could flash black on some graphics chips)
    const put = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
    put(c.querySelector('.ct'), d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: Settings.get('showSeconds') ? '2-digit' : undefined, hour12: !Settings.get('clock24') }));
    put(c.querySelector('.cd'), d.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' }));
    let b = c.querySelector('.badge'); const n = Notify.list.length;
    if (n && !b) c.append(b = h('div', { class: 'badge' })); if (b) { if (n) put(b, n > 9 ? '9+' : String(n)); else b.remove(); }
  }
  Bus.on('notify', tickClock);
  async function updateTray() {
    try { const n = await API.net(); { const v = n.connected && navigator.onLine ? (n.interfaces.some(i => /^w/.test(i.name)) ? I.U.wifi : I.U.ethernet) : I.U.nonet; const t = $('#tray-net'); if (t.__v !== v) { t.__v = v; t.innerHTML = v; } } } catch {}
    try { const s = await API.sys(); if (!window.TriBattery) { const t = $('#tray-bat'), v = s.battery ? I.U.battery : ''; if (t.__v !== v) { t.__v = v; t.innerHTML = v; } } window.__lastSys = s; } catch {}
    try {
      status = await API.status(); const d = status.drive, el = $('#tb-drive'); if (!el) return;
      const pct = d.total ? d.free / d.total : 1; el.classList.toggle('warn', pct < .1 && pct >= .03); el.classList.toggle('bad', pct < .03 || !d.ok);
      el.title = d.ok ? `TRIMANGEES pendrive — ${fmtSize(d.free || 0)} free of ${fmtSize(d.total || 0)}` : 'No pendrive';
      if (d.total && pct < .1 && !updateTray.warned) { updateTray.warned = true;
        Notify.push({ app: 'Pendrive', icon: I.A.drive(), title: pct < .03 ? 'Pendrive is almost full' : 'Pendrive is getting full', body: `Only ${fmtSize(d.free)} left on TRIMANGEES. Files may fail to save when it runs out.`, timeout: 12000, actions: [{ label: 'Free up space', primary: true, run: () => toggleFly('drivefly') }] }); }
    } catch {}
  }

  // ======================== PENDRIVE METER ========================
  function renderDrive() {
    const f = $('#drivefly'); f.innerHTML = '';
    const d = (status && status.drive) || {};
    const head = h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px' } }, h('div', { html: I.A.drive(), style: { width: '40px', flex: 'none' } }),
      h('div', { style: { flex: 1 } }, h('b', { text: 'TRIMANGEES pendrive', style: { fontSize: '15px' } }), h('div', { class: 'small muted', text: d.ok ? (d.source || 'Connected') + (status.host === 'exe' ? ' · TrimangeesOS Max runs from it' : '') : 'Not connected' })));
    const pct = d.total ? (1 - d.free / d.total) : 0;
    const big = h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: '14px' } },
      h('span', { style: { fontSize: '26px', fontWeight: 600 }, text: d.total ? fmtSize(d.free) : '—' }), h('span', { class: 'muted small', text: d.total ? `free of ${fmtSize(d.total)} · ${Math.round(pct * 100)}% used` : '' }));
    const bar = h('div', { class: 'drv-bar' }, h('span', { style: { width: Math.round(pct * 100) + '%', background: pct > .9 ? '#ff4f5e' : 'var(--accent)' } }));
    const leg = h('div', { class: 'drv-leg' }, h('span'), h('span', { class: 'muted small', text: 'Working out what uses the space…' }), h('span'));
    const health = h('div', { class: 'small', style: { marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '4px' } });
    const btn = (label, icon, fn) => h('button', { class: 'btn', style: { flex: 1, justifyContent: 'center' }, html: icon + label, onclick: fn });
    const row1 = h('div', { style: { display: 'flex', gap: '6px', marginTop: '14px' } },
      btn('Speed test', I.U.refresh, async e => { const b = e.currentTarget; b.disabled = true; b.lastChild.textContent = 'Testing…'; const r = await API.driveSpeed().catch(x => ({ ok: false, error: x.message })); b.disabled = false; b.lastChild.textContent = 'Speed test';
        health.prepend(h('div', { html: r.ok ? `${r.verified ? '✅' : '⚠️'} <b>Write ${r.write.toFixed(1)} MB/s · Read ${r.read.toFixed(1)} MB/s</b>${r.verified ? ' — data checked OK' : ' — data did not read back correctly, back up your files'}<div class="muted">${r.write < 5 ? 'Quite slow — big files and updates will take a while.' : r.write < 20 ? 'Normal for a USB 2 pendrive.' : 'Fast — great for TrimangeesOS Max.'}</div>` : '⚠️ ' + esc(r.error || 'Test failed') })); }),
      btn('Check & repair', I.U.check, async () => { const r = await API.driveCheck().catch(x => ({ ok: false, error: x.message }));
        health.prepend(h('div', { html: !r.ok ? '⚠️ ' + esc(r.error) : (r.fixed.length || r.missing.length) ? `🛠️ <b>Repaired</b> — ${r.missing.length ? 'recreated ' + r.missing.length + ' missing folder(s). ' : ''}${r.fixed.length ? 'Reset ' + r.fixed.length + ' damaged settings file(s): ' + esc(r.fixed.join(', ')) + ' (the old copy was kept as .broken).' : ''}` : `✅ <b>All good</b> — folders and ${r.checked} settings files are healthy.` })); }));
    const row2 = h('div', { style: { display: 'flex', gap: '6px', marginTop: '6px' } },
      btn('Storage settings', I.U.gear, () => { closeFlyouts(); Apps.open('settings', { page: 'storage' }); }),
      isExe() ? btn('Eject safely', I.A.drive(), async () => { if (await Tri.confirmBox('Close and eject the pendrive?', 'TrimangeesOS Max will save everything and close. Then Windows ejects the TRIMANGEES pendrive and tells you when it is safe to pull it out.', null, 'Close and eject')) power('shutdown', { eject: true }); }) : null);
    f.append(head, big, bar, leg, health, row1, row2);
    if (!d.ok) return;
    API.driveUsage().then(u => {
      if (!u || !u.ok || !f.isConnected) return;
      bar.innerHTML = ''; leg.innerHTML = '';
      const parts = u.parts.filter(p => p.bytes > 0).sort((a, b) => b.bytes - a.bytes);
      for (const p of [...parts, { label: 'Other files on the pendrive', color: '#5d6680', bytes: u.other }]) { if (p.bytes <= 0) continue; bar.append(h('span', { title: p.label, style: { width: (p.bytes / u.total * 100) + '%', background: p.color } })); }
      for (const p of parts) leg.append(h('i', { style: { background: p.color } }), h('span', { text: p.label }), h('span', { class: 'muted', style: { display: 'flex', gap: '6px', alignItems: 'center' } }, fmtSize(p.bytes),
        p.key === 'bin' ? h('button', { class: 'tbb', style: { height: '22px' }, text: 'Empty', onclick: async () => { await emptyAllBins(); renderDrive(); } }) :
        p.clean ? h('button', { class: 'tbb', style: { height: '22px' }, text: 'Remove', onclick: async () => { if (await Tri.confirmBox('Remove ' + p.label.toLowerCase() + '?', p.key === 'oldsystem' ? 'This frees space, but you will not be able to roll back to the previous system version in TriUpdate.' : 'These are leftovers from older versions of the Windows app and are not used any more.', null, 'Remove')) { await API.driveCleanup(p.key); renderDrive(); } } }) : null));
      if (u.other > 0) leg.append(h('i', { style: { background: '#5d6680' } }), h('span', { text: 'Other files on the pendrive' }), h('span', { class: 'muted', text: fmtSize(u.other) }));
      leg.append(h('span'), h('span', { class: 'muted small', text: `${u.files.toLocaleString()} files${u.partial ? ' (counted for 20 seconds — some folders were skipped)' : ''}` }), h('span'));
    }).catch(() => {});
  }
  async function emptyAllBins() {
    for (const a of accounts.length ? accounts : [{ name: user.name }]) {
      const dir = '/RecycleBin/' + a.name; let items = []; try { items = await API.list(dir); } catch {}
      if (a.name !== user.name && items.length) continue; // only empty your own bin
      for (const it of items) if (it.name !== '.index.json') await API.del(dir + '/' + it.name);
      if (a.name === user.name) await API.writeJSON(dir + '/.index.json', {}).catch(() => {});
    }
    Bus.emit('fs:changed', '/RecycleBin/' + user.name);
  }
  function renderTaskbar() {
    const c = $('#tb-center'); if (!c) return; c.innerHTML = '';
    c.append(h('button', { class: 'tbtn', id: 'startbtn', title: 'Start', html: I.A.logo(), onclick: () => toggleFly('start') }),
      h('button', { class: 'tbtn search-pill', id: 'searchbtn', html: I.U.search + '<span>Search</span>', onclick: () => toggleFly('search') }),
      h('button', { class: 'tbtn', title: 'Task View', html: I.U.taskview, onclick: toggleTaskView }));
    const pinned = Settings.get('pinned').filter(id => Apps.get(id));
    const running = [...new Set(WM.wins.map(w => w.app))];
    const order = [...pinned, ...running.filter(a => !pinned.includes(a))];
    for (const id of order) {
      const wins = WM.wins.filter(w => w.app === id);
      const b = h('button', { class: 'tbtn app' + (wins.length ? ' running' : '') + (WM.active && WM.active.app === id && WM.active.state !== 'min' ? ' active' : ''), html: Apps.icon(id), 'data-app': id });
      b.onclick = () => {
        if (!wins.length) return Apps.open(id);
        if (wins.length === 1) { const w = wins[0]; if (WM.active === w && w.state !== 'min') WM.minimize(w); else WM.focus(w); return; }
        const top = wins.find(w => w === WM.active); WM.focus(top ? wins[(wins.indexOf(top) + 1) % wins.length] : wins[0]);
      };
      b.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); const pin = Settings.get('pinned').includes(id);
        // 2.9: jump list — pinned and recent files for this app, like Windows
        const jl = window.TriJump ? TriJump.items(id) : [];
        menu(e.clientX, e.clientY - 10, [
        ...jl, jl.length ? '-' : null,
        { label: Apps.get(id).name, icon: Apps.icon(id), run: () => Apps.open(id) }, wins.length && !Apps.get(id).single ? { label: 'New window', icon: I.U.plus, run: () => Apps.open(id) } : null, '-',
        { label: pin ? 'Unpin from taskbar' : 'Pin to taskbar', icon: I.U.pin, run: () => Settings.set('pinned', pin ? Settings.get('pinned').filter(x => x !== id) : [...Settings.get('pinned'), id]) },
        wins.length ? { label: wins.length > 1 ? 'Close all windows' : 'Close window', icon: I.U.close, run: () => wins.forEach(w => WM.close(w)) } : null]); };
      if (pinned.includes(id)) {
        b.draggable = true; b.dataset.app = id;
        b.ondragstart = e => { e.dataTransfer.setData('text/tri-pin', id); e.dataTransfer.effectAllowed = 'move'; b.classList.add('dragging'); $$('.tb-preview').forEach(p => p.remove()); };
        b.ondragend = () => { b.classList.remove('dragging'); $$('.tbtn.app').forEach(x => x.classList.remove('drop-l', 'drop-r')); };
        b.ondragover = e => { if (!e.dataTransfer.types.includes('text/tri-pin')) return; e.preventDefault(); const r = b.getBoundingClientRect(); const right = e.clientX > r.left + r.width / 2; b.classList.toggle('drop-r', right); b.classList.toggle('drop-l', !right); };
        b.ondragleave = () => b.classList.remove('drop-l', 'drop-r');
        b.ondrop = e => { e.preventDefault(); const from = e.dataTransfer.getData('text/tri-pin'); if (!from || from === id) return; const r = b.getBoundingClientRect(); const right = e.clientX > r.left + r.width / 2;
          const l = Settings.get('pinned').filter(x => x !== from); let i = l.indexOf(id); if (right) i++; l.splice(i, 0, from); Settings.set('pinned', l); };
      }
      { let hoverT = 0; b.addEventListener('dragenter', e => { if (!e.dataTransfer.types.includes('text/tri-path')) return; clearTimeout(hoverT); hoverT = setTimeout(() => { if (wins.length) WM.focus(wins[0]); }, 650); });
        b.addEventListener('dragleave', () => clearTimeout(hoverT));
        b.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('text/tri-path')) e.preventDefault(); });
        b.addEventListener('drop', e => { const p = e.dataTransfer.getData('text/tri-path'); if (!p) return; e.preventDefault(); e.stopPropagation(); clearTimeout(hoverT); Apps.open(id, { path: p }); Settings.addRecent(p); }); }
      let pvT; b.onmouseenter = () => { if (!wins.length) return; pvT = setTimeout(() => showPreview(b, id), 450); };
      b.onmouseleave = () => { clearTimeout(pvT); setTimeout(() => { const p = $('.tb-preview'); if (p && !p.matches(':hover')) p.remove(); }, 200); };
      c.append(b);
    }
  }
  function showPreview(btn, id) {
    $$('.tb-preview').forEach(p => p.remove());
    const wins = WM.wins.filter(w => w.app === id); if (!wins.length) return;
    const p = h('div', { class: 'tb-preview' }, wins.map(w => h('div', { class: 'pv', onclick: () => { WM.focus(w); p.remove(); } },
      h('div', { class: 'ph', html: w.icon + `<span>${esc(w.title)}</span>` }, h('button', { class: 'x', html: I.U.x, onclick: e => { e.stopPropagation(); WM.close(w); p.remove(); } })),
      h('div', { class: 'thumb', html: w.icon }))));
    document.body.append(p); const r = btn.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(r.left + r.width / 2 - p.offsetWidth / 2, innerWidth - p.offsetWidth - 8)) + 'px';
    p.onmouseleave = () => p.remove();
  }
  Bus.on('wins', () => renderTaskbar()); Bus.on('apps', () => { renderTaskbar(); renderStart(); });

  // ======================== FLYOUTS ========================
  let openFly = null;
  function buildFlyouts() {
    $$('.flyout').forEach(f => f.remove());
    for (const id of ['start', 'searchfly', 'widgets', 'quick', 'notif', 'drivefly']) $('#app').append(h('div', { class: 'flyout', id }));
    renderStart();
  }
  function toggleFly(name) {
    const id = name === 'search' ? 'searchfly' : name;
    if (openFly === id) return closeFlyouts();
    closeFlyouts(); const el = $('#' + id); if (!el) return;
    ({ start: renderStart, searchfly: renderSearch, widgets: renderWidgets, quick: renderQuick, notif: renderNotif, drivefly: renderDrive })[id]();
    el.classList.add('open'); openFly = id;
    $('#startbtn')?.classList.toggle('on', id === 'start');
    const inp = el.querySelector('input.searchbox, .s-search input'); if (inp) setTimeout(() => inp.focus(), 60);
  }
  function closeFlyouts() { $$('.flyout.open').forEach(f => f.classList.remove('open')); openFly = null; $('#startbtn')?.classList.remove('on'); }
  document.addEventListener('mousedown', e => {
    if (!openFly) return;
    if (e.target.closest('.flyout, #taskbar .tbtn, #tray, #tb-drive, #tb-clock, #tb-weather, .ctx, .sys-dialog-back')) return;
    closeFlyouts();
  });

  // ---- Start ----
  let startMode = 'pinned';
  function renderStart() {
    const s = $('#start'); if (!s || !user) return; s.innerHTML = '';
    const inp = h('input', { placeholder: 'Search for apps, settings, and documents', oninput: e => { if (e.target.value) { toggleFly('search'); const si = $('#searchfly input'); si.value = e.target.value; si.dispatchEvent(new Event('input')); } } });
    s.append(h('div', { class: 's-search', html: I.U.search }, inp));
    const body = h('div', { class: 's-body' }); s.append(body);
    if (startMode === 'pinned') {
      body.append(h('div', { class: 's-head' }, h('span', { text: 'Pinned' }), h('button', { html: 'All apps ' + I.U.chevR, onclick: () => { startMode = 'all'; renderStart(); } })));
      const grid = h('div', { class: 'pinned' });
      const ids = [...Settings.get('startPinned').filter(id => Apps.get(id)), ...Object.keys(Apps.list).filter(k => Apps.list[k].installed && !Settings.get('startPinned').includes(k))];
      for (const id of ids) {
        const a = Apps.get(id);
        const it = h('div', { class: 'pin-app', draggable: true, html: Apps.icon(id) + `<span>${esc(a.name)}</span>`, onclick: () => { closeFlyouts(); Apps.open(id); } });
        it.ondragstart = e => { e.dataTransfer.setData('text/tri-app', id); e.dataTransfer.effectAllowed = 'copy'; };
        it.oncontextmenu = e => { e.preventDefault(); const tp = Settings.get('pinned').includes(id); const sp = Settings.get('startPinned').includes(id); menu(e.clientX, e.clientY, [
          { label: 'Open', icon: I.U.open, run: () => { closeFlyouts(); Apps.open(id); } },
          sp ? { label: 'Move to front', icon: I.U.up, run: () => Settings.set('startPinned', [id, ...Settings.get('startPinned').filter(x => x !== id)]) } : null,
          sp ? { label: 'Unpin from Start', icon: I.U.pin, run: () => Settings.set('startPinned', Settings.get('startPinned').filter(x => x !== id)) } : null,
          { label: tp ? 'Unpin from taskbar' : 'Pin to taskbar', icon: I.U.pin, run: () => Settings.set('pinned', tp ? Settings.get('pinned').filter(x => x !== id) : [...Settings.get('pinned'), id]) }]); };
        grid.append(it);
      }
      body.append(grid);
      body.append(h('div', { class: 's-head' }, h('span', { text: 'Recommended' }), h('button', { html: 'More ' + I.U.chevR, onclick: () => { closeFlyouts(); Apps.open('explorer', { path: '/Users/' + user.name }); } })));
      const recs = h('div', { class: 'recs' });
      // 3.0: apps you opened lately sit next to your recent files
      const ra = (Settings.get('recentApps') || []).filter(id => Apps.get(id) && !Settings.get('startPinned').includes(id)).slice(0, 2);
      for (const id of ra) recs.append(h('div', { class: 'rec', onclick: () => { closeFlyouts(); Apps.open(id); } }, h('span', { html: Apps.icon(id) }), h('div', {}, h('b', { text: Apps.get(id).name }), h('small', { text: 'Recently opened app' }))));
      const recent = Settings.get('recent').slice(0, 6 - ra.length);
      if (!recent.length && !ra.length) recs.append(h('div', { class: 'muted small', style: { gridColumn: 'span 2', padding: '8px' }, text: 'Files you open will show up here.' }));
      for (const r of recent) recs.append(h('div', { class: 'rec', onclick: () => { closeFlyouts(); openFile(r.path); } }, h('span', { html: I.fileIcon(r.path, false) }), h('div', {}, h('b', { text: baseName(r.path) }), h('small', { text: timeAgo(r.t) }))));
      body.append(recs);
    } else {
      body.append(h('div', { class: 's-head' }, h('span', { text: 'All apps' }), h('button', { html: I.U.chevL + ' Back', onclick: () => { startMode = 'pinned'; renderStart(); } })));
      const list = h('div', { class: 'allapps' }); let last = '';
      for (const a of Apps.all()) { const L = a.name[0].toUpperCase(); if (L !== last) { list.append(h('div', { class: 'letter', text: L })); last = L; } list.append(h('div', { class: 'row', draggable: true, ondragstart: e => e.dataTransfer.setData('text/tri-app', a.id), html: Apps.icon(a.id) + `<span>${esc(a.name)}</span>`, onclick: () => { closeFlyouts(); Apps.open(a.id); } })); }
      body.append(list);
    }
    s.append(h('div', { class: 's-foot' },
      h('div', { class: 's-user', onclick: e => menu(e.clientX, e.clientY - 120, [{ label: 'Account settings', icon: I.U.user, run: () => { closeFlyouts(); Apps.open('settings', { page: 'accounts' }); } }, { label: 'Lock', icon: I.U.lock, key: 'Win+L', run: lockScreen }, { label: 'Sign out', icon: I.U.signout, run: signOut },
        '-', ...accounts.filter(a => a.name !== user.name).map(a => ({ label: 'Switch to ' + a.name, icon: I.U.users, run: signOut }))]) },
        h('div', { class: 'avatar', style: { '--c': user.color }, text: user.name[0] }), h('span', { text: user.name })),
      h('button', { class: 'iconbtn', title: 'Power', html: I.U.power, onclick: e => powerMenu(e.clientX, e.clientY - 130) })));
  }
  const isExe = () => status && status.host === 'exe';
  async function hostWin(a) { try { const r = await fetch('http://127.0.0.1:7778/window?a=' + a, { method: 'POST' }); return await r.json(); } catch { return null; } }
  window.TriHost = { win: hostWin, isExe };
  function powerMenu(x, y) {
    if (isExe()) return menu(x, y - 120, [{ label: 'Lock', icon: I.U.lock, run: lockScreen }, '-',
      { label: 'Full screen on / off', icon: I.U.fullscreen, key: 'F11', run: () => hostWin('fullscreen') },
      { label: 'Minimize to Windows', icon: I.U.min, run: () => hostWin('minimize') }, '-',
      { label: 'Restart TrimangeesOS Max', icon: I.U.restart, run: () => power('restart') }, { label: 'Close TrimangeesOS Max', icon: I.U.power, run: () => power('shutdown') },
      { label: 'Close and eject pendrive', icon: I.A.drive(), run: () => power('shutdown', { eject: true }) }]);
    menu(x, y, [{ label: 'Lock', icon: I.U.lock, run: lockScreen }, { label: 'Restart', icon: I.U.restart, run: () => power('restart') }, { label: 'Shut down', icon: I.U.power, run: () => power('shutdown') }]);
  }
  // Shut down / restart: save everything, then (exe) optionally eject the pendrive once the app has closed
  async function power(action, opts = {}) {
    closeFlyouts();
    const restart = action === 'restart';
    const steps = [['save', 'Saving your settings'], ['apps', 'Closing apps'], ['files', 'Finishing writes to the pendrive'], ['off', restart ? 'Restarting TrimangeesOS Max' : isExe() ? 'Closing TrimangeesOS Max' : 'Shutting down']];
    const list = h('div', { class: 'steps' }, steps.map(([k, t]) => h('div', { class: 'step', 'data-k': k }, h('i'), h('span', { text: t }))));
    const safe = h('div', { class: 'safe' });
    const ov = h('div', { id: 'bye' }, h('div', { class: 'logo', html: I.A.logo() }), h('h2', { text: restart ? 'Restarting' : 'Shutting down' }), list, safe);
    document.body.append(ov); requestAnimationFrame(() => ov.classList.add('on'));
    sound('lock');
    const mark = (k, st) => { const el = list.querySelector(`[data-k="${k}"]`); el.className = 'step ' + st; };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    mark('save', 'doing'); if (Settings.user) await API.writeJSON(Settings.file(), Settings.data).catch(() => {}); Bus.emit('power:saving'); await wait(500); mark('save', 'done');
    mark('apps', 'doing'); try { Tri.WM.closeAll(); } catch {} await wait(500); mark('apps', 'done');
    mark('files', 'doing'); await API.status().catch(() => {}); await wait(600); mark('files', 'done');
    mark('off', 'doing');
    if (!restart && isExe()) {
      if (opts.eject) await hostWin('eject-on-exit');
      safe.innerHTML = opts.eject
        ? '<b>Everything is saved</b>When this screen closes, Windows will eject the TRIMANGEES pendrive and tell you when it\'s safe to remove it.'
        : '<b>Everything is saved</b>Wait for this screen to close. Then it\'s safe to remove the TRIMANGEES pendrive (use Safely Remove Hardware in Windows to be extra sure).';
      safe.classList.add('on'); await wait(1800);
    } else if (!restart && !API.demo) { safe.innerHTML = '<b>Everything is saved</b>The virtual machine is powering off. You can remove the pendrive once VirtualBox has closed it.'; safe.classList.add('on'); await wait(1200); }
    const r = await API.power(action).catch(e => ({ ok: false, error: e.message }));
    if (!r.ok) { await wait(1000); ov.remove(); Notify.push({ title: restart ? 'Restart' : 'Shut down', body: r.error || 'Not available here.' }); if (API.demo || !Settings.user || !$('#taskbar')) signOut(); }
  }
  const timeAgo = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'Just now' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : new Date(t).toLocaleDateString(); };

  // ---- Search ----
  const SETTINGS_INDEX = [['Wallpaper', 'personal'], ['Theme / dark mode', 'personal'], ['Accent colour', 'personal'], ['Taskbar', 'personal'], ['Display resolution', 'system'], ['Sound volume', 'system'], ['Change PIN', 'accounts'], ['Install apps', 'apps'], ['TriUpdate', 'update'], ['Storage / pendrive', 'storage'], ['Clock & date', 'time'], ['About TrimangeesOS Max', 'about'], ['Night light', 'system'], ['Notifications', 'system']];
  function renderSearch() {
    const s = $('#searchfly'); s.innerHTML = '';
    const inp = h('input', { class: 'searchbox', placeholder: 'Type to search apps, settings and files on your pendrive' });
    const res = h('div', { class: 'sres' });
    s.append(h('div', { style: { position: 'relative' }, html: `<span style="position:absolute;left:14px;top:10px;width:16px;opacity:.7">${I.U.search}</span>` }, inp), res);
    let kbIdx = 0, items = [];
    const draw = async () => {
      const q = inp.value.trim().toLowerCase(); res.innerHTML = ''; items = [];
      if (!q) {
        const left = h('div', {}, h('div', { class: 'sec-title', text: 'Top apps' }));
        ['explorer', 'browser', 'settings', 'notepad', 'terminal', 'store'].forEach(id => left.append(item(Apps.icon(id), Apps.get(id).name, 'App', () => Apps.open(id))));
        const right = h('div', {}, h('div', { class: 'sec-title', text: 'Quick searches' }));
        [['Today\'s weather', () => Apps.open('weather')], ['Change wallpaper', () => Apps.open('settings', { page: 'personal' })], ['Check for updates', () => Apps.open('update')], ['Install an HTML app', () => Apps.open('store')]].forEach(([t, f]) => right.append(item(I.U.search, t, '', f)));
        res.append(left, right); return;
      }
      const apps = Apps.all().filter(a => a.name.toLowerCase().includes(q) || (a.keywords || '').includes(q));
      const sets = SETTINGS_INDEX.filter(([t]) => t.toLowerCase().includes(q));
      const best = apps[0];
      const left = h('div', {});
      if (best) { left.append(h('div', { class: 'sec-title', text: 'Best match' })); left.append(h('div', { class: 'best', html: Apps.icon(best.id) + `<b style="font-size:16px">${esc(best.name)}</b><span class="muted small">App</span>` }, h('button', { class: 'btn primary', text: 'Open', onclick: () => { closeFlyouts(); Apps.open(best.id); } }))); }
      const right = h('div', {});
      if (apps.length > 1) { right.append(h('div', { class: 'sec-title', text: 'Apps' })); apps.slice(1, 6).forEach(a => right.append(item(Apps.icon(a.id), a.name, 'App', () => Apps.open(a.id)))); }
      if (sets.length) { right.append(h('div', { class: 'sec-title', text: 'Settings' })); sets.forEach(([t, p]) => right.append(item(I.A.settings(), t, 'Settings', () => Apps.open('settings', { page: p })))); }
      if (window.TriSearchExtra) { const ex = TriSearchExtra(q); if (ex.length) { right.append(h('div', { class: 'sec-title', text: 'From your apps' })); ex.forEach(e => right.append(item(e.icon, e.title, e.sub, e.run))); } }
      right.append(h('div', { class: 'sec-title', text: 'Files on your pendrive' }));
      const fbox = h('div', {}, h('div', { class: 'muted small', style: { padding: '4px 10px' }, text: 'Searching…' })); right.append(fbox);
      if (inp.value.trim().startsWith('>') || (window.TriShell && TriShell.commands[inp.value.trim().split(' ')[0]] && inp.value.trim().includes(' '))) { const c = inp.value.trim().replace(/^>\s*/, ''); right.append(item(I.A.terminal(), `Run "${c}" in TriShell`, 'Command', () => Apps.open('trishell', { run: c }))); }
      const gbox = h('div'); right.append(gbox);
      if (window.TriAssistant && inp.value.trim().length > 1) right.append(item(I.U.search, `Ask TriAssistant: "${inp.value.trim()}"`, 'Answers, maths, settings and Gemini (Alt+Space)', () => TriAssistant.open(inp.value.trim())));
      right.append(item(I.A.browser(), `Search the web for "${inp.value}"`, 'Trimangees Browser', () => Apps.open('browser', { url: 'https://duckduckgo.com/?q=' + encodeURIComponent(inp.value) })));
      if (!best) left.append(h('div', { class: 'best', html: I.U.search + `<b>${esc(inp.value)}</b><span class="muted small">No app matches — see files and web results</span>` }));
      res.append(left, right); hl();
      const myQ = inp.value;
      if (q.length >= 3) API.grep('/Users/' + user.name, q).then(g => {
        if (myQ !== inp.value || !g.length) return;
        gbox.append(h('div', { class: 'sec-title', text: 'Inside your files' }));
        if (g.length > 6 && window.TriSearchAll) gbox.append(item(I.U.search, `See all ${g.length} files containing "${inp.value.trim()}"`, 'Search inside files', () => TriSearchAll(inp.value.trim())));
        g.slice(0, 6).forEach(f => { const e = item(I.fileIcon(f.name), f.name, '', () => openFile(f.path)); const sm = e.querySelector('div'); const snip = h('small', { class: 'snip' }); const i = f.snippet.toLowerCase().indexOf(q); snip.innerHTML = (f.at ? '…' : '') + esc(f.snippet.slice(0, i)) + '<mark>' + esc(f.snippet.slice(i, i + q.length)) + '</mark>' + esc(f.snippet.slice(i + q.length)) + '…'; sm.append(snip); gbox.append(e); });
        hl();
      }).catch(() => {});
      const found = await API.search('/Users/' + user.name, q).catch(() => []);
      if (myQ !== inp.value) return;
      fbox.innerHTML = '';
      if (!found.length) fbox.append(h('div', { class: 'muted small', style: { padding: '4px 10px' }, text: 'No files found.' }));
      found.slice(0, 8).forEach(f => fbox.append(item(I.fileIcon(f.name, f.dir), f.name, f.path.replace('/Users/' + user.name, '~'), () => openFile(f.path, f.dir))));
      items = $$('.sitem, .best .btn', res);
    };
    function item(icon, title, sub, run) { const e = h('div', { class: 'sitem', html: icon + `<div><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`, onclick: () => { closeFlyouts(); run(); } }); return e; }
    const hl = () => { items = $$('.sitem', res); kbIdx = 0; items.forEach((x, i) => x.classList.toggle('kb', i === kbIdx)); };
    inp.addEventListener('input', Tri.debounce(draw, 120));
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const b = res.querySelector('.best .btn'); if (b) b.click(); else items[kbIdx]?.click(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); kbIdx = (kbIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((x, i) => x.classList.toggle('kb', i === kbIdx)); }
    });
    draw();
  }

  // ---- Widgets ----
  let weather = null;
  async function loadWeather() {
    const c = Settings.get('city');
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code,is_day,relative_humidity_2m,wind_speed_10m,apparent_temperature,precipitation,pressure_msl,wind_direction_10m,wind_gusts_10m,cloud_cover,dew_point_2m&hourly=temperature_2m,weather_code,precipitation_probability,precipitation,cloud_cover_low,cloud_cover_mid,cloud_cover_high,cape,visibility,wind_gusts_10m,relative_humidity_2m,is_day&forecast_hours=48&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=7`);
      weather = await r.json(); window.__weather = weather;
      if (Settings.user && weather && weather.current) API.writeJSON(`/Users/${Settings.user}/.tri/weather-cache.json`, { saved: Date.now(), city: c.name, data: weather }).catch(() => {});
      const tw = $('#tb-weather'); if (tw) { tw.querySelector('.wi').innerHTML = I.weatherFor(weather.current.weather_code, weather.current.is_day); tw.querySelector('b').textContent = Math.round(weather.current.temperature_2m) + '°C'; tw.querySelector('small').textContent = I.weatherText(weather.current.weather_code); }
      Bus.emit('weather', weather);
    } catch {
      const tw = $('#tb-weather');
      const cache = Settings.user ? await API.readJSON(`/Users/${Settings.user}/.tri/weather-cache.json`, null).catch(() => null) : null;
      if (cache && cache.data && cache.city === c.name) {
        weather = { ...cache.data, offline: cache.saved }; window.__weather = weather;
        if (tw) { tw.querySelector('.wi').innerHTML = I.weatherFor(weather.current.weather_code, weather.current.is_day); tw.querySelector('b').textContent = Math.round(weather.current.temperature_2m) + '°C'; tw.querySelector('small').textContent = 'Offline · saved'; }
        Bus.emit('weather', weather);
      } else if (tw) tw.querySelector('small').textContent = 'Offline';
    }
  }
  window.TriWeather = { get: () => weather, load: loadWeather };
  async function renderWidgets() {
    const w = $('#widgets'); w.innerHTML = '';
    const d = new Date();
    w.append(h('div', { class: 'w-top' }, h('div', {}, h('div', { class: 't', text: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }), h('small', { text: d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) })),
      h('div', { class: 'avatar', style: { '--c': user.color, width: '36px', height: '36px' }, text: user.name[0] })));
    const g = h('div', { class: 'wgrid' }); w.append(g);
    // weather
    const ww = h('div', { class: 'widget weather-w wide', onclick: () => { closeFlyouts(); Apps.open('weather'); } });
    if (weather) {
      const c = weather.current, dd = weather.daily;
      ww.append(h('h4', { html: I.U.globe + esc(Settings.get('city').name) }), h('div', { class: 'now', html: I.weatherFor(c.weather_code, c.is_day) }, h('div', {}, h('div', { class: 'deg', text: Math.round(c.temperature_2m) + '°' }), h('div', { text: `${I.weatherText(c.weather_code)} · Feels ${Math.round(c.apparent_temperature)}° · Humidity ${c.relative_humidity_2m}% · Wind ${Math.round(c.wind_speed_10m)} km/h` }))),
        h('div', { class: 'days' }, dd.time.slice(0, 7).map((t, i) => h('div', { html: `${new Date(t).toLocaleDateString([], { weekday: 'short' })}${I.weatherFor(dd.weather_code[i])}<b>${Math.round(dd.temperature_2m_max[i])}°</b> <span style="opacity:.7">${Math.round(dd.temperature_2m_min[i])}°</span><div style="opacity:.8">💧${dd.precipitation_probability_max[i] ?? 0}%</div>` }))));
    } else ww.append(h('h4', { text: 'Weather' }), h('div', { text: 'Weather needs the internet. Connecting…' }));
    g.append(ww);
    // system
    const sw = h('div', { class: 'widget' }, h('h4', { html: I.U.cpu + 'This PC' }));
    try { const s = await API.sys(); const mu = 1 - s.mem.free / s.mem.total; const du = s.disk ? 1 - s.disk.free / s.disk.total : 0;
      sw.append(...[row('CPU', s.cpu / 100, s.cpu + '%'), row('Memory', mu, Math.round(mu * 100) + '%'), s.disk ? row('Pendrive', du, fmtSize(s.disk.free) + ' free') : null, s.battery ? row('Battery', s.battery.level / 100, s.battery.level + '%') : null,
        h('div', { class: 'muted small', style: { marginTop: '10px' }, text: `${status.version} · up ${Math.floor(s.uptime / 3600)}h ${Math.floor(s.uptime % 3600 / 60)}m` })].filter(Boolean)); } catch {}
    g.append(sw);
    // calendar mini + events
    const cw = h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('calendar'); } }, h('h4', { html: I.U.clockU + 'Today' }));
    const ev = await API.readJSON(`/Users/${user.name}/.tri/calendar.json`, {}); const key = d.toISOString().slice(0, 10);
    const todays = ev[key] || [];
    cw.append(h('div', { style: { fontSize: '40px', fontWeight: 600, lineHeight: 1 }, text: d.getDate() }), h('div', { class: 'muted', text: d.toLocaleDateString([], { weekday: 'long', month: 'long' }) }),
      h('div', { style: { marginTop: '10px' } }, todays.length ? todays.map(e => h('div', { text: '• ' + (e.time ? e.time + ' ' : '') + e.title })) : h('div', { class: 'muted small', text: 'No events today.' })));
    g.append(cw);
    // TriKeep notes
    const kw = h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('keep'); } }, h('h4', { html: I.U.pen + 'TriKeep' }));
    const notes = await API.readJSON(`/Users/${user.name}/.tri/keep.json`, []);
    kw.append(notes.length ? h('div', {}, notes.slice(0, 4).map(n => h('div', { style: { padding: '6px 8px', borderRadius: '6px', background: n.color || '#ffe27a', color: '#2a2200', marginBottom: '6px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, text: n.text.split('\n')[0] || '(empty)' }))) : h('div', { class: 'muted small', text: 'No notes yet. Click to add one.' }));
    g.append(kw);
    // sky fact
    const facts = ['Cumulonimbus anvils spread when the updraft hits the tropopause — the "incus".', 'Alpenglow is sunlight reflected off particles in the air, lighting peaks after sunset.', 'Asperitas clouds were added to the International Cloud Atlas in 2017.', 'A single thunderstorm can hold over a billion kilograms of water.', 'Mammatus clouds form from sinking pouches of cold air under an anvil.'];
    g.append(h('div', { class: 'widget quote-w wide' }, h('h4', { html: I.U.sparkle + 'Sky fact of the day' }), h('div', { style: { fontSize: '16px', fontWeight: 500 }, text: facts[d.getDate() % facts.length] })));
    for (const fn of (window.TriWidgetsExtra || [])) { try { const el = await fn({ user, weather, closeFlyouts }); if (el) g.append(el); } catch (e) { console.warn('widget', e); } }
    function row(l, v, t) { return h('div', { class: 'stat-row' }, h('span', { text: l }), h('div', { class: 'bar' }, h('i', { style: { width: Math.round(v * 100) + '%' } })), h('b', { text: t })); }
  }
  renderWidgets = Tri.serial(renderWidgets);

  // ---- Quick settings ----
  let vol = { level: 70, muted: false };
  async function renderQuick() {
    const q = $('#quick'); q.innerHTML = '';
    const s = Settings.data;
    let netOk = navigator.onLine; try { netOk = (await API.net()).connected && navigator.onLine; } catch {}
    try { const v = await API.volume(); if (v.ok) vol = v; } catch {}
    const tile = (label, icon, on, run) => h('div', { class: 'q-tile' + (on ? ' on' : '') }, h('button', { html: icon, onclick: () => { run(); renderQuick(); } }), h('span', { text: label }));
    q.append(h('div', { class: 'q-tiles' },
      tile(netOk ? 'Connected' : (window.TriHW && TriHW.hasWifi ? 'Wi-Fi' : 'Offline'), netOk ? I.U.wifi : I.U.nonet, netOk, () => Apps.open('settings', { page: window.TriHW && TriHW.hasWifi ? 'wifi' : 'network' })),
      tile('Dark mode', I.U.moon, s.theme === 'dark', () => Settings.set('theme', s.theme === 'dark' ? 'light' : 'dark')),
      tile('Night light', I.U.sun, s.nightLight, () => Settings.set('nightLight', !s.nightLight)),
      ...(window.TriSoft ? [tile('Soft night', I.U.moon, TriSoft.active(), () => { TriSoft.toggle(); })] : []),
      tile('Focus', I.U.focus, s.focus, () => { Settings.set('focus', !s.focus); }),
      tile('Efficiency', I.U.cpu || I.U.sparkle, !!s.efficiency, () => { window.TriPerf ? TriPerf.set(!s.efficiency) : Settings.set('efficiency', !s.efficiency); }),
      tile('Sounds', vol.muted ? I.U.mute : I.U.vol, s.soundOn, () => Settings.set('soundOn', !s.soundOn)),
      tile('Transparency', I.U.sparkle, s.transparency, () => Settings.set('transparency', !s.transparency)),
      ...(isExe() ? [tile('Full screen', I.U.fullscreen, true, () => hostWin('fullscreen')), tile('Minimize', I.U.min, false, () => hostWin('minimize')), tile('Close app', I.U.power, false, () => power('shutdown'))] : [])));
    const sl = (icon, val, on) => { const r = h('input', { type: 'range', min: 0, max: 100, value: val, style: { '--p': val + '%' } }); r.oninput = () => { r.style.setProperty('--p', r.value + '%'); on(+r.value); }; return h('div', { class: 'q-slider', html: icon }, r); };
    q.append(h('div', { class: 'q-sliders' },
      window.TriHW && TriHW.backlight != null ? sl(I.U.sun, TriHW.backlight, v => { TriHW.backlight = Math.max(5, v); TriHW.setBrightness(TriHW.backlight); })   // 2.1: real laptop screen
        : sl(I.U.sun, s.brightness, v => { Settings.data.brightness = Math.max(20, v); applySettings(); Settings.save(); }),
      sl(vol.muted ? I.U.mute : I.U.vol, vol.level, Tri.debounce(v => { API.setVolume(v, false).catch(() => {}); }, 120))));
    // 3.3: pick where sound plays (PC edition, when there's more than one output)
    { const outBox = h('div', { class: 'q-outs' }); q.append(outBox);
      fetch('/api/v303/sound', { cache: 'no-store' }).then(r => r.json()).then(sd => {
        if (!sd || !sd.available || !sd.outputs || sd.outputs.length < 2 || !outBox.isConnected) return;
        const sel = h('select', { class: 'q-out', title: 'Play sound through' }, ...sd.outputs.map(o => h('option', { value: o.name, text: (o.bt ? '🎧 ' : '🔊 ') + o.label, selected: !!o.def })));
        sel.onchange = () => fetch('/api/v303/sound', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ output: sel.value }) }).then(() => Notify.toast && Notify.toast('Sound now plays through ' + sel.selectedOptions[0].text.slice(2))).catch(() => {});
        outBox.append(sel); }).catch(() => {}); }
    let bat = ''; const sys = window.__lastSys; if (sys && sys.battery) bat = `${I.U.battery} ${sys.battery.level}%`;
    q.append(h('div', { class: 'q-foot' }, h('span', { html: bat || `<span class="muted">${esc(status.drive.ok ? (status.drive.source || 'Pendrive') : 'No pendrive')}</span>` }),
      h('div', {}, h('button', { class: 'iconbtn', title: 'Edit / All settings', html: I.U.gear, onclick: () => { closeFlyouts(); Apps.open('settings'); } }), h('button', { class: 'iconbtn', title: 'Power', html: I.U.power, onclick: e => powerMenu(e.clientX - 120, e.clientY - 140) }))));
  }
  renderQuick = Tri.serial(renderQuick);

  // ---- Notifications + calendar ----
  let calMonth = null;
  async function renderNotif() {
    const n = $('#notif'); n.innerHTML = '';
    const list = h('div', { class: 'nlist' });
    if (!Notify.list.length) list.append(h('div', { class: 'empty', html: `<div style="width:42px;margin:0 auto 10px;opacity:.5">${I.U.bell}</div>No new notifications` }));
    for (const x of Notify.list) list.append(h('div', { class: 'nitem' }, h('div', { class: 'nh', html: x.icon + `<span>${esc(x.app)} · ${timeAgo(x.t)}</span>` }), h('b', { text: x.title }), x.body ? h('div', { class: 'muted small', text: x.body }) : null,
      h('button', { class: 'iconbtn x', style: { width: '26px', height: '26px' }, html: I.U.x, onclick: () => { Notify.remove(x.id); renderNotif(); } })));
    n.append(h('div', { class: 'card', style: { flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 } }, h('div', { class: 'nhead' }, h('span', { text: 'Notifications' }), h('button', { text: 'Clear all', onclick: () => { Notify.clear(); renderNotif(); } })), list,
      h('div', { class: 'focus-card' }, h('span', { html: `<span style="display:inline-flex;gap:8px;align-items:center">${Settings.get('focus') ? I.U.bellOff : I.U.bell} Focus (do not disturb)</span>` }), h('button', { class: 'toggle' + (Settings.get('focus') ? ' on' : ''), onclick: () => { Settings.set('focus', !Settings.get('focus')); renderNotif(); } }))));
    const today = new Date(); calMonth = calMonth || new Date(today.getFullYear(), today.getMonth(), 1);
    const ev = await API.readJSON(`/Users/${user.name}/.tri/calendar.json`, {});
    const cal = h('div', { class: 'card cal' });
    const drawCal = () => {
      cal.innerHTML = '';
      cal.append(h('div', { class: 'ch' }, h('span', { text: calMonth.toLocaleDateString([], { month: 'long', year: 'numeric' }) }), h('div', {}, h('button', { class: 'iconbtn', html: I.U.chevU, onclick: () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); drawCal(); } }), h('button', { class: 'iconbtn', html: I.U.chevD, onclick: () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); drawCal(); } }))));
      const g = h('div', { class: 'grid' }); ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(d => g.append(h('div', { class: 'dn', text: d })));
      const start = new Date(calMonth); start.setDate(1 - ((calMonth.getDay() + 6) % 7));
      for (let i = 0; i < 42; i++) { const d = new Date(start); d.setDate(start.getDate() + i); const k = d.toISOString().slice(0, 10);
        g.append(h('div', { class: 'd' + (d.getMonth() !== calMonth.getMonth() ? ' other' : '') + (d.toDateString() === today.toDateString() ? ' today' : '') + (ev[k] && ev[k].length ? ' has' : ''), text: d.getDate(), onclick: () => { closeFlyouts(); Apps.open('calendar', { date: k }); } })); }
      cal.append(g);
    };
    drawCal(); n.append(cal);
  }
  renderNotif = Tri.serial(renderNotif);
  Bus.on('notify', () => { if (openFly === 'notif') renderNotif(); });

  // ======================== TASK VIEW & ALT-TAB ========================
  function toggleTaskView() {
    closeFlyouts();
    let tv = $('#taskview'); if (tv) { tv.classList.remove('open'); setTimeout(() => tv.remove(), 200); return; }
    tv = h('div', { id: 'taskview' }); $('#app').append(tv);
    const draw = () => {
      tv.innerHTML = '';
      const wins = h('div', { class: 'tv-wins', onclick: e => { if (e.target === wins) toggleTaskView(); } });
      const mine = WM.wins.filter(w => w.desk === WM.desk);
      if (!mine.length) wins.append(h('div', { style: { color: '#fff', opacity: .7 }, text: 'No open windows on this desktop' }));
      // 2.9: live previews, Chrome and Windows programs too, and drag a window onto another desktop
      for (const w of mine) { const card = h('div', { class: 'tv-card', draggable: true, onclick: () => { toggleTaskView(); WM.focus(w); } },
        h('div', { class: 'ph', html: w.icon + `<span>${esc(w.title)}</span>` }, h('button', { class: 'iconbtn', style: { color: '#fff', width: '26px', height: '26px' }, html: I.U.x, onclick: e => { e.stopPropagation(); WM.close(w); draw(); } })),
        window.TriPreview ? (() => { const t = h('div', { class: 'thumb live' }); t.append(TriPreview(w, 240, 150)); return t; })() : h('div', { class: 'thumb' }, h('div', { class: 'bar2' }), h('div', { class: 'ico', html: w.icon })));
        card.ondragstart = e => e.dataTransfer.setData('text/tri-win', w.id); wins.append(card); }
      const nat = (window.TriNative && TriNative.iso && TriNative.windows || []).filter(w => !window.TriDesks || TriDesks.onDesk(w.id));
      for (const w of nat) { const card = h('div', { class: 'tv-card', draggable: true, onclick: () => { toggleTaskView(); fetch('/api/native/window', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: w.id, action: 'activate' }) }); } },
        h('div', { class: 'ph', html: (/chrome/i.test(w.cls) ? Apps.icon('chrome') : I.U.apps) + `<span>${esc(w.title)}</span>` }), h('div', { class: 'thumb' }, h('div', { class: 'bar2' }), h('div', { class: 'ico', html: /chrome/i.test(w.cls) ? Apps.icon('chrome') : I.U.apps })));
        card.ondragstart = e => e.dataTransfer.setData('text/tri-nwin', w.id); wins.append(card); }
      if (mine.length || nat.length) wins.querySelector('.empty-tv') && wins.querySelector('.empty-tv').remove();
      const desks = h('div', { class: 'tv-desks' });
      const walls = Settings.get('deskWalls') || {};
      const dname = i => window.TriDesks ? TriDesks.name(i) : 'Desktop ' + (i + 1);
      for (let i = 0; i < WM.desks; i++) {
        const ws = wallCSS(walls[i] ?? (i === WM.desk ? Settings.get('wallpaper') : walls[0] ?? Settings.get('wallpaper')));
        const nm = h('span', { class: 'dname', text: dname(i) });
        const d = h('div', { class: 'desk' + (i === WM.desk ? ' cur' : ''), onclick: e => { if (nm.isContentEditable) return; WM.switchDesk(i); draw(); } },
          h('div', { class: 'dthumb', style: ws.startsWith('url') ? { backgroundImage: ws } : { background: ws } }, WM.desks > 1 ? h('button', { class: 'dx', html: I.U.x, onclick: e => { e.stopPropagation(); WM.removeDesk(i); draw(); } }) : null), nm);
        const rename = () => { nm.contentEditable = 'true'; nm.focus(); document.getSelection().selectAllChildren(nm); nm.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); nm.blur(); } e.stopPropagation(); }; nm.onblur = () => { nm.contentEditable = 'false'; const v = nm.textContent.trim(); if (window.TriDesks && v) TriDesks.rename(i, v); draw(); }; };
        nm.ondblclick = e => { e.stopPropagation(); rename(); };
        d.oncontextmenu = e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Rename', icon: I.U.rename, run: rename }, { label: 'Choose background', icon: I.U.pics, run: () => { WM.switchDesk(i); toggleTaskView(); Apps.open('settings', { page: 'personal' }); } }, WM.desks > 1 ? { label: 'Close', icon: I.U.close, key: 'Win+Ctrl+F4', run: () => { WM.removeDesk(i); draw(); } } : null]); };
        d.ondragover = e => { if (e.dataTransfer.types.includes('text/tri-win') || e.dataTransfer.types.includes('text/tri-nwin')) { e.preventDefault(); d.classList.add('dropping'); } };
        d.ondragleave = () => d.classList.remove('dropping');
        d.ondrop = e => { e.preventDefault(); d.classList.remove('dropping'); const id = e.dataTransfer.getData('text/tri-win'), nid = e.dataTransfer.getData('text/tri-nwin');
          if (id) { const w = WM.wins.find(x => x.id === id); if (w) { w.desk = i; WM.applyDesk(); } } if (nid && window.TriDesks) { TriDesks.map[nid] = i; TriDesks.sync(); } draw(); };
        desks.append(d);
      }
      desks.append(h('div', { class: 'desk new', onclick: () => { WM.addDesk(); draw(); } }, h('div', { class: 'dthumb', text: '+' }), 'New desktop'));
      tv.append(wins, desks);
    };
    draw(); requestAnimationFrame(() => tv.classList.add('open'));
  }
  Bus.on('desk', () => Notify.list && null);

  let atIdx = -1, atEl = null, atList = [];
  function altTab(dir) {
    atList = WM.wins.filter(w => w.desk === WM.desk).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex);
    if (!atList.length) return;
    if (!atEl) { atIdx = 0; atEl = h('div', { id: 'alttab' }); document.body.append(atEl); }
    atIdx = (atIdx + dir + atList.length) % atList.length;
    atEl.innerHTML = ''; atList.forEach((w, i) => atEl.append(h('div', { class: 'at' + (i === atIdx ? ' sel' : ''), onclick: () => { atIdx = i; endAltTab(); } }, h('div', { class: 'ph', html: w.icon + `<span>${esc(w.title)}</span>` }), h('div', { class: 'thumb', html: w.icon }))));
  }
  function endAltTab() { if (!atEl) return; const w = atList[atIdx]; atEl.remove(); atEl = null; if (w) WM.focus(w); }

  // ======================== KEYBOARD SHORTCUTS ========================
  let metaUsed = false;
  document.addEventListener('keydown', e => {
    if (!user || $('#lock')) return;
    const k = e.key, win = WM.active;
    if (e.key === 'Meta' || e.key === 'OS') { metaUsed = false; return; }
    const meta = e.metaKey;
    if (meta) metaUsed = true;
    if (e.altKey && k === 'Tab') { e.preventDefault(); altTab(e.shiftKey ? -1 : 1); return; }
    if (e.altKey && k === 'F4') { e.preventDefault(); if (win) WM.close(win); else power('shutdown'); return; }
    if (e.ctrlKey && e.shiftKey && k === 'Escape') { e.preventDefault(); Apps.open('taskmgr'); return; }
    if (e.ctrlKey && k === ' ' && e.shiftKey) { e.preventDefault(); toggleFly('start'); return; }   // fallback for Start in the browser preview
    if (k === 'Escape') { if (openFly) closeFlyouts(); const tv = $('#taskview'); if (tv) toggleTaskView(); }
    if (meta) {
      const map = { e: () => Apps.open('explorer'), i: () => Apps.open('settings'), d: () => WM.showDesktop(), l: lockScreen, a: () => toggleFly('quick'), n: () => toggleFly('notif'), w: () => toggleFly('widgets'), s: () => toggleFly('search'), r: () => Apps.open('terminal'), v: () => Apps.open('keep'), x: e2 => powerMenu(60, innerHeight - 200), Tab: toggleTaskView };
      const key = k.length === 1 ? k.toLowerCase() : k;
      if (e.shiftKey && key === 's') { e.preventDefault(); Apps.open('snip'); return; }
      if (map[key]) { e.preventDefault(); map[key](); return; }
      if (e.ctrlKey && k === 'ArrowLeft') { e.preventDefault(); WM.switchDesk(WM.desk - 1); return; }
      if (e.ctrlKey && k === 'ArrowRight') { e.preventDefault(); WM.switchDesk(WM.desk + 1); return; }
      if (e.ctrlKey && key === 'd') { e.preventDefault(); WM.addDesk(); return; }
      if (win && k.startsWith('Arrow')) {
        e.preventDefault();
        const st = win.snapZone || (win.state === 'max' ? 'max' : 'normal');
        const next = { ArrowLeft: { normal: 'left', right: 'normal', max: 'left', left: 'left', tl: 'left', bl: 'left' }, ArrowRight: { normal: 'right', left: 'normal', max: 'right', right: 'right', tr: 'right', br: 'right' }, ArrowUp: { normal: 'max', left: 'tl', right: 'tr', bl: 'left', br: 'right', max: 'max' }, ArrowDown: { max: 'normal', normal: 'min', left: 'bl', right: 'br', tl: 'left', tr: 'right' } }[k][st] || 'normal';
        if (next === 'normal') { WM.restore(win); win.snapZone = null; } else if (next === 'min') WM.minimize(win); else if (next === 'max') { WM.maximize(win); win.snapZone = null; } else { WM.snap(win, next); win.snapZone = next; }
        return;
      }
      if (/^[1-9]$/.test(k)) { e.preventDefault(); const id = Settings.get('pinned')[+k - 1]; if (id) Apps.open(id); return; }
    }
    if (k === 'F5' && !e.ctrlKey && document.activeElement === document.body) { e.preventDefault(); renderIcons(); }
    if (k === 'Delete' && document.activeElement.classList?.contains('dicon')) { const p = document.activeElement.dataset.path; if (p) API.trash(p, user.name).then(renderIcons); }
  });
  document.addEventListener('keyup', e => {
    if ((e.key === 'Meta' || e.key === 'OS') && !metaUsed && user && !$('#lock')) toggleFly('start');
    if (e.key === 'Alt') endAltTab();
  });

  // Electron host hooks
  window.__triNewTab = url => Apps.open('browser', { url });
  window.__triDownloaded = (name, path) => { Notify.push({ app: 'Trimangees Browser', icon: I.A.browser(), title: 'Download complete', body: name + ' was saved to Downloads on your pendrive.', actions: [{ label: 'Open folder', primary: true, run: () => Apps.open('explorer', { path: `/Users/${user.name}/Downloads` }) }] }); Bus.emit('fs:changed', `/Users/${user.name}/Downloads`); };

  window.Shell = { lock: lockScreen, signOut, power, toggleFly, closeFlyouts, renderIcons, applySettings, toggleTaskView, get user() { return user; }, get status() { return status; }, set status(s) { status = s; } };
  addEventListener('DOMContentLoaded', boot);
})();
