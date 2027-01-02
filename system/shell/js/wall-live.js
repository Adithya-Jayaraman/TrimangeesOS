// TrimangeesOS Max 1.9 — two more live wallpapers: "Rain on Glass" and "Distant Storm".
// Same no-lag rules as Fluid: half resolution, low frame cap, and they stop completely while a window is
// maximised or full screen, while locked, in Efficiency mode, or when TrimangeesOS is hidden.
(function () {
  const { Settings, Bus, WM } = Tri;
  const DEFS = {
    'live:rain': { name: 'Rain on Glass (live)', fps: 18, css: 'radial-gradient(circle at 20% 70%, rgba(255,190,110,.55) 0 4%, transparent 9%), radial-gradient(circle at 70% 60%, rgba(120,200,255,.45) 0 5%, transparent 10%), radial-gradient(circle at 45% 80%, rgba(255,120,150,.4) 0 3%, transparent 8%), linear-gradient(180deg, #1c2638, #2c3a52 60%, #19202e)' },
    'live:storm': { name: 'Distant Storm (live)', fps: 10, css: 'radial-gradient(ellipse at 60% 45%, #7d74b8 0%, transparent 35%), linear-gradient(180deg, #1a1d36 0%, #3a3560 45%, #2a2440 70%, #121320 100%)' },
    'live:aurora': { name: 'Aurora (live)', fps: 15, css: 'radial-gradient(ellipse at 40% 35%, rgba(80,255,170,.45) 0%, transparent 45%), radial-gradient(ellipse at 70% 30%, rgba(150,90,255,.35) 0%, transparent 40%), linear-gradient(180deg, #030a1c 0%, #0b1b3a 60%, #0a1220 100%)' },
    'live:weather': { name: 'Live weather', fps: 15, css: 'linear-gradient(180deg, #3b78c4 0%, #7fb2e5 60%, #cfe3f5 100%)' },
    'live:snow': { name: 'Snowfall (live)', fps: 20, css: 'radial-gradient(circle at 30% 20%, rgba(255,255,255,.35) 0 1%, transparent 2%), linear-gradient(180deg, #2c3e5c 0%, #5d7598 55%, #c9d6e6 100%)' }
  };
  const reg = () => { if (!window.TriWalls) return; for (const [k, v] of Object.entries(DEFS)) if (!TriWalls[k]) TriWalls[k] = { name: v.name, css: v.css }; };
  reg(); document.addEventListener('DOMContentLoaded', reg); setTimeout(reg, 0);

  let cv = null, ctx = null, kind = null, running = false, raf = 0, last = 0, state = null;
  function blocked() {
    if (document.hidden || !Settings.user || Settings.get('efficiency') || document.body.classList.contains('lite')) return true;
    if (document.getElementById('lock')?.offsetParent || document.querySelector('#saver.on')) return true;
    return (WM.wins || []).some(w => (w.state === 'max' && !w.el.classList.contains('asleep')) || w.el.classList.contains('fullscreen'));
  }
  function size() { const s = .5; const W = Math.max(320, Math.round(innerWidth * s)), H = Math.max(180, Math.round(innerHeight * s)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; state = null; } }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const soft = () => document.body.classList.contains('soft');

  // ---------- Rain on Glass ----------
  function initRain() {
    const W = cv.width, H = cv.height;
    const bg = document.createElement('canvas'); bg.width = W; bg.height = H; const b = bg.getContext('2d');
    const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a2234'); g.addColorStop(.6, '#2a3650'); g.addColorStop(1, '#151b28'); b.fillStyle = g; b.fillRect(0, 0, W, H);
    b.filter = `blur(${Math.round(W / 90)}px)`;
    const cols = ['255,190,110', '120,200,255', '255,130,160', '255,235,170', '170,255,210'];
    for (let i = 0; i < 46; i++) { const x = rnd(0, W), y = rnd(H * .35, H * .95), r = rnd(W * .01, W * .045), c = cols[i % cols.length]; const rg = b.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(${c},.85)`); rg.addColorStop(1, `rgba(${c},0)`); b.fillStyle = rg; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill(); }
    b.filter = 'none';
    const drop = document.createElement('canvas'); drop.width = drop.height = 32; const d = drop.getContext('2d');
    const dg = d.createRadialGradient(13, 12, 1, 16, 16, 15); dg.addColorStop(0, 'rgba(255,255,255,.75)'); dg.addColorStop(.35, 'rgba(200,220,255,.25)'); dg.addColorStop(.8, 'rgba(10,15,30,.35)'); dg.addColorStop(1, 'rgba(10,15,30,0)'); d.fillStyle = dg; d.beginPath(); d.arc(16, 16, 15, 0, 7); d.fill();
    const trail = document.createElement('canvas'); trail.width = W; trail.height = H;
    const statics = Array.from({ length: Math.round(W * H / 1100) }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(.9, 3.2) }));
    const runners = Array.from({ length: 26 }, () => newRunner(W, H, true));
    return { bg, drop, trail, statics, runners };
  }
  function newRunner(W, H, anywhere) { return { x: rnd(0, W), y: anywhere ? rnd(-H, H) : rnd(-60, -5), r: rnd(3.2, 7), v: 0, wait: rnd(0, 3), wob: rnd(0, 6), px: null, py: null }; }
  function frameRain(dt) {
    const W = cv.width, H = cv.height, S = state || (state = initRain());
    ctx.drawImage(S.bg, 0, 0);
    const t = S.trail.getContext('2d'); t.globalCompositeOperation = 'destination-out'; t.fillStyle = `rgba(0,0,0,${Math.min(.2, dt * .35)})`; t.fillRect(0, 0, W, H); t.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = .9; ctx.drawImage(S.trail, 0, 0); ctx.globalAlpha = 1;
    for (const s of S.statics) ctx.drawImage(S.drop, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
    for (const r of S.runners) {
      if (r.wait > 0) { r.wait -= dt; } else { r.v = Math.min(r.v + dt * 90 * r.r, 60 + r.r * 22); r.y += r.v * dt; r.x += Math.sin((r.y + r.wob * 40) / 22) * .25; if (Math.random() < dt * .6) { r.v *= .2; r.wait = rnd(0, .6); } }
      if (r.px != null && r.y > r.py) { t.strokeStyle = 'rgba(175,200,240,.22)'; t.lineCap = 'round'; t.lineWidth = r.r * .9; t.beginPath(); t.moveTo(r.px, r.py); t.lineTo(r.x, r.y - r.r * .3); t.stroke(); } r.px = r.x; r.py = r.y - r.r * .3;
      ctx.drawImage(S.drop, r.x - r.r * 1.3, r.y - r.r * 1.5, r.r * 2.6, r.r * 3);
      for (const s of S.statics) if (Math.abs(s.x - r.x) < r.r && Math.abs(s.y - r.y) < r.r) { s.y = -10; s.x = rnd(0, W); }
      if (r.y > H + 20) { Object.assign(r, newRunner(W, H)); }
    }
    if (Math.random() < dt * 30) S.statics[Math.floor(Math.random() * S.statics.length)] = { x: rnd(0, W), y: rnd(0, H), r: rnd(.9, 3.2) };
    if (soft()) { ctx.fillStyle = 'rgba(40,30,70,.28)'; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- Distant Storm ----------
  function cloudLayer(W, H, y0, y1, n, light, dark, alpha, blur) {
    const c = document.createElement('canvas'); c.width = W * 2; c.height = H; const x = c.getContext('2d');
    x.filter = `blur(${blur}px)`;
    const puff = (cx, cy, rw, rh, top) => { x.save(); x.translate(cx, cy); x.scale(1, rh / rw); const g = x.createRadialGradient(0, -rw * .25, 0, 0, 0, rw); const c = top ? light : dark; g.addColorStop(0, `rgba(${c},.55)`); g.addColorStop(.6, `rgba(${c},.28)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rw, 0, 7); x.fill(); x.restore(); };
    x.globalAlpha = alpha;
    for (let i = 0; i < n; i++) { const cx = rnd(0, W * 2), cy = rnd(H * y0, H * y1), rw = rnd(H * .12, H * .3), rh = rw * rnd(.28, .45);
      for (const dx of [0, W * 2, -W * 2]) { if (cx + dx + rw < 0 || cx + dx - rw > W * 2) continue; puff(cx + dx, cy + rh * .2, rw * 1.1, rh, false); for (let k = 0; k < 4; k++) puff(cx + dx + rnd(-rw * .7, rw * .7), cy - rh * rnd(.1, .7), rw * rnd(.35, .6), rh * rnd(.6, .9), true); } }
    // dark flat base along the bottom of the layer
    x.globalAlpha = alpha * .9; const bg = x.createLinearGradient(0, H * y1 - H * .05, 0, H * y1 + H * .06); bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(.5, `rgba(${dark},.8)`); bg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = bg; x.fillRect(0, H * y1 - H * .05, W * 2, H * .11);
    return c;
  }
  function initStorm() {
    const W = cv.width, H = cv.height;
    const sky = document.createElement('canvas'); sky.width = W; sky.height = H; const s = sky.getContext('2d');
    const g = s.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#141731'); g.addColorStop(.5, '#2b2950'); g.addColorStop(.72, '#3b3358'); g.addColorStop(.74, '#151620'); g.addColorStop(1, '#0c0d14'); s.fillStyle = g; s.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { s.fillStyle = `rgba(255,255,255,${rnd(.1, .5)})`; s.fillRect(rnd(0, W), rnd(0, H * .25), 1, 1); }
    s.fillStyle = '#0c0d14'; s.beginPath(); s.moveTo(0, H * .74); for (let i = 0; i <= 24; i++) s.lineTo(i / 24 * W, H * (.72 + Math.sin(i * 1.3) * .012 + Math.sin(i * .5) * .01)); s.lineTo(W, H); s.lineTo(0, H); s.fill();
    for (let i = 0; i < 40; i++) { s.fillStyle = `rgba(255,${rnd(170, 220)},120,${rnd(.4, .9)})`; s.fillRect(rnd(0, W), rnd(H * .76, H * .95), rnd(1, 2), 1); }
    return { sky, far: cloudLayer(W, H, .25, .5, 46, '170,160,220', '80,72,125', .9, Math.max(3, W / 160)), mid: cloudLayer(W, H, .33, .6, 40, '125,116,175', '50,46,86', 1, Math.max(3, W / 200)), near: cloudLayer(W, H, .45, .7, 34, '86,80,128', '26,24,44', 1, Math.max(2, W / 260)), off: [rnd(0, W), rnd(0, W), rnd(0, W)], flash: 0, nextFlash: rnd(2, 6), bolt: null, fx: 0, fy: 0 };
  }
  function frameStorm(dt) {
    const W = cv.width, H = cv.height, S = state || (state = initStorm());
    S.off[0] = (S.off[0] + dt * 2) % (W * 2); S.off[1] = (S.off[1] + dt * 4) % (W * 2); S.off[2] = (S.off[2] + dt * 7) % (W * 2);
    ctx.drawImage(S.sky, 0, 0);
    S.nextFlash -= dt;
    if (S.nextFlash <= 0) { S.flash = 1; S.fx = rnd(W * .15, W * .85); S.fy = rnd(H * .35, H * .55); S.nextFlash = Math.random() < .3 ? rnd(.15, .5) : rnd(5, 16); S.bolt = Math.random() < .45 ? makeBolt(S.fx, S.fy, H * .73) : null; }
    const layers = [S.far, S.mid, S.near];
    layers.forEach((L, i) => { const o = S.off[i]; ctx.drawImage(L, -o, 0); ctx.drawImage(L, W * 2 - o, 0); });
    if (S.flash > 0) {
      const a = S.flash; const g = ctx.createRadialGradient(S.fx, S.fy, 0, S.fx, S.fy, H * .45); g.addColorStop(0, `rgba(230,220,255,${.75 * a})`); g.addColorStop(.4, `rgba(180,160,255,${.3 * a})`); g.addColorStop(1, 'rgba(120,100,200,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * .75); ctx.globalCompositeOperation = 'source-over';
      if (S.bolt && a > .5) { ctx.strokeStyle = `rgba(245,240,255,${a})`; ctx.lineWidth = 1.6; ctx.beginPath(); S.bolt.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
      S.flash -= dt * (S.flash > .6 ? 7 : 3); if (S.flash < 0) S.flash = 0;
    }
    if (soft()) { ctx.fillStyle = 'rgba(30,25,55,.25)'; ctx.fillRect(0, 0, W, H); }
  }
  function makeBolt(x, y, ground) { const p = [[x, y]]; while (y < ground) { x += rnd(-9, 9); y += rnd(6, 14); p.push([x, Math.min(y, ground)]); } return p; }

  // ---------- Aurora ----------
  function initAurora() {
    const W = cv.width, H = cv.height;
    const bg = document.createElement('canvas'); bg.width = W; bg.height = H; const b = bg.getContext('2d');
    const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#020716'); g.addColorStop(.55, '#08142c'); g.addColorStop(1, '#0b1424'); b.fillStyle = g; b.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { const a = Math.random(); b.fillStyle = `rgba(255,255,255,${.25 + a * .65})`; b.beginPath(); b.arc(rnd(0, W), rnd(0, H * .75), a < .95 ? .5 + a * .5 : 1.4, 0, 7); b.fill(); }
    // dark mountains and a lake line
    b.fillStyle = '#050a14'; b.beginPath(); b.moveTo(0, H); let y = H * .8; for (let x = 0; x <= W; x += W / 40) { y = Math.max(H * .68, Math.min(H * .88, y + rnd(-H * .03, H * .03))); b.lineTo(x, y); } b.lineTo(W, H); b.fill();
    const fg = document.createElement('canvas'); fg.width = W; fg.height = H; fg.getContext('2d').drawImage(bg, 0, 0, W, H, 0, 0, W, H);
    return { bg, t: rnd(0, 100), bands: [[.32, '90,255,170', 1], [.4, '70,220,255', .7], [.26, '170,110,255', .55]] };
  }
  function frameAurora(dt) {
    const W = cv.width, H = cv.height, S = state || (state = initAurora());
    S.t += dt * (soft() ? .5 : 1); ctx.drawImage(S.bg, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    S.bands.forEach(([yy, col, a], bi) => {
      const base = H * yy; const N = 70; const w = W / N;
      for (let i = 0; i < N; i++) {
        const x = i * w; const ph = S.t * .35 + i * .09 + bi * 2;
        const y = base + Math.sin(ph) * H * .06 + Math.sin(ph * .37 + bi) * H * .05;
        const tall = H * (.16 + .1 * Math.sin(ph * .6 + i * .05)); const al = a * (.16 + .12 * Math.sin(ph * 1.7 + i * .3)) * (soft() ? .6 : 1);
        const gr = ctx.createLinearGradient(0, y - tall, 0, y + H * .02); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(.75, `rgba(${col},${al})`); gr.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = gr; ctx.fillRect(x, y - tall, w + 1, tall + H * .02);
      }
    });
    ctx.globalCompositeOperation = 'source-over';
    // the hills stay dark in front
    ctx.drawImage(S.bg, 0, H * .66, W, H * .34, 0, H * .66, W, H * .34);
  }
  // ---------- Snowfall ----------
  function initSnow() {
    const W = cv.width, H = cv.height;
    const bg = document.createElement('canvas'); bg.width = W; bg.height = H; const b = bg.getContext('2d');
    const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b3b58'); g.addColorStop(.55, '#5a7194'); g.addColorStop(1, '#b9c8db'); b.fillStyle = g; b.fillRect(0, 0, W, H);
    const tree = (x, y, s, c) => { b.fillStyle = c; for (let k = 0; k < 3; k++) { b.beginPath(); b.moveTo(x, y - s * (1.6 - k * .35)); b.lineTo(x - s * (.45 + k * .1), y - s * (.6 - k * .3)); b.lineTo(x + s * (.45 + k * .1), y - s * (.6 - k * .3)); b.fill(); } };
    b.fillStyle = '#8fa3bf'; b.beginPath(); b.moveTo(0, H * .7); for (let x = 0; x <= W; x += W / 12) b.lineTo(x, H * (.62 + Math.random() * .08)); b.lineTo(W, H); b.lineTo(0, H); b.fill();
    for (let i = 0; i < 26; i++) tree(rnd(0, W), H * rnd(.72, .8), H * rnd(.06, .1), '#3e5470');
    b.fillStyle = '#e8eef6'; b.beginPath(); b.moveTo(0, H * .84); for (let x = 0; x <= W; x += W / 10) b.lineTo(x, H * (.82 + Math.random() * .04)); b.lineTo(W, H); b.lineTo(0, H); b.fill();
    for (let i = 0; i < 14; i++) tree(rnd(0, W), H * rnd(.86, .95), H * rnd(.1, .16), '#243650');
    const flakes = []; for (let i = 0; i < 260; i++) { const z = Math.random(); flakes.push({ x: rnd(0, W), y: rnd(0, H), z, r: .6 + z * 2.2, s: 10 + z * 38, w: rnd(0, 6) }); }
    return { bg, flakes, t: 0 };
  }
  function frameSnow(dt) {
    const W = cv.width, H = cv.height, S = state || (state = initSnow());
    S.t += dt; ctx.drawImage(S.bg, 0, 0); const wind = Math.sin(S.t * .2) * 12;
    for (const f of S.flakes) {
      f.y += f.s * dt * (soft() ? .6 : 1); f.x += (Math.sin(S.t * 1.3 + f.w) * 6 + wind) * dt * (0.4 + f.z);
      if (f.y > H + 4) { f.y = -4; f.x = rnd(0, W); } if (f.x > W + 4) f.x = -4; if (f.x < -4) f.x = W + 4;
      ctx.fillStyle = `rgba(255,255,255,${.45 + f.z * .5})`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
    }
  }

  // ---------- Live weather: the sky outside, drawn from the real weather (2.9.5) ----------
  // thunderstorm → Distant Storm, rain → Rain on Glass, snow → Snowfall, anything else → this sky
  let wmode = null, wcheck = 0, wdirty = true;
  function weatherMode() {
    const w = window.TriWeather && TriWeather.get(); const c = w && w.current;
    if (!c) return { mode: 'sky', day: 1, cover: 30, fog: false, tod: 'day' };
    const code = c.weather_code;
    const mode = code >= 95 ? 'storm' : (code >= 51 && code <= 67) || (code >= 80 && code <= 82) ? 'rain' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : 'sky';
    let tod = c.is_day ? 'day' : 'night';
    try { const d = w.daily, now = Date.now(), sr = new Date(d.sunrise[0]).getTime(), ss = new Date(d.sunset[0]).getTime();
      if (Math.abs(now - sr) < 50 * 60e3) tod = 'dawn'; else if (Math.abs(now - ss) < 50 * 60e3) tod = 'dusk'; } catch {}
    return { mode, day: c.is_day, cover: c.cloud_cover ?? 30, fog: code === 45 || code === 48, tod };
  }
  function initSky(m) {
    const W = cv.width, H = cv.height;
    const bg = document.createElement('canvas'); bg.width = W; bg.height = H; const b = bg.getContext('2d');
    const grey = Math.min(1, m.cover / 100) * .75;
    const pal = { day: ['#2f6fc2', '#79aee6', '#cfe3f5'], dawn: ['#34427a', '#d78a8a', '#ffd3a0'], dusk: ['#2c2f66', '#c4567a', '#ffad6b'], night: ['#05070f', '#0d1630', '#1b2648'] }[m.tod];
    const mix = (hx, t) => { const n = parseInt(hx.slice(1), 16); const r = n >> 16, g = n >> 8 & 255, bl = n & 255; const gr = m.tod === 'night' ? 40 : 150; return `rgb(${Math.round(r + (gr - r) * t)},${Math.round(g + (gr - g) * t)},${Math.round(bl + (gr + 8 - bl) * t)})`; };
    const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mix(pal[0], grey)); g.addColorStop(.6, mix(pal[1], grey)); g.addColorStop(1, mix(pal[2], grey)); b.fillStyle = g; b.fillRect(0, 0, W, H);
    if (m.tod === 'night' && m.cover < 80) for (let i = 0; i < W * H / 900; i++) { b.fillStyle = `rgba(255,255,255,${rnd(.15, .9) * (1 - m.cover / 100)})`; b.fillRect(rnd(0, W), rnd(0, H * .75), rnd(.6, 1.6), rnd(.6, 1.6)); }
    if (m.cover < 85) { const sx = W * .78, sy = H * (m.tod === 'day' ? .2 : .32); const r = m.tod === 'night' ? W * .018 : W * .03;
      const sg = b.createRadialGradient(sx, sy, 0, sx, sy, r * 6); sg.addColorStop(0, m.tod === 'night' ? 'rgba(235,240,255,.9)' : 'rgba(255,250,220,1)'); sg.addColorStop(.18, m.tod === 'night' ? 'rgba(210,220,255,.35)' : 'rgba(255,240,190,.55)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      b.fillStyle = sg; b.beginPath(); b.arc(sx, sy, r * 6, 0, 7); b.fill(); }
    // hills
    b.fillStyle = m.tod === 'night' ? '#070a14' : m.tod === 'day' ? 'rgba(30,55,60,.85)' : 'rgba(40,30,55,.9)'; b.beginPath(); b.moveTo(0, H); for (let x = 0; x <= W; x += W / 14) b.lineTo(x, H * (.86 + Math.sin(x / W * 7) * .03 + Math.random() * .015)); b.lineTo(W, H); b.fill();
    // a cloud sprite
    const spr = document.createElement('canvas'); spr.width = 256; spr.height = 128; const sc = spr.getContext('2d');
    const lit = m.tod === 'night' ? 70 : m.tod === 'day' ? 250 - grey * 110 : 230 - grey * 80;
    for (let i = 0; i < 22; i++) { const x = rnd(40, 216), y = rnd(50, 92), r = rnd(18, 40); const cg = sc.createRadialGradient(x, y - r * .3, 1, x, y, r); cg.addColorStop(0, `rgba(${lit},${lit},${lit + 6},.9)`); cg.addColorStop(1, `rgba(${lit - 40},${lit - 40},${lit - 30},0)`); sc.fillStyle = cg; sc.beginPath(); sc.arc(x, y, r, 0, 7); sc.fill(); }
    const n = Math.round(3 + m.cover / 100 * 22);
    const clouds = Array.from({ length: n }, () => { const z = Math.random(); return { x: rnd(-W * .3, W), y: rnd(H * .05, H * .6), z, w: W * (.18 + z * .3), s: 3 + z * 9, a: .35 + z * .55 }; }).sort((a, b) => a.z - b.z);
    return { bg, spr, clouds, m };
  }
  function frameSky(dt, m) {
    const W = cv.width, H = cv.height; if (!state || !state.spr) state = initSky(m); const S = state;
    ctx.drawImage(S.bg, 0, 0);
    for (const c of S.clouds) { c.x += c.s * dt * (soft() ? .5 : 1); if (c.x > W + 20) { c.x = -c.w - rnd(0, W * .2); c.y = rnd(H * .05, H * .6); } ctx.globalAlpha = c.a; ctx.drawImage(S.spr, c.x, c.y, c.w, c.w / 2); }
    ctx.globalAlpha = 1;
    if (m.fog) { ctx.fillStyle = 'rgba(200,205,212,.55)'; ctx.fillRect(0, 0, W, H); }
    if (soft()) { ctx.fillStyle = 'rgba(40,30,70,.28)'; ctx.fillRect(0, 0, W, H); }
  }
  function frameWeather(dt) {
    const now = performance.now();
    if (!wmode || wdirty || now - wcheck > 60000) { wcheck = now; wdirty = false; const m = weatherMode(); const key = JSON.stringify(m); if (!wmode || key !== wmode.key) { wmode = { ...m, key }; state = null; } }
    if (wmode.mode === 'storm') frameStorm(dt); else if (wmode.mode === 'rain') frameRain(dt); else if (wmode.mode === 'snow') frameSnow(dt); else frameSky(dt, wmode);
  }
  const FR = { 'live:rain': d => frameRain(d), 'live:storm': d => frameStorm(d), 'live:aurora': d => frameAurora(d), 'live:snow': d => frameSnow(d), 'live:weather': d => frameWeather(d) };

  // ---------- loop ----------
  function frame(t) {
    raf = 0; if (!running) return;
    const fps = DEFS[kind].fps;
    if (t - last >= 1000 / fps - 2) { const dt = Math.min(.12, (t - last) / 1000 || .05); last = t; size(); FR[kind](dt); }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function sync() {
    reg(); const w = Settings.get('wallpaper'); const want = DEFS[w] ? w : null; const wp = document.getElementById('wallpaper'); if (!wp) return;
    document.body.classList.toggle('live-wall', !!want);
    if (!want) { if (cv) { stop(); cv.remove(); cv = null; kind = null; } return; }
    if (!cv || kind !== want) { if (cv) { stop(); cv.remove(); } cv = document.createElement('canvas'); cv.id = 'livewall'; ctx = cv.getContext('2d', { alpha: false }); kind = want; state = null; wmode = null; wp.append(cv); size(); FR[kind](.05); }
    if (blocked()) stop(); else start();
  }
  Bus.on('weather', () => { wdirty = true; }); Bus.on('settings', sync); document.addEventListener('visibilitychange', sync); setInterval(sync, 1500);
  addEventListener('resize', () => { if (cv) { size(); } });
  window.TriLiveWall = { sync, get state() { return { kind, running } } };
})();
