// TrimangeesOS Max 3.3.1 — Cloud of the day (Trimangees Sky + lock screen)
(() => {
  const { h, Apps } = Tri;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function today() {
    const C = window.TriClouds && TriClouds.CLOUDS; if (!C || !C.length) return null;
    const pool = C.filter(c => String(c[5]).startsWith('img:')); if (!pool.length) return null;
    const d = new Date(); const day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    return pool[(day * 7 + 3) % pool.length];   // same cloud all day, a different one each day
  }
  function card(small) {
    const c = today(); if (!c) return null;
    const open = () => Apps.open('atlas', { cloud: c[0] });
    return h('div', { class: 'cotd' + (small ? ' sm' : ''), title: 'Open in Cloud Atlas', onclick: open },
      h('div', { class: 'ph', html: TriClouds.cloudArt(c[5]) }),
      h('div', { class: 'tx' }, h('div', { class: 'k', text: '☁ Cloud of the day' }), h('b', { text: c[0] }), h('div', { class: 'small', html: esc(c[1]) + (small ? '' : ' · ' + esc(c[2])) }), small ? '' : h('div', { class: 'small', style: { opacity: .8, marginTop: '4px' }, text: 'Tip: ' + c[4] })));
  }
  window.TriCloudOfDay = { today, card };

  // Trimangees Sky: put the card at the top of the hub each time it draws
  new MutationObserver(() => {
    document.querySelectorAll('.sky3 > .in').forEach(inner => { if (inner.querySelector('.cotd')) return; const k = card(false); if (!k) return; const hero = inner.querySelector('.hero'); hero ? hero.after(k) : inner.prepend(k); });
  }).observe(document.body, { childList: true, subtree: true });

  // lock screen: a small chip-card under the weather
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.id === 'lock') setTimeout(() => {
    if (Tri.Settings.get('lockCloud') === false) return; const clock = n.querySelector('.clock'); if (!clock || clock.querySelector('.cotd')) return;
    const c = today(); if (!c) return; clock.append(h('div', { class: 'cotd lock' }, h('div', { class: 'ph', html: TriClouds.cloudArt(c[5]) }), h('div', { class: 'tx' }, h('div', { class: 'k', text: 'Cloud of the day' }), h('b', { text: c[0] }))));
  }, 80); }).observe(document.body, { childList: true, subtree: true });
})();
