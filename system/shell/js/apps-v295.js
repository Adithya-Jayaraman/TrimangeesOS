// TrimangeesOS Max 2.9.5 — weather and sky.
//  • TriStorm: storm-spotter data from Open-Meteo (CAPE, freezing level, upper-air profile) plus indices worked out here
//    (lifted index, K-index, Total Totals, 0–6 km wind shear), a storm score, hail chance and the next storm window.
//  • Trimangees Weather: Forecast · Storm · Sky profile (sounding) · Radar (RainViewer loop) · Rain in the next 2 hours.
//  • Storm and rain alerts, Sky ID ("what's above me"), The Cloud Book reader, StormWatch (live dashboard + storm log),
//    and new widgets for the Win+W board.
(function () {
  const { $, h, esc, fmtSize, baseName, Settings, Bus, Notify, Apps, confirmBox, dialog, promptBox } = Tri;
  const I = Icons; const me = () => Settings.user;
  const api = (u, b) => b === undefined ? fetch(u, { cache: 'no-store' }).then(r => r.json()) : fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
  const ti = window.TriTileIcon || ((a, b, g) => `<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="11" fill="${a}"/><text x="24" y="33" font-size="24" text-anchor="middle">${g}</text></svg>`);
  const city = () => Settings.get('city') || { lat: 12.9698, lon: 77.75, name: 'Whitefield' };
  const hhmm = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const css = h('style', { text: `
  .tw-tabs { display: flex; gap: 4px; padding: 8px 14px 0; background: rgba(0,0,0,.25); flex: none; }
  .tw-tabs button { border: 0; background: none; color: rgba(255,255,255,.75); font: inherit; font-size: 13px; padding: 8px 14px; border-radius: 8px 8px 0 0; }
  .tw-tabs button:hover { background: rgba(255,255,255,.08); } .tw-tabs button.on { background: rgba(255,255,255,.14); color: #fff; font-weight: 600; }
  .tw-root { flex: 1; display: flex; flex-direction: column; min-height: 0; background: linear-gradient(170deg, #1d3c7a 0%, #151a2c 62%); color: #fff; }
  .tw-pane { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: auto; }
  .tw-pad { padding: 20px 26px; }
  .tw-card { background: rgba(0,0,0,.24); border-radius: 12px; padding: 14px 16px; }
  .tw-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .tw-stat .k { font-size: 11.5px; opacity: .7; } .tw-stat .v { font-size: 22px; font-weight: 600; margin-top: 2px; } .tw-stat .d { font-size: 11.5px; opacity: .75; margin-top: 2px; line-height: 1.35; }
  .tw-score { display: flex; gap: 20px; align-items: center; }
  .tw-gauge { width: 130px; height: 130px; flex: none; }
  .tw-level { font-size: 24px; font-weight: 700; } .tw-muted { opacity: .72; font-size: 12.5px; line-height: 1.5; }
  .tw-hours { display: flex; gap: 3px; align-items: flex-end; height: 90px; margin-top: 8px; }
  .tw-hours > div { flex: 1; border-radius: 3px 3px 0 0; min-height: 2px; position: relative; cursor: default; }
  .tw-hours > div.sel { outline: 2px solid #fff; }
  .tw-axis { display: flex; justify-content: space-between; font-size: 10.5px; opacity: .6; margin-top: 4px; }
  .tw-h { font-size: 14px; margin: 18px 0 8px; font-weight: 600; } .tw-h:first-child { margin-top: 0; }
  .tw-pill { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 11.5px; font-weight: 600; margin-right: 6px; }
  .tw-radar { flex: 1; min-height: 300px; position: relative; } .tw-radar .leaflet-container { background: #0d1324; }
  .tw-rbar { display: flex; gap: 8px; align-items: center; padding: 8px 14px; background: rgba(0,0,0,.35); font-size: 12.5px; flex: none; }
  .tw-rbar input[type=range] { flex: 1; }
  .tw-now { display: flex; gap: 4px; align-items: flex-end; height: 120px; } .tw-now > div { flex: 1; background: #4aa3ff; border-radius: 4px 4px 0 0; min-height: 2px; }
  .sky-id { flex: 1; display: flex; min-height: 0; } .sky-id .q { width: 360px; flex: none; overflow: auto; padding: 16px; border-right: 1px solid var(--border); display: flex; flex-direction: column; gap: 9px; }
  .sky-id .q label { font-size: 12px; color: var(--text-2); display: flex; flex-direction: column; gap: 4px; }
  .sky-id .r { flex: 1; overflow: auto; padding: 18px 22px; } .sky-id .res { border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; }
  .sky-id .res .bar { height: 6px; border-radius: 3px; background: var(--panel-3); margin: 6px 0; overflow: hidden; } .sky-id .res .bar i { display: block; height: 100%; background: var(--accent); }
  .cb-root { flex: 1; display: flex; min-height: 0; } .cb-toc { width: 260px; flex: none; overflow: auto; border-right: 1px solid var(--border); padding: 10px 6px; font-size: 12.5px; }
  .cb-toc a { display: block; padding: 5px 10px; border-radius: 6px; color: inherit; text-decoration: none; cursor: default; } .cb-toc a:hover { background: var(--hover); } .cb-toc a.l2 { padding-left: 22px; opacity: .85; } .cb-toc a.on { background: var(--active); font-weight: 600; }
  .cb-page { flex: 1; overflow: auto; } .cb-page .txt { max-width: 760px; margin: 0 auto; padding: 30px 40px 80px; line-height: 1.7; font-family: Georgia, 'Noto Serif', serif; }
  .cb-page .txt img { max-width: 100%; border-radius: 6px; } .cb-page .txt table { border-collapse: collapse; } .cb-page .txt td, .cb-page .txt th { border: 1px solid var(--border); padding: 4px 8px; }
  .cb-page.sepia { background: #f4ecd8; color: #3b2f1e; } .cb-page.light { background: #fbfbf8; color: #1d1d1d; }
  .cb-page mark { background: #ffe27a; color: #222; }
  .sw-root { flex: 1; display: flex; min-height: 0; } .sw-nav { width: 170px; flex: none; border-right: 1px solid var(--border); padding: 10px 8px; display: flex; flex-direction: column; gap: 2px; }
  .sw-nav button { border: 0; background: none; color: inherit; font: inherit; font-size: 13px; padding: 8px 10px; border-radius: 6px; text-align: left; } .sw-nav button.on { background: var(--active); font-weight: 600; } .sw-nav button:hover { background: var(--hover); }
  .sw-main { flex: 1; overflow: auto; padding: 18px 22px; }
  .sw-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .sw-tile { border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; } .sw-tile .k { font-size: 11.5px; color: var(--text-2); } .sw-tile .v { font-size: 22px; font-weight: 600; } .sw-tile .d { font-size: 11.5px; color: var(--text-2); }
  .sw-log { display: flex; flex-direction: column; gap: 8px; } .sw-ev { border: 1px solid var(--border); border-radius: 10px; padding: 10px 14px; display: flex; gap: 12px; align-items: flex-start; }
  .sw-ev .ic { font-size: 26px; } .sw-ev .grow { flex: 1; min-width: 0; } .sw-ev img { width: 74px; height: 56px; object-fit: cover; border-radius: 6px; }
  .sw-form { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; } .sw-form label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--text-2); } .sw-form .wide { grid-column: 1 / -1; }
  .widget .tw-mini { display: flex; gap: 2px; align-items: flex-end; height: 38px; margin-top: 8px; } .widget .tw-mini > i { flex: 1; background: #4aa3ff; border-radius: 2px 2px 0 0; min-height: 2px; }
  ` }); document.head.append(css);

  // ============================================================ storm science
  const Rd = 287.04, Cp = 1005.7, Lv = 2.501e6, EPS = 0.622;
  const esat = T => 6.112 * Math.exp(17.67 * T / (T + 243.5));                    // hPa, T in °C
  const mixr = (T, p) => { const e = esat(T); return EPS * e / (p - e); };        // kg/kg (saturated at T)
  function lcl(T, Td, p) {                                                      // Bolton (1980)
    const TK = T + 273.15, TdK = Td + 273.15;
    const TL = 1 / (1 / (TdK - 56) + Math.log(TK / TdK) / 800) + 56;
    return { T: TL - 273.15, p: p * Math.pow(TL / TK, Cp / Rd) };
  }
  function moistStep(T, p, dp) {                                                // pseudo-adiabatic lapse, dT for a pressure step dp (hPa)
    const TK = T + 273.15, rs = mixr(T, p);
    const dTdp = (Rd * TK + Lv * rs) / (p * (Cp + (Lv * Lv * rs * EPS) / (Rd * TK * TK)));
    return T + dTdp * dp;
  }
  // the temperature a surface parcel reaches at each pressure level
  function parcel(T0, Td0, p0, levels) {
    const L = lcl(T0, Td0, p0); const out = {};
    let T = L.T, p = L.p;
    const sorted = [...levels].sort((a, b) => b - a);
    for (const lv of sorted) {
      if (lv >= L.p) { out[lv] = (T0 + 273.15) * Math.pow(lv / p0, Rd / Cp) - 273.15; continue; }   // dry adiabat below the cloud base
      while (p - lv > 0.01) { const dp = -Math.min(5, p - lv); T = moistStep(T, p, dp); p += dp; }
      out[lv] = T;
    }
    return { lcl: L, at: out };
  }
  const uv = (spd, dir) => [-spd * Math.sin(dir * Math.PI / 180), -spd * Math.cos(dir * Math.PI / 180)];
  const LEVELS = [1000, 925, 850, 700, 600, 500, 400, 300, 250, 200];

  // added to the older TriStorm (check, upcoming, reset — used by TriHub and the first storm alerts), never replacing it
  const TriStorm = window.TriStorm = Object.assign(window.TriStorm || {}, {
    data: null, at: 0, loading: null,
    url() {
      const c = city();
      const pl = []; for (const p of LEVELS) pl.push(`temperature_${p}hPa`, `dew_point_${p}hPa`, `wind_speed_${p}hPa`, `wind_direction_${p}hPa`, `geopotential_height_${p}hPa`);
      const hourly = ['temperature_2m', 'dew_point_2m', 'relative_humidity_2m', 'surface_pressure', 'pressure_msl', 'precipitation', 'precipitation_probability', 'weather_code', 'cape', 'freezing_level_height',
        'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m', 'cloud_cover', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high', 'visibility', 'is_day', ...pl];
      return `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&hourly=${hourly.join(',')}&minutely_15=precipitation&forecast_minutely_15=8&past_hours=6&forecast_days=3&timezone=auto&wind_speed_unit=kmh`;
    },
    async load(force) {
      if (!force && this.data && Date.now() - this.at < 20 * 60e3 && this.data.city === city().name) return this.data;
      if (this.loading) return this.loading;
      const cache = () => `/Users/${me()}/.tri/storm-cache.json`;
      this.loading = (async () => {
        try {
          const j = await (await fetch(this.url())).json(); if (!j.hourly) throw new Error(j.reason || 'No data');
          j.city = city().name; j.saved = Date.now(); this.data = j; this.at = Date.now();
          if (me()) API.writeJSON(cache(), j).catch(() => {});
        } catch (e) {
          if (!this.data && me()) { const c = await API.readJSON(cache(), null).catch(() => null); if (c && c.city === city().name) { this.data = { ...c, offline: c.saved }; this.at = Date.now() - 15 * 60e3; } }
        }
        this.loading = null; if (this.data) Bus.emit('storm', this.data); return this.data;
      })();
      return this.loading;
    },
    nowIndex(d = this.data) { const t = Date.now(); let i = d.hourly.time.findIndex(x => new Date(x).getTime() > t - 3600e3); return i < 0 ? 0 : i; },
    // everything a storm spotter wants for one hour
    hour(i, d = this.data) {
      const H = d.hourly, g = k => H[k] ? H[k][i] : null;
      const ps = g('surface_pressure') || 1000, T = g('temperature_2m'), Td = g('dew_point_2m');
      const levels = LEVELS.filter(p => p < ps - 5 && g(`temperature_${p}hPa`) != null);
      const prof = levels.map(p => ({ p, T: g(`temperature_${p}hPa`), Td: g(`dew_point_${p}hPa`), ws: g(`wind_speed_${p}hPa`), wd: g(`wind_direction_${p}hPa`), z: g(`geopotential_height_${p}hPa`) }));
      let LI = null, K = null, TT = null, shear = null, par = null;
      if (T != null && Td != null && prof.length) {
        par = parcel(T, Td, ps, levels);
        const p500 = prof.find(x => x.p === 500); if (p500) LI = +(p500.T - par.at[500]).toFixed(1);
        const a = p => prof.find(x => x.p === p);
        if (a(850) && a(700) && a(500)) { K = Math.round((a(850).T - a(500).T) + a(850).Td - (a(700).T - a(700).Td)); TT = Math.round(a(850).T + a(850).Td - 2 * a(500).T); }
        if (a(500) && g('wind_speed_10m') != null) { const [u1, v1] = uv(g('wind_speed_10m'), g('wind_direction_10m')), [u2, v2] = uv(a(500).ws, a(500).wd); shear = Math.round(Math.hypot(u2 - u1, v2 - v1) / 3.6); }   // m/s
      }
      const cape = g('cape') || 0, pp = g('precipitation_probability') || 0, fz = g('freezing_level_height');
      let score = clamp(cape / 30, 0, 45) + (LI != null ? clamp(-LI * 5, 0, 20) : 0) + (K != null ? clamp(K - 20, 0, 15) : 0) + clamp(pp / 5, 0, 20) + (shear != null && cape > 500 ? clamp((shear - 8) * 1.2, 0, 10) : 0);
      if (cape < 100 && pp < 30) score = Math.min(score, 20);
      score = Math.round(clamp(score, 0, 100));
      const level = score >= 80 ? ['Strong storms possible', '#ff4d6d'] : score >= 65 ? ['Thunderstorms likely', '#ff8a3d'] : score >= 45 ? ['Thunderstorms possible', '#ffc53d'] : score >= 25 ? ['Showers possible', '#4aa3ff'] : ['Calm', '#46a758'];
      let hail = null;
      if (cape >= 2500 && (shear || 0) >= 15 && score >= 65) hail = 'Large hail possible';
      else if (cape >= 1500 && fz != null && fz < 5000 && score >= 60) hail = 'Hail possible';
      else if (cape >= 1000 && fz != null && fz < 4300 && score >= 50) hail = 'Small hail possible';
      return { i, time: H.time[i], T, Td, ps, cape, cin: null, LI, K, TT, shear, fz, pp, precip: g('precipitation'), gust: g('wind_gusts_10m'), wind: g('wind_speed_10m'), wdir: g('wind_direction_10m'),
        low: g('cloud_cover_low'), mid: g('cloud_cover_mid'), high: g('cloud_cover_high'), cover: g('cloud_cover'), vis: g('visibility'), code: g('weather_code'), day: g('is_day'), pmsl: g('pressure_msl'), rh: g('relative_humidity_2m'),
        score, level: level[0], color: level[1], hail, prof, parcel: par };
    },
    // the next run of hours with a real chance of thunderstorms
    window(d = this.data, from = this.nowIndex(d), span = 24, min = 45) {
      let s = -1, e = -1, peak = null;
      for (let i = from; i < Math.min(d.hourly.time.length, from + span); i++) { const x = this.hour(i, d); if (x.score >= min) { if (s < 0) s = i; e = i; if (!peak || x.score > peak.score) peak = x; } else if (s >= 0) break; }
      return s < 0 ? null : { start: d.hourly.time[s], end: d.hourly.time[e], peak, startI: s, endI: e };
    },
    rainSoon(d = this.data) {
      const m = d.minutely_15; if (!m || !m.precipitation) return null;
      const now = Date.now(); const idx = m.time.map((t, i) => [new Date(t).getTime(), i]).filter(([t]) => t >= now - 15 * 60e3);
      const vals = idx.map(([t, i]) => ({ t, mm: m.precipitation[i] || 0 }));
      const first = vals.find(v => v.mm >= 0.2);
      return { vals, first, raining: vals[0] && vals[0].mm >= 0.2 };
    }
  });

  // ============================================================ drawing helpers
  function gauge(score, color) {
    const a = Math.PI * (0.75 + 1.5 * score / 100), r = 52, cx = 65, cy = 68;
    const arc = (a0, a1) => `M${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)}`;
    return `<svg class="tw-gauge" viewBox="0 0 130 130"><path d="${arc(Math.PI * .75, Math.PI * 2.25)}" stroke="rgba(255,255,255,.15)" stroke-width="12" fill="none" stroke-linecap="round"/>
      <path d="${arc(Math.PI * .75, Math.max(Math.PI * .76, a))}" stroke="${color}" stroke-width="12" fill="none" stroke-linecap="round"/>
      <text x="65" y="74" text-anchor="middle" font-size="30" font-weight="700" fill="#fff">${score}</text><text x="65" y="94" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.7)">storm score</text></svg>`;
  }
  // a sounding: temperature (red), dew point (green), a rising surface parcel (dashed), on a skewed log-pressure chart
  function sounding(x) {
    const W = 560, H = 420, pad = 40, pTop = 200, pBot = Math.min(1000, Math.ceil(x.ps / 50) * 50 + 20);
    const Y = p => pad + (Math.log(p) - Math.log(pTop)) / (Math.log(pBot) - Math.log(pTop)) * (H - 2 * pad);
    const skew = 0.9; const X = (T, p) => pad + (T + 40) / 90 * (W - 2 * pad) + (H - pad - Y(p)) * skew;
    let s = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;background:rgba(0,0,0,.22);border-radius:12px"><defs><clipPath id="sclip"><rect x="${pad}" y="${pad}" width="${W - 2 * pad}" height="${H - 2 * pad}"/></clipPath></defs><g clip-path="url(#sclip)">`;
    for (let T = -100; T <= 50; T += 10) s += `<line x1="${X(T, pBot)}" y1="${Y(pBot)}" x2="${X(T, pTop)}" y2="${Y(pTop)}" stroke="${T === 0 ? 'rgba(120,200,255,.55)' : 'rgba(255,255,255,.08)'}" stroke-width="${T === 0 ? 1.5 : 1}"/>`;
    for (const p of [1000, 900, 850, 700, 600, 500, 400, 300, 250, 200]) if (p <= pBot) s += `<line x1="${pad}" y1="${Y(p)}" x2="${W - pad}" y2="${Y(p)}" stroke="rgba(255,255,255,.1)"/>`;
    const pts = k => x.prof.map(l => `${X(l[k], l.p)},${Y(l.p)}`);
    const surfT = `${X(x.T, x.ps)},${Y(x.ps)}`, surfD = `${X(x.Td, x.ps)},${Y(x.ps)}`;
    if (x.parcel) { const par = [[x.T, x.ps], [x.parcel.lcl.T, x.parcel.lcl.p], ...Object.entries(x.parcel.at).map(([p, T]) => [T, +p]).filter(([, p]) => p < x.parcel.lcl.p)].sort((a, b) => b[1] - a[1]);
      // shade where the parcel is warmer than the air around it (CAPE)
      s += `<polyline points="${par.map(([T, p]) => `${X(T, p)},${Y(p)}`).join(' ')}" fill="none" stroke="#ffd166" stroke-width="2" stroke-dasharray="6 4"/>`;
      s += `<circle cx="${X(x.parcel.lcl.T, x.parcel.lcl.p)}" cy="${Y(x.parcel.lcl.p)}" r="4" fill="#ffd166"/>`; }
    s += `<polyline points="${[surfD, ...pts('Td')].join(' ')}" fill="none" stroke="#46d39a" stroke-width="2.6"/>`;
    s += `<polyline points="${[surfT, ...pts('T')].join(' ')}" fill="none" stroke="#ff6b6b" stroke-width="2.6"/></g>`;
    for (const p of [1000, 850, 700, 500, 300, 200]) if (p <= pBot) s += `<text x="${pad - 6}" y="${Y(p) + 4}" text-anchor="end" font-size="10" fill="rgba(255,255,255,.6)">${p}</text>`;
    for (const l of x.prof) if (l.ws != null) s += `<text x="${W - pad + 4}" y="${Y(l.p) + 4}" font-size="9.5" fill="rgba(255,255,255,.55)">${Math.round(l.ws)} km/h</text>`;
    if (x.parcel) s += `<text x="${X(x.parcel.lcl.T, x.parcel.lcl.p) + 8}" y="${Y(x.parcel.lcl.p) + 4}" font-size="10.5" fill="#ffd166">cloud base ~${Math.round(x.parcel.lcl.p)} hPa</text>`;
    s += `<text x="${pad}" y="${H - 12}" font-size="10.5" fill="rgba(255,255,255,.65)">hPa ↕ · lines lean right: skewed temperature · blue line = 0 °C</text></svg>`;
    return s;
  }
  const km = m => m == null ? '–' : (m / 1000).toFixed(1) + ' km';
  const liText = v => v == null ? '' : v <= -6 ? 'Very unstable' : v <= -3 ? 'Unstable' : v < 0 ? 'Slightly unstable' : 'Stable';
  const capeText = v => v >= 2500 ? 'Very high energy for storms' : v >= 1000 ? 'Enough energy for strong storms' : v >= 300 ? 'Some energy for showers and storms' : 'Little storm energy';
  const kText = v => v == null ? '' : v >= 35 ? 'Many thunderstorms likely' : v >= 30 ? 'Scattered thunderstorms' : v >= 26 ? 'A few thunderstorms' : v >= 20 ? 'Isolated thunderstorms' : 'Thunderstorms unlikely';
  const shearText = v => v == null ? '' : v >= 20 ? 'Strong — storms can organise and last' : v >= 12 ? 'Moderate — some organised storms' : 'Weak — pulse storms';

  // ============================================================ Trimangees Weather (replaces the plain Weather window)
  const oldWeather = Apps.get && Apps.get('weather');
  const oldLaunch = oldWeather && oldWeather.launch;
  Apps.register('weather', { name: 'Trimangees Weather', keywords: 'weather forecast rain storm temperature radar thunder lightning hail cape sounding storm spotting', icon: () => I.A.weather(), width: 1080, height: 740, single: true, contentBg: false,
    launch(win, args = {}) {
      const tabs = h('div', { class: 'tw-tabs' }), pane = h('div', { class: 'tw-pane' });
      win.body.append(h('div', { class: 'tw-root' }, tabs, pane));
      let tab = args.tab || 'forecast', sel = null, map = null, timer = null, offs = [];
      const T = [['forecast', '☀️ Forecast'], ['storm', '⛈ Storm'], ['sky', '📈 Sky profile'], ['radar', '📡 Radar'], ['rain', '🌧 Next 2 hours']];
      const drawTabs = () => { tabs.innerHTML = ''; for (const [k, l] of T) tabs.append(h('button', { class: tab === k ? 'on' : '', text: l, onclick: () => go(k) })); };
      win.onargs = a => a && a.tab && go(a.tab);
      async function go(k) { tab = k; drawTabs(); clearInterval(timer); timer = null; if (map) { try { map.remove(); } catch {} map = null; } pane.innerHTML = ''; await ({ forecast, storm, sky, radar, rain })[k](); }
      const need = async () => { const d = await TriStorm.load(); if (!d) { pane.append(h('div', { class: 'tw-pad tw-muted', text: 'Storm data needs the internet. Connect and open this tab again.' })); return null; } return d; };
      const offline = d => d.offline ? h('div', { class: 'tw-card tw-muted', style: { marginBottom: '10px' }, text: `📴 Offline — showing data saved ${new Date(d.offline).toLocaleString()}` }) : null;

      function forecast() {
        if (!oldLaunch) return pane.append(h('div', { class: 'tw-pad', text: 'Forecast unavailable.' }));
        const fake = { body: pane, el: win.el, id: win.id, set onclose(f) { offs.push(f); }, get onclose() { return null; } };
        pane.style.background = 'transparent'; oldLaunch.call(oldWeather, fake);
        const inner = pane.firstChild; if (inner) { inner.style.background = 'transparent'; }
      }

      async function storm() {
        const d = await need(); if (!d) return;
        const box = h('div', { class: 'tw-pad' }); pane.append(box); box.append(offline(d) || '');
        const n = TriStorm.nowIndex(d); if (sel == null || sel < n - 6) sel = n;
        const draw = () => {
          [...box.children].slice(d.offline ? 1 : 0).forEach(c => c.remove());
          const x = TriStorm.hour(sel, d), w = TriStorm.window(d);
          const when = new Date(x.time); const isNow = sel === n;
          box.append(h('div', { class: 'tw-card tw-score' }, h('div', { html: gauge(x.score, x.color) }),
            h('div', {}, h('div', { class: 'tw-muted', text: (isNow ? 'Now' : when.toLocaleString([], { weekday: 'short', hour: 'numeric' })) + ' · ' + city().name }),
              h('div', { class: 'tw-level', style: { color: x.color }, text: x.level }),
              h('div', { style: { margin: '6px 0' } }, x.hail ? h('span', { class: 'tw-pill', style: { background: '#c2f0ff', color: '#063b4c' }, text: '🧊 ' + x.hail }) : null, x.gust >= 50 ? h('span', { class: 'tw-pill', style: { background: '#ffd6a5', color: '#4a2500' }, text: '💨 Gusts ' + Math.round(x.gust) + ' km/h' }) : null, x.pp >= 60 ? h('span', { class: 'tw-pill', style: { background: '#bde0ff', color: '#002b4d' }, text: '🌧 Rain ' + x.pp + '%' }) : null),
              h('div', { class: 'tw-muted', text: w ? `Next storm window: ${hhmm(w.start)} – ${hhmm(new Date(new Date(w.end).getTime() + 3600e3))}${new Date(w.start).getDate() !== new Date().getDate() ? ' ' + new Date(w.start).toLocaleDateString([], { weekday: 'short' }) : ''}, peak score ${w.peak.score} around ${hhmm(w.peak.time)}.` : 'No storm window in the next 24 hours.' }))));
          // 48-hour score bars (click to look at an hour)
          const bars = h('div', { class: 'tw-hours' });
          for (let i = n; i < Math.min(d.hourly.time.length, n + 48); i++) { const y = TriStorm.hour(i, d); bars.append(h('div', { class: i === sel ? 'sel' : '', title: `${new Date(y.time).toLocaleString([], { weekday: 'short', hour: 'numeric' })}: ${y.level} (${y.score})`, style: { height: Math.max(3, y.score) + '%', background: y.color }, onclick: () => { sel = i; draw(); } })); }
          box.append(h('div', { class: 'tw-h', text: 'Storm score, next 48 hours — click a bar to see that hour' }), h('div', { class: 'tw-card' }, bars, h('div', { class: 'tw-axis' }, h('span', { text: 'now' }), h('span', { text: '+12 h' }), h('span', { text: '+24 h' }), h('span', { text: '+36 h' }), h('span', { text: '+48 h' }))));
          const st = (k, v, dd) => h('div', { class: 'tw-card tw-stat' }, h('div', { class: 'k', text: k }), h('div', { class: 'v', text: v }), dd ? h('div', { class: 'd', text: dd }) : null);
          box.append(h('div', { class: 'tw-h', text: 'Storm ingredients' }), h('div', { class: 'tw-grid' },
            st('CAPE (storm energy)', Math.round(x.cape) + ' J/kg', capeText(x.cape)),
            st('Lifted index', x.LI != null ? (x.LI > 0 ? '+' : '') + x.LI : '–', liText(x.LI)),
            st('K-index', x.K ?? '–', kText(x.K)),
            st('Total Totals', x.TT ?? '–', x.TT == null ? '' : x.TT >= 50 ? 'Severe storms possible' : x.TT >= 44 ? 'Thunderstorms possible' : 'Low'),
            st('Wind shear 0–6 km', x.shear != null ? x.shear + ' m/s' : '–', shearText(x.shear)),
            st('Freezing level', km(x.fz), x.fz != null && x.fz < 4500 ? 'Low — hail survives to the ground more easily' : 'Where rain turns to ice'),
            st('Cloud base (estimate)', x.parcel ? Math.round(x.parcel.lcl.p) + ' hPa' : '–', x.T != null && x.Td != null ? '≈ ' + Math.round(125 * (x.T - x.Td)) + ' m above the ground' : ''),
            st('Dew point', x.Td != null ? Math.round(x.Td) + ' °C' : '–', x.Td >= 20 ? 'Very humid — fuel for storms' : x.Td >= 16 ? 'Humid' : 'Fairly dry'),
            st('Gusts', x.gust != null ? Math.round(x.gust) + ' km/h' : '–', x.wind != null ? `Wind ${Math.round(x.wind)} km/h from ${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round((x.wdir || 0) / 45) % 8]}` : ''),
            st('Cloud layers', `${x.low ?? '–'}·${x.mid ?? '–'}·${x.high ?? '–'}%`, 'Low · middle · high cloud cover'),
            st('Visibility', x.vis != null ? (x.vis >= 10000 ? '10+ km' : (x.vis / 1000).toFixed(1) + ' km') : '–', ''),
            st('Rain chance', x.pp + '%', x.precip ? x.precip + ' mm in that hour' : '')));
          const al = (Settings.get('stormAlerts2') || { storm: true, rain: true });
          const tog = (on, fn) => { const t = h('button', { class: 'toggle' + (on ? ' on' : '') }); t.onclick = () => { t.classList.toggle('on'); fn(t.classList.contains('on')); }; return t; };
          box.append(h('div', { class: 'tw-h', text: 'Alerts' }), h('div', { class: 'tw-card', style: { display: 'flex', flexDirection: 'column', gap: '10px' } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, h('div', { style: { flex: 1 } }, h('div', { text: 'Tell me when a storm window is coming' }), h('div', { class: 'tw-muted', text: 'Up to 3 hours before, when the storm score reaches 60.' })), tog(al.storm !== false, v => Settings.set('stormAlerts2', { ...al, storm: v }))),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, h('div', { style: { flex: 1 } }, h('div', { text: 'Tell me when rain is about to start' }), h('div', { class: 'tw-muted', text: 'From the 15-minute forecast, up to 45 minutes ahead.' })), tog(al.rain !== false, v => Settings.set('stormAlerts2', { ...al, rain: v })))));
          box.append(h('div', { class: 'tw-muted', style: { marginTop: '14px' }, text: 'These are worked out from forecast models (Open-Meteo) as a guide for storm spotting — they are not official warnings. For warnings in India, follow IMD (mausam.imd.gov.in).' }));
        };
        draw();
      }

      async function sky() {
        const d = await need(); if (!d) return;
        const n = TriStorm.nowIndex(d); if (sel == null) sel = n;
        const box = h('div', { class: 'tw-pad' }); pane.append(box);
        const slider = h('input', { type: 'range', min: n, max: Math.min(d.hourly.time.length - 1, n + 47), value: clamp(sel, n, n + 47), style: { width: '100%' } });
        const lab = h('div', { class: 'tw-muted' }), chart = h('div'), info = h('div', { class: 'tw-muted', style: { marginTop: '8px' } });
        const draw = () => { sel = +slider.value; const x = TriStorm.hour(sel, d); lab.textContent = new Date(x.time).toLocaleString([], { weekday: 'long', hour: 'numeric' }) + ` · score ${x.score} · ${x.level}`; chart.innerHTML = x.prof.length ? sounding(x) : '<div class="tw-muted">No upper-air data for this hour.</div>';
          info.textContent = x.parcel ? `A bubble of air lifted from the ground (dashed yellow) forms cloud at about ${Math.round(x.parcel.lcl.p)} hPa. Where it stays warmer than the red line, it keeps rising — that is what builds tall storm clouds. The closer the red and green lines, the more humid that layer is.` : ''; };
        slider.oninput = draw;
        box.append(h('div', { class: 'tw-h', text: 'Sky profile (sounding) — slide through the next 48 hours' }), slider, lab, h('div', { style: { margin: '10px 0' } }, chart), info,
          h('div', { class: 'tw-muted', style: { marginTop: '10px' } }, h('span', { class: 'tw-pill', style: { background: '#ff6b6b', color: '#300' }, text: 'Temperature' }), h('span', { class: 'tw-pill', style: { background: '#46d39a', color: '#032' }, text: 'Dew point' }), h('span', { class: 'tw-pill', style: { background: '#ffd166', color: '#320' }, text: 'Rising air (parcel)' })));
        draw();
      }

      async function radar() {
        const wrap = h('div', { class: 'tw-radar' }), bar = h('div', { class: 'tw-rbar' }); pane.append(wrap, bar);
        let L; try { L = await TriLib.leaflet(); } catch { wrap.append(h('div', { class: 'tw-pad', text: 'The map could not load.' })); return; }
        const c = city(); map = L.map(wrap, { zoomControl: true, attributionControl: true }).setView([c.lat, c.lon], 7);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19, subdomains: 'abcd', attribution: '© OpenStreetMap © CARTO' }).on('tileerror', function () { if (!this._fb) { this._fb = 1; map.removeLayer(this); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map).bringToBack(); } }).addTo(map);
        L.circleMarker([c.lat, c.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#ff5b5b', fillOpacity: 1 }).addTo(map).bindTooltip(c.name);
        let frames = [], layers = [], k = 0, playing = true;
        const label = h('span', { style: { minWidth: '120px' } }), range = h('input', { type: 'range', min: 0, max: 0, value: 0 });
        const play = h('button', { class: 'btn', text: '⏸', onclick: () => { playing = !playing; play.textContent = playing ? '⏸' : '▶'; } });
        bar.append(play, range, label, h('button', { class: 'btn', text: 'Zoom Earth', title: 'Open Zoom Earth satellite in the browser', onclick: () => Apps.open('browser', { url: `https://zoom.earth/maps/satellite/#view=${c.lat},${c.lon},8z` }) }));
        const show = i => { k = i; layers.forEach((l, j) => l.setOpacity(j === i ? .75 : 0)); range.value = i; const f = frames[i]; label.textContent = f ? (f.nowcast ? 'Forecast ' : '') + hhmm(f.time * 1000) : ''; };
        range.oninput = () => { playing = false; play.textContent = '▶'; show(+range.value); };
        try {
          const r = await api('/api/v29/fetch?url=' + encodeURIComponent('https://api.rainviewer.com/public/weather-maps.json'));
          if (!r.ok) throw new Error(r.status || 'offline'); const j = JSON.parse(r.body);
          frames = [...j.radar.past, ...(j.radar.nowcast || []).map(f => ({ ...f, nowcast: true }))];
          layers = frames.map(f => L.tileLayer(`${j.host}${f.path}/256/{z}/{x}/{y}/4/1_1.png`, { opacity: 0, maxNativeZoom: 7, maxZoom: 19, attribution: 'RainViewer' }).addTo(map));
          range.max = frames.length - 1; show(j.radar.past.length - 1);
          timer = setInterval(() => { if (playing && frames.length && win.el.isConnected) show((k + 1) % frames.length); }, 800);
        } catch (e) { bar.append(h('span', { class: 'tw-muted', text: 'Radar is not available right now (' + e.message + ').' })); }
      }

      async function rain() {
        const d = await need(); if (!d) return;
        const box = h('div', { class: 'tw-pad' }); pane.append(box); box.append(offline(d) || '');
        const r = TriStorm.rainSoon(d);
        if (!r || !r.vals.length) return box.append(h('div', { class: 'tw-muted', text: 'The 15-minute forecast is not available here.' }));
        const max = Math.max(1, ...r.vals.map(v => v.mm));
        const headline = r.raining ? 'Rain right now' + (r.vals.every(v => v.mm >= 0.2) ? ', for at least the next 2 hours' : ', stopping ' + hhmm(r.vals.find(v => v.mm < 0.2).t)) : r.first ? 'Rain starting around ' + hhmm(r.first.t) : 'No rain in the next 2 hours';
        box.append(h('div', { class: 'tw-level', style: { marginBottom: '12px' }, text: (r.raining || r.first ? '🌧 ' : '🌤 ') + headline }),
          h('div', { class: 'tw-card' }, h('div', { class: 'tw-now' }, r.vals.map(v => h('div', { title: `${hhmm(v.t)}: ${v.mm} mm`, style: { height: Math.max(2, v.mm / max * 100) + '%', background: v.mm >= 2 ? '#7b61ff' : v.mm >= 0.5 ? '#4aa3ff' : '#8fd0ff' } }))),
            h('div', { class: 'tw-axis' }, r.vals.filter((_, i) => i % 2 === 0).map(v => h('span', { text: hhmm(v.t) })))),
          h('div', { class: 'tw-muted', style: { marginTop: '10px' }, text: 'Rain in each 15 minutes (mm). Light blue: drizzle · blue: rain · purple: heavy. Outside Europe and North America this comes from the hourly forecast, so it is a smooth guess rather than a radar nowcast.' }));
      }

      drawTabs(); go(tab);
      const offS = Bus.on('storm', () => { if (win.el.isConnected && (tab === 'storm' || tab === 'rain')) go(tab); });
      const prev = win.onclose; win.onclose = () => { clearInterval(timer); offS && offS(); offs.forEach(f => { try { f(); } catch {} }); if (map) try { map.remove(); } catch {} prev && prev(); };
    } });

  // ============================================================ alerts (storm window and rain starting)
  const sent = {};
  async function checkAlerts() {
    if (!me() || !navigator.onLine || Settings.get('stormAlerts') === false) return;   // the master switch for all storm alerts
    const log = Settings.get('stormAlertLog') || {}; const recent = k => log[k] && Date.now() - log[k] < 3 * 3600e3;   // shared with the older alerts: one alert per storm
    const al = (Settings.get('stormAlerts2') || { storm: true, rain: true });
    if (al.storm === false && al.rain === false) return;
    const d = await TriStorm.load(); if (!d || d.offline) return;
    if (al.storm !== false) {
      const w = TriStorm.window(d, TriStorm.nowIndex(d), 4, 60);
      if (w && !sent['s' + w.start] && !recent('thunder') && !recent('storm')) { sent['s' + w.start] = 1; Settings.set('stormAlertLog', { ...(Settings.get('stormAlertLog') || {}), storm: Date.now(), thunder: Date.now() });
        Notify.push({ app: 'Trimangees Weather', icon: I.A.weather(), title: `⛈ ${w.peak.level} around ${hhmm(w.peak.time)}`, body: `Storm score ${w.peak.score} · CAPE ${Math.round(w.peak.cape)} J/kg${w.peak.hail ? ' · ' + w.peak.hail : ''}${w.peak.gust >= 50 ? ' · gusts ' + Math.round(w.peak.gust) + ' km/h' : ''}.`, timeout: 20000, actions: [{ label: 'Open Storm', primary: true, run: () => Apps.open('weather', { tab: 'storm' }) }] }); }
    }
    if (al.rain !== false) {
      const r = TriStorm.rainSoon(d);
      if (r && !r.raining && r.first && r.first.t - Date.now() < 45 * 60e3 && !sent['r' + new Date(r.first.t).getHours()] && !recent('rain')) { sent['r' + new Date(r.first.t).getHours()] = 1; Settings.set('stormAlertLog', { ...(Settings.get('stormAlertLog') || {}), rain: Date.now() });
        Notify.push({ app: 'Trimangees Weather', icon: I.A.weather(), title: '🌧 Rain around ' + hhmm(r.first.t), body: `About ${r.vals.filter(v => v.t >= r.first.t).slice(0, 4).reduce((a, v) => a + v.mm, 0).toFixed(1)} mm in the hour after it starts.`, timeout: 15000, actions: [{ label: 'See the next 2 hours', primary: true, run: () => Apps.open('weather', { tab: 'rain' }) }] }); }
    }
  }
  setTimeout(checkAlerts, 90e3); setInterval(checkAlerts, 15 * 60e3);
  TriStorm.checkAlerts = checkAlerts;

  // ============================================================ Sky ID — what's above me?
  // each question narrows it down; every cloud has what it usually looks like for each answer
  const Q = [
    ['height', 'How high is it?', [['low', 'Low — below 2 km, near hills or buildings'], ['mid', 'Middle — clearly above low clouds'], ['high', 'Very high — thin and far up'], ['tall', 'From low to very high (towering)'], ['ground', 'Touching the ground']]],
    ['shape', 'What shape is it?', [['heaps', 'Heaps or puffs'], ['sheet', 'A flat, even sheet'], ['rolls', 'Rolls, waves or rows'], ['wisps', 'Wisps, streaks or hair-like'], ['lens', 'Smooth lens or almond'], ['tower', 'A tower or mountain'], ['anvil', 'Flat anvil on top']]],
    ['cover', 'How much sky does it cover?', [['few', 'A few clouds'], ['half', 'About half'], ['most', 'Most of the sky'], ['all', 'All of it (overcast)']]],
    ['colour', 'What colour is the base?', [['white', 'Bright white'], ['grey', 'Light or mid grey'], ['dark', 'Dark grey'], ['black', 'Very dark, almost black'], ['green', 'Greenish'], ['colour', 'Pastel / rainbow-coloured edges']]],
    ['edges', 'What are the edges like?', [['sharp', 'Sharp, like cauliflower'], ['soft', 'Soft or fuzzy'], ['ragged', 'Ragged, torn'], ['fibrous', 'Fibrous or streaky']]],
    ['sun', 'Can you see the sun or moon through it?', [['no', 'No, it is hidden'], ['dim', 'Yes, like through frosted glass'], ['halo', 'Yes, with a ring (halo) around it'], ['clear', 'Not in front of the sun']]],
    ['rain', 'Is anything falling?', [['none', 'Nothing'], ['drizzle', 'Drizzle'], ['steady', 'Steady rain for a while'], ['showers', 'Heavy bursts / showers'], ['hail', 'Hail'], ['virga', 'Streaks that do not reach the ground']]],
    ['thunder', 'Thunder or lightning?', [['no', 'No'], ['yes', 'Yes']]],
    ['feature', 'Anything special?', [['none', 'Nothing special'], ['pouches', 'Pouches hanging down (like bubbles)'], ['shelf', 'A long low shelf or wedge at the front'], ['wall', 'A lowered block under the storm'], ['waves', 'Rough, wavy sea-like underside'], ['cap', 'A smooth cap on top of a tower'], ['breaking', 'Breaking-wave curls'], ['fractus', 'Small torn bits under another cloud']]],
    ['moving', 'How is it moving?', [['still', 'Hardly moving'], ['slow', 'Slowly'], ['fast', 'Fast, or changing quickly'], ['growing', 'Growing upwards as you watch']]]
  ];
  // [key, name, journal type, description, likes…]
  const SKY = [
    ['cumulus', 'Cumulus', 'cumulus', 'Fair-weather heaps with flat bases and bright, sharp tops. Good weather — unless they keep growing.', { height: 'low', shape: 'heaps', cover: ['few', 'half'], colour: 'white', edges: 'sharp', sun: 'clear', rain: 'none', thunder: 'no', moving: ['slow', 'growing'] }],
    ['cucong', 'Cumulus congestus (towering cumulus)', 'cumulus', 'Cumulus growing tall like a cauliflower tower. Can give heavy showers and is often the step before a thunderstorm.', { height: 'tall', shape: 'tower', colour: ['white', 'grey'], edges: 'sharp', rain: ['none', 'showers'], thunder: 'no', moving: 'growing' }],
    ['cb', 'Cumulonimbus (thunderstorm)', 'cumulonimbus', 'The thunderstorm cloud: huge, tall, often with a flat anvil. Brings lightning, heavy rain, strong gusts and sometimes hail.', { height: 'tall', shape: ['tower', 'anvil'], colour: ['dark', 'black', 'green'], rain: ['showers', 'hail'], thunder: 'yes', moving: ['fast', 'growing'], cover: ['half', 'most', 'all'] }],
    ['incus', 'Cumulonimbus incus (anvil)', 'cumulonimbus', 'A mature thunderstorm whose top has spread into a flat anvil at the top of the troposphere.', { height: 'tall', shape: 'anvil', thunder: 'yes', colour: ['dark', 'grey', 'white'], rain: ['showers', 'hail', 'none'] }],
    ['mamma', 'Mammatus', 'cumulonimbus', 'Pouches hanging under an anvil or storm cloud, made by sinking cold, moist air. Seen near strong storms, often after they pass.', { feature: 'pouches', height: ['mid', 'tall'], colour: ['grey', 'dark'], rain: ['none', 'virga'] }],
    ['arcus', 'Arcus — shelf cloud', 'cumulonimbus', 'A low, long wedge at the front edge of a storm\'s cold outflow. Strong gusts usually arrive as it passes overhead.', { feature: 'shelf', height: 'low', colour: ['dark', 'black', 'grey'], moving: 'fast', thunder: ['yes', 'no'] }],
    ['wall', 'Wall cloud', 'cumulonimbus', 'A lowered, often rotating block under the rain-free base of a strong storm. Watch it — rotation here is how tornadoes start.', { feature: 'wall', height: 'low', colour: ['dark', 'black'], thunder: 'yes', moving: ['fast', 'slow'] }],
    ['asperitas', 'Asperitas', 'stratocumulus', 'A rough, wavy underside like the sea seen from below. Added to the Cloud Atlas in 2017; often seen after storms.', { feature: 'waves', height: ['low', 'mid'], colour: ['grey', 'dark'], rain: ['none', 'drizzle'], cover: ['most', 'all'] }],
    ['pileus', 'Pileus (cap cloud)', 'cumulus', 'A smooth, silky cap just above a fast-growing tower — a sign of a very strong updraft.', { feature: 'cap', shape: ['tower', 'lens'], moving: 'growing', colour: 'white' }],
    ['kh', 'Kelvin–Helmholtz waves', 'altocumulus', 'Rare breaking-wave curls where wind changes sharply with height. They last only minutes.', { feature: 'breaking', shape: 'rolls', moving: 'fast' }],
    ['lenticular', 'Lenticular (altocumulus lenticularis)', 'altocumulus', 'Smooth lens or UFO shapes that stay in place over hills while the wind blows through them.', { shape: 'lens', height: ['mid', 'high'], moving: 'still', colour: ['white', 'colour'], edges: 'sharp' }],
    ['stratus', 'Stratus', 'stratus', 'A flat grey sheet, low down, like lifted fog. May bring drizzle.', { height: 'low', shape: 'sheet', cover: ['most', 'all'], colour: 'grey', edges: 'soft', sun: ['no', 'dim'], rain: ['none', 'drizzle'], moving: ['still', 'slow'] }],
    ['fog', 'Fog', 'stratus', 'Cloud at ground level — stratus touching the ground.', { height: 'ground', shape: 'sheet', cover: 'all', colour: ['grey', 'white'], sun: ['no', 'dim'] }],
    ['sc', 'Stratocumulus', 'stratocumulus', 'Lumpy grey-white rolls or patches with gaps, low down. Usually dry or light drizzle.', { height: 'low', shape: ['rolls', 'heaps'], cover: ['half', 'most', 'all'], colour: ['grey', 'white'], edges: 'soft', rain: ['none', 'drizzle'] }],
    ['ns', 'Nimbostratus', 'nimbostratus', 'A thick, dark, shapeless layer bringing long steady rain.', { height: ['low', 'mid'], shape: 'sheet', cover: 'all', colour: ['dark', 'grey'], edges: ['ragged', 'soft'], sun: 'no', rain: 'steady', thunder: 'no' }],
    ['as', 'Altostratus', 'altostratus', 'A grey or bluish sheet in the middle of the sky; the sun looks like it is behind frosted glass. Rain often follows.', { height: 'mid', shape: 'sheet', cover: ['most', 'all'], colour: 'grey', sun: 'dim', rain: ['none', 'virga'] }],
    ['ac', 'Altocumulus', 'altocumulus', 'Rows or patches of small rounded clouds in the middle of the sky. "Mackerel sky".', { height: 'mid', shape: ['rolls', 'heaps'], cover: ['half', 'most'], colour: ['white', 'grey'], edges: 'soft', sun: ['clear', 'dim'], rain: 'none' }],
    ['accas', 'Altocumulus castellanus', 'altocumulus', 'Small turrets rising from a middle-level cloud line — a morning sign of thunderstorms later in the day.', { height: 'mid', shape: ['tower', 'rolls'], moving: 'growing', colour: 'white', edges: 'sharp', thunder: 'no' }],
    ['ci', 'Cirrus', 'cirrus', 'Thin, hair-like streaks of ice crystals very high up. Fair weather, but a thickening sheet can mean a change is coming.', { height: 'high', shape: 'wisps', cover: ['few', 'half'], colour: 'white', edges: 'fibrous', sun: 'clear', rain: 'none' }],
    ['cs', 'Cirrostratus', 'cirrostratus', 'A thin, milky veil high up that often makes a halo around the sun or moon.', { height: 'high', shape: 'sheet', cover: ['most', 'all'], colour: 'white', edges: 'fibrous', sun: 'halo', rain: 'none' }],
    ['cc', 'Cirrocumulus', 'cirrocumulus', 'Tiny white ripples or grains very high up, with no shading.', { height: 'high', shape: ['rolls', 'heaps'], cover: ['few', 'half'], colour: 'white', sun: 'clear', rain: 'none' }],
    ['virga', 'Virga', 'altostratus', 'Rain or snow streaks falling from a cloud that dry out before they reach the ground.', { rain: 'virga', height: ['mid', 'low'], edges: 'fibrous' }],
    ['fractus', 'Fractus / pannus', 'stratus', 'Small torn bits of cloud drifting under a rain cloud or storm.', { feature: 'fractus', edges: 'ragged', height: 'low', moving: 'fast' }],
    ['iridescence', 'Cloud iridescence', 'altocumulus', 'Pastel, rainbow-like colours on thin cloud edges near the sun.', { colour: 'colour', height: ['mid', 'high'], shape: ['lens', 'sheet', 'heaps'] }]
  ];
  function identify(ans) {
    const out = [];
    for (const [key, name, type, desc, likes] of SKY) {
      let s = 0, m = 0;
      for (const [q, v] of Object.entries(ans)) {
        if (!v) continue; const like = likes[q]; if (like == null) { if (q === 'feature' && v !== 'none') s -= 2; continue; }
        m++; const ok = Array.isArray(like) ? like.includes(v) : like === v;
        s += ok ? (q === 'feature' || (q === 'thunder' && v === 'yes') || q === 'rain' && v === 'virga' ? 4 : 2) : (q === 'feature' && v !== 'none' ? -3 : -1);
      }
      if (ans.thunder === 'yes' && !['cb', 'incus', 'arcus', 'wall', 'mamma'].includes(key)) s -= 4;
      out.push({ key, name, type, desc, s });
    }
    out.sort((a, b) => b.s - a.s); const top = Math.max(1, out[0].s);
    return out.slice(0, 3).map(x => ({ ...x, pct: clamp(Math.round(x.s / top * (out[0].s >= 10 ? 92 : 70)), 5, 95) }));
  }
  Apps.register('skyid', { name: 'Sky ID', keywords: 'cloud identify what is above me sky type which cloud identifier storm spotting', icon: () => ti('#38bdf8', '#0c4a6e', '🔭'), width: 1000, height: 700, single: true,
    async launch(win) {
      const q = h('div', { class: 'q' }), r = h('div', { class: 'r' });
      win.body.append(h('div', { class: 'sky-id' }, q, r));
      const ans = {};
      const hint = h('div', { class: 'small muted' });
      q.append(h('div', { style: { fontWeight: 600, fontSize: '15px' }, text: 'What is above you?' }), h('div', { class: 'small muted', text: 'Answer what you can see — leave the rest. The best matches update as you go.' }), hint);
      for (const [k, label, opts] of Q) { const s = h('select', { class: 'select', onchange: e => { ans[k] = e.target.value; draw(); } }, h('option', { value: '', text: '— not sure —' }), opts.map(([v, t]) => h('option', { value: v, text: t }))); q.append(h('label', {}, label, s)); }
      q.append(h('button', { class: 'btn', text: 'Start again', onclick: () => { for (const k in ans) delete ans[k]; q.querySelectorAll('select').forEach(s => s.value = ''); draw(); } }));
      // what the forecast model thinks is up there right now
      TriStorm.load().then(d => { if (!d || !win.el.isConnected) return; const x = TriStorm.hour(TriStorm.nowIndex(d), d);
        hint.textContent = `Forecast model right now: low cloud ${x.low ?? '?'}%, middle ${x.mid ?? '?'}%, high ${x.high ?? '?'}%${x.cape >= 1000 ? `, storm energy ${Math.round(x.cape)} J/kg` : ''}.`; }).catch(() => {});
      function draw() {
        r.innerHTML = ''; const answered = Object.values(ans).filter(Boolean).length;
        if (!answered) { r.append(h('div', { class: 'muted', style: { padding: '40px 10px', textAlign: 'center', lineHeight: 1.6 }, html: '🔭<br>Pick a few answers on the left and Sky ID will tell you which cloud it most likely is.<br><small>Works offline.</small>' })); return; }
        const res = identify(ans);
        r.append(h('div', { style: { fontSize: '13px', marginBottom: '10px' }, class: 'muted', text: `Best matches from ${answered} answer(s):` }));
        res.forEach((x, i) => r.append(h('div', { class: 'res' }, h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, h('b', { style: { fontSize: i ? '14px' : '17px' }, text: (i ? '' : '☁ ') + x.name }), h('span', { class: 'muted small', style: { marginLeft: 'auto' }, text: x.pct + '% match' })),
          h('div', { class: 'bar' }, h('i', { style: { width: x.pct + '%' } })), h('div', { class: 'small', style: { lineHeight: 1.5 }, text: x.desc }),
          h('div', { style: { display: 'flex', gap: '6px', marginTop: '8px' } }, h('button', { class: 'btn' + (i ? '' : ' primary'), text: 'Save to Sky Journal', onclick: () => save(x) }), Apps.get('atlas') ? h('button', { class: 'btn', text: 'Cloud Atlas', onclick: () => Apps.open('atlas') }) : null))));
      }
      async function save(x) {
        let photo = null;
        const add = await dialog({ title: 'Add a photo from your Pictures?', buttons: [{ label: 'Choose a photo', primary: true, value: true }, { label: 'No photo', value: false }] }).catch(() => false);
        if (add) photo = await Tri.filePicker({ title: 'Choose a photo', start: `/Users/${me()}/Pictures`, filter: ['jpg', 'jpeg', 'png', 'webp', 'heic'] });
        const f = `/Users/${me()}/.tri/skyjournal.json`; const list = await API.readJSON(f, []).catch(() => []);
        const w = TriWeather.get(); const c = w && w.current;
        list.push({ id: Date.now().toString(36), at: Date.now(), cloud: x.name, type: x.type, photo, notes: 'Identified with Sky ID: ' + Object.entries(ans).filter(([, v]) => v).map(([k, v]) => (Q.find(q => q[0] === k)[2].find(o => o[0] === v) || [, v])[1]).join('; '),
          weather: c ? { temp: Math.round(c.temperature_2m), hum: c.relative_humidity_2m, wind: Math.round(c.wind_speed_10m), pressure: c.pressure_msl ? Math.round(c.pressure_msl) : null, cover: c.cloud_cover ?? null, code: c.weather_code, day: c.is_day, city: city().name } : null });
        await API.writeJSON(f, list); Bus.emit('fs:changed');
        Notify.push({ app: 'Sky ID', title: 'Saved to Sky Journal', body: x.name, actions: [{ label: 'Open Sky Journal', run: () => Apps.open('skyjournal') }] });
      }
      draw();
    } });

  // ============================================================ The Cloud Book (reader for .docx, .md, .html and .txt books)
  Apps.register('cloudbook', { name: 'The Cloud Book', keywords: 'cloud book read reader textbook storm spotting docx ebook chapters', icon: () => ti('#60a5fa', '#1e3a8a', '📘'), width: 1100, height: 760, single: true,
    async launch(win, args = {}) {
      const toc = h('div', { class: 'cb-toc' }), page = h('div', { class: 'cb-page' }), txt = h('div', { class: 'txt' });
      page.append(txt);
      const search = h('input', { class: 'input', placeholder: 'Search the book', style: { width: '220px' } });
      const theme = Settings.get('cbTheme') || 'dark'; page.classList.add(theme);
      let size = Settings.get('cbSize') || 17; txt.style.fontSize = size + 'px';
      let file = args.path || Settings.get('cbFile') || null, heads = [];
      const bar = h('div', { class: 'toolbar', style: { padding: '8px 12px', display: 'flex', gap: '6px', alignItems: 'center' } },
        h('button', { class: 'btn', text: 'Open book…', onclick: pick }), search,
        h('button', { class: 'btn', text: 'A−', onclick: () => { size = Math.max(12, size - 1); txt.style.fontSize = size + 'px'; Settings.set('cbSize', size); } }), h('button', { class: 'btn', text: 'A+', onclick: () => { size = Math.min(28, size + 1); txt.style.fontSize = size + 'px'; Settings.set('cbSize', size); } }),
        h('select', { class: 'select', onchange: e => { page.classList.remove('dark', 'light', 'sepia'); page.classList.add(e.target.value); Settings.set('cbTheme', e.target.value); } }, [['dark', 'Dark'], ['light', 'Light'], ['sepia', 'Sepia']].map(([v, l]) => h('option', { value: v, text: l, selected: v === theme }))),
        h('button', { class: 'btn', text: '🔖 Bookmark', onclick: bookmark }), h('span', { style: { flex: 1 } }), h('span', { class: 'small muted', id: 'cbname' }));
      win.body.append(h('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 } }, bar, h('div', { class: 'cb-root' }, toc, page)));
      search.onkeydown = e => { if (e.key === 'Enter') find(search.value.trim()); };
      async function pick() { const p = await Tri.filePicker({ title: 'Open a book', start: `/Users/${me()}/Documents`, filter: ['docx', 'md', 'html', 'htm', 'txt'] }); if (p) { file = p; Settings.set('cbFile', p); load(); } }
      async function findBook() { // look for The Cloud Book in Documents
        try { const walk = async (d, depth) => { for (const it of await API.list(d)) { if (it.dir && depth < 2 && !it.name.startsWith('.')) { const f = await walk(d + '/' + it.name, depth + 1); if (f) return f; } else if (/cloud.?book/i.test(it.name) && /\.(docx|md|html?)$/i.test(it.name)) return d + '/' + it.name; } return null; };
          return await walk(`/Users/${me()}/Documents`, 0); } catch { return null; }
      }
      async function load() {
        txt.innerHTML = '<p style="opacity:.6">Opening…</p>'; toc.innerHTML = '';
        if (!file) file = await findBook();
        if (!file) { txt.innerHTML = ''; txt.append(h('h2', { text: 'The Cloud Book' }), h('p', { text: 'Put your Cloud Book (.docx) anywhere in Documents and it opens here by itself — or press "Open book…" to choose it. Any .docx, Markdown, HTML or text book works too.' }), h('button', { class: 'btn primary', text: 'Open book…', onclick: pick })); return; }
        try {
          const e = file.split('.').pop().toLowerCase(); let html;
          if (e === 'docx') { const m = await TriLib.mammoth(); const buf = await (await fetch(API.url(file))).arrayBuffer(); html = (await m.convertToHtml({ arrayBuffer: buf })).value; }
          else { const t = await API.read(file); html = e === 'md' ? (window.TriMarkdown ? TriMarkdown(t) : '<pre>' + esc(t) + '</pre>') : /html?/.test(e) ? t.replace(/<script[\s\S]*?<\/script>/gi, '') : t.split(/\n{2,}/).map(p => '<p>' + esc(p) + '</p>').join(''); }
          txt.innerHTML = html; Tri.WM.setTitle && Tri.WM.setTitle(win, 'The Cloud Book — ' + baseName(file)); const nm = bar.querySelector('#cbname'); if (nm) nm.textContent = baseName(file);
          heads = [...txt.querySelectorAll('h1, h2, h3')]; if (!heads.length) heads = [...txt.querySelectorAll('p > strong:only-child')].map(s => s.parentNode).slice(0, 200);
          const bm = (Settings.get('cbMarks') || {})[file] || [];
          if (bm.length) { toc.append(h('div', { class: 'small muted', style: { padding: '4px 10px' }, text: 'Bookmarks' })); bm.forEach(b => toc.append(h('a', { text: '🔖 ' + b.label, onclick: () => page.scrollTo({ top: b.y }) }))); toc.append(h('hr', { style: { border: 0, borderTop: '1px solid var(--border)' } })); }
          heads.forEach((el, i) => { el.id = 'cbh' + i; toc.append(h('a', { class: el.tagName === 'H3' ? 'l2' : '', text: el.textContent.trim().slice(0, 80) || '(untitled)', onclick: () => el.scrollIntoView({ behavior: 'smooth' }) })); });
          const pos = (Settings.get('cbPos') || {})[file]; if (pos) setTimeout(() => page.scrollTop = pos, 60);
        } catch (err) { txt.innerHTML = ''; txt.append(h('p', { text: 'Could not open that book: ' + err.message })); }
      }
      const savePos = Tri.debounce(() => { const p = Settings.get('cbPos') || {}; p[file] = page.scrollTop; Settings.set('cbPos', p); }, 800);
      page.addEventListener('scroll', () => { if (file) savePos(); const y = page.scrollTop + 40; let cur = -1; heads.forEach((el, i) => { if (el.offsetTop <= y) cur = i; }); toc.querySelectorAll('a[class], a:not([class])').forEach(a => a.classList.remove('on')); const a = [...toc.querySelectorAll('a')].filter(a => !a.textContent.startsWith('🔖'))[cur]; if (a) a.classList.add('on'); });
      async function bookmark() { if (!file) return; const label = await promptBox('Name this bookmark', (heads.filter(el => el.offsetTop <= page.scrollTop + 40).pop() || {}).textContent || 'Here'); if (!label) return; const m = Settings.get('cbMarks') || {}; (m[file] = m[file] || []).push({ label: label.slice(0, 60), y: page.scrollTop }); Settings.set('cbMarks', m); load(); }
      function find(q) {
        txt.querySelectorAll('mark').forEach(m => m.replaceWith(document.createTextNode(m.textContent))); txt.normalize(); if (!q) return;
        const w = document.createTreeWalker(txt, NodeFilter.SHOW_TEXT); const hits = []; let n; const ql = q.toLowerCase();
        while ((n = w.nextNode())) { const i = n.textContent.toLowerCase().indexOf(ql); if (i >= 0) hits.push([n, i]); }
        hits.slice(0, 300).forEach(([node, i]) => { const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + q.length); const m = document.createElement('mark'); r.surroundContents(m); });
        const first = txt.querySelector('mark'); if (first) first.scrollIntoView({ block: 'center' }); Notify.push({ app: 'The Cloud Book', title: hits.length ? `${hits.length} match(es)` : 'No matches', timeout: 2500, silent: true });
      }
      load();
    } });
  if (Tri.fileApps && Tri.fileApps.add) Tri.fileApps.add('cloudbook', ['docx', 'md'], { label: 'Read in The Cloud Book', key: 'cloudbook-read', open: p => Apps.open('cloudbook', { path: p }) });

  // ============================================================ StormWatch — live storm dashboard and storm log
  const LOGF = () => `/Users/${me()}/.tri/storm-log.json`;
  const EV = { hail: ['🧊', 'Hail'], rain: ['🌧', 'Heavy rain'], wind: ['💨', 'Strong wind'], lightning: ['⚡', 'Lightning'], shelf: ['☁️', 'Shelf cloud'], funnel: ['🌪', 'Funnel cloud'], other: ['📝', 'Other'] };
  const HAIL = [['pea', 'Pea (under 1 cm)', 0.7], ['marble', 'Marble (1–2 cm)', 1.5], ['grape', 'Grape (2–2.5 cm)', 2.2], ['walnut', 'Walnut (3–4 cm)', 3.5], ['golf', 'Golf ball (4–5 cm)', 4.5], ['egg', 'Egg or bigger (5+ cm)', 5.5]];
  Apps.register('stormwatch', { name: 'StormWatch', keywords: 'storm watch live hail log spotting report lightning tracker chase', icon: () => ti('#7c3aed', '#1e1b4b', '⛈️'), width: 1080, height: 740, single: true,
    async launch(win, args = {}) {
      const nav = h('div', { class: 'sw-nav' }), main = h('div', { class: 'sw-main' });
      win.body.append(h('div', { class: 'sw-root' }, nav, main));
      let page = args.page || 'live', tick = null;
      const P = [['live', '📡 Live'], ['log', '📓 Storm log'], ['add', '➕ Log an event'], ['stats', '📊 Stats']];
      const go = k => { page = k; clearInterval(tick); nav.innerHTML = ''; P.forEach(([id, l]) => nav.append(h('button', { class: page === id ? 'on' : '', text: l, onclick: () => go(id) }))); main.innerHTML = ''; ({ live, log, add, stats })[k](); };
      win.onargs = a => a && a.page && go(a.page);
      const readLog = () => API.readJSON(LOGF(), []).catch(() => []);
      const writeLog = l => API.writeJSON(LOGF(), l).then(() => Bus.emit('stormlog'));

      async function live() {
        const d = await TriStorm.load(true);
        if (!d) { main.append(h('div', { class: 'muted', text: 'StormWatch needs the internet for live data.' })); return; }
        const n = TriStorm.nowIndex(d), x = TriStorm.hour(n, d), H = d.hourly;
        const p3 = H.pressure_msl && H.pressure_msl[n - 3] != null ? +(x.pmsl - H.pressure_msl[n - 3]).toFixed(1) : null;
        const t = (k, v, dd) => h('div', { class: 'sw-tile' }, h('div', { class: 'k', text: k }), h('div', { class: 'v', text: v }), dd ? h('div', { class: 'd', text: dd }) : null);
        main.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px' } }, h('div', { html: gauge(x.score, x.color), style: { background: '#151a2c', borderRadius: '14px' } }),
          h('div', {}, h('div', { style: { fontSize: '22px', fontWeight: 700, color: x.color }, text: x.level }), h('div', { class: 'muted', text: `${city().name} · updated ${hhmm(d.saved || Date.now())}${d.offline ? ' (offline copy)' : ''}` }),
            h('div', { style: { display: 'flex', gap: '6px', marginTop: '8px' } }, h('button', { class: 'btn primary', text: '➕ Log an event', onclick: () => go('add') }), h('button', { class: 'btn', text: '📡 Radar', onclick: () => Apps.open('weather', { tab: 'radar' }) }), h('button', { class: 'btn', text: '📈 Sky profile', onclick: () => Apps.open('weather', { tab: 'sky' }) })))));
        main.append(h('div', { class: 'sw-tiles' },
          t('Temperature', Math.round(x.T) + ' °C', 'Dew point ' + Math.round(x.Td) + ' °C'),
          t('Pressure', Math.round(x.pmsl) + ' hPa', p3 == null ? '' : p3 <= -2 ? `Falling fast (${p3} in 3 h)` : p3 < 0 ? `Falling (${p3} in 3 h)` : p3 > 1 ? `Rising (+${p3} in 3 h)` : 'Steady'),
          t('Gusts', Math.round(x.gust) + ' km/h', `Wind ${Math.round(x.wind)} km/h`),
          t('CAPE', Math.round(x.cape) + ' J/kg', capeText(x.cape)),
          t('Lifted index', x.LI ?? '–', liText(x.LI)),
          t('Freezing level', km(x.fz), x.hail || 'No hail signal'),
          t('Humidity', x.rh + ' %', ''),
          t('Cloud', `${x.cover} %`, `low ${x.low} · mid ${x.mid} · high ${x.high}`)));
        const r = TriStorm.rainSoon(d);
        if (r && r.vals.length) { const max = Math.max(1, ...r.vals.map(v => v.mm));
          main.append(h('h3', { style: { margin: '18px 0 8px', fontSize: '14px' }, text: r.raining ? '🌧 Raining now' : r.first ? '🌧 Rain around ' + hhmm(r.first.t) : '🌤 No rain in the next 2 hours' }),
            h('div', { style: { display: 'flex', gap: '3px', alignItems: 'flex-end', height: '70px', background: 'var(--panel-2)', borderRadius: '10px', padding: '8px' } }, r.vals.map(v => h('div', { title: hhmm(v.t) + ': ' + v.mm + ' mm', style: { flex: 1, height: Math.max(2, v.mm / max * 100) + '%', background: '#4aa3ff', borderRadius: '3px 3px 0 0' } })))); }
        const w = TriStorm.window(d);
        main.append(h('div', { class: 'muted small', style: { marginTop: '14px' }, text: w ? `Next storm window ${hhmm(w.start)}–${hhmm(new Date(new Date(w.end).getTime() + 3600e3))}, peak score ${w.peak.score}.` : 'No storm window in the next 24 hours.' }),
          h('div', { class: 'muted small', style: { marginTop: '6px' }, text: 'Updates every 10 minutes while open. A guide from forecast models, not official warnings (IMD: mausam.imd.gov.in).' }));
        tick = setInterval(() => { if (win.el.isConnected && page === 'live') go('live'); }, 10 * 60e3);
      }

      async function log() {
        const l = (await readLog()).sort((a, b) => b.at - a.at);
        main.append(h('div', { style: { display: 'flex', gap: '8px', marginBottom: '12px', alignItems: 'center' } }, h('b', { style: { fontSize: '15px' }, text: `Storm log (${l.length})` }), h('span', { style: { flex: 1 } }),
          h('button', { class: 'btn primary', text: '➕ Log an event', onclick: () => go('add') }), h('button', { class: 'btn', text: 'Save as CSV', onclick: () => csv(l) })));
        if (!l.length) return main.append(h('div', { class: 'muted', style: { padding: '30px', textAlign: 'center' }, text: 'Nothing logged yet. When a storm hits, press "Log an event" — it fills in the weather by itself.' }));
        const box = h('div', { class: 'sw-log' }); main.append(box);
        for (const e of l) {
          const [ic, nm] = EV[e.type] || EV.other; const hail = e.hail ? (HAIL.find(x => x[0] === e.hail) || [, e.hail])[1] : null;
          const img = e.photo ? h('img', { src: API.url(e.photo) }) : null;
          box.append(h('div', { class: 'sw-ev' }, h('div', { class: 'ic', text: ic }), h('div', { class: 'grow' }, h('b', { text: nm + (hail ? ' — ' + hail : '') + (e.hailCm ? ` (${e.hailCm} cm)` : '') }),
            h('div', { class: 'small muted', text: `${new Date(e.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}${e.mins ? ' · ' + e.mins + ' min' : ''}${e.place ? ' · ' + e.place : ''}${e.wind ? ' · wind ~' + e.wind + ' km/h' + (e.windFrom ? ' from ' + e.windFrom : '') : ''}` }),
            e.notes ? h('div', { class: 'small', style: { marginTop: '4px', whiteSpace: 'pre-wrap' }, text: e.notes }) : null,
            e.wx ? h('div', { class: 'small muted', style: { marginTop: '4px' }, text: `Model at the time: CAPE ${e.wx.cape} · score ${e.wx.score} · ${e.wx.T} °C · gusts ${e.wx.gust} km/h` }) : null), img,
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } }, h('button', { class: 'btn', text: 'Share', onclick: () => share(e) }), h('button', { class: 'btn', text: 'Delete', onclick: async () => { if (!(await confirmBox('Delete this log entry?'))) return; await writeLog(l.filter(x => x !== e)); go('log'); } }))));
        }
      }
      function share(e) {
        const [ic, nm] = EV[e.type] || EV.other; const hail = e.hail ? (HAIL.find(x => x[0] === e.hail) || [, e.hail])[1] : '';
        const text = `${ic} ${nm}${hail ? ' — ' + hail : ''} · ${new Date(e.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}${e.place ? ' · ' + e.place : ''}${e.notes ? '\n' + e.notes : ''}`;
        const t = (window.TriShareTargets || []).find(x => x[1] === 'ChatTrimangees'); if (t) t[3]({ title: 'Storm report', text }); else { navigator.clipboard.writeText(text); Notify.push({ title: 'Copied the report' }); }
      }
      async function csv(l) {
        const rows = [['date', 'type', 'hail size', 'hail cm', 'minutes', 'place', 'wind km/h', 'wind from', 'notes', 'cape', 'score']].concat(l.map(e => [new Date(e.at).toISOString(), e.type, e.hail || '', e.hailCm || '', e.mins || '', e.place || '', e.wind || '', e.windFrom || '', (e.notes || '').replace(/\n/g, ' '), e.wx ? e.wx.cape : '', e.wx ? e.wx.score : '']));
        const p = `/Users/${me()}/Documents/Storm log ${new Date().toISOString().slice(0, 10)}.csv`;
        await API.write(p, rows.map(r => r.map(v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(',')).join('\n'));
        Notify.push({ app: 'StormWatch', title: 'Saved the storm log', body: p, actions: [{ label: 'Open', run: () => Tri.openFile(p) }] });
      }

      async function add() {
        const f = h('div', { class: 'sw-form' });
        const type = h('select', { class: 'select' }, Object.entries(EV).map(([k, [ic, n]]) => h('option', { value: k, text: ic + ' ' + n })));
        const hail = h('select', { class: 'select' }, h('option', { value: '', text: '—' }), HAIL.map(([k, n]) => h('option', { value: k, text: n })));
        const cm = h('input', { class: 'input', type: 'number', step: '0.1', min: '0', placeholder: 'e.g. 2' });
        const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
        const at = h('input', { class: 'input', type: 'datetime-local', value: now });
        const mins = h('input', { class: 'input', type: 'number', min: '0', placeholder: 'e.g. 5' });
        const place = h('input', { class: 'input', value: Settings.get('swPlace') || city().name });
        const wind = h('input', { class: 'input', type: 'number', min: '0', placeholder: 'e.g. 60' });
        const windFrom = h('select', { class: 'select' }, ['', 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map(v => h('option', { value: v, text: v || '—' })));
        const notes = h('textarea', { class: 'input', rows: 4, placeholder: 'What you saw: sky colour, thunder, visibility, temperature drop…' });
        let photo = null; const ph = h('span', { class: 'small muted', text: 'No photo' });
        const hailRow = [h('label', {}, 'Hail size', hail), h('label', {}, 'Biggest stone (cm)', cm)];
        type.onchange = () => hailRow.forEach(x => x.style.display = type.value === 'hail' ? '' : 'none');
        f.append(h('label', {}, 'What happened?', type), h('label', {}, 'When', at), ...hailRow, h('label', {}, 'How long (minutes)', mins), h('label', {}, 'Where', place), h('label', {}, 'Wind (km/h, your estimate)', wind), h('label', {}, 'Wind from', windFrom),
          h('label', { class: 'wide' }, 'Notes', notes), h('div', { class: 'wide', style: { display: 'flex', gap: '8px', alignItems: 'center' } }, h('button', { class: 'btn', text: '📷 Add a photo', onclick: async () => { const p = await Tri.filePicker({ title: 'Choose a photo', start: `/Users/${me()}/Pictures`, filter: ['jpg', 'jpeg', 'png', 'webp', 'heic'] }); if (p) { photo = p; ph.textContent = baseName(p); } } }), ph));
        main.append(h('h3', { style: { margin: '0 0 12px', fontSize: '15px' }, text: 'Log a storm event' }), f,
          h('div', { style: { display: 'flex', gap: '8px', marginTop: '14px' } }, h('button', { class: 'btn primary', text: 'Save', onclick: save }), h('button', { class: 'btn', text: 'Cancel', onclick: () => go('log') })),
          h('div', { class: 'small muted', style: { marginTop: '10px' }, text: 'The forecast model\'s storm numbers for that time are saved with it, so you can compare what happened with what was forecast.' }));
        async function save() {
          const t = new Date(at.value).getTime() || Date.now(); let wx = null;
          const d = TriStorm.data || await TriStorm.load(); if (d) { const i = d.hourly.time.findIndex(x => Math.abs(new Date(x).getTime() - t) < 1800e3 + 1); if (i >= 0) { const x = TriStorm.hour(i, d); wx = { cape: Math.round(x.cape), score: x.score, T: Math.round(x.T), gust: Math.round(x.gust), LI: x.LI, fz: x.fz }; } }
          Settings.set('swPlace', place.value.trim());
          const l = await readLog(); l.push({ id: Date.now().toString(36), at: t, type: type.value, hail: type.value === 'hail' ? hail.value : '', hailCm: type.value === 'hail' && cm.value ? +cm.value : null, mins: mins.value ? +mins.value : null, place: place.value.trim(), wind: wind.value ? +wind.value : null, windFrom: windFrom.value, notes: notes.value.trim(), photo, wx });
          await writeLog(l); Notify.push({ app: 'StormWatch', title: 'Logged', body: (EV[type.value] || EV.other)[1] }); go('log');
        }
        type.onchange();
      }

      async function stats() {
        const l = await readLog();
        if (!l.length) return main.append(h('div', { class: 'muted', text: 'Log some events first.' }));
        const by = {}; l.forEach(e => by[e.type] = (by[e.type] || 0) + 1);
        const hail = l.filter(e => e.type === 'hail'); const big = hail.reduce((a, e) => Math.max(a, e.hailCm || (HAIL.find(x => x[0] === e.hail) || [, , 0])[2]), 0);
        const months = Array(12).fill(0); l.forEach(e => months[new Date(e.at).getMonth()]++); const mx = Math.max(1, ...months);
        const t = (k, v) => h('div', { class: 'sw-tile' }, h('div', { class: 'k', text: k }), h('div', { class: 'v', text: v }));
        main.append(h('div', { class: 'sw-tiles' }, t('Events logged', l.length), t('Hail events', hail.length), t('Biggest hail', big ? big + ' cm' : '–'), t('First entry', new Date(Math.min(...l.map(e => e.at))).toLocaleDateString())));
        main.append(h('h3', { style: { margin: '18px 0 8px', fontSize: '14px' }, text: 'By type' }), h('div', {}, Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', margin: '4px 0' } }, h('span', { style: { width: '150px' }, text: (EV[k] || EV.other).join(' ') }), h('div', { style: { height: '10px', width: n / l.length * 300 + 'px', background: 'var(--accent)', borderRadius: '5px' } }), h('span', { class: 'small muted', text: n })))));
        main.append(h('h3', { style: { margin: '18px 0 8px', fontSize: '14px' }, text: 'By month' }), h('div', { style: { display: 'flex', gap: '6px', alignItems: 'flex-end', height: '120px' } }, months.map((n, i) => h('div', { style: { flex: 1, textAlign: 'center', fontSize: '11px' } }, h('div', { title: n, style: { height: n / mx * 95 + 'px', background: 'var(--accent)', borderRadius: '4px 4px 0 0', minHeight: '2px' } }), new Date(2026, i, 1).toLocaleDateString([], { month: 'short' })))));
      }
      go(page);
      const prev = win.onclose; win.onclose = () => { clearInterval(tick); prev && prev(); };
    } });

  // ============================================================ widgets for the Win+W board
  (window.TriWidgetsExtra = window.TriWidgetsExtra || []).push(
    async ({ closeFlyouts }) => {             // storm outlook
      const d = TriStorm.data || await Promise.race([TriStorm.load(), new Promise(r => setTimeout(() => r(null), 2500))]); if (!d) return null;
      const x = TriStorm.hour(TriStorm.nowIndex(d), d), w = TriStorm.window(d);
      return h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('weather', { tab: 'storm' }); } }, h('h4', { text: '⛈ Storm outlook' }),
        h('div', { style: { fontSize: '17px', fontWeight: 600, color: x.color }, text: x.level }), h('div', { class: 'muted small', text: `Score ${x.score} · CAPE ${Math.round(x.cape)} J/kg` }),
        h('div', { class: 'small', style: { marginTop: '6px' }, text: w ? `Storm window ${hhmm(w.start)}–${hhmm(new Date(new Date(w.end).getTime() + 3600e3))}` : 'No storm window today' }));
    },
    async ({ closeFlyouts }) => {             // rain in the next 2 hours
      const d = TriStorm.data; if (!d) return null; const r = TriStorm.rainSoon(d); if (!r || !r.vals.length) return null; const max = Math.max(1, ...r.vals.map(v => v.mm));
      return h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('weather', { tab: 'rain' }); } }, h('h4', { text: '🌧 Next 2 hours' }),
        h('div', { class: 'small', text: r.raining ? 'Raining now' : r.first ? 'Rain around ' + hhmm(r.first.t) : 'No rain expected' }), h('div', { class: 'tw-mini' }, r.vals.map(v => h('i', { style: { height: Math.max(2, v.mm / max * 100) + '%' } }))));
    },
    async ({ closeFlyouts }) => {             // TriGuard
      if (!window.TriGuard) return null; const s = await TriGuard.state(); if (!s.supported) return null;
      return h('div', { class: 'widget', onclick: () => { closeFlyouts(); Apps.open('triguard'); } }, h('h4', { text: '🛡 TriGuard' }),
        h('div', { class: 'small', text: !s.ready ? 'Not set up yet — click to set up' : s.quarantine ? `Protected · ${s.quarantine} in quarantine` : 'Protected · no threats' }),
        s.lastScan ? h('div', { class: 'muted small', text: `Last scan: ${new Date(s.lastScan.t).toLocaleDateString()}` }) : null);
    });
  // keep storm data fresh for the widgets and the live wallpaper
  setTimeout(() => me() && TriStorm.load().catch(() => {}), 20e3);
})();
