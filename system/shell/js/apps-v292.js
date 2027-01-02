// TrimangeesOS Max 2.9.2 — TriGuard antivirus: the app, the Security page in Settings, "Scan with TriGuard" in Files,
// checking Windows installers before they run, the USB-drive prompt and threat alerts.
(function () {
  const { $, h, fmtSize, baseName, Settings, Bus, Notify, Apps, confirmBox, dialog } = Tri;
  const I = Icons; const me = () => Settings.user;
  const api = (u, b) => b === undefined ? fetch(u, { cache: 'no-store' }).then(r => r.json()) : fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
  const SHIELD = (c1 = '#22c55e', c2 = '#14532d') => `<svg viewBox="0 0 48 48"><defs><linearGradient id="gdg${c1.slice(1)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><path d="M24 4l16 6v12c0 10-7 17-16 20C15 39 8 32 8 22V10z" fill="url(#gdg${c1.slice(1)})"/><path d="M17 24l5 5 9-10" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const ago = t => { if (!t) return 'never'; const s = (Date.now() - t) / 1000; if (s < 90) return 'just now'; if (s < 5400) return Math.round(s / 60) + ' minutes ago'; if (s < 129600) return Math.round(s / 3600) + ' hours ago'; return Math.round(s / 86400) + ' days ago'; };
  const when = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  const css = h('style', { text: `
  .triguard { flex: 1; display: flex; min-height: 0; }
  .triguard .gd-nav { width: 190px; flex: none; border-right: 1px solid var(--border); padding: 10px 8px; display: flex; flex-direction: column; gap: 2px; }
  .triguard .gd-nav button { display: flex; align-items: center; gap: 10px; border: 0; background: none; color: inherit; font: inherit; font-size: 13px; padding: 8px 10px; border-radius: 6px; text-align: left; }
  .triguard .gd-nav button:hover { background: var(--hover); } .triguard .gd-nav button.on { background: var(--active); font-weight: 600; }
  .triguard .gd-nav button .n { margin-left: auto; background: #e5484d; color: #fff; border-radius: 9px; font-size: 11px; padding: 0 6px; }
  .triguard .gd-main { flex: 1; overflow: auto; padding: 18px 22px; }
  .gd-hero { display: flex; gap: 18px; align-items: center; padding: 18px; border-radius: 12px; background: var(--panel-2); margin-bottom: 14px; }
  .gd-hero .ic { width: 76px; height: 76px; flex: none; } .gd-hero h2 { margin: 0 0 4px; font-size: 20px; } .gd-hero .muted { line-height: 1.45; }
  .gd-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 10px; margin-bottom: 14px; }
  .gd-card { border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; background: var(--panel); }
  .gd-card b { font-size: 13.5px; } .gd-card .small { line-height: 1.4; } .gd-card .btn { align-self: flex-start; margin-top: auto; }
  .gd-card.pick { cursor: default; } .gd-card.pick.on { outline: 2px solid var(--accent); }
  .gd-bar { height: 8px; border-radius: 4px; background: var(--panel-3); overflow: hidden; margin: 10px 0 6px; } .gd-bar i { display: block; height: 100%; width: 2%; background: var(--accent); transition: width .4s; }
  .gd-list { display: flex; flex-direction: column; gap: 6px; }
  .gd-item { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 12.5px; }
  .gd-item .grow { flex: 1; min-width: 0; } .gd-item .grow div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .gd-item .v { color: #ff7b72; font-weight: 600; } .gd-item.ok .v { color: #46a758; }
  .gd-row { display: flex; align-items: center; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--border); } .gd-row .grow { flex: 1; } .gd-row .small { margin-top: 2px; }
  .gd-h { margin: 18px 0 8px; font-size: 14px; } .gd-h:first-child { margin-top: 0; }
  .gd-log { font-size: 11.5px; color: var(--text-2); margin-top: 6px; white-space: pre-wrap; max-height: 90px; overflow: auto; }
  .gd-sec { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; }
  .gd-sec .gd-card .st { display: flex; align-items: center; gap: 6px; font-size: 12px; } .gd-sec .dot { width: 9px; height: 9px; border-radius: 50%; background: #46a758; } .gd-sec .dot.warn { background: #f5a524; } .gd-sec .dot.bad { background: #e5484d; } .gd-sec .dot.off { background: #8b8d98; }
  ` }); document.head.append(css);

  // ============================================================ shared state
  const G = window.TriGuard = {
    st: null,
    async state() { try { this.st = await api('/api/v292/state'); } catch { this.st = { ok: false, supported: false }; } return this.st; },
    async waitJob(id, onTick) { for (;;) { const r = await api('/api/v292/job?id=' + id).catch(() => null); if (r && r.ok) { onTick && onTick(r); if (r.done) return r; } await new Promise(res => setTimeout(res, 900)); } },
    // used by Files ("Scan with TriGuard") and other apps
    async scanPaths(paths) { const s = await this.state(); if (!s.ready) return Apps.open('triguard', { page: 'home' }); Apps.open('triguard', { page: 'scan', scan: { kind: 'custom', paths } }); },
    // a Windows installer or one file: true = fine to open
    async checkFile(path, why) {
      const s = await this.state(); if (!s.ready) return true;
      const note = Notify.push({ app: 'TriGuard', icon: SHIELD(), title: 'Checking ' + baseName(path), body: why || 'TriGuard is making sure it is safe…', timeout: 4000, silent: true });
      const r = await api('/api/v292/scan?user=' + encodeURIComponent(me()), { kind: 'file', paths: [path] }); if (!r.ok) return true;
      const j = await this.waitJob(r.job); const t = ((j.result || {}).threats || []).filter(x => x.action !== 'allowed');
      if (!t.length) return true;
      threatAlert(t, 'file'); return false;
    }
  };

  function threatAlert(list, kind) {
    Tri.sound && Tri.sound('error');
    const n = list.length, q = list.every(t => t.action === 'quarantined');
    Notify.push({ app: 'TriGuard', icon: SHIELD('#ef4444', '#7f1d1d'), title: n === 1 ? '⚠ Threat found: ' + list[0].virus : `⚠ ${n} threats found`,
      body: (n === 1 ? baseName(list[0].file) : list.slice(0, 3).map(t => baseName(t.file)).join(', ')) + (q ? ' — locked away in quarantine, so it cannot harm anything.' : ' — open TriGuard to decide what to do.'),
      timeout: 15000, actions: [{ label: 'Open TriGuard', primary: true, run: () => Apps.open('triguard', { page: q ? 'quarantine' : 'history' }) }] });
  }

  Bus.on('shellev', ev => {
    if (!ev) return;
    if (ev.type === 'triguard' && ev.kind === 'auto') threatAlert(ev.list || [], 'auto');
    if (ev.type === 'triguard-usb') Notify.push({ app: 'TriGuard', icon: SHIELD(), title: 'USB drive plugged in: ' + ev.label, body: 'Scan it for viruses before you open its files?', timeout: 20000,
      actions: [{ label: 'Scan it', primary: true, run: () => Apps.open('triguard', { page: 'scan', scan: { kind: 'usb', drive: ev.dev, label: ev.label } }) }, { label: 'Not now', run: () => {} }] });
  });

  // Windows installers (.exe / .msi) are checked before they run
  const wrapNative = () => {
    const N = window.TriNative; if (!N || !N.runPath || N.runPath.__gd) return !!N;
    const orig = N.runPath;
    N.runPath = async path => {
      if (/\.(exe|msi|bat)$/i.test(path)) {
        const s = await G.state(); if (s.ready && s.settings.installers && !(await G.checkFile(path, 'Checking this Windows program before it runs…'))) return;
      }
      return orig(path);
    };
    N.runPath.__gd = true; return true;
  };
  if (!wrapNative()) { const t = setInterval(() => { if (wrapNative()) clearInterval(t); }, 1500); setTimeout(() => clearInterval(t), 60000); }

  // ============================================================ the app
  Apps.register('triguard', { name: 'TriGuard', keywords: 'antivirus virus scan malware security protection quarantine threat defender clamav usb', icon: () => SHIELD(), width: 980, height: 680, single: true,
    async launch(win, args = {}) {
      const nav = h('div', { class: 'gd-nav' }), main = h('div', { class: 'gd-main' });
      win.body.append(h('div', { class: 'triguard' }, nav, main));
      let page = args.page || 'home', pendingScan = args.scan || null, watching = null;
      const EXT = window.TriGuardPages || [];
      const pages = [['home', 'Home', I.U.home || I.U.shield], ['scan', 'Scan', I.U.search], ['quarantine', 'Quarantine', I.U.lock || I.U.shield], ...EXT.map(p => [p[0], p[1], p[2]]), ['history', 'History', I.U.clockU || I.U.restart], ['settings', 'Settings', I.U.settings || I.U.gear]];
      function drawNav(s) { nav.innerHTML = ''; for (const [id, label, ic] of pages) nav.append(h('button', { class: page === id ? 'on' : '', onclick: () => go(id) }, h('span', { html: ic || '' }), h('span', { text: label }), id === 'quarantine' && s && s.quarantine ? h('span', { class: 'n', text: s.quarantine }) : null)); }
      async function go(id) { page = id; const s = await G.state(); drawNav(s); main.innerHTML = ''; try { const ext = EXT.find(p => p[0] === id); if (ext) await ext[3]({ main, s, go, notHere }); else await ({ home, scan, quarantine, history, settings })[id](s); } catch (e) { main.append(h('div', { class: 'muted', text: 'Something went wrong: ' + e.message })); } }
      win.onargs = a => { if (a.scan) pendingScan = a.scan; go(a.page || (a.scan ? 'scan' : page)); };

      // ---------------- not on this edition / not set up yet
      function notHere() {
        main.append(h('div', { class: 'gd-hero' }, h('div', { class: 'ic', html: SHIELD('#94a3b8', '#334155') }), h('div', {}, h('h2', { text: 'TriGuard is for the PC and VirtualBox editions' }),
          h('div', { class: 'muted', text: 'On the Windows app, Windows Security already checks your files for viruses, including everything on the TRIMANGEES stick.' }))));
      }
      function setup(main2, s) {
        const box = h('div');
        main2.append(h('div', { class: 'gd-hero' }, h('div', { class: 'ic', html: SHIELD('#f5a524', '#7c2d12') }), h('div', {}, h('h2', { text: 'Set up TriGuard' }),
          h('div', { class: 'muted', text: 'TriGuard installs the free ClamAV virus scanner (about 20 MB) and downloads its virus definitions — fingerprints of known viruses. It starts in Lite mode: about 60 MB on your stick, with the newest and most common threats. You can switch to Full (about 230 MB) in Settings.' }),
          h('div', { style: { marginTop: '10px', display: 'flex', gap: '8px' } }, h('button', { class: 'btn primary', text: 'Set up TriGuard', onclick: e => { if (!navigator.onLine) { box.textContent = 'You need the internet for this.'; return; } e.target.disabled = true; TriJobs.run('/api/v292/install', {}, box, () => go('home')); } })))));
        main2.append(box);
        if (s.installing) TriJobs.watch(s.installing, box, () => go('home'));
      }

      // ---------------- home
      async function home(s) {
        if (!s.supported) return notHere();
        if (!s.ready) return setup(main, s);
        const fresh = Math.max(s.defs.date || 0, s.lastUpdateOk ? s.lastUpdate : 0); const old = Date.now() - fresh > 8 * 864e5, threats = s.quarantine;
        const [c1, c2, t, d] = old ? ['#f5a524', '#7c2d12', 'Virus definitions are out of date', 'They were last updated ' + ago(fresh) + '. Connect to the internet and press Update.']
          : ['#22c55e', '#14532d', 'You are protected', 'TriGuard is checking new downloads' + (s.settings.usbPrompt ? ', USB drives' : '') + (s.settings.installers ? ' and Windows programs' : '') + '.'];
        main.append(h('div', { class: 'gd-hero' }, h('div', { class: 'ic', html: SHIELD(c1, c2) }), h('div', {}, h('h2', { text: t }), h('div', { class: 'muted', text: d }))));
        const upBox = h('div');
        main.append(h('div', { class: 'gd-cards' },
          h('div', { class: 'gd-card' }, h('b', { text: '🔎 Quick scan' }), h('div', { class: 'small muted', text: s.lastScan ? `Last scan ${ago(s.lastScan.t)}: ${s.lastScan.files.toLocaleString()} files, ${s.lastScan.threats ? s.lastScan.threats + ' threat(s)' : 'no threats'}` : 'Checks Downloads, Desktop, Documents and installed apps.' }), h('button', { class: 'btn primary', text: 'Scan now', onclick: () => { pendingScan = { kind: 'quick' }; go('scan'); } })),
          h('div', { class: 'gd-card' }, h('b', { text: '📚 Virus definitions' }), h('div', { class: 'small muted', text: `${s.mode === 'lite' ? 'Lite' : 'Full'} · ${fmtSize(s.defs.size)} · updated ${ago(fresh)}` + (s.lastUpdateOk === false ? ' · the last update did not finish' : '') }), h('button', { class: 'btn', text: 'Update', onclick: e => { e.target.disabled = true; TriJobs.run('/api/v292/update', {}, upBox, () => go('home')); } })),
          h('div', { class: 'gd-card' }, h('b', { text: '🔒 Quarantine' }), h('div', { class: 'small muted', text: threats ? threats + ' file(s) locked away' : 'Nothing locked away' }), h('button', { class: 'btn', text: 'Open', onclick: () => go('quarantine') }))));
        main.append(upBox); if (s.updating) TriJobs.watch(s.updating, upBox, () => go('home'));
        if (s.scanning) main.append(h('div', { class: 'gd-card' }, h('b', { text: 'A scan is running' }), h('button', { class: 'btn', text: 'Show it', onclick: () => go('scan') })));
      }

      // ---------------- scan
      async function scan(s) {
        if (!s.supported) return notHere(); if (!s.ready) return setup(main, s);
        const out = h('div');
        if (s.scanning && !pendingScan) { main.append(out); return follow(s.scanning, out); }
        const drives = (await api('/api/v292/drives').catch(() => ({ drives: [] }))).drives || [];
        let pick = pendingScan ? pendingScan.kind : 'quick', custom = pendingScan && pendingScan.paths ? pendingScan.paths : null, usb = pendingScan && pendingScan.drive || (drives[0] && drives[0].dev);
        const auto = pendingScan; pendingScan = null;
        const cards = h('div', { class: 'gd-cards' });
        const cust = h('div', { class: 'small muted' });
        const drawCust = () => cust.textContent = custom ? custom.map(p => p.split('/').pop() || p).join(', ') : 'No folder chosen yet';
        const card = (id, t, d, extra) => h('div', { class: 'gd-card pick' + (pick === id ? ' on' : ''), onclick: () => { pick = id; [...cards.children].forEach(c => c.classList.toggle('on', c.dataset.k === id)); }, 'data-k': id }, h('b', { text: t }), h('div', { class: 'small muted', text: d }), extra || null);
        cards.append(card('quick', '🔎 Quick scan', 'Downloads, Desktop, Documents and installed apps. A minute or two.'),
          card('full', '🗂 Full scan', 'Every TrimangeesOS file on the stick' + (drives.length ? ' and the plugged-in USB drives' : '') + '. Can take a while.'),
          card('custom', '📁 Custom scan', 'A folder or file you choose.', h('div', {}, cust, h('button', { class: 'btn', text: 'Choose folder…', onclick: async e => { e.stopPropagation(); const p = await Tri.filePicker({ mode: 'folder', title: 'Choose a folder to scan', start: `/Users/${me()}` }); if (p) { custom = [p]; drawCust(); pick = 'custom'; [...cards.children].forEach(c => c.classList.toggle('on', c.dataset.k === 'custom')); } } }))));
        if (drives.length) { const sel = h('select', { class: 'select', onclick: e => e.stopPropagation(), onchange: e => usb = e.target.value }, drives.map(d => h('option', { value: d.dev, text: `${d.label} (${fmtSize(d.size)})`, selected: d.dev === usb })));
          cards.append(card('usb', '💾 USB drive', 'A USB drive that is plugged in. The PC\'s own drives are never scanned.', sel)); }
        drawCust();
        main.append(h('h3', { class: 'gd-h', text: 'Choose a scan' }), cards, h('button', { class: 'btn primary', text: 'Start scan', onclick: start }), out);
        async function start() {
          if (pick === 'custom' && !custom) return Notify.push({ title: 'Choose a folder first' });
          const body = { kind: pick, paths: pick === 'custom' ? custom : [], drive: pick === 'usb' ? usb : null };
          const r = await api('/api/v292/scan?user=' + encodeURIComponent(me()), body);
          if (!r.ok) return Notify.push({ app: 'TriGuard', title: 'Could not start the scan', body: r.error || '' });
          main.innerHTML = ''; main.append(out); follow(r.job, out);
        }
        if (auto) start();
      }
      async function follow(id, box) {
        box.innerHTML = ''; const title = h('h3', { class: 'gd-h', text: 'Scanning…' }), bar = h('div', { class: 'gd-bar' }, h('i')), info = h('div', { class: 'small muted' }), cur = h('div', { class: 'gd-log' });
        const stop = h('button', { class: 'btn', text: 'Stop', onclick: () => api('/api/v292/stop', { id }) });
        box.append(title, bar, info, cur, stop); watching = id;
        const j = await G.waitJob(id, r => { if (!box.isConnected) return; title.textContent = r.title + (r.done ? '' : '…'); bar.firstChild.style.width = (r.pct || 2) + '%'; const res = r.result || {};
          info.textContent = res.total ? `${(res.files || 0).toLocaleString()} of ${res.total.toLocaleString()} files · ${(res.threats || []).length} threat(s)` : (r.log.slice(-1)[0] || 'Starting…'); cur.textContent = res.current || r.log.slice(-1)[0] || ''; });
        if (!box.isConnected || watching !== id) return;
        stop.remove(); const res = j.result || { threats: [] }; const bad = (res.threats || []).filter(t => t.action !== 'allowed');
        bar.firstChild.style.width = '100%'; bar.firstChild.style.background = bad.length ? '#e5484d' : '#46a758';
        title.textContent = res.cancelled ? 'Scan stopped' : bad.length ? `⚠ ${bad.length} threat(s) found` : '✅ No threats found';
        info.textContent = `${(res.files || 0).toLocaleString()} file(s) checked in ${Math.max(1, Math.round(((res.ended || Date.now()) - res.started) / 1000))} s · ${(res.roots || []).join(', ')}`; cur.textContent = j.success === false ? j.log.join('\n') : '';
        if (res.threats && res.threats.length) box.append(threatList(res.threats));
        box.append(h('div', { style: { marginTop: '12px', display: 'flex', gap: '8px' } }, h('button', { class: 'btn', text: 'Scan again', onclick: () => go('scan') }), bad.some(t => t.action === 'quarantined') ? h('button', { class: 'btn', text: 'Open quarantine', onclick: () => go('quarantine') }) : null));
        if (bad.length) threatAlert(bad, 'scan');
        G.state().then(drawNav);
      }
      function threatList(list) {
        const l = h('div', { class: 'gd-list', style: { marginTop: '10px' } });
        for (const t of list) {
          const act = { quarantined: 'Locked away in quarantine', allowed: 'You allowed this file', found: 'Found — still where it was' }[t.action] || t.action;
          const btns = t.action === 'found' && t.real ? [h('button', { class: 'btn', text: 'Quarantine', onclick: async e => { await api('/api/v292/threat', { action: 'quarantine', real: t.real, virus: t.virus }); e.target.closest('.gd-item').querySelector('.a').textContent = 'Locked away in quarantine'; e.target.parentNode.remove(); } }),
            h('button', { class: 'btn', text: 'Delete', onclick: async e => { if (!(await confirmBox('Delete ' + baseName(t.file) + ' for good?'))) return; await api('/api/v292/threat', { action: 'delete', real: t.real }); e.target.closest('.gd-item').querySelector('.a').textContent = 'Deleted'; e.target.parentNode.remove(); } })] : [];
          l.append(h('div', { class: 'gd-item' + (t.action === 'allowed' ? ' ok' : '') }, h('div', { class: 'grow' }, h('div', { text: t.file }), h('div', {}, h('span', { class: 'v', text: t.virus }), h('span', { class: 'muted a', text: ' · ' + act }))), btns.length ? h('div', { style: { display: 'flex', gap: '6px' } }, btns) : null));
        }
        return l;
      }

      // ---------------- quarantine
      async function quarantine(s) {
        if (!s.supported) return notHere();
        const r = await api('/api/v292/quarantine'); const items = r.items || [];
        main.append(h('h3', { class: 'gd-h', text: 'Quarantine' }), h('div', { class: 'small muted', style: { marginBottom: '10px' }, text: 'Files here are scrambled and locked away, so they cannot run or harm anything. Restore one only if you are sure it is safe — for example a program you wrote yourself that TriGuard mistook for a virus.' }));
        if (!items.length) return main.append(h('div', { class: 'muted', style: { padding: '30px', textAlign: 'center' }, text: '🔒 Nothing in quarantine.' }));
        const l = h('div', { class: 'gd-list' });
        for (const m of items) l.append(h('div', { class: 'gd-item' }, h('div', { class: 'grow' }, h('div', { text: m.file }), h('div', {}, h('span', { class: 'v', text: m.virus }), h('span', { class: 'muted', text: ` · ${when(m.t)} · ${fmtSize(m.size)}` }))),
          h('button', { class: 'btn', text: 'Restore', onclick: () => restore(m) }), h('button', { class: 'btn', text: 'Delete', onclick: async () => { if (!(await confirmBox('Delete ' + baseName(m.file) + ' for good? It cannot be brought back.'))) return; await api('/api/v292/quarantine', { action: 'delete', id: m.id }); go('quarantine'); } })));
        main.append(l, h('button', { class: 'btn', style: { marginTop: '12px' }, text: 'Delete everything in quarantine', onclick: async () => { if (!(await confirmBox(`Delete all ${items.length} file(s) in quarantine for good?`))) return; await api('/api/v292/quarantine', { action: 'deleteAll' }); go('quarantine'); } }));
      }
      async function restore(m) {
        const v = await dialog({ title: 'Restore ' + baseName(m.file) + '?', body: h('div', { style: { maxWidth: '420px', lineHeight: 1.5 }, text: `TriGuard found "${m.virus}" in this file. Only restore it if you are sure it is safe. "Restore and allow" also stops TriGuard from flagging this exact file again.` }),
          buttons: [{ label: 'Cancel', value: null }, { label: 'Restore', value: 'r' }, { label: 'Restore and allow', value: 'a', primary: true }] });
        if (!v) return; const r = await api('/api/v292/quarantine', { action: 'restore', id: m.id, allow: v === 'a' });
        Notify.push({ app: 'TriGuard', title: r.ok ? 'Restored' : 'Could not restore it', body: r.ok ? r.to : (r.error || '') }); go('quarantine');
      }

      // ---------------- history
      async function history(s) {
        if (!s.supported) return notHere();
        const r = await api('/api/v292/history'); const items = r.items || [];
        main.append(h('h3', { class: 'gd-h', text: 'History' }));
        if (!items.length) return main.append(h('div', { class: 'muted', text: 'Nothing yet.' }));
        const names = { quick: 'Quick scan', full: 'Full scan', custom: 'Custom scan', usb: 'USB drive scan', file: 'File check', auto: 'New download checked' };
        const l = h('div', { class: 'gd-list' });
        for (const e of items.slice(0, 120)) {
          let t = '', d = '';
          if (e.kind === 'scan') { t = (names[e.scan] || 'Scan') + (e.cancelled ? ' (stopped)' : ''); d = `${(e.files || 0).toLocaleString()} file(s) · ${e.threats ? e.threats + ' threat(s)' : 'no threats'}`; }
          else if (e.kind === 'update') { t = 'Virus definitions ' + (e.ok ? 'updated' : 'update did not finish'); d = (e.mode === 'lite' ? 'Lite' : 'Full') + (e.size ? ' · ' + fmtSize(e.size) : ''); }
          else if (e.kind === 'restore') { t = 'Restored ' + baseName(e.file) + (e.allowed ? ' and allowed it' : ''); d = e.virus; }
          else if (e.kind === 'delete') { t = `Deleted ${e.n} file(s) from quarantine`; }
          const it = h('div', { class: 'gd-item' + ((e.kind === 'scan' && e.threats) || e.ok === false ? '' : ' ok') }, h('div', { class: 'grow' }, h('div', { text: t }), h('div', { class: 'muted', text: [when(e.t), d].filter(Boolean).join(' · ') })));
          if (e.list && e.list.length) { it.style.cursor = 'default'; it.onclick = () => dialog({ title: t, body: threatList(e.list), buttons: [{ label: 'Close', primary: true, value: null }] }); it.title = 'Click to see the threats'; }
          l.append(it);
        }
        main.append(l);
      }

      // ---------------- settings
      async function settings(s) {
        if (!s.supported) return notHere();
        const st = s.settings || {}; const set = async p => { const r = await api('/api/v292/settings', p); if (r.job) { main.append(jb); TriJobs.watch(r.job, jb, () => go('settings')); } };
        const jb = h('div');
        const tog = (on, fn) => { const t = h('button', { class: 'toggle' + (on ? ' on' : '') }); t.onclick = () => { t.classList.toggle('on'); fn(t.classList.contains('on')); }; return t; };
        const row = (t, d, ctl) => h('div', { class: 'gd-row' }, h('div', { class: 'grow' }, h('div', { text: t }), h('div', { class: 'small muted', text: d })), ctl);
        main.append(h('h3', { class: 'gd-h', text: 'Protection level' }));
        const lv = h('div', { class: 'gd-cards' });
        const level = (id, t, d) => h('div', { class: 'gd-card pick' + (st.mode === id ? ' on' : ''), onclick: async () => { if (st.mode === id) return; if (id === 'full' && !(await confirmBox('Switch to Full? TriGuard will download about 230 MB of virus definitions onto your stick.'))) return; st.mode = id; [...lv.children].forEach(c => c.classList.toggle('on', c.dataset.k === id)); set({ mode: id }); } , 'data-k': id }, h('b', { text: t }), h('div', { class: 'small muted', text: d }));
        lv.append(level('lite', '🪶 Lite (default)', 'About 60 MB. The newest and most common threats. Scans start faster and use less memory.'), level('full', '🛡 Full', 'About 230 MB. Every known threat in ClamAV, including older ones. Needs about 1 GB of memory while scanning.'));
        main.append(lv, h('div', { class: 'small muted', text: `Now on the stick: ${fmtSize(s.defs.size)}, updated ${ago(Math.max(s.defs.date || 0, s.lastUpdateOk ? s.lastUpdate : 0))}.` }));
        main.append(h('h3', { class: 'gd-h', text: 'Automatic protection' }),
          row('Check new downloads', 'Files that arrive in Downloads — from Chrome, the Trimangees Browser or ChatTrimangees — are checked within a few seconds.', tog(st.autoDownloads, v => set({ autoDownloads: v }))),
          row('Offer to scan USB drives', 'When you plug in a USB drive, TriGuard asks whether to scan it.', tog(st.usbPrompt, v => set({ usbPrompt: v }))),
          row('Check Windows programs before they run', '.exe and .msi files are scanned before Windows apps opens them.', tog(st.installers, v => set({ installers: v }))),
          row('Lock threats away automatically', 'Move anything TriGuard finds into quarantine straight away. Off: TriGuard asks you first.', tog(st.autoQuarantine, v => set({ autoQuarantine: v }))));
        const ev = h('select', { class: 'select', onchange: e => set({ updateEvery: e.target.value }) }, [['day', 'Every day'], ['week', 'Every week'], ['manual', 'Only when I press Update']].map(([v, l]) => h('option', { value: v, text: l, selected: st.updateEvery === v })));
        main.append(h('h3', { class: 'gd-h', text: 'Virus definitions' }), row('Update them', 'Only when the internet is connected. Each update after the first is small.', ev),
          row('Update now', s.lastUpdateOk === false ? 'The last update did not finish.' : 'Last updated ' + ago(s.lastUpdate), h('button', { class: 'btn', text: 'Update now', onclick: e => { e.target.disabled = true; main.append(jb); TriJobs.run('/api/v292/update', {}, jb, () => go('settings')); } })));
        if (s.allowedCount) main.append(row('Allowed files', `${s.allowedCount} file(s) you allowed are not flagged.`, h('button', { class: 'btn', text: 'Forget them', onclick: async () => { await api('/api/v292/allowed', { clear: true }); go('settings'); } })));
        main.append(h('div', { class: 'small muted', style: { marginTop: '16px', lineHeight: 1.5 }, text: 'TriGuard uses ClamAV, a free, open-source virus scanner. It only looks at your TrimangeesOS files and at USB drives — never the computer\'s own drives (C:, D:). It catches known viruses well, but like any scanner it cannot catch everything, so only run programs from people and sites you trust.' }));
        if (s.updating) { main.append(jb); TriJobs.watch(s.updating, jb, () => go('settings')); }
      }

      go(page);
    } });

  // ============================================================ Settings → Security (one page for everything that keeps the PC safe)
  (window.TriSettingsPages = window.TriSettingsPages || []).push(['security', 'Security', I.U.shield, async ({ main, title }) => {
    title('Security');
    const g = h('div', { class: 'gd-sec' }); main.append(h('div', { class: 'muted small', style: { marginBottom: '12px' }, text: 'Everything that keeps this PC and your files safe, in one place.' }), g);
    const tile = (icon, t, state, cls, btn, fn) => h('div', { class: 'gd-card' }, h('b', { html: icon + ' ' }, t), h('div', { class: 'st' }, h('span', { class: 'dot ' + cls }), h('span', { text: state })), h('button', { class: 'btn', text: btn, onclick: fn }));
    const s = await G.state();
    const vir = !s.supported ? ['Windows Security protects the Windows app', 'off'] : !s.ready ? ['Not set up', 'warn'] : Date.now() - Math.max(s.defs.date || 0, s.lastUpdateOk ? s.lastUpdate : 0) > 8 * 864e5 ? ['Definitions out of date', 'warn'] : [s.quarantine ? `On · ${s.quarantine} in quarantine` : 'On · no threats', ''];
    g.append(tile('🛡', 'Virus & threat protection', vir[0], vir[1], s.supported && s.ready ? 'Open TriGuard' : s.supported ? 'Set up' : 'About', () => Apps.open('triguard', { page: 'home' })));
    let fw = null; try { fw = s.supported ? await api('/api/v29/firewall') : null; } catch {}
    g.append(tile('🧱', 'Firewall', !s.supported ? 'Windows Firewall protects the Windows app' : !fw || !fw.ok ? 'Needs the PC extras' : fw.on ? 'On' : 'Off', !s.supported ? 'off' : fw && fw.ok && fw.on ? '' : 'warn', 'Change', () => Apps.open('settings', { page: 'privacy' })));
    const cam = Settings.get('camAllowed') !== false, mic = Settings.get('micAllowed') !== false;
    g.append(tile('📷', 'Camera & microphone', cam && mic ? 'Apps may use them' : !cam && !mic ? 'Both switched off' : cam ? 'Microphone off' : 'Camera off', '', 'Change', () => Apps.open('settings', { page: 'privacy' })));
    g.append(tile('🔐', 'Private files', 'TriVault keeps folders encrypted', '', 'Open TriVault', () => Apps.open('vault')));
    let upd = null; try { upd = await api('/api/status'); } catch {}
    g.append(tile('⬆️', 'Updates', 'TrimangeesOS Max ' + ((upd && upd.version) || ''), '', 'Check for updates', () => Apps.open('update')));
    g.append(tile('🔑', 'Passwords', 'TriKeys keeps logins safe', '', 'Open TriKeys', () => Apps.open('passwords')));
    g.append(tile('♻️', 'Recovery', 'Restore points before every update', '', 'Open', () => Apps.open('settings', { page: 'recovery' })));
    for (const f of (window.TriSecurityTiles || [])) { try { const t = await f(tile, s); if (t) g.append(t); } catch (e) { console.warn(e); } }
  }]);
})();
