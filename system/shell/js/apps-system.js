// TrimangeesOS Max — Settings, TriTerminal, Task Manager, TriUpdate, TrimangeesStore, Help
(function () {
  const { $, $$, h, esc, fmtSize, fmtDate, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, WM, Apps, openFile, promptBox, confirmBox, filePicker } = Tri;
  const I = Icons;
  const me = () => Settings.user;
  const toggle = (on, cb) => { const t = h('button', { class: 'toggle' + (on ? ' on' : '') }); t.onclick = () => { t.classList.toggle('on'); cb(t.classList.contains('on')); }; return t; };
  const row = (icon, title, sub, control, onclick) => h('div', { class: 'set-row' + (onclick ? ' click' : ''), onclick, html: icon || '' }, h('div', { class: 'sr-t' }, h('div', { text: title }), sub ? h('small', { text: sub }) : null), control || (onclick ? h('span', { html: I.U.chevR, style: { width: '16px', opacity: .6 } }) : null));
  const ACCENTS = ['#ff8a3d', '#ff5f6d', '#ffb020', '#36c98e', '#2bd4c9', '#3d9bff', '#5d7bff', '#9b6bff', '#e05cc7', '#c9a227', '#8fa3bf', '#ff3d7f'];

  // ============================ SETTINGS ============================
  Apps.register('settings', {
    name: 'Settings', keywords: 'settings control panel preferences wallpaper theme', icon: () => I.A.settings(), width: 1060, height: 700, single: true,
    launch(win, args) {
      const pages = [['system', 'System', I.U.display], ['personal', 'Background & colours', I.U.palette], ['apps', 'Apps', I.U.apps], ['accounts', 'Accounts', I.U.user], ['time', 'Time & language', I.U.clockU],
        ['network', 'Network & internet', I.U.globe], ['storage', 'Storage', I.U.storage], ...(window.TriSettingsPages || []).map(p => p.slice(0, 3)), ['update', 'TriUpdate', I.U.refresh], ['about', 'About', I.U.info]];
      let page = args.page || 'system';
      const nav = h('div', { class: 'sidenav', style: { width: '260px', padding: '10px 12px' } });
      let main = h('div', { style: { flex: 1, overflowY: 'auto', padding: '18px 34px 40px' } });
      win.body.append(h('div', { class: 'split' }, nav, main));
      nav.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 8px 16px' } }, h('div', { class: 'avatar', style: { '--c': Shell.user.color, width: '56px', height: '56px', fontSize: '22px' }, text: me()[0] }), h('div', {}, h('b', { text: me() }), h('div', { class: 'small muted', text: 'Local account · TRIMANGEES' }))));
      // 3.0: Settings in groups (like Windows 11). The left side lists the groups; a group opens a page of its settings pages.
      const GROUPS = [
        ['g-system', 'System', I.U.display, 'Display, power, battery, speed and notifications', ['system', 'display', 'sound', 'power', 'batteryhealth', 'speed', 'schedules', 'about']],
        ['g-personal', 'Personalisation', I.U.palette, 'Background, themes, colours, lock screen and taskbar', ['personal', 'themes', 'looks20', 'look', 'soft', 'lockscreen', 'lockwidgets', 'taskbarapps']],
        ['g-apps', 'Apps', I.U.apps, 'Installed apps, default apps, Chrome and Windows programs', ['apps', 'appmanage', 'assistant', 'defaultapps', 'native', 'moreopts']],
        ['g-accounts', 'Accounts & family', I.U.user, 'Your account, sign-in, other people, family and focus', ['accounts', 'family']],
        ['g-time', 'Time & language', I.U.clockU, 'Clock, date and your city for the weather', ['time']],
        ['g-network', 'Network & devices', I.U.globe, 'Internet, Wi-Fi, Bluetooth, printers and cloud sync', ['network', 'wifi', 'devices', 'cloud']],
        ['g-storage', 'Storage & files', I.U.storage, 'Space, Storage Sense, Recycle Bin and backups', ['storage', 'storagesense', 'recycle', 'autobackup']],
        ['g-privacy', 'Privacy & security', I.U.shield, 'TriGuard, firewall, camera and microphone', ['security', 'privacy']],
        ['g-access', 'Accessibility', I.U.search, 'Bigger text, contrast, magnifier, keyboard and read aloud', ['access', 'seekeys']],
        ['g-sky', 'Sky & TriHub', I.U.sun || I.U.sparkle, 'Storm alerts, air quality, golden hour and TriHub', ['stormalerts', 'skyhealth', 'ecosystem']],
        ['g-update', 'Update & recovery', I.U.refresh, 'TriUpdate, update history, restore points and recovery', ['update', 'history', 'backup', 'recovery', 'repair']]];
      const byId = Object.fromEntries(pages.map(p => [p[0], p]));
      const placed = new Set(GROUPS.flatMap(g => g[4]));
      const extra = pages.map(p => p[0]).filter(id => !placed.has(id));
      if (extra.length) GROUPS.push(['g-more', 'More', I.U.info, 'Other settings', extra]);
      GROUPS.forEach(g => g[4] = g[4].filter(id => byId[id]));
      const groupOf = id => GROUPS.find(g => g[0] === id || g[4].includes(id));
      // search: page names first, then the names of single settings inside the pages (read once, in the background)
      let index = null, indexing = null;
      const results = h('div', { class: 'set-results' });
      const sIn = h('input', { class: 'input', placeholder: 'Find a setting', style: { width: '100%', marginBottom: '10px' }, oninput: () => find(sIn.value) });
      sIn.onkeydown = e => { if (e.key === 'Enter') { const f = results.querySelector('.navi'); f && f.click(); } if (e.key === 'Escape') { sIn.value = ''; find(''); } };
      // the built-in pages' settings by name; the other pages are read once in the background, into a hidden box
      const BUILTIN_HINTS = { system: ['Display resolution', 'Brightness', 'Volume', 'System sounds', 'Startup sound', 'Focus (do not disturb)'], personal: ['Background', 'Choose a photo', 'Choose your mode', 'Dark mode', 'Light mode', 'Transparency effects', 'Accent colour', 'Taskbar alignment'],
        apps: ['Install an HTML app', 'Installed apps', 'Uninstall', 'Built-in apps'], accounts: ['Change PIN', 'Lock now', 'Sign out', 'Other people on this PC'], time: ['24-hour clock', 'Show seconds in the taskbar clock', 'City for weather'],
        network: ['Connected', 'Internet', 'Network'], storage: ['Pendrive meter', 'Where things are kept', 'Your folders'], about: ['Device name', 'Processor', 'Memory', 'Version'] };
      async function buildIndex() {
        if (index) return index; if (indexing) return indexing;
        return indexing = (async () => { const out = [];
          for (const [id, name] of pages) for (const t of BUILTIN_HINTS[id] || []) out.push([t, id, name]);
          for (const [id, name, , fn] of (window.TriSettingsPages || [])) { const box = h('div');
            try { await Promise.race([Promise.resolve(fn({ main: box, title: t => box.append(h('h1', { text: t })), sub: t => box.append(h('div', { class: 'subt', text: t })), row, toggle, win, refresh: () => {} })), new Promise(r => setTimeout(r, 1500))]); } catch {}
            box.querySelectorAll('.set-row .sr-t > div:first-child, .subt').forEach(el => { const t = (el.textContent || '').trim(); if (t && t.length < 80) out.push([t, id, name]); }); }
          return index = out; })();
      }
      function find(q) {
        q = q.trim().toLowerCase(); results.innerHTML = ''; groupList.style.display = q ? 'none' : ''; if (!q) return;
        const hits = []; const seen = new Set();
        for (const [id, name] of pages) if (name.toLowerCase().includes(q)) { hits.push([name, id, null]); seen.add(id + name); }
        for (const g of GROUPS) if (g[1].toLowerCase().includes(q)) hits.push([g[1], g[0], null]);
        const draw = () => { results.innerHTML = ''; (hits.length ? hits : [['Nothing found', null]]).slice(0, 40).forEach(([t, id, pageName]) => { const d = h('div', { class: 'navi', html: (id && byId[id] ? byId[id][2] : id ? (GROUPS.find(g => g[0] === id) || [])[2] || '' : '') + `<span>${esc(t)}${pageName ? `<small style="display:block;opacity:.6;font-size:11px">${esc(pageName)}</small>` : ''}</span>` }); if (id) d.onclick = () => show(id, pageName ? t : null); results.append(d); }); };
        draw();
        buildIndex().then(ix => { if (sIn.value.trim().toLowerCase() !== q) return; for (const [t, id, name] of ix) if (t.toLowerCase().includes(q) && !seen.has(id + t)) { seen.add(id + t); hits.push([t, id, name]); } draw(); });
      }
      nav.append(sIn, results);
      const groupList = h('div'); nav.append(groupList);
      for (const [gid, name, icon] of GROUPS) { const n = h('div', { class: 'navi', html: icon + esc(name), onclick: () => show(gid) }); n.dataset.id = gid; groupList.append(n); }
      win.onargs = a => a.page && show(a.page);
      function groupPage(g) {
        title(g[1]); main.append(h('div', { class: 'muted', style: { margin: '-6px 0 16px' }, text: g[3] }));
        const DESC = { system: 'Device, screen, sound and notifications at a glance', display: 'Resolution, scaling and the mouse pointer', sound: 'Speakers, headphones, microphone and app volume', power: 'Battery saver, lid, sleep and screen off', batteryhealth: 'How worn the battery is', speed: 'Efficiency mode and animations', schedules: 'Night light and Do Not Disturb times', about: 'Version and this PC',
          personal: 'Wallpaper, dark or light, transparency', themes: 'Colour, icon, sound and font packs', looks20: 'Accent colour and live wallpapers', look: 'Night light and the screen saver', soft: 'A gentle look for late nights', lockscreen: 'What the lock screen shows', lockwidgets: 'Cards on the lock screen', taskbarapps: 'Which apps sit on the taskbar',
          apps: 'Installed apps and uninstalling', appmanage: 'Updates and camera / microphone / location', assistant: 'Alt+Space and your Gemini key', defaultapps: 'Which app opens which file', native: 'Chrome and Windows programs', moreopts: 'Switches for smaller features',
          accounts: 'PIN, lock, sign out and other people', family: 'Focus sessions and family rules', time: 'Clock format and your city', network: 'Connection details', wifi: 'Wi-Fi networks', devices: 'Bluetooth, printers, camera, keyboard, touchpad', cloud: 'Sync your Cloud folder between PCs',
          storage: 'Space on the pendrive and your folders', storagesense: 'Free up space', recycle: 'When the Recycle Bin empties itself', autobackup: 'Automatic backups to a USB drive', security: 'TriGuard and everything that keeps you safe', privacy: 'Camera, microphone and firewall',
          access: 'Bigger text, contrast, read aloud', seekeys: 'Magnifiers and the on-screen keyboard', stormalerts: 'Thunder, rain and gust alerts', skyhealth: 'Air quality, UV and golden hour', ecosystem: 'TriHub, points and badges',
          update: 'Check for and install updates', history: 'What changed in each version', backup: 'Restore points made before updates', recovery: 'Safe start and recovery options', repair: 'Check and repair system files' };
        for (const id of g[4]) { const p = byId[id]; main.append(row(p[2], p[1], DESC[id] || '', h('span', { class: 'muted', html: I.U.chevR || '›' }), () => show(id))); }
      }
      function show(id, highlight) {
        page = id; const g = groupOf(id);
        $$('.navi', groupList).forEach(n => n.classList.toggle('on', g && n.dataset.id === g[0]));
        main.innerHTML = ''; main.scrollTop = 0;
        if (id.startsWith('g-')) return groupPage(GROUPS.find(x => x[0] === id));
        if (g && g[4].length > 1) main.append(h('div', { class: 'set-crumb' }, h('a', { text: g[1], onclick: () => show(g[0]) }), h('span', { text: ' › ' + (byId[id] || [, id])[1] })));
        const r = P[id] ? P[id]() : null;
        if (highlight) Promise.resolve(r).then(() => setTimeout(() => { const el = [...main.querySelectorAll('.set-row, .subt')].find(e => e.textContent.includes(highlight)); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('set-flash'); setTimeout(() => el.classList.remove('set-flash'), 2200); } }, 150));
      }
      const title = t => main.append(h('h1', { class: 'pgtitle', text: t }));
      const sub = t => main.append(h('div', { class: 'subt', text: t }));
      const P = {
        async system() {
          title('System');
          const st = await API.sys().catch(() => null);
          main.append(h('div', { class: 'card', style: { display: 'flex', alignItems: 'center', gap: '18px', padding: '16px', marginBottom: '20px' } },
            h('div', { style: { width: '160px', height: '90px', borderRadius: '8px', overflow: 'hidden', background: getComputedStyle($('#wallpaper')).background, backgroundSize: 'cover', backgroundPosition: 'center', flex: 'none' } }),
            h('div', {}, h('div', { style: { fontSize: '20px', fontWeight: 600 }, text: Shell.status.hostname || 'trimangees' }), h('div', { class: 'muted', text: `TrimangeesOS Max ${Shell.status.version}` }), st ? h('div', { class: 'small muted', text: `${st.cpus} CPU cores · ${fmtSize(st.mem.total)} RAM` }) : null)));
          sub('Display');
          const resSel = h('select', { class: 'select' }, h('option', { text: 'Loading…' }));
          main.append(row(I.U.display, 'Display resolution', 'Changes the size of the screen inside VirtualBox', resSel));
          API.display().then(d => { resSel.innerHTML = ''; if (!d.ok || !d.modes.length) { resSel.append(h('option', { text: API.demo ? 'Only in the VM' : Shell.status.host === 'exe' ? 'Uses your Windows screen' : 'Not available' })); resSel.disabled = true; return; }
            d.modes.forEach(m => resSel.append(h('option', { value: m, text: m.replace('x', ' × ') + (m === d.current ? '  (current)' : ''), selected: m === d.current })));
            resSel.onchange = async () => { const r = await API.setDisplay(resSel.value); if (r.ok) { Settings.set('resolution', resSel.value); Notify.push({ title: 'Resolution changed', body: resSel.value, silent: true }); } else Notify.push({ title: 'Could not change resolution', body: r.error || '' }); };
          });
          const br = h('input', { type: 'range', min: 20, max: 100, value: Settings.get('brightness'), style: { maxWidth: '220px', '--p': ((Settings.get('brightness') - 20) / 0.8) + '%' } });
          br.oninput = () => { br.style.setProperty('--p', ((br.value - 20) / 0.8) + '%'); Settings.set('brightness', +br.value); };
          main.append(row(I.U.sun, 'Brightness', 'Dims the whole desktop', br));
          main.append(row(I.U.moon, 'Night light', 'Warmer colours to rest your eyes at night', toggle(Settings.get('nightLight'), v => Settings.set('nightLight', v))));
          sub('Sound');
          const vr = h('input', { type: 'range', min: 0, max: 100, value: 70, style: { maxWidth: '220px', '--p': '70%' } });
          API.volume().then(v => { if (v.ok) { vr.value = v.level; vr.style.setProperty('--p', v.level + '%'); } else { vr.disabled = true; } });
          vr.oninput = Tri.debounce(() => { vr.style.setProperty('--p', vr.value + '%'); API.setVolume(+vr.value, false); }, 80);
          main.append(row(I.U.vol, 'Volume', 'Output volume of the virtual machine', vr));
          main.append(row(I.U.bell, 'System sounds', 'Sign-in, notification and lock sounds', toggle(Settings.get('soundOn'), v => Settings.set('soundOn', v))));
          main.append(row(I.U.vol, 'Startup sound', 'Play the Alpenglow chime while TrimangeesOS Max starts', toggle(Settings.get('bootSound') !== false, v => { Settings.set('bootSound', v); localStorage.setItem('tri-boot-sound', v ? 'on' : 'off'); if (v) Tri.sound('boot'); })));
          sub('Notifications');
          main.append(row(I.U.focus, 'Focus (do not disturb)', 'Hide pop-up notifications. They still collect in the notification centre.', toggle(Settings.get('focus'), v => Settings.set('focus', v))));
          sub('Power');
          main.append(row(I.U.restart, 'Restart', '', h('button', { class: 'btn', text: 'Restart now', onclick: () => Shell.power('restart') })), row(I.U.power, 'Shut down', '', h('button', { class: 'btn', text: 'Shut down', onclick: () => Shell.power('shutdown') })));
        },
        personal() {
          title('Personalization');
          // preview
          const pv = h('div', { style: { height: '200px', borderRadius: '12px', overflow: 'hidden', position: 'relative', marginBottom: '20px', border: '1px solid var(--border)' } });
          const drawPv = () => { const css = getComputedStyle($('#wallpaper')); pv.style.backgroundImage = css.backgroundImage; pv.style.backgroundColor = css.backgroundColor; pv.style.backgroundSize = 'cover'; pv.style.backgroundPosition = 'center';
            pv.innerHTML = `<div style="position:absolute;left:50%;top:40px;width:240px;margin-left:-120px;height:110px;border-radius:10px;background:var(--win);backdrop-filter:var(--blur);border:1px solid var(--border-2);box-shadow:var(--shadow)"><div style="height:20px;border-bottom:1px solid var(--border)"></div><div style="margin:14px;height:10px;width:60%;border-radius:5px;background:var(--accent)"></div><div style="margin:0 14px;height:8px;width:80%;border-radius:4px;background:var(--panel-3)"></div></div><div style="position:absolute;bottom:0;left:0;right:0;height:22px;background:var(--panel);backdrop-filter:var(--blur);display:flex;justify-content:center;gap:6px;align-items:center"><i style="width:12px;height:12px;border-radius:3px;background:var(--accent)"></i><i style="width:12px;height:12px;border-radius:3px;background:var(--panel-3)"></i><i style="width:12px;height:12px;border-radius:3px;background:var(--panel-3)"></i></div>`; };
          main.append(pv); setTimeout(drawPv, 50); const offPv = Bus.on('settings', () => { if (!pv.isConnected) return offPv(); setTimeout(drawPv, 50); });
          sub('Background');
          const wg = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '10px', marginBottom: '10px' } });
          for (const [k, w] of Object.entries(TriWalls)) {
            const t = h('div', { title: w.name, style: { height: '84px', borderRadius: '8px', cursor: 'pointer', border: '3px solid ' + (Settings.get('wallpaper') === k ? 'var(--accent)' : 'transparent'), background: w.css.startsWith('url') ? `${w.css.replace('alpenglow.jpg', 'alpenglow-thumb.jpg')} center/cover` : w.css, position: 'relative' }, onclick: () => { Settings.set('wallpaper', k); P.personal(); } });
            t.append(h('span', { style: { position: 'absolute', left: '8px', bottom: '6px', fontSize: '11px', color: '#fff', textShadow: '0 1px 3px #000' }, text: w.name })); wg.append(t);
          }
          main.append(wg);
          main.append(row(I.U.pics, 'Choose a photo', 'Use any picture from your pendrive', h('button', { class: 'btn', text: 'Browse photos', onclick: async () => { const p = await filePicker({ title: 'Choose a background', host: win.body, start: `/Users/${me()}/Pictures`, filter: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }); if (p) { Settings.set('wallpaper', p); main.innerHTML = ''; P.personal(); } } })));
          sub('Colours');
          const mode = h('select', { class: 'select' }, h('option', { value: 'dark', text: 'Dark', selected: Settings.get('theme') === 'dark' }), h('option', { value: 'light', text: 'Light', selected: Settings.get('theme') === 'light' }));
          mode.onchange = () => Settings.set('theme', mode.value);
          main.append(row(I.U.moon, 'Choose your mode', 'Dark is easier on the eyes', mode));
          main.append(row(I.U.sparkle, 'Transparency effects', 'Frosted-glass windows and taskbar', toggle(Settings.get('transparency'), v => Settings.set('transparency', v))));
          const acc = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '14px 18px', background: 'var(--panel-2)', border: '1px solid var(--border)', borderRadius: '6px' } });
          for (const c of ACCENTS) acc.append(h('button', { title: c, style: { width: '38px', height: '38px', borderRadius: '6px', border: Settings.get('accent') === c ? '3px solid var(--text)' : '2px solid transparent', background: c, cursor: 'pointer' }, onclick: () => { Settings.set('accent', c); P.personal(); } }));
          const custom = h('input', { type: 'color', value: Settings.get('accent'), style: { width: '38px', height: '38px', border: 0, padding: 0, background: 'none' } }); custom.oninput = () => Settings.set('accent', custom.value);
          acc.append(custom);
          main.append(h('div', { class: 'small muted', style: { margin: '10px 0 6px' }, text: 'Accent colour' }), acc);
          sub('Taskbar');
          main.append(row(I.U.pin || I.U.apps, 'Taskbar apps', 'Choose which apps are pinned, and their order', h('button', { class: 'btn', text: 'Choose apps…', onclick: () => show('taskbarapps') })));
          const align = h('select', { class: 'select' }, h('option', { value: 'center', text: 'Center', selected: Settings.get('taskbarAlign') === 'center' }), h('option', { value: 'left', text: 'Left', selected: Settings.get('taskbarAlign') === 'left' }));
          align.onchange = () => Settings.set('taskbarAlign', align.value);
          main.append(row(I.U.apps, 'Taskbar alignment', '', align), row(I.U.chevD, 'Automatically hide the taskbar', 'It slides up when you point at the bottom of the screen', toggle(Settings.get('autohide'), v => Settings.set('autohide', v))),
            row(I.U.desktop, 'Show desktop icons', '', toggle(Settings.get('desktopIcons'), v => Settings.set('desktopIcons', v))));
          if (main.innerHTML) $$('.pgtitle', main).slice(1).forEach(e => e.remove());
        },
        async apps() {
          title('Apps');
          main.append(row(I.A.store(), 'Install an HTML app', 'Add any single-file .html app (like TriVault, TriPet, Trimangeepedia) as a real app', h('button', { class: 'btn primary', text: 'Open TrimangeesStore', onclick: () => Apps.open('store') })));
          sub('Installed apps');
          const list = await API.readJSON('/Apps/apps.json', []);
          if (!list.length) main.append(h('div', { class: 'muted', style: { padding: '8px 2px' }, text: 'No extra apps yet.' }));
          for (const a of list) main.append(row(a.iconData ? `<img src="${a.iconData}" style="width:24px;height:24px">` : I.A.htmlapp(), a.name, `${a.file} · installed ${new Date(a.installed).toLocaleDateString()}`,
            h('div', { style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn', text: 'Open', onclick: () => Apps.open('x:' + a.file) }), h('button', { class: 'btn', text: 'Uninstall', onclick: async () => { if (await confirmBox('Uninstall ' + a.name + '?', 'The app file is moved to your Recycle Bin.', win.body, 'Uninstall')) { await TriStoreAPI.uninstall(a.file); P.apps(); main.innerHTML = ''; P.apps(); } } }))));
          sub('Built-in apps');
          for (const a of Apps.all().filter(a => !a.installed)) main.append(row(Apps.icon(a.id), a.name, '', h('button', { class: 'btn', text: 'Open', onclick: () => Apps.open(a.id) })));
          sub('Default apps');
          main.append(h('div', { class: 'card small', style: { padding: '14px 18px', lineHeight: 1.9 }, html: 'Pictures → Photos · Music & video → Media Player · Text & code → TriPad · .html & .pdf → Trimangees Browser · .triupdate → TriUpdate' }));
        },
        accounts() {
          title('Accounts');
          main.append(h('div', { class: 'card', style: { display: 'flex', alignItems: 'center', gap: '18px', padding: '20px', marginBottom: '18px' } }, h('div', { class: 'avatar', style: { '--c': Shell.user.color, width: '80px', height: '80px', fontSize: '32px' }, text: me()[0] }), h('div', {}, h('div', { style: { fontSize: '22px', fontWeight: 600 }, text: me() }), h('div', { class: 'muted', text: 'Your files: TRIMANGEES / TrimangeesOS-Max / Users / ' + me() }))));
          sub('Sign-in options');
          main.append(row(I.U.lock, 'Change PIN', 'Used on the sign-in screen', h('button', { class: 'btn', text: 'Change', onclick: async () => {
            const o = await Tri.dialog({ title: 'Current PIN', input: true, type: 'password', host: win.body }); if (o == null) return;
            const n = await Tri.dialog({ title: 'New PIN (4–8 digits)', input: true, type: 'password', host: win.body }); if (!n) return;
            const r = await API.setPin(me(), o, n); Notify.push({ title: r.ok ? 'PIN changed' : 'PIN not changed', body: r.error || '' }); } })));
          main.append(row(I.U.lock, 'Lock now', 'Win + L', h('button', { class: 'btn', text: 'Lock', onclick: () => Shell.lock() })), row(I.U.signout, 'Sign out', 'Closes all your apps', h('button', { class: 'btn', text: 'Sign out', onclick: () => Shell.signOut() })));
          sub('Other people on this PC');
          API.accounts().then(list => list.filter(a => a.name !== me()).forEach(a => main.append(row(`<div class="avatar" style="--c:${a.color};width:32px;height:32px">${a.name[0]}</div>`, a.name, a.hasPin ? 'Has a PIN' : 'Will create a PIN on first sign-in'))));
        },
        time() {
          title('Time & language');
          main.append(h('div', { class: 'card', style: { padding: '20px', marginBottom: '18px' } }, h('div', { style: { fontSize: '40px', fontWeight: 600 }, text: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }), h('div', { class: 'muted', text: new Date().toLocaleDateString([], { dateStyle: 'full' }) + ' · ' + Intl.DateTimeFormat().resolvedOptions().timeZone })));
          main.append(row(I.U.clockU, '24-hour clock', '', toggle(Settings.get('clock24'), v => Settings.set('clock24', v))), row(I.U.timer, 'Show seconds in the taskbar clock', '', toggle(Settings.get('showSeconds'), v => Settings.set('showSeconds', v))));
          sub('Weather location');
          const c = Settings.get('city'); const inp = h('input', { class: 'input', value: c.name, style: { width: '240px' } });
          main.append(row(I.U.globe, 'City for weather', `Now: ${c.name} (${c.lat.toFixed(2)}, ${c.lon.toFixed(2)})`, h('div', { style: { display: 'flex', gap: '6px' } }, inp, h('button', { class: 'btn', text: 'Set', onclick: async () => {
            try { const r = await (await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(inp.value))).json(); const g = r.results && r.results[0]; if (!g) return Notify.push({ title: 'Place not found' }); Settings.set('city', { name: `${g.name}${g.admin1 ? ', ' + g.admin1 : ''}`, lat: g.latitude, lon: g.longitude }); TriWeather.load(); P.time(); main.innerHTML = ''; P.time(); } catch { Notify.push({ title: 'Needs internet' }); } } }))));
        },
        async network() {
          title('Network & internet');
          const n = await API.net().catch(() => ({ connected: navigator.onLine, interfaces: [] }));
          main.append(h('div', { class: 'card', style: { display: 'flex', alignItems: 'center', gap: '16px', padding: '20px', marginBottom: '18px' }, html: `<div style="width:44px">${n.connected ? I.U.ethernet : I.U.nonet}</div>` }, h('div', {}, h('div', { style: { fontSize: '20px', fontWeight: 600 }, text: n.connected && navigator.onLine ? 'Connected' : 'Not connected' }), h('div', { class: 'muted', text: Shell.status.host === 'exe' ? 'TrimangeesOS Max uses your PC\'s internet connection.' : 'VirtualBox shares your PC\'s internet with TrimangeesOS Max (NAT).' }))));
          for (const i of n.interfaces) main.append(row(I.U.ethernet, i.name, 'IPv4 ' + i.ip));
        },
        async storage() {
          title('Storage');
          main.append(h('button', { class: 'btn primary', style: { marginBottom: '14px' }, html: I.U.usb + 'Open the pendrive meter (space, speed test, repair)', onclick: () => Shell.toggleFly('drivefly') }));
          const s = Shell.status.drive;
          main.append(h('div', { class: 'card', style: { padding: '20px', marginBottom: '18px' } }, h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px' }, html: `<div style="width:44px">${I.A.drive()}</div>` }, h('div', { style: { flex: 1 } }, h('b', { text: 'TRIMANGEES pendrive' }), h('div', { class: 'small muted', text: s.source || '' }))),
            s.total ? h('div', { class: 'bar', style: { margin: '14px 0 6px', height: '10px' } }, h('i', { style: { width: Math.round((1 - s.free / s.total) * 100) + '%' } })) : null,
            s.total ? h('div', { class: 'small muted', text: `${fmtSize(s.total - s.free)} used · ${fmtSize(s.free)} free of ${fmtSize(s.total)}` }) : null));
          sub('Where things are kept');
          main.append(h('div', { class: 'card small', style: { padding: '14px 18px', lineHeight: 1.9, fontFamily: 'monospace' }, html: 'TrimangeesOS-Max/<br>&nbsp; Users/&lt;name&gt;/  ← your Desktop, Documents, Pictures…<br>&nbsp; Apps/             ← installed HTML apps<br>&nbsp; Updates/          ← drop .triupdate files here<br>&nbsp; System/           ← installed TriUpdate (the OS itself)<br>&nbsp; RecycleBin/' }));
          sub('Your folders');
          for (const f of ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos']) {
            const p = `/Users/${me()}/${f}`; const r = row(I.U.doc, f, 'Counting…', null, () => Apps.open('explorer', { path: p })); main.append(r);
            API.list(p).then(l => r.querySelector('small').textContent = `${l.length} items · ${fmtSize(l.reduce((s, x) => s + x.size, 0))}`).catch(() => {});
          }
        },
        update() { Apps.open('update'); show('about'); },
        async about() {
          title('About');
          main.append(h('div', { class: 'card', style: { padding: '26px', display: 'flex', gap: '24px', alignItems: 'center', marginBottom: '18px', background: 'linear-gradient(135deg, color-mix(in srgb, var(--accent) 22%, transparent), transparent)' } },
            h('div', { html: I.A.logo(), style: { width: '84px', flex: 'none' } }), h('div', {}, h('div', { style: { fontSize: '26px', fontWeight: 700 }, text: 'TrimangeesOS Max' }), h('div', { class: 'muted', text: `Version ${Shell.status.version} "Alpenglow" · ${Shell.status.systemFrom}` }), h('div', { class: 'small muted', style: { marginTop: '6px' }, text: 'Made by Adithya · Part of the Trimangees universe' }))));
          const s = await API.sys().catch(() => null);
          if (s) [['Device name', Shell.status.hostname], ['Processor', `${s.cpuModel || 'Virtual CPU'} (${s.cpus} cores)`], ['Memory', fmtSize(s.mem.total)], ['Kernel', `Linux ${s.kernel} (${s.arch})`], ['Storage', Shell.status.drive.source || '—'], ['Mode', API.demo ? 'Demo (web preview)' : Shell.status.host === 'exe' ? 'Windows app (TrimangeesOS-Max.exe)' : 'Running in VirtualBox']].forEach(([k, v]) => main.append(row('', k, '', h('span', { class: 'muted', text: v }))));
          main.append(row(I.U.refresh, 'TriUpdate', 'Check for and install updates', null, () => Apps.open('update')));
          main.append(row(I.A.help(), 'Tips & shortcuts', '', null, () => Apps.open('help')));
        }
      };
      for (const [id, , , fn] of (window.TriSettingsPages || [])) P[id] = () => fn({ main, title: t => title(t), sub: t => sub(t), row, toggle, win, refresh: () => show(id) });
      show(page);
    }
  });

  // ============================ TRITERMINAL ============================
  Apps.register('terminal', {
    name: 'TriTerminal', keywords: 'terminal console command bash shell cmd', icon: () => I.A.terminal(), width: 860, height: 520, contentBg: false,
    launch(win, args) {
      win.body.style.background = '#0c0f17';
      let cwd = args.cwd ? null : null; const hist = []; let hi = 0;
      const out = h('div', { style: { flex: 1, overflowY: 'auto', padding: '12px 16px', font: '13px/1.5 "Cascadia Code","JetBrains Mono",Consolas,monospace', color: '#d7dcea', whiteSpace: 'pre-wrap', wordBreak: 'break-all', userSelect: 'text' } });
      const promptEl = h('span', { style: { color: '#5cf2a8' } });
      const inp = h('input', { spellcheck: false, style: { flex: 1, background: 'transparent', border: 0, outline: 'none', color: '#fff', font: 'inherit' } });
      const line = h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, promptEl, inp);
      out.append(line); win.body.append(out);
      const rootLabel = Shell.status.drive.root || '';
      const realStart = API.demo ? (args.cwd || '/') : (args.cwd ? (rootLabel + args.cwd) : rootLabel);
      cwd = realStart;
      const short = p => { if (API.demo) return p; return p.startsWith(rootLabel) ? 'TRIMANGEES' + (p.slice(rootLabel.length) || '/') : p; };
      const setPrompt = () => promptEl.innerHTML = `<span style="color:#ff9b5c">tri@trimangees</span>:<span style="color:#6ab8ff">${esc(short(cwd))}</span>$`;
      const print = (t, color) => { const s = h('span', { text: t }); if (color) s.style.color = color; out.insertBefore(s, line); out.scrollTop = out.scrollHeight; };
      print(`TrimangeesOS Max TriTerminal — ${API.demo ? 'demo mode (type help)' : 'bash on Linux. Your pendrive is the starting folder.'}\nTip: "cls" or "clear" clears the screen. Programs that need a full-screen terminal (nano, top) aren't supported here.\n\n`, '#8a93ab');
      setPrompt();
      async function runCmd(c) {
        print(promptEl.textContent + ' ' + c + '\n', '#fff');
        if (!c.trim()) return;
        hist.push(c); hi = hist.length;
        if (c.trim() === 'clear' || c.trim() === 'cls') { while (out.firstChild !== line) out.firstChild.remove(); return; }
        if (c.trim() === 'exit') return WM.close(win);
        inp.disabled = true; line.style.opacity = .5;
        try { const r = await API.term(c, cwd); if (r.out) print(r.out.replace(/\x1b\[[0-9;]*m/g, ''), r.code ? '#ff8a8a' : null); cwd = r.cwd || cwd; }
        catch (e) { print(e.message + '\n', '#ff8a8a'); }
        inp.disabled = false; line.style.opacity = 1; setPrompt(); inp.focus(); Bus.emit('fs:changed');
      }
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { const c = inp.value; inp.value = ''; runCmd(c); }
        if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) inp.value = hist[--hi]; }
        if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length - 1) inp.value = hist[++hi]; else { hi = hist.length; inp.value = ''; } }
        if (e.ctrlKey && e.key === 'l') { e.preventDefault(); runCmd('clear'); }
      });
      out.addEventListener('mouseup', () => { if (!getSelection().toString()) inp.focus(); });
      setTimeout(() => inp.focus(), 100);
    }
  });

  // ============================ TASK MANAGER ============================
  Apps.register('taskmgr', {
    name: 'Task Manager', keywords: 'task manager processes performance cpu memory', icon: () => I.A.taskmgr(), width: 820, height: 560, single: true,
    launch(win) {
      let tab = 'proc'; const cpuHist = Array(60).fill(0), memHist = Array(60).fill(0);
      const nav = h('div', { class: 'sidenav', style: { width: '190px' } });
      const main = h('div', { style: { flex: 1, overflowY: 'auto', padding: '16px 22px' } });
      win.body.append(h('div', { class: 'split' }, nav, main));
      [['proc', 'Processes', I.U.apps], ['perf', 'Performance', I.U.cpu], ['startup', 'Desktops', I.U.taskview]].forEach(([id, n, ic]) => { const e = h('div', { class: 'navi', html: ic + n, onclick: () => { tab = id; draw(); } }); e.dataset.id = id; nav.append(e); });
      let sys = null;
      async function tick() { try { sys = await API.sys(); cpuHist.push(sys.cpu); cpuHist.shift(); memHist.push(Math.round((1 - sys.mem.free / sys.mem.total) * 100)); memHist.shift(); } catch {} if (win.el.isConnected) draw(); }
      const chart = (data, color) => { const w = 520, hh = 140; const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${hh - v / 100 * hh}`).join(' '); return `<svg viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none" style="width:100%;height:150px;border:1px solid var(--border);border-radius:6px;background:var(--panel-2)"><polygon points="0,${hh} ${pts} ${w},${hh}" fill="${color}" opacity=".18"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`; };
      function draw() {
        $$('.navi', nav).forEach(n => n.classList.toggle('on', n.dataset.id === tab)); main.innerHTML = '';
        if (tab === 'proc') {
          main.append(h('h2', { class: 'pgtitle', style: { fontSize: '22px' }, text: 'Processes' }));
          const t = h('table', { class: 'filelist' }, h('tr', {}, ['Name', 'Desktop', 'Status', ''].map(c => h('th', { text: c }))));
          WM.wins.forEach(w => t.append(h('tr', { class: 'frow' }, h('td', { html: w.icon + `<span>${esc(w.title)}</span>` }), h('td', { class: 'muted', text: 'Desktop ' + (w.desk + 1) }), h('td', { class: 'muted', text: w.state === 'min' ? 'Minimized' : w === WM.active ? 'Active' : 'Running' }),
            h('td', {}, h('button', { class: 'btn', text: 'End task', onclick: () => { w.onclose = null; WM.close(w); draw(); } })))));
          t.append(h('tr', { class: 'frow' }, h('td', { html: I.A.logo() + '<span>TrimangeesOS Max shell</span>' }), h('td', { class: 'muted', text: 'All' }), h('td', { class: 'muted', text: 'System' }), h('td')));
          main.append(t);
          if (sys) main.append(h('div', { class: 'muted small', style: { marginTop: '14px' }, text: `CPU ${sys.cpu}%  ·  Memory ${fmtSize(sys.mem.total - sys.mem.free)} / ${fmtSize(sys.mem.total)}` }));
        } else if (tab === 'perf') {
          main.append(h('h2', { class: 'pgtitle', style: { fontSize: '22px' }, text: 'Performance' }));
          if (!sys) return main.append(h('div', { class: 'muted', text: 'Collecting…' }));
          main.append(h('div', { style: { display: 'flex', justifyContent: 'space-between' } }, h('b', { text: 'CPU' }), h('span', { class: 'muted', text: `${sys.cpuModel || ''} · ${sys.cpus} cores` })), h('div', { html: chart(cpuHist, '#3d9bff') }), h('div', { class: 'small', style: { margin: '4px 0 18px' }, text: `Utilization ${sys.cpu}%  ·  Up time ${Math.floor(sys.uptime / 3600)}:${String(Math.floor(sys.uptime % 3600 / 60)).padStart(2, '0')}` }));
          main.append(h('div', { style: { display: 'flex', justifyContent: 'space-between' } }, h('b', { text: 'Memory' }), h('span', { class: 'muted', text: fmtSize(sys.mem.total) })), h('div', { html: chart(memHist, '#9b6bff') }), h('div', { class: 'small', style: { margin: '4px 0 18px' }, text: `In use ${fmtSize(sys.mem.total - sys.mem.free)}  ·  Available ${fmtSize(sys.mem.free)}` }));
          if (sys.disk) main.append(h('b', { text: 'Pendrive' }), h('div', { class: 'bar', style: { height: '10px', margin: '8px 0' } }, h('i', { style: { width: Math.round((1 - sys.disk.free / sys.disk.total) * 100) + '%' } })), h('div', { class: 'small', text: `${fmtSize(sys.disk.free)} free of ${fmtSize(sys.disk.total)}` }));
        } else {
          main.append(h('h2', { class: 'pgtitle', style: { fontSize: '22px' }, text: 'Virtual desktops' }));
          for (let i = 0; i < WM.desks; i++) main.append(row(I.U.taskview, 'Desktop ' + (i + 1) + (i === WM.desk ? ' (current)' : ''), WM.wins.filter(w => w.desk === i).length + ' windows', h('button', { class: 'btn', text: 'Switch', onclick: () => WM.switchDesk(i) })));
          main.append(h('button', { class: 'btn', style: { marginTop: '8px' }, html: I.U.plus + 'New desktop', onclick: () => { WM.addDesk(); draw(); } }));
        }
      }
      const t = setInterval(tick, 1500); win.onclose = () => clearInterval(t); tick(); draw();
      const off = Bus.on('wins', () => tab === 'proc' && win.el.isConnected && draw()); const oc = win.onclose; win.onclose = () => { oc(); off(); };
    }
  });

  // ============================ TRIUPDATE ============================
  Apps.register('update', {
    name: 'TriUpdate', keywords: 'update upgrade triupdate version rollback', icon: () => I.A.update(), width: 760, height: 620, single: true,
    launch(win, args) {
      const main = h('div', { style: { flex: 1, overflowY: 'auto', padding: '26px 34px' } }); win.body.append(main);
      win.onargs = a => { if (a.file) installFile(a.file); if (a.blob) installBlob(a.blob, a.name); };
      async function draw() {
        main.innerHTML = '';
        const info = await API.updInfo().catch(e => ({ error: e.message }));
        main.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '22px' } }, h('div', { html: I.A.update(), style: { width: '64px' } }),
          h('div', { style: { flex: 1 } }, h('div', { style: { fontSize: '24px', fontWeight: 600 }, text: 'TriUpdate' }), h('div', { class: 'muted', text: `TrimangeesOS Max ${info.version || '?'} · running the ${info.from || ''} system` }))));
        if (info.safeMode) main.append(h('div', { class: 'card', style: { padding: '14px 18px', marginBottom: '14px', borderColor: '#c4372b' }, html: `<b>Safe mode</b><div class="small muted">The installed update didn't start, so the built-in version is running. Roll back or install another update.</div>` }));
        const status = h('div', { class: 'card', style: { padding: '18px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '14px' } }, h('div', { style: { flex: 1 } }, h('b', { text: 'Check for updates online' }), h('div', { class: 'small muted', text: 'Press Check now to look on GitHub (Adithya-Jayaraman/TrimangeesOS) for a newer version' })),
          h('button', { class: 'btn primary', text: 'Check now', onclick: check }));
        main.append(status);
        main.append(h('div', { class: 'card', style: { padding: '18px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '14px' } }, h('div', { style: { flex: 1 } }, h('b', { text: 'Install from a .triupdate file' }), h('div', { class: 'small muted', text: 'From the pendrive\'s Updates folder, or from the computer you\'re using' })),
          h('button', { class: 'btn', text: 'From pendrive', onclick: async () => { const p = await filePicker({ title: 'Choose a .triupdate', host: win.body, start: '/Updates', filter: ['triupdate'] }); if (p) installFile(p); } }),
          h('button', { class: 'btn', text: 'From PC', onclick: () => { const f = h('input', { type: 'file', accept: '.triupdate', style: { display: 'none' } }); f.onchange = () => f.files[0] && installBlob(f.files[0], f.files[0].name); document.body.append(f); f.click(); } })));
        const drop = h('div', { style: { border: '2px dashed var(--border-2)', borderRadius: '10px', padding: '22px', textAlign: 'center', marginBottom: '14px' }, html: '<b>Drop a .triupdate file here</b><div class="small muted">Your files, apps and settings are never touched — only the system is replaced.</div>' });
        drop.addEventListener('dragover', e => { e.preventDefault(); drop.style.borderColor = 'var(--accent)'; }); drop.addEventListener('dragleave', () => drop.style.borderColor = '');
        drop.addEventListener('drop', e => { e.preventDefault(); drop.style.borderColor = ''; const f = e.dataTransfer.files[0]; if (f) installBlob(f, f.name); else { const p = e.dataTransfer.getData('text/tri-path'); if (p) installFile(p); } });
        main.append(drop);
        if (info.pending && info.pending.length) { main.append(h('div', { class: 'subt', text: 'Waiting in the Updates folder' })); info.pending.forEach(f => main.append(row(I.F.update(), f, '', h('button', { class: 'btn primary', text: 'Install', onclick: () => installFile('/Updates/' + f, true) })))); }
        main.append(h('div', { class: 'subt', text: 'Recovery' }));
        main.append(row(I.U.undo, 'Roll back', info.canRollback ? 'Go back to the previous version' : 'No previous version saved yet', h('button', { class: 'btn', text: 'Roll back', disabled: !info.canRollback, onclick: async () => { if (await confirmBox('Roll back?', 'TrimangeesOS Max will restart on the previous version. Your files stay safe.', win.body, 'Roll back')) { await API.updRollback(); restarting(); } } })));
        main.append(row(I.U.home, 'Use the built-in version', 'Ignore installed updates and start the version from the ISO', h('button', { class: 'btn', text: 'Reset system', onclick: async () => { if (await confirmBox('Use the built-in version?', 'The installed update is kept as the rollback copy. Your files stay safe.', win.body, 'Reset')) { await API.updFactory(); restarting(); } } })));
        if (info.history && info.history.length) { main.append(h('div', { class: 'subt', text: 'Update history' })); info.history.forEach(u => main.append(row(I.U.check, `Updated to ${u.version}`, `${new Date(u.date).toLocaleString()} · from ${u.from}${u.notes ? ' · ' + u.notes : ''}`))); }
        async function check() {
          status.lastChild.disabled = true; status.firstChild.lastChild.textContent = 'Checking…';
          try {
            const r = await API.updCheck();
            if (!r.ok) throw new Error(r.error);
            if (!r.latest) status.firstChild.lastChild.textContent = 'No .triupdate releases found yet.';
            else if (!r.newer) status.firstChild.lastChild.textContent = `You're up to date (latest is ${r.latest}).`;
            else { status.firstChild.lastChild.textContent = `Version ${r.latest} is available!`; status.lastChild.remove(); status.append(h('button', { class: 'btn primary', text: 'Download & install', onclick: async e => { e.target.disabled = true; e.target.textContent = 'Downloading…'; const d = await API.updDownload(r.url, r.name); if (!d.ok) { Notify.push({ title: 'Download failed', body: d.error }); return draw(); } installFile(d.path, true); } })); }
          } catch (e) { status.firstChild.lastChild.textContent = 'Could not check: ' + e.message; }
          status.lastChild.disabled = false;
        }
      }
      draw = Tri.serial(draw);
      function busy(text) { main.innerHTML = ''; main.append(h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '22px', paddingTop: '120px' } }, h('div', { class: 'spinner', html: '<i></i><i></i><i></i><i></i><i></i>' }), h('div', { style: { fontSize: '18px' }, text }), h('div', { class: 'muted small', text: 'Please don\'t unplug the pendrive.' }))); }
      function restarting() {
        busy('Restarting TrimangeesOS Max…');
        const wait = async () => { try { const r = await fetch('/api/status', { cache: 'no-store' }); if (r.ok) return location.reload(); } catch {} setTimeout(wait, 800); };
        setTimeout(wait, 2000);
      }
      async function finish(r) {
        if (!r || r.ok === false) { Notify.push({ app: 'TriUpdate', icon: I.A.update(), title: 'Update failed', body: (r && r.error) || 'Unknown error' }); return draw(); }
        await API.writeJSON(Settings.file(), Settings.data).catch(() => {});
        busy(`Installed ${r.version}. Restarting…`); restarting();
      }
      async function installFile(p, remove) {
        if (API.demo) return Notify.push({ title: 'TriUpdate', body: 'Updates install inside the VirtualBox VM, not in the web preview.' });
        if (!(await confirmBox('Install this update?', `<b>${esc(baseName(p))}</b><br>TrimangeesOS Max will restart. Your files, apps and settings stay exactly as they are.`, win.body, 'Install & restart'))) return;
        busy('Installing update…'); finish(await API.updApplyFile(p, remove).catch(e => ({ ok: false, error: e.message })));
      }
      async function installBlob(b, name) {
        if (API.demo) return Notify.push({ title: 'TriUpdate', body: 'Updates install inside the VirtualBox VM, not in the web preview.' });
        if (!(await confirmBox('Install this update?', `<b>${esc(name)}</b><br>TrimangeesOS Max will restart. Your files stay safe.`, win.body, 'Install & restart'))) return;
        busy('Installing update…'); finish(await API.updUpload(b).catch(e => ({ ok: false, error: e.message })));
      }
      draw(); if (args.file) installFile(args.file); if (args.blob) installBlob(args.blob, args.name);
    }
  });

  // ============================ TRISTORE ============================
  window.TriStoreAPI = {
    async install(name, file, html, iconData, extra = {}) {
      const safe = file.replace(/[^\w.\- ]/g, '_');
      await API.write('/Apps/' + safe, html);
      const list = await API.readJSON('/Apps/apps.json', []);
      const i = list.findIndex(a => a.file === safe); const rec = { name, file: safe, installed: Date.now(), iconData: iconData || null, ...extra };
      if (i > -1) list[i] = { ...list[i], ...rec }; else list.push(rec);
      await API.writeJSON('/Apps/apps.json', list); await Apps.loadInstalled(); return safe;
    },
    async uninstall(file) {
      const list = (await API.readJSON('/Apps/apps.json', [])).filter(a => a.file !== file);
      await API.writeJSON('/Apps/apps.json', list); await API.trash('/Apps/' + file, me()).catch(() => {}); await Apps.loadInstalled();
    }
  };
  window.TriStoreUtil = {
    nameFromHtml: (html, file) => { const m = /<title>([^<]{1,60})<\/title>/i.exec(html); return (m ? m[1].trim() : '') || file.replace(/\.html?$/i, ''); },
    iconFromHtml: html => { const m = /<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]*href=["'](data:image[^"']+)["']/i.exec(html); return m ? m[1] : null; }
  };

  // ============================ TIPS / HELP ============================
  Apps.register('help', {
    name: 'Tips', keywords: 'help tips shortcuts keyboard guide', icon: () => I.A.help(), width: 720, height: 620,
    launch(win) {
      const keys = [['Win', 'Open Start'], ['Win + E', 'Files'], ['Win + I', 'Settings'], ['Win + L', 'Lock'], ['Win + D', 'Show desktop'], ['Win + Tab', 'Task View & desktops'], ['Win + ← → ↑ ↓', 'Snap windows'], ['Win + 1…9', 'Open pinned taskbar app'],
        ['Win + A', 'Quick settings'], ['Win + N', 'Notifications & calendar'], ['Win + W', 'Widgets'], ['Win + S', 'Search'], ['Win + R', 'TriTerminal'], ['Win + V', 'TriKeep notes'], ['Win + Shift + S', 'Snip the screen'], ['Win + Ctrl + D / ← →', 'New / switch desktop'],
        ['Alt + Tab', 'Switch windows'], ['Alt + F4', 'Close window'], ['Ctrl + Shift + Esc', 'Task Manager'], ['Ctrl + Shift + Space', 'Start (if the Win key is taken by your PC)']];
      const m = h('div', { style: { flex: 1, overflowY: 'auto', padding: '26px 32px' } }, h('h1', { class: 'pgtitle', text: 'Tips & shortcuts' }),
        h('div', { class: 'card', style: { padding: '16px 18px', marginBottom: '18px', lineHeight: 1.7 }, html: '<b>Snap layouts:</b> point at a window\'s maximize button, or drag a window to a screen edge or corner.<br><b>Your files</b> are on the TRIMANGEES pendrive — open them from Windows too.<br><b>Install apps</b> from TrimangeesStore. <b>Update</b> by dropping a .triupdate into TriUpdate or the pendrive\'s Updates folder.' }),
        h('table', { class: 'filelist' }, keys.map(([k, v]) => h('tr', { class: 'frow' }, h('td', {}, h('b', { text: k })), h('td', { class: 'muted', text: v })))));
      win.body.append(m);
    }
  });
})();
