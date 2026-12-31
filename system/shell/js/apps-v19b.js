// TrimangeesOS Max 1.9 — part B: cloud-drawing engine, Sky Journal, Cloud Quiz.
(function () {
  const { h, esc, Settings, Bus, Notify, Apps, WM, openFile, filePicker } = Tri; const I = Icons;
  const me = () => Settings.user;
  async function ensureDir(p) { if (!(await API.exists(p).catch(() => false))) await API.mkdir(p).catch(() => {}); }

  // ---------------- the ten main cloud types ----------------
  const CLOUDS = {
    cumulus: { name: 'Cumulus', fam: 'Low', alt: 'Base below 2 km', desc: 'Puffy, cotton-wool heaps with flat bottoms and bumpy tops. Fair-weather clouds made by rising bubbles of warm air.', tip: 'Flat base, bright bumpy top, blue sky around it.' },
    stratus: { name: 'Stratus', fam: 'Low', alt: 'Base below 500 m', desc: 'A flat, grey, featureless layer, like fog that has lifted. Can give drizzle.', tip: 'No shapes at all — just an even grey sheet, low down.' },
    stratocumulus: { name: 'Stratocumulus', fam: 'Low', alt: 'Base below 2 km', desc: 'Lumpy grey and white rolls or patches in a layer, often with gaps of blue between them.', tip: 'Big soft lumps joined in a low layer, with gaps.' },
    nimbostratus: { name: 'Nimbostratus', fam: 'Middle (often reaches low)', alt: 'Thick, dark layer', desc: 'A thick, dark grey layer that hides the sun completely and brings steady, long-lasting rain or snow.', tip: 'Dark, dull, everywhere — and it is raining steadily.' },
    altocumulus: { name: 'Altocumulus', fam: 'Middle', alt: '2–6 km', desc: 'Rows or patches of small white and grey puffs, like a flock of sheep lying down.', tip: 'Smaller puffs than cumulus, in rows, higher up.' },
    altostratus: { name: 'Altostratus', fam: 'Middle', alt: '2–6 km', desc: 'A grey or blue-grey sheet. The sun looks dim and watery, as if seen through frosted glass, with no halo.', tip: 'Sun like a smudge through frosted glass, no shadows.' },
    cirrus: { name: 'Cirrus', fam: 'High', alt: '6–12 km', desc: 'Thin, white, wispy streaks of ice crystals, often hooked at the ends like hair blown by the wind.', tip: 'Fine white hairs or hooks on a blue sky.' },
    cirrostratus: { name: 'Cirrostratus', fam: 'High', alt: '6–12 km', desc: 'A thin, milky, almost transparent veil of ice. It often makes a ring of light, a halo, around the sun or moon.', tip: 'Milky white sky and a halo around the sun.' },
    cirrocumulus: { name: 'Cirrocumulus', fam: 'High', alt: '6–12 km', desc: 'Tiny white grains or ripples high up, like fish scales or sand on a beach. No grey shading.', tip: 'Very small ripples, all white, very high.' },
    cumulonimbus: { name: 'Cumulonimbus', fam: 'All levels', alt: 'Up to 12–15 km tall', desc: 'The thunderstorm cloud. A huge tower with a dark base and a flat, spreading anvil top. Brings thunder, lightning, heavy rain and sometimes hail.', tip: 'Enormous tower, dark base, flat anvil on top.' }
  };
  const ORDER = ['cumulus', 'stratocumulus', 'stratus', 'nimbostratus', 'altocumulus', 'altostratus', 'cirrus', 'cirrocumulus', 'cirrostratus', 'cumulonimbus'];

  function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  function drawCloud(cv, type, seed = 1) {
    const x = cv.getContext('2d'), W = cv.width, H = cv.height, r = rng(seed * 7919 + type.length * 31);
    const sky = (top, bot) => { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, W, H); };
    const puff = (cx, cy, rad, light = '#ffffff', dark = '#b9c3d4') => { const g = x.createRadialGradient(cx - rad * .3, cy - rad * .4, rad * .1, cx, cy, rad); g.addColorStop(0, light); g.addColorStop(.75, light); g.addColorStop(1, dark); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill(); };
    const heap = (cx, base, w, hgt, light, dark, n = 9) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); const px = cx - w / 2 + t * w + (r() - .5) * w * .1; const py = base - Math.sin(t * Math.PI) * hgt * (.55 + r() * .45); puff(px, py, w * (.13 + r() * .1), light, dark); } x.fillStyle = dark; x.fillRect(cx - w * .52, base - w * .05, w * 1.04, w * .08); for (let i = 0; i < n; i++) { const t = i / (n - 1); puff(cx - w / 2 + t * w, base - w * .04, w * .11, light, dark); } };
    const ground = (c = '#3f5a3a') => { x.fillStyle = c; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 10; i++) x.lineTo(i / 10 * W, H * (.9 + Math.sin(i * 1.7 + seed) * .025)); x.lineTo(W, H); x.fill(); };
    x.save();
    switch (type) {
      case 'cumulus': sky('#3d8be0', '#a9d3f5'); for (let i = 0; i < 3; i++) heap(W * (.18 + i * .32 + (r() - .5) * .08), H * (.62 + r() * .1), W * (.2 + r() * .08), H * (.22 + r() * .1), '#ffffff', '#aab6c8', 8); ground(); break;
      case 'stratus': sky('#9aa3ad', '#c4c9cf'); x.fillStyle = 'rgba(120,128,138,.55)'; x.fillRect(0, 0, W, H * .7); for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(${150 + r() * 30},${155 + r() * 30},${165 + r() * 25},.25)`; x.fillRect(0, H * (r() * .6), W, H * .12); } ground('#4b5a48'); break;
      case 'stratocumulus': sky('#5f86b0', '#b8c8d8'); for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) { const cx = (i + (row % 2) * .5) / 5.5 * W, cy = H * (.2 + row * .17); if (r() < .18) continue; for (let k = 0; k < 4; k++) puff(cx + (r() - .5) * W * .1, cy + (r() - .5) * H * .05, W * (.07 + r() * .03), '#dfe3ea', '#8e98a8'); } ground(); break;
      case 'nimbostratus': sky('#4a4f58', '#6c727c'); for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(${55 + r() * 25},${60 + r() * 25},${68 + r() * 25},.5)`; x.beginPath(); x.ellipse(r() * W, H * r() * .5, W * .35, H * .1, 0, 0, 7); x.fill(); } x.strokeStyle = 'rgba(200,210,225,.35)'; x.lineWidth = 1.2; for (let i = 0; i < 90; i++) { const sx = r() * W, sy = H * (.3 + r() * .6); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - 4, sy + 14); x.stroke(); } ground('#33402f'); break;
      case 'altocumulus': sky('#3f86d6', '#a8cff0'); for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) { if (r() < .2) continue; const cx = (i + (row % 2) * .5 + (r() - .5) * .3) / 8.5 * W, cy = H * (.14 + row * .1); for (let k = 0; k < 3; k++) puff(cx + (r() - .5) * W * .04, cy + (r() - .5) * H * .02, W * (.028 + r() * .012), '#ffffff', '#9fa9ba'); } ground(); break;
      case 'altostratus': sky('#8e9bb0', '#b9c2cf'); { const sx = W * (.3 + r() * .4), sy = H * .3; const g = x.createRadialGradient(sx, sy, 2, sx, sy, W * .12); g.addColorStop(0, 'rgba(255,255,240,.85)'); g.addColorStop(.3, 'rgba(255,255,240,.35)'); g.addColorStop(1, 'rgba(255,255,240,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); } for (let i = 0; i < 10; i++) { x.fillStyle = 'rgba(140,150,168,.25)'; x.fillRect(0, H * r() * .8, W, H * .08); } ground('#4a5a48'); break;
      case 'cirrus': sky('#2f7bd8', '#9cc9f2'); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineCap = 'round'; for (let i = 0; i < 7; i++) { const sx = r() * W, sy = H * (.08 + r() * .45), len = W * (.18 + r() * .2); for (let k = 0; k < 5; k++) { x.lineWidth = 1 + r() * 2.2; x.globalAlpha = .4 + r() * .5; x.beginPath(); x.moveTo(sx, sy + k * 3); x.bezierCurveTo(sx + len * .4, sy - 10 + k * 3, sx + len * .8, sy + 8 + k * 2, sx + len, sy - 16 - r() * 10); x.stroke(); } } x.globalAlpha = 1; ground(); break;
      case 'cirrostratus': sky('#9fbbe0', '#d6e2f0'); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, 0, W, H * .8); { const sx = W * (.35 + r() * .3), sy = H * .32, R = Math.min(W, H) * .24; x.fillStyle = '#fffbe8'; x.beginPath(); x.arc(sx, sy, 8, 0, 7); x.fill(); x.lineWidth = 5; const g = x.createRadialGradient(sx, sy, R - 4, sx, sy, R + 4); g.addColorStop(0, 'rgba(255,180,140,.6)'); g.addColorStop(.5, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(150,190,255,.5)'); x.strokeStyle = g; x.beginPath(); x.arc(sx, sy, R, 0, 7); x.stroke(); } ground(); break;
      case 'cirrocumulus': sky('#2f80dc', '#9ccbf2'); for (let row = 0; row < 9; row++) for (let i = 0; i < 26; i++) { if (r() < .25) continue; const cx = (i + (row % 2) * .5) / 25 * W, cy = H * (.1 + row * .04); if (cy > H * .55) continue; x.fillStyle = `rgba(255,255,255,${.55 + r() * .4})`; x.beginPath(); x.ellipse(cx, cy, W * .009, H * .01, 0, 0, 7); x.fill(); } ground(); break;
      case 'cumulonimbus': sky('#4a74a8', '#b4c6da'); { const cx = W * (.45 + (r() - .5) * .15), base = H * .78; x.fillStyle = '#e6eaf0'; x.beginPath(); x.moveTo(cx - W * .22, H * .2); x.quadraticCurveTo(cx, H * .06, cx + W * .42, H * .14); x.lineTo(cx + W * .3, H * .2); x.quadraticCurveTo(cx, H * .2, cx - W * .1, H * .24); x.fill(); for (let i = 0; i < 26; i++) { const t = i / 25; puff(cx + (r() - .5) * W * .2 * (1 - t * .3), base - t * H * .58, W * (.09 + r() * .05) * (1 - t * .35), '#ffffff', '#8f9bb0'); } x.fillStyle = '#4b5263'; x.fillRect(cx - W * .2, base - H * .02, W * .4, H * .06); x.strokeStyle = 'rgba(160,170,190,.55)'; x.lineWidth = 2; for (let i = 0; i < 30; i++) { const sx = cx - W * .17 + r() * W * .34; x.beginPath(); x.moveTo(sx, base + H * .03); x.lineTo(sx - 5, H * .95); x.stroke(); } if (seed % 2) { x.strokeStyle = '#fff6b0'; x.lineWidth = 2.5; x.beginPath(); let lx = cx + W * .05, ly = base + H * .03; x.moveTo(lx, ly); for (let k = 0; k < 5; k++) { lx += (r() - .5) * 18; ly += H * .035; x.lineTo(lx, ly); } x.stroke(); } } ground(); break;
      default: sky('#3d8be0', '#a9d3f5'); ground();
    }
    x.restore();
  }
  window.TriCloudArt = { CLOUDS, ORDER, drawCloud };
  const thumb = (type, w = 120, hgt = 80, seed = 3) => { const c = h('canvas', { width: w * 2, height: hgt * 2, style: { width: w + 'px', height: hgt + 'px', borderRadius: '8px', display: 'block' } }); drawCloud(c, type, seed); return c; };

  // ---------------- #4 Sky Journal ----------------
  const JFILE = () => `/Users/${me()}/.tri/skyjournal.json`, JPICS = () => `/Users/${me()}/Pictures/Sky Journal`;
  Apps.register('skyjournal', {
    name: 'Sky Journal', keywords: 'sky journal cloud diary log notebook photo weather observation', width: 1060, height: 720,
    icon: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="sjg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d8be0"/><stop offset="1" stop-color="#9cd0f5"/></linearGradient></defs><rect x="8" y="5" width="32" height="38" rx="5" fill="url(#sjg)"/><rect x="8" y="5" width="6" height="38" rx="3" fill="#2a5fa8"/><path d="M19 27a5 5 0 0 1 1-9.9 6.5 6.5 0 0 1 12.3 2.2A4 4 0 0 1 32 27z" fill="#fff"/><rect x="18" y="32" width="16" height="2" rx="1" fill="#fff" opacity=".7"/><rect x="18" y="36" width="11" height="2" rx="1" fill="#fff" opacity=".7"/></svg>`,
    launch(win) {
      let list = [], view = 'new', month = new Date(); month.setDate(1);
      const nav = h('div', { class: 'sj-nav' }); const body = h('div', { class: 'sj-body' });
      win.body.append(h('div', { class: 'sj-root' }, nav, body));
      const load = async () => { list = await API.readJSON(JFILE(), []).catch(() => []); };
      const save = async () => { await ensureDir(`/Users/${me()}/.tri`); await API.writeJSON(JFILE(), list); Bus.emit('fs:changed'); };
      function drawNav() {
        nav.innerHTML = '';
        nav.append(h('div', { class: 'sj-brand', html: '☁️ <b>Sky Journal</b>' }));
        [['new', '➕ New entry'], ['calendar', '📅 Calendar'], ['all', '📚 All entries'], ['stats', '📊 My clouds']].forEach(([v, l]) => nav.append(h('button', { class: 'sj-tab' + (view === v ? ' on' : ''), text: l, onclick: () => { view = v; draw(); } })));
        nav.append(h('div', { style: { flex: 1 } }), h('div', { class: 'muted small', style: { padding: '0 14px' }, text: `${list.length} entr${list.length === 1 ? 'y' : 'ies'}` }),
          h('button', { class: 'sj-tab', text: '⤓ Export', title: 'Save the whole journal as a web page in Documents', onclick: () => exportJournal() }));
      }
      async function draw() { drawNav(); body.innerHTML = ''; body.scrollTop = 0; ({ new: drawNew, calendar: drawCal, all: drawAll, stats: drawStats })[view](); }

      // --- new entry
      function drawNew() {
        let cloud = null, photo = null, photoBlob = null;
        const w = TriWeather.get(); const c = w && w.current;
        const wx = c ? { temp: Math.round(c.temperature_2m), hum: c.relative_humidity_2m, wind: Math.round(c.wind_speed_10m), pressure: c.pressure_msl ? Math.round(c.pressure_msl) : null, cover: c.cloud_cover ?? null, code: c.weather_code, day: c.is_day, city: Settings.get('city').name } : null;
        const prev = h('div', { class: 'sj-photo' }, h('div', { class: 'muted', text: 'No photo yet' }));
        const camBox = h('div');
        const pick = h('div', { class: 'sj-pick' });
        const notes = h('textarea', { value: (window.__sjPrefill || ''), class: 'input sj-notes', placeholder: 'What do you notice? Which way are the clouds moving? Is it getting darker? Any birds, rain, thunder?' });
        ['clear', ...ORDER, 'unsure'].forEach(t => {
          const tile = h('div', { class: 'sj-ctile', onclick: () => { cloud = t; pick.querySelectorAll('.sj-ctile').forEach(x => x.classList.toggle('on', x === tile)); info.innerHTML = ''; if (CLOUDS[t]) info.append(h('b', { text: CLOUDS[t].name + ' · ' + CLOUDS[t].fam }), h('div', { text: CLOUDS[t].desc }), h('div', { class: 'muted small', text: 'Look for: ' + CLOUDS[t].tip })); } },
            t === 'clear' ? h('div', { class: 'sj-ct-alt', text: '☀️' }) : t === 'unsure' ? h('div', { class: 'sj-ct-alt', text: '❓' }) : thumb(t, 104, 66), h('span', { text: t === 'clear' ? 'Clear sky' : t === 'unsure' ? 'Not sure' : CLOUDS[t].name }));
          pick.append(tile);
        });
        window.__sjPrefill = ''; const info = h('div', { class: 'sj-info muted', text: 'Pick the cloud that matches your sky. Each picture shows what to look for.' });
        const setPhoto = (url, blob) => { photo = url; photoBlob = blob; prev.innerHTML = ''; prev.append(h('img', { src: url })); };
        body.append(h('div', { class: 'sj-new' },
          h('div', { class: 'sj-col' },
            h('h2', { text: new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) }),
            prev, camBox,
            h('div', { class: 'sj-row' },
              h('button', { class: 'btn', text: '📷 Take a photo', onclick: () => camera() }),
              h('button', { class: 'btn', text: '🖼️ Choose a picture', onclick: async () => { const p = await filePicker({ host: win.body, start: `/Users/${me()}/Pictures`, filter: ['jpg', 'jpeg', 'png', 'webp', 'gif'] }); if (p) setPhoto(API.url(p), p); } })),
            h('div', { class: 'sj-wx' }, wx ? h('div', { html: `${I.weatherFor(wx.code, wx.day)}<div><b>${wx.temp}°C</b> · 💧 ${wx.hum}% · 💨 ${wx.wind} km/h${wx.pressure ? ` · ${wx.pressure} hPa` : ''}${wx.cover != null ? ` · ☁️ ${wx.cover}% cover` : ''}<div class="muted small">Filled in automatically from the forecast${w.offline ? ' (saved earlier)' : ''}</div></div>` }) : h('div', { class: 'muted small', text: 'Weather unavailable right now — it will be left blank.' })),
            notes),
          h('div', { class: 'sj-col' }, h('h3', { text: 'Which cloud is it?' }), pick, info,
            h('button', { class: 'btn primary sj-save', text: 'Save entry', onclick: async () => {
              if (!cloud) { info.className = 'sj-info'; info.textContent = '👆 Choose a cloud type first (or "Not sure").'; return; }
              let photoPath = null;
              if (photoBlob instanceof Blob) { await ensureDir(`/Users/${me()}/Pictures`); await ensureDir(JPICS()); photoPath = `${JPICS()}/${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')} ${cloud}.jpg`; await API.write(photoPath, photoBlob); }
              else if (typeof photoBlob === 'string') photoPath = photoBlob;
              list.push({ id: Date.now().toString(36), at: Date.now(), cloud: cloud === 'clear' ? 'Clear sky' : cloud === 'unsure' ? 'Not sure' : CLOUDS[cloud].name, type: cloud, photo: photoPath, notes: notes.value.trim(), weather: wx });
              await save(); window.TriEco && TriEco.log({ app: 'skyjournal', kind: 'journal', title: 'Logged ' + list[list.length - 1].cloud, type: cloud, n: list.length, ref: list[list.length - 1].id }); Notify.push({ app: 'Sky Journal', icon: Apps.icon('skyjournal'), title: 'Entry saved ☁️', body: `${list.length} entries so far. Keep looking up!`, silent: true, timeout: 3000 });
              view = 'all'; draw();
            } }))));
        async function camera() {
          camBox.innerHTML = '';
          let stream; try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } }); } catch { camBox.append(h('div', { class: 'muted small', text: 'No camera found, or it is being used by another app. You can choose a picture instead.' })); return; }
          const v = h('video', { autoplay: true, playsinline: true, muted: true, class: 'sj-video' }); v.srcObject = stream;
          const stop = () => { stream.getTracks().forEach(t => t.stop()); camBox.innerHTML = ''; };
          camBox.append(v, h('div', { class: 'sj-row' }, h('button', { class: 'btn primary', text: '📸 Snap', onclick: () => { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.toBlob(b => { setPhoto(URL.createObjectURL(b), b); stop(); }, 'image/jpeg', .88); } }), h('button', { class: 'btn', text: 'Cancel', onclick: stop })));
          win.onclose = stop;
        }
      }
      // --- entry card
      function card(e) {
        const el = h('div', { class: 'sj-card', onclick: () => detail(e) });
        el.append(e.photo ? h('div', { class: 'sj-card-img', style: { backgroundImage: `url("${e.photo.startsWith('blob:') ? e.photo : API.url(e.photo)}")` } }) : (CLOUDS[e.type] ? thumb(e.type, 220, 120, e.at % 97) : h('div', { class: 'sj-card-img sj-noimg', text: e.type === 'clear' ? '☀️' : '❓' })),
          h('div', { class: 'sj-card-t' }, h('b', { text: e.cloud }), h('div', { class: 'muted small', text: new Date(e.at).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + (e.weather ? ` · ${e.weather.temp}°C` : '') })));
        return el;
      }
      function detail(e) {
        const ov = h('div', { class: 'sj-detail', onclick: ev => { if (ev.target === ov) ov.remove(); } });
        const C = CLOUDS[e.type];
        ov.append(h('div', { class: 'sj-detail-box' },
          e.photo ? h('img', { src: API.url(e.photo), class: 'sj-detail-img' }) : (C ? thumb(e.type, 520, 260, e.at % 97) : null),
          h('h2', { text: e.cloud }), h('div', { class: 'muted', text: new Date(e.at).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' }) }),
          C ? h('p', { text: C.desc }) : null,
          e.weather ? h('div', { class: 'sj-wx', html: `${I.weatherFor(e.weather.code, e.weather.day)}<div><b>${e.weather.temp}°C</b> · 💧 ${e.weather.hum}% · 💨 ${e.weather.wind} km/h${e.weather.pressure ? ` · ${e.weather.pressure} hPa` : ''}${e.weather.cover != null ? ` · ☁️ ${e.weather.cover}%` : ''}<div class="muted small">${esc(e.weather.city || '')}</div></div>` }) : null,
          e.notes ? h('div', { class: 'sj-note', text: e.notes }) : null,
          h('div', { class: 'sj-row' }, h('button', { class: 'btn', text: 'Close', onclick: () => ov.remove() }), h('div', { style: { flex: 1 } }),
            h('button', { class: 'btn', text: '🗑️ Delete entry', onclick: async () => { if (!(await Tri.confirmBox('Delete this entry?', 'The photo stays in your Pictures folder.', win.body, 'Delete'))) return; list = list.filter(x => x.id !== e.id); await save(); ov.remove(); draw(); } }))));
        win.body.append(ov);
      }
      function drawAll() {
        if (!list.length) { body.append(h('div', { class: 'sj-empty' }, h('div', { style: { fontSize: '60px' }, text: '☁️' }), h('h2', { text: 'Your journal is empty' }), h('div', { class: 'muted', text: 'Go outside or to a window, look up, and add your first entry.' }), h('button', { class: 'btn primary', text: '➕ New entry', onclick: () => { view = 'new'; draw(); } }))); return; }
        const g = h('div', { class: 'sj-grid' }); [...list].reverse().forEach(e => g.append(card(e))); body.append(g);
      }
      function drawCal() {
        const y = month.getFullYear(), m = month.getMonth(); const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(); const off = (first.getDay() + 6) % 7;
        body.append(h('div', { class: 'sj-calhead' }, h('button', { class: 'btn', text: '‹', onclick: () => { month = new Date(y, m - 1, 1); draw(); } }), h('h2', { text: first.toLocaleDateString([], { month: 'long', year: 'numeric' }) }), h('button', { class: 'btn', text: '›', onclick: () => { month = new Date(y, m + 1, 1); draw(); } })));
        const g = h('div', { class: 'sj-cal' }); ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(d => g.append(h('div', { class: 'sj-dow', text: d })));
        for (let i = 0; i < off; i++) g.append(h('div'));
        const dayBox = h('div', { class: 'sj-daylist' });
        for (let d = 1; d <= days; d++) {
          const es = list.filter(e => { const t = new Date(e.at); return t.getFullYear() === y && t.getMonth() === m && t.getDate() === d; });
          const isToday = new Date().toDateString() === new Date(y, m, d).toDateString();
          const cell = h('div', { class: 'sj-day' + (es.length ? ' has' : '') + (isToday ? ' today' : ''), onclick: () => { dayBox.innerHTML = ''; if (!es.length) { dayBox.append(h('div', { class: 'muted', text: 'No entries on this day.' })); return; } const gg = h('div', { class: 'sj-grid' }); es.forEach(e => gg.append(card(e))); dayBox.append(gg); } }, h('span', { text: d }));
          if (es.length) { const e = es[es.length - 1]; cell.append(CLOUDS[e.type] ? thumb(e.type, 64, 34, e.at % 97) : h('div', { text: e.type === 'clear' ? '☀️' : '❓' })); if (es.length > 1) cell.append(h('i', { text: '+' + (es.length - 1) })); }
          g.append(cell);
        }
        body.append(g, dayBox);
      }
      function drawStats() {
        const counts = {}; list.forEach(e => counts[e.cloud] = (counts[e.cloud] || 0) + 1);
        const max = Math.max(1, ...Object.values(counts));
        body.append(h('h2', { text: 'Clouds you have spotted' }));
        const seen = ORDER.filter(t => counts[CLOUDS[t].name]);
        body.append(h('div', { class: 'muted', style: { marginBottom: '14px' }, text: `${seen.length} of 10 main cloud types spotted. ${seen.length === 10 ? '🏆 You have seen them all!' : 'Can you find them all?'}` }));
        const g = h('div', { class: 'sj-stats' });
        ORDER.forEach(t => { const n = counts[CLOUDS[t].name] || 0; g.append(h('div', { class: 'sj-stat' + (n ? '' : ' locked') }, thumb(t, 90, 56), h('b', { text: CLOUDS[t].name }), h('div', { class: 'st-bar' }, h('i', { style: { width: (n / max * 100) + '%' } })), h('span', { class: 'muted small', text: n ? `${n} time${n === 1 ? '' : 's'}` : 'not yet' }))); });
        body.append(g);
      }
      async function exportJournal() {
        if (!list.length) return Notify.push({ app: 'Sky Journal', title: 'Nothing to export yet', body: 'Add some entries first.' });
        const rows = [...list].reverse().map(e => `<div class="e">${e.photo ? `<img src="${API.url(e.photo)}">` : ''}<h2>${esc(e.cloud)}</h2><p class="d">${new Date(e.at).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}${e.weather ? ` · ${e.weather.temp}°C, ${e.weather.hum}% humidity, wind ${e.weather.wind} km/h` : ''}</p>${CLOUDS[e.type] ? `<p>${esc(CLOUDS[e.type].desc)}</p>` : ''}${e.notes ? `<blockquote>${esc(e.notes)}</blockquote>` : ''}</div>`).join('');
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(me())}'s Sky Journal</title><style>body{font-family:Georgia,serif;max-width:760px;margin:40px auto;padding:0 20px;background:#f6f8fc;color:#223}h1{font-size:34px}.e{background:#fff;border-radius:14px;padding:18px 22px;margin:18px 0;box-shadow:0 2px 10px rgba(0,0,0,.06)}.e img{width:100%;border-radius:10px}.d{color:#667;font-family:sans-serif;font-size:14px}blockquote{border-left:4px solid #3d8be0;margin:10px 0;padding:4px 14px;color:#334}</style></head><body><h1>☁️ ${esc(me())}'s Sky Journal</h1><p>${list.length} observations · exported ${new Date().toLocaleDateString()}</p>${rows}</body></html>`;
        await ensureDir(`/Users/${me()}/Documents`); const p = `/Users/${me()}/Documents/Sky Journal.html`; await API.write(p, html); Bus.emit('fs:changed');
        Notify.push({ app: 'Sky Journal', icon: Apps.icon('skyjournal'), title: 'Journal exported', body: 'Saved as Documents › Sky Journal.html', actions: [{ label: 'Open it', primary: true, run: () => openFile(p) }] });
      }
      load().then(() => { if (list.length && view === 'new') view = 'new'; draw(); });
    }
  });

  // ---------------- #14 Cloud Quiz ----------------
  const LEVELS = { easy: ['cumulus', 'stratus', 'cirrus', 'cumulonimbus'], medium: ['cumulus', 'stratus', 'cirrus', 'cumulonimbus', 'altocumulus', 'nimbostratus', 'stratocumulus'], hard: ORDER };
  Apps.register('cloudquiz', {
    name: 'Cloud Quiz', keywords: 'cloud quiz game identify clouds test learn', width: 900, height: 700,
    icon: () => `<svg viewBox="0 0 48 48"><rect x="4" y="6" width="40" height="36" rx="9" fill="#ffb84a"/><path d="M15 30a6 6 0 0 1 1.2-11.9 8 8 0 0 1 15.2 2.6A5 5 0 0 1 32 30z" fill="#fff"/><text x="24" y="28" font-size="11" font-weight="800" text-anchor="middle" fill="#ff8a1f" font-family="sans-serif">?</text></svg>`,
    launch(win) {
      const root = h('div', { class: 'cq-root' }); win.body.append(root);
      const best = () => Settings.get('cloudQuizBest') || {};
      const today = () => new Date().toISOString().slice(0, 10);
      function home() {
        root.innerHTML = ''; const b = best(); const daily = Settings.get('cloudQuizDaily') || {};
        root.append(h('div', { class: 'cq-hero' }, h('div', { style: { fontSize: '54px' }, text: '☁️❓' }), h('h1', { text: 'Cloud Quiz' }), h('div', { class: 'muted', text: 'Look at the sky in the picture. Which cloud is it?' })));
        const g = h('div', { class: 'cq-levels' });
        [['easy', 'Easy', '4 very different clouds'], ['medium', 'Medium', '7 clouds, some look alike'], ['hard', 'Hard', 'All 10 main cloud types']].forEach(([k, n, d]) => g.append(h('div', { class: 'cq-level ' + k, onclick: () => play(k, 10) }, h('b', { text: n }), h('div', { class: 'small', text: d }), h('div', { class: 'cq-best', text: b[k] != null ? `Best: ${b[k]}/10` : 'Not played yet' }))));
        const doneToday = daily.date === today();
        g.append(h('div', { class: 'cq-level daily' + (doneToday ? ' done' : ''), onclick: () => doneToday ? null : play('daily', 5) }, h('b', { text: '📅 Daily challenge' }), h('div', { class: 'small', text: '5 questions, the same for everyone today' }), h('div', { class: 'cq-best', text: doneToday ? `Done today: ${daily.score}/5 · come back tomorrow` : `Streak: ${daily.streak || 0} day${(daily.streak || 0) === 1 ? '' : 's'}` })));
        root.append(g, h('button', { class: 'btn', style: { marginTop: '18px' }, text: '📖 Learn the clouds first', onclick: () => learn() }));
      }
      function learn() {
        root.innerHTML = ''; root.append(h('div', { class: 'cq-top' }, h('button', { class: 'btn', text: '‹ Back', onclick: home }), h('h2', { text: 'The 10 main clouds' })));
        const g = h('div', { class: 'cq-learn' }); ORDER.forEach(t => g.append(h('div', { class: 'cq-lcard' }, thumb(t, 220, 120, 5), h('b', { text: `${CLOUDS[t].name} · ${CLOUDS[t].fam}` }), h('div', { class: 'small', text: CLOUDS[t].desc }), h('div', { class: 'small muted', text: '👀 ' + CLOUDS[t].tip })))); root.append(g);
      }
      function play(level, n) {
        const pool = level === 'daily' ? ORDER : LEVELS[level];
        const r = level === 'daily' ? rng(+today().replace(/-/g, '')) : Math.random;
        const qs = Array.from({ length: n }, (_, i) => { const ans = pool[Math.floor(r() * pool.length)]; const opts = new Set([ans]); const others = pool.length >= 4 ? pool : ORDER; while (opts.size < 4) opts.add(others[Math.floor(r() * others.length)]); return { ans, opts: [...opts].sort(() => r() - .5), seed: Math.floor(r() * 1e6) }; });
        let k = 0, score = 0;
        function q() {
          root.innerHTML = ''; const Q = qs[k];
          const cv = h('canvas', { width: 1200, height: 640, class: 'cq-canvas' }); drawCloud(cv, Q.ans, Q.seed);
          const res = h('div', { class: 'cq-res' });
          const opts = h('div', { class: 'cq-opts' });
          Q.opts.forEach(o => opts.append(h('button', { class: 'cq-opt', text: CLOUDS[o].name, onclick: e => {
            if (opts.dataset.done) return; opts.dataset.done = 1; const right = o === Q.ans; if (right) score++;
            opts.querySelectorAll('.cq-opt').forEach(b => { if (b.textContent === CLOUDS[Q.ans].name) b.classList.add('right'); else if (b === e.target) b.classList.add('wrong'); });
            res.innerHTML = ''; res.append(h('b', { text: right ? '✅ Correct!' : `❌ It was ${CLOUDS[Q.ans].name}` }), h('div', { text: CLOUDS[Q.ans].desc }), h('div', { class: 'muted small', text: '👀 Look for: ' + CLOUDS[Q.ans].tip }),
              h('button', { class: 'btn primary', text: k === qs.length - 1 ? 'See my score' : 'Next ›', onclick: () => { k++; k < qs.length ? q() : end(); } }));
          } })));
          root.append(h('div', { class: 'cq-top' }, h('button', { class: 'btn', text: '✕ Quit', onclick: home }), h('div', { class: 'cq-prog' }, qs.map((_, i) => h('span', { class: i < k ? 'd' : i === k ? 'c' : '' }))), h('b', { text: `${score} pts` })), cv, h('div', { class: 'cq-ask', text: 'Which cloud is this?' }), opts, res);
        }
        function end() {
          root.innerHTML = ''; const b = best();
          let msg = '';
          if (level === 'daily') { const d = Settings.get('cloudQuizDaily') || {}; const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10); const streak = d.date === yest ? (d.streak || 0) + 1 : 1; Settings.set('cloudQuizDaily', { date: today(), score, streak }); msg = `🔥 Streak: ${streak} day${streak === 1 ? '' : 's'}`; }
          else if (b[level] == null || score > b[level]) { b[level] = score; Settings.set('cloudQuizBest', b); msg = '🏆 New best score!'; }
          const pct = score / n; window.TriEco && TriEco.log({ app: 'cloudquiz', kind: 'quiz', title: `Cloud Quiz (${level}): ${score}/${n}`, level, score, n });
          root.append(h('div', { class: 'cq-hero' }, h('div', { style: { fontSize: '64px' }, text: pct === 1 ? '🏆' : pct >= .7 ? '🌤️' : pct >= .4 ? '⛅' : '🌧️' }), h('h1', { text: `${score} / ${n}` }),
            h('div', { text: pct === 1 ? 'Perfect! You are a real cloud spotter.' : pct >= .7 ? 'Great sky-reading!' : pct >= .4 ? 'Good start — try the Learn page and go again.' : 'Clouds are tricky! Look at the Learn page and try again.' }),
            msg ? h('div', { class: 'cq-best', style: { marginTop: '8px' }, text: msg }) : null,
            h('div', { class: 'sj-row', style: { justifyContent: 'center', marginTop: '18px' } }, level !== 'daily' ? h('button', { class: 'btn primary', text: 'Play again', onclick: () => play(level, n) }) : null, h('button', { class: 'btn', text: 'Home', onclick: home }))));
        }
        q();
      }
      home();
    }
  });
})();
