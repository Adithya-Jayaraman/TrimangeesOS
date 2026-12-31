// Games, timers and OS-connected tools for the TrimangeesStore library
const X = (id, name, icon, cat, c1, c2, desc, run) => ({ id, name, icon, cat, c1, c2, desc, kind: 'custom', run });
const WORDS = ['CUMULUS', 'STRATUS', 'CIRRUS', 'NIMBUS', 'ANVIL', 'THUNDER', 'LIGHTNING', 'HAIL', 'TORNADO', 'CYCLONE', 'MONSOON', 'DRIZZLE', 'RAINBOW', 'HALO', 'MAMMATUS', 'SQUALL', 'GUST', 'FRONT', 'PRESSURE', 'HUMIDITY', 'DEWPOINT', 'UPDRAFT', 'SUPERCELL', 'VIRGA', 'GRAUPEL', 'SLEET', 'BREEZE', 'GALE', 'FOG', 'MIST', 'STORM', 'RADAR', 'BAROMETER', 'ISOBAR', 'JETSTREAM', 'ASPERITAS', 'INCUS', 'PILEUS', 'ARCUS', 'SHELF'];
const list = [
  X('haildodge', 'Hail Dodge', '☂️', 'Games', '#bfe6ff', '#5d7bff', 'Dodge the hailstones with your umbrella', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let px = .5, hail = [], score = 0, best = 0, alive = false, speed = 1, lives = 3; K.get('best', 0).then(b => best = b);
    const hud = K.el('span', { class: 'k-pill' }); st.append(K.el('div', { class: 'k-hud' }, hud));
    const cv = K.canvas(st, (x, w, h, t, dt) => {
      K.sky(x, w, h, '#2a3140', '#6a7590'); for (let i = 0; i < 5; i++) K.cloud(x, i * w / 4, 30, 2, .6, '120,125,140');
      x.fillStyle = '#3e5a2e'; x.fillRect(0, h - 30, w, 30);
      const ux = px * w, uy = h - 70; x.fillStyle = '#ff5f6d'; x.beginPath(); x.arc(ux, uy, 46, Math.PI, 0); x.fill(); x.strokeStyle = '#333'; x.lineWidth = 3; x.beginPath(); x.moveTo(ux, uy); x.lineTo(ux, uy + 40); x.arc(ux - 6, uy + 40, 6, 0, Math.PI); x.stroke();
      if (alive) { speed += dt * .03; score += dt * 10; if (Math.random() < dt * (2 + speed * 2.5)) hail.push({ x: Math.random() * w, y: -10, r: K.rand(4, 7 + speed * 2), v: K.rand(180, 260) * speed });
        for (const s of hail) { s.y += s.v * dt; if (Math.abs(s.x - ux) < 46 + s.r && s.y > uy - 46 && s.y < uy && Math.hypot(s.x - ux, s.y - uy) < 46 + s.r) { s.hit = 1; } else if (s.y > h - 40 && Math.abs(s.x - ux) < 20) { s.dead = 1; lives--; if (lives <= 0) end(); } }
        hail = hail.filter(s => !s.hit && !s.dead && s.y < h); }
      for (const s of hail) { x.fillStyle = '#eaf6ff'; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 7); x.fill(); }
      hud.textContent = `Score ${Math.floor(score)} · Lives ${'❤️'.repeat(Math.max(0, lives))} · Best ${Math.floor(best)}`;
    }, { fps: 60 });
    cv.c.addEventListener('mousemove', e => { const r = cv.c.getBoundingClientRect(); px = (e.clientX - r.left) / r.width; });
    addEventListener('keydown', e => { if (e.key === 'ArrowLeft') px = Math.max(0, px - .04); if (e.key === 'ArrowRight') px = Math.min(1, px + .04); });
    function end() { alive = false; if (score > best) { best = score; K.set('best', best); } K.over(st, 'Ouch!', `Hail hit you. Score: ${Math.floor(score)}`, 'Play again', start); }
    function start() { hail = []; score = 0; speed = 1; lives = 3; alive = true; }
    K.over(st, 'Hail Dodge', 'Hail is falling! Protect yourself with the umbrella — move it with the mouse or arrow keys. Stones that hit you cost a life.', 'Start', start);
  }),
  X('stormchaser', 'Storm Photographer', '📸', 'Games', '#9b6bff', '#ffd23d', 'Snap the lightning at just the right moment', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let bolt = null, score = 0, shots = 10, flash = 0, next = 1, best = 0, playing = false, photos = []; K.get('best', 0).then(b => best = b);
    const hud = K.el('span', { class: 'k-pill' }); st.append(K.el('div', { class: 'k-hud' }, hud));
    const cv = K.canvas(st, (x, w, h, t, dt) => {
      K.sky(x, w, h, '#06070f', '#1d2040'); if (flash > 0) { x.fillStyle = `rgba(220,225,255,${flash * .3})`; x.fillRect(0, 0, w, h); flash -= dt * 4; }
      for (let i = 0; i < 6; i++) K.cloud(x, (i * w / 5 + t * 10) % (w + 200) - 100, 50, 1.8, .3, '90,90,120');
      if (playing && t > next && !bolt) { const bx = K.rand(80, w - 80); bolt = { pts: K.bolt(bx, 0, bx + K.rand(-60, 60), h * .85, 60, 7), life: K.rand(.25, .5), born: t }; flash = 1; next = t + K.rand(.8, 2.5); }
      if (bolt) { K.drawBolt(x, bolt.pts, 3); bolt.life -= dt; if (bolt.life <= 0) bolt = null; }
      x.fillStyle = '#04050a'; x.fillRect(0, h * .86, w, h * .14);
      hud.textContent = `Score ${score} · Shots left ${shots} · Best ${best}`;
    }, { fps: 60 });
    cv.c.addEventListener('mousedown', () => { if (!playing) return; shots--; let pts = 0; if (bolt) { pts = Math.round(100 * Math.max(.2, 1 - (cv.c && 0))); score += pts; photos.push(1); K.el && 0; flash = .6; } if (shots <= 0) { playing = false; if (score > best) { best = score; K.set('best', best); } K.over(st, 'Out of film!', `You captured ${photos.length} lightning shots — ${score} points.`, 'Play again', start); } });
    function start() { score = 0; shots = 10; photos = []; playing = true; }
    K.over(st, 'Storm Photographer', 'Lightning flashes for only a moment. Click to take a photo while a bolt is visible. You have 10 shots.', 'Start', start);
  }),
  X('strikereflex', 'Lightning Reflex', '⏱️', 'Games', '#ffd23d', '#e0344d', 'How fast do you react to a flash?', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let state = 'idle', t0 = 0, to = null, results = []; let best = 0; K.get('best', 0).then(b => best = b);
    const box = K.el('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '24px', textAlign: 'center', userSelect: 'none', transition: 'background .05s' } });
    st.append(box);
    const show = (bg, html) => { box.style.background = bg; box.innerHTML = html; };
    const idle = () => { state = 'idle'; show('#1b1d3a', `<div style="font-size:60px">⚡</div><b>Click to start</b><div class="k-mut" style="font-size:15px;margin-top:8px">Wait for the flash, then click as fast as you can.${best ? '<br>Best: ' + best + ' ms' : ''}</div>`); };
    box.addEventListener('mousedown', () => {
      if (state === 'idle' || state === 'done') { state = 'wait'; show('#0b0c18', '<b>Wait for it…</b>'); to = setTimeout(() => { state = 'go'; t0 = performance.now(); show('#f4f6ff', '<b style="color:#111;font-size:40px">CLICK!</b>'); }, K.rand(1500, 4500)); }
      else if (state === 'wait') { clearTimeout(to); state = 'done'; show('#5a1e2a', '<b>Too early!</b><div style="font-size:15px">Click to try again</div>'); }
      else if (state === 'go') { const ms = Math.round(performance.now() - t0); results.push(ms); if (!best || ms < best) { best = ms; K.set('best', best); } state = 'done'; const avg = Math.round(results.reduce((a, b) => a + b, 0) / results.length);
        show('#1b1d3a', `<div class="k-big">${ms} ms</div><div style="font-size:15px">${ms < 200 ? 'Lightning fast!' : ms < 280 ? 'Great reflexes' : 'Keep practising'}<br>Average ${avg} ms · Best ${best} ms</div><div class="k-mut" style="font-size:13px;margin-top:10px">Click to go again. (A lightning return stroke lasts under 1 ms!)</div>`); }
    });
    idle();
  }),
  X('cloudmatch', 'Cloud Memory Match', '🃏', 'Games', '#8cc2ff', '#36c98e', 'Match each cloud with its code', (root, K, app) => {
    K.top(app, root); const b = K.body(root); const P = [['Cirrus', 'Ci'], ['Cirrocumulus', 'Cc'], ['Cirrostratus', 'Cs'], ['Altocumulus', 'Ac'], ['Altostratus', 'As'], ['Nimbostratus', 'Ns'], ['Stratocumulus', 'Sc'], ['Stratus', 'St'], ['Cumulus', 'Cu'], ['Cumulonimbus', 'Cb']];
    let open = [], found = 0, moves = 0, t0;
    const start = () => { b.innerHTML = ''; open = []; found = 0; moves = 0; t0 = Date.now(); const pick = K.shuffle(P).slice(0, 8); const cards = K.shuffle(pick.flatMap(([n, c], i) => [{ t: n, k: i }, { t: c, k: i }]));
      const info = K.el('div', { class: 'k-mut', style: { textAlign: 'center', marginBottom: '10px' } }); const grid = K.el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', maxWidth: '640px', margin: '0 auto' } });
      cards.forEach(c => { const el = K.el('div', { class: 'k-card', style: { height: '88px', display: 'grid', placeItems: 'center', cursor: 'pointer', fontWeight: 700, fontSize: c.t.length < 3 ? '26px' : '14px', background: 'linear-gradient(135deg,var(--c1),var(--c2))', color: 'transparent', transition: '.2s' }, text: c.t });
        el.onclick = () => { if (el.dataset.done || open.includes(el) || open.length === 2) return; el.style.background = 'var(--panel)'; el.style.color = 'var(--text)'; open.push(el); el.k = c.k;
          if (open.length === 2) { moves++; const [a, bb] = open; if (a.k === bb.k) { a.dataset.done = bb.dataset.done = 1; a.style.borderColor = bb.style.borderColor = 'var(--good)'; open = []; found++; if (found === 8) setTimeout(() => { b.append(K.el('div', { class: 'k-card', style: { textAlign: 'center', maxWidth: '400px', margin: '16px auto' } }, K.el('div', { class: 'k-big', text: '🎉' }), K.el('p', { text: `All matched in ${moves} moves and ${Math.round((Date.now() - t0) / 1000)} seconds!` }), K.btn('Play again', start, true))); }, 300); }
            else setTimeout(() => { for (const e of open) { e.style.background = 'linear-gradient(135deg,var(--c1),var(--c2))'; e.style.color = 'transparent'; } open = []; }, 800); }
          info.textContent = `Moves: ${moves} · Pairs: ${found}/8`; };
        grid.append(el); });
      info.textContent = 'Find the pairs: a cloud name and its two-letter code.'; b.append(info, grid); };
    start();
  }),
  X('cloudtyping', 'Cloud Typing Rain', '⌨️', 'Games', '#3d9bff', '#9b6bff', 'Type the falling weather words before they land', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let words = [], typed = '', score = 0, alive = false, speed = 1, best = 0; K.get('best', 0).then(b => best = b);
    const hud = K.el('span', { class: 'k-pill' }); st.append(K.el('div', { class: 'k-hud' }, hud));
    K.canvas(st, (x, w, h, t, dt) => {
      K.sky(x, w, h, '#1b2a52', '#3d6bd8'); x.fillStyle = '#2f6fc4'; x.fillRect(0, h - 26, w, 26);
      if (alive) { speed += dt * .02; if (Math.random() < dt * (.5 + speed * .4) && words.length < 8) words.push({ w: K.pick(WORDS), x: K.rand(30, w - 160), y: -10, v: K.rand(25, 45) * speed });
        for (const o of words) { o.y += o.v * dt; if (o.y > h - 30) { alive = false; if (score > best) { best = score; K.set('best', best); } K.over(st, 'Splash!', `"${o.w}" reached the ground. Score: ${score}`, 'Play again', start); } } }
      x.font = 'bold 20px Consolas, monospace';
      for (const o of words) { K.puff(x, o.x + o.w.length * 6, o.y - 6, 40, .3); const m = o.w.startsWith(typed) && typed ? typed.length : 0; x.fillStyle = '#ffd23d'; x.fillText(o.w.slice(0, m), o.x, o.y); x.fillStyle = '#fff'; x.fillText(o.w.slice(m), o.x + x.measureText(o.w.slice(0, m)).width, o.y); }
      hud.textContent = `Score ${score} · Best ${best} · Typing: ${typed || '…'}`;
    }, { fps: 60 });
    addEventListener('keydown', e => { if (!alive) return; if (e.key === 'Backspace') typed = typed.slice(0, -1); else if (/^[a-zA-Z]$/.test(e.key)) typed += e.key.toUpperCase(); const hit = words.find(o => o.w === typed); if (hit) { words = words.filter(o => o !== hit); score += hit.w.length; typed = ''; } else if (!words.some(o => o.w.startsWith(typed))) typed = ''; });
    function start() { words = []; typed = ''; score = 0; speed = 1; alive = true; }
    K.over(st, 'Cloud Typing Rain', 'Weather words fall from the clouds. Type each one before it hits the ground!', 'Start', start);
  }),
  X('wordsearch', 'Weather Word Search', '🔎', 'Games', '#36c98e', '#3d9bff', 'Find the hidden weather words', (root, K, app) => {
    K.top(app, root, K.btn('New puzzle', () => make())); const b = K.body(root);
    function make() {
      b.innerHTML = ''; const N = 12, g = Array.from({ length: N }, () => Array(N).fill('')); const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]]; const placed = [];
      for (const w of K.shuffle(WORDS.filter(w => w.length <= 10))) { if (placed.length >= 10) break; for (let tries = 0; tries < 60; tries++) { const [dx, dy] = K.pick(dirs); const x0 = K.int(0, N - 1), y0 = K.int(0, N - 1); const xe = x0 + dx * (w.length - 1), ye = y0 + dy * (w.length - 1); if (xe < 0 || xe >= N || ye < 0 || ye >= N) continue; let ok = true; for (let i = 0; i < w.length; i++) { const c = g[y0 + dy * i][x0 + dx * i]; if (c && c !== w[i]) { ok = false; break; } } if (!ok) continue; for (let i = 0; i < w.length; i++) g[y0 + dy * i][x0 + dx * i] = w[i]; placed.push({ w, x0, y0, dx, dy, found: false }); break; } }
      for (const r of g) for (let i = 0; i < N; i++) if (!r[i]) r[i] = String.fromCharCode(65 + K.int(0, 25));
      let sel = null; const cells = []; const grid = K.el('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${N}, 36px)`, gap: '3px', userSelect: 'none' } });
      g.forEach((row, y) => row.forEach((c, x) => { const el = K.el('div', { text: c, style: { width: '36px', height: '36px', display: 'grid', placeItems: 'center', borderRadius: '6px', background: 'var(--panel)', fontWeight: 700, cursor: 'pointer' } }); el.onmousedown = () => { sel = [x, y]; el.style.outline = '2px solid var(--acc)'; }; el.onmouseup = () => { if (!sel) return; check(sel, [x, y]); sel = null; cells.forEach(c => c.style.outline = ''); }; cells.push(el); grid.append(el); }));
      const list = K.el('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } }); const draw = () => { list.innerHTML = ''; placed.forEach(p => list.append(K.el('div', { text: p.w, style: { textDecoration: p.found ? 'line-through' : 'none', opacity: p.found ? .5 : 1, fontWeight: 600 } }))); }; draw();
      function check([x1, y1], [x2, y2]) { for (const p of placed) { const xe = p.x0 + p.dx * (p.w.length - 1), ye = p.y0 + p.dy * (p.w.length - 1); if ((x1 === p.x0 && y1 === p.y0 && x2 === xe && y2 === ye) || (x2 === p.x0 && y2 === p.y0 && x1 === xe && y1 === ye)) { p.found = true; for (let i = 0; i < p.w.length; i++) cells[(p.y0 + p.dy * i) * N + p.x0 + p.dx * i].style.background = 'linear-gradient(135deg,var(--c1),var(--c2))'; draw(); if (placed.every(q => q.found)) K.notify('Word search complete!', 'You found all ' + placed.length + ' words.'); } } }
      b.append(K.el('div', { style: { display: 'flex', gap: '30px', justifyContent: 'center', flexWrap: 'wrap' } }, grid, K.el('div', {}, K.el('div', { class: 'k-mut k-sm', text: 'Drag from the first letter to the last.', style: { marginBottom: '10px' } }), list)));
    }
    make();
  }),
  X('slidepuzzle', 'Sky Sliding Puzzle', '🧩', 'Games', '#ffb36b', '#3d6bd8', 'Slide the tiles to rebuild the stormy sky', (root, K, app) => {
    K.top(app, root, K.btn('Shuffle', () => shuffle())); const b = K.body(root); const n = 4; let tiles = [...Array(n * n).keys()], moves = 0;
    const img = K.el('canvas', { width: 400, height: 400 }); const x = img.getContext('2d'); K.sky(x, 400, 400, '#2a2a6a', '#ff9a5c'); for (let i = 0; i < 7; i++) K.cloud(x, 40 + i * 60, 120 + (i % 3) * 50, 1.2, .8, '255,220,200'); K.drawBolt(x, K.bolt(260, 60, 230, 400, 50, 6), 3); x.fillStyle = '#1a1030'; x.beginPath(); x.moveTo(0, 400); x.lineTo(0, 330); x.lineTo(120, 280); x.lineTo(220, 340); x.lineTo(320, 290); x.lineTo(400, 330); x.lineTo(400, 400); x.fill();
    const url = img.toDataURL(); const board = K.el('div', { style: { display: 'grid', gridTemplateColumns: `repeat(${n}, 90px)`, gap: '3px', justifyContent: 'center' } }); const info = K.el('div', { class: 'k-mut', style: { textAlign: 'center', marginTop: '10px' } });
    const draw = () => { board.innerHTML = ''; tiles.forEach((tile, i) => { const blank = tile === n * n - 1; board.append(K.el('div', { style: { width: '90px', height: '90px', borderRadius: '6px', cursor: 'pointer', background: blank ? 'transparent' : `url(${url}) ${-(tile % n) * 100 * 0.9}px ${-Math.floor(tile / n) * 100 * 0.9}px / 360px 360px` }, onclick: () => move(i) })); }); info.textContent = tiles.every((t, i) => t === i) && moves ? `🎉 Solved in ${moves} moves!` : `Moves: ${moves}`; };
    const move = i => { const e = tiles.indexOf(n * n - 1); const [r1, c1, r2, c2] = [Math.floor(i / n), i % n, Math.floor(e / n), e % n]; if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return; [tiles[i], tiles[e]] = [tiles[e], tiles[i]]; moves++; draw(); };
    const shuffle = () => { tiles = [...Array(n * n).keys()]; for (let k = 0; k < 300; k++) { const e = tiles.indexOf(n * n - 1); const nb = [e - n, e + n, e % n ? e - 1 : -1, e % n < n - 1 ? e + 1 : -1].filter(v => v >= 0 && v < n * n); const j = K.pick(nb); [tiles[e], tiles[j]] = [tiles[j], tiles[e]]; } moves = 0; draw(); };
    b.append(K.el('div', { style: { display: 'flex', gap: '24px', justifyContent: 'center', flexWrap: 'wrap', alignItems: 'start' } }, board, K.el('img', { src: url, style: { width: '160px', borderRadius: '8px', opacity: .8 } })), info); shuffle();
  }),
  X('wordguess', 'Weather Word Guess', '🔤', 'Games', '#ff8a3d', '#9b6bff', 'Guess the weather word letter by letter', (root, K, app) => {
    K.top(app, root); const b = K.body(root); let word, got, wrong;
    const start = () => { word = K.pick(WORDS); got = new Set(); wrong = 0; draw(); };
    function draw() { b.innerHTML = ''; const done = [...word].every(c => got.has(c)), lost = wrong >= 7;
      const drops = '💧'.repeat(7 - wrong) + '🌵'.repeat(wrong);
      b.append(K.el('div', { class: 'k-card', style: { maxWidth: '620px', margin: '0 auto', textAlign: 'center' } }, K.el('div', { style: { fontSize: '26px', letterSpacing: '4px' }, text: drops }), K.el('div', { class: 'k-mut k-sm', text: 'Each wrong guess dries up a raindrop.' }),
        K.el('div', { style: { fontSize: '38px', fontWeight: 800, letterSpacing: '10px', margin: '18px 0', fontFamily: 'Consolas, monospace' }, text: [...word].map(c => got.has(c) || lost ? c : '_').join('') }),
        done || lost ? K.el('div', {}, K.el('h2', { text: done ? '🌈 You got it!' : '☀️ Dried up! The word was ' + word }), K.btn('Next word', start, true)) : K.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' } }, [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => K.el('button', { class: 'k-btn', text: c, disabled: got.has(c), style: { width: '40px' }, onclick: () => { got.add(c); if (!word.includes(c)) wrong++; draw(); } }))))); }
    start();
  }),
  X('hailgrowth', 'Grow a Hailstone', '🧊', 'Games', '#bfe6ff', '#9b6bff', 'Ride the updraft to build the biggest hailstone', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let y = .8, vy = 0, size = .5, layers = 0, frozen = false, playing = false, up = false, best = 0, updraftX = .5, hx = .5; K.get('best', 0).then(b => best = b);
    const hud = K.el('span', { class: 'k-pill' }); st.append(K.el('div', { class: 'k-hud' }, hud));
    K.canvas(st, (x, w, h, t, dt) => {
      K.sky(x, w, h, '#2a3140', '#5a6680'); const fl = h * .45; x.fillStyle = 'rgba(180,220,255,.08)'; x.fillRect(0, 0, w, fl); x.strokeStyle = 'rgba(255,255,255,.4)'; x.setLineDash([8, 8]); x.beginPath(); x.moveTo(0, fl); x.lineTo(w, fl); x.stroke(); x.setLineDash([]); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText('Freezing level — above here water freezes onto the stone', 10, fl - 8);
      updraftX = .5 + Math.sin(t * .4) * .25; const ux = updraftX * w; const g = x.createLinearGradient(ux - 90, 0, ux + 90, 0); g.addColorStop(0, 'rgba(255,120,80,0)'); g.addColorStop(.5, 'rgba(255,120,80,.25)'); g.addColorStop(1, 'rgba(255,120,80,0)'); x.fillStyle = g; x.fillRect(ux - 90, 0, 180, h);
      if (playing) { const inDraft = Math.abs(hx - updraftX) < .09; const lift = inDraft ? 1.2 - size * .05 : -.2; vy += (lift - .45 - size * .02) * dt; vy *= .98; y = K.clamp(y - vy * dt, .02, 1);
        if (up) hx += (Math.sign(updraftX - hx) || 0) * 0; const above = y * h < fl; if (above && !frozen) { frozen = true; layers++; } if (!above) frozen = false; if (above) size += dt * .25 * (inDraft ? 1 : .3);
        if (y >= 1) { playing = false; const cm = (size * 1.2).toFixed(1); if (+cm > best) { best = +cm; K.set('best', best); } K.over(st, 'Splat!', `Your hailstone fell out: ${cm} cm with ${layers} layers. ${cm > 5 ? 'Giant hail!' : cm > 2.5 ? 'Severe-sized hail!' : 'Small hail.'}`, 'Grow another', start); } }
      const px = hx * w, py = y * h, r = 4 + size * 5; for (let i = Math.min(layers, 12); i >= 0; i--) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.95)' : 'rgba(200,225,255,.95)'; x.beginPath(); x.arc(px, py, r * (1 - i * .06), 0, 7); x.fill(); }
      hud.textContent = `Size ${(size * 1.2).toFixed(1)} cm · Layers ${layers} · Best ${best} cm`;
    }, { fps: 60 });
    st.addEventListener('mousemove', e => { const r = st.getBoundingClientRect(); hx = (e.clientX - r.left) / r.width; });
    function start() { y = .8; vy = 0; size = .5; layers = 0; playing = true; }
    K.over(st, 'Grow a Hailstone', 'Keep your hailstone (move the mouse) inside the orange updraft. Each trip above the freezing line adds a layer of ice. Drift out of the updraft and it falls!', 'Start', start);
  }),
  X('windbarbs', 'Wind Barb Trainer', '🎏', 'Learn', '#2bd4c9', '#5d7bff', 'Read the wind symbols on weather maps', (root, K, app) => {
    K.top(app, root); const b = K.body(root); let score = 0, n = 0, ans;
    const barb = kt => { const c = K.el('canvas', { width: 220, height: 220 }); const x = c.getContext('2d'); x.translate(110, 110); x.rotate(K.rand(0, 6.28)); x.strokeStyle = x.fillStyle = getComputedStyle(document.body).color; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 6, 0, 7); x.stroke(); x.beginPath(); x.moveTo(0, -6); x.lineTo(0, -90); x.stroke(); let r = Math.round(kt / 5) * 5, pos = -90;
      while (r >= 50) { x.beginPath(); x.moveTo(0, pos); x.lineTo(28, pos + 6); x.lineTo(0, pos + 14); x.fill(); pos += 18; r -= 50; } while (r >= 10) { x.beginPath(); x.moveTo(0, pos); x.lineTo(30, pos - 10); x.stroke(); pos += 10; r -= 10; } if (r >= 5) { if (pos === -90) pos += 10; x.beginPath(); x.moveTo(0, pos); x.lineTo(15, pos - 5); x.stroke(); } return c; };
    const next = () => { b.innerHTML = ''; ans = K.pick([5, 10, 15, 20, 25, 30, 35, 40, 50, 55, 60, 65, 75, 80, 100]); const opts = K.shuffle([ans, ...K.shuffle([5, 10, 15, 20, 25, 30, 35, 40, 50, 55, 60, 65, 75, 80, 100].filter(v => v !== ans)).slice(0, 3)]);
      const fb = K.el('div'); b.append(K.el('div', { class: 'k-card', style: { maxWidth: '520px', margin: '0 auto', textAlign: 'center' } }, K.el('div', { class: 'k-mut', text: `Score ${score}/${n} · How fast is this wind?` }), barb(ans), K.el('div', { class: 'k-row', style: { justifyContent: 'center' } }, opts.map(o => K.btn(o + ' knots', e => { n++; const ok = o === ans; if (ok) score++; e.target.classList.add(ok ? 'p' : ''); fb.innerHTML = ''; fb.append(K.el('div', { class: 'k-note', html: (ok ? '✅ Right! ' : `❌ It was ${ans} knots. `) + 'Half barb = 5 knots, full barb = 10, triangle (pennant) = 50. The staff points to where the wind comes from.' }), K.btn('Next', next, true)); }))), fb)); };
    next();
  }),
  X('flashtimer', 'Flash-to-Bang Timer', '⏲️', 'Lightning', '#ffd23d', '#3d9bff', 'Tap at the flash, tap at the thunder', (root, K, app) => {
    K.top(app, root); const b = K.body(root); let t0 = null, hist = []; K.get('hist', []).then(h => { hist = h; draw(); });
    const big = K.el('div', { class: 'k-big', style: { fontSize: '54px', textAlign: 'center' }, text: '0.0 s' }); const btn = K.el('button', { class: 'k-btn p', style: { width: '100%', height: '140px', fontSize: '28px', borderRadius: '20px' }, text: '⚡ I saw a flash' }); const list = K.el('div'); let tick;
    btn.onclick = async () => { if (t0 == null) { t0 = performance.now(); btn.textContent = '🔊 I heard thunder'; tick = setInterval(() => big.textContent = ((performance.now() - t0) / 1000).toFixed(1) + ' s', 50); } else { clearInterval(tick); const s = (performance.now() - t0) / 1000; t0 = null; btn.textContent = '⚡ I saw a flash'; const km = s * .343; hist.unshift({ t: Date.now(), s, km }); hist = hist.slice(0, 30); await K.set('hist', hist); big.textContent = `${km.toFixed(1)} km away`; if (km < 10) K.notify('⚡ Lightning is close', `${km.toFixed(1)} km away — go indoors and stay there 30 minutes after the last thunder.`); draw(); } };
    function draw() { list.innerHTML = ''; if (hist.length > 1) { const trend = hist[0].km - hist[1].km; list.append(K.el('div', { class: 'k-note', html: trend < -0.3 ? '🔴 The storm is getting <b>closer</b>.' : trend > .3 ? '🟢 The storm is moving <b>away</b>.' : '🟡 The storm is about the same distance.' })); } const t = K.el('table', { class: 'k-t' }, K.el('tr', {}, K.el('th', { text: 'Time' }), K.el('th', { text: 'Seconds' }), K.el('th', { text: 'Distance' }))); hist.forEach(h => t.append(K.el('tr', {}, K.el('td', { text: new Date(h.t).toLocaleTimeString() }), K.el('td', { text: h.s.toFixed(1) }), K.el('td', { text: h.km.toFixed(1) + ' km' })))); list.append(t); }
    b.append(K.el('div', { style: { maxWidth: '520px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '14px' } }, big, btn, list));
  }),
  X('strikecounter', 'Lightning Strike Counter', '🔢', 'Lightning', '#9b6bff', '#ffd23d', 'Count flashes during a storm and see the rate', (root, K, app) => {
    K.top(app, root); const b = K.body(root); let taps = [], start = null; const big = K.el('div', { class: 'k-big', style: { textAlign: 'center', fontSize: '60px' }, text: '0' }); const rate = K.el('div', { class: 'k-mut', style: { textAlign: 'center' } }); const chart = K.el('canvas', { style: { width: '100%', height: '140px' } });
    const draw = () => { big.textContent = taps.length; const now = Date.now(); const lastMin = taps.filter(t => now - t < 60000).length; rate.textContent = `${lastMin} flashes in the last minute · ${start ? Math.round((now - start) / 60000) : 0} min recorded`; const x = chart.getContext('2d'); const W = chart.width = chart.clientWidth * 2, H = chart.height = 280; x.clearRect(0, 0, W, H); if (!start) return; const mins = Math.max(1, Math.ceil((now - start) / 60000)); const bins = Array(mins).fill(0); taps.forEach(t => bins[Math.min(mins - 1, Math.floor((t - start) / 60000))]++); const mx = Math.max(...bins, 1); bins.forEach((v, i) => { x.fillStyle = '#ffd23d'; const bw = W / mins; x.fillRect(i * bw + 2, H - v / mx * (H - 20), bw - 4, v / mx * (H - 20)); }); };
    setInterval(draw, 1000);
    b.append(K.el('div', { style: { maxWidth: '560px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '12px' } }, big, rate, K.el('button', { class: 'k-btn p', style: { height: '120px', fontSize: '26px', borderRadius: '20px' }, text: '⚡ Flash!', onclick: () => { if (!start) start = Date.now(); taps.push(Date.now()); draw(); } }), K.el('div', { class: 'k-card' }, K.el('div', { class: 'k-mut k-sm', text: 'Flashes per minute' }), chart),
      K.el('div', { class: 'k-row' }, K.btn('Save this storm', async () => { const all = await K.get('storms', []); all.unshift({ t: start, n: taps.length, mins: Math.round((Date.now() - start) / 60000) }); await K.set('storms', all); K.notify('Storm saved', `${taps.length} flashes`); taps = []; start = null; draw(); }), K.btn('Reset', () => { taps = []; start = null; draw(); }))));
  }),
  X('safetytimer', '30-Minute Lightning Timer', '🛡️', 'Lightning', '#36c98e', '#ffd23d', 'Tells you when it\'s safe to go back outside', (root, K, app) => {
    K.top(app, root); const b = K.body(root); let last = null, iv; K.get('last', null).then(v => { if (v && Date.now() - v < 1800000) { last = v; run(); } else draw(); });
    const ring = K.el('canvas', { width: 520, height: 520, style: { width: '260px', height: '260px', display: 'block', margin: '0 auto' } }); const msg = K.el('div', { style: { textAlign: 'center', fontSize: '18px' } });
    function draw() { const x = ring.getContext('2d'); x.clearRect(0, 0, 520, 520); const left = last ? Math.max(0, 1800000 - (Date.now() - last)) : 0; x.lineWidth = 30; x.strokeStyle = 'rgba(128,128,128,.2)'; x.beginPath(); x.arc(260, 260, 220, 0, 7); x.stroke(); x.strokeStyle = left ? '#ffd23d' : '#36c98e'; x.lineCap = 'round'; x.beginPath(); x.arc(260, 260, 220, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * (left / 1800000)); x.stroke();
      x.fillStyle = getComputedStyle(document.body).color; x.font = 'bold 84px sans-serif'; x.textAlign = 'center'; x.fillText(left ? `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')}` : '✓', 260, 290);
      msg.innerHTML = last ? (left ? 'Stay indoors. Press the button again every time you hear thunder.' : '<b style="color:#36c98e">30 minutes with no thunder — it should be safe to go outside.</b>') : 'Press the button when you hear thunder.'; }
    function run() { clearInterval(iv); iv = setInterval(() => { draw(); if (last && Date.now() - last >= 1800000) { clearInterval(iv); K.notify('✅ Safe to go outside', 'No thunder for 30 minutes.'); K.set('last', null); } }, 1000); draw(); }
    b.append(ring, msg, K.el('div', { style: { textAlign: 'center', marginTop: '16px' } }, K.el('button', { class: 'k-btn p', style: { fontSize: '20px', padding: '16px 30px' }, text: '🔊 I heard thunder', onclick: () => { last = Date.now(); K.set('last', last); run(); } })), K.el('div', { class: 'k-note', style: { maxWidth: '520px', margin: '16px auto' }, text: 'Keep this window open — it will send a TrimangeesOS notification when the 30 minutes are up.' }));
  }),
  X('skynow', 'Sky Now', '🌤️', 'Weather tools', '#3d9bff', '#ffd23d', 'Live sky conditions from your TrimangeesOS weather', (root, K, app) => {
    K.top(app, root, K.btn('Refresh', () => load())); const b = K.body(root);
    async function load() {
      b.innerHTML = '<div class="k-mut">Loading the weather…</div>'; const w = await K.T.weather().catch(() => null); const sky = await K.T.sky().catch(() => null); const place = await (K.T.place ? K.T.place() : null);
      b.innerHTML = ''; if (!w || !w.current) { b.append(K.el('div', { class: 'k-card', text: 'No weather yet — TrimangeesOS needs the internet once to get a forecast.' })); return; }
      const c = w.current, hr = w.hourly || {}; let i0 = (hr.time || []).findIndex(t => new Date(t).getTime() >= Date.now() - 3600e3); if (i0 < 0) i0 = 0; const lo = (hr.cloud_cover_low || [])[i0] ?? 0, mid = (hr.cloud_cover_mid || [])[i0] ?? 0, hi = (hr.cloud_cover_high || [])[i0] ?? 0;
      const bar = (label, v, c1) => K.el('div', { style: { marginBottom: '10px' } }, K.el('div', { class: 'k-row', style: { justifyContent: 'space-between' } }, K.el('span', { text: label }), K.el('b', { text: v + '%' })), K.el('div', { class: 'k-bar' }, K.el('i', { style: { width: v + '%' } })));
      b.append(K.el('div', { class: 'k-grid' },
        K.el('div', { class: 'k-card' }, K.el('div', { class: 'k-mut', text: place ? place.name : 'Now' }), K.el('div', { class: 'k-big', text: Math.round(c.temperature_2m) + '°C' }), K.el('div', { class: 'k-mut', text: `Feels like ${Math.round(c.apparent_temperature ?? c.temperature_2m)}° · humidity ${c.relative_humidity_2m}%` }), c.dew_point_2m != null ? K.el('div', { class: 'k-mut', text: `Dew point ${Math.round(c.dew_point_2m)}° · cloud base ≈ ${Math.round(Math.max(0, (c.temperature_2m - c.dew_point_2m) * 125))} m` }) : null),
        K.el('div', { class: 'k-card' }, K.el('b', { text: 'Clouds by height (now)' }), K.el('div', { style: { height: '10px' } }), bar('High (cirrus level)', hi), bar('Middle (alto- level)', mid), bar('Low (cumulus, stratus)', lo)),
        K.el('div', { class: 'k-card' }, K.el('b', { text: 'Wind & pressure' }), K.el('div', { class: 'k-big', style: { fontSize: '26px' }, text: `${Math.round(c.wind_speed_10m)} km/h` }), K.el('div', { class: 'k-mut', text: c.wind_direction_10m != null ? `from ${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(c.wind_direction_10m / 45) % 8]}` : '' }), c.pressure_msl ? K.el('div', { class: 'k-mut', text: `Pressure ${Math.round(c.pressure_msl)} hPa` }) : null)));
      const list = (sky && sky.list) || []; b.append(K.el('h3', { text: 'Clouds to look for' }), list.length ? K.el('div', { class: 'k-grid' }, list.map(s => K.el('div', { class: 'k-card' }, K.el('b', { text: s.name }), K.el('div', { class: 'k-bar', style: { margin: '6px 0' } }, K.el('i', { style: { width: s.score + '%' } })), K.el('div', { class: 'k-sm', text: `${s.label} · best around ${s.at}` }), K.el('div', { class: 'k-sm k-mut', text: s.why }), K.btn('Learn about it', () => K.T.open('atlas', { cloud: s.name }))))) : K.el('div', { class: 'k-mut', text: sky ? 'Not much cloud expected in the next few hours.' : 'Cloud suggestions appear when this app runs inside TrimangeesOS Max.' }));
    }
    load(); K.T.on('weather', () => load());
  }),
  X('barometer', 'Barometer', '🧭', 'Weather tools', '#c48a2a', '#5a3d22', 'A classic dial barometer using your local pressure', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let p = 1013, set = null, live = false;
    K.T.weather().then(w => { if (w && w.current && w.current.pressure_msl) { p = w.current.pressure_msl; live = true; } K.get('set', null).then(s => set = s); }).catch(() => {});
    K.canvas(st, (x, w, h) => {
      x.fillStyle = '#1a1410'; x.fillRect(0, 0, w, h); const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .42; const g = x.createRadialGradient(cx, cy - R * .3, R * .1, cx, cy, R); g.addColorStop(0, '#f8efdc'); g.addColorStop(1, '#d9c7a0'); x.fillStyle = '#8a6a3a'; x.beginPath(); x.arc(cx, cy, R + 14, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      const ang = v => (-225 + (v - 960) / 100 * 270) * Math.PI / 180; x.strokeStyle = '#3a2a1a'; x.fillStyle = '#3a2a1a'; x.textAlign = 'center';
      for (let v = 960; v <= 1060; v += 2) { const a = ang(v), L = v % 10 ? 8 : 18; x.lineWidth = v % 10 ? 1 : 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * (R - 10), cy + Math.sin(a) * (R - 10)); x.lineTo(cx + Math.cos(a) * (R - 10 - L), cy + Math.sin(a) * (R - 10 - L)); x.stroke(); if (v % 20 === 0) { x.font = `${R * .07}px serif`; x.fillText(v, cx + Math.cos(a) * (R - 48), cy + Math.sin(a) * (R - 48) + 5); } }
      [['STORMY', 965], ['RAIN', 985], ['CHANGE', 1005], ['FAIR', 1025], ['VERY DRY', 1045]].forEach(([s, v]) => { const a = ang(v); x.font = `bold ${R * .075}px serif`; x.fillText(s, cx + Math.cos(a) * R * .55, cy + Math.sin(a) * R * .55); });
      if (set) { const a = ang(set); x.strokeStyle = '#c48a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * R * .75, cy + Math.sin(a) * R * .75); x.stroke(); }
      const a = ang(p); x.strokeStyle = '#111'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx - Math.cos(a) * 20, cy - Math.sin(a) * 20); x.lineTo(cx + Math.cos(a) * R * .85, cy + Math.sin(a) * R * .85); x.stroke(); x.fillStyle = '#c48a2a'; x.beginPath(); x.arc(cx, cy, 10, 0, 7); x.fill();
      x.fillStyle = '#3a2a1a'; x.font = `${R * .08}px serif`; x.fillText(`${p.toFixed(1)} hPa`, cx, cy + R * .45); x.font = `${R * .055}px sans-serif`; x.fillText(live ? 'Live from your forecast' : 'Demo pressure', cx, cy + R * .58);
      if (set) { const d = p - set; x.fillText(d < -1 ? '↓ Falling — weather getting worse' : d > 1 ? '↑ Rising — weather improving' : '→ Steady', cx, cy + R * .7); }
    });
    K.ctl(root, K.btn('Set the gold pointer', async () => { set = p; await K.set('set', set); }), K.el('span', { class: 'k-mut k-sm', text: 'Set the gold pointer now and look again later — the change tells you more than the number.' }));
  }),
  X('windcompass', 'Wind Compass', '🧭', 'Wind', '#2bd4c9', '#3d6bd8', 'Live wind direction and speed from your forecast', (root, K, app) => {
    K.top(app, root); const st = K.stage(root); let dir = 225, spd = 12, gust = 20, live = false;
    K.T.weather().then(w => { if (w && w.current && w.current.wind_direction_10m != null) { dir = w.current.wind_direction_10m; spd = w.current.wind_speed_10m; gust = w.current.wind_gusts_10m || spd; live = true; } }).catch(() => {});
    K.canvas(st, (x, w, h, t) => {
      x.fillStyle = '#0f1a2e'; x.fillRect(0, 0, w, h); const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .4;
      x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = 'bold 18px sans-serif';
      ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].forEach((s, i) => { const a = (i * 45 - 90) * Math.PI / 180; x.fillStyle = s === 'N' ? '#ff5f6d' : '#fff'; x.fillText(s, cx + Math.cos(a) * (R + 22), cy + Math.sin(a) * (R + 22) + 6); });
      const a = (dir - 90) * Math.PI / 180; const wob = Math.sin(t * 3) * 3 * Math.PI / 180;
      for (let i = 0; i < 26; i++) { const f = ((t * spd / 15 + i / 26) % 1); const px = cx + Math.cos(a + Math.PI) * 0 + Math.cos(a) * R * (1 - 2 * f) + Math.cos(a + Math.PI / 2) * ((i % 5) - 2) * 28, py = cy + Math.sin(a) * R * (1 - 2 * f) + Math.sin(a + Math.PI / 2) * ((i % 5) - 2) * 28; x.fillStyle = `rgba(140,220,255,${Math.sin(f * Math.PI) * .7})`; x.fillRect(px, py, 3, 3); }
      x.save(); x.translate(cx, cy); x.rotate(a + wob + Math.PI); x.fillStyle = '#ffd23d'; x.beginPath(); x.moveTo(R * .8, 0); x.lineTo(R * .5, -18); x.lineTo(R * .5, 18); x.fill(); x.fillRect(-R * .6, -5, R * 1.15, 10); x.restore();
      x.fillStyle = '#fff'; x.font = 'bold 34px sans-serif'; x.fillText(`${Math.round(spd)} km/h`, cx, cy + 12); x.font = '14px sans-serif'; x.fillText(`from ${['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(dir / 45) % 8]} (${Math.round(dir)}°) · gusts ${Math.round(gust)} km/h`, cx, cy + 36); x.fillText(live ? 'Live from your forecast' : 'Demo wind (no forecast yet)', cx, h - 16);
    });
    K.ctl(root, K.el('span', { class: 'k-mut k-sm', text: 'The arrow points where the wind is blowing to; the letters show where it comes from (that is how winds are named).' }));
  }),
  X('stormwatcher', 'Storm Watcher', '🚨', 'Storms', '#e0344d', '#ffd23d', 'Watches the forecast and alerts you about storms', (root, K, app) => {
    K.top(app, root); const b = K.body(root); let cfg = { cape: 1500, rain: 10, gust: 50 }; K.get('cfg', cfg).then(c => { cfg = c; check(); });
    const out = K.el('div');
    async function check() {
      out.innerHTML = '<div class="k-mut">Checking the next 24 hours…</div>'; const w = await K.T.weather().catch(() => null); out.innerHTML = '';
      if (!w || !w.hourly) { out.append(K.el('div', { class: 'k-card', text: 'No forecast yet.' })); return; } const hr = w.hourly; const alerts = [];
      let i0 = hr.time.findIndex(t => new Date(t).getTime() >= Date.now() - 3600e3); if (i0 < 0) i0 = 0;
      for (let i = i0; i < Math.min(hr.time.length, i0 + 24); i++) { const tm = new Date(hr.time[i]).toLocaleTimeString([], { hour: 'numeric' }); if ((hr.weather_code || [])[i] >= 95) alerts.push(['⛈️', 'Thunderstorm', tm]); else if ((hr.cape || [])[i] >= cfg.cape) alerts.push(['⚡', `Storm energy ${Math.round(hr.cape[i])} J/kg`, tm]); if ((hr.precipitation || [])[i] >= cfg.rain) alerts.push(['🌧️', `Heavy rain ${hr.precipitation[i]} mm/h`, tm]); if ((hr.wind_gusts_10m || [])[i] >= cfg.gust) alerts.push(['💨', `Gusts ${Math.round(hr.wind_gusts_10m[i])} km/h`, tm]); }
      const seen = new Set(); const uniq = alerts.filter(a => { const k = a[1].split(' ')[0] + a[0]; if (seen.has(k)) return false; seen.add(k); return true; });
      if (!uniq.length) out.append(K.el('div', { class: 'k-card', style: { textAlign: 'center' } }, K.el('div', { style: { fontSize: '50px' }, text: '😌' }), K.el('b', { text: 'No storms expected in the next 24 hours' })));
      else { out.append(K.el('div', { class: 'k-grid' }, uniq.map(([i, t, at]) => K.el('div', { class: 'k-card' }, K.el('div', { style: { fontSize: '34px' }, text: i }), K.el('b', { text: t }), K.el('div', { class: 'k-mut', text: 'from around ' + at }))))); const key = new Date().toDateString() + uniq.length; if ((await K.get('notified', '')) !== key) { K.set('notified', key); K.notify('🚨 Storm Watcher', uniq.map(a => `${a[1]} (~${a[2]})`).join(' · ')); } }
      out.append(K.el('div', { class: 'k-mut k-sm', style: { marginTop: '10px' }, text: 'Last checked ' + new Date().toLocaleTimeString() + ' · checks again every 30 minutes while open' }));
    }
    const num = (label, k) => K.el('label', { class: 'k-f' }, label, K.el('input', { class: 'k-in', type: 'number', value: cfg[k], onchange: e => { cfg[k] = +e.target.value; K.set('cfg', cfg); check(); } }));
    b.append(K.el('div', { class: 'k-card', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: '10px', marginBottom: '14px' } }, num('Alert at storm energy (J/kg)', 'cape'), num('Alert at rain (mm/h)', 'rain'), num('Alert at gusts (km/h)', 'gust')), out);
    setInterval(check, 1800000); K.T.on('weather', check);
  }),
  X('cloudnames', 'Cloud Name Generator', '🏷️', 'Clouds', '#ffb36b', '#36c98e', 'Invent official-sounding cloud names — and learn what they mean', (root, K, app) => {
    K.top(app, root); const b = K.body(root); const G = [['Cumulus', 'heaped'], ['Stratocumulus', 'layered heaps'], ['Altocumulus', 'middle heaps'], ['Cirrus', 'hair-like'], ['Cumulonimbus', 'heaped rain'], ['Altostratus', 'middle layer']]; const S = [['castellanus', 'with castle turrets'], ['lenticularis', 'lens-shaped'], ['floccus', 'in woolly tufts'], ['fractus', 'broken into rags'], ['congestus', 'piled very high'], ['uncinus', 'hooked'], ['capillatus', 'with a hairy top'], ['volutus', 'rolled like a tube']]; const V = [['undulatus', 'in waves'], ['radiatus', 'in rays'], ['duplicatus', 'in two layers'], ['translucidus', 'see-through'], ['opacus', 'thick and opaque']]; const F = [['pileus', 'wearing a cap'], ['mamma', 'with pouches'], ['virga', 'trailing rain that never lands'], ['incus', 'with an anvil'], ['asperitas', 'with a rough, wavy base'], ['velum', 'with a veil']];
    const card = K.el('div', { class: 'k-card', style: { maxWidth: '620px', margin: '20px auto', textAlign: 'center', padding: '30px' } });
    const go = () => { const g = K.pick(G), s = K.pick(S), v = K.pick(V), f = K.pick(F); card.innerHTML = ''; card.append(K.el('div', { style: { fontSize: '30px', fontWeight: 800, fontStyle: 'italic' }, text: `${g[0]} ${s[0]} ${v[0]} ${f[0]}` }), K.el('p', { class: 'k-mut', style: { fontSize: '16px' }, text: `A ${g[1]} cloud, ${s[1]}, ${v[1]}, ${f[1]}.` }), K.el('div', { class: 'k-sm k-mut', text: 'Real names go genus → species → variety → feature. Not every mix happens in nature!' }), K.el('div', { class: 'k-row', style: { justifyContent: 'center', marginTop: '14px' } }, K.btn('Another', go, true), K.btn('🔊 Say it', () => K.T.speak(`${g[0]} ${s[0]} ${v[0]} ${f[0]}`)), K.btn('Copy', () => K.T.clipboard ? K.T.clipboard(`${g[0]} ${s[0]} ${v[0]} ${f[0]}`) : null))); };
    b.append(card); go();
  })
];
list.WORDS = WORDS;
module.exports = list;
