// TrimangeesOS Max 2.0.2 — updates straight from GitHub, Chrome + Windows apps + better sound installed
// automatically on the ISO, and a light mode that switches itself on when VirtualBox has no 3D graphics.
(function () {
  const { h, Settings, Bus, Notify, Apps } = Tri;
  const me = () => Settings.user;
  const signedIn = () => !!me() && !document.getElementById('lock');
  window.TriNativeAuto = true;

  // ================================================================== 1. updates from GitHub
  // New versions are published as GitHub Releases (tags "max-v2.0.3" …) by GitHub Actions.
  let ghChecked = '';
  async function checkGitHub(manual) {
    let r; try { r = await API.updCheck(); } catch (e) { r = { ok: false, error: e.message }; }
    if (!r.ok) { if (manual) Notify.push({ app: 'TriUpdate', title: 'Could not check GitHub', body: r.error || 'No internet?' }); return r; }
    if (!r.newer) { if (manual) Notify.push({ app: 'TriUpdate', icon: Apps.icon('update'), title: "You're up to date", body: `TrimangeesOS Max ${r.latest || ''} is the newest version on GitHub.`, timeout: 5000 }); return r; }
    if (!manual && Settings.get('ghSkip') === r.latest) return r;
    Notify.push({ app: 'TriUpdate', icon: Apps.icon('update'), title: `TrimangeesOS Max ${r.latest} is on GitHub`, body: (r.notes || 'A new version is ready.').split('\n')[0].slice(0, 160), timeout: 0,
      actions: [{ label: 'Install now', primary: true, run: () => installFromGitHub(r) }, { label: 'Later', run: () => Settings.set('ghSkip', r.latest) }] });
    return r;
  }
  async function installFromGitHub(r) {
    const n = Notify.push({ app: 'TriUpdate', icon: Apps.icon('update'), title: `Downloading ${r.latest}…`, body: 'From GitHub. TrimangeesOS restarts by itself when it is ready.', timeout: 0, silent: true });
    try {
      const d = await API.updDownload(r.url, r.name); if (!d.ok) throw new Error(d.error);
      const res = await fetch('/api/update/apply?path=' + encodeURIComponent(d.path) + '&remove=1', { method: 'POST' }).then(x => x.json());
      if (!res.ok) throw new Error(res.error || 'Install failed');
      Notify.push({ app: 'TriUpdate', icon: Apps.icon('update'), title: `Installed ${res.version} — restarting…`, body: 'Sign in again in a moment.', timeout: 8000 });
    } catch (e) { Notify.push({ app: 'TriUpdate', title: 'Update failed', body: e.message, timeout: 0 }); }
    try { n && n.close && n.close(); } catch {}
  }
  window.TriGitHubUpdate = { check: checkGitHub, install: installFromGitHub };
  setInterval(() => {
    if (!signedIn() || API.demo || Settings.get('ghAuto') === false) return;
    const k = me() + new Date().toDateString(); if (ghChecked === k) return; ghChecked = k;
    setTimeout(() => checkGitHub(false), 20000);
  }, 10000);

  // ================================================================== 2. Chrome + Windows apps + sound, installed by themselves on the ISO
  let autoTried = false;
  async function autoNative() {
    if (autoTried || !signedIn() || !window.TriNative || !TriNative.status) return;
    const st = await TriNative.status(); if (!st.iso) { autoTried = true; return; }
    autoTried = true; Settings.set('nativeOffered', true);
    if (st.setup && !st.setup.done) { TriNative.watch && TriNative.watch(); return; }
    if (st.chrome && st.wine && st.sound) {
      // 2.3: then the developer tools for the Terminal (git, Python, compilers…)
      if (st.tools || st.online === false || (Settings.get('toolsAutoFailed') || 0) >= 3 || !st.persistent) return;
      const r = await TriNative.api('/api/native/setup', { what: ['tools'] });
      if (!r.ok) return;
      Notify.push({ app: 'Setup', title: 'Installing developer tools', body: 'git, Python and pip, C/C++ compilers, npm, nano, htop and more, for the Terminal. About 5 minutes.', timeout: 12000,
        actions: [{ label: 'Watch progress', primary: true, run: () => Apps.open('settings', { page: 'native' }) }] });
      TriNative.watch && TriNative.watch();
      return;
    }
    if (!st.persistent) {
      Notify.push({ app: 'Setup', title: 'One step before Chrome and Windows apps', body: 'TrimangeesOS has nowhere to keep installed programs yet, so they would vanish at shutdown. In VirtualBox: shut down, run Start-TrimangeesOS-Max.bat once (it adds a data disk) and start again. On a USB stick: make the stick again with Rufus with a Persistent partition size set.', timeout: 0,
        actions: [{ label: 'Shut down now', primary: true, run: () => API.power('shutdown') }, { label: 'Later', run: () => {} }] });
      return;
    }
    // 2.2: failures counted before 2.2 were mostly "not connected yet" — start fresh once
    if (!Settings.get('nativeReset22')) { Settings.set('nativeAutoFailed', 0); Settings.set('nativeReset22', true); }
    if (Settings.get('nativeAutoFailed') >= 3) return;   // stop trying by itself after 3 failures; the Settings page still works
    if (st.online === false) return;   // wait until Wi-Fi or a cable is connected (this is not counted as a failure)
    const r = await TriNative.api('/api/native/setup', { what: ['chrome', 'wine'] });
    if (!r.ok) return;
    Notify.push({ app: 'Setup', title: 'Installing Chrome, Windows apps and better sound', body: 'It downloads about 500 MB from GitHub and takes 5–15 minutes. Keep using TrimangeesOS — you will get a message when it is done.', timeout: 15000,
      actions: [{ label: 'Watch progress', primary: true, run: () => Apps.open('settings', { page: 'native' }) }] });
    TriNative.watch && TriNative.watch();
  }
  setInterval(autoNative, 15000);
  // after it finishes: restart once so the new sound system and Chrome are picked up
  Bus.on('native:status', st => {
    if (!st || !st.setup || !st.setup.done) return;
    const key = 'nativeDone:' + st.setup.started; if (Settings.get('nativeLastSeen') === key) return; Settings.set('nativeLastSeen', key);
    const toolsRun = (st.setup.what || []).join() === 'tools';
    if (!st.setup.ok) { const k = toolsRun ? 'toolsAutoFailed' : 'nativeAutoFailed'; Settings.set(k, (Settings.get(k) || 0) + 1); return; }
    Settings.set(toolsRun ? 'toolsAutoFailed' : 'nativeAutoFailed', 0);
    if (toolsRun) { Notify.push({ app: 'Setup', title: 'Developer tools are ready', body: 'git, python, pip, gcc, make, npm, nano, htop and more now work in the Terminal.', timeout: 8000, actions: [{ label: 'Open Terminal', primary: true, run: () => Apps.open('terminal') }] }); return; }
    setTimeout(() => Notify.push({ app: 'Setup', title: 'Restart to finish', body: 'Restart TrimangeesOS once so the new sound system starts. Chrome and Windows apps are ready to use now.', timeout: 0,
      actions: [{ label: 'Restart now', primary: true, run: () => API.power('restart') }, { label: 'Later', run: () => {} }] }), 4000);
  });

  // ================================================================== 3. light mode when there is no graphics acceleration
  function renderer() {
    try { const c = document.createElement('canvas'); const gl = c.getContext('webgl') || c.getContext('experimental-webgl'); if (!gl) return 'none';
      const ext = gl.getExtension('WEBGL_debug_renderer_info'); return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch { return 'none'; }
  }
  const R = renderer(); const SOFT = /swiftshader|llvmpipe|softpipe|software|none/i.test(R);
  window.TriGPU = { renderer: R, software: SOFT };
  function applyIsoLite() {
    const on = signedIn() && !!(window.TriNative && TriNative.iso) && !!Settings.get('efficiency');
    document.body.classList.toggle('iso-lite', on);
  }
  let liteChecked = false;
  setInterval(() => {
    if (!signedIn() || !window.TriNative || !TriNative.iso) return applyIsoLite();
    if (!liteChecked) {
      liteChecked = true;
      if (SOFT && !Settings.get('efficiency') && !Settings.get('liteUserOff')) {
        window.TriPerf ? TriPerf.set(true) : Settings.set('efficiency', true);
        Notify.push({ app: 'TrimangeesOS', title: 'Light mode is on', body: 'There is no graphics acceleration here, so glass, shadows and animations are off to keep TrimangeesOS smooth. You can change this in Settings.', timeout: 20000,
          actions: [{ label: 'OK', primary: true, run: () => {} }, { label: 'Turn light mode off', run: () => { Settings.set('liteUserOff', true); TriPerf ? TriPerf.set(false) : Settings.set('efficiency', false); } }] });
      }
    }
    applyIsoLite();
  }, 3000);
  Bus.on('setting:efficiency', applyIsoLite);
})();
