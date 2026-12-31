// TrimangeesOS Max 1.6.5 — speed: sleeping windows, apps that pause when hidden, Efficiency mode,
// a slowness detector and silent updates of library apps to the faster version
(function () {
  const { h, Settings, Bus, Notify, WM, Apps } = Tri;
  const me = () => Settings.user;
  const signedIn = () => !!(Settings.user && document.getElementById('taskbar'));

  // ---- 1. minimised windows go fully to sleep (not just invisible), after the minimise animation
  const min0 = WM.minimize.bind(WM), unmin0 = WM.unminimize.bind(WM);
  WM.minimize = win => { min0(win); clearTimeout(win._sleepT); win._sleepT = setTimeout(() => { if (win.state === 'min') win.el.classList.add('asleep'); tellApps(); }, 260); };
  WM.unminimize = win => { clearTimeout(win._sleepT); win.el.classList.remove('asleep'); unmin0(win); tellApps(); };

  // ---- 2. tell each app whether it can be seen, so library apps (and any app using the TriOS SDK) pause their animations
  const seen = new WeakMap();
  function tellApps() {
    const lite = !!Settings.get('efficiency');
    for (const w of WM.wins) {
      const visible = w.state !== 'min' && w.desk === WM.desk && !document.hidden;
      for (const f of w.el.querySelectorAll('iframe')) {
        const key = visible + '|' + lite; if (seen.get(f) === key) continue; seen.set(f, key);
        try { f.contentWindow.postMessage({ triOS: 1, event: 'visibility', value: visible }, '*'); f.contentWindow.postMessage({ triOS: 1, event: 'performance', value: { lite } }, '*'); } catch {}
      }
    }
  }
  setInterval(tellApps, 800); Bus.on('wins', tellApps); Bus.on('desk', tellApps); document.addEventListener('visibilitychange', tellApps);

  // ---- 3. Efficiency mode: no see-through glass, fewer animations, no living sky, lighter apps
  let liteWas = null;
  function applyLite() {
    const on = signedIn() && !!Settings.get('efficiency'); if (on === liteWas && (!on || document.body.classList.contains('no-transparency'))) return; liteWas = on;
    document.body.classList.toggle('lite', on);
    if (on) document.body.classList.add('no-transparency'); else if (Shell.applySettings) Shell.applySettings();
  }
  Bus.on('settings', () => { liteWas = null; setTimeout(applyLite, 0); }); setInterval(applyLite, 5000);
  window.TriPerf = { set: v => { Settings.set('efficiency', v); applyLite(); tellApps(); } };

  // ---- 4. notice when the OS is struggling and suggest Efficiency mode (checks for 2 s every 45 s)
  let slowCount = 0, asked = false;
  setInterval(() => {
    if (!signedIn() || Settings.get('efficiency') || asked || document.hidden) return;
    let frames = 0; const t0 = performance.now(); const tick = () => { frames++; if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick);
    function done() {
      const fps = frames / 2; slowCount = fps < 24 ? slowCount + 1 : 0;
      if (slowCount >= 3) { asked = true; Notify.push({ app: 'TrimangeesOS', title: 'TrimangeesOS Max is running slowly', body: `About ${Math.round(fps)} frames a second. Efficiency mode turns off the glass effects and makes apps lighter. Minimising or closing apps you aren't using also helps.`, timeout: 30000, actions: [{ label: 'Turn on Efficiency mode', primary: true, run: () => TriPerf.set(true) }, { label: 'Open Task Manager', run: () => Apps.open('taskmgr') }] }); }
    }
  }, 45000);

  // ---- 5. update installed library apps to the latest (faster) versions, quietly, once per sign-in
  let libChecked = null;
  setInterval(async () => {
    if (!signedIn() || libChecked === me() || !window.TriLibrary) return; libChecked = me();
    try {
      const idx = await TriLibrary.index(); const inst = await TriLibrary.installed(); const old = inst.filter(a => { const n = idx.apps.find(x => x.id === a.libId); return n && n.version !== a.version; });
      for (const a of old) await TriLibrary.install(a.libId);
      if (old.length) Notify.push({ app: 'TrimangeesStore', title: `Updated ${old.length} library app${old.length > 1 ? 's' : ''}`, body: 'They now pause while minimised, so TrimangeesOS Max stays fast.', silent: true, timeout: 6000 });
    } catch {}
  }, 4000);

  // ---- 6. Quick Settings tile + Settings row are added through the settings pages list
  (window.TriSettingsPages = window.TriSettingsPages || []).unshift(['speed', 'Speed & efficiency', Icons.U.cpu || Icons.U.sparkle, ({ main, title, sub, row, toggle }) => {
    title('Speed & efficiency');
    main.append(h('div', { class: 'muted', style: { marginBottom: '14px', lineHeight: 1.55, maxWidth: '680px' }, text: 'Apps you minimise now go to sleep and stop using the processor. If TrimangeesOS Max still feels slow on this computer, turn on Efficiency mode.' }));
    main.append(row(Icons.U.cpu || Icons.U.sparkle, 'Efficiency mode', 'No see-through glass or blur, fewer animations, no living sky, lighter app animations (30 fps)', toggle(!!Settings.get('efficiency'), v => TriPerf.set(v))));
    main.append(row(Icons.U.sun, 'Living sky over the wallpaper', 'Turn off to save a little more', toggle(Settings.get('liveSky') !== false, v => Settings.set('liveSky', v))));
    main.append(row(Icons.U.focus, 'Reduce motion', 'Removes window and menu animations', toggle(!!Settings.get('reduceMotion'), v => Settings.set('reduceMotion', v))));
    sub('Right now');
    const box = h('div', { class: 'card', style: { padding: '14px 16px', lineHeight: 1.7 } }); main.append(box);
    const apps = WM.wins.filter(w => w.el.querySelector('iframe'));
    box.innerHTML = `<b>${WM.wins.length}</b> windows open · <b>${WM.wins.filter(w => w.state === 'min').length}</b> asleep (minimised)` + (apps.length ? `<br>HTML apps running: ${apps.map(w => Tri.esc(w.title || '')).join(', ')}` : '');
    main.append(h('div', { style: { display: 'flex', gap: '8px', marginTop: '10px' } }, h('button', { class: 'btn', text: 'Close all minimised windows', onclick: () => { WM.wins.filter(w => w.state === 'min').forEach(w => WM.close(w)); Apps.open('settings', { page: 'speed' }); } }), h('button', { class: 'btn', text: 'Open Task Manager', onclick: () => Apps.open('taskmgr') })));
  }]);
})();
