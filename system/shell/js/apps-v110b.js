// TrimangeesOS Max 1.10 — TriHub: one place that shows everything your apps did together.
(function () {
  const { h, esc, Settings, Bus, Apps } = Tri; const I = Icons;
  const me = () => Settings.user;
  const E = () => window.TriEco;
  // the storm logo: a dark thundercloud with a lightning bolt and rain, on a stormy purple-blue tile
  let logoN = 0;
  window.TriStormLogo = (round) => { const k = 'sl' + (++logoN); return `<svg viewBox="0 0 48 48"><defs><linearGradient id="${k}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b3d7a"/><stop offset=".55" stop-color="#4b3a9e"/><stop offset="1" stop-color="#7a3fb8"/></linearGradient><linearGradient id="${k}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2ff"/><stop offset="1" stop-color="#a9b4d6"/></linearGradient><linearGradient id="${k}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6a8"/><stop offset="1" stop-color="#ffc21a"/></linearGradient></defs>${round ? `<circle cx="24" cy="24" r="23" fill="url(#${k}b)"/>` : `<rect x="3" y="3" width="42" height="42" rx="11" fill="url(#${k}b)"/>`}<g stroke="#8fb6ff" stroke-width="1.8" stroke-linecap="round" opacity=".85"><path d="M15 33l-2 5M20 34l-2 5M33 33l-2 5"/></g><path d="M14.5 29.5h19a6.5 6.5 0 0 0 .6-12.97A8.5 8.5 0 0 0 17.7 15a7.2 7.2 0 0 0-3.2 14.5z" fill="url(#${k}c)"/><path d="M26.5 24.5l-5.2 7.6h4.1l-2.6 8.4 7.6-10.4h-4.4l2.9-5.6z" fill="url(#${k}l)" stroke="#e0a000" stroke-width=".6" stroke-linejoin="round"/></svg>`; };
  let storyIdx = null; fetch('stories/index.json').then(r => r.json()).then(j => storyIdx = j.stories).catch(() => {});

  Apps.register('trihub', {
    name: 'TriHub', keywords: 'hub timeline points level badges quests achievements activity ecosystem family leaderboard share clipboard', width: 1180, height: 780,
    single: true,
    icon: () => window.TriStormLogo(),
    launch(win, args) {
      let page = (args && args.page) || 'home', filter = 'all';
      const nav = h('div', { class: 'hub-nav' }); const body = h('div', { class: 'hub-body' });
      win.body.append(h('div', { class: 'hub-root' }, nav, body));
      const PAGES = [['home', '🏠 Home'], ['timeline', '🕒 Timeline'], ['badges', '🏅 Badges'], ['week', '📊 My week'], ['family', '👪 Family'], ['links', '🌐 How it connects']];
      function drawNav() {
        nav.innerHTML = ''; nav.append(h('div', { class: 'hub-brand', html: Apps.icon('trihub') + '<b>TriHub</b>' }));
        PAGES.forEach(([id, l]) => nav.append(h('button', { class: 'hub-tab' + (page === id ? ' on' : ''), text: l, onclick: () => { page = id; draw(); } })));
        nav.append(h('div', { style: { flex: 1 } }), h('button', { class: 'hub-tab', text: '📋 Clipboard', title: 'Ctrl+Shift+V', onclick: () => E().clipPanel() }));
      }
      let busy = false;
      async function draw() {
        if (busy) return; busy = true;
        try { drawNav(); await E().load(); const scroll = body.scrollTop; body.innerHTML = ''; await ({ home, timeline, badges, week, family, links })[page](); if (page === 'timeline') body.scrollTop = scroll; }
        finally { busy = false; }
      }
      draw = Tri.serial(draw);
      win.onargs = a => { if (a && a.page) { page = a.page; draw(); } };
      const off = Bus.on('eco:changed', () => { if (win.el.isConnected && !document.hidden) clearTimeout(win._hubT), win._hubT = setTimeout(draw, 300); });
      const offW = Bus.on('weather', () => { if (page === 'home' && win.el.isConnected) draw(); });
      win.onclose = () => { off(); offW(); window.TriHubBubble && TriHubBubble.closedFrom(win.el.getBoundingClientRect()); };

      // ---------------- home
      async function home() {
        const D = E().data(); const L = E().levelOf(await E().total()); const qs = await E().todaysQuests();
        const ring = 2 * Math.PI * 44;
        const card = h('div', { class: 'hub-hero' },
          h('div', { class: 'hub-ring', html: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="8"/><circle cx="50" cy="50" r="44" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="${ring}" stroke-dashoffset="${ring * (1 - L.frac)}" transform="rotate(-90 50 50)"/></svg><span>${L.icon}</span>` }),
          h('div', { class: 'hub-who' }, h('div', { class: 'hub-hi', text: greet() + ', ' + me() }), h('div', { class: 'hub-lv', text: `Level ${L.n} · ${L.name}` }),
            h('div', { class: 'hub-pts', text: `${L.points.toLocaleString()} TrimangeePoints${L.next ? ` · ${(L.next - L.points).toLocaleString()} more to ${L.nextName}` : ' · top level!'}` }),
            h('div', { class: 'hub-mini' }, h('span', { text: `🏅 ${Object.keys(D.badges).length}/${E().BADGES.length} badges` }), h('span', { text: `🔥 ${streak(D)}-day streak` }), h('span', { text: `🧭 ${Object.keys(D.apps).length} apps explored` }))));
        const quests = h('div', { class: 'hub-card' }, h('h3', { text: '🎯 Today\'s Sky Quests' }), h('div', { class: 'muted small', style: { marginBottom: '8px' }, text: '+20 ⭐ each, +30 bonus for all three. New quests every day.' }),
          ...qs.map(q => h('div', { class: 'hub-q' + (q.done ? ' done' : ''), onclick: () => { if (q.app) Apps.open(q.app); else E() && window.TriQuickNote && TriQuickNote(); } },
            h('span', { class: 'hub-q-ic', text: q.done ? '✅' : q.icon }), h('div', {}, h('b', { text: q.text }), h('div', { class: 'eco-bar' }, h('i', { style: { width: Math.round(q.have / q.goal * 100) + '%' } }))), h('small', { text: `${q.have}/${q.goal}` }))));
        const tiles = h('div', { class: 'hub-tiles' }, ...(await todayTiles(D)));
        const cont = h('div', { class: 'hub-card' }, h('h3', { text: '↩️ Pick up where you left off' }), ...continueCards());
        const recent = h('div', { class: 'hub-card' }, h('h3', {}, h('span', { text: '🕒 Lately' }), h('button', { class: 'btn small-btn', text: 'Full timeline ›', onclick: () => { page = 'timeline'; draw(); } })),
          ...(D.timeline.length ? D.timeline.slice(0, 7).map(e => tlRow(e)) : [h('div', { class: 'muted', text: 'Nothing yet! Log a cloud, read a story, or play Cloud Quiz — everything you do shows up here.' })]));
        const newest = Object.entries(D.badges).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => E().BADGES.find(b => b[0] === id)).filter(Boolean);
        const bcard = h('div', { class: 'hub-card' }, h('h3', {}, h('span', { text: '🏅 Newest badges' }), h('button', { class: 'btn small-btn', text: 'All badges ›', onclick: () => { page = 'badges'; draw(); } })),
          newest.length ? h('div', { class: 'hub-bmini' }, newest.map(b => h('div', { title: b[3] }, h('span', { text: b[1] }), h('small', { text: b[2] })))) : h('div', { class: 'muted small', text: 'Your first badge is one cloud away. Open Sky Journal!' }));
        body.append(card, tiles, h('div', { class: 'hub-cols' }, h('div', {}, quests, cont), h('div', {}, recent, bcard)));
      }
      const greet = () => { const hr = new Date().getHours(); return hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'; };
      function streak(D) { let n = 0; const d = new Date(); for (;;) { const k = E().dkey(d); const day = D.days[k]; const active = day && Object.keys(day).some(x => !x.startsWith('open:')); if (!active) { if (n === 0 && k === E().dkey()) { d.setDate(d.getDate() - 1); continue; } break; } n++; d.setDate(d.getDate() - 1); } return n; }
      async function todayTiles(D) {
        const w = window.TriWeather && TriWeather.get(); const c = w && w.current; const k = E().dkey(); const day = D.days[k] || {};
        const up = (window.TriStorm && w) ? TriStorm.upcoming(w, 12) : []; const storm = up.find(x => x.code >= 95) || up.find(x => x.pop >= 60);
        const P = Settings.get('storyProgress') || {};
        const tile = (ic, big, small, app, args) => h('div', { class: 'hub-tile', onclick: () => app && Apps.open(app, args || {}) }, h('div', { class: 'hub-tile-ic', html: ic }), h('b', { text: big }), h('small', { text: small }));
        return [
          tile(c ? I.weatherFor(c.weather_code, c.is_day) : '🌦️', c ? Math.round(c.temperature_2m) + '°C' : '--', storm ? (storm.code >= 95 ? '⛈️ storms ' : '🌧️ rain ') + 'around ' + new Date(storm.at).toLocaleTimeString([], { hour: 'numeric' }) : 'No storms in the next 12 h', 'weather'),
          tile('☁️', String(day.journal || 0), 'sky entries today', 'skyjournal'),
          tile('🎯', (day.focus || 0) + ' min', 'focused today', 'focus'),
          tile('📖', String(day.page || 0), 'pages read today', 'stories'),
          tile('💻', `${(Settings.get('lessonsDone') || []).length}/${(window.TriLessons || []).length || 10}`, 'TriCode lessons', 'code'),
          tile('✔️', String(window.TriPlanner && TriPlanner._open != null ? TriPlanner._open : (day.task || 0)), window.TriPlanner && TriPlanner._open != null ? 'tasks left today' : 'tasks done today', 'planner')
        ];
      }
      function continueCards() {
        const out = []; const P = Settings.get('storyProgress') || {};
        const last = Object.entries(P).filter(([, v]) => !v.done).sort((a, b) => (b[1].at || 0) - (a[1].at || 0))[0];
        const card = (ic, t, s, run) => h('div', { class: 'hub-cont', onclick: run }, h('span', { text: ic }), h('div', {}, h('b', { text: t }), h('small', { class: 'muted', text: s })), h('span', { class: 'muted', html: I.U.chevR }));
        if (last) { const id = last[0]; const s = (storyIdx || []).find(x => x.id === id); const title = s ? s.title : id.replace(/-/g, ' ').replace(/\b\w/g, m => m.toUpperCase()); out.push(card('📖', 'Keep reading', title, () => Apps.open('stories', { story: id }))); }
        const ld = Settings.get('lessonsDone') || []; if (window.TriLessons && ld.length < TriLessons.length) { const i = Math.min(Settings.get('lessonAt') || 0, TriLessons.length - 1); out.push(card('💻', `TriCode lesson ${i + 1}`, TriLessons[i] ? TriLessons[i].title : '', () => Apps.open('code'))); }
        const D = E().data(); const j = D.timeline.find(e => e.kind === 'journal'); out.push(card('☁️', j ? 'Log today\'s sky' : 'Start your Sky Journal', j ? 'Last: ' + j.title.replace('Logged ', '') + ' · ' + E().ago(j.t) : 'Take a photo of the clouds', () => Apps.open('skyjournal')));
        const n = D.timeline.find(e => e.kind === 'note' && e.path); if (n) out.push(card('📝', 'Your last quick note', n.title.replace('Quick note: ', ''), () => Tri.openFile(n.path)));
        return out;
      }
      function tlRow(e) {
        const K = E().KIND[e.kind] || {};
        return h('div', { class: 'hub-tl' }, h('div', { class: 'hub-tl-ic', html: E().appIcon(e.app === 'tricode' ? 'code' : e.app) }),
          h('div', { class: 'hub-tl-main', onclick: () => E().openItem(e) }, h('b', { text: e.title }), h('small', { class: 'muted', text: `${K.label || e.app} · ${E().ago(e.t)}` })),
          h('button', { class: 'iconbtn', title: 'Share', text: '📤', onclick: () => E().share({ title: e.title, text: `${e.title} (${new Date(e.t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}) — from my TrimangeesOS timeline.`, path: e.path, from: e.app }) }));
      }

      // ---------------- timeline
      async function timeline() {
        const D = E().data();
        const kinds = ['all', ...new Set(D.timeline.map(e => e.kind))];
        body.append(h('div', { class: 'hub-h1', text: '🕒 Timeline' }), h('div', { class: 'muted', style: { marginBottom: '10px' }, text: 'Everything you did, in every app, in one place. Click an item to jump back into it.' }),
          h('div', { class: 'hub-chips' }, kinds.map(k => h('button', { class: 'hub-chip' + (filter === k ? ' on' : ''), text: k === 'all' ? 'Everything' : `${(E().KIND[k] || {}).icon || ''} ${(E().KIND[k] || {}).label || k}`, onclick: () => { filter = k; draw(); } }))));
        const list = D.timeline.filter(e => filter === 'all' || e.kind === filter);
        if (!list.length) return body.append(h('div', { class: 'hub-empty', text: '🌤️ Nothing here yet.' }));
        let lastDay = '';
        for (const e of list.slice(0, 300)) {
          const d = new Date(e.t); const k = E().dkey(d);
          if (k !== lastDay) { lastDay = k; const lab = k === E().dkey() ? 'Today' : k === E().dkey(new Date(Date.now() - 864e5)) ? 'Yesterday' : d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }); body.append(h('div', { class: 'hub-day', text: lab })); }
          body.append(tlRow(e));
        }
      }

      // ---------------- badges
      async function badges() {
        const D = E().data();
        body.append(h('div', { class: 'hub-h1', text: `🏅 Badges · ${Object.keys(D.badges).length} of ${E().BADGES.length}` }), h('div', { class: 'muted', style: { marginBottom: '14px' }, text: 'Each badge is +50 ⭐. They come from lots of different apps — try them all!' }));
        const g = h('div', { class: 'hub-badges' });
        for (const [id, icon, name, desc, , prog] of E().BADGES) {
          const got = D.badges[id]; let p = null; try { p = prog && prog(); } catch {}
          g.append(h('div', { class: 'hub-badge' + (got ? ' got' : '') }, h('div', { class: 'hub-b-ic', text: icon }), h('b', { text: name }), h('small', { text: desc }),
            got ? h('div', { class: 'hub-b-when', text: 'Unlocked ' + new Date(got).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) }) : p ? h('div', { class: 'eco-bar', title: `${Math.min(p[0], p[1])}/${p[1]}` }, h('i', { style: { width: Math.min(100, Math.round(p[0] / p[1] * 100)) + '%' } })) : h('div', { class: 'hub-b-when', text: '🔒 Not yet' })));
        }
        body.append(g);
      }

      // ---------------- my week (chart)
      async function week() {
        const D = E().data();
        body.append(h('div', { class: 'hub-h1', text: '📊 My week' }));
        const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); days.push([d, D.days[E().dkey(d)] || {}]); }
        const SER = [['journal', '☁️ Sky entries', '#5ab0ff', 1], ['page', '📖 Pages ÷5', '#b48cff', 5], ['focus', '🎯 Focus min ÷10', '#ffb15a', 10], ['quiz', '❓ Quizzes', '#4fd1a5', 1], ['note', '📝 Notes', '#ff7aa8', 1], ['lesson', '💻 Lessons', '#7ad7ff', 1]];
        const cv = h('canvas', { class: 'hub-chart' }); const legend = h('div', { class: 'hub-legend' }, SER.map(s => h('span', { html: `<i style="background:${s[2]}"></i>${s[1]}` })));
        body.append(h('div', { class: 'hub-card' }, cv, legend));
        requestAnimationFrame(() => {
          const W = cv.clientWidth || 800, H = 260, dpr = devicePixelRatio || 1; cv.width = W * dpr; cv.height = H * dpr; const x = cv.getContext('2d'); x.scale(dpr, dpr);
          const val = (day, s) => (day[s[0]] || 0) / s[3];
          const max = Math.max(4, ...days.map(([, d]) => SER.reduce((a, s) => a + val(d, s), 0)));
          const css = getComputedStyle(document.body); const fg = css.getPropertyValue('--text') || '#ccc';
          const bw = (W - 60) / 7; x.font = '12px Segoe UI, sans-serif';
          for (let g = 0; g <= 4; g++) { const y = H - 30 - (H - 50) * g / 4; x.strokeStyle = 'rgba(128,128,128,.18)'; x.beginPath(); x.moveTo(40, y); x.lineTo(W - 10, y); x.stroke(); x.fillStyle = 'rgba(128,128,128,.8)'; x.fillText(Math.round(max * g / 4), 8, y + 4); }
          days.forEach(([d, day], i) => {
            let y = H - 30; const bx = 48 + i * bw + bw * .18, w = bw * .64;
            SER.forEach(s => { const v = val(day, s); if (!v) return; const hgt = (H - 50) * v / max; x.fillStyle = s[2]; x.beginPath(); x.roundRect ? x.roundRect(bx, y - hgt, w, hgt, 4) : x.rect(bx, y - hgt, w, hgt); x.fill(); y -= hgt + 1; });
            x.fillStyle = fg.trim() || '#ccc'; x.textAlign = 'center'; x.fillText(i === 6 ? 'Today' : d.toLocaleDateString([], { weekday: 'short' }), bx + w / 2, H - 10); x.textAlign = 'left';
          });
        });
        const sum = k => days.reduce((a, [, d]) => a + (d[k] || 0), 0);
        body.append(h('div', { class: 'hub-tiles' }, [['☁️', sum('journal'), 'sky entries'], ['📖', sum('page'), 'pages read'], ['🎯', sum('focus') + ' min', 'focused'], ['❓', sum('quiz'), 'quizzes'], ['📝', sum('note'), 'notes'], ['📖', sum('story'), 'stories finished']].map(([ic, b, s]) => h('div', { class: 'hub-tile' }, h('div', { class: 'hub-tile-ic', text: ic }), h('b', { text: String(b) }), h('small', { text: s + ' this week' })))));
        const best = Object.entries(D.types).sort((a, b) => b[1] - a[1])[0];
        body.append(h('div', { class: 'hub-card' }, h('h3', { text: '✨ Fun facts about you' }),
          h('div', { class: 'hub-facts' }, [
            best ? `Your most-spotted cloud is <b>${esc(best[0])}</b> (${best[1]} time${best[1] === 1 ? '' : 's'}).` : 'You have not logged a cloud yet — the sky is waiting!',
            `You have opened <b>${Object.keys(D.apps).length}</b> different apps. Favourite: <b>${esc(E().appName(Object.entries(D.apps).sort((a, b) => b[1] - a[1])[0]?.[0] || 'trihub'))}</b>.`,
            `In total you have read <b>${D.counts.page || 0}</b> pages and focused for <b>${Math.round((D.counts.focus || 0) / 6) / 10}</b> hours.`,
            `You have finished all Sky Quests on <b>${D.questDays}</b> day${D.questDays === 1 ? '' : 's'}.`
          ].map(t => h('div', { html: t })))));
      }

      // ---------------- family leaderboard (shared with the browser's TrimangeePoints)
      async function family() {
        body.append(h('div', { class: 'hub-h1', text: '👪 Family leaderboard' }), h('div', { class: 'muted', style: { marginBottom: '12px' }, text: 'TrimangeePoints from every app (and from the Trimangees Browser) add up together and sync with your family.' }));
        const box = h('div', { class: 'hub-card' }, h('div', { class: 'muted', text: 'Loading…' })); body.append(box);
        let rows = null; try { rows = window.TriPoints && TriPoints.board ? await TriPoints.board() : null; } catch {}
        box.innerHTML = '';
        if (!rows || !rows.length) { box.append(h('div', { class: 'muted', text: 'The leaderboard needs the internet. Your own points are safe on the pendrive.' })); return; }
        rows.forEach((r, i) => { const L = E().levelOf(r.total || 0); box.append(h('div', { class: 'hub-fam' + (r.name === me() ? ' me' : '') }, h('span', { class: 'hub-fam-n', text: ['🥇', '🥈', '🥉'][i] || String(i + 1) }), h('span', { class: 'avatar', style: { '--c': r.color || '#4a7fe0' }, text: (r.name || '?')[0] }), h('b', { text: r.name }), h('span', { class: 'muted small', text: r.total == null ? 'offline' : `${L.icon} ${L.name}` }), h('span', { class: 'hub-fam-p', text: r.total == null ? '—' : r.total.toLocaleString() + ' ⭐' }))); });
      }

      // ---------------- how it all connects (a little map)
      async function links() {
        body.append(h('div', { class: 'hub-h1', text: '🌐 How your apps work together' }), h('div', { class: 'muted', style: { marginBottom: '12px' }, text: 'Every line is a real connection. Click any app to open it.' }));
        // TriHub in the middle, apps in a ring; spokes = what each app sends to TriHub, arcs = apps suggesting each other
        const RING = [['skyjournal', 'every entry'], ['stories', 'pages + stories'], ['weather', 'today + alerts'], ['nightsky', 'night-owl badge'], ['focus', 'minutes focused'], ['automations', 'reacts to events'], ['atlas', 'sightings'], ['code', 'lessons'], ['cloudquiz', 'scores'], ['browser', 'family points']].filter(r => Apps.get(r[0]));
        const cx = 480, cy = 250, rx = 380, ry = 195; const pos = { trihub: [cx, cy] };
        RING.forEach(([id], i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / RING.length; pos[id] = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
        const ARCS = [['cloudquiz', 'skyjournal'], ['cloudquiz', 'atlas'], ['stories', 'cloudquiz'], ['stories', 'nightsky'], ['weather', 'skyjournal'], ['weather', 'automations'], ['focus', 'automations']].filter(([a, b]) => pos[a] && pos[b]);
        let svg = RING.map(([id]) => `<line class="spoke" x1="${cx}" y1="${cy}" x2="${pos[id][0]}" y2="${pos[id][1]}"/>`).join('');
        svg += ARCS.map(([a, b]) => { const [x1, y1] = pos[a], [x2, y2] = pos[b]; const mx = (x1 + x2) / 2, my = (y1 + y2) / 2; const qx = mx + (mx - cx) * .35, qy = my + (my - cy) * .35; return `<path class="arc" d="M${x1},${y1} Q${qx},${qy} ${x2},${y2}"/>`; }).join('');
        const map = h('div', { class: 'hub-map' }, h('div', { class: 'hub-map-svg', html: `<svg viewBox="0 0 960 500" preserveAspectRatio="none">${svg}</svg>` }));
        RING.forEach(([id, lab]) => { const [x, y] = pos[id]; const lx = cx + (x - cx) * .5, ly = cy + (y - cy) * .5; map.append(h('div', { class: 'hub-lab', style: { left: (lx / 9.6) + '%', top: (ly / 5) + '%' }, text: lab })); });
        [['trihub', ''], ...RING].forEach(([id]) => { const [x, y] = pos[id]; map.append(h('button', { class: 'hub-node' + (id === 'trihub' ? ' core' : ''), style: { left: (x / 9.6) + '%', top: (y / 5) + '%' }, onclick: () => id !== 'trihub' && Apps.open(id) }, h('span', { html: Apps.icon(id) }), h('small', { text: Apps.get(id).name }))); });
        body.append(h('div', { class: 'hub-legend', style: { marginBottom: '8px' } }, h('span', { html: '<i style="background:#6e96f0"></i>sends to TriHub' }), h('span', { html: '<i style="background:#ffb15a"></i>apps suggest each other: storm alert → Sky Journal, cloud stories → Cloud Quiz, space stories → Night Sky, tricky quiz → Cloud Atlas, rain/thunder → Automations' })));
        body.append(map);
        body.append(h('div', { class: 'hub-card' }, h('h3', { text: '🔗 Shared everywhere' }), h('div', { class: 'hub-facts' }, [
          '<b>📤 Share sheet</b> — share from TriHub, notifications, the clipboard, or TriShell (<code>share file.txt</code>) to Quick Notes, TriMail, Sky Journal, a file, or read aloud.',
          '<b>📋 Clipboard history</b> — press <b>Ctrl+Shift+V</b> anywhere to paste something you copied earlier. Pin the things you use a lot.',
          '<b>🔎 Search</b> — the taskbar search now finds stories, badges, lessons, automations and your timeline too.',
          '<b>⚡ Automations</b> — new “when” choices: when you save a journal entry, finish a story, end a focus session, finish a quiz, unlock a badge, or finish your Sky Quests.',
          '<b>💻 TriShell</b> — new commands: <code>hub</code>, <code>level</code>, <code>badges</code>, <code>quests</code>, <code>timeline</code>, <code>share</code>, <code>clip</code>, <code>journal</code>.'
        ].map(t => h('div', { html: t })))));
      }

      draw();
    }
  });

  // ------------------------------------------------------------------ open at startup, pinned to the taskbar, and the floating storm button
  const tbH = () => (document.getElementById('taskbar') || { offsetHeight: 48 }).offsetHeight;
  function openFull(fromRect) {
    const ex = Tri.WM.wins.find(w => w.app === 'trihub');
    const go = () => { const w = Apps.open('trihub'); if (w && w.state !== 'max') Tri.WM.maximize(w, true); if (w) Tri.WM.focus(w); bubble.sync(); };
    if (ex || !fromRect) return go();
    // grow from the button to full size
    const g = h('div', { class: 'hub-grow' }); document.body.append(g);
    Object.assign(g.style, { left: fromRect.left + 'px', top: fromRect.top + 'px', width: fromRect.width + 'px', height: fromRect.height + 'px', borderRadius: '50%' });
    requestAnimationFrame(() => requestAnimationFrame(() => Object.assign(g.style, { left: '0px', top: '0px', width: innerWidth + 'px', height: (innerHeight - tbH()) + 'px', borderRadius: '0px' })));
    setTimeout(go, 230); setTimeout(() => { g.style.opacity = 0; }, 260); setTimeout(() => g.remove(), 520);
  }
  const bubble = (() => {
    let el = null, hidden = true, lastClose = null;
    function make() {
      el = h('div', { id: 'hub-bubble', title: 'TriHub — click to open, drag to move', html: TriStormLogo(true) + '<span class="hb-n"></span>' });
      document.body.append(el);
      const pos = Settings.get('hubBubblePos'); place(pos ? pos.x : innerWidth - 90, pos ? pos.y : innerHeight - tbH() - 110);
      let sx, sy, ox, oy, moved = false, down = false;
      el.addEventListener('pointerdown', e => { if (e.button !== 0) return; down = true; moved = false; sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; el.classList.add('drag'); place(ox + dx, oy + dy); });
      el.addEventListener('pointerup', e => { if (!down) return; down = false; el.classList.remove('drag'); if (moved) Settings.set('hubBubblePos', { x: el.offsetLeft, y: el.offsetTop }); else if (!el._noClick) { const r = el.getBoundingClientRect(); hide(); openFull(r); } el._noClick = false; });
      el.addEventListener('contextmenu', e => { e.preventDefault(); Apps.open('settings', { page: 'ecosystem' }); });
      addEventListener('resize', () => el && place(el.offsetLeft, el.offsetTop));
    }
    function place(x, y) { const s = 60; x = Math.max(6, Math.min(innerWidth - s - 6, x)); y = Math.max(6, Math.min(innerHeight - tbH() - s - 6, y)); el.style.left = x + 'px'; el.style.top = y + 'px'; }
    function show() {
      if (!el) make(); if (!hidden) return; hidden = false; el.style.display = '';
      el.classList.remove('pop'); void el.offsetWidth;
      if (lastClose && Date.now() - lastClose.t < 1500) {
        // the closing window shrinks down into the button
        const r = lastClose.r, b = el.getBoundingClientRect(); const g = h('div', { class: 'hub-grow' }); document.body.append(g);
        Object.assign(g.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: '8px' });
        requestAnimationFrame(() => requestAnimationFrame(() => Object.assign(g.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px', borderRadius: '50%', opacity: .6 })));
        setTimeout(() => g.remove(), 300); el.style.visibility = 'hidden'; setTimeout(() => { el.style.visibility = ''; el.classList.add('pop'); }, 240);
      } else el.classList.add('pop');
      lastClose = null; count();
    }
    function hide() { hidden = true; if (el) el.style.display = 'none'; }
    async function count() { if (!el || !E()) return; try { const q = await E().todaysQuests(); const left = q.filter(x => !x.done).length; const n = el.querySelector('.hb-n'); n.textContent = left || ''; n.style.display = left ? '' : 'none'; n.title = left + ' Sky Quests left today'; } catch {} }
    function sync() {
      const maxed = Tri.WM.wins.some(w => w.desk === Tri.WM.desk && w.state === 'max' && !w.el.classList.contains('asleep'));
      const want = Settings.user && Settings.get('hubBubble') !== false && !maxed && !document.querySelector('.window.fullscreen') && !document.getElementById('lock') && document.getElementById('taskbar') && !Tri.WM.wins.some(w => w.app === 'trihub');
      want ? show() : hide();
      if (el) el.classList.toggle('dim', Tri.WM.wins.some(w => w.desk === Tri.WM.desk && w.state === 'max'));
      if (!Settings.user && el) { el.remove(); el = null; hidden = true; }
    }
    return { sync, count, closedFrom: r => { lastClose = { r, t: Date.now() }; setTimeout(sync, 200); } };
  })();
  window.TriHubBubble = bubble;
  Bus.on('wins', () => setTimeout(bubble.sync, 50));
  Bus.on('eco:changed', () => bubble.count());
  Bus.on('setting:hubBubble', () => bubble.sync());
  setInterval(bubble.sync, 1000);

  // first time this version runs: pin TriHub to the taskbar (once — unpinning it later is respected)
  function pinOnce() { if (!Settings.user || Settings.data.v110hubPin) return; Settings.data.v110hubPin = true; const p = Settings.get('pinned') || []; if (!p.includes('trihub')) Settings.set('pinned', ['trihub', ...p]); }
  // open TriHub full size whenever the OS starts up and you sign in
  Bus.on('signedin', () => { pinOnce(); if (Settings.get('hubAtStart') !== false) setTimeout(() => openFull(null), 900); });
  setInterval(pinOnce, 2000);
})();
