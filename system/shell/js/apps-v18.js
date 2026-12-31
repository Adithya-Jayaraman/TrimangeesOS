// TrimangeesOS Max 1.8 — Soft night: a no-contrast look for late nights.
// Dusky plum, sage and slate instead of bright white, orange and black. Nothing pure white, nothing pure black.
(function () {
  const { h, Settings, Bus, Apps } = Tri; const I = Icons;
  const S = k => Settings.get(k);
  function active() {
    if (!Settings.user) return false;
    const m = S('softMode') || 'off'; if (m === 'on') return true; if (m !== 'auto') return false;
    const from = S('softFrom') ?? 20, to = S('softTo') ?? 6; const hr = new Date().getHours() + new Date().getMinutes() / 60;
    return from > to ? (hr >= from || hr < to) : (hr >= from && hr < to);
  }
  let was = null;
  let apply = function () {
    const on = active(); if (on === was) return; was = on;
    document.body.classList.toggle('soft', on);
    const tint = S('softTint') || 'dusk'; ['dusk', 'forest', 'ocean'].forEach(t => document.body.classList.toggle('soft-' + t, on && t === tint));
    const acc = { dusk: '#b7a3dc', forest: '#9fc4ae', ocean: '#97b6d8' }[tint];
    const k = Math.max(0, Math.min(100, S('softLevel') ?? 60)) / 100, R = document.documentElement.style;
    R.setProperty('--soft-k', k);
    const TX = { dusk: [[226, 221, 239], [176, 169, 196]], forest: [[224, 233, 226], [171, 189, 176]], ocean: [[222, 229, 240], [169, 181, 202]] }[tint];
    const mix = TX[0].map((v, i) => Math.round(v + (TX[1][i] - v) * k)).join(',');
    if (on) { R.setProperty('--soft-text', `rgb(${mix})`); R.setProperty('--soft-text-2', `rgba(${mix},.68)`); R.setProperty('--soft-text-3', `rgba(${mix},.44)`); }
    let veil = document.getElementById('softveil'); if (!veil) { veil = h('div', { id: 'softveil' }); document.body.append(veil); }
    veil.style.opacity = on ? (k * 0.26).toFixed(3) : 0;
    if (on) { document.documentElement.style.setProperty('--accent', acc); document.documentElement.style.setProperty('--accent-soft', acc + '2e'); }
    else { document.documentElement.style.setProperty('--accent', S('accent')); document.documentElement.style.setProperty('--accent-soft', S('accent') + '2e'); }
    Bus.emit('soft', on);
  };
  let lastLevel = null;
  const _apply = apply; apply = function () { const lv = (S('softLevel') ?? 60) + '|' + (S('softTint') || 'dusk'); if (lv !== lastLevel) { lastLevel = lv; was = null; } _apply(); };
  window.TriSoft = { set(mode) { Settings.set('softMode', mode); was = null; apply(); }, toggle() { this.set(active() ? 'off' : 'on'); }, level(v) { Settings.set('softLevel', v); }, active };
  Bus.on('settings', () => { was = null; apply(); }); setInterval(apply, 60000);
  let signed = false; setInterval(() => { const i = !!Settings.user; if (i !== signed) { signed = i; was = null; apply(); } }, 1500);

  const seg = (opts, cur, fn) => { const box = h('div', { class: 'seg-soft' }); opts.forEach(([v, l]) => box.append(h('button', { class: 'btn' + (v === cur ? ' primary' : ''), text: l, onclick: () => { fn(v); box.querySelectorAll('button').forEach(b => b.classList.toggle('primary', b.textContent === l)); } }))); return box; };
  const slider = () => { const v = S('softLevel') ?? 60; const lab = h('span', { class: 'muted', style: { width: '40px', textAlign: 'right' }, text: v + '%' }); const r = h('input', { type: 'range', min: 0, max: 100, value: v, class: 'soft-range', oninput: () => { lab.textContent = r.value + '%'; TriSoft.level(+r.value); } }); return h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, h('span', { text: '🌗', title: 'Gentle' }), r, h('span', { text: '🌑', title: 'Very soft' }), lab); };
  const hrs = Array.from({ length: 24 }, (_, i) => [i, new Date(2000, 0, 1, i).toLocaleTimeString([], { hour: 'numeric' })]);
  const pickHour = (cur, fn) => { const s = h('select', { class: 'input', style: { width: '110px' }, onchange: () => fn(+s.value) }); hrs.forEach(([v, l]) => s.append(h('option', { value: v, text: l, selected: v === cur }))); return s; };
  (window.TriSettingsPages = window.TriSettingsPages || []).unshift(['soft', 'Soft night (no contrast)', I.U.moon, ({ main, title, sub, row }) => {
    title('Soft night');
    main.append(h('div', { class: 'muted', style: { marginBottom: '14px', lineHeight: 1.55, maxWidth: '680px' }, text: 'A gentle, low-contrast look for late nights. Everything turns dusky purple, sage and slate — no bright white, no orange, no pure black — so your eyes can relax. Apps and the wallpaper are softened too.' }));
    main.append(row(I.U.moon, 'Soft night', 'Turn it on now, keep it off, or let it come on by itself at night', seg([['off', 'Off'], ['on', 'On'], ['auto', 'At night']], S('softMode') || 'off', v => TriSoft.set(v))));
    main.append(row(I.U.sun, 'Intensity', 'How soft and dim everything gets', slider()));
    main.append(row(I.U.clock || I.U.sun, 'Night hours', 'Used when Soft night is set to "At night"', h('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } }, pickHour(S('softFrom') ?? 20, v => Settings.set('softFrom', v)), h('span', { class: 'muted', text: 'to' }), pickHour(S('softTo') ?? 6, v => Settings.set('softTo', v)))));
    sub('Colour');
    const sw = h('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap' } });
    [['dusk', 'Dusk', 'purple', '#3a3450', '#b7a3dc'], ['forest', 'Forest', 'green', '#2f3a3a', '#9fc4ae'], ['ocean', 'Ocean', 'blue', '#2c3448', '#97b6d8']].forEach(([id, name, hint, bg, ac]) => {
      const cur = (S('softTint') || 'dusk') === id;
      sw.append(h('button', { class: 'soft-swatch' + (cur ? ' on' : ''), onclick: () => { Settings.set('softTint', id); sw.querySelectorAll('.soft-swatch').forEach(b => b.classList.toggle('on', b.dataset.id === id)); }, dataset: { id } },
        h('div', { style: { height: '54px', borderRadius: '10px', background: `linear-gradient(135deg, ${bg}, ${ac}55)`, border: `1px solid ${ac}55`, display: 'flex', alignItems: 'flex-end', padding: '8px' } }, h('div', { style: { width: '40%', height: '8px', borderRadius: '4px', background: ac } })),
        h('div', { style: { marginTop: '6px', fontWeight: 600 }, text: name }), h('div', { class: 'muted small', text: 'mostly ' + hint })));
    });
    main.append(sw);
    main.append(h('div', { class: 'muted small', style: { marginTop: '14px', maxWidth: '680px', lineHeight: 1.5 }, text: 'Tip: Soft night replaces the orange Night light while it is on. The moon button on the taskbar turns it on and off and has the intensity slider. You can also say "soft night on" in TriTerminal.' }));
  }]);
  // ---- taskbar moon button + its own little panel ----
  const fly = h('div', { class: 'flyout', id: 'softfly' });
  function drawFly() {
    fly.innerHTML = ''; const on = active(); const mode = S('softMode') || 'off';
    fly.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' } }, h('span', { style: { fontSize: '22px' }, text: '🌙' }), h('div', { style: { flex: 1 } }, h('b', { text: 'Soft night' }), h('div', { class: 'muted small', text: on ? 'On — easy on the eyes' : mode === 'auto' ? `Comes on at ${new Date(2000, 0, 1, S('softFrom') ?? 20).toLocaleTimeString([], { hour: 'numeric' })}` : 'Off' })),
      h('button', { class: 'tg-switch' + (on ? ' on' : ''), title: on ? 'Turn off' : 'Turn on', onclick: () => { TriSoft.set(on ? 'off' : 'on'); drawFly(); } }, h('i'))));
    fly.append(h('div', { class: 'muted small', style: { marginBottom: '4px' }, text: 'Intensity' }), slider());
    fly.append(h('div', { class: 'muted small', style: { margin: '12px 0 6px' }, text: 'Colour' }));
    const row2 = h('div', { style: { display: 'flex', gap: '6px' } });
    [['dusk', 'Dusk', '#b7a3dc'], ['forest', 'Forest', '#9fc4ae'], ['ocean', 'Ocean', '#97b6d8']].forEach(([id, n, c]) => row2.append(h('button', { class: 'btn' + ((S('softTint') || 'dusk') === id ? ' primary' : ''), style: { flex: 1 }, onclick: () => { Settings.set('softTint', id); drawFly(); } }, h('span', { style: { display: 'inline-block', width: '10px', height: '10px', borderRadius: '50%', background: c, marginRight: '6px' } }), n)));
    fly.append(row2);
    fly.append(h('div', { style: { display: 'flex', gap: '6px', marginTop: '12px' } },
      h('button', { class: 'btn' + (mode === 'auto' ? ' primary' : ''), style: { flex: 1 }, text: mode === 'auto' ? '✓ Automatic at night' : 'Automatic at night', onclick: () => { TriSoft.set(mode === 'auto' ? 'off' : 'auto'); drawFly(); } }),
      h('button', { class: 'btn', text: 'More…', onclick: () => { closeFly(); Apps.open('settings', { page: 'soft' }); } })));
  }
  const closeFly = () => { fly.classList.remove('open'); document.getElementById('tb-soft')?.classList.remove('on'); };
  document.addEventListener('mousedown', e => { if (fly.classList.contains('open') && !e.target.closest('#softfly, #tb-soft')) closeFly(); });
  function mountBtn() {
    const drive = document.getElementById('tb-drive'); if (!drive || document.getElementById('tb-soft')) return;
    if (!fly.isConnected) document.getElementById('app')?.append(fly);
    const b = h('div', { class: 'tray', id: 'tb-soft', title: 'Soft night', html: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
      onclick: () => { if (fly.classList.contains('open')) return closeFly(); document.querySelectorAll('.flyout.open').forEach(f => f.id !== 'softfly' && f.classList.remove('open')); drawFly(); fly.classList.add('open'); b.classList.add('on'); } });
    drive.before(b); b.classList.toggle('lit', active());
  }
  new MutationObserver(mountBtn).observe(document.body, { childList: true, subtree: true }); mountBtn();
  Bus.on('soft', on => document.getElementById('tb-soft')?.classList.toggle('lit', on));
})();
