// TrimangeesOS Max 2.7.5 — TriVault (encrypted folders), Family & focus, Themes (theme packs, icon packs, cursors, sounds,
// fonts, dynamic wallpapers, lock-screen slideshow) and more accessibility (colour filters, Narrator, focus highlight…).
(function () {
  const { $, $$, h, esc, fmtSize, ext, joinPath, parentPath, baseName, Settings, Bus, Notify, menu, WM, Apps, openFile, confirmBox, dialog, promptBox } = Tri;
  const I = Icons; const me = () => Settings.user;
  const css = h('style', { text: `
  .vault-row { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--border); border-radius: 10px; margin-bottom: 8px; background: var(--panel-2); } .vault-row .grow { flex: 1; } .vault-row b { display: block; }
  .theme-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 10px; margin: 8px 0 16px; }
  .theme-card { border-radius: 12px; overflow: hidden; border: 2px solid transparent; cursor: default; background: var(--panel-2); } .theme-card.on { border-color: var(--accent); } .theme-card .pv { height: 84px; background-size: cover; background-position: center; position: relative; } .theme-card .pv i { position: absolute; left: 10px; bottom: 10px; width: 40px; height: 8px; border-radius: 4px; } .theme-card span { display: block; padding: 7px 10px; font-size: 12.5px; }
  .pick-row { display: flex; gap: 8px; flex-wrap: wrap; margin: 6px 0 14px; } .pick-row button { height: 34px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--border-2); background: var(--panel-2); color: var(--text); font: inherit; font-size: 12.5px; display: flex; gap: 8px; align-items: center; } .pick-row button.on { border-color: var(--accent); background: var(--accent-soft); }
  .pick-row button svg { width: 20px; height: 20px; }
  body.ip-round .tbtn.app > svg, body.ip-round .pin-app > svg, body.ip-round .allapps .row > svg, body.ip-round .dicon .ic svg:not(.fileic), body.ip-round .window .ticon svg { clip-path: circle(44% at 50% 50%); }
  body.ip-squircle .tbtn.app > svg, body.ip-squircle .pin-app > svg, body.ip-squircle .allapps .row > svg, body.ip-squircle .window .ticon svg { clip-path: inset(8% round 32%); }
  body.ip-mono .tbtn.app > svg, body.ip-mono .pin-app > svg, body.ip-mono .allapps .row > svg, body.ip-mono .dicon .ic, body.ip-mono .window .ticon svg { filter: grayscale(1) contrast(1.1); }
  body.ip-neon .tbtn.app > svg, body.ip-neon .pin-app > svg, body.ip-neon .allapps .row > svg, body.ip-neon .window .ticon svg { filter: saturate(1.8) drop-shadow(0 0 4px var(--accent)); }
  body.ip-pastel .tbtn.app > svg, body.ip-pastel .pin-app > svg, body.ip-pastel .allapps .row > svg, body.ip-pastel .window .ticon svg { filter: saturate(.55) brightness(1.15); }
  body.a11y-focus *:focus-visible { outline: 3px solid #ffd43b !important; outline-offset: 2px !important; }
  body.a11y-spacing { letter-spacing: .06em; word-spacing: .14em; line-height: 1.6; }
  #tri-flash { position: fixed; inset: 0; z-index: 2147483600; pointer-events: none; background: #fff; opacity: 0; transition: opacity .15s; }
  .fam-time { display: flex; gap: 6px; align-items: center; }
  #tri-timesup { position: fixed; inset: 0; z-index: 2147483000; background: rgba(8,10,18,.92); backdrop-filter: blur(20px); color: #fff; display: grid; place-items: center; text-align: center; }
  #tri-timesup h2 { font-size: 30px; margin: 0 0 8px; } #tri-timesup p { opacity: .8; max-width: 420px; }
  ` }); document.head.append(css);
  const P = window.TriSettingsPages = window.TriSettingsPages || [];

  // ============================================================ TriVault: encrypted folders (81)
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = a => { let s = ''; a = new Uint8Array(a); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function keyFrom(pw, salt) { const k = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function encB(key, data) { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)); const o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return o; }
  async function decB(key, data) { data = new Uint8Array(data); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12))); }
  async function walkFiles(dir, base = '') { const out = []; for (const it of await API.list(dir).catch(() => [])) { if (it.name === '.trivault') continue; const rel = base + it.name; if (it.dir) out.push(...await walkFiles(joinPath(dir, it.name), rel + '/')); else out.push({ rel, size: it.size }); } return out; }
  const Vault = window.TriVault = {
    list: () => Settings.get('vaults') || [],
    async info(dir) { return API.readJSON(dir + '/.trivault', null); },
    async lock(dir, pw, hint, prog) {
      const files = await walkFiles(dir); if (files.some(f => f.rel.endsWith('.trienc'))) throw new Error('This folder has locked files already.');
      const salt = crypto.getRandomValues(new Uint8Array(16)); const key = await keyFrom(pw, salt);
      const map = {}; let i = 0;
      for (const f of files) { prog && prog(++i, files.length, f.rel); if (f.size > 300e6) continue; const data = new Uint8Array(await (await fetch(API.url(joinPath(dir, f.rel)))).arrayBuffer()); const id = crypto.randomUUID().slice(0, 18) + '.trienc'; await API.write(joinPath(dir, id), new Blob([await encB(key, data)])); map[id] = f.rel; await API.del(joinPath(dir, f.rel)); }
      // empty sub-folders left behind
      for (const it of await API.list(dir)) if (it.dir) await API.del(joinPath(dir, it.name)).catch(() => {});
      const meta = { v: 1, salt: b64(salt), hint: hint || '', check: b64(await encB(key, te.encode('trimangees-vault-ok'))), names: b64(await encB(key, te.encode(JSON.stringify(map)))), locked: Date.now() };
      await API.writeJSON(dir + '/.trivault', meta);
      const l = Vault.list().filter(x => x !== dir); Settings.set('vaults', [...l, dir]); Bus.emit('fs:changed', dir);
    },
    async unlock(dir, pw, prog) {
      const meta = await Vault.info(dir); if (!meta) throw new Error('Not a locked folder.');
      const key = await keyFrom(pw, unb64(meta.salt));
      try { if (td.decode(await decB(key, unb64(meta.check))) !== 'trimangees-vault-ok') throw 0; } catch { throw new Error('Wrong password.'); }
      const map = JSON.parse(td.decode(await decB(key, unb64(meta.names)))); const ids = Object.keys(map); let i = 0;
      for (const id of ids) { prog && prog(++i, ids.length, map[id]); const enc = await (await fetch(API.url(joinPath(dir, id)))).arrayBuffer(); const p = joinPath(dir, map[id]); if (map[id].includes('/')) await API.mkdir(parentPath(p)).catch(() => {}); await API.write(p, new Blob([await decB(key, enc)])); await API.del(joinPath(dir, id)); }
      await API.del(dir + '/.trivault'); Bus.emit('fs:changed', dir);
    }
  };
  Apps.register('vault', { name: 'TriVault', keywords: 'encrypt lock folder password private secret vault security', icon: () => TriTileIcon('#3e63dd', '#1c2452', '🔐'), width: 640, height: 540, single: true,
    launch(win) {
      const body = h('div', { style: { flex: 1, overflow: 'auto', padding: '20px 24px' } }); win.body.append(body);
      const progBox = () => { const b = h('div', { class: 'muted small' }); return [b, (i, n, f) => b.textContent = `${i} of ${n} · ${f}`]; };
      async function draw() {
        body.innerHTML = '';
        body.append(h('h2', { style: { margin: '0 0 6px' }, text: 'TriVault' }), h('div', { class: 'muted small', style: { marginBottom: '14px' }, text: 'Lock a folder with a password. Every file inside is encrypted (AES-256) — without the password nobody can open them, not even from Windows. There is no way to get them back if you forget it, so pick one you remember.' }));
        const vs = Vault.list(); const live = [];
        for (const d of vs) { const m = await Vault.info(d); live.push(d);
          body.append(h('div', { class: 'vault-row' }, h('span', { style: { fontSize: '22px' }, text: m ? '🔒' : '📂' }), h('div', { class: 'grow' }, h('b', { text: baseName(d) }), h('span', { class: 'small muted', text: d + (m ? ' · locked' + (m.hint ? ' · hint: ' + m.hint : '') : ' · unlocked') })),
            m ? h('button', { class: 'btn primary', text: 'Unlock', onclick: async () => { const pw = await promptBox('Password for ' + baseName(d), '', win.body); if (!pw) return; const [pb, prog] = progBox(); body.append(pb); try { await Vault.unlock(d, pw, prog); Notify.push({ app: 'TriVault', title: baseName(d) + ' is unlocked', body: 'Lock it again when you are done.', actions: [{ label: 'Open', run: () => Apps.open('explorer', { path: d }) }] }); } catch (e) { Notify.push({ app: 'TriVault', title: 'Could not unlock', body: e.message }); } draw(); } })
              : h('button', { class: 'btn', text: 'Lock again', onclick: () => lockDlg(d) }),
            !m ? h('button', { class: 'iconbtn', html: I.U.x, title: 'Forget this folder', onclick: () => { Settings.set('vaults', vs.filter(x => x !== d)); draw(); } }) : null)); }
        body.append(h('button', { class: 'btn primary', style: { marginTop: '8px' }, text: 'Lock a folder…', onclick: async () => { const d = await Tri.filePicker({ mode: 'folder', host: win.body, title: 'Choose the folder to lock' }); if (d) lockDlg(d); } }));
      }
      async function lockDlg(d) {
        const a = h('input', { class: 'input', type: 'password', placeholder: 'Password' }), b = h('input', { class: 'input', type: 'password', placeholder: 'Type it again' }), hint = h('input', { class: 'input', placeholder: 'Hint (optional, shown on the lock)' });
        const body2 = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px', width: '340px' } }, h('div', { class: 'muted small', text: 'Lock ' + d }), a, b, hint);
        if (!(await dialog({ title: 'Lock folder', body: body2, host: win.body, buttons: [{ label: 'Lock', primary: true, value: true }, { label: 'Cancel', value: false }] }))) return;
        if (a.value.length < 4) return Notify.push({ title: 'Use at least 4 characters' }); if (a.value !== b.value) return Notify.push({ title: 'The two passwords are different' });
        const [pb, prog] = progBox(); body.append(pb);
        try { await Vault.lock(d, a.value, hint.value, prog); Notify.push({ app: 'TriVault', title: baseName(d) + ' is locked 🔒' }); } catch (e) { Notify.push({ app: 'TriVault', title: 'Could not lock', body: e.message }); }
        draw();
      }
      draw();
    } });

  // ============================================================ Family & focus (82)
  const famPin = () => Settings.get('familyPin');
  async function askPin(why) { if (!famPin()) return true; const p = await promptBox((why || 'Parent PIN') + ' — enter the family PIN', ''); if (p === famPin()) return true; if (p != null) Notify.push({ title: 'Wrong PIN' }); return false; }
  const today = () => new Date().toISOString().slice(0, 10);
  const usage = () => { const u = Settings.get('appUsage') || {}; return u.day === today() ? u : { day: today(), m: {} }; };
  const extra = {};   // app → extra minutes granted today
  const origOpen = Apps.open.bind(Apps);
  Apps.open = function (id, args = {}) {
    const f = Settings.get('family') || {};
    if (me() && f.on && id !== 'settings') {
      if ((f.blocked || []).includes(id)) { blockedMsg(id, 'This app is switched off in Family & focus.'); return null; }
      const lim = (f.limits || {})[id]; if (lim && (usage().m[id] || 0) >= lim + (extra[id] || 0)) { blockedMsg(id, `You have used it for ${lim} minutes today — that is the limit.`); return null; }
    }
    const fs = window.__focusSession; if (fs && (fs.block || []).includes(id)) { Notify.push({ app: 'Focus', title: 'Focus session', body: `${(Apps.get(id) || {}).name || id} is paused until the session ends (${Math.ceil((fs.end - Date.now()) / 60000)} min left).` }); return null; }
    return origOpen(id, args);
  };
  function blockedMsg(id, why) { Notify.push({ app: 'Family & focus', title: (Apps.get(id) || {}).name + ' is not available', body: why, actions: famPin() ? [{ label: 'Parent: 15 more minutes', run: async () => { if (await askPin('15 more minutes')) { extra[id] = (extra[id] || 0) + 15; origOpen(id); } } }] : [] }); }
  setInterval(() => {
    if (!me() || $('#lock')) return; const f = Settings.get('family') || {}; const u = usage(); const open = new Set(WM.wins.filter(w => w.state !== 'min' && w.desk === WM.desk).map(w => w.app));
    for (const a of open) u.m[a] = (u.m[a] || 0) + 1; Settings.set('appUsage', u);
    if (f.on) { for (const a of open) { const lim = (f.limits || {})[a]; if (!lim) continue; const left = lim + (extra[a] || 0) - u.m[a]; if (left === 5) Notify.push({ app: 'Family & focus', title: '5 minutes left', body: `on ${(Apps.get(a) || {}).name} today` }); if (left <= 0) { WM.wins.filter(w => w.app === a).forEach(w => WM.close(w)); blockedMsg(a, 'Time is up for today.'); } } bedtime(f); }
  }, 60000);
  function bedtime(f) {
    if (!f.bed || !f.bed.on) return; const [a, b] = [f.bed.from || '21:30', f.bed.to || '06:30'].map(s => s.split(':').map(Number)).map(([x, y]) => x * 60 + y); const d = new Date(), n = d.getHours() * 60 + d.getMinutes();
    const inBed = a <= b ? n >= a && n < b : n >= a || n < b; if (!inBed || window.__bedOk > Date.now() || $('#tri-timesup')) return;
    const ov = h('div', { id: 'tri-timesup' }, h('div', {}, h('div', { style: { fontSize: '60px' }, text: '🌙' }), h('h2', { text: 'It\'s bedtime' }), h('p', { text: `TrimangeesOS is resting until ${f.bed.to || '06:30'}. Your work is saved.` }),
      h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '16px' } }, h('button', { class: 'btn', text: 'Shut down', onclick: () => Shell.power ? Shell.power('shutdown') : null }), famPin() ? h('button', { class: 'btn', text: 'Parent: 30 more minutes', onclick: async () => { if (await askPin('30 more minutes')) { window.__bedOk = Date.now() + 30 * 60000; ov.remove(); } } }) : null)));
    document.body.append(ov);
  }
  P.push(['family', 'Family & focus', I.U.users, async ({ main, title, sub, row, toggle, refresh, win }) => {
    title('Family & focus');
    if (famPin() && !win._famOk) { main.append(h('div', { class: 'card', style: { padding: '16px' } }, h('b', { text: 'Protected with a family PIN' }), h('div', { style: { marginTop: '10px' } }, h('button', { class: 'btn primary', text: 'Enter PIN', onclick: async () => { if (await askPin()) { win._famOk = true; refresh(); } } })))); return; }
    const f = { limits: {}, blocked: [], bed: { on: false, from: '21:30', to: '06:30' }, ...(Settings.get('family') || {}) }; const save = () => Settings.set('family', f);
    main.append(h('h3', { style: { margin: '0 0 8px' }, text: 'Focus session' }));
    const fs = window.__focusSession;
    const mins = h('select', { class: 'select' }, [15, 25, 45, 60, 90].map(m => h('option', { value: m, text: m + ' minutes', selected: m === 25 })));
    main.append(row('🎯', fs ? `Focus session on — ${Math.ceil((fs.end - Date.now()) / 60000)} minutes left` : 'Start a focus session', 'Do Not Disturb turns on and the apps you choose below are paused', fs ? h('button', { class: 'btn', text: 'End now', onclick: () => { endFocus(); refresh(); } }) : h('div', { style: { display: 'flex', gap: '6px' } }, mins, h('button', { class: 'btn primary', text: 'Start', onclick: () => { startFocus(+mins.value, f.focusBlock || []); refresh(); } }))));
    const apps = Apps.all().filter(a => !['settings'].includes(a.id));
    const fb = new Set(f.focusBlock || ['stories', 'hail', 'climb', 'cloudquiz', 'chattrimangees']);
    main.append(h('div', { class: 'pick-row' }, apps.filter(a => ['stories', 'hail', 'climb', 'cloudquiz', 'chattrimangees', 'browser', 'chrome', 'media', 'photos', 'nightsky', 'cards'].includes(a.id)).map(a => h('button', { class: fb.has(a.id) ? 'on' : '', html: Apps.icon(a.id) + esc(a.name), onclick: e => { fb.has(a.id) ? fb.delete(a.id) : fb.add(a.id); e.currentTarget.classList.toggle('on'); f.focusBlock = [...fb]; save(); } }))));
    main.append(h('h3', { style: { margin: '20px 0 8px' }, text: 'Family rules' }));
    main.append(row(I.U.users, 'Use family rules on this account', 'Time limits, switched-off apps and bedtime', toggle(!!f.on, v => { f.on = v; save(); refresh(); })));
    if (!f.on) return;
    const u = usage();
    main.append(row('🔑', 'Family PIN', famPin() ? 'Set — needed to change these rules or give extra time' : 'Not set — anyone can change the rules', h('button', { class: 'btn', text: famPin() ? 'Change' : 'Set a PIN', onclick: async () => { const p = await promptBox('New family PIN (4+ digits)', ''); if (p && /^\d{4,}$/.test(p)) { Settings.set('familyPin', p); refresh(); } else if (p) Notify.push({ title: 'Use 4 or more digits' }); } })));
    main.append(row('🌙', 'Bedtime', 'TrimangeesOS stops between these times', h('div', { class: 'fam-time' }, (() => { const a = h('input', { type: 'time', class: 'input', value: f.bed.from }); a.onchange = () => { f.bed.from = a.value; save(); }; return a; })(), h('span', { text: 'to' }), (() => { const a = h('input', { type: 'time', class: 'input', value: f.bed.to }); a.onchange = () => { f.bed.to = a.value; save(); }; return a; })(), toggle(!!f.bed.on, v => { f.bed.on = v; save(); }))));
    main.append(h('h3', { style: { margin: '20px 0 8px' }, text: 'Apps' }));
    for (const a of apps) {
      const lim = h('select', { class: 'select' }, [[0, 'No limit'], [15, '15 min a day'], [30, '30 min'], [45, '45 min'], [60, '1 hour'], [90, '1½ hours'], [120, '2 hours'], [-1, 'Switched off']].map(([v, l]) => h('option', { value: v, text: l, selected: (f.blocked.includes(a.id) ? -1 : (f.limits[a.id] || 0)) === v })));
      lim.onchange = () => { const v = +lim.value; f.blocked = f.blocked.filter(x => x !== a.id); delete f.limits[a.id]; if (v === -1) f.blocked.push(a.id); else if (v) f.limits[a.id] = v; save(); };
      main.append(row(Apps.icon(a.id), a.name, (u.m[a.id] ? 'Today: ' + u.m[a.id] + ' min' : 'Not used today'), lim));
    }
  }]);
  let focusT = 0;
  function startFocus(m, block) { window.__focusSession = { end: Date.now() + m * 60000, block }; Settings.set('focus', true); WM.wins.filter(w => block.includes(w.app)).forEach(w => WM.minimize(w)); Notify.push({ app: 'Focus', title: 'Focus session started', body: m + ' minutes. You can do it! 💪', silent: true }); clearTimeout(focusT); focusT = setTimeout(endFocus, m * 60000); }
  function endFocus() { if (!window.__focusSession) return; window.__focusSession = null; Settings.set('focus', false); Tri.sound && Tri.sound('notify'); Notify.push({ app: 'Focus', title: 'Focus session done 🎉', body: 'Time for a break.' }); }
  window.TriFocusSession = { start: startFocus, end: endFocus };

  // ============================================================ Themes: packs, icon packs, cursors, sounds, fonts, dynamic wallpaper, lock slideshow (86–91)
  const PACKS = [
    { id: 'alpen', name: 'Alpenglow', theme: 'dark', accent: '#ff8a3d', wallpaper: 'builtin:alpenglow', sound: 'classic', icons: 'default' },
    { id: 'storm', name: 'Storm chaser', theme: 'dark', accent: '#4aa8ff', wallpaper: 'builtin:space', sound: 'low', icons: 'squircle' },
    { id: 'aurora', name: 'Aurora', theme: 'dark', accent: '#2be0b0', wallpaper: 'builtin:aurora', sound: 'chime', icons: 'round' },
    { id: 'ember', name: 'Ember', theme: 'dark', accent: '#ff5f3d', wallpaper: 'builtin:ember', sound: 'soft', icons: 'default' },
    { id: 'glacier', name: 'Glacier (light)', theme: 'light', accent: '#3a6fd8', wallpaper: 'builtin:mint', sound: 'chime', icons: 'pastel' },
    { id: 'dusk', name: 'Anvil dusk', theme: 'dark', accent: '#ff5f6d', wallpaper: 'builtin:anvil', sound: 'soft', icons: 'round' },
    { id: 'robot', name: 'Neon Circuit', theme: 'dark', accent: '#46d160', wallpaper: 'builtin:space', sound: 'retro', icons: 'neon' }];
  const CURSORS = { default: null,
    big: `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><path d="M3 2l26 16-11 2 7 14-5 2-7-14-8 8z" fill="#fff" stroke="#000" stroke-width="2" stroke-linejoin="round"/></svg>')}") 3 2, auto`,
    black: `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><path d="M3 2l19 12-8 1.5 5 10-3.6 1.6-5-10L4 23z" fill="#000" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>')}") 3 2, auto`,
    accent: () => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"><path d="M3 2l20 12.5-8.5 1.6 5.2 10.5-3.8 1.7-5.2-10.6L4 24z" fill="${Settings.get('accent') || '#ff8a3d'}" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></svg>`)}") 3 2, auto` };
  const FONTS = [['Inter', 'Inter (built in)'], ['Segoe UI', 'Segoe UI'], ['Noto Sans', 'Noto Sans'], ['DejaVu Sans', 'DejaVu Sans'], ['Ubuntu', 'Ubuntu'], ['Comic Neue, Comic Sans MS', 'Friendly (Comic)'], ['Georgia, serif', 'Georgia (serif)'], ['Cascadia Code, Consolas, monospace', 'Monospace']];
  let cursorCss = null;
  function applyLooks() {
    if (!me()) return;
    const ip = Settings.get('iconPack') || 'default'; document.body.classList.forEach(c => c.startsWith('ip-') && document.body.classList.remove(c)); if (ip !== 'default') document.body.classList.add('ip-' + ip);
    const cur = Settings.get('cursorStyle') || 'default'; const v = typeof CURSORS[cur] === 'function' ? CURSORS[cur]() : CURSORS[cur];
    if (!cursorCss) { cursorCss = h('style'); document.head.append(cursorCss); }
    cursorCss.textContent = v ? `html, body, body * { cursor: ${v} !important; } input, textarea, [contenteditable=true] { cursor: text !important; }` : '';
    const f = Settings.get('uiFont'); document.body.style.fontFamily = f && f !== 'Inter' ? `${f}, Inter, system-ui, sans-serif` : '';
    const a = Settings.get('a11yFilter') || 'none'; document.documentElement.style.filter = { none: '', gray: 'grayscale(1)', invert: 'invert(1) hue-rotate(180deg)', protan: 'url(#cf-protan)', deutan: 'url(#cf-deutan)', tritan: 'url(#cf-tritan)' }[a] || '';
    document.body.classList.toggle('a11y-focus', !!Settings.get('a11yFocus')); document.body.classList.toggle('a11y-spacing', !!Settings.get('a11ySpacing'));
  }
  Bus.on('settings', applyLooks); Bus.on('signedin', () => setTimeout(() => { applyLooks(); loadUserFonts(); tickDyn(); }, 300));
  // colour filters for colour blindness (SVG matrices)
  const addFilters = () => document.body.append(h('div', { style: { position: 'absolute', width: 0, height: 0, overflow: 'hidden' }, html: `<svg><filter id="cf-protan"><feColorMatrix type="matrix" values="0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0"/></filter><filter id="cf-deutan"><feColorMatrix type="matrix" values="0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0"/></filter><filter id="cf-tritan"><feColorMatrix type="matrix" values="0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0"/></filter></svg>` })); if (document.body) addFilters(); else addEventListener('DOMContentLoaded', addFilters);
  // fonts from the Fonts folder
  async function loadUserFonts() { const dir = `/Users/${me()}/Fonts`; for (const it of await API.list(dir).catch(() => [])) { if (!/\.(ttf|otf|woff2?)$/i.test(it.name)) continue; const fam = it.name.replace(/\.(ttf|otf|woff2?)$/i, ''); if (document.fonts.check(`12px "${fam}"`) && [...document.fonts].some(f => f.family.replace(/"/g, '') === fam)) continue; try { const ff = new FontFace(fam, `url("${API.url(dir + '/' + it.name)}")`); await ff.load(); document.fonts.add(ff); } catch {} } }
  window.TriFonts = { async install(p) { const dir = `/Users/${me()}/Fonts`; await API.ensureDir(dir).catch(() => {}); await API.copy(p, dir); await loadUserFonts(); Notify.push({ app: 'Fonts', title: 'Font installed', body: baseName(p) + ' can now be chosen in Settings → Themes and used in TriWrite.', silent: true }); }, list: async () => (await API.list(`/Users/${me()}/Fonts`).catch(() => [])).filter(i => /\.(ttf|otf|woff2?)$/i.test(i.name)).map(i => i.name.replace(/\.(ttf|otf|woff2?)$/i, '')) };
  // dynamic wallpaper: dawn, day, dusk, night
  function sunTimes() { let info = {}; try { info = JSON.parse(localStorage.getItem('tri-lock-info') || '{}'); } catch {} const mm = d => { const x = new Date(d); return x.getHours() * 60 + x.getMinutes(); }; if (info.sunrise && new Date(info.sunrise).toDateString() === new Date().toDateString()) return [mm(info.sunrise), mm(info.sunset)]; return [375, 1110]; }
  function tickDyn() {
    if (!me()) return; const d = Settings.get('dynWall'); if (!d || !d.on) return;
    const [rise, set] = sunTimes(); const n = new Date().getHours() * 60 + new Date().getMinutes();
    const slot = n < rise - 45 || n >= set + 60 ? 'night' : n < rise + 75 ? 'dawn' : n < set - 60 ? 'day' : 'dusk';
    const w = (d.slots || {})[slot] || { dawn: 'builtin:mint', day: 'builtin:alpenglow', dusk: 'builtin:anvil', night: 'builtin:space' }[slot];
    if (w && Settings.get('wallpaper') !== w) Settings.set('wallpaper', w);
  }
  setInterval(tickDyn, 5 * 60000);
  // lock-screen slideshow
  async function saveSlides() { const s = Settings.get('lockSlides'); if (!s || !s.on) { localStorage.removeItem('tri-lock-slides'); return; } const l = (await API.list(s.folder).catch(() => [])).filter(i => /\.(jpe?g|png|webp)$/i.test(i.name)).map(i => joinPath(s.folder, i.name)); localStorage.setItem('tri-lock-slides', JSON.stringify({ list: l.slice(0, 200), every: s.every || 12 })); }
  Bus.on('signedin', () => setTimeout(saveSlides, 4000)); Bus.on('setting:lockSlides', saveSlides);
  new MutationObserver(() => { const l = document.getElementById('lock'); if (!l || l._ss) return; l._ss = true; let s; try { s = JSON.parse(localStorage.getItem('tri-lock-slides') || 'null'); } catch {} if (!s || !s.list || !s.list.length) return;
    const bg = l.querySelector('.bg'); if (!bg) return; let i = Math.floor(Math.random() * s.list.length);
    const show = () => { if (!l.isConnected) return clearInterval(t); const next = h('div', { class: 'bg', style: { backgroundImage: `url("${API.url(s.list[i++ % s.list.length])}")`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0, transition: 'opacity 1.2s', position: 'absolute', inset: 0 } }); bg.after(next); requestAnimationFrame(() => requestAnimationFrame(() => next.style.opacity = 1)); setTimeout(() => { const all = l.querySelectorAll('.bg'); if (all.length > 2) all[0].remove(); }, 1500); };
    show(); const t = setInterval(show, (s.every || 12) * 1000); }).observe(document.body, { childList: true, subtree: true });

  P.push(['themes', 'Themes', I.U.palette, ({ main, title, sub, row, toggle, refresh }) => {
    title('Themes'); sub('Theme packs change the colours, background, sounds and icons in one click. Mix your own below.');
    const g = h('div', { class: 'theme-grid' });
    const walls = window.TriWalls || {};
    for (const p of PACKS) { const css2 = (walls[p.wallpaper] || {}).css || ''; const on = Settings.get('themePack') === p.id;
      g.append(h('div', { class: 'theme-card' + (on ? ' on' : ''), onclick: () => { Settings.set('theme', p.theme); Settings.set('accent', p.accent); Settings.set('wallpaper', p.wallpaper); Settings.set('soundScheme', p.sound); Settings.set('iconPack', p.icons); Settings.set('themePack', p.id); Tri.sound('notify'); refresh(); } },
        h('div', { class: 'pv', style: css2.startsWith('url') ? { backgroundImage: css2 } : { background: css2 } }, h('i', { style: { background: p.accent } })), h('span', { text: p.name }))); }
    main.append(g);
    main.append(h('h3', { style: { margin: '6px 0' }, text: 'Icons' }));
    const icons = [['default', 'Normal'], ['round', 'Round'], ['squircle', 'Squircle'], ['mono', 'Black & white'], ['neon', 'Neon'], ['pastel', 'Pastel']];
    main.append(h('div', { class: 'pick-row' }, icons.map(([k, l]) => h('button', { class: (Settings.get('iconPack') || 'default') === k ? 'on' : '', html: `<span class="ip-demo ip-${k}">${Apps.icon('explorer')}</span>${l}`, onclick: () => { Settings.set('iconPack', k); refresh(); } }))));
    main.append(h('h3', { style: { margin: '6px 0' }, text: 'Mouse pointer' }));
    main.append(h('div', { class: 'pick-row' }, [['default', 'Normal'], ['big', 'Big white'], ['black', 'Black'], ['accent', 'Accent colour']].map(([k, l]) => h('button', { class: (Settings.get('cursorStyle') || 'default') === k ? 'on' : '', text: l, onclick: () => { Settings.set('cursorStyle', k); refresh(); } }))),
      h('div', { class: 'muted small', style: { marginTop: '-8px', marginBottom: '12px' }, text: 'In TrimangeesOS apps. The pointer size for Chrome and Windows programs is in Settings → Display.' }));
    main.append(h('h3', { style: { margin: '6px 0' }, text: 'Sounds' }));
    main.append(h('div', { class: 'pick-row' }, [['classic', 'Classic'], ['soft', 'Soft'], ['chime', 'Chime'], ['low', 'Deep'], ['retro', 'Retro'], ['quiet', 'No notification sound']].map(([k, l]) => h('button', { class: (Settings.get('soundScheme') || 'classic') === k ? 'on' : '', text: l, onclick: () => { Settings.set('soundScheme', k); Tri.sound('notify'); refresh(); } }))));
    main.append(h('h3', { style: { margin: '6px 0' }, text: 'Font' }));
    const fsel = h('select', { class: 'select' }, FONTS.map(([v, l]) => h('option', { value: v, text: l, selected: (Settings.get('uiFont') || 'Inter') === v })));
    TriFonts.list().then(l => l.forEach(n => fsel.append(h('option', { value: `"${n}"`, text: n + ' (installed)', selected: Settings.get('uiFont') === `"${n}"` }))));
    fsel.onchange = () => Settings.set('uiFont', fsel.value);
    main.append(row('🔤', 'Font for TrimangeesOS', 'Install more: double-click a .ttf or .otf file → Install font', fsel));
    main.append(h('h3', { style: { margin: '16px 0 6px' }, text: 'Background' }));
    const d = Settings.get('dynWall') || { on: false };
    main.append(row('🌗', 'Dynamic background', 'Changes through the day: dawn, day, dusk and night (by sunrise and sunset)', toggle(!!d.on, v => { Settings.set('dynWall', { ...d, on: v }); tickDyn(); refresh(); })));
    if (d.on) { const slots = { dawn: 'builtin:mint', day: 'builtin:alpenglow', dusk: 'builtin:anvil', night: 'builtin:space', ...(d.slots || {}) };
      for (const k of ['dawn', 'day', 'dusk', 'night']) { const s = h('select', { class: 'select' }, Object.entries(walls).map(([id, w]) => h('option', { value: id, text: w.name, selected: slots[k] === id })), slots[k] && slots[k].startsWith('/') ? h('option', { value: slots[k], text: baseName(slots[k]), selected: true }) : null);
        s.onchange = () => { slots[k] = s.value; Settings.set('dynWall', { ...d, slots }); tickDyn(); };
        main.append(row({ dawn: '🌅', day: '☀️', dusk: '🌇', night: '🌌' }[k], k[0].toUpperCase() + k.slice(1), '', h('div', { style: { display: 'flex', gap: '6px' } }, s, h('button', { class: 'btn', text: 'Picture…', onclick: async () => { const p = await Tri.filePicker({ mode: 'open', start: `/Users/${me()}/Pictures` }); if (p) { slots[k] = p; Settings.set('dynWall', { ...d, slots }); refresh(); } } })))); } }
    const ls = Settings.get('lockSlides') || { on: false, folder: `/Users/${me()}/Pictures`, every: 12 };
    main.append(row('🖼', 'Lock-screen slideshow', ls.on ? 'Pictures from ' + ls.folder.replace(`/Users/${me()}/`, '') : 'Shows your photos on the lock screen', toggle(!!ls.on, v => { Settings.set('lockSlides', { ...ls, on: v }); refresh(); })));
    if (ls.on) main.append(row('📁', 'Folder', ls.folder, h('button', { class: 'btn', text: 'Change…', onclick: async () => { const f = await Tri.filePicker({ mode: 'folder', start: ls.folder }); if (f) { Settings.set('lockSlides', { ...ls, folder: f }); refresh(); } } })),
      row('⏱', 'Change picture every', '', (() => { const s = h('select', { class: 'select' }, [6, 12, 30, 60].map(n => h('option', { value: n, text: n + ' seconds', selected: ls.every === n }))); s.onchange = () => Settings.set('lockSlides', { ...ls, every: +s.value }); return s; })()));
  }]);
  css.textContent += `.ip-demo { display: inline-flex; width: 20px; height: 20px; } .ip-demo svg { width: 20px; height: 20px; } .ip-round svg { clip-path: circle(44% at 50% 50%); } .ip-squircle svg { clip-path: inset(8% round 32%); } .ip-mono svg { filter: grayscale(1); } .ip-neon svg { filter: saturate(1.8) drop-shadow(0 0 3px var(--accent)); } .ip-pastel svg { filter: saturate(.55) brightness(1.15); }`;
  Tri.fileApps.add('settings', ['ttf', 'otf', 'woff', 'woff2'], { key: 'fontinstall', label: 'Install font', open: p => TriFonts.install(p) });

  // ============================================================ more accessibility (92): colour filters, Narrator, focus highlight, spacing, visual alerts
  let narr = false, lastSpoken = '', hovT = 0;
  const say = t => { t = (t || '').replace(/\s+/g, ' ').trim().slice(0, 240); if (!t || t === lastSpoken) return; lastSpoken = t; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.rate = Settings.get('ttsRate') || 1; speechSynthesis.speak(u); };
  const labelOf = el => { if (!el || !el.closest) return ''; const b = el.closest('button, a, [role=button], .mi, .navi, .tbtn, .dicon, .fitem, .frow, .set-row, input, select, textarea, .pin-app, h1, h2, h3, p, li, .nitem'); if (!b) return ''; const lab = b.getAttribute('aria-label') || b.getAttribute('data-tri-tip') || b.title || b.placeholder || ''; const txt = (b.innerText || b.value || '').trim(); const kind = b.tagName === 'BUTTON' || b.classList.contains('tbtn') ? ', button' : b.tagName === 'INPUT' ? ', text box' : b.tagName === 'SELECT' ? ', list, ' + (b.options[b.selectedIndex] || {}).text : ''; return ((txt || lab) + kind).slice(0, 200); };
  document.addEventListener('focusin', e => { if (narr) say(labelOf(e.target)); }, true);
  document.addEventListener('mouseover', e => { if (!narr) return; clearTimeout(hovT); hovT = setTimeout(() => say(labelOf(e.target)), 450); }, true);
  Bus.on('notify', () => { const n = Notify.list[0]; if (narr && n) say('Notification. ' + n.title + '. ' + (n.body || '')); if (Settings.get('a11yFlash')) { let f = $('#tri-flash'); if (!f) { f = h('div', { id: 'tri-flash' }); document.body.append(f); } f.style.opacity = .35; setTimeout(() => f.style.opacity = 0, 180); } });
  const setNarr = v => { narr = v; Settings.set('narrator', v); say(v ? 'Narrator on. Move the mouse or press Tab to hear things.' : 'Narrator off.'); if (!v) setTimeout(() => speechSynthesis.cancel(), 1500); };
  document.addEventListener('keydown', e => { if (e.ctrlKey && e.metaKey && e.key === 'Enter') { e.preventDefault(); setNarr(!narr); } }, true);
  Bus.on('signedin', () => { narr = !!Settings.get('narrator'); });
  const acc = P.find(p => p[0] === 'access');
  if (acc) { const F = acc[3]; acc[3] = ctx => { F(ctx); const { main, row, toggle } = ctx;
    main.append(h('h3', { style: { margin: '20px 0 8px' }, text: 'More' }));
    const cf = h('select', { class: 'select' }, [['none', 'Off'], ['gray', 'Greyscale'], ['invert', 'Inverted'], ['protan', 'Red-weak (protanopia)'], ['deutan', 'Green-weak (deuteranopia)'], ['tritan', 'Blue-yellow (tritanopia)']].map(([v, l]) => h('option', { value: v, text: l, selected: (Settings.get('a11yFilter') || 'none') === v }))); cf.onchange = () => Settings.set('a11yFilter', cf.value);
    main.append(row('🎨', 'Colour filters', 'Makes colours easier to tell apart', cf),
      row('🗣', 'Narrator', 'Reads out what is under the mouse or keyboard focus (Win+Ctrl+Enter)', toggle(narr, setNarr)),
      row('🔲', 'Strong focus outline', 'A thick yellow frame shows where the keyboard is', toggle(!!Settings.get('a11yFocus'), v => Settings.set('a11yFocus', v))),
      row('↔️', 'Extra spacing for reading', 'More space between letters, words and lines (helps with dyslexia)', toggle(!!Settings.get('a11ySpacing'), v => Settings.set('a11ySpacing', v))),
      row('💡', 'Flash the screen for notifications', 'For when the sound is off or hard to hear', toggle(!!Settings.get('a11yFlash'), v => Settings.set('a11yFlash', v)))); }; }
})();
