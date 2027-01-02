// TrimangeesOS Max 2.0 — part 2: Sky health (air quality, UV, golden hour), TriSerial (serial monitor + live plotter for
// ESP32 / Arduino / Raspberry Pi Pico), and the accent colour that follows your wallpaper.
(function () {
  const { h, esc, Settings, Bus, Notify, Apps } = Tri; const I = Icons;
  const me = () => Settings.user;
  const pad = n => String(n).padStart(2, '0');
  const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  // ================================================================== Sky health
  let AQ = null, aqAt = 0;
  async function loadAir(force) {
    if (!force && AQ && Date.now() - aqAt < 30 * 60e3) return AQ;
    const c = Settings.get('city') || {};
    try { AQ = await (await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${c.lat}&longitude=${c.lon}&hourly=us_aqi,pm2_5,pm10,uv_index&timezone=auto&forecast_days=2`)).json(); aqAt = Date.now(); Bus.emit('skyhealth'); } catch {}
    return AQ;
  }
  const AQI_CAT = v => v == null ? ['—', '#9aa4b8', 'No data'] : v <= 50 ? ['Good', '#3ccf91', 'Fresh air — a great time to be outside.'] : v <= 100 ? ['Moderate', '#f2c94c', 'OK for most people.'] : v <= 150 ? ['Unhealthy for some', '#ff9f43', 'If you have asthma, take it easy outside.'] : v <= 200 ? ['Unhealthy', '#ff5e57', 'Better to play indoors today.'] : v <= 300 ? ['Very unhealthy', '#a55eea', 'Stay indoors and keep windows closed.'] : ['Hazardous', '#8b1e3f', 'Stay indoors.'];
  const UV_CAT = v => v == null ? ['—', '#9aa4b8'] : v < 3 ? ['Low', '#3ccf91'] : v < 6 ? ['Moderate', '#f2c94c'] : v < 8 ? ['High', '#ff9f43'] : v < 11 ? ['Very high', '#ff5e57'] : ['Extreme', '#a55eea'];
  function hourIndex(times) { const now = new Date(); const k = `${dkey(now)}T${pad(now.getHours())}:00`; const i = (times || []).indexOf(k); return i < 0 ? 0 : i; }
  function snapshot() {
    const w = window.TriWeather && TriWeather.get(); const out = { aqi: null, pm25: null, uv: null, uvMax: null, uvMaxAt: null, golden: null, sunset: null, sunrise: null };
    if (AQ && AQ.hourly) { const H = AQ.hourly, i = hourIndex(H.time); out.aqi = H.us_aqi?.[i]; out.pm25 = H.pm2_5?.[i]; out.uv = H.uv_index?.[i];
      const today = dkey(); let mx = -1, at = null; (H.time || []).forEach((t, j) => { if (t.startsWith(today) && (H.uv_index?.[j] ?? -1) > mx) { mx = H.uv_index[j]; at = t; } }); out.uvMax = mx >= 0 ? mx : null; out.uvMaxAt = at; }
    if (w && w.daily && w.daily.sunset) { const ss = new Date(w.daily.sunset[0]); const sr = new Date(w.daily.sunrise[0]); out.sunset = ss; out.sunrise = sr; out.golden = new Date(ss.getTime() - 45 * 60e3); if (out.uvMax == null && w.daily.uv_index_max) out.uvMax = w.daily.uv_index_max[0]; }
    return out;
  }
  window.TriSkyHealth = { load: loadAir, snapshot, AQI_CAT, UV_CAT };
  // alerts: once a day each
  setInterval(async () => {
    if (!me() || document.getElementById('lock')) return; await loadAir();
    const s = snapshot(); const k = dkey(); const log = Settings.get('skyHealthLog') || {}; const mark = n => { log[n] = k; Settings.set('skyHealthLog', log); };
    const now = new Date();
    if (Settings.get('alertAir') !== false && s.aqi != null && s.aqi > 150 && log.air !== k) { mark('air'); const c = AQI_CAT(s.aqi); Notify.push({ app: 'Sky health', icon: Apps.icon('weather'), title: `😷 Air quality: ${c[0]} (AQI ${Math.round(s.aqi)})`, body: c[2], timeout: 12000 }); }
    if (Settings.get('alertUV') !== false && s.uvMax != null && s.uvMax >= 8 && log.uv !== k && now.getHours() >= 10 && now.getHours() < 15) { mark('uv'); Notify.push({ app: 'Sky health', icon: Apps.icon('weather'), title: `🧴 UV is ${UV_CAT(s.uvMax)[0].toLowerCase()} today (${Math.round(s.uvMax)})`, body: 'Wear a cap and sunscreen, drink water, and find shade around midday.', timeout: 12000 }); }
    if (Settings.get('alertGolden') !== false && s.golden && log.golden !== k && now >= s.golden && now < s.sunset) { mark('golden'); Notify.push({ app: 'Sky health', icon: Apps.icon('skyjournal'), title: '🌇 Golden hour is starting', body: `Sunset at ${hm(s.sunset)}. The light is perfect for sky photos right now!`, timeout: 15000, actions: [{ label: '📷 Sky Journal', primary: true, run: () => Apps.open('skyjournal') }] }); }
  }, 60e3);
  setTimeout(() => loadAir(), 4000);
  (window.TriWidgetsExtra = window.TriWidgetsExtra || []).push(async ({ closeFlyouts }) => {
    await loadAir(); const s = snapshot(); const a = AQI_CAT(s.aqi), u = UV_CAT(s.uvMax);
    return h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('settings', { page: 'skyhealth' }); } }, h('h4', { text: '🌿 Air, sun & UV' }),
      h('div', { class: 'sh-w' },
        h('div', {}, h('b', { style: { color: a[1] }, text: s.aqi != null ? Math.round(s.aqi) : '--' }), h('small', { text: 'AQI · ' + a[0] })),
        h('div', {}, h('b', { style: { color: u[1] }, text: s.uvMax != null ? Math.round(s.uvMax) : '--' }), h('small', { text: 'UV max · ' + u[0] })),
        h('div', {}, h('b', { text: s.golden ? hm(s.golden) : '--' }), h('small', { text: '🌇 golden hour' }))));
  });
  // a strip in the Weather app too
  const wapp = Apps.get('weather'); if (wapp && !wapp._sh) { const L = wapp.launch; wapp._sh = true; wapp.launch = function (win, args) { const r = L.call(this, win, args); setTimeout(async () => { await loadAir(); const s = snapshot(); const a = AQI_CAT(s.aqi), u = UV_CAT(s.uvMax); const strip = h('div', { class: 'sh-strip' },
    h('span', { html: `🌿 Air <b style="color:${a[1]}">${s.aqi != null ? Math.round(s.aqi) : '--'} · ${a[0]}</b>` }), h('span', { html: `☀️ UV now <b>${s.uv != null ? Math.round(s.uv) : '--'}</b>, max <b style="color:${u[1]}">${s.uvMax != null ? Math.round(s.uvMax) : '--'}</b>` }),
    h('span', { html: `🌅 ${s.sunrise ? hm(s.sunrise) : '--'} · 🌇 golden hour ${s.golden ? hm(s.golden) : '--'} · sunset ${s.sunset ? hm(s.sunset) : '--'}` })); win.body.prepend(strip); }, 600); return r; }; }

  // ================================================================== TriSerial
  Apps.register('serial', {
    name: 'TriSerial', keywords: 'serial monitor plotter arduino esp32 pico usb com port baud sensor robot robotics graph', width: 1100, height: 720, single: true,
    icon: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="srg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f3d3a"/><stop offset="1" stop-color="#11284a"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="10" fill="url(#srg)"/><path d="M9 30l7-9 6 6 7-12 6 8 4-4" fill="none" stroke="#4fd1a5" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="18" y="35" width="12" height="5" rx="1.5" fill="#9fb4d6"/><g fill="#11284a"><rect x="20" y="36.5" width="2" height="2"/><rect x="23" y="36.5" width="2" height="2"/><rect x="26" y="36.5" width="2" height="2"/></g></svg>`,
    launch(win) {
      const has = 'serial' in navigator;
      let port = null, reader = null, keep = false, demoIv = null, buf = '', lines = [], paused = false, tab = 'monitor', ts = Settings.get('serialTs') !== false;
      const SER = {}; const COLS = ['#4fd1a5', '#5ab0ff', '#ffb15a', '#ff7aa8', '#b48cff', '#f2c94c']; const MAXP = 400;
      const baud = h('select', { class: 'input', style: { width: '110px' } }, [9600, 19200, 38400, 57600, 115200, 230400, 921600].map(b => h('option', { value: b, text: b + ' baud', selected: b === (Settings.get('serialBaud') || 115200) })));
      const status = h('span', { class: 'sr-status', text: has ? 'Not connected' : 'This computer can\'t open serial ports here — try Demo' });
      const btnC = h('button', { class: 'btn primary', text: '🔌 Connect', disabled: !has, onclick: () => port ? disconnect() : connect() });
      const btnD = h('button', { class: 'btn', text: '🧪 Demo sensor', title: 'Pretend a weather-station board is sending data, to try the plotter', onclick: () => demoIv ? stopDemo() : demo() });
      const tabs = h('div', { class: 'sr-tabs' });
      const mon = h('div', { class: 'sr-mon' }), plot = h('canvas', { class: 'sr-plot' }), legend = h('div', { class: 'hub-legend' });
      const plotWrap = h('div', { class: 'sr-plotwrap' }, plot, legend);
      const send = h('input', { class: 'input', placeholder: 'Type a message to send to the board, then press Enter', style: { flex: 1 } });
      const eol = h('select', { class: 'input', style: { width: '120px' } }, [['\n', 'Newline'], ['\r\n', 'CR + LF'], ['', 'No line end']].map(([v, l]) => h('option', { value: v, text: l })));
      send.onkeydown = async e => { if (e.key !== 'Enter' || !send.value) return; const t = send.value + eol.value; add('» ' + send.value, 'out'); send.value = ''; if (port && port.writable) { const w = port.writable.getWriter(); await w.write(new TextEncoder().encode(t)); w.releaseLock(); } };
      const help = h('div', { class: 'sr-help' }, h('b', { text: 'How to use TriSerial' }), h('ol', {}, ...['Plug your ESP32, Arduino or Pico into USB.', 'Pick the same baud rate as Serial.begin(…) in your code (often 115200).', 'Click Connect and choose the board\'s port.', 'Print numbers like  temp:24.5 hum:61  or  24.5,61  and the Plotter draws them live.'].map(t => h('li', { text: t }))));
      win.body.append(h('div', { class: 'sr-root' },
        h('div', { class: 'toolbar sr-bar' }, btnC, baud, btnD, status, h('span', { style: { flex: 1 } }),
          h('label', { class: 'sr-chk' }, h('input', { type: 'checkbox', checked: ts, onchange: e => { ts = e.target.checked; Settings.set('serialTs', ts); } }), 'Time'),
          h('button', { class: 'btn', text: '⏸ Pause', onclick: e => { paused = !paused; e.target.textContent = paused ? '▶ Resume' : '⏸ Pause'; } }),
          h('button', { class: 'btn', text: '🧹 Clear', onclick: () => { lines = []; mon.innerHTML = ''; for (const k in SER) delete SER[k]; drawPlot(); } }),
          h('button', { class: 'btn', text: '💾 Save log', onclick: saveLog })),
        tabs, h('div', { class: 'sr-body' }, mon, plotWrap, help), h('div', { class: 'sr-send' }, send, eol)));
      const drawTabs = () => { tabs.innerHTML = ''; [['monitor', '📟 Monitor'], ['plot', '📈 Plotter']].forEach(([k, l]) => tabs.append(h('button', { class: 'hub-chip' + (tab === k ? ' on' : ''), text: l, onclick: () => { tab = k; drawTabs(); } }))); mon.style.display = tab === 'monitor' ? '' : 'none'; plotWrap.style.display = tab === 'plot' ? '' : 'none'; help.style.display = lines.length ? 'none' : ''; if (tab === 'plot') drawPlot(); };
      drawTabs();
      function add(text, cls) {
        const t = new Date(); lines.push({ t, text }); if (lines.length > 5000) lines.shift(); help.style.display = 'none';
        if (cls !== 'sys' && cls !== 'out') parse(text);
        if (paused) return;
        mon.append(h('div', { class: 'sr-line ' + (cls || '') }, ts ? h('span', { class: 'sr-ts', text: t.toLocaleTimeString([], { hour12: false }) + '.' + String(t.getMilliseconds()).padStart(3, '0') }) : null, h('span', { text })));
        while (mon.childNodes.length > 800) mon.firstChild.remove();
        mon.scrollTop = mon.scrollHeight;
      }
      function parse(text) {
        let found = false; const named = [...text.matchAll(/([A-Za-z_][\w]*)\s*[:=]\s*(-?\d+(?:\.\d+)?)/g)];
        if (named.length) named.forEach(m => { push(m[1], +m[2]); found = true; });
        else if (/^[\s\d.,;\t+-]+$/.test(text)) { const nums = text.split(/[,\s\t;]+/).filter(x => /^-?\d+(\.\d+)?$/.test(x)); nums.forEach((n, i) => { push('value' + (i + 1), +n); found = true; }); }
        if (found && tab === 'plot') schedule();
      }
      function push(k, v) { const s = SER[k] = SER[k] || []; s.push(v); if (s.length > MAXP) s.shift(); }
      let pend = 0; const schedule = () => { if (!pend) pend = requestAnimationFrame(() => { pend = 0; drawPlot(); }); };
      function drawPlot() {
        const keys = Object.keys(SER); const W = plot.clientWidth || 900, H = plot.clientHeight || 420, d = devicePixelRatio || 1; plot.width = W * d; plot.height = H * d; const x = plot.getContext('2d'); x.scale(d, d);
        x.clearRect(0, 0, W, H); if (!keys.length) { x.fillStyle = 'rgba(150,160,180,.8)'; x.font = '14px Segoe UI'; x.fillText('Waiting for numbers… (try Demo sensor)', 20, 30); legend.innerHTML = ''; return; }
        // each value gets its own lane with its own scale, so 916 hPa and 27 °C are both easy to read
        const L = 56, R = 12, gapY = 10; const laneH = (H - gapY * (keys.length - 1)) / keys.length; x.font = '11px Segoe UI';
        keys.forEach((k, i) => {
          const s = SER[k], c = COLS[i % COLS.length]; let lo = Math.min(...s), hi = Math.max(...s); if (hi - lo < 1e-6) { hi += 1; lo -= 1; } const pv = (hi - lo) * .12; lo -= pv; hi += pv;
          const top = i * (laneH + gapY), yy = v => top + 6 + (laneH - 12) * (1 - (v - lo) / (hi - lo));
          x.fillStyle = 'rgba(255,255,255,.025)'; x.fillRect(L, top, W - L - R, laneH);
          for (let g = 0; g <= 2; g++) { const v = lo + (hi - lo) * g / 2, y = yy(v); x.strokeStyle = 'rgba(128,128,128,.16)'; x.beginPath(); x.moveTo(L, y); x.lineTo(W - R, y); x.stroke(); x.fillStyle = 'rgba(150,160,180,.85)'; x.fillText(v.toFixed(hi - lo < 10 ? 1 : 0), 6, y + 4); }
          x.fillStyle = c; x.font = '600 12px Segoe UI'; x.fillText(k + '  ' + s[s.length - 1], L + 8, top + 16); x.font = '11px Segoe UI';
          x.strokeStyle = c; x.lineWidth = 2; x.beginPath(); s.forEach((v, j) => { const px = L + (W - L - R) * (j + MAXP - s.length) / (MAXP - 1); j ? x.lineTo(px, yy(v)) : x.moveTo(px, yy(v)); }); x.stroke();
        });
        legend.innerHTML = ''; keys.forEach((k, i) => { const s = SER[k]; legend.append(h('span', { html: `<i style="background:${COLS[i % COLS.length]}"></i>${esc(k)} <b>${s[s.length - 1]}</b> <small class="muted">min ${Math.min(...s).toFixed(1)} · max ${Math.max(...s).toFixed(1)}</small>` })); });
      }
      async function connect() {
        try { port = await navigator.serial.requestPort(); await port.open({ baudRate: +baud.value }); Settings.set('serialBaud', +baud.value); }
        catch (e) { port = null; if (e.name !== 'NotFoundError') status.textContent = 'Could not open: ' + e.message; return; }
        status.textContent = '🟢 Connected at ' + baud.value + ' baud'; btnC.textContent = '⏏ Disconnect'; keep = true; stopDemo();
        const dec = new TextDecoder();
        while (port && port.readable && keep) {
          reader = port.readable.getReader();
          try { for (;;) { const { value, done } = await reader.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.search(/\r?\n/)) >= 0) { const line = buf.slice(0, i); buf = buf.slice(buf[i] === '\r' ? i + 2 : i + 1); add(line); } } }
          catch (e) { add('⚠️ ' + e.message, 'err'); break; } finally { try { reader.releaseLock(); } catch {} }
        }
      }
      async function disconnect() { keep = false; try { await reader?.cancel(); } catch {} try { await port?.close(); } catch {} port = null; status.textContent = 'Not connected'; btnC.textContent = '🔌 Connect'; }
      function demo() {
        let t = 0; status.textContent = '🧪 Demo: pretend weather-station board'; btnD.textContent = '⏹ Stop demo';
        add('TriStation demo board v1 — sending temp, hum and pressure every 0.2 s', 'sys');
        demoIv = setInterval(() => { t++; const temp = 26 + Math.sin(t / 40) * 2 + (Math.random() - .5) * .3, hum = 62 - Math.sin(t / 40) * 6 + (Math.random() - .5), pres = 916.5 + Math.sin(t / 120) * .8; add(`temp:${temp.toFixed(2)} hum:${hum.toFixed(1)} pressure:${pres.toFixed(1)}`); }, 200);
      }
      function stopDemo() { if (demoIv) { clearInterval(demoIv); demoIv = null; btnD.textContent = '🧪 Demo sensor'; if (!port) status.textContent = has ? 'Not connected' : 'Demo stopped'; } }
      async function saveLog() {
        if (!lines.length) return; const p = `/Users/${me()}/Documents/Serial log ${dkey()} ${pad(new Date().getHours())}-${pad(new Date().getMinutes())}.txt`;
        await API.write(p, lines.map(l => l.t.toLocaleTimeString([], { hour12: false }) + '  ' + l.text).join('\n')); Bus.emit('fs:changed');
        Notify.push({ app: 'TriSerial', icon: Apps.icon('serial'), title: 'Log saved', body: p.replace(`/Users/${me()}/`, ''), actions: [{ label: 'Open', primary: true, run: () => Tri.openFile(p) }, { label: '📤 Share', run: () => window.TriShare && TriShare({ title: 'Serial log', path: p, from: 'serial' }) }] });
      }
      addEventListener('resize', () => tab === 'plot' && schedule());
      win.onclose = () => { stopDemo(); disconnect(); };
    }
  });

  // ================================================================== accent colour from the wallpaper
  function toHsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let hh = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh /= 6; } return [hh, s, l]; }
  function hslHex(hh, s, l) { const f = n => { const k = (n + hh * 12) % 12, a = s * Math.min(l, 1 - l); const c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
  function pickFrom(cols) { let best = null, score = -1; for (const [r, g, b, w = 1] of cols) { const [hh, s, l] = toHsl(r, g, b); const sc = s * (1 - Math.abs(l - .55) * 1.4) * w; if (sc > score) { score = sc; best = [hh, s, l]; } } if (!best) return null; return hslHex(best[0], Math.max(.6, Math.min(.9, best[1])), Math.max(.55, Math.min(.64, best[2]))); }
  async function accentFromWallpaper() {
    if (!Settings.get('accentAuto')) return; const wp = document.getElementById('wallpaper'); if (!wp) return;
    const bgi = getComputedStyle(wp).backgroundImage || ''; let hex = null;
    const url = (bgi.match(/url\("?([^")]+)"?\)/) || [])[1];
    if (url) { try { const img = new Image(); img.crossOrigin = 'anonymous'; img.src = url; await img.decode(); const c = document.createElement('canvas'); c.width = 48; c.height = 27; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 48, 27); const d = x.getImageData(0, 0, 48, 27).data; const cols = []; for (let i = 0; i < d.length; i += 16) cols.push([d[i], d[i + 1], d[i + 2]]); hex = pickFrom(cols); } catch {} }
    if (!hex) { const cols = []; for (const m of bgi.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)) cols.push([+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]]); hex = pickFrom(cols); }
    if (hex && hex !== Settings.get('accent')) Settings.set('accent', hex);
  }
  window.TriAccentAuto = accentFromWallpaper;
  Bus.on('setting:wallpaper', () => setTimeout(accentFromWallpaper, 400));
  Bus.on('setting:accentAuto', v => v && accentFromWallpaper());
  Bus.on('signedin', () => setTimeout(accentFromWallpaper, 1500));

  // ================================================================== Settings pages
  const P = window.TriSettingsPages = window.TriSettingsPages || [];
  P.push(['skyhealth', 'Air, UV & golden hour', I.U.sun || I.U.sparkle, async ({ main, title, row, toggle }) => {
    title('Air, UV & golden hour');
    main.append(h('div', { class: 'muted', style: { marginBottom: '14px', maxWidth: '680px', lineHeight: 1.5 }, text: 'Air quality and UV come from Open-Meteo for ' + ((Settings.get('city') || {}).name || 'your city') + '. Golden hour is the soft light before sunset, which is great for sky photos.' }));
    await loadAir(true); const s = snapshot(); const a = AQI_CAT(s.aqi), u = UV_CAT(s.uvMax);
    main.append(h('div', { class: 'sh-big' },
      h('div', { class: 'sh-tile', style: { '--c': a[1] } }, h('small', { text: 'Air quality (US AQI)' }), h('b', { text: s.aqi != null ? Math.round(s.aqi) : '--' }), h('span', { text: a[0] }), h('small', { class: 'muted', text: a[2] + (s.pm25 != null ? ` PM2.5: ${Math.round(s.pm25)} µg/m³.` : '') })),
      h('div', { class: 'sh-tile', style: { '--c': u[1] } }, h('small', { text: 'UV index today (max)' }), h('b', { text: s.uvMax != null ? Math.round(s.uvMax) : '--' }), h('span', { text: u[0] }), h('small', { class: 'muted', text: (s.uvMaxAt ? 'Strongest at about ' + hm(new Date(s.uvMaxAt)) + '. ' : '') + (s.uvMax >= 6 ? 'Cap, sunscreen and shade at midday.' : 'No special care needed.') })),
      h('div', { class: 'sh-tile', style: { '--c': '#ffb15a' } }, h('small', { text: 'Golden hour' }), h('b', { text: s.golden ? hm(s.golden) : '--' }), h('span', { text: s.sunset ? 'Sunset ' + hm(s.sunset) : '' }), h('small', { class: 'muted', text: s.sunrise ? 'Sunrise was ' + hm(s.sunrise) : '' }))));
    main.append(row(I.U.bell || I.U.sparkle, 'Warn me about bad air', 'When the AQI is over 150', toggle(Settings.get('alertAir') !== false, v => Settings.set('alertAir', v))),
      row(I.U.bell || I.U.sparkle, 'Warn me about strong UV', 'Late morning, when the UV will reach 8 or more', toggle(Settings.get('alertUV') !== false, v => Settings.set('alertUV', v))),
      row(I.U.bell || I.U.sparkle, 'Tell me when golden hour starts', 'About 45 minutes before sunset, with a button for Sky Journal', toggle(Settings.get('alertGolden') !== false, v => Settings.set('alertGolden', v))));
  }]);
  P.push(['looks20', 'Accent & live wallpapers', I.U.palette || I.U.sparkle, ({ main, title, row, toggle }) => {
    title('Accent & live wallpapers');
    main.append(row(I.U.palette || I.U.sparkle, 'Accent colour follows the wallpaper', 'Buttons, highlights and the taskbar dot take a colour from your wallpaper', toggle(!!Settings.get('accentAuto'), v => Settings.set('accentAuto', v))));
    main.append(h('div', { class: 'sec-title', style: { margin: '18px 0 8px' }, text: 'Live wallpapers' }), h('div', { class: 'muted small', style: { marginBottom: '10px' }, text: 'They pause when a window is maximised, so games and apps stay fast.' }));
    const g = h('div', { class: 'lw-grid' });
    [['live:weather', 'Live weather', 'NEW'], ['live:aurora', 'Aurora', ''], ['live:snow', 'Snowfall', 'NEW'], ['live:rain', 'Rain on Glass', ''], ['live:storm', 'Distant Storm', ''], ['live:fluid', 'Fluid', '']].forEach(([k, n, tag]) => { const W = (window.TriWalls || {})[k]; if (!W) return;
      g.append(h('button', { class: 'lw-t' + (Settings.get('wallpaper') === k ? ' on' : ''), style: { background: W.css }, onclick: e => { Settings.set('wallpaper', k); main.querySelectorAll('.lw-t').forEach(x => x.classList.remove('on')); e.currentTarget.classList.add('on'); } }, h('span', { text: n }), tag ? h('i', { text: tag }) : null)); });
    main.append(g);
  }]);
})();
