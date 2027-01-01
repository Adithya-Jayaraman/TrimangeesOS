// TrimangeesOS Max 1.9 — part D: Automations ("when this, do that") and the TriCode lessons.
(function () {
  const { h, esc, Settings, Bus, Notify, Apps, WM } = Tri; const I = Icons;
  const me = () => Settings.user;
  const AFILE = () => `/Users/${me()}/.tri/automations.json`;
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const TRIG = {
    time: { label: 'At a time of day', icon: '⏰' }, every: { label: 'Every few minutes', icon: '🔁' }, signin: { label: 'When I sign in', icon: '👋' },
    rain: { label: 'When it starts raining', icon: '🌧️' }, thunder: { label: 'When thunder is expected', icon: '⛈️' }, wind: { label: 'When strong wind is expected', icon: '💨' }
  };
  const ACT = {
    notify: { label: 'Show a reminder', icon: '🔔' }, weather: { label: 'Tell me the weather', icon: '🌦️' }, say: { label: 'Say something out loud', icon: '🗣️' },
    open: { label: 'Open an app', icon: '🚀' }, soft: { label: 'Soft night on / off', icon: '🌙' }, theme: { label: 'Dark / light mode', icon: '🎨' },
    focus: { label: 'Start the Focus Timer', icon: '🎯' }, shell: { label: 'Run a TriShell command', icon: '💻' }
  };
  const TEMPLATES = [
    { name: 'Morning weather', trigger: { type: 'time', time: '07:00', days: [0, 1, 2, 3, 4, 5, 6] }, action: { type: 'weather' } },
    { name: 'Rain means Soft night', trigger: { type: 'rain' }, action: { type: 'soft', value: 'on' } },
    { name: 'Friday sky journal reminder', trigger: { type: 'time', time: '17:00', days: [5] }, action: { type: 'notify', text: 'Look up! Add today\'s clouds to your Sky Journal.' } },
    { name: 'Bedtime Soft night', trigger: { type: 'time', time: '21:00', days: [0, 1, 2, 3, 4, 5, 6] }, action: { type: 'soft', value: 'on' } },
    { name: 'Thunder warning out loud', trigger: { type: 'thunder' }, action: { type: 'say', text: 'Thunderstorms are coming. Time to head indoors.' } },
    { name: 'Water break', trigger: { type: 'every', minutes: 60 }, action: { type: 'notify', text: 'Time for a sip of water and a stretch.' } }
  ];
  let rules = [], log = [];
  async function load() { const d = await API.readJSON(AFILE(), { rules: [], log: [] }).catch(() => ({ rules: [], log: [] })); rules = d.rules || []; log = d.log || []; }
  async function save() { await API.writeJSON(AFILE(), { rules, log: log.slice(0, 40) }).catch(() => {}); Bus.emit('automations'); }
  function describe(r) {
    const t = r.trigger, a = r.action;
    const when = t.type === 'time' ? `At ${t.time}${t.days && t.days.length < 7 ? ' on ' + t.days.map(d => DAYS[d]).join(', ') : ' every day'}` : t.type === 'every' ? `Every ${t.minutes} minutes` : TRIG[t.type].label;
    const what = a.type === 'notify' ? `remind me: “${a.text}”` : a.type === 'say' ? `say: “${a.text}”` : a.type === 'open' ? `open ${Apps.get(a.app)?.name || a.app}` : a.type === 'hub' ? 'open TriHub' : a.type === 'soft' ? `turn Soft night ${a.value}` : a.type === 'theme' ? `switch to ${a.value} mode` : a.type === 'shell' ? `run “${a.cmd}”` : a.type === 'focus' ? 'start a focus session' : 'tell me the weather';
    return `${when}, ${what}.`;
  }
  function weatherLine() { const w = TriWeather.get(); if (!w || !w.current) return 'The weather is not available right now.'; const c = w.current, d = w.daily; const up = window.TriStorm ? TriStorm.upcoming(w, 12) : []; const rain = up.find(x => x.pop >= 60); return `It is ${Math.round(c.temperature_2m)} degrees in ${Settings.get('city').name.split(',')[0]}. Today's high is ${Math.round(d.temperature_2m_max[0])}. ${up.some(x => x.code >= 95) ? 'Thunderstorms are possible.' : rain ? `Rain is likely from about ${new Date(rain.at).toLocaleTimeString([], { hour: 'numeric' })}.` : 'It looks mostly dry.'}`; }
  function speak(t) { try { const u = new SpeechSynthesisUtterance(t); const v = speechSynthesis.getVoices().find(v => /en-(IN|GB)/.test(v.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch {} }
  async function run(r, why) {
    const a = r.action; let result = 'done';
    try {
      if (a.type === 'notify') Notify.push({ app: 'Automations', icon: Apps.icon('automations'), title: r.name, body: a.text, timeout: 10000 });
      else if (a.type === 'weather') { const t = weatherLine(); Notify.push({ app: 'Automations', icon: I.A.weather(), title: '🌦️ ' + r.name, body: t, timeout: 12000 }); speak(t); }
      else if (a.type === 'say') speak(a.text);
      else if (a.type === 'open') Apps.open(a.app);
      else if (a.type === 'hub') Apps.open('trihub');
      else if (a.type === 'soft') window.TriSoft && TriSoft.set(a.value === 'off' ? 'off' : 'on');
      else if (a.type === 'theme') Settings.set('theme', a.value);
      else if (a.type === 'focus') { Apps.open('focus'); }
      else if (a.type === 'shell' && window.TriShell) { const lines = []; await TriShell.exec(a.cmd, { cwd: `/Users/${me()}`, hist: [], out: t => lines.push(String(t)), cols: l => lines.push(l.map(i => i[0]).join('  ')), clear() {}, changed() {}, noConfirm: false }); result = lines.slice(-3).join(' · ') || 'done'; Notify.push({ app: 'Automations', icon: Apps.icon('terminal'), title: '💻 ' + r.name, body: result.slice(0, 200), silent: true }); }
    } catch (e) { result = 'error: ' + e.message; }
    r.last = Date.now(); log.unshift({ at: Date.now(), name: r.name, why, result }); save();
  }
  // ---- engine ----
  let wasRaining = null, started = false, everyT = {};
  function tick() {
    if (!me()) return; const now = new Date(); const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    for (const r of rules) { if (!r.on) continue; const t = r.trigger;
      if (t.type === 'time' && t.time === hm && (t.days || []).includes(now.getDay()) && (!r.last || now - r.last > 70000)) run(r, 'time');
      if (t.type === 'every' && (!r.last || now - r.last >= t.minutes * 60000) && (everyT[r.id] || 0) < now - 50000) { everyT[r.id] = +now; if (r.last) run(r, 'timer'); else { r.last = +now; save(); } } }
  }
  function fire(type) { for (const r of rules) if (r.on && r.trigger.type === type && (!r.last || !['rain', 'thunder', 'wind'].includes(type) || Date.now() - r.last > 3 * 3600e3)) run(r, type); }
  Bus.on('storm', kind => fire(kind));
  Bus.on('weather', w => { if (!w || !w.current) return; const c = w.current.weather_code; const raining = (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95; if (wasRaining === false && raining) fire('rain'); wasRaining = raining; });
  setInterval(async () => { if (me() && !started) { started = true; await load(); fire('signin'); } if (!me()) started = false; tick(); }, 20000);
  setTimeout(async () => { if (me() && !started) { started = true; await load(); fire('signin'); } }, 4000);
  window.TriAuto = { load, run, rules: () => rules, describe, tick, fire, TRIG, ACT, TEMPLATES, ensure: async () => { if (!started && me()) { started = true; await load(); } } };

  Apps.register('automations', {
    name: 'Automations', keywords: 'automations automate rules schedule when then routine reminders timer', width: 920, height: 680,
    icon: () => `<svg viewBox="0 0 48 48"><rect x="4" y="6" width="40" height="36" rx="9" fill="#6a4fd8"/><circle cx="16" cy="19" r="5" fill="#ffd36b"/><path d="M21 19h9" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M27 14l5 5-5 5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="11" y="29" width="26" height="6" rx="3" fill="#fff" opacity=".85"/></svg>`,
    launch(win) {
      const root = h('div', { class: 'au-root' }); win.body.append(root);
      async function home() {
        await load(); root.innerHTML = '';
        root.append(h('div', { class: 'au-head' }, h('div', {}, h('h1', { text: '⚡ Automations' }), h('div', { class: 'muted', text: 'Make TrimangeesOS do things by itself. No code needed: pick “when”, then pick “do”.' })), h('button', { class: 'btn primary', text: '➕ New automation', onclick: () => edit() })));
        if (!rules.length) root.append(h('div', { class: 'au-empty' }, h('div', { style: { fontSize: '44px' }, text: '⚡' }), h('b', { text: 'No automations yet' }), h('div', { class: 'muted', text: 'Start with one of these:' })));
        const list = h('div', { class: 'au-list' });
        rules.forEach(r => list.append(h('div', { class: 'au-rule' + (r.on ? '' : ' off') }, h('div', { class: 'au-ic', text: TRIG[r.trigger.type].icon + ' ' + ACT[r.action.type].icon }),
          h('div', { style: { flex: 1, minWidth: 0 } }, h('b', { text: r.name }), h('div', { class: 'small', text: describe(r) }), h('div', { class: 'muted small', text: r.last ? 'Last ran ' + new Date(r.last).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : 'Has not run yet' })),
          h('button', { class: 'btn', text: '▶ Run now', onclick: () => run(r, 'manual').then(home) }), h('button', { class: 'btn', text: 'Edit', onclick: () => edit(r) }),
          h('button', { class: 'tg-switch' + (r.on ? ' on' : ''), title: r.on ? 'Turn off' : 'Turn on', onclick: async () => { r.on = !r.on; await save(); home(); } }, h('i')))));
        root.append(list);
        root.append(h('div', { class: 'au-h', text: 'Ideas — click to add' }));
        const tg = h('div', { class: 'au-templates' }); TEMPLATES.forEach(t => tg.append(h('div', { class: 'au-tpl', onclick: async () => { rules.push({ ...JSON.parse(JSON.stringify(t)), id: Date.now().toString(36), on: true }); await save(); home(); } }, h('div', { text: TRIG[t.trigger.type].icon + ' → ' + ACT[t.action.type].icon }), h('b', { text: t.name }), h('div', { class: 'muted small', text: describe(t) })))); root.append(tg);
        if (log.length) { root.append(h('div', { class: 'au-h', text: 'Recent activity' })); log.slice(0, 8).forEach(l => root.append(h('div', { class: 'au-log', html: `<span class="muted">${new Date(l.at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</span> · <b>${esc(l.name)}</b> <span class="muted small">(${esc(l.why)}) ${esc(String(l.result).slice(0, 80))}</span>` }))); }
      }
      home = Tri.serial(home);
      function edit(r0) {
        const r = r0 ? JSON.parse(JSON.stringify(r0)) : { id: Date.now().toString(36), on: true, name: '', trigger: { type: 'time', time: '07:00', days: [0, 1, 2, 3, 4, 5, 6] }, action: { type: 'notify', text: '' } };
        root.innerHTML = '';
        const name = h('input', { class: 'input', value: r.name, placeholder: 'Give it a name, like “Morning weather”', style: { width: '100%' } });
        const tBox = h('div', { class: 'au-box' }), aBox = h('div', { class: 'au-box' }), preview = h('div', { class: 'au-preview' });
        const sel = (obj, opts, key, redraw) => { const s = h('select', { class: 'input', onchange: () => { obj[key] = s.value; redraw(); upd(); } }); Object.entries(opts).forEach(([k, v]) => s.append(h('option', { value: k, text: v.icon + '  ' + v.label, selected: obj[key] === k }))); return s; };
        const upd = () => { preview.textContent = '📝 ' + describe(r); };
        function drawT() { tBox.innerHTML = ''; const t = r.trigger; tBox.append(h('div', { class: 'au-step', text: '1 · WHEN' }), sel(t, TRIG, 'type', drawT));
          if (t.type === 'time') { t.time = t.time || '07:00'; t.days = t.days || [0, 1, 2, 3, 4, 5, 6]; const ti = h('input', { type: 'time', class: 'input', value: t.time, onchange: () => { t.time = ti.value; upd(); } }); const ds = h('div', { class: 'au-days' }); DAYS.forEach((d, i) => ds.append(h('button', { class: 'st-chip' + (t.days.includes(i) ? ' on' : ''), text: d, onclick: e => { t.days = t.days.includes(i) ? t.days.filter(x => x !== i) : [...t.days, i].sort(); e.target.classList.toggle('on'); upd(); } }))); tBox.append(ti, ds); }
          if (t.type === 'every') { t.minutes = t.minutes || 30; const n = h('input', { type: 'number', min: 5, max: 720, class: 'input', value: t.minutes, style: { width: '100px' }, oninput: () => { t.minutes = Math.max(5, +n.value || 30); upd(); } }); tBox.append(h('div', { class: 'sj-row' }, h('span', { text: 'Every' }), n, h('span', { text: 'minutes (at least 5)' }))); }
          if (['rain', 'thunder', 'wind'].includes(t.type)) tBox.append(h('div', { class: 'muted small', text: 'Uses the forecast, the same as Storm alerts. It will not run more than once every 3 hours.' }));
          if (t.type === 'signin') tBox.append(h('div', { class: 'muted small', text: 'Runs every time you sign in.' }));
        }
        function drawA() { aBox.innerHTML = ''; const a = r.action; aBox.append(h('div', { class: 'au-step', text: '2 · DO' }), sel(a, ACT, 'type', drawA));
          if (a.type === 'notify' || a.type === 'say') { const i = h('input', { class: 'input', value: a.text || '', placeholder: a.type === 'say' ? 'What should it say?' : 'What should the reminder say?', style: { width: '100%' }, oninput: () => { a.text = i.value; upd(); } }); aBox.append(i); }
          if (a.type === 'open') { a.app = a.app || 'skyjournal'; const s = h('select', { class: 'input', onchange: () => { a.app = s.value; upd(); } }); Object.entries(Apps.list).filter(([, x]) => !x.hidden && x.name).sort((p, q) => p[1].name.localeCompare(q[1].name)).forEach(([id, x]) => s.append(h('option', { value: id, text: x.name, selected: a.app === id }))); aBox.append(s); }
          if (a.type === 'soft' || a.type === 'theme') { const opts = a.type === 'soft' ? [['on', 'Turn on'], ['off', 'Turn off']] : [['dark', 'Dark mode'], ['light', 'Light mode']]; a.value = a.value || opts[0][0]; const s = h('select', { class: 'input', onchange: () => { a.value = s.value; upd(); } }); opts.forEach(([v, l]) => s.append(h('option', { value: v, text: l, selected: a.value === v }))); aBox.append(s); }
          if (a.type === 'shell') { const i = h('input', { class: 'input', value: a.cmd || '', placeholder: 'For example: weather, or: note drink water', style: { width: '100%', fontFamily: 'Consolas, monospace' }, oninput: () => { a.cmd = i.value; upd(); } }); aBox.append(i, h('div', { class: 'muted small', text: 'Plain English works too, like in TriTerminal. Anything that would ask “yes or no” is skipped.' })); }
        }
        drawT(); drawA(); upd();
        root.append(h('div', { class: 'au-head' }, h('h1', { text: r0 ? 'Edit automation' : 'New automation' })), name, h('div', { class: 'au-steps' }, tBox, h('div', { class: 'au-arrow', text: '➜' }), aBox), preview,
          h('div', { class: 'sj-row' }, h('button', { class: 'btn', text: '‹ Cancel', onclick: home }), r0 ? h('button', { class: 'btn', text: '🗑️ Delete', onclick: async () => { rules = rules.filter(x => x.id !== r.id); await save(); home(); } }) : null, h('div', { style: { flex: 1 } }),
            h('button', { class: 'btn', text: '▶ Test it', onclick: () => run({ ...r, name: name.value || 'Test' }, 'test') }),
            h('button', { class: 'btn primary', text: 'Save', onclick: async () => { r.name = name.value.trim() || describe(r).split(',')[0]; if ((r.action.type === 'notify' || r.action.type === 'say') && !r.action.text) { preview.textContent = '⚠️ Type what it should say first.'; return; } if (r.action.type === 'shell' && !r.action.cmd) { preview.textContent = '⚠️ Type a command first.'; return; } if (r.trigger.type === 'time' && !r.trigger.days.length) { preview.textContent = '⚠️ Pick at least one day.'; return; } const i = rules.findIndex(x => x.id === r.id); if (i >= 0) rules[i] = r; else rules.push(r); await save(); home(); } })));
      }
      home();
    }
  });

  // ---------------- #7 TriCode lessons ----------------
  const L = window.TriLessons = [];
  const lesson = o => L.push(o);
  lesson({ title: 'Hello, page!', tab: 'html', body: '<p>Every web page is made of <b>HTML</b>: words wrapped in <b>tags</b>. A tag looks like <code>&lt;h1&gt;</code>. <code>h1</code> means “biggest heading”.</p><p>Things go <i>between</i> an opening tag <code>&lt;h1&gt;</code> and a closing tag <code>&lt;/h1&gt;</code>. The preview on the right updates as you type.</p>', goal: 'Change the heading from “Hello, world!” to anything you like — your name, or your favourite cloud.', hint: 'Click <b>Load starter code</b>, then change only the words between <code>&lt;h1&gt;</code> and <code>&lt;/h1&gt;</code>. Leave the tags alone.', yay: 'Your very first web page!', start: { html: '<h1>Hello, world!</h1>\n<p>This is my first page.</p>' }, check: c => { const m = c.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i); return m && m[1].trim() && !/hello,\s*world/i.test(m[1]); } });
  lesson({ title: 'Colours with CSS', tab: 'css', body: '<p><b>CSS</b> decides how things look. You pick something, then give it <b>properties</b> inside curly brackets:</p><pre>h1 {\n  color: navy;\n}</pre><p>Colours can be names like <code>skyblue</code>, <code>tomato</code>, <code>gold</code>, or codes like <code>#ff8800</code>.</p>', goal: 'In the CSS tab, give the <b>body</b> a <code>background</code> colour and give the <b>h1</b> a <code>color</code>.', hint: 'Add these two blocks in the CSS tab:<pre>body {\n  background: skyblue;\n}\nh1 {\n  color: white;\n}</pre>', yay: 'Looking colourful!', start: { html: '<h1>My Sky Page</h1>\n<p>Today the sky is blue.</p>', css: 'body {\n  font-family: sans-serif;\n}\n' }, check: c => /body\s*\{[^}]*background(-color)?\s*:/i.test(c.css) && /h1\s*\{[^}]*(^|[^-])color\s*:/i.test(c.css) });
  lesson({ title: 'Paragraphs and lists', tab: 'html', body: '<p><code>&lt;p&gt;</code> makes a paragraph. A list is made with <code>&lt;ul&gt;</code> (the list) and <code>&lt;li&gt;</code> (each item):</p><pre>&lt;ul&gt;\n  &lt;li&gt;Cumulus&lt;/li&gt;\n  &lt;li&gt;Stratus&lt;/li&gt;\n&lt;/ul&gt;</pre>', goal: 'Add a paragraph about your favourite cloud, and a list with at least <b>3</b> cloud names.', hint: 'Copy the list example and add a third <code>&lt;li&gt;</code> line, like <code>&lt;li&gt;Cirrus&lt;/li&gt;</code>.', yay: 'A proper page with a list!', start: { html: '<h1>Clouds I know</h1>\n' }, check: c => /<p[\s>]/i.test(c.html) && (c.html.match(/<li[\s>]/gi) || []).length >= 3 });
  lesson({ title: 'Your first button', tab: 'js', body: '<p><b>JavaScript</b> makes pages do things. First we find something on the page, then we tell it what to do when it is clicked:</p><pre>const btn = document.getElementById("btn");\nbtn.addEventListener("click", () => {\n  // this runs on every click\n});</pre><p>To change words on the page: <code>out.textContent = "Hi!";</code></p>', goal: 'When the button is clicked, show a message in the empty paragraph. Then <b>click the button</b> in the preview.', hint: 'In the JS tab:<pre>const btn = document.getElementById("btn");\nconst out = document.getElementById("out");\nbtn.addEventListener("click", () => {\n  out.textContent = "Hello from the sky!";\n});</pre>', yay: 'Your page answers back!', start: { html: '<button id="btn">Click me</button>\n<p id="out"></p>', css: 'button { font-size: 20px; padding: 10px 20px; }', js: '// Write your code here\n' }, check: c => /addEventListener|onclick/i.test(c.js) && /textContent|innerText|innerHTML/.test(c.js) && c.text.replace(/Click me/i, '').trim().length > 0 });
  lesson({ title: 'Counting clicks (variables)', tab: 'js', body: '<p>A <b>variable</b> is a box with a name that remembers a value. <code>let count = 0;</code> makes a box called <code>count</code> with 0 in it.</p><p><code>count = count + 1;</code> adds one. You can show it with <code>out.textContent = count;</code></p>', goal: 'Make a <b>cloud counter</b>: every click adds 1 and shows the new number. Click it a few times.', hint: '<pre>let count = 0;\nconst btn = document.getElementById("btn");\nconst out = document.getElementById("out");\nbtn.addEventListener("click", () => {\n  count = count + 1;\n  out.textContent = count + " clouds";\n});</pre>', yay: 'You used a variable!', start: { html: '<h1>☁️ Cloud counter</h1>\n<button id="btn">I saw a cloud</button>\n<p id="out">0 clouds</p>', css: 'body { font-family: sans-serif; text-align: center; }\nbutton { font-size: 20px; padding: 10px 20px; }', js: '// Make a variable, then add 1 on every click\n' }, check: c => /\b(let|var)\s+\w+\s*=/.test(c.js) && /(\+\+|\+=\s*1|=\s*\w+\s*\+\s*1)/.test(c.js) && /[1-9]/.test(c.text) });
  lesson({ title: 'Making decisions (if / else)', tab: 'js', body: '<p><code>if</code> lets your code choose:</p><pre>if (temp > 30) {\n  out.textContent = "Hot!";\n} else if (temp < 15) {\n  out.textContent = "Cold!";\n} else {\n  out.textContent = "Nice!";\n}</pre><p>Read a number from a box with <code>Number(box.value)</code>.</p>', goal: 'When the button is pressed, read the temperature and show <b>Hot</b>, <b>Cold</b> or <b>Nice</b>.', hint: '<pre>const box = document.getElementById("temp");\nconst out = document.getElementById("out");\ndocument.getElementById("btn").addEventListener("click", () => {\n  const temp = Number(box.value);\n  if (temp > 30) { out.textContent = "Hot! 🥵"; }\n  else if (temp < 15) { out.textContent = "Cold! 🥶"; }\n  else { out.textContent = "Nice! 😊"; }\n});</pre>', yay: 'Your code makes decisions!', start: { html: '<h1>Temperature helper</h1>\n<input id="temp" type="number" value="25"> °C\n<button id="btn">What is it like?</button>\n<p id="out"></p>', css: 'body { font-family: sans-serif; padding: 20px; }', js: '' }, check: c => /\bif\s*\(/.test(c.js) && /\belse\b/.test(c.js) && /addEventListener|onclick/.test(c.js) });
  lesson({ title: 'Lists and loops', tab: 'js', body: '<p>An <b>array</b> holds many things: <code>const clouds = ["Cumulus", "Stratus", "Cirrus"];</code></p><p>A <b>loop</b> does something for each one:</p><pre>for (const c of clouds) {\n  const li = document.createElement("li");\n  li.textContent = c;\n  list.append(li);\n}</pre>', goal: 'Use a loop to put <b>at least 5</b> cloud names into the list. (Do not type the &lt;li&gt; tags by hand this time!)', hint: 'Make the array longer: <code>["Cumulus", "Stratus", "Cirrus", "Altocumulus", "Cumulonimbus"]</code>, then use the loop above with <code>const list = document.getElementById("list");</code>', yay: 'Loops save so much typing!', start: { html: '<h1>Cloud collection</h1>\n<ul id="list"></ul>', css: 'body { font-family: sans-serif; }', js: '// Make an array of cloud names, then loop over it\n' }, check: c => /\bfor\s*\(|\.forEach\s*\(|\.map\s*\(/.test(c.js) && c.li >= 5 && (c.html.match(/<li[\s>]/gi) || []).length < 2 });
  lesson({ title: 'Functions', tab: 'js', body: '<p>A <b>function</b> is a recipe you can use again and again. You give it something, it gives you an answer back with <code>return</code>:</p><pre>function double(n) {\n  return n * 2;\n}\nconsole.log(double(21)); // shows 42</pre><p><code>console.log</code> prints to the console under the preview.</p>', goal: 'Write a function <code>toF</code> that turns Celsius into Fahrenheit (<code>c * 9 / 5 + 32</code>), then <code>console.log(toF(25))</code>. It should print <b>77</b>.', hint: '<pre>function toF(c) {\n  return c * 9 / 5 + 32;\n}\nconsole.log(toF(25));</pre>', yay: '25 °C is 77 °F — your function works!', start: { html: '<h1>Temperature converter</h1>\n<p>Open the console below the preview.</p>', js: '' }, check: c => /function\s+\w+|=>/.test(c.js) && c.logs.some(l => /(^|\D)77(\D|$)/.test(l)) });
  lesson({ title: 'Ask the OS for the weather', tab: 'js', body: '<p>Pages made in TriCode can talk to TrimangeesOS using the <b>TriOS SDK</b>. The starter already has <code>&lt;script src="/sdk/tri.js"&gt;</code> in it.</p><pre>const w = await TriOS.weather();\nconsole.log(w.current.temperature_2m);</pre><p><code>await</code> means “wait for the answer”. It only works inside an <code>async</code> function.</p>', goal: 'Show the current temperature on the page, using <code>TriOS.weather()</code>.', hint: '<pre>async function show() {\n  const w = await TriOS.weather();\n  const t = Math.round(w.current.temperature_2m);\n  document.getElementById("out").textContent = t + " °C";\n}\nshow();</pre>', yay: 'Your page asked the OS for real weather!', start: { html: '<script src="/sdk/tri.js"></script>\n<h1>Weather right now</h1>\n<p id="out">Asking TrimangeesOS…</p>', css: 'body { font-family: sans-serif; text-align: center; padding: 30px; }\n#out { font-size: 48px; }', js: '' }, check: c => /TriOS\.weather\s*\(/.test(c.js) && /\d/.test(c.text) && !/Asking TrimangeesOS/.test(c.text) });
  lesson({ title: 'Build your own app', tab: 'html', body: '<p>Time to put it all together! Make a small app of your own, any idea you like: a cloud quiz, a storm warning card, a pocket-money counter, a joke button…</p><p>It needs: a <b>heading</b>, a <b>button</b> that does something, and an <b>if</b> somewhere in your JavaScript.</p>', goal: 'Build any small app with a heading, a working button and an <code>if</code>. Then press <b>Install as app</b> in the toolbar to put it in your Start menu!', hint: 'Look back at lessons 4, 5 and 6 — you can mix the button, the counter and the if/else together.', yay: 'You built a real app! Press “Install as app” to put it in Start.', start: { html: '<h1>My app</h1>\n<button id="btn">Press me</button>\n<p id="out"></p>', css: 'body { font-family: sans-serif; text-align: center; padding: 30px; }', js: '// Your app starts here!\n' }, check: c => /<h1[\s>]/i.test(c.html) && /addEventListener|onclick/.test(c.js + c.html) && /\bif\s*\(/.test(c.js) });
})();
