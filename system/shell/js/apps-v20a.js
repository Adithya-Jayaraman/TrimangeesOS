// TrimangeesOS Max 2.0 — part 1: TriPlanner (tasks + habits, synced into Calendar), sticky notes on the desktop (from TriKeep),
// TriCards (flashcards that remember what you know), and Sky Events (meteor showers, full moons, eclipses, zero-shadow days).
(function () {
  const { h, esc, Settings, Bus, Notify, Apps, WM } = Tri; const I = Icons;
  const me = () => Settings.user;
  const pad = n => String(n).padStart(2, '0');
  const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (k, n) => { const d = new Date(k + 'T12:00'); d.setDate(d.getDate() + n); return dkey(d); };
  const niceDay = k => { const t = dkey(); if (k === t) return 'Today'; if (k === addDays(t, 1)) return 'Tomorrow'; if (k === addDays(t, -1)) return 'Yesterday'; return new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }); };
  const eco = e => window.TriEco && TriEco.log(e);
  const ensureDir = async p => { try { if (!(await API.exists(p))) await API.mkdir(p); } catch {} };

  // the ecosystem learns about the new apps
  function ecoExtend() {
    if (!window.TriEco || !TriEco.KIND) return setTimeout(ecoExtend, 300);
    Object.assign(TriEco.KIND, { task: { pts: 8, icon: '✔️', label: 'TriPlanner' }, habit: { pts: 5, icon: '🔁', label: 'Habits' }, cards: { pts: 0, icon: '🃏', label: 'TriCards' }, event: { pts: 3, icon: '🌠', label: 'Sky Events' } });
    const C = k => ((TriEco.data() || {}).counts || {})[k] || 0;
    TriEco.BADGES.push(
      ['task10', '✔️', 'Getting things done', 'Finish 10 tasks in TriPlanner', () => C('task') >= 10, () => [C('task'), 10]],
      ['habit7', '🔁', 'Habit hero', 'Keep a habit going for 7 days in a row', () => C('habitBest') >= 7, () => [C('habitBest'), 7]],
      ['cards50', '🃏', 'Memory master', 'Answer 50 flashcards right', () => C('cardsRight') >= 50, () => [C('cardsRight'), 50]],
      ['skyevent', '🌠', 'Sky watcher', 'Set a reminder for a sky event', () => C('event') >= 1]);
    TriEco.QUESTS.push(['task', '✔️', 'Finish a task in TriPlanner', 1, 'planner'], ['habit', '🔁', 'Tick off a habit', 1, 'planner'], ['cards', '🃏', 'Study 10 flashcards', 10, 'cards']);
  }
  ecoExtend();

  // ================================================================== TriPlanner
  const PFILE = () => `/Users/${me()}/.tri/planner.json`, CALFILE = () => `/Users/${me()}/.tri/calendar.json`;
  const SUBJ = { school: ['📚', 'School', '#5ab0ff'], coding: ['💻', 'Coding', '#b48cff'], robotics: ['🤖', 'Robotics', '#4fd1a5'], weather: ['⛈️', 'Weather', '#ffb15a'], home: ['🏠', 'Home', '#ff7aa8'], other: ['📌', 'Other', '#9aa4b8'] };
  let P = null, Puser = null;
  const openCount = () => { window.TriPlanner && (TriPlanner._open = P.tasks.filter(t => !t.done && (!t.due || t.due <= dkey())).length); };
  async function pload() { if (P && Puser === me()) return P; P = { tasks: [], habits: [], ...(await API.readJSON(PFILE(), {}).catch(() => ({}))) }; Puser = me(); openCount(); return P; }
  async function psave() {
    await ensureDir(`/Users/${me()}/.tri`); await API.writeJSON(PFILE(), P); openCount();
    // tasks with a date also live in Calendar (and its reminders handle the timed ones)
    try {
      const cal = await API.readJSON(CALFILE(), {}).catch(() => ({}));
      for (const k of Object.keys(cal)) { cal[k] = cal[k].filter(e => e.src !== 'planner'); if (!cal[k].length) delete cal[k]; }
      for (const t of P.tasks) if (t.due && !t.done) (cal[t.due] = cal[t.due] || []).push({ title: '✔️ ' + t.title, time: t.time || '', remind: t.time ? 0 : -1, color: (SUBJ[t.subj] || SUBJ.other)[2], src: 'planner', tid: t.id });
      for (const k of Object.keys(cal)) cal[k].sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      await API.writeJSON(CALFILE(), cal);
    } catch {}
    Bus.emit('planner:changed');
  }
  const habitStreak = hb => { let n = 0, k = dkey(); if (!hb.days[k]) k = addDays(k, -1); while (hb.days[k]) { n++; k = addDays(k, -1); } return n; };
  async function addTask(title, due, time, subj) { await pload(); const t = { id: Date.now() + Math.random().toString(36).slice(2, 6), title, due: due || '', time: time || '', subj: subj || 'other', done: false, star: false, at: Date.now() }; P.tasks.push(t); await psave(); return t; }
  async function finishTask(t, v = true) { t.done = v; t.doneAt = v ? Date.now() : null; await psave(); if (v) { Tri.sound && Tri.sound('notify'); eco({ app: 'planner', kind: 'task', title: 'Done: ' + t.title }); } }
  window.TriPlanner = { load: pload, addTask, finishTask, save: psave };
  setTimeout(() => me() && pload(), 3000); Bus.on('signedin', () => setTimeout(pload, 500));

  Apps.register('planner', {
    name: 'TriPlanner', keywords: 'todo to-do tasks homework planner habits checklist due reminders streak', width: 1040, height: 720, single: true,
    icon: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="plg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3ccf91"/><stop offset="1" stop-color="#1f8f8a"/></linearGradient></defs><rect x="6" y="5" width="36" height="38" rx="8" fill="url(#plg)"/><rect x="17" y="2.5" width="14" height="6" rx="3" fill="#e9fff6"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M13 18l3 3 5-6M13 30l3 3 5-6"/></g><g stroke="#d6fff0" stroke-width="3" stroke-linecap="round"><path d="M25 19h11M25 31h11"/></g></svg>`,
    launch(win, args) {
      let tab = (args && args.tab) || 'today';
      const nav = h('div', { class: 'pl-nav' }), main = h('div', { class: 'pl-main' });
      win.body.append(h('div', { class: 'pl-root' }, nav, main));
      const TABS = [['today', '☀️ Today'], ['upcoming', '📅 Upcoming'], ['all', '📋 All tasks'], ['habits', '🔁 Habits'], ['done', '✅ Done']];
      async function draw() {
        await pload(); nav.innerHTML = '';
        const t0 = dkey(); const cnt = { today: P.tasks.filter(t => !t.done && t.due && t.due <= t0).length, upcoming: P.tasks.filter(t => !t.done && t.due > t0).length, all: P.tasks.filter(t => !t.done).length, habits: P.habits.filter(x => !x.days[t0]).length, done: P.tasks.filter(t => t.done).length };
        TABS.forEach(([id, l]) => nav.append(h('button', { class: 'hub-tab' + (tab === id ? ' on' : ''), onclick: () => { tab = id; draw(); } }, h('span', { text: l }), cnt[id] ? h('small', { class: 'pl-cnt', text: cnt[id] }) : null)));
        nav.append(h('div', { style: { flex: 1 } }), h('button', { class: 'hub-tab', text: '🗓️ Open Calendar', onclick: () => Apps.open('calendar') }));
        main.innerHTML = '';
        if (tab === 'habits') return habits();
        main.append(adder());
        let list = P.tasks.slice();
        if (tab === 'today') list = list.filter(t => !t.done && (!t.due || t.due <= t0));
        if (tab === 'upcoming') list = list.filter(t => !t.done && t.due > t0);
        if (tab === 'all') list = list.filter(t => !t.done);
        if (tab === 'done') list = list.filter(t => t.done).sort((a, b) => b.doneAt - a.doneAt);
        else list.sort((a, b) => (b.star - a.star) || ((a.due || '9') + (a.time || '')).localeCompare((b.due || '9') + (b.time || '')));
        main.append(h('div', { class: 'hub-h1', text: { today: 'Today', upcoming: 'Coming up', all: 'All tasks', done: 'Finished' }[tab] }),
          h('div', { class: 'muted', style: { marginBottom: '10px' }, text: tab === 'today' ? new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) + ' · tasks with no date show here too' : tab === 'done' ? 'Nice work. Each finished task is +8 ⭐.' : 'Tasks with a date also appear in Calendar, with a reminder if you set a time.' }));
        if (!list.length) main.append(h('div', { class: 'hub-empty', text: tab === 'done' ? 'Nothing finished yet.' : '🎉 Nothing to do here!' }));
        let lastDay = null;
        for (const t of list) {
          if (tab === 'upcoming' && t.due !== lastDay) { lastDay = t.due; main.append(h('div', { class: 'hub-day', text: niceDay(t.due) })); }
          main.append(taskRow(t));
        }
      }
      function adder() {
        const title = h('input', { class: 'input', placeholder: 'Add a task… (e.g. Finish maths homework)', style: { flex: 1 } });
        const due = h('input', { class: 'input', type: 'date', value: tab === 'upcoming' ? addDays(dkey(), 1) : dkey(), style: { width: '150px' } });
        const time = h('input', { class: 'input', type: 'time', style: { width: '110px' }, title: 'Optional: a reminder at this time' });
        const subj = h('select', { class: 'input', style: { width: '140px' } }, Object.entries(SUBJ).map(([k, v]) => h('option', { value: k, text: v[0] + ' ' + v[1] })));
        const go = async () => { if (!title.value.trim()) return title.focus(); await addTask(title.value.trim(), due.value, time.value, subj.value); title.value = ''; time.value = ''; draw(); };
        title.onkeydown = e => { if (e.key === 'Enter') go(); };
        setTimeout(() => title.focus(), 50);
        return h('div', { class: 'pl-add' }, title, due, time, subj, h('button', { class: 'btn primary', html: I.U.plus + 'Add', onclick: go }));
      }
      function taskRow(t) {
        const S = SUBJ[t.subj] || SUBJ.other; const late = !t.done && t.due && t.due < dkey();
        const row = h('div', { class: 'pl-task' + (t.done ? ' done' : '') },
          h('button', { class: 'pl-check', html: t.done ? '✓' : '', onclick: async () => { row.classList.add('ticking'); await finishTask(t, !t.done); setTimeout(draw, t.done ? 280 : 0); } }),
          h('div', { class: 'pl-t-main' }, h('div', { class: 'pl-t-title', text: t.title, title: 'Double-click to rename', ondblclick: async () => { const v = await Tri.promptBox('Rename task', t.title); if (v) { t.title = v; await psave(); draw(); } } }),
            h('div', { class: 'pl-t-meta' }, h('span', { class: 'pl-subj', style: { '--c': S[2] }, text: S[0] + ' ' + S[1] }), t.due ? h('span', { class: late ? 'late' : '', text: (late ? '⚠️ ' : '📅 ') + niceDay(t.due) + (t.time ? ' · ' + t.time : '') }) : null)),
          h('button', { class: 'iconbtn', title: t.star ? 'Unstar' : 'Important', text: t.star ? '⭐' : '☆', onclick: async () => { t.star = !t.star; await psave(); draw(); } }),
          !t.done ? h('button', { class: 'iconbtn', title: 'Move to tomorrow', text: '⏭️', onclick: async () => { t.due = addDays(t.due && t.due > dkey() ? t.due : dkey(), 1); await psave(); draw(); } }) : null,
          h('button', { class: 'iconbtn', title: 'Delete', html: I.U.trash, onclick: async () => { P.tasks = P.tasks.filter(x => x !== t); await psave(); draw(); } }));
        return row;
      }
      function habits() {
        const t0 = dkey(); const days = []; for (let i = 13; i >= 0; i--) days.push(addDays(t0, -i));
        main.append(h('div', { class: 'hub-h1', text: '🔁 Habits' }), h('div', { class: 'muted', style: { marginBottom: '12px' }, text: 'Small things you want to do every day. Tick today\'s box. Keep the streak going! (+5 ⭐ each)' }));
        const name = h('input', { class: 'input', placeholder: 'New habit… (e.g. Look at the sky, Practise coding, Read 10 pages)', style: { flex: 1 } });
        const icon = h('select', { class: 'input', style: { width: '80px' } }, ['☁️', '💻', '📖', '🏃', '🎹', '💧', '🌱', '🤖', '🧹', '🦜'].map(x => h('option', { text: x })));
        const add = async () => { if (!name.value.trim()) return; P.habits.push({ id: Date.now(), name: name.value.trim(), icon: icon.value, days: {} }); await psave(); draw(); };
        name.onkeydown = e => { if (e.key === 'Enter') add(); };
        main.append(h('div', { class: 'pl-add' }, icon, name, h('button', { class: 'btn primary', html: I.U.plus + 'Add habit', onclick: add })));
        if (!P.habits.length) main.append(h('div', { class: 'hub-card', style: { marginTop: '10px' } }, h('div', { class: 'muted', text: 'Ideas: ☁️ Log the sky · 💻 15 minutes of coding · 📖 Read a story · 🦜 Feed the birds · 💧 Drink water' }),
          h('div', { style: { display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' } }, [['☁️', 'Look at the sky'], ['💻', 'Practise coding'], ['📖', 'Read 10 pages'], ['🦜', 'Feed the birds']].map(([ic, n]) => h('button', { class: 'btn', text: ic + ' ' + n, onclick: async () => { P.habits.push({ id: Date.now() + Math.random(), name: n, icon: ic, days: {} }); await psave(); draw(); } })))));
        const g = h('div', { class: 'pl-habits' });
        g.append(h('div', { class: 'pl-hrow head' }, h('div', {}), ...days.map(k => h('div', { class: 'pl-hd' + (k === t0 ? ' today' : ''), text: new Date(k + 'T12:00').toLocaleDateString([], { weekday: 'narrow' }) + '\n' + +k.slice(8) })), h('div', { text: '🔥' }), h('div', {})));
        for (const hb of P.habits) {
          g.append(h('div', { class: 'pl-hrow' }, h('div', { class: 'pl-hname', text: hb.icon + ' ' + hb.name }),
            ...days.map(k => h('button', { class: 'pl-hc' + (hb.days[k] ? ' on' : '') + (k === t0 ? ' today' : ''), title: niceDay(k), text: hb.days[k] ? '✓' : '', onclick: async () => {
              if (k > t0) return; const was = !!hb.days[k]; if (was) delete hb.days[k]; else hb.days[k] = 1; await psave();
              if (!was && k === t0) { const s = habitStreak(hb); const d = window.TriEco && await TriEco.load(); if (d) { d.counts.habitBest = Math.max(d.counts.habitBest || 0, s); } eco({ app: 'planner', kind: 'habit', title: `${hb.icon} ${hb.name}${s > 1 ? ` · ${s}-day streak 🔥` : ''}` }); }
              draw(); } })),
            h('div', { class: 'pl-streak', text: String(habitStreak(hb)) }),
            h('button', { class: 'iconbtn', title: 'Delete habit', html: I.U.trash, onclick: async () => { if (await Tri.confirmBox('Delete this habit?', hb.name, null, 'Delete')) { P.habits = P.habits.filter(x => x !== hb); await psave(); draw(); } } })));
        }
        if (P.habits.length) main.append(g);
      }
      const off = Bus.on('planner:changed', () => win.el.isConnected && clearTimeout(win._pt) || (win._pt = setTimeout(draw, 150)));
      win.onclose = () => off();
      win.onargs = a => { if (a && a.tab) { tab = a.tab; draw(); } };
      draw();
    }
  });
  // widget + TriShell
  (window.TriWidgetsExtra = window.TriWidgetsExtra || []).push(async ({ closeFlyouts }) => {
    if (!me()) return null; await pload(); const t0 = dkey(); const list = P.tasks.filter(t => !t.done && (!t.due || t.due <= t0)).slice(0, 4);
    return h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('planner'); } }, h('h4', { text: '✔️ Today\'s tasks' }),
      list.length ? h('div', { class: 'eco-wq' }, list.map(t => h('div', {}, h('span', { text: (SUBJ[t.subj] || SUBJ.other)[0] }), h('span', { text: t.title }), h('small', { text: t.time || '' })))) : h('div', { class: 'muted small', text: 'All done! 🎉' }),
      P.habits.length ? h('div', { class: 'muted small', style: { marginTop: '6px' }, text: `🔁 ${P.habits.filter(x => x.days[t0]).length}/${P.habits.length} habits today` }) : null);
  });
  (function shell() {
    if (!window.TriShell) return setTimeout(shell, 500);
    TriShell.commands.todo = { help: 'Add a task (todo buy batteries) or list today\'s tasks (todo)', usage: 'todo [task]', fn: async (a, x) => {
      await pload(); if (a.length) { await addTask(a.join(' '), dkey(), '', 'other'); return x.out('✔️ Added to TriPlanner for today.'); }
      const l = P.tasks.filter(t => !t.done); if (!l.length) return x.out('Nothing to do! 🎉'); l.forEach(t => x.out(`${t.star ? '⭐' : '⬜'} ${t.title}${t.due ? '  (' + niceDay(t.due) + ')' : ''}`)); } };
  })();

  // ================================================================== sticky notes on the desktop (they are TriKeep notes)
  const KFILE = () => `/Users/${me()}/.tri/keep.json`;
  let kn = [], deskUser = null;
  async function drawStickies() {
    const desk = document.getElementById('desktop'); document.querySelectorAll('.dsticky').forEach(x => x.remove());
    if (!desk || !me()) return; kn = await API.readJSON(KFILE(), []).catch(() => []); deskUser = me();
    const save = Tri.debounce(() => API.writeJSON(KFILE(), kn).then(() => Bus.emit('keep:changed', 'desk')), 400);
    kn.filter(n => n.desk).forEach((n, i) => {
      n.dx = n.dx ?? (innerWidth - 300 - (i % 3) * 30); n.dy = n.dy ?? (90 + i * 40);
      const ta = h('textarea', { spellcheck: false, value: n.text, placeholder: 'Write something…' }); ta.oninput = () => { n.text = ta.value; n.t = Date.now(); save(); };
      const bar = h('div', { class: 'ds-bar' }, h('span', { text: '📌' }), h('span', { style: { flex: 1 } }),
        h('button', { title: 'Open TriKeep', text: '⤢', onclick: () => Apps.open('keep') }),
        h('button', { title: 'Take off the desktop (the note stays in TriKeep)', text: '✕', onclick: () => { n.desk = false; save(); el.remove(); } }));
      const el = h('div', { class: 'dsticky', style: { left: n.dx + 'px', top: n.dy + 'px', background: n.color || '#ffe27a' } }, bar, ta);
      let sx, sy, ox, oy, drag = false;
      bar.addEventListener('pointerdown', e => { if (e.target.tagName === 'BUTTON') return; drag = true; sx = e.clientX; sy = e.clientY; ox = el.offsetLeft; oy = el.offsetTop; bar.setPointerCapture(e.pointerId); el.classList.add('drag'); });
      bar.addEventListener('pointermove', e => { if (!drag) return; n.dx = Math.max(0, Math.min(innerWidth - 200, ox + e.clientX - sx)); n.dy = Math.max(0, Math.min(innerHeight - 120, oy + e.clientY - sy)); el.style.left = n.dx + 'px'; el.style.top = n.dy + 'px'; });
      bar.addEventListener('pointerup', () => { if (drag) { drag = false; el.classList.remove('drag'); save(); } });
      desk.insertBefore(el, document.getElementById('windows'));
    });
  }
  drawStickies = Tri.serial(drawStickies);
  window.TriStickies = { draw: drawStickies, async add() { const l = await API.readJSON(KFILE(), []).catch(() => []); l.unshift({ id: Date.now(), text: '', color: '#ffe27a', desk: true, t: Date.now() }); await API.writeJSON(KFILE(), l); await drawStickies(); const ta = document.querySelector('.dsticky textarea'); ta && ta.focus(); Bus.emit('keep:changed', 'desk'); } };
  Bus.on('keep:changed', src => { if (src !== 'desk') drawStickies(); });
  Bus.on('signedin', () => setTimeout(drawStickies, 600));
  setInterval(() => { if (me() && document.getElementById('desktop') && (deskUser !== me() || !document.getElementById('desktop').dataset.st)) { document.getElementById('desktop').dataset.st = 1; drawStickies(); } }, 1500);

  // ================================================================== TriCards — flashcards with a memory (Leitner boxes)
  const CFILE = () => `/Users/${me()}/.tri/cards.json`;
  const BUILTIN = [
    ['clouds', '☁️ Cloud types', [['Cumulonimbus', 'Huge thunderstorm cloud with an anvil top — thunder, lightning, heavy rain, hail'], ['Cirrus', 'Thin wispy streaks very high up, made of ice crystals'], ['Cumulus', 'Puffy fair-weather cloud with a flat base'], ['Stratus', 'Flat grey layer like fog that is off the ground'], ['Nimbostratus', 'Thick dark grey layer that gives long steady rain'], ['Altocumulus', 'Middle-level rows or patches of small puffy clouds'], ['Altostratus', 'Grey-blue middle sheet; the sun looks like it is behind frosted glass'], ['Cirrocumulus', 'Tiny white high ripples, like fish scales ("mackerel sky")'], ['Cirrostratus', 'Thin high veil that often makes a halo around the sun'], ['Stratocumulus', 'Low lumpy grey and white patches with gaps of blue']]],
    ['planets', '🪐 Planets', [['Mercury', 'Closest to the Sun, smallest planet'], ['Venus', 'Hottest planet — thick clouds trap heat'], ['Earth', 'The only planet known to have life'], ['Mars', 'The red planet, with the tallest volcano (Olympus Mons)'], ['Jupiter', 'Biggest planet, with the Great Red Spot storm'], ['Saturn', 'Famous for its bright rings'], ['Uranus', 'Spins on its side'], ['Neptune', 'Farthest planet, with the fastest winds']]],
    ['weather', '🌦️ Weather words', [['Humidity', 'How much water vapour is in the air'], ['Dew point', 'The temperature at which air becomes saturated and dew forms'], ['Air pressure', 'The weight of the air pressing down; measured in hectopascals (hPa)'], ['Front', 'The boundary between two different air masses'], ['Jet stream', 'A fast river of wind high in the sky'], ['Monsoon', 'A seasonal wind shift that brings a rainy season'], ['Gust front', 'The edge of cold air rushing out of a thunderstorm'], ['Anemometer', 'An instrument that measures wind speed'], ['Barometer', 'An instrument that measures air pressure'], ['Hail', 'Balls of ice that grow inside strong thunderstorm updrafts']]],
    ['rocks', '🪨 Rocks', [['Igneous rock', 'Forms when melted rock (magma or lava) cools — like granite and basalt'], ['Sedimentary rock', 'Forms from layers of sand, mud or shells pressed together — like sandstone'], ['Metamorphic rock', 'Rock changed by heat and pressure — like marble and slate'], ['Obsidian', 'Black volcanic glass that cooled very fast'], ['Pumice', 'Volcanic rock so full of bubbles it can float'], ['Quartz', 'A very common hard mineral, often clear or white'], ['Fossil', 'The preserved remains or traces of ancient life in rock'], ['Mohs scale', 'A 1–10 scale of mineral hardness; diamond is 10']]]
  ];
  const BOXDAYS = [0, 1, 3, 7, 14, 30];
  let CD = null, Cuser = null;
  async function cload() {
    if (CD && Cuser === me()) return CD;
    CD = await API.readJSON(CFILE(), null).catch(() => null);
    if (!CD) CD = { decks: BUILTIN.map(([id, name, cards]) => ({ id, name, cards: cards.map(([f, b], i) => ({ id: id + i, f, b, box: 0, due: '' })) })) };
    Cuser = me(); return CD;
  }
  const csave = async () => { await ensureDir(`/Users/${me()}/.tri`); await API.writeJSON(CFILE(), CD); };
  const dueCards = dk => dk.cards.filter(c => !c.due || c.due <= dkey());
  Apps.register('cards', {
    name: 'TriCards', keywords: 'flashcards cards study revise memory learn quiz decks spaced repetition', width: 980, height: 680, single: true,
    icon: () => `<svg viewBox="0 0 48 48"><rect x="12" y="7" width="28" height="34" rx="5" fill="#7a5cf0" transform="rotate(10 26 24)"/><rect x="8" y="8" width="28" height="34" rx="5" fill="#fff"/><rect x="8" y="8" width="28" height="10" rx="5" fill="#ffb15a"/><rect x="8" y="14" width="28" height="4" fill="#ffb15a"/><g fill="#7a5cf0"><rect x="13" y="24" width="18" height="3" rx="1.5"/><rect x="13" y="30" width="12" height="3" rx="1.5"/></g></svg>`,
    launch(win) {
      const root = h('div', { class: 'cd-root' }); win.body.append(root);
      async function home() {
        await cload(); root.innerHTML = '';
        const due = CD.decks.reduce((a, d) => a + dueCards(d).length, 0);
        root.append(h('div', { class: 'cd-head' }, h('div', {}, h('div', { class: 'hub-h1', text: '🃏 TriCards' }), h('div', { class: 'muted', text: due ? `${due} cards are ready to study today. Cards you know come back less often.` : 'All caught up! Come back tomorrow, or add more cards.' })),
          h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn', text: '📥 Make cards from text', onclick: importText }), h('button', { class: 'btn primary', html: I.U.plus + 'New deck', onclick: async () => { const n = await Tri.promptBox('Deck name', ''); if (n) { CD.decks.push({ id: 'd' + Date.now(), name: '🗂️ ' + n, cards: [] }); await csave(); home(); } } }))));
        const g = h('div', { class: 'cd-decks' });
        CD.decks.forEach(dk => { const d = dueCards(dk).length; const known = dk.cards.filter(c => c.box >= 3).length;
          g.append(h('div', { class: 'cd-deck' }, h('div', { class: 'cd-dname', text: dk.name }), h('div', { class: 'muted small', text: `${dk.cards.length} cards · ${known} known well` }),
            h('div', { class: 'eco-bar' }, h('i', { style: { width: (dk.cards.length ? Math.round(known / dk.cards.length * 100) : 0) + '%' } })),
            h('div', { style: { display: 'flex', gap: '6px', marginTop: '10px' } }, h('button', { class: 'btn primary', disabled: !d && !dk.cards.length, text: d ? `Study ${d}` : 'Practise all', onclick: () => study(dk, !d) }), h('button', { class: 'btn', text: 'Edit', onclick: () => edit(dk) })))); });
        root.append(g);
      }
      home = Tri.serial(home);
      async function importText() {
        const box = h('textarea', { class: 'input', style: { width: '100%', height: '220px' }, placeholder: 'One card per line:  front - back\n\nPhotosynthesis - how plants make food from sunlight\nPrecipitation - water falling from clouds' });
        const name = h('input', { class: 'input', placeholder: 'Deck name', value: 'My cards' });
        const r = await Tri.dialog({ title: 'Make cards from text', body: h('div', { style: { display: 'grid', gap: '8px', width: '520px' } }, h('div', { class: 'muted small', text: 'Paste lines from a Quick Note or anywhere. Use " - " or ":" between the front and the back.' }), name, box), buttons: [{ label: 'Make cards', primary: true, value: true }, { label: 'Cancel', value: null }] });
        if (!r) return; const cards = box.value.split('\n').map(l => l.split(/\s+-\s+|:\s+/)).filter(p => p.length >= 2 && p[0].trim()).map((p, i) => ({ id: 'c' + Date.now() + i, f: p[0].trim(), b: p.slice(1).join(' - ').trim(), box: 0, due: '' }));
        if (!cards.length) return Notify.push({ app: 'TriCards', title: 'No cards found', body: 'Put " - " between the front and back of each line.' });
        CD.decks.push({ id: 'd' + Date.now(), name: '🗂️ ' + (name.value || 'My cards'), cards }); await csave(); home();
      }
      function edit(dk) {
        root.innerHTML = '';
        const list = h('div', { class: 'cd-edit' });
        const draw = () => { list.innerHTML = ''; dk.cards.forEach(c => { const f = h('input', { class: 'input', value: c.f, oninput: () => { c.f = f.value; csave(); } }), b = h('input', { class: 'input', value: c.b, oninput: () => { c.b = b.value; csave(); } }); list.append(h('div', { class: 'cd-erow' }, f, b, h('span', { class: 'muted small', text: 'box ' + c.box }), h('button', { class: 'iconbtn', html: I.U.trash, onclick: () => { dk.cards = dk.cards.filter(x => x !== c); csave(); draw(); } }))); }); };
        root.append(h('div', { class: 'cd-head' }, h('button', { class: 'btn', text: '‹ Decks', onclick: home }), h('div', { class: 'hub-h1', text: dk.name }),
          h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn primary', html: I.U.plus + 'Card', onclick: () => { dk.cards.push({ id: 'c' + Date.now(), f: '', b: '', box: 0, due: '' }); csave(); draw(); list.lastChild?.querySelector('input').focus(); } }),
            h('button', { class: 'btn', text: '🗑️ Delete deck', onclick: async () => { if (await Tri.confirmBox('Delete this deck?', dk.name, null, 'Delete')) { CD.decks = CD.decks.filter(x => x !== dk); await csave(); home(); } } }))), list);
        draw();
      }
      function study(dk, all) {
        let queue = (all ? dk.cards.slice() : dueCards(dk)).sort(() => Math.random() - .5).slice(0, 20); let i = 0, right = 0, flipped = false;
        const card = h('div', { class: 'cd-card' }), prog = h('div', { class: 'muted' }), btns = h('div', { class: 'cd-btns' });
        root.innerHTML = ''; root.append(h('div', { class: 'cd-head' }, h('button', { class: 'btn', text: '‹ Decks', onclick: home }), h('div', { class: 'hub-h1', text: dk.name }), prog), h('div', { class: 'cd-stage' }, card, btns));
        const answer = async ok => {
          const c = queue[i]; c.box = ok ? Math.min(5, c.box + 1) : 0; c.due = addDays(dkey(), ok ? BOXDAYS[c.box] : 0); if (ok) right++;
          await csave(); if (window.TriEco) { TriEco.count('cards'); if (ok) TriEco.count('cardsRight'); }
          i++; flipped = false; show();
        };
        const show = () => {
          prog.textContent = i < queue.length ? `Card ${i + 1} of ${queue.length}` : '';
          if (i >= queue.length) { card.className = 'cd-card done'; card.innerHTML = ''; card.append(h('div', { class: 'cd-big', text: right === queue.length ? '🏆' : '👏' }), h('div', { class: 'cd-f', text: `${right} of ${queue.length} right` }), h('div', { class: 'muted', text: 'Cards you knew will come back in a few days. The others come back sooner.' }));
            btns.innerHTML = ''; btns.append(h('button', { class: 'btn primary', text: 'Back to decks', onclick: home }));
            if (queue.length) { eco({ app: 'cards', kind: 'cards', title: `Studied ${queue.length} cards in ${dk.name.replace(/^\S+\s/, '')} (${right} right)` }); if (window.TriEco) TriEco.award(Math.round(right * 1.5), 'Flashcards'); }
            return; }
          const c = queue[i]; card.className = 'cd-card' + (flipped ? ' flip' : ''); card.innerHTML = '';
          card.append(h('div', { class: 'cd-face front' }, h('div', { class: 'cd-f', text: c.f }), h('div', { class: 'muted small', text: 'Think of the answer, then click or press Space' })), h('div', { class: 'cd-face back' }, h('div', { class: 'muted small', text: c.f }), h('div', { class: 'cd-b', text: c.b })));
          card.onclick = () => { flipped = !flipped; card.classList.toggle('flip', flipped); drawBtns(); };
          drawBtns();
        };
        const drawBtns = () => { btns.innerHTML = ''; if (!flipped) btns.append(h('button', { class: 'btn primary', text: 'Show answer', onclick: () => card.click() })); else btns.append(h('button', { class: 'btn cd-no', text: '😕 Not yet', onclick: () => answer(false) }), h('button', { class: 'btn cd-yes', text: '😄 Knew it!', onclick: () => answer(true) })); };
        win.el.onkeydown = e => { if (!root.contains(card)) return; if (e.key === ' ') { e.preventDefault(); if (i < queue.length) card.click(); } if (flipped && e.key === '1') answer(false); if (flipped && e.key === '2') answer(true); };
        show();
      }
      home();
    }
  });

  // ================================================================== Sky Events
  const SHOWERS = [['Quadrantids', 0, 3, 'Up to about 100 meteors an hour from a dark place, but the peak is short. Look north-east before dawn.'], ['Lyrids', 3, 22, 'About 15–20 an hour. One of the oldest known meteor showers.'], ['Eta Aquariids', 4, 6, 'Dust from Halley\'s Comet! Good from the tropics — look east before dawn.'], ['Perseids', 7, 12, 'Famous summer shower, up to about 100 an hour. Monsoon clouds may hide it in India.'], ['Orionids', 9, 21, 'Also from Halley\'s Comet. Fast meteors after midnight.'], ['Leonids', 10, 17, 'About 15 an hour, sometimes great storms.'], ['Geminids', 11, 14, 'The best shower of the year — up to about 120 an hour, and it starts in the evening.']];
  const ECLIPSES = [['2027-02-06', '🌑 Annular solar eclipse', 'A "ring of fire" eclipse, seen from parts of South America and Africa.'], ['2027-08-02', '🌒 Total solar eclipse', 'One of the longest total eclipses of the century: totality crosses Spain, North Africa, Egypt and Saudi Arabia.'], ['2028-07-22', '🌒 Total solar eclipse', 'Totality crosses Australia and New Zealand.']];
  const MOONNAMES = ['Wolf Moon', 'Snow Moon', 'Worm Moon', 'Pink Moon', 'Flower Moon', 'Strawberry Moon', 'Buck Moon', 'Sturgeon Moon', 'Harvest Moon', 'Hunter\'s Moon', 'Beaver Moon', 'Cold Moon'];
  function events(from = new Date(), days = 400) {
    const out = []; const end = new Date(from.getTime() + days * 864e5);
    for (let y = from.getFullYear(); y <= end.getFullYear(); y++) {
      SHOWERS.forEach(([n, m, d, info]) => out.push({ date: dkey(new Date(y, m, d)), icon: '🌠', title: n + ' meteor shower (peak)', info, night: true, kind: 'meteor' }));
      [['03-20', '🌸 March equinox', 'Day and night are about the same length everywhere.'], ['06-21', '☀️ June solstice', 'Longest day in the northern hemisphere.'], ['09-23', '🍂 September equinox', 'Day and night are about equal again.'], ['12-21', '❄️ December solstice', 'Shortest day in the northern hemisphere.']].forEach(([md, t, info]) => out.push({ date: `${y}-${md}`, icon: t.split(' ')[0], title: t.slice(t.indexOf(' ') + 1), info: info + ' (Date can shift by a day.)', kind: 'season' }));
      [['04-24', 'In Bengaluru the noon Sun is straight overhead, so upright things cast almost no shadow at about 12:15 pm. (Exact date can shift by a day.)'], ['08-18', 'The second zero-shadow day of the year in Bengaluru, at about 12:25 pm. (Exact date can shift by a day.)']].forEach(([md, info]) => out.push({ date: `${y}-${md}`, icon: '🧍', title: 'Zero Shadow Day (Bengaluru)', info, kind: 'shadow' }));
    }
    ECLIPSES.forEach(([d, t, info]) => out.push({ date: d, icon: t.split(' ')[0], title: t.slice(t.indexOf(' ') + 1), info, kind: 'eclipse' }));
    if (window.SkyMath) { let prev = null; for (let i = 0; i < days; i++) { const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 21); const m = SkyMath.moon(d); const ph = m.phase;
      if (prev != null && prev < .5 && ph >= .5) out.push({ date: dkey(d), icon: '🌕', title: 'Full moon — ' + MOONNAMES[d.getMonth()], info: 'The whole face of the Moon is lit (the date can be a day off). Bright nights — not great for meteors, but lovely to look at.', night: true, kind: 'moon' });
      if (prev != null && prev > .9 && ph < .1) out.push({ date: dkey(d), icon: '🌑', title: 'New moon', info: 'The darkest nights of the month (the date can be a day off) — the best time to see faint stars and meteors.', night: true, kind: 'moon' });
      prev = ph; } }
    const t0 = dkey(from), t1 = dkey(end);
    return out.filter(e => e.date >= t0 && e.date <= t1).sort((a, b) => a.date.localeCompare(b.date));
  }
  window.TriSkyEvents = { events };
  Apps.register('skyevents', {
    name: 'Sky Events', keywords: 'sky events meteor shower eclipse full moon new moon solstice equinox zero shadow day countdown astronomy calendar', width: 980, height: 720, single: true,
    icon: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="seg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1640"/><stop offset="1" stop-color="#36307a"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="11" fill="url(#seg)"/><circle cx="33" cy="15" r="5.5" fill="#ffe9a8"/><g stroke="#fff" stroke-linecap="round"><path d="M9 30l14-8" stroke-width="2.6" opacity=".95"/><path d="M15 36l10-6" stroke-width="1.8" opacity=".6"/></g><g fill="#fff"><circle cx="12" cy="13" r="1.2"/><circle cx="21" cy="10" r=".9"/><circle cx="38" cy="33" r="1.1"/><circle cx="31" cy="38" r=".8"/></g></svg>`,
    launch(win) {
      let filter = 'all'; const root = h('div', { class: 'se-root' }); win.body.append(root);
      const RFILE = () => `/Users/${me()}/.tri/skyevents.json`;
      async function draw() {
        const rem = await API.readJSON(RFILE(), {}).catch(() => ({}));
        const all = events(); root.innerHTML = '';
        const next = all.find(e => e.kind !== 'season' && e.kind !== 'moon') || all[0];
        const days = e => Math.round((new Date(e.date + 'T12:00') - new Date(dkey() + 'T12:00')) / 864e5);
        const m = window.SkyMath ? SkyMath.moon(new Date()) : null;
        root.append(h('div', { class: 'se-hero' }, h('div', { class: 'se-big', text: next.icon }), h('div', {}, h('div', { class: 'muted', text: 'Next big sky event' }), h('div', { class: 'se-t', text: next.title }), h('div', { class: 'se-cd', text: days(next) === 0 ? 'Today!' : days(next) === 1 ? 'Tomorrow!' : `in ${days(next)} days · ${niceDay(next.date)}` }))),
          m ? h('div', { class: 'se-moon' }, h('span', { text: m.icon }), h('div', {}, h('b', { text: m.name }), h('small', { class: 'muted', text: `${Math.round(m.illum * 100)}% lit · full moon in ${Math.round(m.daysToFull)} days` }))) : null);
        root.append(h('div', { class: 'hub-chips', style: { margin: '14px 0 6px' } }, [['all', 'Everything'], ['meteor', '🌠 Meteors'], ['moon', '🌕 Moon'], ['eclipse', '🌒 Eclipses'], ['shadow', '🧍 Zero shadow'], ['season', '🌸 Seasons']].map(([k, l]) => h('button', { class: 'hub-chip' + (filter === k ? ' on' : ''), text: l, onclick: () => { filter = k; draw(); } }))));
        let lastM = '';
        all.filter(e => filter === 'all' || e.kind === filter).forEach(e => {
          const mk = e.date.slice(0, 7); if (mk !== lastM) { lastM = mk; root.append(h('div', { class: 'hub-day', text: new Date(e.date + 'T12:00').toLocaleDateString([], { month: 'long', year: 'numeric' }) })); }
          const key = e.date + e.title; const on = !!rem[key]; const dd = days(e);
          root.append(h('div', { class: 'se-ev' }, h('div', { class: 'se-date' }, h('b', { text: +e.date.slice(8) }), h('small', { text: new Date(e.date + 'T12:00').toLocaleDateString([], { weekday: 'short' }) })), h('div', { class: 'se-ic', text: e.icon }),
            h('div', { class: 'se-main' }, h('b', { text: e.title }), h('div', { class: 'muted small', text: e.info })), h('small', { class: 'se-in', text: dd === 0 ? 'today' : dd === 1 ? 'tomorrow' : `in ${dd} d` }),
            e.night ? h('button', { class: 'iconbtn', title: 'Open Night Sky', text: '🌌', onclick: () => Apps.open('nightsky') }) : null,
            h('button', { class: 'btn' + (on ? ' primary' : ''), text: on ? '🔔 Reminder on' : '🔕 Remind me', onclick: async () => {
              if (on) delete rem[key]; else rem[key] = { date: e.date, title: e.title, icon: e.icon, night: !!e.night };
              await API.writeJSON(RFILE(), rem); await syncCal(rem);
              if (!on) { eco({ app: 'skyevents', kind: 'event', title: `🔔 Reminder set: ${e.title} (${niceDay(e.date)})` }); Notify.push({ app: 'Sky Events', icon: Apps.icon('skyevents'), title: 'Reminder set', body: `${e.icon} ${e.title} — also added to Calendar.`, timeout: 4000 }); }
              draw(); } })));
        });
      }
      async function syncCal(rem) { try { const cal = await API.readJSON(CALFILE(), {}).catch(() => ({})); for (const k of Object.keys(cal)) { cal[k] = cal[k].filter(e => e.src !== 'skyevents'); if (!cal[k].length) delete cal[k]; } for (const r of Object.values(rem)) (cal[r.date] = cal[r.date] || []).push({ title: r.icon + ' ' + r.title, time: r.night ? '19:30' : '08:00', remind: 0, color: '#6b5cf0', src: 'skyevents' }); await API.writeJSON(CALFILE(), cal); } catch {} }
      draw();
    }
  });
  // pin the new apps in Start once
  setInterval(() => { if (!me() || Settings.data.v200apps) return; Settings.data.v200apps = true; const sp = Settings.get('startPinned') || []; Settings.set('startPinned', [...sp, ...['planner', 'cards', 'skyevents', 'serial'].filter(x => !sp.includes(x))]); }, 1600);
})();
