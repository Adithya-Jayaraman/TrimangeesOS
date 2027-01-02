// TrimangeesOS Max 1.3 — TriMail, TrimangeesStore and "Clouds to look for" (Weather + Cloud Atlas)
(function () {
  const { $$, h, esc, fmtSize, joinPath, baseName, parentPath, Settings, Bus, Notify, menu, WM, Apps, promptBox, confirmBox, filePicker } = Tri;
  const I = Icons;
  const me = () => Settings.user;
  const FAMILY = [{ name: 'Adithya', color: '#ff8a3d' }, { name: 'Tarun', color: '#3d9bff' }, { name: 'Arjun', color: '#36c98e' }];
  const colorOf = n => (FAMILY.find(f => f.name === n) || {}).color || '#8b96b0';
  const DB = 'https://mysterysolver-trimangees-default-rtdb.firebaseio.com';
  // small Firebase Realtime Database helper (REST + live updates)
  const Fire = root => ({
    url: (p, q = '') => `${DB}/${root}/${p}.json${q}`,
    async get(p, q) { const r = await fetch(this.url(p, q)); if (!r.ok) throw new Error('Firebase said ' + r.status); return r.json(); },
    async put(p, v) { const r = await fetch(this.url(p), { method: 'PUT', body: JSON.stringify(v) }); if (!r.ok) throw new Error('Firebase said ' + r.status); return r.json(); },
    async patch(p, v) { const r = await fetch(this.url(p), { method: 'PATCH', body: JSON.stringify(v) }); if (!r.ok) throw new Error('Firebase said ' + r.status); return r.json(); },
    async del(p) { const r = await fetch(this.url(p), { method: 'DELETE' }); if (!r.ok) throw new Error('Firebase said ' + r.status); },
    watch(p, cb) { const es = new EventSource(this.url(p)); const f = Tri.debounce(() => cb(), 300); es.addEventListener('put', f); es.addEventListener('patch', f); return () => es.close(); }
  });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const toB64 = blob => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
  const fromB64 = (b64, type) => { const bin = atob(b64); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: type || 'application/octet-stream' }); };
  const ago = t => { const s = (Date.now() - t) / 1000; if (s < 60) return 'now'; if (s < 3600) return Math.floor(s / 60) + 'm'; const d = new Date(t); return s < 86400 && d.getDate() === new Date().getDate() ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' }); };
  const linkify = t => esc(t).replace(/(https?:\/\/[^\s<]+)/g, '<a href="#" data-url="$1">$1</a>').replace(/\n/g, '<br>');

  // ---------- icons ----------
  Object.assign(I.A, {
    mail: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="tmg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb36b"/><stop offset="1" stop-color="#ff5f6d"/></linearGradient></defs><rect x="4" y="9" width="40" height="30" rx="6" fill="url(#tmg)"/><path d="M6 13l18 13 18-13" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="38" cy="11" r="6" fill="#2f5de1" stroke="#fff" stroke-width="2"/></svg>`,
    store: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="tsg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a3d"/><stop offset=".55" stop-color="#e0447a"/><stop offset="1" stop-color="#7a5cff"/></linearGradient></defs><path d="M8 17h32l-2 22a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="url(#tsg)"/><path d="M17 17v-3a7 7 0 0 1 14 0v3" fill="none" stroke="#7a5cff" stroke-width="3" stroke-linecap="round"/><path d="M24 23l7 12H17z" fill="#fff" opacity=".95"/><path d="M24 23l3.5 6h-7z" fill="#ffd23d"/></svg>`
  });

  // =====================================================================================
  // TriMail — family mail for Adithya, Tarun and Arjun (Firebase: trimangeesMail/)
  // =====================================================================================
  const MF = Fire('trimangeesMail');
  const Mail = {
    data: { msgs: {}, outbox: [], drafts: [], seen: 0 }, user: null, stop: null, online: true,
    file: () => `/Users/${me()}/.tri/mail.json`,
    async open() {
      if (this.user === me()) return; this.user = me(); if (this.stop) this.stop();
      this.data = { msgs: {}, outbox: [], drafts: [], seen: 0, ...(await API.readJSON(this.file(), {})) };
      await this.sync(true);
      if (!API.demo) try { this.stop = MF.watch('box/' + me(), () => this.sync()); } catch {}
      clearInterval(this.timer); this.timer = setInterval(() => { this.flush(); if (!this.online) this.sync(); }, 30000);
    },
    save: Tri.debounce(function () { if (me()) API.writeJSON(Mail.file(), Mail.data).catch(() => {}); }, 400),
    async sync(first) {
      if (!me()) return;
      let box;
      try { box = (await MF.get('box/' + me())) || {}; this.online = true; } catch { this.online = false; Bus.emit('mail'); return; }
      const before = this.data.msgs; this.data.msgs = box;
      const fresh = Object.entries(box).filter(([id, m]) => m.folder === 'inbox' && !m.read && !before[id] && m.t > (this.data.seen || 0));
      for (const [id, m] of fresh.slice(-3)) {
        Notify.push({ app: 'TriMail', icon: I.A.mail(), title: m.from + ': ' + (m.subject || '(no subject)'), body: (m.body || '').slice(0, 120), timeout: 12000,
          actions: [{ label: 'Open', primary: true, run: () => Apps.open('mail', { open: id }) }, { label: 'Reply', run: () => Apps.open('mail', { reply: id }) }] });
      }
      if (fresh.length) this.data.seen = Math.max(...fresh.map(([, m]) => m.t));
      this.save(); this.flush(); Bus.emit('mail');
    },
    unread() { return Object.values(this.data.msgs).filter(m => m.folder === 'inbox' && !m.read).length; },
    async send(msg) {
      // msg: { to: [], subject, body, attachments: [{ name, size, type, b64 }] , replyTo }
      const id = uid(); const t = Date.now(); const atts = [];
      for (const a of msg.attachments || []) { const key = uid(); atts.push({ name: a.name, size: a.size, type: a.type, key, b64: a.b64 }); }
      const base = { id, from: me(), to: msg.to, subject: msg.subject, body: msg.body, t, replyTo: msg.replyTo || null, attachments: atts.map(({ b64, ...x }) => x) };
      const job = { base, atts, tries: 0 };
      try { await this.deliver(job); } catch { this.data.outbox.push(job); this.save(); this.data.msgs[id] = { ...base, folder: 'sent', read: true, pending: true }; Bus.emit('mail'); return { queued: true }; }
      return { ok: true };
    },
    async deliver({ base, atts }) {
      for (const a of atts) if (a.b64) await MF.put('files/' + a.key, { name: a.name, type: a.type, data: a.b64 });
      for (const to of [...new Set(base.to)]) if (to !== base.from) await MF.put(`box/${to}/${base.id}`, { ...base, folder: 'inbox', read: false, starred: false });
      await MF.put(`box/${base.from}/${base.id}`, { ...base, folder: base.to.includes(base.from) ? 'inbox' : 'sent', read: true, starred: false });
    },
    async flush() {
      if (!this.data.outbox.length) return;
      const left = [];
      for (const job of this.data.outbox) { try { await this.deliver(job); } catch { left.push(job); } }
      const sent = this.data.outbox.length - left.length; this.data.outbox = left; this.save();
      if (sent) { Notify.push({ app: 'TriMail', icon: I.A.mail(), title: `Sent ${sent} waiting message${sent > 1 ? 's' : ''}`, silent: true }); this.sync(); }
    },
    async update(id, patch) { Object.assign(this.data.msgs[id] || {}, patch); Bus.emit('mail'); this.save(); try { await MF.patch(`box/${me()}/${id}`, patch); } catch {} },
    async remove(id) { const m = this.data.msgs[id]; delete this.data.msgs[id]; Bus.emit('mail'); this.save(); try { await MF.del(`box/${me()}/${id}`); } catch {} return m; },
    async attachment(a) { const cache = `/Users/${me()}/.tri/mail-files/${a.key}`; try { if (await API.exists(cache)) return (await fetch(API.url(cache))).blob(); } catch {} const f = await MF.get('files/' + a.key); if (!f) throw new Error('Attachment not found'); const b = fromB64(f.data, f.type); API.write(cache, b).catch(() => {}); return b; }
  };
  window.TriMailService = Mail;
  setInterval(() => { if (me() && !API.demo && Mail.user !== me()) Mail.open().catch(() => {}); }, 3000);

  Apps.register('mail', {
    name: 'TriMail', keywords: 'mail email inbox message family letter', icon: () => I.A.mail(), width: 1120, height: 700, single: true,
    launch(win, args) {
      let folder = 'inbox', current = null, q = '', compose = null;
      const FOLDERS = [['inbox', 'Inbox', I.U.inbox], ['starred', 'Starred', I.U.star], ['sent', 'Sent', I.U.send], ['drafts', 'Drafts', I.U.pen], ['trash', 'Trash', I.U.trash]];
      const nav = h('div', { class: 'sidenav', style: { width: '210px' } }); const listEl = h('div', { class: 'ml-list' }); const read = h('div', { class: 'ml-read' });
      const search = h('input', { class: 'input', placeholder: 'Search mail', style: { margin: '10px', width: 'calc(100% - 20px)' }, oninput: e => { q = e.target.value.toLowerCase(); drawList(); } });
      win.body.append(h('div', { class: 'split' }, nav, h('div', { class: 'ml-mid' }, search, listEl), read));
      const msgs = () => Object.values(Mail.data.msgs).sort((a, b) => b.t - a.t);
      const inFolder = f => f === 'drafts' ? Mail.data.drafts.map(d => ({ ...d, draft: true })) : msgs().filter(m => f === 'starred' ? m.starred && m.folder !== 'trash' : m.folder === f);
      function drawNav() {
        nav.innerHTML = '';
        nav.append(h('button', { class: 'btn primary', style: { margin: '4px 4px 12px', justifyContent: 'center' }, html: I.U.pen + 'New mail', onclick: () => openCompose() }));
        for (const [k, t, ic] of FOLDERS) { const n = k === 'inbox' ? Mail.unread() : k === 'drafts' ? Mail.data.drafts.length : 0;
          nav.append(h('div', { class: 'navi' + (folder === k ? ' on' : ''), html: ic + esc(t) + (n ? `<span class="ml-count">${n}</span>` : ''), onclick: () => { folder = k; current = null; compose = null; drawAll(); } })); }
        nav.append(h('div', { class: 'navsep' }), h('div', { class: 'small muted', style: { padding: '6px 10px', lineHeight: 1.5 }, html: API.demo ? 'Demo mode — mail is not sent.' : Mail.online ? `Signed in as <b>${esc(me())}</b>.<br>Mail between Adithya, Tarun and Arjun.` : '⚠️ Offline — new mail waits in the outbox and sends when you are back online.' }),
          ...(Mail.data.outbox.length ? [h('div', { class: 'small', style: { padding: '0 10px', color: '#ffb02e' }, text: `${Mail.data.outbox.length} waiting to send` })] : []));
      }
      function drawList() {
        listEl.innerHTML = '';
        const l = inFolder(folder).filter(m => !q || `${m.from} ${(m.to || []).join(' ')} ${m.subject} ${m.body}`.toLowerCase().includes(q));
        if (!l.length) listEl.append(h('div', { class: 'empty', text: q ? 'No mail matches.' : folder === 'inbox' ? 'No mail yet. Send one to Tarun or Arjun!' : 'Nothing here.' }));
        for (const m of l) {
          const who = folder === 'sent' || m.draft ? 'To: ' + ((m.to || []).join(', ') || '—') : m.from;
          const row = h('div', { class: 'ml-row' + (m.read === false ? ' unread' : '') + (current === m.id ? ' on' : ''), onclick: () => { if (m.draft) return openCompose(m); current = m.id; compose = null; if (m.read === false) Mail.update(m.id, { read: true }); drawAll(); } },
            h('div', { class: 'avatar', style: { '--c': colorOf(m.draft || folder === 'sent' ? (m.to || [])[0] : m.from), width: '34px', height: '34px', fontSize: '14px', flex: 'none' }, text: (who.replace('To: ', '')[0] || '?') }),
            h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { style: { display: 'flex', gap: '6px' } }, h('b', { class: 'ml-who', text: who }), h('span', { class: 'muted small', style: { marginLeft: 'auto', flex: 'none' }, text: m.pending ? 'Waiting…' : ago(m.t) })),
              h('div', { class: 'ml-subj', text: (m.subject || '(no subject)') }), h('div', { class: 'ml-snip', text: (m.body || '').replace(/\s+/g, ' ').slice(0, 90) })),
            m.starred ? h('span', { html: I.U.star2, style: { width: '14px', color: '#ffb02e', flex: 'none' } }) : null, (m.attachments || []).length ? h('span', { html: I.U.clip, style: { width: '14px', flex: 'none', opacity: .7 } }) : null);
          listEl.append(row);
        }
      }
      function drawRead() {
        read.innerHTML = '';
        if (compose) return read.append(compose.el);
        const m = current && Mail.data.msgs[current];
        if (!m) { read.append(h('div', { class: 'empty', html: `<div style="width:90px;margin:0 auto 12px;opacity:.85">${I.A.mail()}</div>Pick a message to read it.` })); return; }
        const tb = h('div', { class: 'toolbar', style: { gap: '4px' } },
          h('button', { class: 'tbb', html: I.U.reply + 'Reply', onclick: () => reply(m) }), h('button', { class: 'tbb', html: I.U.users + 'Reply all', onclick: () => reply(m, true) }), h('button', { class: 'tbb', html: I.U.fwd + 'Forward', onclick: () => openCompose({ subject: 'Fwd: ' + (m.subject || ''), body: `\n\n---------- Forwarded from ${m.from} ----------\n${m.body || ''}`, to: [] }) }),
          h('div', { class: 'sep' }), h('button', { class: 'tbb', html: (m.starred ? I.U.star2 : I.U.star) + (m.starred ? 'Starred' : 'Star'), onclick: () => { Mail.update(m.id, { starred: !m.starred }); } }),
          h('button', { class: 'tbb', html: I.U.inbox + 'Mark unread', onclick: () => { Mail.update(m.id, { read: false }); current = null; drawAll(); } }),
          m.folder === 'trash' ? h('button', { class: 'tbb', html: I.U.restart + 'Restore', onclick: () => { Mail.update(m.id, { folder: m.from === me() && !(m.to || []).includes(me()) ? 'sent' : 'inbox' }); current = null; } }) : null,
          h('button', { class: 'tbb', html: I.U.trash + (m.folder === 'trash' ? 'Delete forever' : 'Delete'), onclick: async () => { if (m.folder === 'trash') { if (await confirmBox('Delete forever?', 'This message is removed for good.', win.body, 'Delete')) { await Mail.remove(m.id); current = null; drawAll(); } } else { Mail.update(m.id, { folder: 'trash' }); current = null; } } }));
        const body = h('div', { class: 'ml-body', html: linkify(m.body || '') });
        body.addEventListener('click', e => { const a = e.target.closest('a[data-url]'); if (a) { e.preventDefault(); Apps.open('browser', { url: a.dataset.url }); } });
        const atts = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', margin: '0 26px 20px' } }, (m.attachments || []).map(a => h('div', { class: 'ml-att' },
          h('div', { html: I.fileIcon(a.name), style: { width: '30px', height: '30px', flex: 'none' } }), h('div', { style: { minWidth: 0 } }, h('b', { text: a.name }), h('small', { class: 'muted', text: fmtSize(a.size) })),
          h('button', { class: 'tbb', title: 'Save to Downloads', html: I.U.download, onclick: () => saveAtt(a, false) }), h('button', { class: 'tbb', title: 'Open', html: I.U.open, onclick: () => saveAtt(a, true) }))));
        read.append(tb, h('div', { style: { overflowY: 'auto', flex: 1 } },
          h('h2', { class: 'ml-h', text: m.subject || '(no subject)' }),
          h('div', { class: 'ml-from' }, h('div', { class: 'avatar', style: { '--c': colorOf(m.from), width: '40px', height: '40px', fontSize: '16px' }, text: m.from[0] }),
            h('div', {}, h('b', { text: m.from }), h('div', { class: 'small muted', text: 'To: ' + (m.to || []).join(', ') + ' · ' + new Date(m.t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) }))),
          body, atts));
      }
      async function saveAtt(a, open) {
        try {
          const b = await Mail.attachment(a); const dir = `/Users/${me()}/Downloads`; const p = await TriNew.uniquePath(dir, a.name); await API.write(p, b); Bus.emit('fs:changed', dir);
          if (open) Tri.openFile(p); else Notify.push({ app: 'TriMail', icon: I.A.mail(), title: 'Saved to Downloads', body: baseName(p), silent: true, actions: [{ label: 'Open', primary: true, run: () => Tri.openFile(p) }] });
        } catch (e) { Notify.push({ title: 'Couldn\'t get the attachment', body: e.message }); }
      }
      function reply(m, all) {
        const to = all ? [...new Set([m.from, ...(m.to || [])])].filter(x => x !== me()) : [m.from === me() ? (m.to || [])[0] : m.from];
        openCompose({ to, subject: /^re:/i.test(m.subject || '') ? m.subject : 'Re: ' + (m.subject || ''), body: `\n\nOn ${new Date(m.t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}, ${m.from} wrote:\n` + (m.body || '').split('\n').map(l => '> ' + l).join('\n'), replyTo: m.id });
      }
      function openCompose(pre = {}) {
        const to = new Set(pre.to || []); const atts = [...(pre.attachments || [])]; const draftId = pre.draft ? pre.id : uid();
        const chips = h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } });
        const drawChips = () => { chips.innerHTML = ''; for (const f of FAMILY) chips.append(h('button', { class: 'ml-chip' + (to.has(f.name) ? ' on' : ''), style: { '--c': f.color }, html: `<span class="avatar" style="--c:${f.color};width:20px;height:20px;font-size:10px">${f.name[0]}</span>${f.name}${f.name === me() ? ' (me)' : ''}`, onclick: () => { to.has(f.name) ? to.delete(f.name) : to.add(f.name); drawChips(); } })); };
        drawChips();
        const subj = h('input', { class: 'input', placeholder: 'Subject', value: pre.subject || '', style: { width: '100%' } });
        const body = h('textarea', { class: 'input ml-text', placeholder: 'Write your message…', value: pre.body || '' }); body.value = pre.body || '';
        const attList = h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } });
        const drawAtts = () => { attList.innerHTML = ''; atts.forEach((a, i) => attList.append(h('div', { class: 'ml-att small' }, h('div', { html: I.fileIcon(a.name), style: { width: '22px', height: '22px' } }), h('span', { text: `${a.name} · ${fmtSize(a.size)}` }), h('button', { class: 'tbb', html: I.U.close, onclick: () => { atts.splice(i, 1); drawAtts(); } })))); };
        drawAtts();
        const addBlob = async (name, blob) => { const total = atts.reduce((s, a) => s + a.size, 0) + blob.size; if (blob.size > 5e6) return Notify.push({ title: 'Attachment too big', body: name + ' is over 5 MB. Put big files on the pendrive instead.' }); if (total > 10e6) return Notify.push({ title: 'Too many attachments', body: 'One mail can carry up to 10 MB.' }); atts.push({ name, size: blob.size, type: blob.type, b64: await toB64(blob) }); drawAtts(); };
        const status = h('span', { class: 'muted small' });
        const doSend = async () => {
          if (!to.size) return Notify.push({ title: 'Who is it for?', body: 'Pick Adithya, Tarun or Arjun at the top.' });
          if (API.demo) return Notify.push({ title: 'Demo mode', body: 'Mail is sent for real inside TrimangeesOS Max on your PC.' });
          status.textContent = 'Sending…';
          try { const r = await Mail.send({ to: [...to], subject: subj.value.trim(), body: body.value, attachments: atts, replyTo: pre.replyTo });
            Mail.data.drafts = Mail.data.drafts.filter(d => d.id !== draftId); Mail.save();
            Notify.push({ app: 'TriMail', icon: I.A.mail(), title: r.queued ? 'Saved to the outbox' : 'Sent', body: r.queued ? 'You are offline. It sends by itself when the internet is back.' : 'To ' + [...to].join(', '), silent: true, timeout: 3000 });
            compose = null; folder = 'sent'; current = null; drawAll();
          } catch (e) { status.textContent = 'Couldn\'t send: ' + e.message; }
        };
        const saveDraft = () => { const d = { id: draftId, to: [...to], subject: subj.value, body: body.value, attachments: atts, t: Date.now() }; Mail.data.drafts = [d, ...Mail.data.drafts.filter(x => x.id !== draftId)]; Mail.save(); };
        const el = h('div', { class: 'ml-compose' },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, h('b', { text: pre.replyTo ? 'Reply' : 'New mail', style: { fontSize: '18px' } }), h('div', { style: { flex: 1 } }), status),
          h('div', { class: 'small muted', text: 'To' }), chips, subj, body, attList,
          h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
            h('button', { class: 'btn primary', html: I.U.send + 'Send', onclick: doSend }),
            h('button', { class: 'btn', html: I.U.clip + 'Attach', onclick: e => menu(e.clientX, e.clientY - 80, [
              { label: 'From the pendrive', icon: I.A.drive(), run: async () => { const p = await filePicker({ host: win.body, start: `/Users/${me()}/Documents` }); if (p) addBlob(baseName(p), await (await fetch(API.url(p))).blob()); } },
              { label: 'From this PC', icon: I.U.upload, run: () => { const f = h('input', { type: 'file', multiple: true, style: { display: 'none' } }); f.onchange = async () => { for (const x of f.files) await addBlob(x.name, x); f.remove(); }; document.body.append(f); f.click(); } }]) }),
            h('div', { style: { flex: 1 } }),
            h('button', { class: 'btn', text: 'Save draft', onclick: () => { saveDraft(); Notify.push({ title: 'Draft saved', silent: true, timeout: 2000 }); drawNav(); } }),
            h('button', { class: 'btn', text: 'Discard', onclick: async () => { if (body.value.trim() && !(await confirmBox('Discard this mail?', '', win.body, 'Discard'))) return; Mail.data.drafts = Mail.data.drafts.filter(d => d.id !== draftId); Mail.save(); compose = null; drawAll(); } })));
        body.addEventListener('keydown', e => { if (e.ctrlKey && e.key === 'Enter') doSend(); });
        compose = { el }; current = null; drawAll(); setTimeout(() => (to.size ? body : subj).focus(), 50);
        if (pre.replyTo || to.size) { body.setSelectionRange(0, 0); }
      }
      function drawAll() { drawNav(); drawList(); drawRead(); WM.setTitle(win, 'TriMail' + (Mail.unread() ? ` (${Mail.unread()})` : '')); }
      const off = Bus.on('mail', () => { if (win.el.isConnected) { drawNav(); drawList(); if (!compose) drawRead(); WM.setTitle(win, 'TriMail' + (Mail.unread() ? ` (${Mail.unread()})` : '')); } });
      win.onclose = () => { off(); };
      const handle = a => { if (a.open) { folder = 'inbox'; current = a.open; compose = null; if (Mail.data.msgs[a.open]) Mail.update(a.open, { read: true }); drawAll(); } if (a.reply && Mail.data.msgs[a.reply]) { Mail.update(a.reply, { read: true }); reply(Mail.data.msgs[a.reply]); } if (a.compose) openCompose(a.compose); };
      win.onargs = handle;
      drawAll(); Mail.open().then(() => { drawAll(); handle(args); }).catch(() => handle(args));
    }
  });

  // =====================================================================================
  // TrimangeesStore — the family app store (Firebase: trimangeesStore/)
  // =====================================================================================
  const SF = Fire('trimangeesStore');
  const CHUNK = 4 * 1024 * 1024;
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'app';
  const norm = s => (s || '').toLowerCase().replace(/\.html?$/, '').replace(/[^a-z0-9]/g, '');
  const CATS = ['Games', 'Learning', 'Storms & weather', 'Tools', 'Creative', 'Family & chat'];
  // Adithya's Trimangees apps (made as single-file HTML apps outside TrimangeesOS Max)
  // 2.9.9: these come inside TrimangeesOS (shell/store-apps) and install with one click — none are pre-installed
  const BUNDLED = ['TriNote', 'Trimangees Drift', 'TriGlissent', 'TrimangeeLang IDE', 'TriMind', 'TRiKNOW', 'Trimangeepedia', 'TriDB'];
  const COLLECTION = [
    ['TriVault', 'Encrypted notes vault with a separate login for each of you', 'Tools'], ['TriMemories', 'Write to your future self — sealed until the date you pick', 'Family & chat'],
    ['TRiPET', 'A virtual pet to look after', 'Games'], ['TriCreature', 'A creature from Universe 3 that grows as you care for it', 'Games'], ['TriPlant', 'Real plant care tied to the weather in Whitefield', 'Learning'],
    ['TRiSIM', 'Physics sandbox', 'Learning'], ['TriMind', 'Train a real neural network by drawing digits', 'Learning'], ['Trimangeepedia', 'Encyclopedias: astronomy, clouds, elements, flights, rocks and more', 'Learning'],
    ['TRiSTORM', 'Live storm-tracking dashboard with radar and alerts', 'Storms & weather'], ['Trimangees Weather', 'Weather and radar dashboard', 'Storms & weather'], ['TriHail', 'Hail tracking from ArcusStore', 'Storms & weather'],
    ['TriCOMIC', 'Panel-based comic and storyboard maker', 'Creative'], ['TRiFORMS', 'Build and fill in forms', 'Tools'], ['Trimangees Drift', 'Flowing stories, like Sway', 'Creative'], ['TriGlissent', 'Turn spreadsheets into apps with no code', 'Tools'],
    ['TRiDOCS', 'Documents', 'Tools'], ['TRiSHEETS', 'Spreadsheets', 'Tools'], ['TRiSLIDES', 'Slide decks', 'Tools'], ['TRiDRAW', 'Drawing', 'Creative'],
    ['TriNote', 'Notebooks, sections and pages', 'Tools'], ['TriDB', 'Firebase database browser and pendrive sync', 'Tools'], ['TriLanguageMaker', 'Build the Trimangees language', 'Learning'],
    ['TrimangeeLang IDE', 'Code in TrimangeeLang — code for babies', 'Learning'], ['ChatTrimangees', 'Family chat', 'Family & chat'], ['TriMail (classic)', 'Your original TriMail app', 'Family & chat'], ['TRiKNOW', 'Knowledge base and home dashboard', 'Tools']
  ];
  const Store = {
    cat: null, async catalog(force) {
      if (this.cat && !force) return this.cat;
      try { this.cat = (await SF.get('catalog')) || {}; this.online = true; API.writeJSON('/Apps/store-cache.json', this.cat).catch(() => {}); }
      catch { this.online = false; this.cat = await API.readJSON('/Apps/store-cache.json', {}); }
      return this.cat;
    },
    async installed() { return API.readJSON('/Apps/apps.json', []); },
    async install(id, onStep) {
      const c = (await this.catalog())[id]; if (!c) throw new Error('Not in the store');
      let html = ''; for (let i = 0; i < c.parts; i++) { onStep && onStep(i, c.parts); const part = await SF.get(`files/${id}/${i}`); if (typeof part !== 'string') throw new Error('Download failed'); html += part; }
      const file = await TriStoreAPI.install(c.name, c.file || id + '.html', html, c.icon || TriStoreUtil.iconFromHtml(html), { storeId: id, version: c.version, desc: c.desc, category: c.category });
      return file;
    },
    async publish({ name, desc, category, html, icon, file, version }) {
      const id = slug(name); const parts = Math.max(1, Math.ceil(html.length / CHUNK));
      for (let i = 0; i < parts; i++) await SF.put(`files/${id}/${i}`, html.slice(i * CHUNK, (i + 1) * CHUNK));
      const old = (await this.catalog())[id];
      const rec = { id, name, desc, category, version, file, parts, size: new Blob([html]).size, icon: icon && icon.length < 60000 ? icon : null, publisher: me(), updated: Date.now(), created: (old && old.created) || Date.now() };
      await SF.put('catalog/' + id, rec); this.cat = null; return rec;
    }
  };
  const bumpVer = v => { const p = String(v || '1.0').split('.').map(Number); p[p.length - 1]++; return p.join('.'); };
  const newer = (a, b) => { const x = String(a || 0).split('.').map(Number), y = String(b || 0).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };

  Apps.register('store', {
    name: 'TrimangeesStore', keywords: 'store install apps html market trimangees family publish', icon: () => I.A.store(), width: 1120, height: 720, single: true,
    launch(win, args) {
      let tab = 'library', catF = 'All', q = '', libCat = 'All';
      const tabs = h('div', { class: 'st-tabs' }); const main = h('div', { style: { flex: 1, overflowY: 'auto' } });
      win.body.append(tabs, main);
      win.onargs = a => { if (a.install) installFromPath(a.install); if (a.tab) { tab = a.tab; draw(); } };
      const T = [['library', 'Library'], ['discover', 'Family apps'], ['collection', 'Trimangees collection'], ['installed', 'Installed'], ['find', 'Find on pendrive']];
      function drawTabs() { tabs.innerHTML = ''; tabs.append(h('div', { class: 'st-logo', html: I.A.store() + '<b>Trimangees<span>Store</span></b>' })); for (const [k, t] of T) tabs.append(h('button', { class: 'st-tab' + (tab === k ? ' on' : ''), text: t, onclick: () => { tab = k; draw(); } }));
        tabs.append(h('div', { style: { flex: 1 } }), h('input', { class: 'input', placeholder: 'Search apps', value: q, style: { width: '220px' }, oninput: Tri.debounce(e => { q = e.target.value.toLowerCase(); draw(true); }, 200) })); }
      const appIcon = (icon, size = 48) => `<div style="width:${size}px;height:${size}px;flex:none">${icon ? `<img src="${icon}" style="width:${size}px;height:${size}px;border-radius:${size / 5}px">` : I.A.htmlapp()}</div>`;
      let drawTok = 0;
      async function draw(keepTabs) {
        const tok = ++drawTok; if (!keepTabs) drawTabs();
        const box = h('div', { style: { padding: '0 30px 30px' } });
        if (tab === 'find') { main.innerHTML = ''; main.append(box); }
        if (tab === 'library') await TriLibrary.render(box, { q, cat: libCat, set: o => { libCat = o.cat; draw(true); }, redraw: () => draw(true) }); else if (tab === 'discover') await drawDiscover(box); else if (tab === 'collection') await drawCollection(box); else if (tab === 'installed') await drawInstalled(box); else await drawFind(box);
        if (tok !== drawTok) return;
        if (box.parentNode !== main) { const st = main.scrollTop; main.innerHTML = ''; main.append(box); if (keepTabs) main.scrollTop = st; }
      }
      draw = Tri.serial(draw);
      function hero(box) {
        box.append(h('div', { class: 'st-hero' },
          h('div', {}, h('div', { style: { fontSize: '30px', fontWeight: 700 }, text: 'Apps made by the Trimangees' }), h('div', { style: { opacity: .9, maxWidth: '560px', marginTop: '6px', lineHeight: 1.5 }, text: 'Install apps that Adithya, Tarun and Arjun publish, with one click. Anything you install lives on your pendrive and opens in its own window.' }),
            h('div', { style: { display: 'flex', gap: '10px', marginTop: '16px' } }, h('button', { class: 'btn primary', html: I.U.upload + 'Publish an app', onclick: () => publishPick() }), h('button', { class: 'btn st-ghost', html: I.U.refresh + 'Refresh', onclick: async () => { await Store.catalog(true); draw(); } }))),
          h('div', { html: I.A.store(), class: 'st-hero-art' })));
      }
      async function drawDiscover(box) {
        hero(box);
        const cat = await Store.catalog(); const inst = await Store.installed();
        if (!Store.online) box.append(h('div', { class: 'card small', style: { padding: '10px 14px', marginBottom: '12px', borderLeft: '4px solid #ffb02e' }, text: 'Offline — showing the apps from the last time you were online. Installing needs the internet.' }));
        const cats = h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' } }, ['All', ...CATS].map(c => h('button', { class: 'ml-chip' + (catF === c ? ' on' : ''), text: c, onclick: () => { catF = c; draw(true); } })));
        box.append(cats);
        const list = Object.values(cat).filter(a => (catF === 'All' || a.category === catF) && (!q || `${a.name} ${a.desc}`.toLowerCase().includes(q))).sort((a, b) => b.updated - a.updated);
        if (!list.length) { box.append(h('div', { class: 'card', style: { padding: '22px' }, html: Object.keys(cat).length ? 'No apps match.' : `<b>The store is empty so far.</b><div class="muted" style="margin-top:6px;line-height:1.6">Publish the first app: open the <b>Trimangees collection</b> tab, add an app's .html file from your pendrive, and say yes to sharing it. Tarun and Arjun will see it here straight away.</div>` })); return; }
        const grid = h('div', { class: 'st-grid' });
        for (const a of list) grid.append(card(a, inst.find(x => x.storeId === a.id) || inst.find(x => norm(x.name) === norm(a.name))));
        box.append(grid);
      }
      function card(a, local) {
        const upd = local && local.storeId === a.id && newer(a.version, local.version);
        const btn = h('button', { class: 'btn' + (local && !upd ? '' : ' primary'), style: { minWidth: '92px', justifyContent: 'center' }, text: upd ? 'Update' : local ? 'Open' : 'Install', onclick: async () => {
          if (local && !upd) return Apps.open('x:' + local.file);
          btn.disabled = true; const label = btn.textContent;
          try { const f = await Store.install(a.id, (i, n) => { btn.textContent = n > 1 ? `${Math.round(i / n * 100)}%` : 'Installing…'; }); Notify.push({ app: 'TrimangeesStore', icon: I.A.store(), title: `${a.name} ${upd ? 'updated' : 'installed'}`, body: 'Find it in Start.', actions: [{ label: 'Open', primary: true, run: () => Apps.open('x:' + f) }] }); draw(true); }
          catch (e) { btn.disabled = false; btn.textContent = label; Notify.push({ title: 'Couldn\'t install ' + a.name, body: e.message }); } } });
        return h('div', { class: 'card st-card' },
          h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center' }, html: appIcon(a.icon) }, h('div', { style: { minWidth: 0, flex: 1 } }, h('b', { class: 'st-name', text: a.name }), h('div', { class: 'small muted', text: `${a.category || 'App'} · v${a.version || '1.0'}` }))),
          h('div', { class: 'small st-desc', text: a.desc || 'No description yet.' }),
          h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: 'auto' } }, h('span', { class: 'avatar', style: { '--c': colorOf(a.publisher), width: '22px', height: '22px', fontSize: '11px' }, text: (a.publisher || '?')[0] }),
            h('span', { class: 'small muted', style: { flex: 1 }, text: `${a.publisher || '—'} · ${fmtSize(a.size || 0)}` }), btn));
      }
      async function drawCollection(box) {
        box.append(h('h2', { class: 'pgtitle', style: { margin: '22px 0 4px' }, text: 'The Trimangees collection' }),
          h('div', { class: 'muted', style: { marginBottom: '16px', maxWidth: '720px', lineHeight: 1.5 }, text: 'Every Trimangees app in one place. Apps already in the store install with one click. For the others, press Add file and pick its .html from your pendrive — you can share it in the store so everyone gets it.' }));
        const cat = await Store.catalog(); const inst = await Store.installed();
        const byName = n => Object.values(cat).find(c => norm(c.name) === norm(n) || norm(c.name).startsWith(norm(n)));
        const grid = h('div', { class: 'st-grid' });
        let have = 0;
        for (const [name, desc, category] of COLLECTION) {
          if (q && !`${name} ${desc}`.toLowerCase().includes(q)) continue;
          const local = inst.find(x => norm(x.name) === norm(name) || norm(x.file) === norm(name) || norm(x.name).startsWith(norm(name.replace(/\s*\(.*\)/, '')))); const remote = byName(name);
          if (local) have++;
          if (remote) { grid.append(card({ ...remote, desc: remote.desc || desc }, local)); continue; }
          grid.append(h('div', { class: 'card st-card' + (local ? '' : ' st-missing') },
            h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center' }, html: appIcon(local && local.iconData) }, h('div', { style: { minWidth: 0, flex: 1 } }, h('b', { class: 'st-name', text: name }), h('div', { class: 'small muted', text: category }))),
            h('div', { class: 'small st-desc', text: desc }),
            h('div', { style: { display: 'flex', gap: '6px', marginTop: 'auto', justifyContent: 'flex-end' } },
              local ? h('button', { class: 'btn', text: 'Share in store', onclick: async () => publishInstalled(local, { desc, category }) }) : null,
              local ? h('button', { class: 'btn primary', text: 'Open', onclick: () => Apps.open('x:' + local.file) })
                : BUNDLED.includes(name) ? h('button', { class: 'btn primary', html: I.U.plus + 'Install', onclick: async e => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Installing…';
                    try { const html = await (await fetch('/store-apps/' + encodeURIComponent(name) + '.html', { cache: 'no-store' })).text(); if (html.length < 200) throw new Error('missing');
                      const f = await TriStoreAPI.install(name, name + '.html', html, TriStoreUtil.iconFromHtml ? TriStoreUtil.iconFromHtml(html) : null, { desc, category, bundled: true, version: '2.9.9' });
                      Notify.push({ app: 'TrimangeesStore', icon: I.A.store(), title: name + ' installed', actions: [{ label: 'Open', primary: true, run: () => Apps.open('x:' + f) }] }); draw(true); }
                    catch (err) { b.disabled = false; b.textContent = 'Install'; Notify.push({ title: 'Couldn\'t install ' + name, body: err.message }); } } })
                : h('button', { class: 'btn primary', html: I.U.plus + 'Add file', onclick: () => addFile(name, desc, category) }))));
        }
        box.append(h('div', { class: 'small muted', style: { marginBottom: '10px' }, text: `${have} of ${COLLECTION.length} installed` }), grid);
      }
      async function addFile(name, desc, category) {
        const p = await filePicker({ title: `Choose the .html file for ${name}`, host: win.body, start: `/Users/${me()}/Downloads`, filter: ['html', 'htm'] }); if (!p) return;
        const html = await API.readText(p); const icon = TriStoreUtil.iconFromHtml(html);
        const file = await TriStoreAPI.install(name, baseName(p), html, icon, { desc, category });
        Notify.push({ app: 'TrimangeesStore', icon: I.A.store(), title: name + ' installed', actions: [{ label: 'Open', primary: true, run: () => Apps.open('x:' + file) }] });
        if (!API.demo && await confirmBox('Share ' + name + ' in TrimangeesStore?', 'Tarun and Arjun (and your other computers) can then install it with one click.', win.body, 'Share')) await doPublish({ name, desc, category, html, icon, file });
        draw(true);
      }
      async function doPublish(info) {
        const old = (await Store.catalog())[slug(info.name)];
        if (old && old.publisher !== me() && !(await confirmBox(`Replace ${old.name}?`, `${old.publisher} already published an app with this name. Publishing replaces it for everyone.`, win.body, 'Replace'))) return;
        if (info.html.length > 40e6) return Notify.push({ title: 'App too large', body: 'Apps up to 40 MB can be shared in the store.' });
        const n = Notify.push({ app: 'TrimangeesStore', icon: I.A.store(), title: 'Publishing ' + info.name + '…', silent: true, timeout: 2500 });
        try { const rec = await Store.publish({ ...info, version: info.version || (old ? bumpVer(old.version) : '1.0') });
          const list = await Store.installed(); const l = list.find(x => x.file === info.file); if (l) { l.storeId = rec.id; l.version = rec.version; await API.writeJSON('/Apps/apps.json', list); }
          Notify.push({ app: 'TrimangeesStore', icon: I.A.store(), title: `${info.name} v${rec.version} is in the store`, body: 'Everyone in the family can install it now.' });
        } catch (e) { Notify.push({ title: 'Publishing failed', body: e.message + ' — check the internet, and that the Firebase rules allow writing to trimangeesStore.' }); }
        draw(true);
      }
      async function publishInstalled(a, defaults = {}) {
        const html = await API.readText('/Apps/' + a.file).catch(() => null); if (html == null) return Notify.push({ title: 'App file is missing' });
        const old = Object.values(await Store.catalog()).find(c => c.id === a.storeId || norm(c.name) === norm(a.name));
        const nameI = h('input', { class: 'input', value: a.name }); const descI = h('textarea', { class: 'input', style: { height: '70px', padding: '8px' }, placeholder: 'What does it do? (one or two lines)' }); descI.value = a.desc || defaults.desc || (old && old.desc) || '';
        const catI = h('select', { class: 'select' }, CATS.map(c => h('option', { value: c, text: c, selected: c === (a.category || defaults.category || (old && old.category) || 'Tools') })));
        const verI = h('input', { class: 'input', value: old ? bumpVer(old.version) : (a.version || '1.0'), style: { width: '100px' } });
        const ok = await Tri.dialog({ title: old ? 'Publish an update' : 'Publish to TrimangeesStore', host: win.body, body: h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px', width: '420px' } }, h('span', { class: 'small muted', text: 'Name' }), nameI, h('span', { class: 'small muted', text: 'Description' }), descI, h('div', { style: { display: 'flex', gap: '10px' } }, h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' } }, h('span', { class: 'small muted', text: 'Category' }), catI), h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } }, h('span', { class: 'small muted', text: 'Version' }), verI)), h('div', { class: 'small muted', text: `${fmtSize(new Blob([html]).size)} · stored in Firebase (trimangeesStore)` })),
          buttons: [{ label: 'Publish', primary: true, value: 'ok' }, { label: 'Cancel', value: null }] });
        if (ok !== 'ok') return;
        await doPublish({ name: nameI.value.trim() || a.name, desc: descI.value.trim(), category: catI.value, html, icon: a.iconData, file: a.file, version: verI.value.trim() || '1.0' });
      }
      async function publishPick() {
        const inst = await Store.installed();
        if (!inst.length) { tab = 'collection'; draw(); return Notify.push({ title: 'Install the app first', body: 'Add its .html file from the Trimangees collection or Installed tab, then publish it.' }); }
        const pick = await Tri.dialog({ title: 'Which app do you want to publish?', host: win.body, body: h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '340px', overflowY: 'auto', width: '380px' } }, inst.map(a => h('div', { class: 'sitem', html: appIcon(a.iconData, 28) + `<div><b>${esc(a.name)}</b><small>${esc(a.file)}</small></div>`, onclick: e => { pickV = a; e.currentTarget.closest('.dialog').querySelector('.dfoot .btn').click(); } }))), buttons: [{ label: 'Cancel', value: null }] });
        if (pickV) { const a = pickV; pickV = null; publishInstalled(a); }
      }
      let pickV = null;
      async function drawInstalled(box) {
        box.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', margin: '22px 0 14px' } }, h('h2', { class: 'pgtitle', style: { margin: 0, flex: 1 }, text: 'Installed apps' }),
          h('button', { class: 'btn', html: I.U.upload + 'Install from this PC', onclick: fromPC }), h('button', { class: 'btn', html: I.A.drive() + 'Install from the pendrive', onclick: async () => { const p = await filePicker({ title: 'Choose an .html app', host: win.body, start: `/Users/${me()}/Downloads`, filter: ['html', 'htm'] }); if (p) installFromPath(p); } })));
        const inst = (await Store.installed()).filter(a => !q || a.name.toLowerCase().includes(q)); const cat = await Store.catalog();
        const grid = h('div', { class: 'st-grid' });
        if (!inst.length) grid.append(h('div', { class: 'card', style: { padding: '20px', gridColumn: '1/-1' }, html: '<b>No apps installed yet.</b><div class="muted small" style="margin-top:4px">Install from Discover, add your apps in the Trimangees collection, or pick any .html file.</div>' }));
        for (const a of inst) {
          const remote = a.storeId && cat[a.storeId]; const upd = remote && newer(remote.version, a.version);
          grid.append(h('div', { class: 'card st-card' },
            h('div', { style: { display: 'flex', gap: '12px', alignItems: 'center' }, html: appIcon(a.iconData, 40) }, h('div', { style: { minWidth: 0, flex: 1 } }, h('b', { class: 'st-name', text: a.name }), h('div', { class: 'small muted', text: (a.version ? 'v' + a.version + ' · ' : '') + (a.storeId ? 'from TrimangeesStore' : a.file) }))),
            upd ? h('div', { class: 'small', style: { color: 'var(--accent)' }, text: `Update available: v${remote.version}` }) : null,
            h('div', { style: { display: 'flex', gap: '6px', marginTop: 'auto' } },
              h('button', { class: 'btn primary', style: { flex: 1, justifyContent: 'center' }, text: upd ? 'Update' : 'Open', onclick: async () => { if (!upd) return Apps.open('x:' + a.file); await Store.install(a.storeId); Notify.push({ title: a.name + ' updated', silent: true }); draw(true); } }),
              h('button', { class: 'btn', html: I.U.more, onclick: e => menu(e.clientX, e.clientY, [
                { label: a.storeId ? 'Publish an update' : 'Publish to TrimangeesStore', icon: I.U.upload, run: () => publishInstalled(a) },
                { label: 'Rename', icon: I.U.rename, run: async () => { const n = await promptBox('App name', a.name, win.body); if (n) { const l = await Store.installed(); l.find(x => x.file === a.file).name = n; await API.writeJSON('/Apps/apps.json', l); await Apps.loadInstalled(); draw(true); } } },
                { label: 'Pin to taskbar', icon: I.U.pin, run: () => Settings.set('pinned', [...new Set([...Settings.get('pinned'), 'x:' + a.file])]) },
                { label: 'Show the file', icon: I.A.explorer(), run: () => Apps.open('explorer', { path: '/Apps' }) },
                '-', { label: 'Uninstall', icon: I.U.trash, run: async () => { if (await confirmBox('Uninstall ' + a.name + '?', 'The app file moves to the Recycle Bin.', win.body, 'Uninstall')) { await TriStoreAPI.uninstall(a.file); draw(true); } } }]) }))));
        }
        box.append(grid);
        box.append(h('div', { class: 'subt', style: { marginTop: '24px' }, text: 'Built into TrimangeesOS Max' }));
        const g2 = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '8px' } });
        Apps.all().filter(a => !a.installed && (!q || a.name.toLowerCase().includes(q))).forEach(a => g2.append(h('div', { class: 'pin-app card', style: { height: '96px' }, html: Apps.icon(a.id) + `<span>${esc(a.name)}</span>`, onclick: () => Apps.open(a.id) })));
        box.append(g2, h('div', { class: 'card small muted', style: { padding: '14px 18px', marginTop: '18px', lineHeight: 1.7 }, html: '<b style="color:var(--text)">About .exe programs</b><br>TrimangeesOS Max runs HTML apps. Windows .exe programs can\'t run inside it, but anything with a website opens in Trimangees Browser.' }));
      }
      async function drawFind(box) {
        box.append(h('h2', { class: 'pgtitle', style: { margin: '22px 0 4px' }, text: 'Apps on your pendrive' }), h('div', { class: 'muted', style: { marginBottom: '14px' }, text: 'Every .html file in your folders on the TRIMANGEES pendrive. Install one to give it a window and a Start entry.' }));
        const wait = h('div', { class: 'muted', text: 'Looking…' }); box.append(wait);
        let found = []; try { found = (await API.search('/Users', '.htm')).filter(r => !r.dir && /\.html?$/i.test(r.name)); } catch {}
        const inst = await Store.installed(); wait.remove();
        if (q) found = found.filter(f => f.name.toLowerCase().includes(q));
        if (!found.length) return box.append(h('div', { class: 'card', style: { padding: '20px' }, text: 'No .html files found in the Users folders. Copy your apps into Downloads or Documents on the pendrive (from Windows), then look again.' }));
        const list = h('div', { class: 'card', style: { padding: '6px' } });
        for (const f of found) {
          const done = inst.find(a => norm(a.file) === norm(f.name));
          list.append(h('div', { class: 'set-row' }, h('div', { html: I.F.html(), style: { width: '32px', flex: 'none' } }), h('div', { class: 'sr-t' }, h('b', { text: f.name }), h('small', { text: 'TRIMANGEES' + f.path })),
            done ? h('button', { class: 'btn', text: 'Open', onclick: () => Apps.open('x:' + done.file) }) : h('button', { class: 'btn primary', text: 'Install', onclick: () => installFromPath(f.path) })));
        }
        box.append(list, h('div', { class: 'small muted', style: { marginTop: '8px' }, text: found.length >= 60 ? 'Showing the first 60 files.' : `${found.length} file(s) found.` }));
      }
      function fromPC() {
        const f = h('input', { type: 'file', accept: '.html,.htm', multiple: true, style: { display: 'none' } });
        f.onchange = async () => { for (const file of f.files) { const html = await file.text(); const name = TriStoreUtil.nameFromHtml(html, file.name); const saved = await TriStoreAPI.install(name, file.name, html, TriStoreUtil.iconFromHtml(html)); Notify.push({ app: 'TrimangeesStore', icon: I.A.store(), title: name + ' installed', body: 'Find it in Start.', actions: [{ label: 'Open', primary: true, run: () => Apps.open('x:' + saved) }] }); } draw(true); f.remove(); };
        document.body.append(f); f.click();
      }
      async function installFromPath(p) {
        const html = await API.readText(p); const name = TriStoreUtil.nameFromHtml(html, baseName(p));
        const n = await promptBox('Install app', name, win.body, 'Name shown in Start:'); if (!n) return;
        const file = await TriStoreAPI.install(n, baseName(p), html, TriStoreUtil.iconFromHtml(html));
        Notify.push({ app: 'TrimangeesStore', icon: I.A.store(), title: n + ' installed', actions: [{ label: 'Open', primary: true, run: () => Apps.open('x:' + file) }] }); draw(true);
      }
      if (args.tab) tab = args.tab; draw(); if (args.install) installFromPath(args.install);
    }
  });
  // tell people when an app they installed from the store has a newer version
  let storeChecked = null;
  setInterval(async () => {
    if (!me() || API.demo || storeChecked === me()) return; storeChecked = me();
    try { const cat = await Store.catalog(true); const inst = await Store.installed(); const ups = inst.filter(a => a.storeId && cat[a.storeId] && newer(cat[a.storeId].version, a.version));
      if (ups.length) Notify.push({ app: 'TrimangeesStore', icon: I.A.store(), title: `${ups.length} app update${ups.length > 1 ? 's' : ''} available`, body: ups.map(a => a.name).join(', '), actions: [{ label: 'See updates', primary: true, run: () => Apps.open('store', { tab: 'installed' }) }] }); } catch {}
  }, 8000);

  // =====================================================================================
  // Clouds to look for — reads the forecast (cloud cover by height, storm energy, rain, wind)
  // and suggests which Cloud Atlas clouds you're likely to see
  // =====================================================================================
  function skyForecast(w, hours = 14) {
    const hr = w && w.hourly; if (!hr || !hr.cloud_cover_low) return null;
    let i0 = hr.time.findIndex(t => new Date(t).getTime() >= Date.now() - 3600e3); if (i0 < 0) i0 = 0;
    const v = (k, i) => (hr[k] && hr[k][i] != null ? hr[k][i] : 0);
    const isDay = i => hr.is_day ? !!hr.is_day[i] : (x => x >= 6 && x <= 18)(+hr.time[i].slice(11, 13));
    const when = i => { const d = new Date(hr.time[i]); const tm = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); return d.getDate() === new Date().getDate() ? tm : 'tomorrow ' + tm; };
    const out = {}; let maxCover = 0;
    const add = (name, score, i, why) => { score = Math.round(Math.min(98, score)); if (score < 30) return; if (!out[name] || score > out[name].score) out[name] = { name, score, i, at: when(i), why }; };
    for (let i = i0; i < Math.min(hr.time.length, i0 + hours); i++) {
      const lo = v('cloud_cover_low', i), mid = v('cloud_cover_mid', i), hi = v('cloud_cover_high', i), cape = v('cape', i), rain = v('precipitation', i), code = v('weather_code', i), gust = v('wind_gusts_10m', i), vis = hr.visibility ? v('visibility', i) : 20000, rh = v('relative_humidity_2m', i);
      maxCover = Math.max(maxCover, lo, mid, hi); const t = when(i);
      if (code >= 95 || cape >= 1500) {
        add('Cumulonimbus', 55 + cape / 60 + (code >= 95 ? 30 : 0), i, code >= 95 ? `Thunderstorms are forecast around ${t}` : `Very unstable air (storm energy ${Math.round(cape)} J/kg) around ${t}`);
        if (gust >= 40) add('Shelf cloud', 30 + gust / 2, i, `Storm gusts up to ${Math.round(gust)} km/h around ${t} — watch the storm's leading edge`);
        add('Mammatus', code >= 95 ? 45 : 32, i, 'Often hangs under the anvil as a storm moves away');
      } else if (cape >= 300 && isDay(i) && lo >= 10) add('Cumulus', 40 + cape / 25 + lo / 4, i, `Warm rising air (storm energy ${Math.round(cape)}) with ${lo}% low cloud at ${t}`);
      if (isDay(i) && lo >= 15 && lo <= 70 && rain < 0.2 && cape < 1500) add('Cumulus', 32 + lo / 3, i, `${lo}% low cloud in sunshine at ${t}`);
      if (lo >= 60 && rain >= 0.5 && cape < 500) add('Nimbostratus', 50 + rain * 10, i, `Steady rain (${rain} mm an hour) under thick low cloud at ${t}`);
      if (lo >= 50 && rain < 0.3 && cape < 300) add('Stratocumulus', 38 + lo / 3, i, `${lo}% low cloud in lumpy layers at ${t}`);
      if (lo >= 85 && (vis < 3000 || rh >= 95)) add('Stratus', 55 + (vis < 3000 ? 25 : 10), i, vis < 3000 ? `Misty — only ${(vis / 1000).toFixed(1)} km visibility at ${t}` : `Very damp air (${rh}% humidity) at ${t}`);
      if (mid >= 40 && mid < 85) add('Altocumulus', 32 + mid / 2.5, i, `${mid}% middle-level cloud at ${t}`);
      if (mid >= 85 && rain < 0.5) add('Altostratus', 45 + mid / 3, i, `A thick middle layer (${mid}%) at ${t} — the sun may look watery`);
      if (hi >= 20 && hi < 70 && lo < 60) add('Cirrus', 32 + hi / 2, i, `${hi}% high cloud at ${t}, with the low sky fairly clear`);
      if (hi >= 70 && lo < 50) add('Cirrostratus', 40 + hi / 3, i, `High cloud covers ${hi}% of the sky at ${t} — look for a halo around the ${isDay(i) ? 'sun' : 'moon'}`);
      if (hi >= 25 && hi < 60 && mid >= 15 && mid < 50 && lo < 40) add('Cirrocumulus', 28 + hi / 4, i, `Patchy high and middle cloud at ${t}`);
    }
    const list = Object.values(out).sort((a, b) => b.score - a.score).slice(0, 6).map(x => ({ ...x, label: x.score >= 70 ? 'Very likely' : x.score >= 50 ? 'Likely' : 'Possible' }));
    return { list, clear: maxCover < 15, hours };
  }
  function skyCards(w, compact) {
    const f = skyForecast(w); const T = window.TriClouds;
    const wrap = h('div', { class: 'sky-wrap' });
    wrap.append(h('div', { class: 'sky-head' }, h('b', { text: 'Clouds to look for' }), h('span', { class: 'small', style: { opacity: .75 }, text: `next ${f ? f.hours : 14} hours · from the forecast` }), h('div', { style: { flex: 1 } }), h('button', { class: 'btn sky-btn', html: Apps.icon('atlas') + 'Open Cloud Atlas', onclick: () => Apps.open('atlas', { tab: 'today' }) })));
    if (!f) { wrap.append(h('div', { class: 'small', style: { opacity: .8 }, text: 'Cloud data is still loading — press Refresh in a moment.' })); return wrap; }
    if (!f.list.length) { wrap.append(h('div', { class: 'sky-clear', text: f.clear ? '☀️ Clear skies ahead — a good night for stars.' : 'Not much cloud to spot in the next few hours.' })); return wrap; }
    const g = h('div', { class: 'sky-grid' + (compact ? ' compact' : '') });
    for (const c of f.list) {
      const art = T ? ((T.find ? T.find(c.name) : T.CLOUDS.find(x => x[0] === c.name)) || [])[5] : null;
      g.append(h('div', { class: 'sky-card', title: c.why, onclick: () => Apps.open('atlas', { cloud: c.name }) },
        h('div', { class: 'sky-art', html: art && T ? T.cloudArt(art) : '' }),
        h('div', { class: 'sky-info' }, h('b', { text: c.name }), h('div', { class: 'sky-like', html: `<i style="width:${c.score}%"></i>` }), h('div', { class: 'sky-l', text: `${c.label} · best around ${c.at}` }), compact ? null : h('div', { class: 'sky-why', text: c.why }))));
    }
    wrap.append(g); return wrap;
  }
  window.TriSky = { forecast: skyForecast, cards: skyCards };
  // a heads-up at sign-in when storms are likely today
  Bus.on('weather', w => {
    if (!me()) return; const f = skyForecast(w); if (!f) return; const cb = f.list.find(x => x.name === 'Cumulonimbus' && x.score >= 60);
    const key = new Date().toDateString(); if (!cb || Settings.get('skyNotified') === key) return; Settings.set('skyNotified', key);
    Notify.push({ app: 'Cloud Atlas', icon: Apps.icon('atlas'), title: '⚡ Storm clouds likely today', body: `${cb.why}. Look for a tall tower with a flat anvil top — and head indoors if you hear thunder.`, timeout: 15000, actions: [{ label: 'What to look for', primary: true, run: () => Apps.open('atlas', { cloud: 'Cumulonimbus' }) }] });
  });

  // put the new apps on Start once for every account
  setInterval(() => {
    if (!Settings.user || Settings.data.v13apps) return;
    const sp = Settings.get('startPinned'); Settings.data.v13apps = true;
    Settings.set('startPinned', [...sp, ...['mail', 'write', 'grid'].filter(x => !sp.includes(x))]);
    const pin = Settings.get('pinned'); if (!pin.includes('mail')) Settings.set('pinned', [...pin, 'mail']);
  }, 1500);
})();
