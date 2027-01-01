// TrimangeesOS Max — Trimangees Browser
// Tabs + real engine (Electron <webview>), per-account profiles, Firebase sync of bookmarks & history,
// Gemini AI side panel, TrimangeePoints rewards with a family leaderboard, and real-time family chat.
(function () {
  const { $$, h, esc, Settings, Bus, Notify, menu, WM, Apps, promptBox, debounce } = Tri;
  const I = Icons;
  const me = () => Settings.user;
  const isElectron = /Electron/i.test(navigator.userAgent);
  const FAMILY = [{ name: 'Adithya', color: '#ff8a3d' }, { name: 'Tarun', color: '#3d9bff' }, { name: 'Arjun', color: '#36c98e' }];
  const colorOf = n => (FAMILY.find(f => f.name === n) || {}).color || '#8fa3bf';

  // ------------------------------------------------------------------ Firebase (REST, no SDK needed)
  const FB = {
    db: 'https://mysterysolver-trimangees-default-rtdb.firebaseio.com', root: 'trimangeesBrowser', online: true,
    url(p, q = '') { return `${this.db}/${this.root}/${p}.json${q}`; },
    async req(method, p, body, q) {
      try {
        const r = await fetch(this.url(p, q), { method, body: body === undefined ? undefined : JSON.stringify(body) });
        if (!r.ok) throw new Error('Firebase ' + r.status); this.online = true; return await r.json();
      } catch (e) { this.online = false; throw e; }
    },
    get(p, q) { return this.req('GET', p, undefined, q); }, put(p, v) { return this.req('PUT', p, v); },
    patch(p, v) { return this.req('PATCH', p, v); }, push(p, v) { return this.req('POST', p, v); }
  };
  const key = s => s.replace(/[.#$\[\]\/]/g, '_');

  // ------------------------------------------------------------------ local store on the pendrive (works offline)
  const Store = {
    data: null, user: null,
    file() { return `/Users/${me()}/.tri/browser.json`; },
    async load() {
      if (this.data && this.user === me()) return this.data;
      this.user = me();
      this.data = Object.assign({ history: [], points: { total: 0, day: '', sites: [], minutes: 0 }, gemini: { key: '', model: 'gemini-2.5-flash' }, chatSeen: 0 }, await API.readJSON(this.file(), {}));
      return this.data;
    },
    save: debounce(() => { if (Store.data && Store.user === me()) API.writeJSON(Store.file(), Store.data).catch(() => {}); }, 500)
  };

  // ------------------------------------------------------------------ sync bookmarks + history
  async function syncDown() {
    await Store.load();
    try {
      const remote = await FB.get(`users/${me()}`) || {};
      const bm = Settings.get('browserBookmarks'); const urls = new Set(bm.map(b => b.u));
      const merged = [...bm, ...Object.values(remote.bookmarks || {}).filter(b => b && b.u && !urls.has(b.u))];
      if (merged.length !== bm.length) Settings.set('browserBookmarks', merged);
      const rh = Object.values(remote.history || {}); const seen = new Set(Store.data.history.map(x => x.t + x.u));
      Store.data.history = [...Store.data.history, ...rh.filter(x => x && !seen.has(x.t + x.u))].sort((a, b) => b.t - a.t).slice(0, 500);
      const rp = remote.points || {}; if ((rp.total || 0) > Store.data.points.total) Store.data.points.total = rp.total;
      Store.save(); syncUp();
    } catch {}
  }
  const syncUp = debounce(async () => {
    try {
      await FB.patch(`users/${me()}`, { bookmarks: Settings.get('browserBookmarks'), history: Store.data.history.slice(0, 150), points: { total: Store.data.points.total, updated: Date.now() } });
    } catch {}
  }, 1500);

  // ------------------------------------------------------------------ TrimangeePoints
  const Points = window.TriPoints = {
    async total() { await Store.load(); return Store.data.points.total; },
    async award(n, why) {
      await Store.load(); const p = Store.data.points; p.total += n; Store.save(); syncUp(); Bus.emit('tpoints', { n, why, total: p.total });
    },
    async visit(url) {
      await Store.load(); const p = Store.data.points; const today = new Date().toDateString();
      if (p.day !== today) { p.day = today; p.sites = []; p.minutes = 0; await this.award(10, 'Daily welcome bonus'); }
      let host = ''; try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { return; }
      if (host && !p.sites.includes(host) && p.sites.length < 15) { p.sites.push(host); await this.award(2, 'New site today: ' + host); }
    },
    async minute() { await Store.load(); const p = Store.data.points; p.minutes = (p.minutes || 0) + 1; if (p.minutes % 10 === 0) await this.award(5, '10 minutes of browsing'); else Store.save(); },
    async board() {
      await Store.load();
      try { const all = await FB.get('users', '?shallow=false') || {}; return FAMILY.map(f => ({ ...f, total: f.name === me() ? Store.data.points.total : ((all[f.name] || {}).points || {}).total || 0 })).sort((a, b) => b.total - a.total); }
      catch { return FAMILY.map(f => ({ ...f, total: f.name === me() ? Store.data.points.total : null })); }
    }
  };

  // ------------------------------------------------------------------ family chat (real time, works even when the browser is closed)
  const Chat = {
    msgs: [], es: null, user: null, unread: 0,
    connect() {
      if (!me() || API.demo && location.protocol === 'blob:') return;
      if (this.user === me() && this.es) return;
      this.close(); this.user = me(); this.msgs = [];
      try {
        this.es = new EventSource(FB.url('chat/family', '?orderBy="$key"&limitToLast=80'));
        const onData = e => {
          let d; try { d = JSON.parse(e.data); } catch { return; } if (!d) return;
          if (d.path === '/') { this.msgs = Object.entries(d.data || {}).map(([id, m]) => ({ id, ...m })).sort((a, b) => a.t - b.t); }
          else if (d.data) { const id = d.path.slice(1).split('/')[0]; if (!this.msgs.find(m => m.id === id)) { const m = { id, ...d.data }; this.msgs.push(m); this.incoming(m); } }
          Bus.emit('chat');
        };
        this.es.addEventListener('put', onData); this.es.addEventListener('patch', onData);
        this.es.onerror = () => { Bus.emit('chat'); };
      } catch {}
    },
    close() { if (this.es) this.es.close(); this.es = null; },
    incoming(m) {
      if (m.from === me()) return;
      const open = WM.wins.some(w => w.app === 'browser' && w.chatOpen && w === WM.active);
      if (!open) { this.unread++; Notify.push({ app: 'Family chat', icon: I.A.browser(), title: m.from, body: m.url ? `Shared: ${m.title || m.url}` : m.text, actions: [{ label: 'Reply', primary: true, run: () => openPanel('chat') }] }); }
      Bus.emit('chat');
    },
    async send(text, link) {
      const m = { from: me(), text: text || '', t: Date.now(), ...(link || {}) };
      await FB.push('chat/family', m);
    }
  };
  setInterval(() => { if (me() && !API.demo && Chat.user !== me()) Chat.connect(); if (!me()) { Chat.close(); Chat.user = null; } }, 3000);
  setTimeout(() => { if (me()) Chat.connect(); }, 2500);

  function openPanel(name) { const w = WM.wins.find(x => x.app === 'browser'); if (w) { WM.focus(w); w.onargs && w.onargs({ panel: name }); } else Apps.open('browser', { panel: name }); }
  window.TriBrowserPanel = openPanel;

  // ------------------------------------------------------------------ Gemini
  async function gemini(history, pageText) {
    await Store.load(); const g = Store.data.gemini;
    if (!g.key) throw new Error('NOKEY');
    const sys = `You are Gemini inside Trimangees Browser, part of TrimangeesOS Max. The user is ${me()}. Be friendly, clear and short; use simple words.` + (pageText ? `\n\nThe page the user is looking at (text, may be cut):\n${pageText.slice(0, 12000)}` : '');
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(g.model || 'gemini-2.5-flash')}:generateContent?key=${encodeURIComponent(g.key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: history.map(m => ({ role: m.role, parts: [{ text: m.text }] })) })
    });
    const j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || 'Gemini error ' + r.status);
    return ((j.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('') || '(no answer)';
  }
  const md = s => esc(s).replace(/```([\s\S]*?)```/g, '<pre style="background:var(--panel-3);padding:8px;border-radius:6px;white-space:pre-wrap;font-size:12px">$1</pre>')
    .replace(/`([^`]+)`/g, '<code style="background:var(--panel-3);padding:1px 4px;border-radius:4px">$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/^\s*[-*] (.*)$/gm, '• $1').replace(/^#{1,4} (.*)$/gm, '<b>$1</b>').replace(/\n/g, '<br>');

  // ------------------------------------------------------------------ the app
  Apps.register('browser', {
    name: 'Trimangees Browser', keywords: 'browser internet web tribrowse chrome edge gemini chat points', icon: () => I.A.browser(), width: 1240, height: 780,
    launch(win, args) {
      let tabs = [], cur = null, panel = null, aiHist = [];
      Store.load().then(() => { syncDown(); drawPoints(); });
      const ua = navigator.userAgent.replace(/\s*Electron\/\S+/, '').replace(/\s*trimangeesos-max\S*\/\S+/i, '');

      // title bar = tabs
      const tabBar = h('div', { style: { display: 'flex', alignItems: 'flex-end', gap: '2px', flex: 1, minWidth: 0, alignSelf: 'stretch', paddingTop: '6px', overflow: 'hidden' } });
      win.titleEl.replaceWith(tabBar); win.tb.style.paddingLeft = '8px'; win.tb.querySelector('.ticon').style.display = 'none';
      const plus = h('button', { class: 'iconbtn', title: 'New tab (Ctrl+T)', style: { width: '30px', height: '30px', marginBottom: '1px' }, html: I.U.plus, onclick: () => newTab() });
      tabBar.append(plus);

      // toolbar
      const addr = h('input', { class: 'input', style: { flex: 1, borderRadius: '16px', paddingLeft: '34px', height: '34px' }, placeholder: 'Search or enter web address' });
      const lockIc = h('span', { style: { position: 'absolute', left: '12px', top: '9px', width: '16px', opacity: .6 } });
      const star = h('button', { class: 'iconbtn', title: 'Bookmark', html: I.U.star, onclick: toggleBookmark });
      const ptsBtn = h('button', { class: 'tbb', title: 'TrimangeePoints', style: { borderRadius: '14px', background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: 600 }, onclick: () => togglePanel('points') });
      const aiBtn = h('button', { class: 'iconbtn', title: 'Gemini AI', html: I.U.sparkle, onclick: () => togglePanel('ai') });
      const chatBadge = h('span', { style: { position: 'absolute', top: '3px', right: '2px', minWidth: '15px', height: '15px', borderRadius: '8px', background: 'var(--accent)', color: '#1a0d00', fontSize: '9px', fontWeight: 700, display: 'none', alignItems: 'center', justifyContent: 'center', padding: '0 3px' } });
      const chatBtn = h('button', { class: 'iconbtn', title: 'Family chat', style: { position: 'relative' }, html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>`, onclick: () => togglePanel('chat') }, chatBadge);
      const userChip = h('div', { class: 'avatar', title: 'Signed in as ' + me() + ' (your own cookies and logins)', style: { '--c': colorOf(me()), width: '28px', height: '28px', fontSize: '12px', margin: '0 4px' }, text: me()[0] });
      const bar = h('div', { class: 'toolbar', style: { gap: '4px' } },
        h('button', { class: 'iconbtn', title: 'Back', html: I.U.back, onclick: () => nav('back') }), h('button', { class: 'iconbtn', title: 'Forward', html: I.U.fwd, onclick: () => nav('fwd') }),
        h('button', { class: 'iconbtn', title: 'Reload (F5)', html: I.U.refresh, onclick: () => nav('reload') }), h('button', { class: 'iconbtn', title: 'Home', html: I.U.home, onclick: () => load(cur, 'tri://start') }),
        h('div', { style: { position: 'relative', flex: 1, display: 'flex' } }, lockIc, addr), star, ptsBtn, aiBtn, chatBtn, userChip,
        h('button', { class: 'iconbtn', title: 'Menu', html: I.U.more, onclick: e => menu(e.clientX - 220, e.clientY + 10, [
          { label: 'New tab', icon: I.U.plus, key: 'Ctrl+T', run: () => newTab() }, { label: 'New window', icon: I.U.open, run: () => Apps.open('browser') }, '-',
          { label: 'History', icon: I.U.clockU, key: 'Ctrl+H', run: () => togglePanel('history', true) }, { label: 'Bookmarks', icon: I.U.star, run: () => togglePanel('bookmarks', true) },
          { label: 'Downloads folder', icon: I.U.dl, run: () => Apps.open('explorer', { path: `/Users/${me()}/Downloads` }) }, '-',
          { label: 'Share page with family', icon: I.U.link, run: sharePage }, { label: 'Summarize page with Gemini', icon: I.U.sparkle, run: () => { togglePanel('ai', true); askAI('Summarize this page in a few bullet points.', true); } }, '-',
          { label: 'Zoom in', icon: I.U.zoomin, key: 'Ctrl +', run: () => zoom(.1) }, { label: 'Zoom out', icon: I.U.zoomout, key: 'Ctrl −', run: () => zoom(-.1) },
          { label: 'Browser settings', icon: I.U.gear, run: () => togglePanel('settings', true) },
          isElectron ? { label: 'Developer tools', icon: I.U.cpu, key: 'F12', run: () => cur.view && cur.view.openDevTools && cur.view.openDevTools() } : null]) }));
      const bmBar = h('div', { style: { display: 'flex', gap: '2px', padding: '0 10px 6px', borderBottom: '1px solid var(--border)', flex: 'none', overflow: 'hidden' } });
      const stage = h('div', { style: { flex: 1, position: 'relative', minHeight: 0, display: 'flex' } });
      const side = h('div', { style: { width: '360px', flex: 'none', borderLeft: '1px solid var(--border)', display: 'none', flexDirection: 'column', minHeight: 0, background: 'var(--win-content)' } });
      win.body.append(bar, bmBar, h('div', { style: { flex: 1, display: 'flex', minHeight: 0 } }, stage, side));

      const drawBm = () => { bmBar.innerHTML = ''; Settings.get('browserBookmarks').forEach(b => bmBar.append(h('button', { class: 'tbb', style: { height: '26px', fontSize: '12px' }, html: I.U.globe + esc(b.t), onclick: () => load(cur, b.u), oncontextmenu: e => { e.preventDefault(); menu(e.clientX, e.clientY, [{ label: 'Open in new tab', icon: I.U.plus, run: () => newTab(b.u) }, { label: 'Remove', icon: I.U.trash, run: () => { Settings.set('browserBookmarks', Settings.get('browserBookmarks').filter(x => x !== b)); syncUp(); } }]); } }))); };
      drawBm(); const offBm = Bus.on('setting:browserBookmarks', () => { drawBm(); updStar(); });
      function drawPoints() { ptsBtn.innerHTML = '⭐ ' + ((Store.data && Store.data.points.total) || 0).toLocaleString(); }
      const offPts = Bus.on('tpoints', e => { drawPoints(); if (win.el.isConnected) { ptsBtn.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 400 }); if (panel === 'points') drawPanel(); } });
      const drawBadge = () => { chatBadge.style.display = Chat.unread ? 'flex' : 'none'; chatBadge.textContent = Chat.unread > 9 ? '9+' : Chat.unread; };
      const offChat = Bus.on('chat', () => { if (panel === 'chat' && win === WM.active) Chat.unread = 0; drawBadge(); if (panel === 'chat') drawChatList(); });
      drawBadge();

      // browsing-time points: one minute counts only when this window is in front and a page is open
      const minuteT = setInterval(() => { if (WM.active === win && cur && /^https?:/.test(cur.url) && document.hasFocus()) Points.minute(); }, 60000);

      function toURL(s) {
        s = s.trim(); if (!s) return 'tri://start';
        if (/^(tri|https?|file|blob|data):/i.test(s) || s.startsWith('/api/') || s.startsWith('/apps/')) return s;
        if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/.test(s) || /^localhost(:\d+)?/.test(s)) return 'https://' + s;
        return 'https://duckduckgo.com/?q=' + encodeURIComponent(s);
      }
      function startPage(tab) {
        const p = h('div', { style: { position: 'absolute', inset: 0, overflowY: 'auto', background: 'linear-gradient(180deg, rgba(10,14,28,.5), rgba(10,14,28,.88)), url(wallpapers/alpenglow.jpg) center/cover', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '9vh', color: '#fff' } });
        const q = h('input', { class: 'input', placeholder: 'Search the web or type an address', style: { width: 'min(640px, 82%)', height: '48px', borderRadius: '24px', fontSize: '15px', padding: '0 22px', background: 'rgba(255,255,255,.14)', color: '#fff', border: '1px solid rgba(255,255,255,.25)', backdropFilter: 'blur(12px)' } });
        q.addEventListener('keydown', e => e.key === 'Enter' && load(tab, toURL(q.value)));
        const hr = new Date().getHours(); const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
        p.append(h('div', { html: I.A.browser(), style: { width: '68px', marginBottom: '10px' } }), h('div', { style: { fontSize: '28px', fontWeight: 600 }, text: `${greet}, ${me()}` }),
          h('div', { style: { opacity: .75, marginBottom: '22px', fontSize: '13px' }, text: 'Trimangees Browser' }), q);
        const quick = h('div', { style: { display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap', justifyContent: 'center' } },
          h('button', { class: 'btn', style: { background: 'rgba(255,255,255,.14)', color: '#fff', borderColor: 'transparent' }, html: I.U.sparkle + 'Ask Gemini', onclick: () => togglePanel('ai', true) }),
          h('button', { class: 'btn', style: { background: 'rgba(255,255,255,.14)', color: '#fff', borderColor: 'transparent' }, html: '💬 Family chat', onclick: () => togglePanel('chat', true) }),
          h('button', { class: 'btn', style: { background: 'rgba(255,255,255,.14)', color: '#fff', borderColor: 'transparent' }, html: '⭐ TrimangeePoints', onclick: () => togglePanel('points', true) }));
        p.append(quick);
        const tiles = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 112px)', gap: '14px', marginTop: '30px', width: 'min(560px, 90%)', justifyContent: 'center' } });
        const sites = [...Settings.get('browserBookmarks'), { t: 'Windy', u: 'https://www.windy.com' }, { t: 'NASA', u: 'https://www.nasa.gov' }, { t: 'YouTube', u: 'https://www.youtube.com' }, { t: 'IMD', u: 'https://mausam.imd.gov.in' }].filter((s, i, a) => a.findIndex(x => x.u === s.u) === i).slice(0, 8);
        sites.forEach(s => tiles.append(h('div', { style: { height: '92px', borderRadius: '12px', background: 'rgba(255,255,255,.1)', backdropFilter: 'blur(10px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px' }, onclick: () => load(tab, s.u) },
          h('div', { style: { width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '16px' }, text: s.t[0] }), s.t)));
        p.append(tiles);
        const rec = (Store.data ? Store.data.history : []).slice(0, 5);
        if (rec.length) p.append(h('div', { style: { width: 'min(560px,90%)', marginTop: '26px', background: 'rgba(0,0,0,.25)', borderRadius: '12px', padding: '10px 12px' } }, h('div', { style: { fontSize: '12px', opacity: .7, marginBottom: '6px' }, text: 'Recently visited' }),
          rec.map(r => h('div', { style: { padding: '6px 8px', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, text: r.title || r.u, onclick: () => load(tab, r.u) }))));
        if (!isElectron) p.append(h('div', { style: { margin: '26px 0', fontSize: '12px', opacity: .7, maxWidth: '520px', textAlign: 'center' }, text: 'Preview mode: some sites refuse to load inside a page. In the TrimangeesOS Max app every site opens.' }));
        setTimeout(() => q.focus(), 50);
        return p;
      }
      function newTab(url) {
        const tab = { title: 'New tab', url: '', hist: [], hi: -1 };
        tab.btn = h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', height: '32px', padding: '0 8px 0 12px', borderRadius: '8px 8px 0 0', maxWidth: '220px', minWidth: '90px', flex: '1 1 200px', fontSize: '12px', cursor: 'default' }, onmousedown: e => { if (e.button === 1) { e.preventDefault(); closeTab(tab); } else select(tab); } },
          tab.ic = h('span', { html: I.U.globe, style: { width: '14px', flex: 'none' } }), tab.lbl = h('span', { style: { flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, text: 'New tab' }),
          h('button', { class: 'iconbtn', style: { width: '22px', height: '22px' }, html: I.U.x, onclick: e => { e.stopPropagation(); closeTab(tab); } }));
        tabBar.insertBefore(tab.btn, plus);
        tab.holder = h('div', { style: { position: 'absolute', inset: 0, display: 'flex' } }); stage.append(tab.holder);
        tabs.push(tab); select(tab); load(tab, url || 'tri://start');
        return tab;
      }
      function select(tab) {
        cur = tab; tabs.forEach(t => { t.holder.style.display = t === tab ? 'flex' : 'none'; t.btn.style.background = t === tab ? 'var(--win-content)' : 'transparent'; });
        addr.value = tab.url.startsWith('tri://') ? '' : tab.url; lockIc.innerHTML = tab.url.startsWith('https') ? I.U.lock : I.U.globe; updStar();
      }
      function closeTab(tab) { const i = tabs.indexOf(tab); tab.holder.remove(); tab.btn.remove(); tabs.splice(i, 1); if (!tabs.length) return WM.close(win); if (cur === tab) select(tabs[Math.max(0, i - 1)]); }
      function setTitle(tab, t) { tab.title = t || tab.url; tab.lbl.textContent = tab.title; if (tab === cur) updStar(); }
      function record(tab) {
        if (!/^https?:/.test(tab.url) || !Store.data) return;
        const hst = Store.data.history; if (hst[0] && hst[0].u === tab.url) { hst[0].title = tab.title; } else hst.unshift({ u: tab.url, title: tab.title, t: Date.now() });
        Store.data.history = hst.slice(0, 500); Store.save(); syncUp(); Points.visit(tab.url);
      }
      const recordSoon = debounce(t => record(t), 1200);
      function load(tab, url, fromHist) {
        url = toURL(url); tab.url = url;
        if (!fromHist) { tab.hist = tab.hist.slice(0, tab.hi + 1); tab.hist.push(url); tab.hi = tab.hist.length - 1; }
        if (tab === cur) { addr.value = url.startsWith('tri://') ? '' : url; lockIc.innerHTML = url.startsWith('https') ? I.U.lock : I.U.globe; }
        if (url === 'tri://start') { tab.holder.innerHTML = ''; tab.view = null; tab.holder.append(startPage(tab)); setTitle(tab, 'New tab'); tab.ic.innerHTML = I.U.globe; return; }
        if (isElectron) {
          if (!tab.view) {
            tab.holder.innerHTML = '';
            const v = document.createElement('webview'); v.setAttribute('allowpopups', ''); v.setAttribute('partition', 'persist:trimangees-' + me()); v.setAttribute('useragent', ua); v.style.cssText = 'flex:1;width:100%;height:100%';
            v.addEventListener('page-title-updated', e => { setTitle(tab, e.title); recordSoon(tab); });
            v.addEventListener('did-navigate', e => { tab.url = e.url; if (tab === cur) { addr.value = e.url; lockIc.innerHTML = e.url.startsWith('https') ? I.U.lock : I.U.globe; } recordSoon(tab); });
            v.addEventListener('did-navigate-in-page', e => { if (e.isMainFrame) { tab.url = e.url; if (tab === cur) addr.value = e.url; } });
            v.addEventListener('page-favicon-updated', e => { if (e.favicons[0]) tab.ic.innerHTML = `<img src="${esc(e.favicons[0])}" style="width:14px;height:14px">`; });
            v.addEventListener('did-start-loading', () => { tab.ic.innerHTML = '<span style="display:block;width:12px;height:12px;border-radius:50%;border:2px solid var(--accent);border-top-color:transparent;animation:spin .8s linear infinite"></span>'; });
            v.addEventListener('did-stop-loading', () => { if (tab.ic.querySelector('span')) tab.ic.innerHTML = I.U.globe; });
            tab.view = v; tab.holder.append(v);
          }
          tab.view.src = url;
        } else {
          tab.holder.innerHTML = '';
          const f = h('iframe', { src: url, allow: 'fullscreen; autoplay; clipboard-write', style: { flex: 1, border: 0, background: '#fff' } });
          tab.view = f; tab.holder.append(f);
          f.addEventListener('load', () => { try { setTitle(tab, f.contentDocument.title || args.title || url); } catch { setTitle(tab, (args.title && url === toURL(args.url || '')) ? args.title : (new URL(url, location.href).hostname || url)); } record(tab); });
        }
        if (tab === cur) updStar();
      }
      function nav(what) {
        const t = cur; if (!t) return;
        if (t.view && t.view.tagName === 'WEBVIEW') { if (what === 'back' && t.view.canGoBack()) return t.view.goBack(); if (what === 'fwd' && t.view.canGoForward()) return t.view.goForward(); if (what === 'reload') return t.view.reload(); }
        if (what === 'back' && t.hi > 0) load(t, t.hist[--t.hi], true); if (what === 'fwd' && t.hi < t.hist.length - 1) load(t, t.hist[++t.hi], true); if (what === 'reload') load(t, t.url, true);
      }
      let z = 1; function zoom(d) { z = Math.max(.3, Math.min(3, z + d)); if (cur.view && cur.view.setZoomFactor) cur.view.setZoomFactor(z); else if (cur.view) cur.view.style.zoom = z; }
      function updStar() { if (!cur) return; const on = Settings.get('browserBookmarks').some(b => b.u === cur.url); star.innerHTML = on ? I.U.star2 : I.U.star; star.style.color = on ? 'var(--accent)' : ''; }
      function toggleBookmark() { if (!cur || cur.url.startsWith('tri://')) return; const bm = [...Settings.get('browserBookmarks')]; const i = bm.findIndex(b => b.u === cur.url); if (i > -1) bm.splice(i, 1); else bm.push({ t: (cur.title || cur.url).slice(0, 24), u: cur.url }); Settings.set('browserBookmarks', bm); syncUp(); }
      async function pageText() {
        if (!cur || !cur.view) return '';
        try { if (cur.view.executeJavaScript) return await cur.view.executeJavaScript('document.title + "\\n" + document.body.innerText'); return cur.view.contentDocument.body.innerText; } catch { return ''; }
      }
      async function sharePage() {
        if (!cur || !/^https?:/.test(cur.url)) return Notify.push({ title: 'Open a web page first' });
        const note = await promptBox('Share with family', '', win.body, `<b>${esc(cur.title)}</b><br><span class="small">${esc(cur.url)}</span><br><br>Add a message (optional):`); if (note === null) return;
        try { await Chat.send(note, { url: cur.url, title: cur.title }); togglePanel('chat', true); Points.award(3, 'Shared a page'); } catch { Notify.push({ title: 'Could not send', body: 'Family chat needs the internet.' }); }
      }

      // ---------------------------------------------------------------- side panel
      function togglePanel(name, force) {
        if (panel === name && !force) { panel = null; side.style.display = 'none'; win.chatOpen = false; return; }
        panel = name; side.style.display = 'flex'; win.chatOpen = name === 'chat'; if (name === 'chat') { Chat.unread = 0; drawBadge(); }
        drawPanel();
      }
      const panelHead = (title, icon) => h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', borderBottom: '1px solid var(--border)', fontWeight: 600 }, html: `<span style="width:18px">${icon}</span>` },
        h('span', { style: { flex: 1 }, text: title }), h('button', { class: 'iconbtn', style: { width: '28px', height: '28px' }, html: I.U.x, onclick: () => togglePanel(panel) }));
      let chatList = null;
      async function drawPanel() {
        side.innerHTML = ''; await Store.load();
        if (panel === 'ai') {
          side.append(panelHead('Gemini', I.U.sparkle));
          const list = h('div', { style: { flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '10px' } });
          if (!Store.data.gemini.key) {
            const k = h('input', { class: 'input', type: 'password', placeholder: 'Paste your Gemini API key', style: { width: '100%', margin: '10px 0' } });
            list.append(h('div', { class: 'card', style: { padding: '14px', lineHeight: 1.6 }, html: '<b>Connect Gemini</b><div class="small muted">Get a free key at aistudio.google.com → "Get API key". It is saved only on your pendrive, never in Firebase.</div>' }, k,
              h('button', { class: 'btn primary', text: 'Save key', onclick: () => { if (!k.value.trim()) return; Store.data.gemini.key = k.value.trim(); Store.save(); drawPanel(); } })));
            side.append(list); return;
          }
          if (!aiHist.length) list.append(h('div', { class: 'muted small', style: { textAlign: 'center', padding: '20px 10px' }, html: `Hi ${esc(me())}! Ask me anything, or tick <b>Use this page</b> to ask about the page you're reading.` }));
          aiHist.forEach(m => list.append(h('div', { style: { alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '90%', padding: '9px 12px', borderRadius: '12px', background: m.role === 'user' ? 'var(--accent)' : 'var(--panel-2)', color: m.role === 'user' ? '#1a0d00' : 'var(--text)', border: m.role === 'user' ? '0' : '1px solid var(--border)', fontSize: '13px', lineHeight: 1.5, userSelect: 'text' }, html: m.role === 'user' ? esc(m.text) : md(m.text) })));
          if (aiBusy) list.append(h('div', { class: 'muted small', text: 'Gemini is thinking…' }));
          const usePage = h('input', { type: 'checkbox', id: 'aipage-' + win.id, checked: aiUsePage });
          usePage.onchange = () => aiUsePage = usePage.checked;
          const inp = h('textarea', { class: 'input', placeholder: 'Ask Gemini…', style: { width: '100%', height: '64px', padding: '8px 10px', resize: 'none' } });
          inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); askAI(inp.value, aiUsePage); } });
          side.append(list, h('div', { style: { padding: '10px 14px', borderTop: '1px solid var(--border)' } },
            h('div', { style: { display: 'flex', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' } }, ['Summarize this page', 'Explain simply', 'Key facts'].map(t => h('button', { class: 'btn', style: { height: '26px', fontSize: '12px', padding: '0 10px' }, text: t, onclick: () => askAI(t === 'Summarize this page' ? 'Summarize this page in a few bullet points.' : t === 'Explain simply' ? 'Explain this page simply, like to a curious kid.' : 'List the key facts on this page.', true) }))),
            inp, h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px', fontSize: '12px' } }, usePage, h('label', { for: 'aipage-' + win.id, text: 'Use this page' }), h('span', { style: { flex: 1 } }),
              h('button', { class: 'tbb', text: 'Clear', onclick: () => { aiHist = []; drawPanel(); } }), h('button', { class: 'btn primary', style: { height: '28px' }, text: 'Send', onclick: () => askAI(inp.value, aiUsePage) }))));
          list.scrollTop = list.scrollHeight; setTimeout(() => inp.focus(), 30);
        } else if (panel === 'chat') {
          side.append(panelHead('Family chat', '💬'));
          chatList = h('div', { style: { flex: 1, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' } });
          const inp = h('input', { class: 'input', placeholder: `Message as ${me()}…`, style: { flex: 1 } });
          const send = async () => { const t = inp.value.trim(); if (!t) return; inp.value = ''; try { await Chat.send(t); } catch { Notify.push({ title: 'Not sent', body: 'Family chat needs the internet.' }); inp.value = t; } };
          inp.addEventListener('keydown', e => e.key === 'Enter' && send());
          side.append(h('div', { style: { display: 'flex', gap: '6px', padding: '8px 14px', borderBottom: '1px solid var(--border)' } }, FAMILY.map(f => h('div', { title: f.name, style: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '3px 8px 3px 3px', borderRadius: '14px', background: 'var(--panel-2)' } }, h('div', { class: 'avatar', style: { '--c': f.color, width: '20px', height: '20px', fontSize: '10px' }, text: f.name[0] }), f.name))),
            chatList, h('div', { style: { display: 'flex', gap: '6px', padding: '10px 14px', borderTop: '1px solid var(--border)' } }, h('button', { class: 'iconbtn', title: 'Share this page', html: I.U.link, onclick: sharePage }), inp, h('button', { class: 'btn primary', text: 'Send', onclick: send })));
          drawChatList(); setTimeout(() => inp.focus(), 30);
        } else if (panel === 'points') {
          side.append(panelHead('TrimangeePoints', '⭐'));
          const p = Store.data.points;
          const body = h('div', { style: { flex: 1, overflowY: 'auto', padding: '16px' } },
            h('div', { style: { textAlign: 'center', padding: '18px', borderRadius: '14px', background: 'linear-gradient(135deg, var(--accent), #ff5f6d)', color: '#1a0d00' } }, h('div', { style: { fontSize: '12px', fontWeight: 600 }, text: me() + "'s points" }), h('div', { style: { fontSize: '44px', fontWeight: 700, lineHeight: 1.1 }, text: p.total.toLocaleString() })),
            h('div', { class: 'subt', text: 'Family leaderboard' }));
          const board = h('div', {}, h('div', { class: 'muted small', text: 'Loading…' })); body.append(board);
          body.append(h('div', { class: 'subt', text: 'How to earn' }), h('div', { class: 'card small', style: { padding: '12px 14px', lineHeight: 1.9 }, html: `+10 first visit each day<br>+2 each new website today (${p.sites.length}/15 today)<br>+5 every 10 minutes of browsing<br>+3 sharing a page with family` }));
          side.append(body);
          Points.board().then(list => { board.innerHTML = ''; list.forEach((f, i) => board.append(h('div', { class: 'set-row', style: { minHeight: '52px', padding: '10px 14px' } }, h('b', { text: ['🥇', '🥈', '🥉'][i] || '' }), h('div', { class: 'avatar', style: { '--c': f.color, width: '30px', height: '30px', fontSize: '13px' }, text: f.name[0] }), h('div', { class: 'sr-t', text: f.name + (f.name === me() ? ' (you)' : '') }), h('b', { text: f.total == null ? 'offline' : f.total.toLocaleString() })))); });
        } else if (panel === 'history') {
          side.append(panelHead('History', I.U.clockU));
          const q = h('input', { class: 'input', placeholder: 'Search history', style: { margin: '10px 14px', width: 'calc(100% - 28px)' } });
          const list = h('div', { style: { flex: 1, overflowY: 'auto', padding: '0 8px 10px' } });
          const draw = () => { list.innerHTML = ''; const s = q.value.toLowerCase(); let last = '';
            Store.data.history.filter(x => !s || (x.title || '').toLowerCase().includes(s) || x.u.toLowerCase().includes(s)).slice(0, 200).forEach(x => { const d = new Date(x.t).toDateString(); if (d !== last) { list.append(h('div', { class: 'sec-title', text: d })); last = d; }
              list.append(h('div', { class: 'sitem', onclick: () => load(cur, x.u) }, h('div', {}, h('b', { text: x.title || x.u }), h('small', { text: new Date(x.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + x.u })))); });
            if (!list.children.length) list.append(h('div', { class: 'empty', text: 'No history yet.' })); };
          q.oninput = draw; draw();
          side.append(q, list, h('div', { style: { padding: '10px 14px', borderTop: '1px solid var(--border)' } }, h('button', { class: 'btn', text: 'Clear history', onclick: async () => { if (await Tri.confirmBox('Clear history?', 'Removes your browsing history from the pendrive and Firebase.', win.body, 'Clear')) { Store.data.history = []; Store.save(); FB.put(`users/${me()}/history`, null).catch(() => {}); draw(); } } })));
        } else if (panel === 'bookmarks') {
          side.append(panelHead('Bookmarks', I.U.star));
          const list = h('div', { style: { flex: 1, overflowY: 'auto', padding: '8px' } });
          const bm = Settings.get('browserBookmarks');
          if (!bm.length) list.append(h('div', { class: 'empty', text: 'Press the star to bookmark a page.' }));
          bm.forEach(b => list.append(h('div', { class: 'sitem', html: I.U.globe + `<div><b>${esc(b.t)}</b><small>${esc(b.u)}</small></div>`, onclick: () => load(cur, b.u) })));
          side.append(list, h('div', { class: 'small muted', style: { padding: '10px 14px', borderTop: '1px solid var(--border)' }, text: FB.online ? 'Synced with Firebase' : 'Offline — saved on the pendrive, syncs when back online' }));
        } else if (panel === 'settings') {
          side.append(panelHead('Browser settings', I.U.gear));
          const g = Store.data.gemini;
          const keyIn = h('input', { class: 'input', type: 'password', value: g.key, placeholder: 'Gemini API key', style: { width: '100%' } });
          const modelIn = h('input', { class: 'input', value: g.model, style: { width: '100%' } });
          const home = h('input', { class: 'input', value: Settings.get('homepage') === 'tri://start' ? '' : Settings.get('homepage'), placeholder: 'Start page (empty = Trimangees start page)', style: { width: '100%' } });
          side.append(h('div', { style: { flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' } },
            h('b', { text: 'Gemini' }), keyIn, h('span', { class: 'small muted', text: 'Model' }), modelIn,
            h('button', { class: 'btn primary', style: { alignSelf: 'flex-start' }, text: 'Save', onclick: () => { g.key = keyIn.value.trim(); g.model = modelIn.value.trim() || 'gemini-2.5-flash'; Settings.set('homepage', home.value.trim() || 'tri://start'); Store.save(); Notify.push({ title: 'Browser settings saved', silent: true, timeout: 2000 }); } }),
            h('b', { style: { marginTop: '12px' }, text: 'Start page' }), home,
            h('b', { style: { marginTop: '12px' }, text: 'Account' }), h('div', { class: 'small muted', text: `Signed in as ${me()}. Each account has its own cookies, logins, history and points.` }),
            h('b', { style: { marginTop: '12px' }, text: 'Sync' }), h('div', { class: 'small muted', text: `Bookmarks, history and points sync to Firebase (${FB.db.replace('https://', '')}/${FB.root}). Your Gemini key stays on the pendrive.` }),
            h('button', { class: 'btn', style: { alignSelf: 'flex-start' }, text: 'Sync now', onclick: async () => { await syncDown(); Notify.push({ title: FB.online ? 'Synced' : 'Offline — will sync later', silent: true, timeout: 2000 }); } }),
            h('button', { class: 'btn', style: { alignSelf: 'flex-start' }, text: 'Clear cookies & site data', disabled: !isElectron, onclick: async () => { if (cur && cur.view && cur.view.getWebContentsId) { Notify.push({ title: 'Close all browser windows, then use Settings → Apps to reset if needed.' }); } } })));
        }
      }
      drawPanel = Tri.serial(drawPanel);
      let aiBusy = false, aiUsePage = false;
      async function askAI(text, withPage) {
        text = (text || '').trim(); if (!text || aiBusy) return;
        aiHist.push({ role: 'user', text }); aiBusy = true; drawPanel();
        try { const pt = withPage ? await pageText() : ''; const a = await gemini(aiHist, pt); aiHist.push({ role: 'model', text: a }); }
        catch (e) { aiHist.push({ role: 'model', text: e.message === 'NOKEY' ? 'Add your Gemini key first (menu → Browser settings).' : 'Sorry — ' + e.message + (navigator.onLine ? '' : ' (you seem to be offline)') }); }
        aiBusy = false; if (panel === 'ai') drawPanel();
      }
      function drawChatList() {
        if (!chatList || !chatList.isConnected) return; chatList.innerHTML = '';
        if (!Chat.es) chatList.append(h('div', { class: 'empty', text: 'Family chat needs the internet and the TrimangeesOS Max app.' }));
        else if (!Chat.msgs.length) chatList.append(h('div', { class: 'empty', text: 'No messages yet. Say hi!' }));
        let lastDay = '';
        Chat.msgs.forEach(m => {
          const mine = m.from === me(); const d = new Date(m.t).toDateString();
          if (d !== lastDay) { chatList.append(h('div', { class: 'small muted', style: { textAlign: 'center', margin: '6px 0' }, text: d === new Date().toDateString() ? 'Today' : d })); lastDay = d; }
          const bubble = h('div', { style: { alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '85%' } },
            mine ? null : h('div', { style: { fontSize: '11px', color: colorOf(m.from), fontWeight: 600, margin: '0 0 2px 4px' }, text: m.from }),
            h('div', { style: { padding: '8px 12px', borderRadius: '14px', background: mine ? 'var(--accent)' : 'var(--panel-2)', color: mine ? '#1a0d00' : 'var(--text)', border: mine ? '0' : '1px solid var(--border)', fontSize: '13px', userSelect: 'text', wordBreak: 'break-word' } },
              m.text ? h('div', { text: m.text }) : null,
              m.url ? h('div', { style: { marginTop: m.text ? '6px' : 0, padding: '6px 8px', borderRadius: '8px', background: 'rgba(0,0,0,.15)', cursor: 'pointer' }, onclick: () => newTab(m.url) }, h('b', { style: { display: 'block', fontSize: '12px' }, text: '🔗 ' + (m.title || 'Link') }), h('span', { style: { fontSize: '11px', opacity: .8 }, text: m.url.slice(0, 60) })) : null),
            h('div', { style: { fontSize: '10px', opacity: .6, textAlign: mine ? 'right' : 'left', margin: '2px 6px 0' }, text: new Date(m.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }));
          chatList.append(bubble);
        });
        chatList.scrollTop = chatList.scrollHeight;
      }

      addr.addEventListener('keydown', e => { if (e.key === 'Enter') { load(cur, addr.value); addr.blur(); } });
      addr.addEventListener('focus', () => addr.select());
      win.el.addEventListener('keydown', e => {
        if (e.ctrlKey && e.key === 't') { e.preventDefault(); newTab(); } if (e.ctrlKey && e.key === 'w') { e.preventDefault(); closeTab(cur); }
        if (e.ctrlKey && e.key === 'l') { e.preventDefault(); addr.focus(); } if (e.ctrlKey && e.key === 'h') { e.preventDefault(); togglePanel('history'); }
        if (e.ctrlKey && e.key === 'd') { e.preventDefault(); toggleBookmark(); } if (e.key === 'F5') { e.preventDefault(); nav('reload'); }
      });
      win.onargs = a => { if (a.panel) togglePanel(a.panel, true); else newTab(a.url); };
      win.onclose = () => { clearInterval(minuteT); offBm(); offPts(); offChat(); };
      const hp = Settings.get('homepage');
      newTab(args.url || (hp && hp !== 'tri://start' ? hp : undefined));
      if (args.title) setTitle(cur, args.title);
      if (args.panel) togglePanel(args.panel, true);
    }
  });
})();
