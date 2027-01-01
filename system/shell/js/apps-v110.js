// TrimangeesOS Max 1.10 — the ecosystem.
// Every app reports what you do to one place (TriEco). From that one place come: the timeline, TrimangeePoints and
// weather-named levels, badges, daily Sky Quests, cross-app suggestions, automations triggers, search results,
// the share sheet, clipboard history, and the TriHub app that shows it all together.
(function () {
  const { h, esc, Settings, Bus, Notify, Apps } = Tri; const I = Icons;
  const me = () => Settings.user;
  const pad = n => String(n).padStart(2, '0');
  const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const EFILE = () => `/Users/${me()}/.tri/eco.json`;
  const appName = id => (Apps.get(id) || {}).name || id;
  const appIcon = id => { try { return Apps.icon(id); } catch { return I.A.logo(); } };
  const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + ' min ago' : s < 86400 ? Math.floor(s / 3600) + ' h ago' : new Date(t).toLocaleDateString([], { day: 'numeric', month: 'short' }); };

  // ------------------------------------------------------------------ store
  const blank = () => ({ timeline: [], counts: {}, days: {}, badges: {}, quests: null, clip: [], types: {}, apps: {}, points: 0, questDays: 0, welcomed: '' });
  let D = null, loadedFor = null, loading = null;
  async function load() {
    if (!me()) return blank();
    if (D && loadedFor === me()) return D;
    if (!loading) loading = (async () => { const d = await API.readJSON(EFILE(), {}).catch(() => ({})); D = { ...blank(), ...d }; loadedFor = me(); loading = null; return D; })();
    return loading;
  }
  let saveT = null;
  function save() { clearTimeout(saveT); saveT = setTimeout(async () => { if (!D || loadedFor !== me()) return; try { if (!(await API.exists(`/Users/${me()}/.tri`))) await API.mkdir(`/Users/${me()}/.tri`); } catch {} API.writeJSON(EFILE(), { ...D, timeline: D.timeline.slice(0, 600), clip: D.clip.slice(0, 40) }).catch(() => {}); }, 600); }
  Bus.on('settings', () => { if (loadedFor && loadedFor !== me()) { D = null; loadedFor = null; } });

  // ------------------------------------------------------------------ what each app is worth
  const KIND = {
    journal: { pts: 15, icon: '☁️', label: 'Sky Journal' }, quiz: { pts: 0, icon: '❓', label: 'Cloud Quiz' }, focus: { pts: 0, icon: '🎯', label: 'Focus' },
    story: { pts: 40, icon: '📖', label: 'Stories' }, lesson: { pts: 20, icon: '💻', label: 'TriCode' }, note: { pts: 3, icon: '📝', label: 'Notes' },
    alert: { pts: 5, icon: '📡', label: 'Storm alerts' }, atlas: { pts: 10, icon: '🗺️', label: 'Cloud Atlas' }, game: { pts: 10, icon: '🎮', label: 'Games' },
    badge: { pts: 0, icon: '🏅', label: 'Badges' }, quest: { pts: 0, icon: '✅', label: 'Sky Quests' }, share: { pts: 2, icon: '📤', label: 'Shared' }, auto: { pts: 0, icon: '⚡', label: 'Automations' }
  };
  function pointsFor(e) {
    if (e.kind === 'quiz') return e.score * 2 + (e.score === e.n ? 10 : 0);
    if (e.kind === 'focus') return e.min || 0;
    if (e.kind === 'story') return e.long ? 120 : 40;
    return (KIND[e.kind] || {}).pts || 0;
  }

  // ------------------------------------------------------------------ levels (named after the weather, of course)
  const LEVELS = [['Clear Sky', 0, '☀️'], ['Light Breeze', 100, '🍃'], ['Drizzle', 250, '🌦️'], ['Shower', 500, '🌧️'], ['Downpour', 900, '☔'], ['Thunderhead', 1500, '🌩️'],
    ['Storm Chaser', 2400, '⛈️'], ['Supercell', 3600, '🌪️'], ['Hurricane Hunter', 5200, '🌀'], ['Sky Master', 7500, '🌈']];
  function levelOf(p) {
    let i = 0; while (i < LEVELS.length - 1 && p >= LEVELS[i + 1][1]) i++;
    const [name, at, icon] = LEVELS[i]; const next = LEVELS[i + 1];
    return { n: i + 1, name, icon, at, next: next ? next[1] : null, nextName: next ? next[0] : null, frac: next ? (p - at) / (next[1] - at) : 1, points: p };
  }
  async function total() {
    if (window.TriPoints && TriPoints.total) { try { return await TriPoints.total(); } catch {} }
    return (await load()).points;
  }
  async function award(n, why) {
    if (!n) return; const d = await load(); const before = levelOf(await total()).n; d.points += n; save();
    if (window.TriPoints) { try { await TriPoints.award(n, why); } catch {} }
    pointsChip(n, why);
    const after = levelOf(await total());
    if (after.n > before) { Tri.sound('logon'); Notify.push({ app: 'TriHub', icon: appIcon('trihub'), title: `${after.icon} Level ${after.n}: ${after.name}!`, body: after.next ? `${after.next - after.points} points to ${after.nextName}.` : 'You reached the top level. Sky Master!', timeout: 9000, actions: [{ label: 'Open TriHub', primary: true, run: () => Apps.open('trihub') }] }); }
    Bus.emit('eco:changed');
  }
  function pointsChip(n, why) {
    if (Settings.get('ecoChips') === false) return;
    const live = document.querySelectorAll('.eco-chip:not(.out)').length; if (live >= 4) return;
    const c = h('div', { class: 'eco-chip', style: { bottom: (64 + live * 42) + 'px' }, html: `<b>+${n}</b> ⭐ <span>${esc(why || '')}</span>` }); document.body.append(c);
    setTimeout(() => c.classList.add('out'), 2200); setTimeout(() => c.remove(), 2700);
  }

  // ------------------------------------------------------------------ badges
  const C = k => (D && D.counts[k]) || 0;
  const BADGES = [
    ['first-cloud', '☁️', 'First cloud', 'Save your first Sky Journal entry', () => C('journal') >= 1, () => [C('journal'), 1]],
    ['journal10', '📔', 'Sky diarist', 'Save 10 Sky Journal entries', () => C('journal') >= 10, () => [C('journal'), 10]],
    ['journal50', '📚', 'Cloud keeper', 'Save 50 Sky Journal entries', () => C('journal') >= 50, () => [C('journal'), 50]],
    ['cb', '⛈️', 'Cumulonimbus spotter', 'Log a cumulonimbus in Sky Journal or Cloud Atlas', () => !!(D.types.cumulonimbus || D.types.Cumulonimbus)],
    ['allten', '🌈', 'The whole sky', 'Log all 10 main cloud types in Sky Journal', () => ['cirrus', 'cirrocumulus', 'cirrostratus', 'altocumulus', 'altostratus', 'nimbostratus', 'stratocumulus', 'stratus', 'cumulus', 'cumulonimbus'].every(t => D.types[t]), () => [['cirrus', 'cirrocumulus', 'cirrostratus', 'altocumulus', 'altostratus', 'nimbostratus', 'stratocumulus', 'stratus', 'cumulus', 'cumulonimbus'].filter(t => D.types[t]).length, 10]],
    ['quiz1', '❓', 'Quiz time', 'Play your first Cloud Quiz', () => C('quiz') >= 1],
    ['perfect', '🏆', 'Perfect sky', 'Score 10 out of 10 in Cloud Quiz', () => C('perfect') >= 1],
    ['streak3', '🔥', 'On a roll', 'Reach a 3-day daily challenge streak', () => ((Settings.get('cloudQuizDaily') || {}).streak || 0) >= 3, () => [((Settings.get('cloudQuizDaily') || {}).streak || 0), 3]],
    ['story1', '📖', 'The end', 'Finish your first story', () => C('story') >= 1],
    ['story5', '🐛', 'Bookworm', 'Finish 5 stories', () => C('story') >= 5, () => [C('story'), 5]],
    ['story20', '🦉', 'Library owl', 'Finish 20 stories', () => C('story') >= 20, () => [C('story'), 20]],
    ['long1', '🏔️', 'Long reader', 'Finish a long story (50+ pages)', () => C('longstory') >= 1],
    ['pages100', '📄', 'Page turner', 'Read 100 pages', () => C('page') >= 100, () => [C('page'), 100]],
    ['focus1', '🎯', 'In the zone', 'Finish your first focus session', () => C('focusN') >= 1],
    ['focus300', '🧘', 'Deep focus', 'Focus for 5 hours in total', () => C('focus') >= 300, () => [C('focus'), 300]],
    ['lesson1', '💻', 'Hello, world', 'Finish your first TriCode lesson', () => C('lesson') >= 1],
    ['lesson10', '🎓', 'TriCode graduate', 'Finish all 10 TriCode lessons', () => ((Settings.get('lessonsDone') || []).length) >= 10, () => [(Settings.get('lessonsDone') || []).length, 10]],
    ['note10', '📝', 'Note taker', 'Write 10 quick notes', () => C('note') >= 10, () => [C('note'), 10]],
    ['alert1', '📡', 'Storm watcher', 'Get your first storm alert', () => C('alert') >= 1],
    ['auto1', '⚡', 'Automator', 'Make your first automation', () => !!(window.TriAuto && TriAuto.rules().length)],
    ['night', '🌌', 'Night owl', 'Look at Night Sky after 7 pm', () => C('nightowl') >= 1],
    ['early', '🌅', 'Early bird', 'Use TrimangeesOS before 7 am', () => C('early') >= 1],
    ['explorer', '🧭', 'Explorer', 'Open 15 different apps', () => Object.keys(D.apps).length >= 15, () => [Object.keys(D.apps).length, 15]],
    ['share5', '📤', 'Sharer', 'Share 5 things with the share sheet', () => C('share') >= 5, () => [C('share'), 5]],
    ['game', '🎮', 'Game on', 'Win a weather game', () => C('game') >= 1],
    ['quests', '✅', 'Quest keeper', 'Finish all Sky Quests on 3 days', () => D.questDays >= 3, () => [D.questDays, 3]],
    ['eco', '🌐', 'Connected', 'Do things in 6 different apps', () => new Set(D.timeline.filter(e => !['badge', 'quest'].includes(e.kind)).map(e => e.app)).size >= 6, () => [new Set(D.timeline.filter(e => !['badge', 'quest'].includes(e.kind)).map(e => e.app)).size, 6]]
  ];
  async function checkBadges() {
    const d = await load(); const fresh = [];
    for (const [id, icon, name, desc, test] of BADGES) { if (d.badges[id]) continue; let ok = false; try { ok = test(); } catch {} if (ok) { d.badges[id] = Date.now(); fresh.push([id, icon, name, desc]); } }
    if (fresh.length > 1) {
      for (const [id, icon, name] of fresh) pushTimeline({ app: 'trihub', kind: 'badge', title: `${icon} Badge: ${name}`, badge: id });
      Tri.sound('logon');
      Notify.push({ app: 'TriHub', icon: appIcon('trihub'), title: `🏅 ${fresh.length} new badges!`, body: fresh.map(b => b[1] + ' ' + b[2]).join(' · ') + ` · +${fresh.length * 50} ⭐`, timeout: 9000, actions: [{ label: 'See badges', primary: true, run: () => Apps.open('trihub', { page: 'badges' }) }] });
      await award(fresh.length * 50, fresh.length + ' new badges'); fire('badge'); save(); return;
    }
    for (const [id, icon, name, desc] of fresh) {
      pushTimeline({ app: 'trihub', kind: 'badge', title: `${icon} Badge: ${name}`, badge: id });
      Tri.sound('logon');
      Notify.push({ app: 'TriHub', icon: appIcon('trihub'), title: `${icon} New badge: ${name}`, body: desc + ' · +50 ⭐', timeout: 8000, actions: [{ label: 'See badges', primary: true, run: () => Apps.open('trihub', { page: 'badges' }) }, { label: '📤 Share', run: () => share({ title: `I unlocked “${name}”`, text: `${icon} I unlocked the “${name}” badge on TrimangeesOS: ${desc}.`, from: 'trihub' }) }] });
      await award(50, 'Badge: ' + name); fire('badge');
    }
    if (fresh.length) save();
  }

  // ------------------------------------------------------------------ daily Sky Quests
  const QUESTS = [
    ['journal', '☁️', 'Log the sky in Sky Journal', 1, 'skyjournal'], ['page', '📖', 'Read 5 pages of a story', 5, 'stories'], ['focus', '🎯', 'Focus for 25 minutes', 25, 'focus'],
    ['quiz', '❓', 'Play a Cloud Quiz', 1, 'cloudquiz'], ['note', '📝', 'Write a quick note (Ctrl+Shift+N)', 1, null], ['lesson', '💻', 'Finish a TriCode lesson', 1, 'code'],
    ['open:nightsky', '🌌', 'Look at tonight\'s sky in Night Sky', 1, 'nightsky'], ['open:weather', '🌦️', 'Check the forecast', 1, 'weather'], ['atlas', '🗺️', 'Log a sighting in Cloud Atlas', 1, 'atlas']
  ];
  function seedRand(s) { let x = 0; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return () => ((x = (x * 1103515245 + 12345) >>> 0) / 4294967296); }
  function todaysQuests() {
    const d = D; const k = dkey();
    if (!d.quests || d.quests.date !== k) {
      const r = seedRand(k + me()); const pool = QUESTS.filter(q => q[0] !== 'lesson' || (Settings.get('lessonsDone') || []).length < (window.TriLessons || []).length).slice();
      const pick = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(r() * pool.length), 1)[0][0]);
      d.quests = { date: k, ids: pick, done: [], bonus: false }; save();
    }
    return d.quests.ids.map(id => { const q = QUESTS.find(x => x[0] === id); const have = (d.days[k] || {})[id] || 0; return { id, icon: q[1], text: q[2], goal: q[3], app: q[4], have: Math.min(have, q[3]), done: d.quests.done.includes(id) }; });
  }
  async function checkQuests() {
    const d = await load(); const list = todaysQuests(); let changed = false;
    for (const q of list) if (!q.done && q.have >= q.goal) { d.quests.done.push(q.id); changed = true; pushTimeline({ app: 'trihub', kind: 'quest', title: `${q.icon} Sky Quest done: ${q.text}` }); await award(20, 'Sky Quest'); }
    if (!d.quests.bonus && d.quests.done.length >= d.quests.ids.length) { d.quests.bonus = true; d.questDays++; changed = true; Notify.push({ app: 'TriHub', icon: appIcon('trihub'), title: '🌈 All of today\'s Sky Quests done!', body: 'Bonus +30 ⭐. New quests tomorrow.', timeout: 8000 }); await award(30, 'All Sky Quests'); fire('quest'); }
    if (changed) { save(); Bus.emit('eco:changed'); }
  }

  // ------------------------------------------------------------------ counting + logging
  async function count(kind, n = 1) {
    const d = await load(); if (!me()) return; const k = dkey();
    d.counts[kind] = (d.counts[kind] || 0) + n; d.days[k] = d.days[k] || {}; d.days[k][kind] = (d.days[k][kind] || 0) + n;
    const keys = Object.keys(d.days).sort(); while (keys.length > 120) delete d.days[keys.shift()];
    save(); if (!kind.startsWith('open:') || QUESTS.some(q => q[0] === kind)) { await checkQuests(); }
    if (kind === 'page' && d.counts.page % 25 === 0) checkBadges();
  }
  function pushTimeline(e) { D.timeline.unshift({ t: Date.now(), ...e }); save(); Bus.emit('eco:changed'); }
  async function log(e) {
    const d = await load(); if (!me()) return;
    pushTimeline(e);
    if (e.kind === 'journal') { if (e.type) d.types[e.type] = (d.types[e.type] || 0) + 1; }
    if (e.kind === 'atlas' && e.cloud) d.types[e.cloud.toLowerCase()] = (d.types[e.cloud.toLowerCase()] || 0) + 1;
    if (e.kind === 'quiz' && e.score === e.n) await count('perfect');
    if (e.kind === 'story' && e.long) await count('longstory');
    if (e.kind === 'focus') await count('focusN');
    await count(e.kind, e.kind === 'focus' ? (e.min || 0) : 1);
    await award(pointsFor(e), e.title);
    await checkBadges();
    suggest(e);
    fire({ journal: 'journal', story: 'story', focus: 'focusdone', quiz: 'quizdone' }[e.kind]);
  }
  function fire(type) { if (type && window.TriAuto) { TriAuto.ensure && TriAuto.ensure().then(() => TriAuto.fire(type)); } }

  // ------------------------------------------------------------------ apps suggesting each other
  const RELATED = {
    clouds: [['❓ Cloud Quiz', 'cloudquiz'], ['☁️ Log the sky', 'skyjournal']], weather: [['🌦️ Weather', 'weather'], ['☁️ Log the sky', 'skyjournal']],
    storms: [['⛈️ Storm alerts', 'settings', { page: 'stormalerts' }], ['☁️ Log the sky', 'skyjournal']], lightning: [['⛈️ Storm alerts', 'settings', { page: 'stormalerts' }], ['🌦️ Weather', 'weather']],
    space: [['🌌 Night Sky', 'nightsky']], aurora: [['🌌 Night Sky', 'nightsky']], snow: [['🌦️ Weather', 'weather']], planes: [['🌦️ Weather', 'weather'], ['🌍 Earth', 'earth']],
    rocks: [['🗺️ Cloud Atlas', 'atlas']], volcanoes: [['🗺️ Cloud Atlas', 'atlas']], ocean: [['🌦️ Weather', 'weather']], mountains: [['☁️ Log the sky', 'skyjournal']], desert: [['🌌 Night Sky', 'nightsky']]
  };
  function suggest(e) {
    if (e.kind === 'story') {
      const rel = (RELATED[e.topic] || []).filter(r => Apps.get(r[1]));
      Notify.push({ app: 'Stories', icon: appIcon('stories'), title: '📖 ' + e.title.replace('Finished ', 'You finished '), body: `+${e.long ? 120 : 40} ⭐. Enjoyed it? Try something that goes with it:`, timeout: 12000,
        actions: [...rel.slice(0, 2).map((r, i) => ({ label: r[0], primary: i === 0, run: () => Apps.open(r[1], r[2] || {}) })), { label: '📤 Share', run: () => share({ title: e.title, text: `${e.title.replace('Finished', 'I just finished')} in the Stories app on TrimangeesOS.`, from: 'stories' }) }] });
    }
    if (e.kind === 'quiz' && e.score < e.n * 0.6 && Apps.get('atlas')) Notify.push({ app: 'Cloud Quiz', icon: appIcon('cloudquiz'), title: 'Tricky clouds?', body: 'Cloud Atlas has big pictures of every type. Then look up and log a real one!', timeout: 9000, actions: [{ label: '🗺️ Cloud Atlas', primary: true, run: () => Apps.open('atlas') }, { label: '☁️ Sky Journal', run: () => Apps.open('skyjournal') }] });
    if (e.kind === 'quiz' && e.score === e.n) Notify.push({ app: 'Cloud Quiz', icon: appIcon('cloudquiz'), title: '🏆 Perfect! Now find one for real', body: 'Go outside and log a real cloud in Sky Journal.', timeout: 9000, actions: [{ label: '☁️ Sky Journal', primary: true, run: () => Apps.open('skyjournal') }, { label: '📤 Share', run: () => share({ title: 'Perfect Cloud Quiz', text: `🏆 I scored ${e.score}/${e.n} in Cloud Quiz (${e.level}) on TrimangeesOS!`, from: 'cloudquiz' }) }] });
    if (e.kind === 'journal' && e.type === 'cumulonimbus') Notify.push({ app: 'Sky Journal', icon: appIcon('skyjournal'), title: '⛈️ Cumulonimbus — stay safe!', body: 'These make thunder and lightning. Head indoors if you hear thunder. Want to see what the forecast says?', timeout: 10000, actions: [{ label: '🌦️ Weather', primary: true, run: () => Apps.open('weather') }] });
  }

  // ------------------------------------------------------------------ every app opened counts (Explorer badge, quests, early bird, night owl)
  const origOpen = Apps.open.bind(Apps);
  Apps.open = function (id, args) {
    try {
      if (me() && Apps.get(id) && !Apps.get(id).hidden) {
        load().then(d => { const first = !d.apps[id]; d.apps[id] = (d.apps[id] || 0) + 1; const hr = new Date().getHours(); if (id === 'nightsky' && hr >= 19) count('nightowl'); if (hr < 7 && hr >= 4) count('early'); count('open:' + id); if (first) checkBadges(); });
      }
    } catch {}
    return origOpen(id, args);
  };

  // ------------------------------------------------------------------ share sheet
  async function share(item) {
    item = { title: 'Shared from TrimangeesOS', text: '', ...item };
    const back = h('div', { class: 'sys-dialog-back' });
    const close = () => back.remove();
    const done = async label => { close(); const d = await load(); d.counts.share = (d.counts.share || 0) + 1; save(); pushTimeline({ app: item.from || 'trihub', kind: 'share', title: `📤 Shared “${item.title.replace(/^Quick note: /, '')}” → ${label}` }); award(2, 'Shared'); checkBadges(); };
    const T = [...(window.TriShareTargets || []).map(([a, b, c, f]) => [a, b, c, () => f(item)]),
      ['📝', 'Quick note', 'Save it in Quick Notes', async () => { const dir = `/Users/${me()}/Documents/Quick Notes`; if (!(await API.exists(dir))) await API.mkdir(dir); const n = new Date(); await API.write(`${dir}/${dkey(n)} ${pad(n.getHours())}-${pad(n.getMinutes())} ${item.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 40)}.txt`, item.text + (item.path ? '\n\n' + item.path : '')); Bus.emit('fs:changed'); Notify.push({ app: 'Quick Notes', icon: appIcon('notepad'), title: 'Saved to Quick Notes', body: item.title, silent: true, timeout: 2500 }); return 'Quick note'; }],
      ['✉️', 'TriMail', 'Send it to family', async () => { Apps.open('mail', { compose: { subject: item.title, body: item.text, attachments: item.path ? [item.path] : [] } }); return 'Mail'; }],
      ['☁️', 'Sky Journal', 'Start an entry with this note', async () => { window.__sjPrefill = item.text; Apps.open('skyjournal'); return 'Sky Journal'; }],
      ['📋', 'Copy', 'Copy the text (it goes into clipboard history too)', async () => { await copyText(item.text || item.path || item.title); Notify.push({ app: 'Clipboard', title: 'Copied', body: (item.text || item.title).slice(0, 80), silent: true, timeout: 2000 }); return 'Copied'; }],
      ['💾', 'Save as file', 'Save a text file in Documents', async () => { const p = await Tri.filePicker({ mode: 'save', name: item.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 50) + '.txt', start: `/Users/${me()}/Documents` }); if (!p) return null; await API.write(p, item.text); Bus.emit('fs:changed'); return 'Saved'; }],
      ['🔊', 'Read aloud', 'Hear it out loud', async () => { try { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(item.text || item.title)); } catch {} return 'Read aloud'; }]
    ];
    if (item.path) T.splice(2, 0, ['📂', 'Show in Files', 'Open the folder it is in', async () => { Apps.open('explorer', { path: item.path.replace(/\/[^/]*$/, '') }); return 'Files'; }]);
    const grid = h('div', { class: 'share-grid' }, T.map(([ic, name, sub, run]) => h('button', { class: 'share-t', onclick: async () => { const l = await run(); if (l) done(l); } }, h('div', { class: 'share-ic', text: ic }), h('b', { text: name }), h('small', { text: sub }))));
    back.append(h('div', { class: 'dialog share-sheet' }, h('div', { class: 'dbody' },
      h('h3', { text: '📤 Share' }), h('div', { class: 'share-prev' }, h('b', { text: item.title }), item.text ? h('div', { class: 'muted small', text: item.text.slice(0, 220) }) : null, item.path ? h('div', { class: 'muted small', text: item.path.replace(`/Users/${me()}`, '~') }) : null), grid),
      h('div', { class: 'dfoot' }, h('button', { class: 'btn', text: 'Close', onclick: close }))));
    back.addEventListener('mousedown', e => { if (e.target === back) close(); });
    document.body.append(back);
  }

  // ------------------------------------------------------------------ clipboard: uses the clipboard history that already exists (Ctrl+Shift+V)
  async function copyText(t) { try { await navigator.clipboard.writeText(t); } catch { const ta = h('textarea', { value: t }); document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); } if (window.TriAccess && TriAccess.addClip) TriAccess.addClip(t); }
  const clipPanel = () => window.TriAccess && TriAccess.clipPanel();

  // ------------------------------------------------------------------ open a timeline item where it came from
  function openItem(e) {
    if (e.kind === 'note' && e.path) return Tri.openFile(e.path);
    if (e.kind === 'story' && e.story) return Apps.open('stories', { story: e.story });
    if (e.kind === 'badge') return Apps.open('trihub', { page: 'badges' });
    if (e.kind === 'quest') return Apps.open('trihub');
    if (e.kind === 'alert') return Apps.open('weather');
    if (e.app === 'tricode') return Apps.open('code');
    if (Apps.get(e.app)) return Apps.open(e.app);
  }

  // ------------------------------------------------------------------ search: things from inside your apps
  let storyIdx = null; fetch('stories/index.json').then(r => r.json()).then(j => storyIdx = j.stories).catch(() => {});
  window.TriSearchExtra = q => {
    if (!D || !me()) { load(); return []; }
    const out = []; const m = s => String(s || '').toLowerCase().includes(q);
    (storyIdx || []).filter(s => m(s.title) || m(s.topic) || m(s.blurb)).slice(0, 3).forEach(s => out.push({ icon: appIcon('stories'), title: s.title, sub: 'Story · ' + s.topic, run: () => Apps.open('stories', { story: s.id }) }));
    BADGES.filter(b => m(b[2]) || m(b[3])).slice(0, 2).forEach(b => out.push({ icon: appIcon('trihub'), title: `${b[1]} ${b[2]}`, sub: D.badges[b[0]] ? 'Badge · unlocked' : 'Badge · ' + b[3], run: () => Apps.open('trihub', { page: 'badges' }) }));
    (window.TriLessons || []).forEach((l, i) => { if (m(l.title)) out.push({ icon: appIcon('code'), title: `Lesson ${i + 1}: ${l.title}`, sub: 'TriCode Lessons', run: () => Apps.open('code') }); });
    (window.TriAuto ? TriAuto.rules() : []).filter(r => m(r.name)).slice(0, 2).forEach(r => out.push({ icon: appIcon('automations'), title: r.name, sub: 'Automation', run: () => Apps.open('automations') }));
    D.timeline.filter(e => m(e.title)).slice(0, 4).forEach(e => out.push({ icon: appIcon(e.app === 'tricode' ? 'code' : e.app), title: e.title, sub: 'Timeline · ' + ago(e.t), run: () => openItem(e) }));
    return out.slice(0, 8);
  };

  // ------------------------------------------------------------------ automations can react to the ecosystem
  function extendAuto() {
    if (!window.TriAuto || !TriAuto.TRIG) return setTimeout(extendAuto, 500);
    Object.assign(TriAuto.TRIG, { journal: { label: 'When I save a Sky Journal entry', icon: '📔' }, story: { label: 'When I finish a story', icon: '📖' }, focusdone: { label: 'When a focus session ends', icon: '🎯' },
      quizdone: { label: 'When I finish a Cloud Quiz', icon: '❓' }, badge: { label: 'When I unlock a badge', icon: '🏅' }, quest: { label: 'When I finish all Sky Quests', icon: '✅' } });
    Object.assign(TriAuto.ACT, { hub: { label: 'Open TriHub', icon: '🌐' } });
    TriAuto.TEMPLATES.push({ name: 'Cheer for new badges', trigger: { type: 'badge' }, action: { type: 'say', text: 'Well done! You unlocked a new badge.' } },
      { name: 'After focusing, look up', trigger: { type: 'focusdone' }, action: { type: 'notify', text: 'Break time! Look out of the window and log the clouds in Sky Journal.' } },
      { name: 'Finished a story? Bedtime', trigger: { type: 'story' }, action: { type: 'soft', value: 'on' } });
  }
  extendAuto();
  Bus.on('automations', () => checkBadges());

  // ------------------------------------------------------------------ TriShell commands
  function extendShell() {
    if (!window.TriShell) return setTimeout(extendShell, 500);
    const C2 = TriShell.commands; const def = (n, help, fn, usage) => C2[n] = { help, fn, usage };
    def('hub', 'Open TriHub (your timeline, points, badges and quests)', () => Apps.open('trihub'));
    def('level', 'Show your TrimangeePoints and level', async (a, x) => { const L = levelOf(await total()); x.out(`${L.icon} Level ${L.n} · ${L.name} — ${L.points} ⭐`); if (L.next) x.out(`${L.next - L.points} points to ${L.nextName}`); });
    C2.points = C2.level;
    def('badges', 'List your badges', async (a, x) => { const d = await load(); BADGES.forEach(b => x.out(`${d.badges[b[0]] ? '✅' : '⬜'} ${b[1]} ${b[2]} — ${b[3]}`)); x.out(`${Object.keys(d.badges).length} of ${BADGES.length} unlocked`); });
    def('quests', 'Show today\'s Sky Quests', async (a, x) => { await load(); todaysQuests().forEach(q => x.out(`${q.done ? '✅' : '⬜'} ${q.icon} ${q.text}  (${q.have}/${q.goal})`)); });
    def('timeline', 'Show what you did lately, in every app', async (a, x) => { const d = await load(); const n = +a[0] || 12; d.timeline.slice(0, n).forEach(e => x.out(`${ago(e.t).padEnd(12)} ${e.title}`)); if (!d.timeline.length) x.out('Nothing yet. Go and log a cloud!'); }, 'timeline [how many]');
    def('share', 'Open the share sheet for a file or some text', async (a, x) => { if (!a.length) throw new Error('share <file>  or  share some words'); const p = TriShell.resolvePath(a[0], x.cwd); if (await API.exists(p).catch(() => false)) { const st = await API.stat(p).catch(() => ({})); const text = !st.dir && /\.(txt|md|csv|json|html?|js|css|trish)$/i.test(p) ? (await API.readText(p)).slice(0, 4000) : ''; share({ title: p.split('/').pop(), text, path: p, from: 'terminal' }); } else share({ title: a.join(' ').slice(0, 40), text: a.join(' '), from: 'terminal' }); x.out('Share sheet opened.'); }, 'share <file | text>');
    def('clip', 'Show clipboard history (or press Ctrl+Shift+V)', async (a, x) => { const l = window.TriAccess && TriAccess.clips ? await TriAccess.clips() : []; if (!l.length) return x.out('Clipboard history is empty.'); l.slice(0, 10).forEach((c, i) => x.out(`${i + 1}. ${c.pin ? '📌 ' : ''}${c.text.replace(/\s+/g, ' ').slice(0, 70)}`)); });
    def('journal', 'Open Sky Journal (add words to start an entry with them)', a => { window.__sjPrefill = a.join(' '); Apps.open('skyjournal'); }, 'journal [notes]');
  }
  extendShell();

  // ------------------------------------------------------------------ widgets
  const W = window.TriWidgetsExtra = window.TriWidgetsExtra || [];
  W.unshift(async ({ closeFlyouts }) => {
    const d = await load(); const L = levelOf(await total()); const qs = todaysQuests();
    return h('div', { class: 'widget wide eco-w', onclick: () => { closeFlyouts(); Apps.open('trihub'); } },
      h('h4', { html: '🌐 TriHub' }),
      h('div', { class: 'eco-w-top' }, h('div', { class: 'eco-lv', text: L.icon }), h('div', {}, h('b', { text: `Level ${L.n} · ${L.name}` }), h('div', { class: 'muted small', text: `${L.points.toLocaleString()} ⭐${L.next ? ` · ${L.next - L.points} to ${L.nextName}` : ''}` }), h('div', { class: 'eco-bar' }, h('i', { style: { width: Math.round(L.frac * 100) + '%' } })))),
      h('div', { class: 'eco-wq' }, qs.map(q => h('div', { class: q.done ? 'done' : '' }, h('span', { text: q.done ? '✅' : q.icon }), h('span', { text: q.text }), h('small', { text: `${q.have}/${q.goal}` })))));
  });

  // ------------------------------------------------------------------ hello for the day
  setInterval(async () => {
    if (!me() || document.querySelector('#lock:not(.hidden)') || Settings.get('ecoWelcome') === false) return;
    const d = await load(); const k = dkey(); if (d.welcomed === k) return; d.welcomed = k; save();
    const L = levelOf(await total()); const qs = todaysQuests(); const P = Settings.get('storyProgress') || {};
    const last = Object.entries(P).filter(([, v]) => !v.done).sort((a, b) => (b[1].at || 0) - (a[1].at || 0))[0];
    const hr = new Date().getHours(); const hi = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    Notify.push({ app: 'TriHub', icon: appIcon('trihub'), title: `${hi}, ${me()}! ${L.icon} Level ${L.n}`, body: 'Today\'s Sky Quests: ' + qs.map(q => q.icon + ' ' + q.text).join(' · '), timeout: 14000,
      actions: [{ label: 'Open TriHub', primary: true, run: () => Apps.open('trihub') }, last ? { label: '📖 Keep reading', run: () => Apps.open('stories', { story: last[0] }) } : null].filter(Boolean) });
  }, 8000);

  // pin TriHub in Start once
  setInterval(() => { if (!Settings.user || Settings.data.v110apps) return; Settings.data.v110apps = true; const sp = Settings.get('startPinned') || []; if (!sp.includes('trihub')) Settings.set('startPinned', ['trihub', ...sp]); }, 1500);

  // ------------------------------------------------------------------ Settings › Ecosystem
  const P = window.TriSettingsPages = window.TriSettingsPages || [];
  P.push(['ecosystem', 'Ecosystem & TriHub', I.U.sparkle, async ({ main, title, row, toggle }) => {
    title('Ecosystem & TriHub');
    main.append(h('div', { class: 'muted', style: { marginBottom: '14px', maxWidth: '680px', lineHeight: 1.5 }, text: 'Your apps share one timeline, one set of TrimangeePoints, badges and daily Sky Quests. Everything is saved on the pendrive.' }));
    const L = levelOf(await total()); const d = await load();
    main.append(row(I.U.sparkle, `${L.icon} Level ${L.n} · ${L.name}`, `${L.points.toLocaleString()} points · ${Object.keys(d.badges).length} of ${BADGES.length} badges`, h('button', { class: 'btn', text: 'Open TriHub', onclick: () => Apps.open('trihub') })),
      row(I.U.sparkle, 'Open TriHub when the OS starts', 'TriHub opens full size every time you sign in', toggle(Settings.get('hubAtStart') !== false, v => Settings.set('hubAtStart', v))),
      row(I.U.sparkle, 'Floating TriHub button', 'When TriHub is closed it becomes a small storm button you can drag anywhere. Click it to open TriHub full size. Right-click it to come here.', toggle(Settings.get('hubBubble') !== false, v => Settings.set('hubBubble', v))),
      row(I.U.sparkle, 'Show “+points” pop-ups', 'A small chip above the taskbar when you earn points', toggle(Settings.get('ecoChips') !== false, v => Settings.set('ecoChips', v))),
      row(I.U.sparkle, 'Daily hello', 'A greeting with today\'s Sky Quests the first time you sign in each day', toggle(Settings.get('ecoWelcome') !== false, v => Settings.set('ecoWelcome', v))),
      row(I.U.sparkle, 'Clear the timeline', 'Removes the list of things you did. Points and badges stay.', h('button', { class: 'btn', text: 'Clear', onclick: async () => { if (await Tri.confirmBox('Clear the timeline?', 'Points and badges are kept.', null, 'Clear')) { d.timeline = []; save(); Bus.emit('eco:changed'); } } })));
  }]);

  window.TriEco = { log, count, load, share, copyText, levelOf, total, award, BADGES, QUESTS, LEVELS, todaysQuests: async () => { await load(); return todaysQuests(); }, openItem, clipPanel, checkBadges, data: () => D, KIND, appName, appIcon, ago, dkey };
  window.TriShare = share;
})();
