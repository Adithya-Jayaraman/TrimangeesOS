// TrimangeesOS Max 2.9.6 — safety and sharing (desktop side).
// TriGuard gets Web protection, Protected folders and Scheduled scan pages; the protected-folders alert; Settings → Backup;
// TriKeys password leak check; "Copy text" from pictures; Phone link; Nearby share.
(function () {
  const { $, h, esc, fmtSize, baseName, Settings, Bus, Notify, Apps, confirmBox, dialog, promptBox } = Tri;
  const I = Icons; const me = () => Settings.user;
  const api = (u, b) => b === undefined ? fetch(u, { cache: 'no-store' }).then(r => r.json()) : fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
  const ti = window.TriTileIcon || ((a, b, g) => `<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="${a}"/><text x="24" y="33" font-size="24" text-anchor="middle">${g}</text></svg>`);
  const ago = t => { if (!t) return 'never'; const s = (Date.now() - t) / 1000; if (s < 90) return 'just now'; if (s < 5400) return Math.round(s / 60) + ' min ago'; if (s < 129600) return Math.round(s / 3600) + ' h ago'; return Math.round(s / 86400) + ' days ago'; };
  const tog = (on, fn) => { const t = h('button', { class: 'toggle' + (on ? ' on' : '') }); t.onclick = () => { t.classList.toggle('on'); fn(t.classList.contains('on')); }; return t; };
  const row = (t, d, ctl) => h('div', { class: 'gd-row' }, h('div', { class: 'grow' }, h('div', { text: t }), d ? h('div', { class: 'small muted', text: d }) : null), ctl || null);
  const st = () => api('/api/v296/state').catch(() => ({ ok: false }));
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const css = h('style', { text: `
  .pl-root { flex: 1; display: flex; min-height: 0; } .pl-left { width: 340px; flex: none; padding: 22px; border-right: 1px solid var(--border); display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; }
  .pl-qr { background: #fff; padding: 12px; border-radius: 14px; } .pl-qr svg { display: block; width: 230px; height: 230px; }
  .pl-right { flex: 1; overflow: auto; padding: 18px 22px; } .pl-list { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
  .pl-item { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 12.5px; } .pl-item .grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .nb-dev { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid var(--border); border-radius: 10px; cursor: default; } .nb-dev:hover { background: var(--hover); } .nb-dev .ic { font-size: 26px; }
  .ocr-text { width: min(620px, 80vw); height: 320px; font: 13px/1.5 ui-monospace, monospace; }
  .kc-item { display: flex; gap: 10px; align-items: center; padding: 8px 12px; border: 1px solid var(--border); border-radius: 8px; font-size: 12.5px; } .kc-item .grow { flex: 1; } .kc-bad { color: #ff7b72; font-weight: 600; } .kc-warn { color: #f5a524; font-weight: 600; } .kc-ok { color: #46a758; font-weight: 600; }
  ` }); document.head.append(css);

  // ============================================================ TriGuard pages
  (window.TriGuardPages = window.TriGuardPages || []).push(
    ['web', 'Web protection', I.U.globe || I.U.shield, async ({ main, s, go, notHere }) => {
      if (!s.supported) return notHere();
      const v = await st(); const w = v.web || {};
      const box = h('div');
      main.append(h('h3', { class: 'gd-h', text: 'Web protection' }), h('div', { class: 'small muted', style: { marginBottom: '8px', lineHeight: 1.5 }, text: 'Blocks websites known for spreading viruses or stealing passwords (fake bank, delivery and login pages) — in Chrome, the Trimangees Browser, Windows programs and everything else. A blocked site simply will not load.' }),
        row('Web protection', w.on ? (w.count ? `On · ${w.count.toLocaleString()} dangerous sites blocked · list updated ${ago(w.last)}` : 'On · downloading the list…') : 'Off', tog(w.on, async on => { await api('/api/v296/settings', { web: { on } }); go('web'); })),
        row('Update the list now', 'It updates itself every day when the internet is on.', h('button', { class: 'btn', text: 'Update now', onclick: e => { e.target.disabled = true; TriJobs.run('/api/v296/web-update', {}, box, () => go('web')); } })), box);
      const inp = h('input', { class: 'input', placeholder: 'example.com', style: { width: '240px' } }); const res = h('div', { class: 'small', style: { marginTop: '6px' } });
      const check = async () => { const r = await api('/api/v296/web-check?host=' + encodeURIComponent(inp.value)); res.textContent = !r.ok ? r.error : r.blocked ? `⛔ ${r.host} is blocked (it is on the list as ${r.match}).` : r.listed && r.allowed ? `✅ ${r.host} is on the list, but you allowed it.` : `✅ ${r.host} is not on the list.`; };
      inp.onkeydown = e => e.key === 'Enter' && check();
      main.append(h('h3', { class: 'gd-h', text: 'Check a website' }), h('div', { style: { display: 'flex', gap: '6px' } }, inp, h('button', { class: 'btn', text: 'Check', onclick: check })), res);
      main.append(h('h3', { class: 'gd-h', text: 'Sites you allowed' }), h('div', { class: 'small muted', text: 'If a site you trust is blocked by mistake, allow it here.' }));
      const al = h('div', { class: 'gd-list', style: { marginTop: '8px' } }); const add = h('input', { class: 'input', placeholder: 'site to allow, e.g. mysite.com', style: { width: '240px' } });
      for (const d of w.allow || []) al.append(h('div', { class: 'gd-item ok' }, h('div', { class: 'grow', text: d }), h('button', { class: 'btn', text: 'Remove', onclick: async () => { await api('/api/v296/settings', { web: { allow: w.allow.filter(x => x !== d) } }); go('web'); } })));
      main.append(al, h('div', { style: { display: 'flex', gap: '6px', marginTop: '8px' } }, add, h('button', { class: 'btn', text: 'Allow', onclick: async () => { const d = add.value.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0]; if (!d) return; await api('/api/v296/settings', { web: { allow: [...(w.allow || []), d] } }); go('web'); } })));
      main.append(h('div', { class: 'small muted', style: { marginTop: '14px' }, text: 'Lists: malware-filter by curben (URLhaus from abuse.ch, and phishing sites from OpenPhish, IPThreat and PhishTank). No list catches every bad site, so stay careful with links in messages.' }));
    }],
    ['protect', 'Protected folders', I.U.lock || I.U.shield, async ({ main, s, go, notHere }) => {
      if (!s.supported) return notHere();
      const v = await st(); const p = v.prot || {};
      main.append(h('h3', { class: 'gd-h', text: 'Protected folders' }), h('div', { class: 'small muted', style: { marginBottom: '8px', lineHeight: 1.5 }, text: 'Ransomware scrambles your files and asks for money. If any program — a Windows program, a Linux program or a script — starts changing lots of files in these folders at once, TriGuard freezes it straight away and asks you what to do. Changes you make with TrimangeesOS apps never count.' }),
        row('Protect my folders', p.on ? `On · watching ${p.watching || 0} folder(s)` : 'Off', tog(p.on, async on => { await api('/api/v296/settings', { prot: { on } }); go('protect'); })));
      main.append(h('h3', { class: 'gd-h', text: 'Folders' }));
      const l = h('div', { class: 'gd-list' }); for (const r of p.roots || []) l.append(h('div', { class: 'gd-item ok' }, h('div', { class: 'grow', text: r }), (p.extra || []).includes(r) ? h('button', { class: 'btn', text: 'Remove', onclick: async () => { await api('/api/v296/settings', { prot: { extra: p.extra.filter(x => x !== r) } }); go('protect'); } }) : h('span', { class: 'small muted', text: 'always' })));
      main.append(l, h('button', { class: 'btn', style: { marginTop: '8px' }, text: 'Add a folder…', onclick: async () => { const f = await Tri.filePicker({ mode: 'folder', title: 'Protect a folder', start: `/Users/${me()}` }); if (f) { await api('/api/v296/settings', { prot: { extra: [...new Set([...(p.extra || []), f])] } }); go('protect'); } } }));
      main.append(h('h3', { class: 'gd-h', text: 'Programs you allowed' }));
      if (!(p.allowed || []).length) main.append(h('div', { class: 'small muted', text: 'None. When TriGuard freezes a program you trust, choose "It\'s fine — allow it".' }));
      else { const a = h('div', { class: 'gd-list' }); for (const x of p.allowed) a.append(h('div', { class: 'gd-item ok' }, h('div', { class: 'grow', text: x }), h('button', { class: 'btn', text: 'Remove', onclick: async () => { await api('/api/v296/settings', { prot: { allowed: p.allowed.filter(y => y !== x) } }); go('protect'); } }))); main.append(a); }
      main.append(h('div', { class: 'small muted', style: { marginTop: '14px', lineHeight: 1.5 }, text: 'Freezing stops the damage quickly, but files changed in the first seconds may already be scrambled. Keep automatic backups on (Settings → Backup) and use Version history in Files to get files back.' }));
    }],
    ['sched', 'Scheduled scan', I.U.clockU || I.U.search, async ({ main, s, go, notHere }) => {
      if (!s.supported) return notHere();
      const v = await st(); const c = v.sched || {};
      const day = h('select', { class: 'select', onchange: e => api('/api/v296/settings', { sched: { day: e.target.value === 'daily' ? 'daily' : +e.target.value } }) }, h('option', { value: 'daily', text: 'Every day', selected: c.day === 'daily' }), DAYS.map((d, i) => h('option', { value: i, text: 'Every ' + d, selected: c.day === i })));
      const hour = h('select', { class: 'select', onchange: e => api('/api/v296/settings', { sched: { hour: +e.target.value } }) }, Array.from({ length: 24 }, (_, i) => h('option', { value: i, text: new Date(2026, 0, 1, i).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }), selected: c.hour === i })));
      main.append(h('h3', { class: 'gd-h', text: 'Scheduled scan' }),
        row('Run a quick scan by itself', c.on ? 'On · last run ' + ago(c.last) : 'Off', tog(c.on, async on => { await api('/api/v296/settings', { sched: { on } }); go('sched'); })),
        row('When', 'If the PC is off at that time, it runs the next time it is on.', h('div', { style: { display: 'flex', gap: '6px' } }, day, hour)),
        h('div', { class: 'small muted', style: { marginTop: '10px' }, text: 'It checks Downloads, Desktop and Documents for every account, plus installed apps, quietly in the background. You only hear about it if something is found.' }));
    }]
  );

  // the protected-folders alert
  let protDlg = null;
  Bus.on('shellev', async ev => {
    if (!ev) return;
    if (ev.type === 'triguard-protect' && ev.unknown) { Tri.sound && Tri.sound('error'); Notify.push({ app: 'TriGuard', title: '⚠ Lots of files changed in your protected folders', body: `${ev.files} files changed in a few seconds, but TriGuard could not tell which program did it. If you did not expect this, shut down the PC and restore from your backup.`, timeout: 30000, actions: [{ label: 'Open Backup', run: () => Apps.open('settings', { page: 'autobackup' }) }] }); return; }
    if (ev.type === 'triguard-protect' && !protDlg) {
      Tri.sound && Tri.sound('error');
      const progs = ev.progs || [];
      const body = h('div', { style: { maxWidth: '470px', lineHeight: 1.5 } },
        h('div', { text: `${progs.length ? progs.map(p => p.name).join(', ') : 'A program'} changed ${ev.files} files in your protected folders in a few seconds${ev.ransomExt ? ', giving them names that ransomware uses' : ''}. TriGuard has frozen it.` }),
        h('div', { class: 'small muted', style: { marginTop: '8px' }, text: 'Some of them: ' + (ev.sample || []).map(x => x.split('/').pop()).join(', ') }),
        h('div', { class: 'small', style: { marginTop: '8px' }, text: 'If you did not start this, choose "Stop it".' }));
      protDlg = dialog({ title: '⛔ TriGuard stopped a program', body, buttons: [{ label: 'Let it continue this time', value: 'resume' }, { label: "It's fine — allow it", value: 'allow' }, { label: 'Stop it', value: 'stop', primary: true }] });
      const a = await protDlg; protDlg = null;
      await api('/api/v296/protect', { action: a || 'stop' });
      Notify.push({ app: 'TriGuard', title: a === 'stop' || !a ? 'The program was stopped' : a === 'allow' ? 'Allowed' : 'It can continue', body: a === 'stop' || !a ? 'Check your files in Files. Version history and Settings → Backup can bring changed files back.' : '', actions: a === 'stop' || !a ? [{ label: 'Open Backup', run: () => Apps.open('settings', { page: 'autobackup' }) }] : [] });
    }
    if (ev.type === 'triguard-backup') Notify.push({ app: 'Backup', icon: ti('#0ea5e9', '#0c4a6e', '💾'), title: ev.ok ? 'Backed up to ' + ev.drive : 'The backup did not finish', body: ev.ok ? 'Only what changed was copied.' : 'Open Settings → Backup to see why.', timeout: 8000 });
  });

  // ============================================================ Settings → Backup
  (window.TriSettingsPages = window.TriSettingsPages || []).push(['autobackup', 'Backup', I.U.save || I.U.shield, async ({ main, title, sub, row: srow, toggle, refresh }) => {
    title('Backup');
    const v = await st(); if (!v.iso) { main.append(h('div', { class: 'muted', text: 'Automatic backups are part of the PC and VirtualBox editions. On Windows, copy the TRIMANGEES folder to another drive to back it up.' })); return; }
    const b = v.backup || {}; const drives = (await api('/api/v29/backup-drives').catch(() => ({}))).drives || [];
    const box = h('div');
    main.append(h('div', { class: 'card', style: { padding: '14px 18px', marginBottom: '12px', lineHeight: 1.5 }, html: `<b>Automatic backups copy your files to a USB drive</b><br><span class="muted small">Your Users folder and installed apps are kept as a plain copy you can open on any computer. Only what changed is copied each time, and the old versions of changed or deleted files are kept for 30 days.</span>` }));
    main.append(srow('💾', 'Automatic backups', b.on ? (b.label ? `On · to ${b.label} · last ${ago(b.last)}${b.ok === false ? ' · ' + (b.msg || 'last one failed') : ''}` : 'On — choose a drive below') : 'Off', toggle(!!b.on, async on => { await api('/api/v296/settings', { backup: { on } }); refresh(); })));
    const dsel = h('select', { class: 'select' }, h('option', { value: '', text: drives.length ? '— choose a USB drive —' : 'Plug in a USB drive' }), drives.map(d => h('option', { value: d.path, text: `${d.label} (${fmtSize(d.size)})`, selected: b.label && d.label === b.label })));
    dsel.onchange = async () => { if (dsel.value) { await api('/api/v296/settings', { backup: { dev: dsel.value } }); refresh(); } };
    const ev = h('select', { class: 'select', onchange: e => api('/api/v296/settings', { backup: { every: e.target.value } }) }, [['day', 'Every day'], ['week', 'Every week']].map(([k, l]) => h('option', { value: k, text: l, selected: b.every === k })));
    main.append(srow('🔌', 'Backup drive', b.label ? 'Backs up by itself whenever this drive is plugged in and a backup is due' : 'Only USB drives are listed — never the PC\'s own drives', dsel), srow('🗓', 'How often', '', ev));
    main.append(srow('▶️', 'Back up now', '', h('button', { class: 'btn', text: 'Back up now', onclick: async e => { e.target.disabled = true; const r = await api('/api/v296/backup-now', { dev: dsel.value || undefined }); if (!r.ok) { Notify.push({ title: r.error || 'Could not start' }); e.target.disabled = false; return; } TriJobs.watch(r.job, box, refresh); } })), box);
    sub('Get files back');
    main.append(srow('♻️', 'Restore everything', 'Copies your backed-up files back. Files that are newer on this PC are kept.', h('button', { class: 'btn', text: 'Restore…', onclick: async () => { if (!(await confirmBox('Restore your files from the automatic backup?', 'Files that are newer on this PC are not replaced.'))) return; const r = await api('/api/v296/backup-restore', {}); if (!r.ok) return Notify.push({ title: r.error || 'Could not start' }); TriJobs.watch(r.job, box, refresh); } })),
      srow('📁', 'Open the backup in Files', 'Copy single files back by hand. Old versions are in the "Older" folder by date.', h('span', { class: 'small muted', text: 'TrimangeesOS-Backups on the drive' })),
      srow('📦', 'Full backup as one file', 'Settings → Recovery makes one .tar.gz of everything.', h('button', { class: 'btn', text: 'Open Recovery', onclick: () => Apps.open('settings', { page: 'recovery' }) })));
    if (b.running) TriJobs.watch(b.running, box, refresh);
  }]);

  // ============================================================ Security page tiles
  (window.TriSecurityTiles = window.TriSecurityTiles || []).push(async (tile, s) => {
    if (!s.supported) return null; const v = await st(); if (!v.ok) return null;
    const frag = document.createDocumentFragment();
    frag.append(tile('🌐', 'Web protection', v.web.on ? (v.web.count ? `On · ${v.web.count.toLocaleString()} sites blocked` : 'On · getting the list') : 'Off', v.web.on ? '' : 'warn', 'Open', () => Apps.open('triguard', { page: 'web' })));
    frag.append(tile('📂', 'Protected folders', v.prot.on ? 'On · ransomware protection' : 'Off', v.prot.on ? '' : 'warn', 'Open', () => Apps.open('triguard', { page: 'protect' })));
    frag.append(tile('💾', 'Backups', v.backup.on && v.backup.label ? `Automatic · last ${ago(v.backup.last)}` : 'Not set up', v.backup.on && v.backup.label ? (Date.now() - v.backup.last > 10 * 864e5 ? 'warn' : '') : 'warn', 'Set up', () => Apps.open('settings', { page: 'autobackup' })));
    return frag;
  });

  // ============================================================ TriKeys: password check (leaks, weak, reused)
  const COMMON = new Set(('123456 123456789 12345678 password qwerty 111111 12345 1234567 123123 1234567890 000000 abc123 password1 iloveyou 1q2w3e4r qwerty123 admin welcome monkey dragon letmein football sunshine princess 654321 superman 666666 121212 ' +
    'trustno1 baseball 987654321 master shadow michael qwertyuiop 1qaz2wsx passw0rd p@ssw0rd india@123 india123 bangalore').split(' '));
  async function pwned(pw) {
    const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(pw)); const hex = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    const r = await fetch('https://api.pwnedpasswords.com/range/' + hex.slice(0, 5), { headers: { 'Add-Padding': 'true' } }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const t = await r.text(); const line = t.split('\n').find(l => l.startsWith(hex.slice(5))); return line ? +line.split(':')[1] : 0;
  }
  window.TriKeysCheck = async (items, host) => {
    const out = h('div', { style: { width: 'min(560px, 80vw)', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '60vh', overflow: 'auto' } }, h('div', { class: 'small muted', text: 'Checking… Only the first 5 characters of a scrambled (SHA-1) copy of each password are sent to Have I Been Pwned — never the password itself.' }));
    const d = dialog({ title: '🛡 Password check', body: out, host, buttons: [{ label: 'Close', primary: true, value: null }] });
    const counts = {}; items.forEach(x => counts[x.pw] = (counts[x.pw] || 0) + 1);
    let leaked = 0, weak = 0, reused = 0, offline = false;
    const rows = [];
    for (const x of items) {
      const probs = [];
      if (!x.pw) continue;
      const low = x.pw.toLowerCase(), stem = low.replace(/[\d!@#$%^&*._\-]+$/, '').replace(/^[\d!@#$%^&*._\-]+/, ''), kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z\d]/].filter(r => r.test(x.pw)).length;
      if (x.pw.length < 10 || COMMON.has(low) || COMMON.has(stem) || (kinds < 2 && x.pw.length < 16) || /^\d+$/.test(x.pw) || x.pw.toLowerCase().includes((x.site || '').toLowerCase().split('.')[0] || '\u0000')) { probs.push(['kc-warn', 'Weak']); weak++; }
      if (counts[x.pw] > 1) { probs.push(['kc-warn', `Used for ${counts[x.pw]} sites`]); reused++; }
      if (!offline) { try { const n = await pwned(x.pw); if (n) { probs.unshift(['kc-bad', `Found in ${n.toLocaleString()} data leaks — change it`]); leaked++; } } catch { offline = true; } }
      rows.push(h('div', { class: 'kc-item' }, h('div', { class: 'grow' }, h('b', { text: x.site }), h('div', { class: 'small muted', text: x.user || '' })), probs.length ? h('div', { style: { textAlign: 'right' } }, probs.map(([c, t]) => h('div', { class: c, text: t }))) : h('span', { class: 'kc-ok', text: 'OK' })));
    }
    out.innerHTML = '';
    out.append(h('div', { style: { fontSize: '15px', fontWeight: 600 }, text: leaked ? `⚠ ${leaked} password(s) appear in data leaks` : weak || reused ? 'No leaked passwords found, but some could be stronger' : '✅ All your passwords look good' }),
      h('div', { class: 'small muted', text: `${items.length} checked · ${leaked} leaked · ${weak} weak · ${reused} used more than once${offline ? ' · the leak check needs the internet, so only the offline checks ran' : ''}. Use 🎲 Make a password for strong new ones.` }), ...rows.sort((a, b) => (b.querySelector('.kc-bad') ? 2 : b.querySelector('.kc-warn') ? 1 : 0) - (a.querySelector('.kc-bad') ? 2 : a.querySelector('.kc-warn') ? 1 : 0)));
    await d;
  };

  // ============================================================ Copy text from pictures
  const TriOCR = window.TriOCR = {
    async run(body, host) {
      const wait = Notify.push({ app: 'Copy text', title: 'Reading the picture…', timeout: 3000, silent: true });
      let r = await api('/api/v296/ocr', body).catch(e => ({ ok: false, error: e.message }));
      if (r.install) {
        const ok = await confirmBox('Install text recognition?', 'Copying text from pictures needs Tesseract (about 10 MB, needs the internet once).', host, 'Install');
        if (!ok) return; const box = h('div'); const dd = dialog({ title: 'Installing text recognition', body: box, host, buttons: [{ label: 'Hide', value: null }] });
        const j = await api('/api/v296/ocr-install', {}); await new Promise(res => TriJobs.watch(j.job, box, res)); document.querySelectorAll('.dialog-back, .sys-dialog-back').forEach(b => { if (b.contains(box)) b.remove(); });
        r = await api('/api/v296/ocr', body).catch(e => ({ ok: false, error: e.message }));
      }
      if (!r.ok) return Notify.push({ app: 'Copy text', title: 'Could not read the text', body: r.error || '' });
      if (!r.text) return Notify.push({ app: 'Copy text', title: 'No text found in the picture' });
      const ta = h('textarea', { class: 'input ocr-text', value: r.text }); ta.value = r.text;
      const v = await dialog({ title: 'Text from the picture', body: ta, host, buttons: [{ label: 'Close', value: null }, { label: 'Save as text file', value: 'save' }, { label: 'Copy', value: 'copy', primary: true }] });
      if (v === 'copy') { await navigator.clipboard.writeText(ta.value); Notify.push({ title: 'Copied the text', timeout: 2000 }); }
      if (v === 'save') { const p = `/Users/${me()}/Documents/Text from picture ${window.TriDateName ? TriDateName() : Date.now()}.txt`; await API.write(p, ta.value); Notify.push({ title: 'Saved', body: p, actions: [{ label: 'Open', run: () => Tri.openFile(p) }] }); }
    },
    fromFile(path, host) { return this.run({ path }, host); },
    async fromCanvas(canvas, host) { return this.run({ data: canvas.toDataURL('image/png') }, host); }
  };

  // ============================================================ Phone link
  let qrLib = null; const loadQR = async () => qrLib || (await TriLib.script('/lib/qrcode/qrcode.js'), qrLib = window.qrcode);
  const qrSVG = (q, text) => { const c = q(0, 'M'); c.addData(text); c.make(); return c.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); };
  Apps.register('phonelink', { name: 'Phone link', keywords: 'phone link mobile transfer photos qr send to phone android iphone share wifi', icon: () => ti('#22c55e', '#14532d', '📱'), width: 940, height: 640, single: true,
    async launch(win) {
      const left = h('div', { class: 'pl-left' }), right = h('div', { class: 'pl-right' });
      win.body.append(h('div', { class: 'pl-root' }, left, right));
      const got = [];
      const start = async (extra = {}) => { const r = await api('/api/v296/phone', { user: me(), ...extra }); if (!r.ok) { left.innerHTML = ''; left.append(h('div', { style: { fontSize: '40px' }, text: '📶' }), h('b', { text: 'Phone link needs Wi-Fi' }), h('div', { class: 'small muted', text: r.error || '' }), h('button', { class: 'btn', text: 'Try again', onclick: () => start() })); return null; } return r; };
      const r = await start(); if (!r) return;
      const q = await loadQR();
      left.innerHTML = '';
      left.append(h('b', { style: { fontSize: '16px' }, text: 'Scan with your phone\'s camera' }), h('div', { class: 'pl-qr', html: qrSVG(q, r.url) }), h('div', { class: 'small muted', style: { wordBreak: 'break-all' }, text: r.url }),
        h('div', { class: 'small muted', style: { lineHeight: 1.5 }, text: 'Your phone must be on the same Wi-Fi. The link works only while this window is open, and stops after 30 minutes without use.' }));
      const sentL = h('div', { class: 'pl-list' }), gotL = h('div', { class: 'pl-list' });
      const drawSent = list => { sentL.innerHTML = ''; if (!list.length) sentL.append(h('div', { class: 'small muted', text: 'Nothing yet.' })); for (const p of list) sentL.append(h('div', { class: 'pl-item' }, h('span', { text: '📄' }), h('div', { class: 'grow', text: baseName(p) }), h('button', { class: 'btn', text: 'Remove', onclick: async () => { const x = await start({ unsend: [p] }); x && drawSent(x.files); } }))); };
      const drawGot = () => { gotL.innerHTML = ''; if (!got.length) gotL.append(h('div', { class: 'small muted', text: 'Photos and files from your phone land in Downloads › From phone.' })); for (const g of got) gotL.append(h('div', { class: 'pl-item' }, h('span', { text: /\.(jpe?g|png|heic|webp|gif)$/i.test(g.name) ? '🖼' : '📄' }), h('div', { class: 'grow', text: `${g.name} · ${fmtSize(g.size)}` }), h('button', { class: 'btn', text: 'Open', onclick: () => Tri.openFile(g.path) }))); };
      right.append(h('h3', { style: { margin: '0 0 6px', fontSize: '15px' }, text: '📥 From your phone' }), gotL,
        h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', margin: '20px 0 6px' } }, h('h3', { style: { margin: 0, fontSize: '15px' }, text: '📤 To your phone' }), h('span', { style: { flex: 1 } }),
          h('button', { class: 'btn primary', text: 'Send to phone…', onclick: async () => { const p = await Tri.filePicker({ title: 'Send a file to your phone', start: `/Users/${me()}/Pictures` }); if (p) { const x = await start({ send: [p] }); x && drawSent(x.files); } } })), sentL,
        h('div', { class: 'small muted', style: { marginTop: '10px' }, text: 'Files you send here show up on the phone page with a Download button.' }),
        h('button', { class: 'btn', style: { marginTop: '14px' }, text: 'Open Downloads › From phone', onclick: () => Apps.open('explorer', { path: `/Users/${me()}/Downloads/From phone` }) }));
      drawSent(r.files || []); drawGot();
      const off = Bus.on('shellev', ev => { if (ev && ev.type === 'phonelink' && ev.state === 'got' && win.el.isConnected) { got.unshift(ev); drawGot(); } if (ev && ev.type === 'phonelink' && ev.state === 'off' && win.el.isConnected) { left.innerHTML = ''; left.append(h('b', { text: 'Phone link went to sleep' }), h('button', { class: 'btn', text: 'Start again', onclick: () => { WM.close(win); Apps.open('phonelink'); } })); } });
      const prev = win.onclose; win.onclose = () => { off && off(); api('/api/v296/phone', { on: false }); prev && prev(); };
    } });
  Bus.on('shellev', ev => { if (ev && ev.type === 'phonelink' && ev.state === 'got' && !document.querySelector('.pl-root')) Notify.push({ app: 'Phone link', title: 'From your phone: ' + ev.name, actions: [{ label: 'Open', run: () => Tri.openFile(ev.path) }] }); });
  const WM = Tri.WM;

  // ============================================================ Nearby share
  async function nearbySend(paths) {
    const box = h('div', { style: { width: 'min(460px, 80vw)', display: 'flex', flexDirection: 'column', gap: '8px' } }, h('div', { class: 'muted', text: 'Looking for TrimangeesOS PCs on this Wi-Fi…' }));
    const d = dialog({ title: `Send ${paths.length === 1 ? baseName(paths[0]) : paths.length + ' files'} nearby`, body: box, buttons: [{ label: 'Cancel', value: null }] });
    const r = await api('/api/v296/nearby').catch(() => ({ devices: [] }));
    box.innerHTML = '';
    if (!r.devices || !r.devices.length) box.append(h('div', { style: { lineHeight: 1.5 }, text: 'No PCs found. On the other PC, open Nearby share and turn on "Let nearby PCs find me". Both must be on the same Wi-Fi.' }));
    for (const dev of r.devices || []) box.append(h('div', { class: 'nb-dev', onclick: async () => { document.querySelectorAll('.sys-dialog-back, .dialog-back').forEach(b => { if (b.contains(box)) b.remove(); });
      const j = await api('/api/v296/nearby-send', { dev, paths, from: `${me()} on ${(await st()).nearby.name}` }); if (!j.ok) return Notify.push({ title: 'Could not send' });
      const jb = h('div'); const dd = dialog({ title: 'Sending to ' + dev.name, body: jb, buttons: [{ label: 'Hide', value: null }] }); TriJobs.watch(j.job, jb, () => {}); } }, h('span', { class: 'ic', text: '💻' }), h('div', {}, h('b', { text: dev.name }), h('div', { class: 'small muted', text: dev.ip }))));
    await d;
  }
  window.TriNearby = { send: nearbySend };
  Apps.register('nearby', { name: 'Nearby share', keywords: 'nearby share send files pc wifi airdrop transfer', icon: () => ti('#0ea5e9', '#0c4a6e', '📡'), width: 620, height: 520, single: true,
    async launch(win) {
      const m = h('div', { style: { flex: 1, overflow: 'auto', padding: '20px 24px' } }); win.body.append(m);
      const draw = async () => { m.innerHTML = ''; const v = await st(); const n = v.nearby || {};
        const name = h('input', { class: 'input', value: n.name || '', style: { width: '220px' } }); name.onchange = () => api('/api/v296/settings', { nearby: { name: name.value.trim() } });
        m.append(h('div', { style: { fontSize: '40px' }, text: '📡' }), h('h2', { style: { margin: '4px 0 6px' }, text: 'Nearby share' }), h('div', { class: 'muted small', style: { lineHeight: 1.5, marginBottom: '12px' }, text: 'Send files straight to another TrimangeesOS PC on the same Wi-Fi — no internet or pendrive needed. The other PC always asks before accepting.' }),
          row('Let nearby PCs find me', n.on ? 'On — others on this Wi-Fi can offer you files' : 'Off — you can still send', tog(n.on, async on => { await api('/api/v296/settings', { nearby: { visible: on } }); draw(); })),
          row('This PC\'s name', 'What others see', name),
          h('button', { class: 'btn primary', style: { marginTop: '16px' }, text: 'Send files…', onclick: async () => { const p = await Tri.filePicker({ title: 'Choose a file to send', start: `/Users/${me()}/Documents` }); if (p) nearbySend([p]); } }),
          h('div', { class: 'small muted', style: { marginTop: '10px' }, text: 'Tip: in Files, right-click files → Send to a nearby PC. Received files go to Downloads › Nearby share.' })); };
      draw();
    } });
  Bus.on('shellev', async ev => {
    if (!ev) return;
    if (ev.type === 'nearby-offer') {
      Tri.sound && Tri.sound('notify');
      const a = await dialog({ title: '📡 ' + ev.from + ' wants to send you ' + (ev.files === 1 ? 'a file' : ev.files + ' files'), body: h('div', { style: { maxWidth: '420px', lineHeight: 1.5 } }, h('div', { text: ev.names.join(', ') + (ev.files > ev.names.length ? '…' : '') }), h('div', { class: 'small muted', text: fmtSize(ev.size) + ' · they go to Downloads › Nearby share' })),
        buttons: [{ label: 'Decline', value: false }, { label: 'Accept', value: true, primary: true }] });
      await api('/api/v296/nearby-answer', { id: ev.id, accept: !!a, user: me() });
    }
    if (ev.type === 'nearby-done') Notify.push({ app: 'Nearby share', title: `Received ${ev.n} file(s) from ${ev.from}`, actions: [{ label: 'Open folder', run: () => Apps.open('explorer', { path: `/Users/${me()}/Downloads/Nearby share` }) }] });
  });
  (window.TriShareTargets = window.TriShareTargets || []).push(['📡', 'Nearby share', 'Send to a TrimangeesOS PC on this Wi-Fi', async item => { if (item.path) nearbySend([item.path]); else Notify.push({ title: 'Nearby share sends files — save it as a file first' }); }]);
})();
