// TrimangeesOS Max 1.9 — part C: Night Sky (offline star map) and Focus Timer (with weather sounds).
(function () {
  const { h, esc, Settings, Bus, Notify, Apps, WM } = Tri; const I = Icons;
  const rad = Math.PI / 180, deg = 180 / Math.PI;

  // ---------------- star catalogue (J2000: RA hours, Dec degrees, magnitude) ----------------
  const STARS = [['Sirius',6.752,-16.716,-1.46,'#cfe0ff'],['Canopus',6.399,-52.696,-.74],['Arcturus',14.261,19.182,-.05,'#ffd9a8'],['Vega',18.616,38.784,.03,'#d8e6ff'],['Capella',5.278,45.998,.08,'#fff1c4'],['Rigel',5.242,-8.202,.13,'#c8dcff'],['Procyon',7.655,5.225,.34],['Betelgeuse',5.919,7.407,.42,'#ffb38a'],['Achernar',1.629,-57.237,.46],['Hadar',14.064,-60.373,.61],['Altair',19.846,8.868,.76],['Acrux',12.443,-63.099,.77],['Aldebaran',4.599,16.509,.86,'#ffc59a'],['Antares',16.49,-26.432,.96,'#ff9f80'],['Spica',13.42,-11.161,.97,'#cddcff'],['Pollux',7.755,28.026,1.14,'#ffe2b8'],['Fomalhaut',22.961,-29.622,1.16],['Deneb',20.69,45.28,1.25],['Mimosa',12.795,-59.689,1.25],['Regulus',10.14,11.967,1.35],['Adhara',6.977,-28.972,1.5],['Castor',7.577,31.888,1.58],['Gacrux',12.519,-57.113,1.63,'#ffb79a'],['Shaula',17.56,-37.104,1.62],['Bellatrix',5.419,6.35,1.64],['Elnath',5.438,28.608,1.65],['Miaplacidus',9.22,-69.717,1.68],['Alnilam',5.604,-1.202,1.69],['Alnair',22.137,-46.961,1.74],['Alnitak',5.679,-1.943,1.77],['Alioth',12.9,55.96,1.77],['Dubhe',11.062,61.751,1.79,'#ffe0b0'],['Mirfak',3.405,49.861,1.8],['Wezen',7.14,-26.393,1.83],['Kaus Australis',18.403,-34.385,1.85],['Alkaid',13.792,49.313,1.86],['Avior',8.375,-59.51,1.86],['Sargas',17.622,-42.998,1.87],['Menkalinan',5.992,44.948,1.9],['Atria',16.811,-69.028,1.91],['Alhena',6.629,16.399,1.93],['Peacock',20.427,-56.735,1.94],['Polaris',2.53,89.264,1.98],['Mirzam',6.378,-17.956,1.98],['Alphard',9.46,-8.659,1.99,'#ffc9a0'],['Hamal',2.12,23.462,2],['Algieba',10.333,19.842,2.01],['Diphda',.727,-17.987,2.04],['Nunki',18.921,-26.297,2.05],['Menkent',14.111,-36.37,2.06],['Mirach',1.162,35.621,2.06],['Alpheratz',.14,29.091,2.06],['Rasalhague',17.582,12.56,2.08],['Kochab',14.845,74.156,2.08,'#ffd2a0'],['Saiph',5.796,-9.67,2.09],['Algol',3.136,40.956,2.12],['Denebola',11.818,14.572,2.14],['Mizar',13.399,54.925,2.23],['Mintaka',5.533,-.299,2.23],['Sadr',20.37,40.257,2.23],['Schedar',.675,56.537,2.24],['Caph',.153,59.15,2.28],['Dschubba',16.006,-22.622,2.29],['Larawag',16.836,-34.293,2.29],['Merak',11.031,56.382,2.37],['Enif',21.736,9.875,2.39],['Scheat',23.063,28.083,2.42],['Aludra',7.402,-29.303,2.45],['Phecda',11.897,53.695,2.44],['Navi',.945,60.717,2.47],['Gienah',20.77,33.97,2.48],['Markab',23.079,15.205,2.49],['Zosma',11.235,20.524,2.56],['Ascella',19.044,-29.88,2.6],['Acrab',16.091,-19.806,2.62],['Ruchbah',1.43,60.235,2.68],['Lesath',17.513,-37.296,2.7],['Kaus Media',18.35,-29.828,2.7],['Tarazed',19.771,10.613,2.72],['Imai',12.252,-58.749,2.79],['Kaus Borealis',18.466,-25.422,2.81],['Algenib',.221,15.184,2.83],['Alcyone',3.791,24.105,2.87],['Fawaris',19.75,45.131,2.87],['Alnasl',18.097,-30.424,2.98],['Ras Elased',9.764,23.774,2.98],['Albireo',19.512,27.96,3.08],['Phi Sgr',18.761,-26.991,3.17],['Sulafat',18.982,32.69,3.25],['Megrez',12.257,57.033,3.31],['Chertan',11.237,15.43,3.33],['Tau Sgr',19.116,-27.671,3.32],['Segin',1.907,63.67,3.37],['Meissa',5.586,9.934,3.39],['Subra',10.122,16.763,3.48],['Sheliak',18.835,33.363,3.52],['Alshain',19.922,6.407,3.71]];
  const S = Object.fromEntries(STARS.map(s => [s[0], s]));
  const LINES = { 'Orion': [['Betelgeuse','Meissa'],['Meissa','Bellatrix'],['Bellatrix','Mintaka'],['Betelgeuse','Alnitak'],['Mintaka','Alnilam'],['Alnilam','Alnitak'],['Mintaka','Rigel'],['Alnitak','Saiph']], 'Big Dipper': [['Dubhe','Merak'],['Merak','Phecda'],['Phecda','Megrez'],['Megrez','Dubhe'],['Megrez','Alioth'],['Alioth','Mizar'],['Mizar','Alkaid']], 'Cassiopeia': [['Caph','Schedar'],['Schedar','Navi'],['Navi','Ruchbah'],['Ruchbah','Segin']], 'Cygnus': [['Deneb','Sadr'],['Sadr','Albireo'],['Gienah','Sadr'],['Sadr','Fawaris']], 'Scorpius': [['Acrab','Dschubba'],['Dschubba','Antares'],['Antares','Larawag'],['Larawag','Sargas'],['Sargas','Shaula'],['Shaula','Lesath']], 'Southern Cross': [['Acrux','Gacrux'],['Mimosa','Imai']], 'Leo': [['Regulus','Subra'],['Subra','Algieba'],['Algieba','Zosma'],['Zosma','Denebola'],['Denebola','Chertan'],['Chertan','Regulus'],['Algieba','Ras Elased']], 'Lyra': [['Vega','Sheliak'],['Sheliak','Sulafat'],['Sulafat','Vega']], 'Pegasus': [['Markab','Scheat'],['Scheat','Alpheratz'],['Alpheratz','Algenib'],['Algenib','Markab']], 'Sagittarius': [['Kaus Australis','Kaus Media'],['Kaus Media','Kaus Borealis'],['Kaus Media','Alnasl'],['Alnasl','Kaus Australis'],['Kaus Australis','Ascella'],['Ascella','Nunki'],['Nunki','Phi Sgr'],['Phi Sgr','Kaus Borealis'],['Phi Sgr','Kaus Media'],['Ascella','Tau Sgr'],['Tau Sgr','Nunki']], 'Aquila': [['Altair','Tarazed'],['Altair','Alshain']], 'Gemini': [['Castor','Pollux']], 'Canis Major': [['Sirius','Mirzam'],['Sirius','Adhara'],['Adhara','Wezen'],['Wezen','Aludra']] };

  // ---------------- planets (approximate Keplerian elements, J2000 + rates per century) ----------------
  const EL = { Mercury: [.38709927,.00000037,.20563593,.00001906,7.00497902,-.00594749,252.2503235,149472.67411175,77.45779628,.16047689,48.33076593,-.12534081], Venus: [.72333566,.0000039,.00677672,-.00004107,3.39467605,-.0007889,181.9790995,58517.81538729,131.60246718,.00268329,76.67984255,-.27769418], Earth: [1.00000261,.00000562,.01671123,-.00004392,-.00001531,-.01294668,100.46457166,35999.37244981,102.93768193,.32327364,0,0], Mars: [1.52371034,.00001847,.0933941,.00007882,1.84969142,-.00813131,-4.55343205,19140.30268499,-23.94362959,.44441088,49.55953891,-.29257343], Jupiter: [5.202887,-.00011607,.04838624,-.00013253,1.30439695,-.00183714,34.39644051,3034.74612775,14.72847983,.21252668,100.47390909,.20469106], Saturn: [9.53667594,-.0012506,.05386179,-.00050991,2.48599187,.00193609,49.95424423,1222.49362201,92.59887831,-.41897216,113.66242448,-.28867794] };
  const PCOL = { Mercury: '#c8b8a8', Venus: '#fff4d0', Mars: '#ff8a5c', Jupiter: '#ffe2b8', Saturn: '#f2d79a' };
  const jd = d => d.getTime() / 86400000 + 2440587.5;
  function helio(name, T) {
    const e0 = EL[name]; const a = e0[0] + e0[1] * T, e = e0[2] + e0[3] * T, i = (e0[4] + e0[5] * T) * rad, L = e0[6] + e0[7] * T, wb = e0[8] + e0[9] * T, O = (e0[10] + e0[11] * T) * rad;
    const w = wb * rad - O; let M = ((L - wb) % 360) * rad; let E = M + e * Math.sin(M); for (let k = 0; k < 6; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
    return [(cw * cO - sw * sO * ci) * xp + (-sw * cO - cw * sO * ci) * yp, (cw * sO + sw * cO * ci) * xp + (-sw * sO + cw * cO * ci) * yp, (sw * si) * xp + (cw * si) * yp];
  }
  const eps = 23.43928 * rad;
  function eclToEq(x, y, z) { const ye = y * Math.cos(eps) - z * Math.sin(eps), ze = y * Math.sin(eps) + z * Math.cos(eps); let ra = Math.atan2(ye, x) * deg / 15; if (ra < 0) ra += 24; return [ra, Math.atan2(ze, Math.hypot(x, ye)) * deg]; }
  function planets(date) {
    const T = (jd(date) - 2451545) / 36525; const E = helio('Earth', T); const out = [];
    for (const n of ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) { const p = helio(n, T); const g = [p[0] - E[0], p[1] - E[1], p[2] - E[2]]; const [ra, dec] = eclToEq(...g); out.push({ name: n, ra, dec, dist: Math.hypot(...g) }); }
    const [sra, sdec] = eclToEq(-E[0], -E[1], -E[2]); out.push({ name: 'Sun', ra: sra, dec: sdec });
    const d = jd(date) - 2451545; const L = (218.316 + 13.176396 * d) * rad, Mm = (134.963 + 13.064993 * d) * rad, F = (93.272 + 13.22935 * d) * rad;
    const lon = L + 6.289 * rad * Math.sin(Mm), lat = 5.128 * rad * Math.sin(F);
    const [mra, mdec] = eclToEq(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)); out.push({ name: 'Moon', ra: mra, dec: mdec });
    return out;
  }
  function altaz(ra, dec, date, lat, lon) {
    const gmst = (280.46061837 + 360.98564736629 * (jd(date) - 2451545)) % 360; const ha = ((gmst + lon - ra * 15) % 360 + 360) % 360 * rad;
    const d = dec * rad, p = lat * rad;
    const alt = Math.asin(Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(p) * Math.cos(ha));
    const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(p) - Math.tan(d) * Math.cos(p)) + Math.PI;
    return [alt * deg, az * deg];
  }

  Apps.register('nightsky', {
    name: 'Night Sky', keywords: 'night sky stars planets moon constellations astronomy star map iss space station', width: 1180, height: 760,
    icon: () => `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#10163a"/><circle cx="24" cy="24" r="20" fill="none" stroke="#5a6bd8" stroke-width="2"/><circle cx="31" cy="17" r="5" fill="#ffe9a8"/><circle cx="27" cy="15" r="5" fill="#10163a"/><g fill="#fff"><circle cx="14" cy="16" r="1.6"/><circle cx="19" cy="29" r="1.2"/><circle cx="31" cy="31" r="1.8"/><circle cx="12" cy="27" r="1"/><circle cx="25" cy="36" r="1"/></g><path d="M14 16 19 29 31 31" stroke="#8fa0ff" stroke-width=".8" fill="none"/></svg>`,
    launch(win) {
      const city = Settings.get('city'); let lat = city.lat, lon = city.lon;
      let offsetMin = 0, showLines = true, showNames = true, showPlanets = true, sel = null, iss = null, issErr = '';
      const cv = h('canvas', { class: 'ns-canvas' }); const side = h('div', { class: 'ns-side' });
      win.body.append(h('div', { class: 'ns-root' }, h('div', { class: 'ns-map' }, cv), side));
      const when = () => new Date(Date.now() + offsetMin * 60000);
      let pts = [];
      function project(alt, az, cx, cy, R) { const r = R * Math.tan((90 - alt) * rad / 2); const a = az * rad; return [cx - r * Math.sin(a), cy - r * Math.cos(a)]; }
      function draw() {
        const W = cv.clientWidth, H = cv.clientHeight; if (!W) return; const dpr = Math.min(devicePixelRatio || 1, 1.5);
        cv.width = W * dpr; cv.height = H * dpr; const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
        const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 28; const t = when();
        const P = planets(t); const sun = P.find(p => p.name === 'Sun'); const [sunAlt] = altaz(sun.ra, sun.dec, t, lat, lon);
        const night = sunAlt < -12, twi = sunAlt < 0 && !night;
        x.fillStyle = '#05070f'; x.fillRect(0, 0, W, H);
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, night ? '#0b1030' : twi ? '#1d2a5a' : '#3a6db0'); g.addColorStop(1, night ? '#131a44' : twi ? '#3b3f72' : '#7fb0e0');
        x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
        x.strokeStyle = 'rgba(140,160,230,.18)'; x.lineWidth = 1; [30, 60].forEach(a => { x.beginPath(); x.arc(cx, cy, R * Math.tan((90 - a) * rad / 2), 0, 7); x.stroke(); });
        pts = [];
        const visStar = s => { const [alt, az] = altaz(s[1], s[2], t, lat, lon); return alt > -1 ? { s, alt, az, p: project(alt, az, cx, cy, R) } : null; };
        const V = Object.fromEntries(STARS.map(s => [s[0], visStar(s)]));
        const starAlpha = night ? 1 : twi ? .55 : .12;
        if (showLines) { x.strokeStyle = `rgba(120,150,255,${.35 * starAlpha + .05})`; x.lineWidth = 1; for (const [nm, ls] of Object.entries(LINES)) { let any = false; for (const [a, b] of ls) { if (V[a] && V[b]) { x.beginPath(); x.moveTo(...V[a].p); x.lineTo(...V[b].p); x.stroke(); any = true; } } if (any && showNames && night) { const first = ls.map(l => V[l[0]]).filter(Boolean); const mx = first.reduce((s, v) => s + v.p[0], 0) / first.length, my = first.reduce((s, v) => s + v.p[1], 0) / first.length; x.fillStyle = 'rgba(150,170,255,.55)'; x.font = '11px sans-serif'; x.textAlign = 'center'; x.fillText(nm.toUpperCase(), mx, my - 14); } } }
        for (const v of Object.values(V)) { if (!v) continue; const [px, py] = v.p; const r = Math.max(.8, 3.4 - v.s[3] * .9); x.globalAlpha = starAlpha; x.fillStyle = v.s[4] || '#ffffff'; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); if (v.s[3] < .5 && night) { x.globalAlpha = .25; x.beginPath(); x.arc(px, py, r * 2.6, 0, 7); x.fill(); } x.globalAlpha = 1; pts.push({ px, py, kind: 'star', name: v.s[0], mag: v.s[3], alt: v.alt, az: v.az }); if (showNames && v.s[3] < 1.6 && night) { x.fillStyle = 'rgba(220,228,255,.75)'; x.font = '11px sans-serif'; x.textAlign = 'left'; x.fillText(v.s[0], px + 6, py + 4); } }
        for (const p of P) { if (p.name !== 'Moon' && p.name !== 'Sun' && !showPlanets) continue; const [alt, az] = altaz(p.ra, p.dec, t, lat, lon); if (alt < -1) continue; const [px, py] = project(alt, az, cx, cy, R);
          if (p.name === 'Sun') { x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(px, py, 11, 0, 7); x.fill(); }
          else if (p.name === 'Moon') { const m = SkyMath.moon(t); x.fillStyle = '#e8e6d8'; x.beginPath(); x.arc(px, py, 9, 0, 7); x.fill(); x.fillStyle = 'rgba(15,20,50,.85)'; x.beginPath(); const k = Math.cos(m.phase * 2 * Math.PI); x.ellipse(px + (m.phase < .5 ? -1 : 1) * 9 * (1 - Math.abs(k)) * 0, py, 9, 9, 0, 0, 7); if (m.illum < .97) { x.save(); x.beginPath(); x.arc(px, py, 9, 0, 7); x.clip(); x.fillStyle = 'rgba(10,14,40,.82)'; x.beginPath(); const sh = (m.phase < .5 ? -1 : 1) * 18 * m.illum; x.arc(px + sh, py, 9, 0, 7); x.fill(); x.restore(); } }
          else { x.fillStyle = PCOL[p.name]; x.beginPath(); x.arc(px, py, p.name === 'Venus' || p.name === 'Jupiter' ? 4.5 : 3.6, 0, 7); x.fill(); x.strokeStyle = PCOL[p.name]; x.globalAlpha = .45; x.beginPath(); x.arc(px, py, 8, 0, 7); x.stroke(); x.globalAlpha = 1; }
          if (showNames || p.name === 'Moon') { x.fillStyle = p.name === 'Sun' ? '#ffe9a0' : '#ffe6b8'; x.font = 'bold 12px sans-serif'; x.textAlign = 'left'; x.fillText(p.name, px + 10, py - 8); }
          pts.push({ px, py, kind: p.name === 'Sun' || p.name === 'Moon' ? p.name.toLowerCase() : 'planet', name: p.name, alt, az, dist: p.dist }); }
        if (iss && iss.alt > -1) { const [px, py] = project(iss.alt, iss.az, cx, cy, R); x.fillStyle = '#7df9ff'; x.fillRect(px - 5, py - 2, 10, 4); x.fillRect(px - 1.5, py - 5, 3, 10); x.font = 'bold 12px sans-serif'; x.fillText('ISS', px + 8, py - 6); pts.push({ px, py, kind: 'iss', name: 'International Space Station', alt: iss.alt, az: iss.az }); }
        x.strokeStyle = '#5a6bd8'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
        x.fillStyle = '#b8c4ff'; x.font = 'bold 14px sans-serif'; x.textAlign = 'center'; x.fillText('N', cx, cy - R - 10); x.fillText('S', cx, cy + R + 20); x.fillText('E', cx - R - 14, cy + 5); x.fillText('W', cx + R + 14, cy + 5);
        if (sel) { const q = pts.find(p => p.name === sel.name); if (q) { x.strokeStyle = '#ffd36b'; x.lineWidth = 1.5; x.beginPath(); x.arc(q.px, q.py, 12, 0, 7); x.stroke(); } }
        drawSide(P, sunAlt, t);
      }
      function drawSide(P, sunAlt, t) {
        side.innerHTML = '';
        const slider = h('input', { type: 'range', min: -720, max: 1440, step: 10, value: offsetMin, class: 'soft-range', oninput: () => { offsetMin = +slider.value; draw(); } });
        side.append(h('h2', { text: '🌌 Night Sky' }), h('div', { class: 'muted small', text: `${city.name} · ${t.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` }),
          h('div', { class: 'ns-time' }, slider), h('div', { class: 'sj-row' }, h('button', { class: 'btn', text: 'Now', onclick: () => { offsetMin = 0; draw(); } }), h('button', { class: 'btn', text: 'Tonight 9 pm', onclick: () => { const d = new Date(); d.setHours(21, 0, 0, 0); if (d < new Date() - 3 * 3600e3) d.setDate(d.getDate() + 1); offsetMin = Math.round((d - Date.now()) / 60000); draw(); } })));
        if (sunAlt > -6) side.append(h('div', { class: 'ns-note', text: sunAlt > 0 ? '☀️ It is daytime. The stars are still there, hidden by sunlight. Move the slider to tonight.' : '🌆 Twilight. The brightest stars and planets are starting to appear.' }));
        const tg = (label, val, fn) => h('label', { class: 'ns-tg' }, h('input', { type: 'checkbox', checked: val, onchange: e => { fn(e.target.checked); draw(); } }), label);
        side.append(h('div', { class: 'ns-tgs' }, tg('Constellation lines', showLines, v => showLines = v), tg('Names', showNames, v => showNames = v), tg('Planets', showPlanets, v => showPlanets = v)));
        if (sel) side.append(h('div', { class: 'ns-sel' }, h('b', { text: sel.name }), h('div', { class: 'small', text: describe(sel) }), h('div', { class: 'muted small', text: `${Math.round(sel.alt)}° above the horizon, towards the ${compass(sel.az)}` })));
        const m = SkyMath.moon(t);
        side.append(h('div', { class: 'ns-h', text: 'Moon' }), h('div', { class: 'ns-row', html: `<span style="font-size:22px">${m.icon}</span> ${m.name} · ${Math.round(m.illum * 100)}% lit` }));
        side.append(h('div', { class: 'ns-h', text: 'Planets up now' }));
        const up = P.filter(p => !['Sun', 'Moon'].includes(p.name)).map(p => ({ ...p, aa: altaz(p.ra, p.dec, t, lat, lon) })).filter(p => p.aa[0] > 0);
        if (!up.length) side.append(h('div', { class: 'muted small', text: 'None above the horizon at this time.' }));
        up.forEach(p => side.append(h('div', { class: 'ns-row click', onclick: () => { sel = { name: p.name, kind: 'planet', alt: p.aa[0], az: p.aa[1], dist: p.dist }; draw(); }, html: `<span class="ns-dot" style="background:${PCOL[p.name]}"></span><b>${p.name}</b> <span class="muted small">${Math.round(p.aa[0])}° up, ${compass(p.aa[1])}</span>` })));
        side.append(h('div', { class: 'ns-h', text: '🛰️ Space station' }), h('div', { class: 'ns-row small', text: iss ? `Over ${iss.lat.toFixed(1)}°, ${iss.lon.toFixed(1)}° · ${Math.round(iss.km).toLocaleString()} km from you · ${iss.alt > 0 ? `ABOVE your horizon (${Math.round(iss.alt)}°)! Look ${compass(iss.az)}.` : 'below your horizon right now'}` : issErr || 'Finding the ISS… (needs internet)' }));
        side.append(h('div', { class: 'muted small', style: { marginTop: '12px' }, text: 'Tip: click any star or planet on the map. Look up from somewhere dark, facing south, with the top of the map towards north.' }));
      }
      const compass = a => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(a / 45) % 8];
      const INFO = { Sirius: 'The brightest star in the night sky, 8.6 light-years away.', Betelgeuse: 'A red supergiant in Orion\'s shoulder — so big it would swallow Mars\'s orbit.', Rigel: 'A blue-white supergiant at Orion\'s foot.', Polaris: 'The North Star. It barely moves, so it shows the way north.', Vega: 'One of the stars of the Summer Triangle.', Antares: 'The red heart of Scorpius. Its name means "rival of Mars".', Canopus: 'The second-brightest star, low in the south from India.', Arcturus: 'An orange giant, the brightest star in the northern half of the sky.', Aldebaran: 'The orange eye of Taurus the bull.', Acrux: 'The brightest star of the Southern Cross.', Spica: 'A hot blue star in Virgo.', Altair: 'Spins so fast it is squashed into an egg shape.', Deneb: 'Very far and very bright — about 2,600 light-years away.' };
      const PINFO = { Mercury: 'The smallest planet, closest to the Sun. Only seen near sunrise or sunset.', Venus: 'The brightest planet, covered in thick clouds. Often called the morning or evening star.', Mars: 'The red planet. Its colour comes from rusty dust.', Jupiter: 'The biggest planet. Binoculars show its four big moons.', Saturn: 'The ringed planet. A small telescope shows the rings.' };
      function describe(s) { if (s.kind === 'planet') return PINFO[s.name] + (s.dist ? ` About ${(s.dist * 149.6).toFixed(0)} million km away right now.` : ''); if (s.kind === 'moon') return 'Our Moon, about 384,000 km away.'; if (s.kind === 'sun') return 'Never look straight at the Sun.'; if (s.kind === 'iss') return 'Astronauts live here, 400 km up, going round the Earth every 90 minutes.'; return (INFO[s.name] || 'A star.') + ` Magnitude ${s.mag} (smaller numbers are brighter).`; }
      cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(); const mx = e.clientX - r.left, my = e.clientY - r.top; let best = null, bd = 18; for (const p of pts) { const d = Math.hypot(p.px - mx, p.py - my); if (d < bd) { bd = d; best = p; } } sel = best; draw(); });
      async function getIss() {
        try { const j = await (await fetch('https://api.wheretheiss.at/v1/satellites/25544')).json(); const Re = 6371;
          const ecef = (la, lo, hgt) => { const a = la * rad, b = lo * rad, r = Re + hgt; return [r * Math.cos(a) * Math.cos(b), r * Math.cos(a) * Math.sin(b), r * Math.sin(a)]; };
          const o = ecef(lat, lon, 0), s = ecef(j.latitude, j.longitude, j.altitude); const d = [s[0] - o[0], s[1] - o[1], s[2] - o[2]]; const km = Math.hypot(...d);
          const up = o.map(v => v / Re); const elev = Math.asin((d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) / km) * deg;
          const east = [-Math.sin(lon * rad), Math.cos(lon * rad), 0], north = [-Math.sin(lat * rad) * Math.cos(lon * rad), -Math.sin(lat * rad) * Math.sin(lon * rad), Math.cos(lat * rad)];
          const az = (Math.atan2(d[0] * east[0] + d[1] * east[1], d[0] * north[0] + d[1] * north[1] + d[2] * north[2]) * deg + 360) % 360;
          iss = { lat: j.latitude, lon: j.longitude, km, alt: elev, az }; issErr = '';
        } catch { issErr = 'The ISS position needs the internet. The rest of the map works offline.'; }
        if (offsetMin === 0) draw(); else drawSide(planets(when()), -20, when());
      }
      getIss(); const it = setInterval(() => { if (!win.el.isConnected) return clearInterval(it); if (!win.el.classList.contains('asleep') && !document.hidden) getIss(); }, 15000);
      const tick = setInterval(() => { if (!win.el.isConnected) return clearInterval(tick); if (offsetMin === 0 && !win.el.classList.contains('asleep')) draw(); }, 60000);
      new ResizeObserver(() => draw()).observe(cv);
      setTimeout(() => { const s = planets(new Date()).find(p => p.name === 'Sun'); if (altaz(s.ra, s.dec, new Date(), lat, lon)[0] > 0) { const d = new Date(); d.setHours(21, 0, 0, 0); offsetMin = Math.round((d - Date.now()) / 60000); } draw(); }, 50);
    }
  });
  window.TriAstro = { planets, altaz, STARS };

  // ---------------- #16 Focus Timer with weather sounds ----------------
  let AC = null; const SND = {};
  function ac() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; }
  function noiseBuf(type) { const c = ac(), n = c.sampleRate * 4, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let last = 0, b0 = 0, b1 = 0, b2 = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (type === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else if (type === 'pink') { b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .11; } else d[i] = w * .5; } } return b; }
  const MAKERS = {
    rain(c, out) { const src = c.createBufferSource(); src.buffer = noiseBuf('pink'); src.loop = true; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000; src.connect(hp).connect(lp).connect(out); src.start();
      const drops = setInterval(() => { if (c.state !== 'running') return; for (let k = 0; k < 3; k++) { const o = c.createBufferSource(); o.buffer = SND._white || (SND._white = noiseBuf('white')); const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2000 + Math.random() * 4000; bp.Q.value = 8; const g = c.createGain(); const t = c.currentTime + Math.random() * .25; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .003); g.gain.exponentialRampToValueAtTime(.001, t + .06); const p = c.createStereoPanner(); p.pan.value = Math.random() * 2 - 1; o.connect(bp).connect(g).connect(p).connect(out); o.start(t, Math.random() * 3, .08); } }, 260);
      return () => { src.stop(); clearInterval(drops); }; },
    wind(c, out) { const src = c.createBufferSource(); src.buffer = noiseBuf('pink'); src.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .8; const g = c.createGain(); g.gain.value = .6; src.connect(bp).connect(g).connect(out); src.start();
      const lfo = setInterval(() => { const t = c.currentTime; bp.frequency.linearRampToValueAtTime(250 + Math.random() * 700, t + 3); g.gain.linearRampToValueAtTime(.25 + Math.random() * .8, t + 3); }, 3000);
      return () => { src.stop(); clearInterval(lfo); }; },
    thunder(c, out) { let stop = false; const boom = () => { if (stop) return; if (c.state === 'running') { const o = c.createBufferSource(); o.buffer = SND._brown || (SND._brown = noiseBuf('brown')); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160 + Math.random() * 140; const g = c.createGain(); const t = c.currentTime; const dur = 3 + Math.random() * 4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9 + Math.random() * .6, t + .4 + Math.random() * .8); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(lp).connect(g).connect(out); o.start(t, Math.random(), dur); } setTimeout(boom, 14000 + Math.random() * 30000); }; const first = setTimeout(boom, 2500); return () => { stop = true; clearTimeout(first); }; },
    frogs(c, out) { let stop = false; const chorus = () => { if (stop) return; if (c.state === 'running') { const base = 1300 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 4), pan = Math.random() * 2 - 1; for (let k = 0; k < n; k++) { const t = c.currentTime + k * .16; const o = c.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 1.08, t + .07); const am = c.createGain(); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06, t + .01); g.gain.linearRampToValueAtTime(0, t + .09); const lp = c.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = base; lp.Q.value = 3; const p = c.createStereoPanner(); p.pan.value = pan; o.connect(lp).connect(g).connect(p).connect(out); o.start(t); o.stop(t + .1); } } setTimeout(chorus, 400 + Math.random() * 1600); }; chorus(); return () => { stop = true; }; }
  };
  const SOUNDS = [['rain', '🌧️ Rain'], ['thunder', '⛈️ Distant thunder'], ['wind', '💨 Wind'], ['frogs', '🐸 Monsoon frogs']];
  function setSound(id, vol) {
    const c = ac(); if (!SND[id]) { const g = c.createGain(); g.gain.value = 0; g.connect(c.destination); SND[id] = { g, stop: null }; }
    const s = SND[id]; s.g.gain.linearRampToValueAtTime(vol * vol * (id === 'thunder' ? 1.2 : id === 'frogs' ? .9 : .7), c.currentTime + .4);
    if (vol > 0 && !s.stop) s.stop = MAKERS[id](c, s.g); if (vol === 0 && s.stop) { setTimeout(() => { if (s.g.gain.value < .01 && s.stop) { s.stop(); s.stop = null; } }, 600); }
  }
  const FT = { running: false, mode: 'work', left: 25 * 60, total: 25 * 60, t: null, prevFocus: false };
  function chime() { try { const c = ac(); [660, 880, 990].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.type = 'sine'; const t = c.currentTime + i * .22; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 1.2); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.3); }); } catch {} }
  Apps.register('focus', {
    name: 'Focus Timer', keywords: 'focus timer pomodoro study rain sounds thunder white noise concentrate', width: 760, height: 640, single: true,
    icon: () => `<svg viewBox="0 0 48 48"><circle cx="24" cy="26" r="17" fill="#2b4c7e"/><circle cx="24" cy="26" r="17" fill="none" stroke="#7fd1ff" stroke-width="3" stroke-dasharray="80 107" transform="rotate(-90 24 26)"/><rect x="21" y="4" width="6" height="5" rx="1.5" fill="#7fd1ff"/><path d="M17 30a4 4 0 0 1 .8-7.9 5.5 5.5 0 0 1 10.4 1.6A3.3 3.3 0 0 1 28 30z" fill="#fff"/><g stroke="#9fd8ff" stroke-width="1.6" stroke-linecap="round"><path d="M19 33l-1 3M24 33l-1 3M29 33l-1 3"/></g></svg>`,
    launch(win) {
      const cfg = Settings.get('focusCfg') || { work: 25, brk: 5, vols: { rain: .6, thunder: .3, wind: 0, frogs: 0 }, mute: true };
      const ring = h('div', { class: 'ft-ring' }); const big = h('div', { class: 'ft-time' }); const lab = h('div', { class: 'ft-lab' });
      const startBtn = h('button', { class: 'btn primary ft-go' });
      const stats = h('div', { class: 'muted small ft-stats' });
      win.body.append(h('div', { class: 'ft-root' },
        h('div', { class: 'ft-left' }, h('div', { class: 'ft-dial' }, ring, h('div', { class: 'ft-center' }, big, lab)),
          h('div', { class: 'sj-row', style: { justifyContent: 'center' } }, startBtn, h('button', { class: 'btn', text: 'Reset', onclick: () => { stopT(); FT.mode = 'work'; FT.total = FT.left = cfg.work * 60; ui(); } }), h('button', { class: 'btn', text: 'Skip ›', onclick: () => finish(true) })),
          h('div', { class: 'ft-presets' }, [[25, 5], [50, 10], [15, 3]].map(([w, b]) => h('button', { class: 'st-chip' + (cfg.work === w ? ' on' : ''), text: `${w} / ${b}`, onclick: e => { cfg.work = w; cfg.brk = b; save(); e.target.parentNode.querySelectorAll('.st-chip').forEach(x => x.classList.toggle('on', x === e.target)); if (!FT.running) { FT.mode = 'work'; FT.total = FT.left = w * 60; ui(); } } }))),
          h('label', { class: 'ns-tg', style: { justifyContent: 'center' } }, h('input', { type: 'checkbox', checked: cfg.mute, onchange: e => { cfg.mute = e.target.checked; save(); } }), 'Hide notifications while focusing'), stats),
        h('div', { class: 'ft-right' }, h('h3', { text: 'Weather sounds' }), h('div', { class: 'muted small', style: { marginBottom: '10px' }, text: 'Mix your own storm. Sounds are made live by the OS, so they never repeat.' }),
          ...SOUNDS.map(([id, label]) => { const r = h('input', { type: 'range', min: 0, max: 100, value: Math.round((cfg.vols[id] || 0) * 100), class: 'soft-range', oninput: () => { cfg.vols[id] = +r.value / 100; save(); if (FT.running || playing) setSound(id, cfg.vols[id]); } }); return h('div', { class: 'ft-snd' }, h('span', { text: label }), r); }),
          h('button', { class: 'btn', style: { marginTop: '10px' }, text: '🔊 Preview / stop sounds', onclick: () => { playing = !playing; SOUNDS.forEach(([id]) => setSound(id, playing ? cfg.vols[id] : 0)); } }))));
      let playing = false;
      function save() { Settings.set('focusCfg', cfg); }
      const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      function ui() {
        big.textContent = fmt(FT.left); lab.textContent = FT.mode === 'work' ? (FT.running ? 'Focus' : 'Ready to focus') : '☕ Break';
        ring.style.background = `conic-gradient(${FT.mode === 'work' ? 'var(--accent)' : '#5cc98e'} ${(1 - FT.left / FT.total) * 360}deg, var(--panel-3) 0)`;
        startBtn.textContent = FT.running ? '⏸ Pause' : '▶ Start';
        startBtn.onclick = () => FT.running ? stopT() : startT();
        WM.setTitle(win, FT.running ? `${fmt(FT.left)} · ${FT.mode === 'work' ? 'Focus' : 'Break'}` : 'Focus Timer');
        const d = Settings.get('focusStats') || {}; const td = d[new Date().toISOString().slice(0, 10)] || { n: 0, min: 0 };
        stats.textContent = `Today: ${td.n} focus session${td.n === 1 ? '' : 's'} · ${td.min} minutes`;
      }
      function startT() {
        FT.running = true; if (cfg.mute && FT.mode === 'work') { FT.prevFocus = Settings.get('focus'); Settings.set('focus', true); }
        SOUNDS.forEach(([id]) => setSound(id, FT.mode === 'work' ? cfg.vols[id] : cfg.vols[id] * .4));
        clearInterval(FT.t); FT.t = setInterval(() => { FT.left--; if (FT.left <= 0) finish(); if (win.el.isConnected) ui(); }, 1000); ui();
      }
      function stopT() { FT.running = false; clearInterval(FT.t); if (cfg.mute) Settings.set('focus', FT.prevFocus || false); if (!playing) SOUNDS.forEach(([id]) => setSound(id, 0)); ui(); }
      function finish(skipped) {
        const was = FT.mode; stopT();
        if (was === 'work' && !skipped) { const d = Settings.get('focusStats') || {}; const k = new Date().toISOString().slice(0, 10); d[k] = d[k] || { n: 0, min: 0 }; d[k].n++; d[k].min += cfg.work; Settings.set('focusStats', d); window.TriEco && TriEco.log({ app: 'focus', kind: 'focus', title: `Focused for ${cfg.work} minutes`, min: cfg.work }); }
        FT.mode = was === 'work' ? 'break' : 'work'; FT.total = FT.left = (FT.mode === 'work' ? cfg.work : cfg.brk) * 60;
        if (!skipped) { chime(); Notify.push({ app: 'Focus Timer', icon: Apps.icon('focus'), title: was === 'work' ? '☕ Time for a break' : '🎯 Break over — ready to focus?', body: was === 'work' ? `Nice work! Rest for ${cfg.brk} minutes. Stretch, drink water, look out of the window.` : `Start another ${cfg.work}-minute session when you are ready.`, actions: [{ label: 'Start', primary: true, run: () => { Apps.open('focus'); startT(); } }] }); }
        ui();
      }
      if (!FT.running) { FT.total = FT.left = FT.mode === 'work' ? cfg.work * 60 : cfg.brk * 60; }
      ui();
      win.onclose = () => { if (FT.running) stopT(); playing = false; SOUNDS.forEach(([id]) => setSound(id, 0)); };
    }
  });
})();
