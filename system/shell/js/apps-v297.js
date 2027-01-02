// TrimangeesOS Max 2.9.7 — Key-Max Security (desktop side): the Key-Max app, "Lock with Key-Max" in Files,
// unlock prompts when a key drive goes in, and a tile on Settings → Security.
(function () {
  const { h, fmtSize, baseName, Settings, Bus, Notify, Apps, confirmBox, dialog } = Tri;
  const I = Icons; const me = () => Settings.user;
  const api = (u, b) => b === undefined ? fetch(u, { cache: 'no-store' }).then(r => r.json()) : fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
  const KM = b => api('/api/v297/keymax', b);
  const ti = window.TriTileIcon || ((a, b, g) => `<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="${a}"/><text x="24" y="33" font-size="24" text-anchor="middle">${g}</text></svg>`);
  const ICON = () => ti('#f59e0b', '#7c2d12', '🔐');

  const css = h('style', { text: `
  .km { flex: 1; overflow: auto; padding: 20px 24px; }
  .km-key { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 12px; background: var(--panel-2); margin-bottom: 16px; }
  .km-key .ic { font-size: 34px; } .km-key b { font-size: 15px; }
  .km-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 10px; }
  .km-f { border: 1px solid var(--border); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 6px; background: var(--panel); }
  .km-f .t { display: flex; align-items: center; gap: 8px; font-weight: 600; font-size: 14.5px; } .km-f .st { font-size: 12px; } .km-f .st.open { color: #46a758; } .km-f .st.shut { color: var(--text-2); }
  .km-f .btns { display: flex; gap: 6px; flex-wrap: wrap; margin-top: auto; }
  .km-code { font: 700 18px/1.4 ui-monospace, monospace; letter-spacing: .5px; white-space: nowrap; text-align: center; padding: 14px; border-radius: 10px; background: #fff7e6; color: #4a2b00; margin: 10px 0; user-select: all; }
  .km-steps { display: flex; flex-direction: column; gap: 10px; width: min(390px, 76vw); max-width: 100%; line-height: 1.5; overflow-wrap: anywhere; }
  .km-steps label { display: flex; flex-direction: column; gap: 4px; font-size: 12.5px; color: var(--text-2); }
  ` }); document.head.append(css);

  const pwBox = async (title, text, host) => { const i = h('input', { class: 'input', type: 'password', autocomplete: 'off' }); setTimeout(() => i.focus(), 60);
    i.onkeydown = e => { if (e.key === 'Enter') i.closest('.dialog').querySelector('.btn.primary').click(); };
    const ok = await dialog({ title, host, body: h('div', { class: 'km-steps' }, text ? h('div', { class: 'small muted', text }) : null, i), buttons: [{ label: 'Cancel', value: false }, { label: 'OK', value: true, primary: true }] }); return ok ? i.value : null; };

  async function unlockFolder(f, host, openAfter = true) {
    let pw; if (f.pw) { pw = await pwBox('Password for "' + f.name + '"', 'This folder needs its key drive and its password.', host); if (pw == null) return false; }
    const r = await KM({ action: 'unlock', id: f.id, password: pw });
    if (!r.ok) { Notify.push({ app: 'Key-Max', icon: ICON(), title: 'Could not unlock "' + f.name + '"', body: r.error || '' }); return false; }
    if (openAfter) Apps.open('explorer', { path: r.path });
    return true;
  }

  // ---------------- making a Key-Max folder
  async function newFolder(host, fromPath, done) {
    let s = await KM(); if (!s.supported) return Notify.push({ title: 'Key-Max works on the PC and VirtualBox editions.' });
    // 1. the key drive
    let key = s.keys[0];
    if (!key) {
      const drives = s.drives || [];
      if (!drives.length) { await dialog({ title: 'Plug in a USB drive to use as the key', host, body: h('div', { class: 'km-steps' }, h('div', { text: 'Any USB drive works — other than the TrimangeesOS stick itself. Nothing on it is deleted: TrimangeesOS only adds a small TRIMANGEES-KEY folder.' })), buttons: [{ label: 'OK', value: null, primary: true }] }); return; }
      const sel = h('select', { class: 'select' }, drives.map(d => h('option', { value: d.dev, text: `${d.label} (${fmtSize(d.size)})` })));
      const name = h('input', { class: 'input', placeholder: 'e.g. Blue key', value: 'My key' });
      const ok = await dialog({ title: '🔑 Make a key drive', host, body: h('div', { class: 'km-steps' }, h('div', { text: 'This USB drive will become your key. Only while it is plugged in can your Key-Max folders open. Nothing on it is deleted.' }), h('label', {}, 'Which USB drive?', sel), h('label', {}, 'Give the key a name', name)), buttons: [{ label: 'Cancel', value: false }, { label: 'Make it a key', value: true, primary: true }] });
      if (!ok) return;
      const r = await KM({ action: 'makekey', dev: sel.value, name: name.value.trim() }); if (!r.ok) return Notify.push({ title: 'Could not make the key', body: r.error || '' });
      s = await KM(); key = s.keys.find(k => k.keyId === r.keyId) || s.keys[0]; if (!key) return Notify.push({ title: 'The key was made, but could not be read back. Unplug and plug it in again.' });
    }
    // 2. name, source and password
    const name = h('input', { class: 'input', value: fromPath ? baseName(fromPath) : 'Private', maxlength: 60 });
    const pw1 = h('input', { class: 'input', type: 'password', placeholder: 'leave empty for key only' }), pw2 = h('input', { class: 'input', type: 'password', placeholder: 'type it again' });
    const ok = await dialog({ title: '🔐 New Key-Max folder', host, body: h('div', { class: 'km-steps' },
      h('div', { text: `Key: ${key.name || key.label}. The folder opens only while this key drive is plugged in.` }),
      fromPath ? h('div', { class: 'small', text: `The files in "${fromPath}" will be encrypted into this Key-Max folder, and the readable copy removed.` }) : null,
      h('label', {}, 'Folder name', name), h('label', {}, 'Password as well? (Key-Max: key AND password — strongest)', pw1), pw2), buttons: [{ label: 'Cancel', value: false }, { label: 'Make it', value: true, primary: true }] });
    if (!ok) return;
    if (pw1.value !== pw2.value) return Notify.push({ title: 'The two passwords are not the same' });
    const r = await KM({ action: 'create', user: me(), name: name.value.trim(), keyId: key.keyId, password: pw1.value || undefined, fromPath });
    if (!r.ok) return Notify.push({ title: 'Could not make the folder', body: r.error || '' });
    // 3. the recovery code
    const chk = h('input', { type: 'checkbox' }); const btn = { label: 'Done', value: true, primary: true };
    await dialog({ title: '📝 Write down your recovery code', host, body: h('div', { class: 'km-steps' },
      h('div', { text: 'If you ever lose the key drive, this code is the only way to open the folder. Write it on paper and keep it somewhere safe — not on this PC or the key drive. It will not be shown again.' }),
      h('div', { class: 'km-code', text: r.code }), h('label', { style: { flexDirection: 'row', alignItems: 'center', gap: '8px', color: 'var(--text)' } }, chk, 'I have written it down')), buttons: [btn] });
    Notify.push({ app: 'Key-Max', icon: ICON(), title: '"' + name.value.trim() + '" is a Key-Max folder', body: 'Open it from the Key-Max app while the key is plugged in.' });
    done && done();
  }

  // ---------------- the app
  Apps.register('keymax', { name: 'Key-Max Security', keywords: 'keymax key max security folder usb key drive lock encrypt private vault hardware key', icon: ICON, width: 900, height: 620, single: true,
    async launch(win) {
      const m = h('div', { class: 'km' }); win.body.append(m);
      async function draw() {
        const s = await KM(); m.innerHTML = '';
        if (!s.supported) { m.append(h('div', { class: 'km-key' }, h('div', { class: 'ic', text: '🔐' }), h('div', {}, h('b', { text: 'Key-Max works on the PC and VirtualBox editions' }), h('div', { class: 'small muted', text: 'It keeps the readable files only in memory, which needs the TrimangeesOS Linux system. On the Windows app, use TriVault for private folders.' })))); return; }
        const mine = s.folders.filter(f => f.user === me());
        const key = s.keys[0];
        m.append(h('div', { class: 'km-key' }, h('div', { class: 'ic', text: key ? '🔑' : '🔌' }),
          h('div', { style: { flex: 1 } }, h('b', { text: key ? `Key plugged in: ${key.name || key.label}` : 'No key drive plugged in' }), h('div', { class: 'small muted', text: key ? 'Key-Max folders that use this key can be opened. Pull it out and they lock at once.' : 'Plug in your key drive to open your Key-Max folders.' })),
          mine.some(f => !f.locked) ? h('button', { class: 'btn', text: '🔒 Lock all', onclick: async () => { await KM({ action: 'lockall' }); draw(); } }) : null,
          h('button', { class: 'btn primary', text: '➕ New Key-Max folder', onclick: () => newFolder(win.body, null, draw) })));
        if (!mine.length) { m.append(h('div', { class: 'muted', style: { padding: '30px 10px', textAlign: 'center', lineHeight: 1.6 }, html: 'No Key-Max folders yet.<br><small>Make one here, or right-click any folder in Files → <b>Lock with Key-Max…</b></small>' })); }
        const list = h('div', { class: 'km-list' }); m.append(list);
        for (const f of mine) {
          const btns = f.locked ? [h('button', { class: 'btn primary', text: '🔓 Unlock', disabled: !f.keyIn, title: f.keyIn ? '' : 'Plug in its key drive', onclick: async () => { if (await unlockFolder(f, win.body)) draw(); } })]
            : [h('button', { class: 'btn primary', text: 'Open', onclick: () => Apps.open('explorer', { path: f.path }) }), h('button', { class: 'btn', text: '🔒 Lock', onclick: async () => { await KM({ action: 'lock', id: f.id }); draw(); } })];
          btns.push(h('button', { class: 'btn', text: '⋯', onclick: e => Tri.menu(e.clientX, e.clientY, [
            { label: 'Add a spare key drive', disabled: f.locked, run: () => spare(f) },
            { label: 'Lost the key? Use the recovery code', run: () => recover(f) },
            { label: 'Delete this Key-Max folder', disabled: f.locked, run: async () => { if (!(await confirmBox(`Delete "${f.name}" and everything in it for good?`, 'This cannot be undone.', win.body, 'Delete'))) return; const r = await KM({ action: 'delete', id: f.id }); if (!r.ok) Notify.push({ title: r.error }); draw(); } }]) }));
          list.append(h('div', { class: 'km-f' }, h('div', { class: 't' }, h('span', { text: f.locked ? '🔒' : '🔓' }), h('span', { text: f.name })),
            h('div', { class: 'st ' + (f.locked ? 'shut' : 'open'), text: f.locked ? (f.keyIn ? 'Locked — key is plugged in' : 'Locked — needs ' + (f.keyNames.join(' or ') || 'its key')) : 'Open (in memory only) — ' + f.path }),
            h('div', { class: 'small muted', text: `${f.files} file(s) · ${fmtSize(f.size)}${f.pw ? ' · key + password' : ' · key only'}${f.keyIds.length > 1 ? ' · ' + f.keyIds.length + ' keys' : ''}` }), h('div', { class: 'btns' }, btns)));
        }
        m.append(h('div', { class: 'small muted', style: { marginTop: '18px', lineHeight: 1.55 }, text: 'How it keeps things safe: the files are stored encrypted (AES-256) on the stick. The secret to open them is on your key drive — and in your head, if you add a password. While open, the readable files live only in memory; changes are encrypted back every few seconds. Files deleted here are gone for good (no Recycle Bin), and automatic backups only copy the encrypted version.' }));
      }
      async function spare(f) { const s = await KM(); const others = s.keys.filter(k => !f.keyIds.includes(k.keyId));
        if (!others.length) { await dialog({ title: 'Add a spare key', host: win.body, body: h('div', { class: 'km-steps' }, h('div', { text: 'Plug in a second USB drive as well, make it a key (New Key-Max folder → it asks, or use a drive that is already a key), then try again. Either key will open this folder.' })), buttons: [{ label: 'OK', value: null, primary: true }] });
          const drives = (s.drives || []).filter(d => !d.keys.length); if (!drives.length) return; const r = await KM({ action: 'makekey', dev: drives[0].dev, name: 'Spare key' }); if (!r.ok) return; return spare(f); }
        let pw; if (f.pw) { pw = await pwBox('Password for "' + f.name + '"', '', win.body); if (pw == null) return; }
        const r = await KM({ action: 'addkey', id: f.id, keyId: others[0].keyId, password: pw }); Notify.push({ app: 'Key-Max', title: r.ok ? `${others[0].name || others[0].label} can now open "${f.name}" too` : 'Could not add it', body: r.error || '' }); draw(); }
      async function recover(f) {
        const s = await KM(); const keys = s.keys;
        const code = h('input', { class: 'input', placeholder: 'XXXXX-XXXXX-XXXXX-XXXXX-XXXXX', style: { fontFamily: 'monospace', textTransform: 'uppercase' } });
        const sel = h('select', { class: 'select' }, keys.length ? keys.map(k => h('option', { value: k.keyId, text: k.name || k.label })) : h('option', { value: '', text: 'Plug in a new key drive first (make it a key from New Key-Max folder)' }));
        const pw = h('input', { class: 'input', type: 'password', placeholder: 'optional new password' });
        const ok = await dialog({ title: 'Open "' + f.name + '" with the recovery code', host: win.body, body: h('div', { class: 'km-steps' }, h('div', { text: 'The recovery code opens the folder and moves it to a new key drive. The old key stops working.' }), h('label', {}, 'Recovery code', code), h('label', {}, 'New key drive', sel), h('label', {}, 'New password (optional)', pw)), buttons: [{ label: 'Cancel', value: false }, { label: 'Open', value: true, primary: true }] });
        if (!ok || !sel.value) return; const r = await KM({ action: 'recover', id: f.id, code: code.value, keyId: sel.value, password: pw.value || undefined });
        if (!r.ok) return Notify.push({ app: 'Key-Max', title: 'Could not open it', body: r.error || '' }); Apps.open('explorer', { path: r.path }); draw(); }
      draw();
      const off = Bus.on('shellev', ev => { if (ev && (ev.type === 'keymax' || ev.type === 'triguard-usb') && win.el.isConnected) setTimeout(draw, 300); });
      const prev = win.onclose; win.onclose = () => { off && off(); prev && prev(); };
    } });

  // ---------------- key in / key out
  Bus.on('shellev', async ev => {
    if (!ev || ev.type !== 'keymax') return;
    if (ev.state === 'key-in') { const mine = (ev.folders || []).filter(f => f.user === me()); if (!mine.length) return;
      Notify.push({ app: 'Key-Max', icon: ICON(), title: '🔑 Key plugged in: ' + ev.label, body: 'Open ' + mine.map(f => '"' + f.name + '"').join(', ') + '?', timeout: 20000,
        actions: [{ label: 'Unlock', primary: true, run: async () => { for (const f of mine) await unlockFolder({ ...f, pw: f.pw }, undefined, f === mine[0]); } }, { label: 'Not now', run: () => {} }] }); }
    if (ev.state === 'locked' && ev.why === 'key removed') { Tri.sound && Tri.sound('notify'); Notify.push({ app: 'Key-Max', icon: ICON(), title: '🔒 "' + ev.name + '" locked', body: 'The key drive was pulled out. Your changes were saved, encrypted.', timeout: 8000 }); }
  });

  // ---------------- Files: right-click a folder
  window.TriKeyMax = { lockFolder: p => newFolder(undefined, p), open: () => Apps.open('keymax') };
  // ---------------- Settings → Security
  (window.TriSecurityTiles = window.TriSecurityTiles || []).push(async (tile, s) => {
    if (!s.supported) return null; const k = await KM().catch(() => null); if (!k || !k.supported) return null; const mine = k.folders.filter(f => f.user === me());
    return tile('🔑', 'Key-Max folders', mine.length ? `${mine.length} folder(s) · ${mine.filter(f => !f.locked).length ? 'some open' : 'all locked'}` : 'Folders that need your USB key', '', 'Open', () => Apps.open('keymax'));
  });
})();
