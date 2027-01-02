// TrimangeesOS Max 3.0.2 — Trimangees Sky: one home page for the sky apps (today's sky, storm outlook, rain soon,
// your sightings, and every sky app one click away), plus Storm Chase mode: radar, the storm outlook, where you are
// and one-tap sighting logs on one full screen. (CBLab stays as it is — it comes in GOOGOL.)
(function () {
  const { h, esc, Settings, Bus, Notify, Apps, WM } = Tri;
  const I = Icons; const me = () => Settings.user;
  const ti = (a, b, g) => (window.TriTileIcon || ((x, y, z) => z))(a, b, g);
  const css = h('style', { text: `
  .sky3 { flex: 1; overflow: auto; background: linear-gradient(180deg, #0c1a33, #16294d 40%, var(--win-content) 100%); color: #eef3ff; }
  .sky3 .in { max-width: 1100px; margin: 0 auto; padding: 22px 26px 40px; }
  .sky3 .hero { display: flex; gap: 20px; align-items: center; margin-bottom: 18px; } .sky3 .hero .t { font-size: 46px; font-weight: 700; line-height: 1; } .sky3 .hero .s { opacity: .8; }
  .sky3 .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; margin-bottom: 14px; }
  .sky3 .tile { background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.1); border-radius: 14px; padding: 14px 16px; } .sky3 .tile h3 { margin: 0 0 8px; font-size: 13px; font-weight: 600; opacity: .8; text-transform: uppercase; letter-spacing: .4px; }
  .sky3 .apps { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
  .sky3 .app { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,.06); cursor: default; } .sky3 .app:hover { background: rgba(255,255,255,.13); } .sky3 .app span:first-child { width: 30px; height: 30px; } .sky3 .app span:first-child svg, .sky3 .app span:first-child img { width: 30px; height: 30px; }
  .sky3 .meter { height: 10px; border-radius: 6px; background: rgba(255,255,255,.12); overflow: hidden; margin: 8px 0 4px; } .sky3 .meter i { display: block; height: 100%; border-radius: 6px; }
  .sky3 .log { display: flex; gap: 8px; align-items: center; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,.07); font-size: 13px; }
  .sky3 .sky-wrap { background: none !important; padding: 0 !important; }
  .chase { position: fixed; inset: 0; z-index: 2147482000; background: #05070c; color: #eef; display: grid; grid-template-columns: 1fr 330px; }
  .chase .map { position: relative; } .chase .side { padding: 16px; overflow: auto; border-left: 1px solid #1d2333; display: flex; flex-direction: column; gap: 12px; }
  .chase .box { background: #0e1320; border: 1px solid #1d2333; border-radius: 12px; padding: 12px 14px; } .chase .box h3 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: .4px; opacity: .7; }
  .chase .big { font: 700 34px/1 system-ui; } .chase .bar { position: absolute; left: 12px; right: 12px; bottom: 12px; z-index: 600; display: flex; gap: 8px; align-items: center; background: rgba(5,7,12,.8); padding: 8px 12px; border-radius: 10px; }
  .chase .quick { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; } .chase .quick button { padding: 10px 6px; border-radius: 10px; border: 1px solid #263048; background: #141b2c; color: #eef; font: inherit; font-size: 12.5px; }
  .chase .quick button:hover { background: #1e2740; } .chase .x { position: absolute; top: 12px; right: 12px; z-index: 700; }
  ` }); document.head.append(css);

  const SKYAPPS = [['weather', 'Weather'], ['atlas', 'Cloud Atlas'], ['skyid', 'Sky ID'], ['stormwatch', 'StormWatch'], ['cloudbook', 'The Cloud Book'], ['nightsky', 'Night Sky'], ['skyjournal', 'Sky Journal'], ['skyevents', 'Sky Events'], ['cloudquiz', 'Cloud Quiz'], ['cblab', 'CBLab']];
  const city = () => Settings.get('city') || { lat: 12.9698, lon: 77.75, name: 'Whitefield' };
  const hhmm = t => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  async function sightings() { try { return await API.readJSON(`/Users/${me()}/.tri/sky-log.json`, []); } catch { return []; } }
  async function addSighting(cloud, note) { const p = `/Users/${me()}/.tri/sky-log.json`; const l = await sightings(); l.unshift({ cloud, t: Date.now(), notes: note || '', place: city().name || '' }); await API.writeJSON(p, l); Bus.emit('sky:logged', cloud); Notify.push({ app: 'Trimangees Sky', title: 'Logged: ' + cloud, silent: true, timeout: 2500 }); }

  function stormTile(d) {
    const t = h('div', { class: 'tile' }, h('h3', { text: '⚡ Storm outlook (24 h)' }));
    if (!d) { t.append(h('div', { style: { opacity: .75 }, text: 'Needs the internet once — open Weather → Storm.' })); return t; }
    try { const i = TriStorm.nowIndex(d), x = TriStorm.hour(i, d), w = TriStorm.window(d);
      t.append(h('div', { style: { fontSize: '22px', fontWeight: 700 }, text: x.level }), h('div', { class: 'meter' }, h('i', { style: { width: x.score + '%', background: x.color } })), h('div', { style: { fontSize: '12.5px', opacity: .8 }, text: `Storm score ${x.score}/100 now` + (w ? ` · best chance ${hhmm(w.start)}–${hhmm(w.end)} (peak ${w.peak.score})` : ' · no storm window in the next 24 h') }));
    } catch { t.append(h('div', { text: 'Storm data not ready.' })); }
    return t;
  }
  function rainTile(d) {
    const t = h('div', { class: 'tile' }, h('h3', { text: '🌧 Next 2 hours' }));
    const r = d && TriStorm.rainSoon ? TriStorm.rainSoon(d) : null;
    if (!r || !r.vals || !r.vals.length) { t.append(h('div', { style: { opacity: .75 }, text: d ? 'No rain expected.' : 'Needs the internet once.' })); return t; }
    const max = Math.max(1, ...r.vals.map(v => v.mm)); const bars = h('div', { style: { display: 'flex', alignItems: 'flex-end', gap: '3px', height: '60px' } });
    r.vals.slice(0, 8).forEach(v => bars.append(h('div', { title: hhmm(v.time) + ' · ' + v.mm + ' mm', style: { flex: 1, height: Math.max(3, v.mm / max * 60) + 'px', background: '#60a5fa', borderRadius: '3px 3px 0 0' } })));
    t.append(bars, h('div', { style: { fontSize: '12px', opacity: .75, marginTop: '4px' }, text: r.text || (r.vals.some(v => v.mm > 0) ? 'Rain on the way' : 'Dry') })); return t;
  }

  Apps.register('skyhub', {
    name: 'Trimangees Sky', keywords: 'sky hub clouds storms weather sightings storm chase radar', icon: () => ti('#38bdf8', '#1e3a8a', '⛅'), width: 1120, height: 760, single: true,
    launch(win) {
      const m = h('div', { class: 'sky3' }); win.body.append(m);
      async function draw() {
        const w = window.TriWeather && TriWeather.get ? TriWeather.get() : null; const d = window.TriStorm ? (TriStorm.data || await TriStorm.load().catch(() => null)) : null;
        const c = w && w.current; const inner = h('div', { class: 'in' });
        inner.append(h('div', { class: 'hero' }, h('div', { style: { fontSize: '58px' }, text: c ? (c.precipitation > 0 ? '🌧' : c.cloud_cover > 70 ? '☁️' : c.cloud_cover > 30 ? '⛅' : '☀️') : '⛅' }),
          h('div', { style: { flex: 1 } }, h('div', { class: 't', text: c ? Math.round(c.temperature_2m) + '°' : '—' }), h('div', { class: 's', text: `${city().name || 'Your sky'} · ${c ? `cloud ${c.cloud_cover}% · wind ${Math.round(c.wind_speed_10m)} km/h` : 'no forecast yet (needs the internet once)'}` })),
          h('button', { class: 'btn primary', html: '⚡ Storm Chase mode', onclick: chase })));
        const g = h('div', { class: 'grid' }); g.append(stormTile(d), rainTile(d));
        const logs = await sightings(); const lt = h('div', { class: 'tile' }, h('h3', { text: `📓 Your sightings (${logs.length})` }));
        if (!logs.length) lt.append(h('div', { style: { opacity: .75 }, text: 'Nothing logged yet. Spot a cloud, then log it here or in Cloud Atlas.' }));
        logs.slice(0, 4).forEach(l => lt.append(h('div', { class: 'log' }, h('span', { style: { width: '44px', height: '30px', borderRadius: '6px', overflow: 'hidden', flex: 'none' }, html: window.TriClouds ? TriClouds.cloudArt(((TriClouds.find && TriClouds.find(l.cloud)) || TriClouds.CLOUDS[0])[5]) : '' }), h('b', { text: l.cloud, style: { flex: 1 } }), h('span', { style: { opacity: .7 }, text: new Date(l.t).toLocaleDateString() }))));
        lt.append(h('button', { class: 'btn', style: { marginTop: '8px' }, text: 'All sightings', onclick: () => Apps.open('atlas', { tab: 'log' }) })); g.append(lt);
        inner.append(g);
        if (window.TriSky && w) { const t = h('div', { class: 'tile', style: { marginBottom: '14px' } }, h('h3', { text: '👀 Clouds to look for' })); try { t.append(TriSky.cards(w, true)); } catch {} inner.append(t); }
        const at = h('div', { class: 'tile' }, h('h3', { text: '🧭 Sky apps' })); const apps = h('div', { class: 'apps' });
        SKYAPPS.filter(([id]) => Apps.get(id)).forEach(([id, n]) => apps.append(h('div', { class: 'app', onclick: () => Apps.open(id) }, h('span', { html: Apps.icon(id) }), h('span', { text: n }))));
        at.append(apps); inner.append(at);
        m.innerHTML = ''; m.append(inner);
      }
      draw(); const off = Bus.on('weather', () => win.el.isConnected && draw()); const off2 = Bus.on('sky:logged', () => win.el.isConnected && draw()); win.onclose = () => { off && off(); off2 && off2(); };
    }
  });

  // ---------------------------------------------------------------- Storm Chase mode
  async function chase() {
    if (document.querySelector('.chase')) return;
    const mapBox = h('div', { style: { position: 'absolute', inset: 0 } }); const bar = h('div', { class: 'bar' });
    const side = h('div', { class: 'side' }); const el = h('div', { class: 'chase' }, h('div', { class: 'map' }, mapBox, bar), side, h('button', { class: 'btn x', text: '✕ Exit (Esc)', onclick: () => end() }));
    document.body.append(el); let timer = null, tick = null;
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); end(); } }; addEventListener('keydown', key, true);
    function end() { clearInterval(timer); clearInterval(tick); removeEventListener('keydown', key, true); el.remove(); }
    // the map: where you are + radar
    const c = city(); let here = { lat: c.lat, lon: c.lon, by: c.name || 'your city' };
    let L; try { L = await TriLib.leaflet(); } catch { mapBox.append(h('div', { style: { padding: '30px' }, text: 'The map could not load.' })); }
    let map = null;
    if (L) { map = L.map(mapBox, { zoomControl: true, attributionControl: true }).setView([here.lat, here.lon], 8);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19, attribution: '© OpenStreetMap, © CARTO' }).addTo(map);
      let me1 = L.circleMarker([here.lat, here.lon], { radius: 8, color: '#fff', weight: 2, fillColor: '#ff8a3d', fillOpacity: 1 }).addTo(map).bindTooltip('You');
      if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { here = { lat: p.coords.latitude, lon: p.coords.longitude, by: 'GPS / Wi-Fi' }; me1.setLatLng([here.lat, here.lon]); map.setView([here.lat, here.lon], 8); drawSide(); }, () => {}, { timeout: 8000 });
      let frames = [], layers = [], k = 0, playing = true; const play = h('button', { class: 'btn', text: '⏸', onclick: () => { playing = !playing; play.textContent = playing ? '⏸' : '▶'; } }); const label = h('span', { style: { minWidth: '110px' } });
      bar.append(play, h('b', { text: 'Radar' }), label);
      try { const r = await API.get('/api/v29/fetch?url=' + encodeURIComponent('https://api.rainviewer.com/public/weather-maps.json')); if (!r.ok) throw new Error('offline'); const j = JSON.parse(r.body);
        frames = [...j.radar.past, ...(j.radar.nowcast || []).map(f => ({ ...f, nowcast: true }))];
        layers = frames.map(f => L.tileLayer(`${j.host}${f.path}/256/{z}/{x}/{y}/4/1_1.png`, { opacity: 0, maxNativeZoom: 7, maxZoom: 19, attribution: 'RainViewer' }).addTo(map));
        const show = i => { k = i; layers.forEach((l, q) => l.setOpacity(q === i ? .75 : 0)); const f = frames[i]; label.textContent = f ? (f.nowcast ? 'Forecast ' : '') + hhmm(f.time * 1000) : ''; };
        show(j.radar.past.length - 1); timer = setInterval(() => { if (playing && frames.length) show((k + 1) % frames.length); }, 700);
      } catch (e) { label.textContent = 'Radar not available (' + e.message + ')'; }
    }
    // the side: outlook, where you are, clock, one-tap sightings
    const quick = ['Cumulonimbus incus', 'Shelf / arcus', 'Mammatus', 'Cumulus congestus', 'Hail', 'Lightning', 'Virga', 'Rainbow'];
    async function drawSide() {
      const d = window.TriStorm ? (TriStorm.data || await TriStorm.load().catch(() => null)) : null; side.innerHTML = '';
      const clock = h('div', { class: 'big', text: hhmm(Date.now()) }); side.append(h('div', { class: 'box' }, h('h3', { text: 'Now' }), clock, h('div', { style: { fontSize: '12px', opacity: .7 }, text: `You: ${here.lat.toFixed(3)}, ${here.lon.toFixed(3)} (${here.by})` })));
      clearInterval(tick); tick = setInterval(() => { clock.textContent = hhmm(Date.now()); }, 15000);
      const ob = h('div', { class: 'box' }, h('h3', { text: 'Storm outlook' }));
      if (d) { try { const x = TriStorm.hour(TriStorm.nowIndex(d), d), w = TriStorm.window(d); ob.append(h('div', { class: 'big', style: { color: x.color }, text: x.score + '' }), h('div', { text: x.level }), h('div', { style: { fontSize: '12px', opacity: .75, marginTop: '4px' }, text: w ? `Best chance ${hhmm(w.start)}–${hhmm(w.end)}` : 'No storm window in the next 24 h' })); } catch { ob.append(h('div', { text: 'Not ready' })); } }
      else ob.append(h('div', { style: { opacity: .7 }, text: 'Needs the internet once.' }));
      side.append(ob);
      const qb = h('div', { class: 'quick' }); quick.forEach(q => qb.append(h('button', { text: q, onclick: () => addSighting(q, 'Storm Chase') })));
      side.append(h('div', { class: 'box' }, h('h3', { text: 'Log what you see (one tap)' }), qb));
      side.append(h('div', { class: 'box', style: { fontSize: '12.5px', lineHeight: 1.5, opacity: .85 } }, h('h3', { text: 'Stay safe' }), h('div', { text: 'Watch from indoors or a car. When you hear thunder, lightning can reach you — go inside. Never drive into flooded roads.' })));
    }
    drawSide();
  }
  window.TriSkyHub = { open: () => Apps.open('skyhub'), chase, log: addSighting };
  // the Sky & TriHub settings group links here too
  Bus.on('signedin', () => { const p = Settings.get('startPinned') || []; if (!Settings.get('skyhubPinned302') && !p.includes('skyhub')) { Settings.set('startPinned', ['skyhub', ...p]); Settings.set('skyhubPinned302', true); } });
})();
