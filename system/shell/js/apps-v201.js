// TrimangeesOS Max 2.0.1 — native programs on the ISO: real Google Chrome, Windows .exe programs (through Wine),
// their windows on the TrimangeesOS taskbar, and the setup page that installs them.
(function () {
  const { h, esc, Settings, Bus, Notify, Apps } = Tri; const I = Icons;
  const me = () => Settings.user;
  const api = async (p, body) => { const r = await fetch(p, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); return r.json(); };
  const N = window.TriNative = { iso: false, st: null };

  const CHROME_ICON = () => `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" fill="#db4437"/><path d="M24 3a21 21 0 0 1 18.2 10.5H24a10.5 10.5 0 0 0-9.1 5.25L5.8 13.5A21 21 0 0 1 24 3z" fill="#db4437"/><path d="M42.2 13.5A21 21 0 0 1 24 45l9.1-15.75a10.5 10.5 0 0 0 0-10.5z" fill="#ffcd40"/><path d="M24 45A21 21 0 0 1 5.8 13.5l9.1 15.75A10.5 10.5 0 0 0 24 34.5z" fill="#0f9d58"/><path d="M42.2 13.5H24a10.5 10.5 0 0 1 9.1 15.75L24 45A21 21 0 0 0 42.2 13.5z" fill="#ffcd40"/><circle cx="24" cy="24" r="9" fill="#fff"/><circle cx="24" cy="24" r="7" fill="#4285f4"/></svg>`;
  const WIN_ICON = () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="wag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4aa3ff"/><stop offset="1" stop-color="#1f5fd1"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="10" fill="url(#wag)"/><g fill="#fff"><path d="M11 14.5l11-1.5v10H11z"/><path d="M24 12.7L37 11v12H24z"/><path d="M11 25h11v10l-11-1.5z"/><path d="M24 25h13v12l-13-1.8z"/></g></svg>`;

  async function status() { try { N.st = await api('/api/native/status'); N.iso = !!N.st.iso; } catch { N.st = { iso: false }; } return N.st; }
  N.status = status;
  N.runPath = async path => {
    const r = await api('/api/native/run', { path });
    if (r.ok) { Notify.push({ app: 'Windows apps', icon: WIN_ICON(), title: 'Starting ' + Tri.baseName(path), body: 'Windows programs take a few seconds to open. Installers show their own window.', timeout: 5000, silent: true }); window.TriEco && TriEco.count('open:winapp'); }
    else if (r.needs === 'wine') askSetup(['wine'], 'To open Windows programs like ' + Tri.baseName(path) + ', TrimangeesOS needs Windows app support first.');
    else Notify.push({ app: 'Windows apps', icon: WIN_ICON(), title: 'Could not start it', body: r.error || 'Unknown problem' });
  };
  N.run = body => api('/api/native/run', body);
  N.api = api; setTimeout(() => { N.startSetup = startSetup; N.watch = watch; N.progress = progress; N.refreshApps = refreshApps; }, 0);

  // ------------------------------------------------------------------ the setup page (Settings > Chrome & Windows apps)
  function askSetup(what, why) {
    Tri.confirmBox(what.includes('chrome') && what.includes('wine') ? 'Install Chrome and Windows app support?' : what.includes('chrome') ? 'Install Google Chrome?' : 'Install Windows app support?',
      (why ? why + ' ' : '') + 'It downloads from the internet and takes about 5–15 minutes. You can keep using TrimangeesOS while it works.', null, 'Install now')
      .then(ok => { if (ok) { Apps.open('settings', { page: 'native' }); setTimeout(() => startSetup(what), 600); } });
  }
  async function startSetup(what) {
    const st = await status();
    if (!st.persistent && !(await Tri.confirmBox('No data disk found', 'Without the data disk, anything you install disappears when TrimangeesOS shuts down. Make the VM with Create-VM.bat to get one. Install anyway, just for now?', null, 'Install anyway'))) return;
    const r = await api('/api/native/setup', { what }); if (!r.ok) return Notify.push({ app: 'Setup', title: 'Already installing', body: 'Watch the progress in Settings › Chrome & Windows apps.' });
    Bus.emit('native:setup');
    watch();
  }
  let watching = false;
  async function watch() {
    if (watching) return; watching = true;
    const tick = async () => { const st = await status(); Bus.emit('native:status', st);
      if (st.setup && !st.setup.done) return setTimeout(tick, 1500);
      watching = false;
      if (st.setup && st.setup.done) {
        const failLine = (st.log.match(/^FAIL (.*)$/m) || [])[1];
        if (st.setup.ok && (st.setup.what || []).join() !== 'tools') { Tri.sound && Tri.sound('logon'); Notify.push({ app: 'Setup', title: '✅ All installed!', body: (st.chrome ? 'Google Chrome is in Start. ' : '') + (st.wine ? 'Double-click any .exe in Files to install or run it.' : ''), timeout: 12000, actions: [st.chrome ? { label: 'Open Chrome', primary: true, run: () => Apps.open('chrome') } : null, st.wine ? { label: 'Windows apps', run: () => Apps.open('winapps') } : null].filter(Boolean) }); refreshApps(); }
        else Notify.push({ app: 'Setup', title: 'Setup stopped', body: failLine || 'Something went wrong — see Settings › Chrome & Windows apps.', timeout: 15000 });
      } };
    tick();
  }
  function progress(st) {
    const log = st.log || ''; const steps = [...log.matchAll(/^STEP (\d+)\/(\d+) (.*)$/gm)]; const last = steps[steps.length - 1];
    if (!st.setup) return null; const n = last ? +last[1] : 0, t = last ? +last[2] : 1;
    const dl = [...log.matchAll(/^PROGRESS (\d+) (\d+) (\d+)/gm)].pop();
    const live = dl && (n === 2 || n === 4) && log.lastIndexOf(dl[0]) > log.lastIndexOf(last ? last[0] : '\u0000');
    let frac = st.setup.done ? 1 : Math.max(.03, (n - 1) / t + (live ? Math.min(1, +dl[1] / 100) / t : .5 / t));
    let text = st.setup.done ? (st.setup.ok ? 'Finished!' : 'Stopped: ' + ((log.match(/^FAIL (.*)$/m) || [])[1] || 'something went wrong')) : (last ? last[3] : 'Starting…');
    if (!st.setup.done && live) text += n === 2 ? ` — ${dl[2]} of ${dl[3]} MB (${dl[1]}%)` : ` — ${dl[2]} of ${dl[3]} parts (${dl[1]}%)`;
    return { frac, text, n, t };
  }
  (window.TriSettingsPages = window.TriSettingsPages || []).push(['native', 'Chrome & Windows apps', I.U.apps || I.U.sparkle, async ({ main, title, row }) => {
    title('Chrome & Windows apps');
    const st = await status();
    if (!st.iso) { main.append(h('div', { class: 'hub-card', style: { maxWidth: '720px' } }, h('b', { text: 'You are using TrimangeesOS Max on Windows.' }), h('div', { class: 'muted', style: { marginTop: '6px' }, text: 'Chrome and Windows programs already work normally here — just use them from Windows. This page is for the TrimangeesOS ISO in VirtualBox.' }))); return; }
    const box = h('div', { class: 'nv-page' }); main.append(box);
    const draw = async s => {
      s = s || await status(); box.innerHTML = '';
      box.append(h('div', { class: 'nv-cards' },
        h('div', { class: 'nv-card' + (s.chrome ? ' ok' : '') }, h('div', { class: 'nv-ic', html: CHROME_ICON() }), h('b', { text: 'Google Chrome' }), h('small', { class: 'muted', text: s.chrome ? 'Installed — the real Chrome, with your Google account and extensions.' : 'The real Chrome browser from Google, alongside the Trimangees Browser.' }),
          s.chrome ? h('button', { class: 'btn primary', text: 'Open Chrome', onclick: () => Apps.open('chrome') }) : h('button', { class: 'btn primary', text: 'Install Chrome', disabled: !!(s.setup && !s.setup.done), onclick: () => startSetup(['chrome']) })),
        h('div', { class: 'nv-card' + (s.wine ? ' ok' : '') }, h('div', { class: 'nv-ic', html: WIN_ICON() }), h('b', { text: 'Windows apps (.exe)' }), h('small', { class: 'muted', text: s.wine ? 'Installed — double-click any .exe or .msi in Files to install or run it.' : 'Runs most Windows programs and installers (using Wine). Some big games and anti-cheat programs will not work.' }),
          s.wine ? h('button', { class: 'btn primary', text: 'Open Windows apps', onclick: () => Apps.open('winapps') }) : h('button', { class: 'btn primary', text: 'Install Windows app support', disabled: !!(s.setup && !s.setup.done), onclick: () => startSetup(['wine']) })),
        h('div', { class: 'nv-card' + (s.tools ? ' ok' : '') }, h('div', { class: 'nv-ic', text: '🧰' }), h('b', { text: 'Developer tools' }), h('small', { class: 'muted', text: s.tools ? 'Installed — git, python, pip, gcc, make, npm, nano, htop and more work in the Terminal.' : 'git, Python and pip, C/C++ compilers, npm, nano, htop and other everyday Terminal tools.' }),
          s.tools ? h('button', { class: 'btn primary', text: 'Open Terminal', onclick: () => Apps.open('terminal') }) : h('button', { class: 'btn primary', text: 'Install developer tools', disabled: !!(s.setup && !s.setup.done), onclick: () => startSetup(['tools']) })),
        h('div', { class: 'nv-card' + (s.persistent ? ' ok' : ' warn') }, h('div', { class: 'nv-ic', text: s.persistent ? '💾' : '⚠️' }), h('b', { text: 'Data disk' }), h('small', { class: 'muted', text: s.persistent ? 'On — programs you install stay after a restart.' : 'Not found — installed programs will vanish at shutdown. In VirtualBox run Start-TrimangeesOS-Max.bat; on a USB stick, make it with Rufus with a persistent partition.' }))));
      if (!s.chrome && !s.wine && !(s.setup && !s.setup.done)) box.append(h('button', { class: 'btn primary nv-both', text: '⬇️ Install both (recommended)', onclick: () => startSetup(['chrome', 'wine']) }));
      const pr = progress(s);
      if (pr) box.append(h('div', { class: 'nv-prog' }, h('div', { class: 'nv-ptext' }, h('b', { text: s.setup.done ? (s.setup.ok ? '✅ ' : '⚠️ ') + pr.text : `Step ${pr.n} of ${pr.t}: ${pr.text}` }), h('small', { class: 'muted', text: s.setup.done ? '' : 'You can keep using TrimangeesOS while this works.' })), h('div', { class: 'eco-bar nv-bar' + (s.setup.done ? '' : ' live') }, h('i', { style: { width: Math.round(pr.frac * 100) + '%' } })),
        h('details', {}, h('summary', { text: 'Show details' }), h('pre', { class: 'nv-log', text: [((s.log || '').match(/^NOTE .*$/gm) || []).join('\n'), s.detail || ''].filter(Boolean).join('\n\n') }))));
      box.append(h('div', { class: 'muted small', style: { marginTop: '14px', lineHeight: 1.6, maxWidth: '760px' }, html: '<b>Tips:</b> Windows programs see your pendrive as drive <b>T:</b> and their own files on drive <b>C:</b>. Installed programs appear in Start and in the Windows apps app. Their windows get buttons on the taskbar — click one to show or hide it.' }));
    };
    draw(st);
    const off = Bus.on('native:status', s => { if (box.isConnected) draw(s); else off(); });
    if (st.setup && !st.setup.done) watch();
  }]);

  // ------------------------------------------------------------------ apps: Google Chrome, Windows apps, and every installed program
  function registerBase() {
    Apps.register('chrome', { name: 'Google Chrome', keywords: 'chrome google browser web internet', width: 400, height: 200, icon: CHROME_ICON,
      async launch(win) { win.el.style.display = 'none'; const st = await status(); Tri.WM.close(win); if (!st.chrome) return askSetup(['chrome'], 'Google Chrome is not installed yet.'); const r = await N.run({ app: 'chrome' }); if (r.ok) { Notify.push({ app: 'Google Chrome', icon: CHROME_ICON(), title: 'Opening Chrome…', silent: true, timeout: 2500 }); window.TriEco && TriEco.count('open:chrome'); } else Notify.push({ app: 'Google Chrome', title: 'Could not open Chrome', body: r.error }); } });
    Apps.register('winapps', { name: 'Windows apps', keywords: 'windows exe msi wine programs install setup games', width: 960, height: 660, single: true, icon: WIN_ICON,
      launch(win) {
        const root = h('div', { class: 'nv-root' }); win.body.append(root);
        const draw = Tri.serial(async () => {
          const st = await status(); root.innerHTML = '';
          root.append(h('div', { class: 'cd-head' }, h('div', {}, h('div', { class: 'hub-h1', text: '🪟 Windows apps' }), h('div', { class: 'muted', text: st.wine ? 'Install and run Windows programs (.exe and .msi files).' : 'Windows app support is not installed yet.' })),
            st.wine ? h('button', { class: 'btn primary', html: I.U.plus + 'Install a program (.exe)', onclick: pick }) : h('button', { class: 'btn primary', text: 'Install Windows app support', onclick: () => askSetup(['wine']) })));
          if (!st.wine) { root.append(h('div', { class: 'hub-card', style: { marginTop: '10px' } }, h('div', { html: '1. Click <b>Install Windows app support</b> (needs internet, about 10 minutes).<br>2. Download a program\'s <b>.exe</b> installer in Chrome or the Trimangees Browser (it goes into <b>Downloads</b>).<br>3. Double-click it in <b>Files</b> — it installs like on Windows, and then shows up here and in Start.' }))); return; }
          const apps = (await api('/api/native/apps')).filter(a => a.kind === 'windows');
          const g = h('div', { class: 'nv-apps' });
          if (!apps.length) g.append(h('div', { class: 'muted', style: { padding: '30px', gridColumn: '1/-1', textAlign: 'center' }, html: 'No Windows programs installed yet.<br>Download an <b>.exe</b> installer, then click <b>Install a program</b> above or double-click the file in Files.' }));
          for (const a of apps) { const ic = a.icon ? (await api(a.icon)).data : null;
            g.append(h('button', { class: 'nv-app', onclick: () => N.run({ desktop: a.id }).then(r => !r.ok && Notify.push({ title: 'Could not start', body: r.error })) }, h('div', { class: 'nv-aic', html: ic ? `<img src="${ic}">` : WIN_ICON() }), h('span', { text: a.name }))); }
          root.append(h('div', { class: 'sec-title', style: { margin: '16px 0 8px' }, text: 'Your programs' }), g,
            h('div', { class: 'sec-title', style: { margin: '18px 0 8px' }, text: 'Tools' }),
            h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
              h('button', { class: 'btn', text: '📁 Browse C: drive', onclick: () => N.run({ tool: 'explorer' }) }), h('button', { class: 'btn', text: '🗑️ Uninstall a program', onclick: () => N.run({ tool: 'uninstall' }) }), h('button', { class: 'btn', text: '⚙️ Windows settings (Wine)', onclick: () => N.run({ tool: 'config' }) })));
        });
        async function pick() { const p = await Tri.filePicker({ mode: 'open', start: `/Users/${me()}/Downloads`, filter: ['exe', 'msi'] }); if (p) N.runPath(p); }
        draw(); const off = Bus.on('native:apps', () => win.el.isConnected && draw()); win.onclose = () => off();
      } });
  }
  async function refreshApps() {
    if (!N.iso) return; let apps = []; try { apps = await api('/api/native/apps'); } catch { return; }
    for (const a of apps.filter(x => x.kind === 'windows' || x.kind === 'linux')) {
      const id = 'native-' + a.id; if (Apps.get(id)) continue;
      const ic = a.icon ? (await api(a.icon).catch(() => ({}))).data : null;
      Apps.register(id, { name: a.name, keywords: (a.kind === 'linux' ? 'pc program ' : 'windows program ') + a.name, width: 400, height: 200, icon: () => ic ? `<img src="${ic}" style="width:100%;height:100%;object-fit:contain">` : WIN_ICON(),
        async launch(win) { win.el.style.display = 'none'; Tri.WM.close(win); const r = await N.run({ desktop: a.id }); if (!r.ok) Notify.push({ title: 'Could not start ' + a.name, body: r.error }); } });
    }
    Bus.emit('apps'); Bus.emit('native:apps');
  }

  // ------------------------------------------------------------------ native windows on the TrimangeesOS taskbar
  let wins = [];
  async function pollWins() {
    if (!N.iso || !me() || document.hidden) return;
    try { wins = await api('/api/native/windows'); } catch { wins = []; }
    N.windows = wins; Bus.emit('native:wins', wins);
    drawWins();
  }
  function drawWins() {
    const c = document.getElementById('tb-center'); if (!c) return;
    let box = c.querySelector('.tb-native'); if (!box) { box = h('div', { class: 'tb-native' }); c.append(box); }
    const mine = wins.filter(w => !window.TriDesks || TriDesks.onDesk(w.id));   // 2.9: only this virtual desktop's windows
    const sig = JSON.stringify([Tri.WM.desk, mine.map(w => [w.id, w.title, w.active])]); if (box.dataset.sig === sig) return; box.dataset.sig = sig; box.innerHTML = '';
    for (const w of mine.slice(0, 10)) {
      const isChrome = /chrome/i.test(w.cls);
      box.append(h('button', { class: 'tbtn app running native' + (w.active ? ' active' : ''), title: w.title, html: (isChrome ? CHROME_ICON() : WIN_ICON()),
        onclick: () => api('/api/native/window', { id: w.id, action: w.active ? 'minimize' : 'activate' }).then(() => setTimeout(pollWins, 250)),
        oncontextmenu: e => { e.preventDefault(); Tri.menu(e.clientX, e.clientY - 10, [{ label: w.title.slice(0, 40), icon: isChrome ? CHROME_ICON() : WIN_ICON(), run: () => api('/api/native/window', { id: w.id, action: 'activate' }) }, '-', { label: 'Maximise', icon: I.U.max || I.U.open, run: () => api('/api/native/window', { id: w.id, action: 'maximize' }) }, ...(window.TriDesks ? TriDesks.nativeMenu(w) : []), { label: 'Close window', icon: I.U.close, run: () => api('/api/native/window', { id: w.id, action: 'close' }).then(() => setTimeout(pollWins, 400)) }]); } }));
    }
  }
  new MutationObserver(() => { const c = document.getElementById('tb-center'); if (c && N.iso && !c.querySelector('.tb-native')) { const b = h('div', { class: 'tb-native' }); c.append(b); drawWins(); } }).observe(document.body, { childList: true, subtree: true });

  // ------------------------------------------------------------------ start
  status().then(st => {
    if (!st.iso) return;
    registerBase(); refreshApps(); Bus.emit('apps');
    setInterval(pollWins, 2000);
    setInterval(() => { if (!document.hidden) refreshApps(); }, 30000);
    if (st.setup && !st.setup.done) watch();
    // first time on the ISO: offer to install Chrome + Windows app support
    const offer = async () => {
      if (!me() || document.getElementById('lock') || Settings.get('nativeOffered') || window.TriNativeAuto) return;
      const s = await status(); if (s.chrome && s.wine) return; Settings.set('nativeOffered', true);
      Notify.push({ app: 'Setup', icon: WIN_ICON(), title: 'Finish setting up TrimangeesOS', body: 'Install the real Google Chrome and support for Windows programs (.exe)? It needs the internet and takes about 10 minutes.', timeout: 0,
        actions: [{ label: 'Install both', primary: true, run: () => { Apps.open('settings', { page: 'native' }); setTimeout(() => startSetup(['chrome', 'wine'].filter(x => !s[x])), 700); } }, { label: 'Later', run: () => {} }] });
    };
    Bus.on('signedin', () => setTimeout(offer, 6000)); setTimeout(offer, 9000);
    // pin Chrome next to the Trimangees Browser, once
    setInterval(() => { if (!me() || Settings.data.v201pin) return; Settings.data.v201pin = true; const p = Settings.get('pinned') || []; if (!p.includes('chrome')) { const i = p.indexOf('browser'); const np = p.slice(); np.splice(i >= 0 ? i + 1 : np.length, 0, 'chrome'); Settings.set('pinned', np); } const sp = Settings.get('startPinned') || []; Settings.set('startPinned', [...sp, ...['chrome', 'winapps'].filter(x => !sp.includes(x))]); }, 2000);
  });
})();
