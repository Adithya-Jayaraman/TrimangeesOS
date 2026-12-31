// Simulations and visual toys for the TrimangeesStore library (each run() is copied into its own HTML file)
const X = (id, name, icon, cat, c1, c2, desc, run) => ({ id, name, icon, cat, c1, c2, desc, kind: 'custom', run });
module.exports = [
  X('lightningsim', 'Lightning Generator', '⚡', 'Lightning', '#ffd23d', '#5d7bff', 'Click the sky to make lightning strike', (root, K, app) => {
    let sound = true, auto = false; const bolts = []; let flash = 0;
    K.top(app, root, K.btn('🔊 Sound on', e => { sound = !sound; e.target.textContent = sound ? '🔊 Sound on' : '🔇 Sound off'; }), K.btn('Auto storm: off', e => { auto = !auto; e.target.textContent = 'Auto storm: ' + (auto ? 'on' : 'off'); }));
    const st = K.stage(root); let next = 0;
    const strike = (x, w, h) => { const y2 = h * .86 + K.rand(-10, 10); const main = K.bolt(x + K.rand(-80, 80), 0, x, y2, Math.max(60, h / 6), 7); const br = []; for (let i = 0; i < K.int(2, 5); i++) { const p = main[K.int(10, main.length - 20)]; br.push(K.bolt(p[0], p[1], p[0] + K.rand(-200, 200), p[1] + K.rand(60, 220), 40, 5)); } bolts.push({ main, br, life: 1 }); flash = 1; if (sound) K.thunder(K.rand(.5, 6)); };
    const cv = K.canvas(st, (x, w, h, t, dt) => {
      K.sky(x, w, h, '#05060f', '#1b1d3a'); if (flash > 0) { x.fillStyle = `rgba(200,210,255,${flash * .35})`; x.fillRect(0, 0, w, h); flash -= dt * 3; }
      for (let i = 0; i < 6; i++) K.cloud(x, (i * w / 5 + t * 8) % (w + 200) - 100, 50 + (i % 2) * 30, 1.6, .25 + flash * .4, '120,120,150');
      for (const b of bolts) { x.globalAlpha = Math.max(0, b.life); K.drawBolt(x, b.main, 3); b.br.forEach(p => K.drawBolt(x, p, 1.4)); b.life -= dt * 2.2; }
      x.globalAlpha = 1; while (bolts.length && bolts[0].life <= 0) bolts.shift();
      x.fillStyle = '#05060a'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * w, h * .88 - Math.abs(Math.sin(i * 1.3)) * 18 - (i % 7 === 3 ? 40 : 0)); x.lineTo(w, h); x.fill();
      if (auto && t > next) { next = t + K.rand(.6, 3); strike(K.rand(50, w - 50), w, h); }
    });
    cv.c.addEventListener('click', e => { const r = cv.c.getBoundingClientRect(); strike(e.clientX - r.left, cv.w, cv.h); });
    st.append(K.el('div', { class: 'k-hud' }, K.el('span', { class: 'k-pill', text: 'Click anywhere to strike' })));
  }),
  X('thunderlab', 'Thunder Maker', '🔊', 'Lightning', '#5d7bff', '#9b6bff', 'Hear how thunder changes with distance', (root, K, app) => {
    K.top(app, root); const b = K.body(root); let d = 2;
    const info = K.el('div', { class: 'k-note' }); const big = K.el('div', { class: 'k-big' });
    const upd = () => { big.textContent = `${d} km away`; info.innerHTML = `Thunder arrives about <b>${(d / .343).toFixed(1)} seconds</b> after the flash. ${d < 1 ? 'Very close: a sharp CRACK, then a loud boom.' : d < 5 ? 'Close: a loud crash that rolls on.' : d < 12 ? 'A deep rumble that rolls for a long time.' : 'Barely heard — a soft low grumble.'}`; };
    const flash = K.el('div', { style: { height: '160px', borderRadius: '14px', background: '#0b0d1a', margin: '14px 0', transition: 'background .1s' } });
    b.append(K.el('div', { class: 'k-card' }, big, K.slider('Distance (km) ', .2, 20, d, .1, v => { d = v; upd(); }), flash, K.btn('⚡ Flash!', () => { flash.style.background = '#e8ecff'; setTimeout(() => flash.style.background = '#0b0d1a', 90); setTimeout(() => K.thunder(d), d / .343 * 1000); }, true), info));
    upd();
  }),
  X('rainsounds', 'Rain & Thunder Mixer', '🌧️', 'Sounds & relax', '#3d6bd8', '#2bd4c9', 'Mix rain, wind and thunder to relax or focus', (root, K, app) => {
    K.top(app, root); K.keepSound = true; const b = K.body(root); let on = false, nodes = {}, thunderT = null; const lv = { rain: .6, heavy: .2, wind: .25, thunder: .4 };
    const make = () => { const a = K.audio(); const mk = (brown, type, freq, q) => { const s = a.createBufferSource(); s.buffer = K.noise(4, brown); s.loop = true; const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || .7; const g = a.createGain(); s.connect(f).connect(g).connect(a.destination); s.start(); return { s, g, f }; };
      nodes = { rain: mk(false, 'highpass', 900), heavy: mk(true, 'lowpass', 1200), wind: mk(true, 'bandpass', 300, .5) }; for (const k in nodes) nodes[k].g.gain.value = lv[k] * .5;
      const tick = () => { if (!on) return; if (Math.random() < lv.thunder) K.thunder(K.rand(1, 12), lv.thunder + .2); thunderT = setTimeout(tick, K.rand(6000, 20000)); }; thunderT = setTimeout(tick, 3000);
      let t = 0; const wob = setInterval(() => { if (!on) return clearInterval(wob); t += .1; nodes.wind.f.frequency.value = 250 + Math.sin(t) * 120 + Math.sin(t * 2.7) * 60; }, 100); };
    const stop = () => { on = false; clearTimeout(thunderT); for (const k in nodes) nodes[k].s.stop(); nodes = {}; };
    const play = K.btn('▶ Play', () => { if (on) { stop(); play.textContent = '▶ Play'; } else { on = true; make(); play.textContent = '⏸ Pause'; } }, true);
    const sl = (k, label) => K.slider(label + ' ', 0, 1, lv[k], .05, v => { lv[k] = v; if (nodes[k]) nodes[k].g.gain.value = v * .5; });
    let timer = null; const tsel = K.el('select', { class: 'k-in', onchange: e => { clearTimeout(timer); if (+e.target.value) timer = setTimeout(() => { if (on) { stop(); play.textContent = '▶ Play'; } }, +e.target.value * 60000); } }, [['0', 'No timer'], ['15', 'Stop after 15 min'], ['30', '30 min'], ['60', '1 hour']].map(([v, t]) => K.el('option', { value: v, text: t })));
    b.append(K.el('div', { class: 'k-card', style: { maxWidth: '520px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '14px' } }, K.el('div', { style: { fontSize: '60px', textAlign: 'center' }, text: '🌧️' }), play, sl('rain', '💧 Light rain'), sl('heavy', '🌊 Heavy rain'), sl('wind', '🌬️ Wind'), sl('thunder', '⛈️ Thunder'), tsel));
  }),
  X('rainwindow', 'Rain on Glass', '🪟', 'Sounds & relax', '#2c4a8a', '#8cc2ff', 'Watch raindrops trickle down a window', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let drops = [], rate = 40; const bg = K.el('canvas');
    const cv = K.canvas(st, (x, w, h, t, dt) => {
      if (bg.width !== Math.ceil(w)) { bg.width = Math.ceil(w); bg.height = Math.ceil(h); const b = bg.getContext('2d'); const g = b.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#24324f'); g.addColorStop(1, '#4a5f86'); b.fillStyle = g; b.fillRect(0, 0, w, h); b.filter = 'blur(6px)'; for (let i = 0; i < 14; i++) { b.fillStyle = `rgba(255,${190 + i * 4},120,.12)`; b.beginPath(); b.arc((i * 137) % w, h * .7 + (i * 53) % (h * .3), 30 + (i * 7) % 40, 0, 7); b.fill(); } } x.drawImage(bg, 0, 0, w, h);
      if (Math.random() < rate * dt) drops.push({ x: Math.random() * w, y: Math.random() * h * .8, r: K.rand(1.5, 5), v: 0, stuck: K.rand(.2, 2) });
      for (const d of drops) { d.stuck -= dt; if (d.stuck < 0 && d.r > 2.8) { d.v = Math.min(220, d.v + 300 * dt); d.y += d.v * dt; d.x += Math.sin(d.y / 20) * .3; if (Math.random() < .3) drops.push({ x: d.x, y: d.y - d.r, r: d.r * .35, v: 0, stuck: 99, trail: 1 }); }
        x.fillStyle = 'rgba(200,225,255,.35)'; x.beginPath(); x.ellipse(d.x, d.y, d.r, d.r * 1.15, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(d.x - d.r * .3, d.y - d.r * .35, d.r * .3, 0, 7); x.fill(); }
      for (let i = 0; i < drops.length; i++) for (let j = i + 1; j < Math.min(drops.length, i + 12); j++) { const a = drops[i], b = drops[j]; if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) { a.r = Math.min(7, Math.sqrt(a.r * a.r + b.r * b.r)); b.dead = 1; } }
      drops = drops.filter(d => !d.dead && d.y < h + 20).slice(-260);
    });
    K.ctl(root, K.slider('Rain ', 5, 120, rate, 1, v => rate = v));
  }),
  X('cloudmaker', 'Cloud Generator', '🌥️', 'Clouds', '#8cc2ff', '#ffb36b', 'Make endless procedural skies', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let cover = .5, wind = .3, mood = 'day', N = K.noise2(); const off = K.el('canvas', { width: 160, height: 90 }); const ox = off.getContext('2d'); const img = ox.createImageData(160, 90);
    const skies = { day: ['#3d7be0', '#a9d2ff', [255, 255, 255], [190, 200, 220]], sunset: ['#2a2a6a', '#ff9a5c', [255, 214, 190], [140, 90, 120]], storm: ['#2a3140', '#59657a', [170, 175, 190], [70, 75, 90]] };
    K.canvas(st, (x, w, h, t) => {
      const [top, bot, lit, shade] = skies[mood]; K.sky(x, w, h, top, bot);
      for (let j = 0; j < 90; j++) for (let i = 0; i < 160; i++) { const n = N(i / 40 + t * wind * .3, j / 40, 4) + (1 - j / 90) * .08; const a = K.clamp((n - (1 - cover) * .75 - .12) * 3.2, 0, 1); const s = K.clamp(N(i / 40 + t * wind * .3 + .05, j / 40 + .08, 2) * 1.4 - .3, 0, 1); const k = (j * 160 + i) * 4;
        img.data[k] = lit[0] * (1 - s) + shade[0] * s; img.data[k + 1] = lit[1] * (1 - s) + shade[1] * s; img.data[k + 2] = lit[2] * (1 - s) + shade[2] * s; img.data[k + 3] = a * 255; }
      ox.putImageData(img, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(off, 0, 0, w, h);
    }, { dpr: 1, fps: 20 });
    K.ctl(root, K.slider('Cloud cover ', .05, 1, cover, .01, v => cover = v), K.slider('Wind ', 0, 2, wind, .05, v => wind = v), K.el('select', { class: 'k-in', onchange: e => mood = e.target.value }, ['day', 'sunset', 'storm'].map(m => K.el('option', { value: m, text: m[0].toUpperCase() + m.slice(1) }))), K.btn('New sky', () => N = K.noise2()));
  }),
  X('tornadosim', 'Tornado Vortex', '🌪️', 'Wind', '#8b96b0', '#2c4a8a', 'A swirling particle tornado you can steer', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let spin = 1, P = [], cx = 0;
    const cv = K.canvas(st, (x, w, h, t, dt) => {
      K.sky(x, w, h, '#3a4152', '#8a8f86'); if (!cx) cx = w / 2; x.fillStyle = '#4b5a3a'; x.fillRect(0, h * .85, w, h * .15);
      x.fillStyle = 'rgba(40,44,56,.85)'; x.beginPath(); x.ellipse(cx, h * .08, w * .45, h * .13, 0, 0, 7); x.fill();
      for (let i = 0; i < 18; i++) P.push({ a: Math.random() * 7, y: h * .85, s: K.rand(.6, 1.4) });
      x.fillStyle = 'rgba(120,110,95,.55)';
      for (const p of P) { p.y -= 90 * p.s * dt; p.a += spin * 6 * dt * p.s; const f = (h * .85 - p.y) / (h * .8); const r = 14 + f * f * w * .16; const px = cx + Math.sin(p.y / 60 + t) * 18 * (1 - f) + Math.cos(p.a) * r, depth = Math.sin(p.a); x.globalAlpha = .25 + .35 * (depth + 1) / 2; x.fillRect(px, p.y, 3 + depth * 1.5, 3 + depth * 1.5); }
      x.globalAlpha = 1; P = P.filter(p => p.y > h * .1).slice(-1400);
      for (let i = 0; i < 25; i++) { const a = t * 3 + i; x.fillStyle = 'rgba(110,95,75,.35)'; x.beginPath(); x.arc(cx + Math.cos(a) * (40 + i * 3), h * .86 + Math.sin(a) * 8, 6, 0, 7); x.fill(); }
    });
    cv.c.addEventListener('mousemove', e => { const r = cv.c.getBoundingClientRect(); cx += (e.clientX - r.left - cx) * .05; });
    K.ctl(root, K.slider('Spin ', .2, 3, spin, .1, v => spin = v), K.el('span', { class: 'k-mut k-sm', text: 'Move the mouse to steer it. Real tornadoes spin anticlockwise in the Northern Hemisphere (mostly).' }));
  }),
  X('parcel', 'Rising Air Parcel', '🎈', 'Clouds', '#ff8a3d', '#5d7bff', 'Watch a bubble of air rise, cool and become a cloud', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let T0 = 32, Td0 = 22, y = 0, run = true;
    const cv = K.canvas(st, (x, w, h, t, dt) => {
      K.sky(x, w, h, '#2f5fc0', '#a9d2ff'); const top = 6000, px = m => h - 40 - m / top * (h - 80); const lcl = Math.max(0, (T0 - Td0) * 125);
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '12px sans-serif'; for (let m = 0; m <= top; m += 1000) { x.beginPath(); x.moveTo(50, px(m)); x.lineTo(w, px(m)); x.stroke(); x.fillText(m / 1000 + ' km', 8, px(m) + 4); }
      x.setLineDash([6, 6]); x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(50, px(lcl)); x.lineTo(w, px(lcl)); x.stroke(); x.setLineDash([]); x.fillText('Cloud base (condensation level) ' + Math.round(lcl) + ' m', 60, px(lcl) - 6);
      if (run) y = Math.min(top, y + 400 * dt);
      const T = y < lcl ? T0 - 9.8 * y / 1000 : T0 - 9.8 * lcl / 1000 - 6 * (y - lcl) / 1000; const Td = y < lcl ? Td0 - 1.8 * y / 1000 : T;
      if (y > lcl) for (let m = lcl; m < y; m += 120) K.cloud(x, w * .6 + Math.sin(m) * 20, px(m), .9 + (m - lcl) / 3000, .85);
      const pX = w * .6, pY = px(y); x.fillStyle = y < lcl ? 'rgba(255,140,80,.85)' : 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(pX, pY, 22, 0, 7); x.fill();
      x.fillStyle = '#111'; x.font = 'bold 12px sans-serif'; x.textAlign = 'center'; x.fillText(T.toFixed(1) + '°', pX, pY + 4); x.textAlign = 'left';
      x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(w - 250, 14, 236, 92); x.fillStyle = '#fff'; x.font = '13px sans-serif';
      [`Height: ${Math.round(y)} m`, `Parcel temperature: ${T.toFixed(1)} °C`, `Dew point: ${Td.toFixed(1)} °C`, y < lcl ? 'Dry: cooling 9.8 °C per km' : '☁️ Saturated: cooling ~6 °C per km'].forEach((s, i) => x.fillText(s, w - 238, 36 + i * 20));
      if (y >= top) run = false;
    });
    K.ctl(root, K.slider('Ground temp (°C) ', 15, 45, T0, 1, v => { T0 = v; y = 0; run = true; }), K.slider('Dew point (°C) ', 0, 30, Td0, 1, v => { Td0 = v; y = 0; run = true; }), K.btn('Launch again', () => { y = 0; run = true; }, true));
  }),
  X('watercycle', 'The Water Cycle', '♻️', 'Rain & snow', '#36c98e', '#3d9bff', 'Evaporation, condensation, rain and runoff, animated', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); const steps = ['☀️ Evaporation — the sun heats the sea and water rises as invisible vapour.', '☁️ Condensation — the vapour cools as it rises and forms cloud droplets.', '🌧️ Precipitation — droplets grow and fall as rain (or snow on mountains).', '🏞️ Collection — rivers and groundwater carry the water back to the sea.']; const cap = K.el('div', { class: 'k-pill', style: { fontSize: '15px' } }); st.append(K.el('div', { class: 'k-hud' }, cap));
    K.canvas(st, (x, w, h, t) => {
      K.sky(x, w, h, '#4a8be8', '#cfe6ff'); const s = Math.floor(t / 4) % 4; cap.textContent = steps[s];
      x.fillStyle = '#ffd23d'; x.beginPath(); x.arc(w * .12, h * .15, 38, 0, 7); x.fill();
      x.fillStyle = '#2f6fc4'; x.fillRect(0, h * .75, w * .45, h * .25); x.fillStyle = '#5a8f3a'; x.beginPath(); x.moveTo(w * .45, h); x.lineTo(w * .45, h * .75); x.lineTo(w * .7, h * .35); x.lineTo(w * .85, h * .55); x.lineTo(w, h * .4); x.lineTo(w, h); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(w * .66, h * .41); x.lineTo(w * .7, h * .35); x.lineTo(w * .74, h * .41); x.fill();
      x.strokeStyle = '#5fb0ff'; x.lineWidth = 6; x.beginPath(); x.moveTo(w * .78, h * .5); x.quadraticCurveTo(w * .6, h * .7, w * .44, h * .78); x.stroke();
      for (let i = 0; i < 20; i++) { const yy = h * .75 - ((t * 40 + i * 30) % (h * .45)); x.fillStyle = `rgba(255,255,255,${s === 0 ? .6 : .2})`; x.beginPath(); x.arc(w * .08 + i * w * .018, yy, 3, 0, 7); x.fill(); }
      const cl = Math.min(1, (t % 16) / 8 + .3); K.cloud(x, w * .3 + (t * 10) % (w * .3), h * .2, 1.4, s >= 1 ? .95 : .5 * cl); K.cloud(x, w * .62, h * .18, 1.6, s >= 1 ? .9 : .4, s === 2 ? '170,180,200' : '255,255,255');
      if (s === 2) for (let i = 0; i < 40; i++) { const xx = w * .55 + (i * 17) % (w * .18), yy = h * .25 + ((t * 300 + i * 41) % (h * .3)); x.strokeStyle = 'rgba(80,130,220,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx - 2, yy + 10); x.stroke(); }
      if (s === 3) for (let i = 0; i < 8; i++) { const f = ((t * .4 + i / 8) % 1); x.fillStyle = '#bfe2ff'; x.beginPath(); x.arc(w * .78 - f * w * .34, h * .5 + f * h * .28 - Math.sin(f * 3) * 20, 5, 0, 7); x.fill(); }
    });
  }),
  X('aurora', 'Aurora Maker', '🌌', 'Sky & optics', '#36c98e', '#9b6bff', 'Paint glowing northern lights', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let hue = 140, act = .6; const stars = Array.from({ length: 200 }, () => [Math.random(), Math.random() * .7, Math.random()]); const off = K.el('canvas'); const ox = off.getContext('2d');
    K.canvas(st, (x, w, h, t) => {
      K.sky(x, w, h, '#02030a', '#0b1530'); for (const [a, b, c] of stars) { x.fillStyle = `rgba(255,255,255,${.3 + .7 * Math.abs(Math.sin(t + c * 9))})`; x.fillRect(a * w, b * h, 1.5, 1.5); }
      const W4 = Math.ceil(w / 4), H4 = Math.ceil(h / 4); if (off.width !== W4) { off.width = W4; off.height = H4; } ox.clearRect(0, 0, W4, H4); ox.save(); ox.scale(.25, .25); const X0 = x; { const x = ox; x.globalCompositeOperation = 'lighter';
      for (let band = 0; band < 3; band++) for (let i = 0; i < w; i += 12) { const base = h * (.35 + band * .08) + Math.sin(i / 140 + t * .5 + band) * 40 * act + Math.sin(i / 50 - t * .8) * 12; const len = (90 + Math.sin(i / 70 + t + band * 2) * 60) * act + 40; const g = x.createLinearGradient(0, base - len, 0, base); const hh = hue + band * 30 + Math.sin(i / 200 + t * .3) * 20; g.addColorStop(0, `hsla(${hh + 120},90%,60%,0)`); g.addColorStop(.6, `hsla(${hh},90%,55%,${.10 * act})`); g.addColorStop(1, `hsla(${hh},95%,65%,${.25 * act})`); x.fillStyle = g; x.fillRect(i, base - len, 12, len); } }
      ox.restore(); x.globalCompositeOperation = 'lighter'; x.drawImage(off, 0, 0, w, h); x.globalCompositeOperation = 'source-over'; void X0; x.fillStyle = '#02030a'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 30; i++) x.lineTo(i / 30 * w, h * .85 - (i % 3 === 0 ? 30 : 0) - Math.random() * 2); x.lineTo(w, h); x.fill();
    });
    K.ctl(root, K.slider('Colour ', 0, 360, hue, 1, v => hue = v), K.slider('Activity ', .2, 1.5, act, .05, v => act = v), K.el('span', { class: 'k-mut k-sm', text: 'Real aurora: charged particles from the sun hit oxygen (green, red) and nitrogen (blue, purple) 100–300 km up.' }));
  }),
  X('rainbowlab', 'Rainbow Lab', '🌈', 'Sky & optics', '#ff5f6d', '#3d9bff', 'Move the sun and see where the rainbow appears', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let sun = 20;
    K.canvas(st, (x, w, h) => {
      K.sky(x, w, h, '#4b7fd8', '#bcdcff'); const hor = h * .72; const ax = w * .5, ay = hor + Math.tan(sun * Math.PI / 180) * (h * .9); const R = h * .9 * Math.tan(42 * Math.PI / 180);
      x.save(); x.beginPath(); x.rect(0, 0, w, hor); x.clip(); x.lineWidth = R * .045; ['#ff3b3b', '#ff9a2e', '#ffe23d', '#4fd15a', '#3d8bff', '#6a4bff', '#a64bff'].forEach((c, i) => { x.strokeStyle = c; x.globalAlpha = .55; x.beginPath(); x.arc(ax, ay, R - i * R * .045, 0, 7); x.stroke(); }); x.globalAlpha = .25; ['#a64bff', '#6a4bff', '#3d8bff', '#4fd15a', '#ffe23d', '#ff9a2e', '#ff3b3b'].forEach((c, i) => { x.strokeStyle = c; x.lineWidth = R * .035; x.beginPath(); x.arc(ax, ay, R * 1.22 - i * R * .035, 0, 7); x.stroke(); }); x.restore(); x.globalAlpha = 1;
      x.fillStyle = '#5a8f3a'; x.fillRect(0, hor, w, h - hor); x.fillStyle = '#ffd23d'; x.beginPath(); x.arc(w - 60, hor - sun * 4, 26, 0, 7); x.fill();
      x.fillStyle = '#222'; x.beginPath(); x.arc(w * .5, hor + 30, 9, 0, 7); x.fill(); x.fillRect(w * .5 - 4, hor + 38, 8, 26);
      x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(12, 12, 330, 54); x.fillStyle = '#fff'; x.font = '13px sans-serif'; x.fillText(`Sun ${sun}° above the horizon`, 24, 34); x.fillText(sun >= 42 ? 'No rainbow: the sun is too high (above 42°)' : `Rainbow top: ${42 - sun}° above the horizon`, 24, 54);
    });
    K.ctl(root, K.slider('Sun height (°) ', 0, 60, sun, 1, v => sun = v), K.el('span', { class: 'k-mut k-sm', text: 'The bow is a circle 42° around the point opposite the sun. The fainter second bow is at 51° with colours reversed.' }));
  }),
  X('snowflake', 'Snowflake Maker', '❄️', 'Rain & snow', '#e6f3ff', '#5d7bff', 'Draw one arm — get a six-sided snowflake', (root, K, app) => {
    K.top(app, root, K.btn('Clear', () => { strokes = []; }), K.btn('Random', () => { strokes = []; for (let i = 0; i < 6; i++) { const r = K.rand(.1, .9); strokes.push([[r, 0], [r + K.rand(.05, .2), K.rand(.05, .2)]]); } strokes.push([[0, 0], [1, 0]]); }));
    const st = K.stage(root); let strokes = [[[0, 0], [1, 0]], [[.5, 0], [.65, .12]], [[.5, 0], [.65, -.12]]], cur = null;
    const cv = K.canvas(st, (x, w, h) => {
      K.sky(x, w, h, '#0d1c3a', '#24406e'); const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .42; x.strokeStyle = '#eaf6ff'; x.lineWidth = 3; x.lineCap = 'round'; x.shadowColor = '#9fd4ff'; x.shadowBlur = 12;
      for (let k = 0; k < 6; k++) for (const m of [1, -1]) { x.save(); x.translate(cx, cy); x.rotate(k * Math.PI / 3); x.scale(1, m); for (const s of [...strokes, cur].filter(Boolean)) { x.beginPath(); s.forEach(([a, b], i) => i ? x.lineTo(a * R, b * R) : x.moveTo(a * R, b * R)); x.stroke(); } x.restore(); }
      x.shadowBlur = 0;
    });
    const pos = e => { const r = cv.c.getBoundingClientRect(); const cx = r.width / 2, cy = r.height / 2, R = Math.min(r.width, r.height) * .42; let dx = (e.clientX - r.left - cx) / R, dy = (e.clientY - r.top - cy) / R; const a = Math.atan2(dy, dx), d = Math.hypot(dx, dy); let a2 = ((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3); if (a2 > Math.PI / 6) a2 = Math.PI / 3 - a2; return [d * Math.cos(a2), d * Math.sin(a2)]; };
    cv.c.addEventListener('mousedown', e => cur = [pos(e)]); cv.c.addEventListener('mousemove', e => cur && cur.push(pos(e))); addEventListener('mouseup', () => { if (cur) strokes.push(cur); cur = null; });
    st.append(K.el('div', { class: 'k-hud' }, K.el('span', { class: 'k-pill', text: 'Draw with the mouse — every line is copied 12 times' })));
  }),
  X('lichtenberg', 'Lightning Art', '🎆', 'Lightning', '#9b6bff', '#2bd4c9', 'Grow branching Lichtenberg figures', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let pts = [], hue = 200;
    const reset = (w, h) => { pts = [{ x: w / 2, y: h / 2, a: 0, g: 0, alive: true, gen: 0 }]; };
    const cv = K.canvas(st, (x, w, h, t, dt) => {
      if (!pts.length) { reset(w, h); x.fillStyle = '#05060c'; x.fillRect(0, 0, w, h); }
      for (let n = 0; n < 6; n++) for (const p of pts.filter(p => p.alive).slice(-120)) {
        const na = p.a + K.rand(-.6, .6), step = 4; const nx = p.x + Math.cos(na) * step, ny = p.y + Math.sin(na) * step;
        x.strokeStyle = `hsla(${hue + p.gen * 6},90%,${70 - p.gen * 3}%,.8)`; x.lineWidth = Math.max(.4, 2.5 - p.gen * .25); x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(nx, ny); x.stroke();
        p.x = nx; p.y = ny; p.a = na; p.g++; if (nx < 0 || ny < 0 || nx > w || ny > h || p.g > 80 + Math.random() * 60) p.alive = false;
        if (Math.random() < .05 && pts.length < 3000) pts.push({ x: nx, y: ny, a: na + K.rand(-1.2, 1.2), g: 0, alive: true, gen: p.gen + 1 });
      }
      if (pts.length === 1 && pts[0].g === 0) for (let i = 0; i < 6; i++) pts.push({ x: w / 2, y: h / 2, a: i / 6 * 7, g: 0, alive: true, gen: 0 });
    });
    cv.c.addEventListener('click', e => { const r = cv.c.getBoundingClientRect(); for (let i = 0; i < 6; i++) pts.push({ x: e.clientX - r.left, y: e.clientY - r.top, a: i / 6 * 7, g: 0, alive: true, gen: 0 }); });
    K.ctl(root, K.btn('Start again', () => pts = []), K.slider('Colour ', 0, 360, hue, 1, v => hue = v), K.el('span', { class: 'k-mut k-sm', text: 'Click to add more. Real Lichtenberg figures are left by lightning on skin, wood and glass.' }));
  }),
  X('skyclock', 'Sky Colour Clock', '🕰️', 'Sky & optics', '#ff8a3d', '#2a2a6a', 'See how the sky changes through a whole day', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let hr = new Date().getHours() + new Date().getMinutes() / 60, live = true;
    const C = [[0, '#04061a', '#0b1236'], [5, '#0b1236', '#30285a'], [6, '#3a3a8a', '#ff9a6b'], [7, '#4f7fd8', '#ffd2a8'], [9, '#3d7be0', '#a9d2ff'], [16, '#3d7be0', '#bcdcff'], [17.6, '#4b5fb8', '#ffb36b'], [18.4, '#3a2f7a', '#ff6b5c'], [19.2, '#141a48', '#5a3a78'], [20.5, '#04061a', '#0b1236'], [24, '#04061a', '#0b1236']];
    const mix = (a, b, f) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');
    K.canvas(st, (x, w, h, t, dt) => {
      if (live) hr = new Date().getHours() + new Date().getMinutes() / 60; let i = C.findIndex(c => c[0] > hr) - 1; if (i < 0) i = 0; const f = (hr - C[i][0]) / (C[i + 1][0] - C[i][0]);
      K.sky(x, w, h, mix(C[i][1], C[i + 1][1], f), mix(C[i][2], C[i + 1][2], f));
      const sa = (hr - 6) / 12 * Math.PI; if (hr > 5 && hr < 19) { x.fillStyle = '#ffe9a8'; x.shadowColor = '#ffd27a'; x.shadowBlur = 40; x.beginPath(); x.arc(w / 2 - Math.cos(sa) * w * .42, h * .8 - Math.sin(sa) * h * .65, 28, 0, 7); x.fill(); x.shadowBlur = 0; }
      else { x.fillStyle = '#e8ecff'; const ma = ((hr + 6) % 24) / 12 * Math.PI; x.beginPath(); x.arc(w / 2 - Math.cos(ma) * w * .42, h * .8 - Math.sin(ma) * h * .65, 20, 0, 7); x.fill(); }
      x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.moveTo(0, h); for (let k = 0; k <= 20; k++) x.lineTo(k / 20 * w, h * .82 - Math.abs(Math.sin(k * 1.9)) * 40); x.lineTo(w, h); x.fill();
      x.fillStyle = '#fff'; x.font = 'bold 28px sans-serif'; x.fillText(`${String(Math.floor(hr)).padStart(2, '0')}:${String(Math.floor(hr % 1 * 60)).padStart(2, '0')}`, 20, 44);
    });
    K.ctl(root, K.slider('Time of day ', 0, 23.9, +hr.toFixed(1), .1, v => { live = false; hr = v; }), K.btn('Back to now', () => live = true));
  }),
  X('lenticular', 'Mountain Wave Clouds', '🛸', 'Clouds', '#ffb36b', '#5d7bff', 'Wind over a mountain makes lens-shaped clouds', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let wind = 1, moist = .6;
    K.canvas(st, (x, w, h, t) => {
      K.sky(x, w, h, '#3a62b8', '#ffc9a0'); const mt = i => h * .82 - Math.max(0, 1 - Math.abs(i - w * .35) / (w * .18)) * h * .38;
      for (let k = 0; k < 9; k++) { const yb = h * (.12 + k * .075); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i <= w; i += 6) { const wave = i > w * .35 ? Math.sin((i - w * .35) / (110 * wind) * 2 - t * 0) * 30 * Math.exp(-(i - w * .35) / (w * .9)) * (1 - k * .08) : -(h * .38) * Math.max(0, 1 - Math.abs(i - w * .35) / (w * .18)) * Math.max(0, 1 - k * .18); const yy = Math.min(yb + wave, mt(i) - 6); i ? x.lineTo(i, yy) : x.moveTo(i, yy); } x.stroke();
        const dash = (t * 60 * wind + k * 40) % 120; x.fillStyle = 'rgba(255,255,255,.7)'; for (let i = dash; i < w; i += 120) { const wave = i > w * .35 ? Math.sin((i - w * .35) / (110 * wind) * 2) * 30 * Math.exp(-(i - w * .35) / (w * .9)) * (1 - k * .08) : -(h * .38) * Math.max(0, 1 - Math.abs(i - w * .35) / (w * .18)) * Math.max(0, 1 - k * .18); x.fillRect(i, Math.min(yb + wave, mt(i) - 6) - 1.5, 6, 3); } }
      for (let c = 0; c < 4; c++) { const cxp = w * .35 + (c + .25) * Math.PI * 110 * wind; if (cxp > w) break; for (let k = 1; k < 4; k++) { if (Math.random() > 2) break; x.fillStyle = `rgba(255,240,235,${moist * .85})`; x.beginPath(); x.ellipse(cxp, h * (.12 + k * .075) - 30 * Math.exp(-(cxp - w * .35) / (w * .9)), 70 * moist, 11 * moist, 0, 0, 7); x.fill(); } }
      x.fillStyle = '#3b3550'; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w; i += 6) x.lineTo(i, mt(i)); x.lineTo(w, h); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(w * .35 - 40, mt(w * .35 - 40)); x.lineTo(w * .35, mt(w * .35)); x.lineTo(w * .35 + 40, mt(w * .35 + 40)); x.fill();
    });
    K.ctl(root, K.slider('Wind speed ', .5, 2, wind, .05, v => wind = v), K.slider('Moisture ', 0, 1, moist, .05, v => moist = v), K.el('span', { class: 'k-mut k-sm', text: 'Clouds form at the crests of the waves where air rises and cools — and stay still while the wind blows through them.' }));
  }),
  X('beaufortvisual', 'Beaufort in Action', '🌳', 'Wind', '#36c98e', '#3d6bd8', 'See a tree and a flag at every wind force', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let F = 4; const names = ['Calm', 'Light air', 'Light breeze', 'Gentle breeze', 'Moderate breeze', 'Fresh breeze', 'Strong breeze', 'Near gale', 'Gale', 'Strong gale', 'Storm', 'Violent storm', 'Hurricane force'], kmh = [0, 3, 9, 15, 24, 34, 44, 56, 68, 82, 96, 110, 125];
    K.canvas(st, (x, w, h, t) => {
      K.sky(x, w, h, F > 9 ? '#4a4f5e' : '#4a8be8', F > 9 ? '#8a8f9a' : '#cfe6ff'); x.fillStyle = '#5a8f3a'; x.fillRect(0, h * .8, w, h * .2); const s = F / 12, gust = Math.sin(t * (1 + s * 6)) * .5 + Math.sin(t * 3.3) * .2;
      const bx = w * .35, by = h * .8, lean = s * .5 + gust * s * .25; x.strokeStyle = '#5a3d22'; x.lineWidth = 16; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx, by - 120, bx + lean * 90, by - 200); x.stroke();
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; x.fillStyle = `rgba(${40 + i * 8},${120 + i * 6},50,.9)`; x.beginPath(); x.arc(bx + lean * 100 + Math.cos(a) * 60 + gust * s * 20, by - 230 + Math.sin(a) * 45, 46, 0, 7); x.fill(); }
      const px = w * .7; x.fillStyle = '#ccc'; x.fillRect(px, by - 230, 6, 230); x.fillStyle = '#ff5f6d'; x.beginPath(); x.moveTo(px + 6, by - 228); for (let i = 0; i <= 20; i++) { const fx = px + 6 + i * 6 * (.3 + s * .7 + .2), fy = by - 228 + (1 - s) * i * 3.2 + Math.sin(i * .7 - t * (2 + s * 14)) * (3 + s * 6); x.lineTo(fx, fy); } for (let i = 20; i >= 0; i--) { const fx = px + 6 + i * 6 * (.3 + s * .7 + .2), fy = by - 188 + (1 - s) * i * 3.2 + Math.sin(i * .7 - t * (2 + s * 14)) * (3 + s * 6); x.lineTo(fx, fy); } x.fill();
      for (let i = 0; i < F * 6; i++) { const lx = (t * (80 + F * 60) + i * 97) % (w + 40) - 20, ly = h * .5 + (i * 53) % (h * .3) + Math.sin(t * 5 + i) * 10; x.fillStyle = 'rgba(120,160,60,.8)'; x.fillRect(lx, ly, 5, 3); }
      x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(12, 12, 280, 50); x.fillStyle = '#fff'; x.font = 'bold 16px sans-serif'; x.fillText(`Force ${F}: ${names[F]}`, 24, 34); x.font = '13px sans-serif'; x.fillText(`About ${kmh[F]} km/h`, 24, 53);
    });
    K.ctl(root, K.slider('Beaufort force ', 0, 12, F, 1, v => F = v));
  }),
  X('raindrops', 'Raindrop Shapes', '💧', 'Rain & snow', '#3d9bff', '#bfe6ff', 'Raindrops aren\'t tear-shaped — see why', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let d = 2;
    K.canvas(st, (x, w, h, t) => {
      K.sky(x, w, h, '#1b2a52', '#3d6bd8'); const r = d * 18, flat = d < 1 ? 0 : Math.min(.45, (d - 1) * .09), v = d < .5 ? d * 4 : Math.min(9.2, 9.65 - 10.3 * Math.exp(-.6 * d));
      const cx = w / 2, cy = h / 2; x.fillStyle = 'rgba(190,225,255,.9)'; x.beginPath(); x.ellipse(cx, cy, r * (1 + flat * .4), r * (1 - flat), 0, Math.PI, 0); x.fill(); x.beginPath(); x.ellipse(cx, cy - .5, r * (1 + flat * .4), r * (1 - flat) * (1 - flat * 1.6), 0, 0, Math.PI); x.fill();
      x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(cx - r * .35, cy - r * .35, r * .18, 0, 7); x.fill();
      for (let i = 0; i < 12; i++) { const yy = (t * 120 * v / 5 + i * 60) % h; x.strokeStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(cx - r * 2 - 30 + i * 8, yy); x.lineTo(cx - r * 2 - 30 + i * 8, yy + 20); x.stroke(); }
      x.fillStyle = '#fff'; x.font = '15px sans-serif'; [`Diameter: ${d.toFixed(1)} mm`, `Falling speed: about ${v.toFixed(1)} m/s (${Math.round(v * 3.6)} km/h)`, d < 1 ? 'Tiny drops stay round — surface tension wins.' : d < 4.5 ? 'Air pushes up on the bottom, flattening it like a burger bun.' : 'Too big! The drop is about to break into smaller drops.'].forEach((s, i) => x.fillText(s, 20, 34 + i * 22));
    });
    K.ctl(root, K.slider('Drop size (mm) ', .2, 6, d, .1, v => d = v));
  }),
  X('stormlife', 'Thunderstorm Life Cycle', '⛈️', 'Storms', '#5d6680', '#9b6bff', 'Cumulus, mature and dissipating stages', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let stage = 0, auto = true, at = 0; const T = [['1 · Cumulus stage', 'Warm air rises in strong updrafts. The cloud grows tall. No rain yet.'], ['2 · Mature stage', 'Rain and hail fall, making downdrafts beside the updraft. Lightning, thunder, gusts — the most dangerous stage. The top spreads into an anvil.'], ['3 · Dissipating stage', 'Downdrafts take over and cut off the warm air. Rain becomes light and the cloud falls apart, leaving the anvil behind.']];
    const cap = K.el('div', { class: 'k-pill', style: { maxWidth: '520px', fontSize: '14px', borderRadius: '12px', padding: '10px 14px' } }); st.append(K.el('div', { class: 'k-hud' }, cap));
    K.canvas(st, (x, w, h, t, dt) => {
      if (auto && t - at > 6) { stage = (stage + 1) % 3; at = t; } cap.innerHTML = `<b>${T[stage][0]}</b><br>${T[stage][1]}`;
      K.sky(x, w, h, '#3a5aa8', '#9cc4f0'); x.fillStyle = '#4b7a32'; x.fillRect(0, h * .85, w, h * .15); const cx = w / 2, base = h * .7;
      const height = stage === 0 ? .35 + Math.sin(t) * .02 : stage === 1 ? .62 : .5; const top = base - h * height;
      for (let yy = base; yy > top; yy -= 18) { const f = (base - yy) / (base - top); const wd = stage === 2 ? 60 + f * 40 : 70 + f * 30; K.cloud(x, cx + Math.sin(yy) * 8, yy, wd / 70, stage === 2 ? .55 : .92, stage === 1 && f < .5 ? '150,155,170' : '250,250,255'); }
      if (stage >= 1) { x.fillStyle = stage === 1 ? 'rgba(240,240,250,.95)' : 'rgba(240,240,250,.7)'; x.beginPath(); x.moveTo(cx - 60, top + 20); x.quadraticCurveTo(cx - 240, top - 5, cx - 300, top + 10); x.lineTo(cx + 320, top + 10); x.quadraticCurveTo(cx + 240, top - 10, cx + 60, top + 20); x.fill(); }
      const arrow = (x0, y0, y1, c) => { x.strokeStyle = c; x.lineWidth = 5; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0, y1); x.stroke(); x.fillStyle = c; x.beginPath(); const d = y1 < y0 ? -1 : 1; x.moveTo(x0 - 10, y1 - d * 12); x.lineTo(x0 + 10, y1 - d * 12); x.lineTo(x0, y1); x.fill(); };
      if (stage < 2) arrow(cx - 25, base + 40, top + 60, '#ff6b5c'); if (stage >= 1) { arrow(cx + 40, top + 120, base + 60, '#3d9bff'); for (let i = 0; i < 30; i++) { const xx = cx + 10 + (i * 13) % 80, yy = base + ((t * 200 + i * 37) % (h * .15)); x.strokeStyle = 'rgba(70,110,200,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx - 2, yy + 8); x.stroke(); } }
      if (stage === 1 && Math.sin(t * 7) > .97) K.drawBolt(x, K.bolt(cx + 30, base - 20, cx + 90, h * .85, 40, 5), 2);
    });
    K.ctl(root, ...[0, 1, 2].map(i => K.btn(['Cumulus', 'Mature', 'Dissipating'][i], () => { auto = false; stage = i; })), K.btn('Play all', () => auto = true, true));
  }),
  X('supercell', 'Supercell Anatomy', '🔍', 'Storms', '#2c4a8a', '#e0344d', 'Tap the parts of a supercell thunderstorm', (root, K, app) => {
    K.top(app, root); const b = K.el('div', { style: { flex: 1, display: 'flex', minHeight: 0 } }); root.append(b);
    const P = [['Anvil', 340, 50, 'The flat top where the updraft hits the tropopause and spreads out, 12–18 km up.'], ['Overshooting top', 300, 22, 'A dome bursting above the anvil — the updraft is so strong it punches into the stratosphere.'], ['Mammatus', 470, 105, 'Pouches hanging under the anvil, made by sinking, cooling air.'], ['Updraft tower', 290, 160, 'The main column of rising warm, moist air — it can rise faster than 150 km/h.'], ['Mesocyclone', 250, 220, 'The whole updraft rotates, because wind shear tilted spinning air upright.'], ['Wall cloud', 235, 300, 'A lowered, rotating part of the base where moist air is sucked in. Tornadoes often drop from here.'], ['Tornado', 225, 360, 'A violently rotating column of air touching the ground.'], ['Rain-free base', 170, 290, 'The dark flat base where the updraft enters.'], ['Forward-flank downdraft', 420, 300, 'The heavy rain and hail core, usually north-east of the updraft.'], ['Hail core', 390, 260, 'Largest hail falls near the updraft, in the core.'], ['Flanking line', 110, 230, 'A line of growing cumulus towers feeding into the storm.'], ['Inflow', 120, 345, 'Warm, moist air flowing in near the ground.']];
    const info = K.el('div', { style: { width: '300px', padding: '20px', borderLeft: '1px solid var(--line)', overflow: 'auto' } }, K.el('h3', { text: 'Tap a dot' }), K.el('p', { class: 'k-mut', text: 'Each glowing dot is a part of a supercell.' }));
    const svg = `<svg viewBox="0 0 600 400" style="width:100%;height:100%"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a5aa8"/><stop offset="1" stop-color="#c9a77a"/></linearGradient></defs><rect width="600" height="400" fill="url(#s)"/><rect y="370" width="600" height="30" fill="#4b6a32"/><path d="M120 290 Q160 260 200 285 L200 240 Q230 120 300 70 Q320 30 330 40 L330 55 Q450 40 590 70 L590 82 Q470 90 380 90 Q370 180 470 290 Q330 300 200 290 Z" fill="#e8ebf2"/><path d="M200 290 Q330 300 470 290 L470 300 L200 300 Z" fill="#7d8496"/><path d="M215 300 L255 300 L248 318 L222 318 Z" fill="#6b7183"/><path d="M228 318 Q232 345 226 370 L232 370 Q240 345 244 318 Z" fill="#555c6e"/><path d="M380 300 L470 300 L440 370 L370 370 Z" fill="rgba(90,100,130,.55)"/>${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${420 + i * 22}" cy="${100 + (i % 2) * 6}" rx="12" ry="8" fill="#d4d8e2"/>`).join('')}<path d="M60 290 Q80 240 110 250 Q130 200 160 240 Q180 220 200 260 L200 290 Z" fill="#f2f4f8"/></svg>`;
    const stage = K.el('div', { style: { flex: 1, position: 'relative' }, html: svg });
    P.forEach(([n, px, py, d]) => { const dot = K.el('button', { title: n, style: { position: 'absolute', left: `calc(${px / 6}% - 9px)`, top: `calc(${py / 4}% - 9px)`, width: '18px', height: '18px', borderRadius: '50%', border: '2px solid #fff', background: '#ff8a3d', cursor: 'pointer', boxShadow: '0 0 0 4px rgba(255,138,61,.35)' }, onclick: () => { info.innerHTML = ''; info.append(K.el('h3', { text: n }), K.el('p', { text: d, style: { lineHeight: 1.6 } })); } }); stage.append(dot); });
    b.append(stage, info);
  }),
  X('pressuresystems', 'Highs, Lows & Wind', '🧭', 'Wind', '#3d9bff', '#e0344d', 'Drag the H and L and watch the winds turn', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); const S = [{ k: 'H', x: .3, y: .5 }, { k: 'L', x: .7, y: .5 }]; let drag = null, hemi = 1;
    const cv = K.canvas(st, (x, w, h, t) => {
      x.fillStyle = '#16223f'; x.fillRect(0, 0, w, h); const P = (px, py) => S.reduce((s, c) => s + (c.k === 'H' ? 1 : -1) * 30 * Math.exp(-((px - c.x * w) ** 2 + (py - c.y * h) ** 2) / (2 * (w * .18) ** 2)), 1012);
      for (let yy = 20; yy < h; yy += 34) for (let xx = 20; xx < w; xx += 34) { const e = 2; const gx = (P(xx + e, yy) - P(xx - e, yy)), gy = (P(xx, yy + e) - P(xx, yy - e)); const mag = Math.hypot(gx, gy); if (mag < .002) continue; let ux = -gy * hemi, uy = gx * hemi; const f = .25; ux = ux * (1 - f) - gx * f; uy = uy * (1 - f) - gy * f; const m = Math.hypot(ux, uy); const L = Math.min(16, 6 + mag * 400); x.strokeStyle = `rgba(140,200,255,${Math.min(1, .25 + mag * 60)})`; x.lineWidth = 1.6; x.beginPath(); x.moveTo(xx - ux / m * L, yy - uy / m * L); x.lineTo(xx + ux / m * L, yy + uy / m * L); x.stroke(); x.beginPath(); x.arc(xx + ux / m * L, yy + uy / m * L, 2, 0, 7); x.fillStyle = x.strokeStyle; x.fill(); }
      for (const c of S) { x.fillStyle = c.k === 'H' ? '#3d9bff' : '#ff5f6d'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.fillText(c.k, c.x * w, c.y * h + 15); } x.textAlign = 'left';
      x.fillStyle = '#fff'; x.font = '13px sans-serif'; x.fillText(hemi > 0 ? 'Northern Hemisphere: wind spirals out clockwise from H, into L anticlockwise' : 'Southern Hemisphere: everything turns the other way', 14, h - 14);
    }, { fps: 15 });
    cv.c.addEventListener('mousedown', e => { const r = cv.c.getBoundingClientRect(); const mx = (e.clientX - r.left) / r.width, my = (e.clientY - r.top) / r.height; drag = S.find(c => Math.hypot(c.x - mx, c.y - my) < .08); });
    addEventListener('mousemove', e => { if (!drag) return; const r = cv.c.getBoundingClientRect(); drag.x = K.clamp((e.clientX - r.left) / r.width, 0, 1); drag.y = K.clamp((e.clientY - r.top) / r.height, 0, 1); }); addEventListener('mouseup', () => drag = null);
    cv.pause && 0; K.ctl(root, K.btn('Add H', () => S.push({ k: 'H', x: Math.random(), y: Math.random() })), K.btn('Add L', () => S.push({ k: 'L', x: Math.random(), y: Math.random() })), K.btn('Flip hemisphere', () => hemi *= -1), K.btn('Reset', () => { S.length = 0; S.push({ k: 'H', x: .3, y: .5 }, { k: 'L', x: .7, y: .5 }); }));
  }),
  X('radarpainter', 'Radar Painter', '📡', 'Storms', '#36c98e', '#e0344d', 'Paint storms in radar colours and learn dBZ', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); const W = 200, H = 120; let grid = new Float32Array(W * H), brush = 45, size = 6, painting = false;
    const pal = [[5, [4, 233, 231]], [15, [1, 159, 244]], [20, [2, 253, 2]], [30, [1, 197, 1]], [35, [253, 248, 2]], [40, [229, 188, 0]], [45, [253, 149, 0]], [50, [253, 0, 0]], [55, [188, 0, 0]], [60, [248, 0, 253]], [65, [152, 84, 198]]];
    const col = v => { let c = null; for (const [d, rgb] of pal) if (v >= d) c = rgb; return c; };
    const off = K.el('canvas', { width: W, height: H }); const ox = off.getContext('2d'); const img = ox.createImageData(W, H);
    const cv = K.canvas(st, (x, w, h, t, dt) => {
      for (let i = 0; i < W * H; i++) { const c = col(grid[i]); const k = i * 4; if (c) { img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255; } else { img.data[k] = 18; img.data[k + 1] = 24; img.data[k + 2] = 34; img.data[k + 3] = 255; } }
      ox.putImageData(img, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(off, 0, 0, w, h);
      x.strokeStyle = 'rgba(255,255,255,.15)'; for (let r = 1; r < 5; r++) { x.beginPath(); x.arc(w / 2, h / 2, r * Math.min(w, h) / 9, 0, 7); x.stroke(); }
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(w - 70, 10, 60, pal.length * 16 + 10); pal.forEach(([d, c], i) => { x.fillStyle = `rgb(${c})`; x.fillRect(w - 64, 16 + i * 16, 14, 14); x.fillStyle = '#fff'; x.font = '11px sans-serif'; x.fillText(d + '', w - 44, 27 + i * 16); });
    });
    const paint = e => { const r = cv.c.getBoundingClientRect(); const gx = Math.floor((e.clientX - r.left) / r.width * W), gy = Math.floor((e.clientY - r.top) / r.height * H); for (let j = -size; j <= size; j++) for (let i = -size; i <= size; i++) { const d = Math.hypot(i, j); if (d > size) continue; const k = (gy + j) * W + gx + i; if (k >= 0 && k < W * H) grid[k] = Math.max(grid[k], brush * (1 - d / size * .6)); } };
    cv.c.addEventListener('mousedown', e => { painting = true; paint(e); }); cv.c.addEventListener('mousemove', e => painting && paint(e)); addEventListener('mouseup', () => painting = false);
    const meaning = K.el('span', { class: 'k-mut k-sm' }); const m = v => meaning.textContent = v < 20 ? 'Drizzle / light rain' : v < 35 ? 'Moderate rain' : v < 50 ? 'Heavy rain, thunderstorms' : v < 60 ? 'Very heavy rain, likely hail' : 'Large hail!'; m(brush);
    K.ctl(root, K.slider('Brush strength (dBZ) ', 5, 70, brush, 1, v => { brush = v; m(v); }), K.slider('Size ', 2, 14, size, 1, v => size = v), meaning, K.btn('Clear', () => grid = new Float32Array(W * H)));
  }),
  X('cloudpainter', 'Cloud Painter', '🖌️', 'Clouds', '#8cc2ff', '#ffb36b', 'Paint fluffy clouds on any sky', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let sky = 0, size = 40, shade = false, down = false; const skies = [['#3d7be0', '#a9d2ff'], ['#2a2a6a', '#ff9a5c'], ['#04061a', '#203060'], ['#3a4152', '#8a8f9a']];
    const layer = K.el('canvas'); const lx = layer.getContext('2d');
    const cv = K.canvas(st, (x, w, h) => { K.sky(x, w, h, ...skies[sky]); x.drawImage(layer, 0, 0, w, h); }, { resize: (w, h) => { if (!layer.width) { layer.width = w; layer.height = h; } } });
    const dab = e => { const r = cv.c.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * layer.width, py = (e.clientY - r.top) / r.height * layer.height; for (let i = 0; i < 4; i++) K.puff(lx, px + K.rand(-size * .4, size * .4), py + K.rand(-size * .2, size * .2), size * K.rand(.5, 1), .25, shade ? '150,155,175' : '255,255,255'); };
    cv.c.addEventListener('mousedown', e => { down = true; dab(e); }); cv.c.addEventListener('mousemove', e => down && dab(e)); addEventListener('mouseup', () => down = false);
    K.ctl(root, K.el('select', { class: 'k-in', onchange: e => sky = +e.target.value }, ['Blue sky', 'Sunset', 'Night', 'Stormy'].map((n, i) => K.el('option', { value: i, text: n }))), K.slider('Brush ', 10, 120, size, 1, v => size = v), K.btn('Shadow brush: off', e => { shade = !shade; e.target.textContent = 'Shadow brush: ' + (shade ? 'on' : 'off'); }), K.btn('Clear', () => lx.clearRect(0, 0, layer.width, layer.height)),
      K.btn('Save picture', async () => { const c = K.el('canvas', { width: layer.width, height: layer.height }); const x = c.getContext('2d'); K.sky(x, c.width, c.height, ...skies[sky]); x.drawImage(layer, 0, 0); const blob = await new Promise(r => c.toBlob(r)); if (K.T.inOS) { const u = await K.T.user(); const p = `/Users/${u}/Pictures/Cloud painting ${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`; await K.T.fs.write(p, blob); K.notify('Saved to Pictures', p.split('/').pop()); } else { const a = K.el('a', { href: URL.createObjectURL(blob), download: 'cloud.png' }); a.click(); } }, true));
  })
];
