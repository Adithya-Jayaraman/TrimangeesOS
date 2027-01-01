// TrimangeesOS Max 1.8.3 — Stories: a built-in reading app with a shelf of original stories.
// Stories live in /stories/*.md (plain text). Pages are made on the fly, so changing the text size never loses your place.
(function () {
  const { h, Settings, Bus, Apps, Notify } = Tri;
  const TOPIC = {
    clouds: ['☁️', '#5b7fd6', '#9bc2f2'], weather: ['🌦️', '#3d6fb8', '#7fb5d9'], storms: ['⛈️', '#38406e', '#7b6fc4'], lightning: ['⚡', '#2c2f63', '#c9a7ff'],
    rocks: ['🪨', '#6d5a4a', '#c7a98a'], volcanoes: ['🌋', '#7a3b2e', '#e08a5b'], planes: ['✈️', '#2e6f8e', '#8fd1e0'], space: ['🪐', '#1f2350', '#6a5fd0'],
    snow: ['❄️', '#5e86a8', '#d4e9f7'], ocean: ['🌊', '#1f5e7a', '#61c2c9'], aurora: ['🌌', '#123a4a', '#46d6a5'], mountains: ['🏔️', '#4c5d73', '#b8c9dc'], desert: ['🏜️', '#8a5d36', '#e8c38f']
  };
  let INDEX = null; const TEXT = {};
  async function index() { if (!INDEX) INDEX = await fetch('stories/index.json').then(r => r.json()).catch(() => ({ stories: [] })); return INDEX; }
  async function load(id) {
    if (TEXT[id]) return TEXT[id];
    const raw = await fetch(`stories/${id}.md`).then(r => r.text());
    const body = raw.split(/\n===\s*\n/)[1] || raw; const blocks = [];
    for (const p of body.split(/\n\s*\n/)) { const t = p.trim().replace(/\s*\n\s*/g, ' '); if (!t) continue; if (t.startsWith('# ')) blocks.push({ ch: t.slice(2) }); else blocks.push({ p: t }); }
    return (TEXT[id] = blocks);
  }
  const prog = () => Settings.get('storyProgress') || {};
  const saveProg = (id, o) => { const all = prog(); all[id] = { ...(all[id] || {}), ...o, at: Date.now() }; Settings.set('storyProgress', all); };
  const SIZES = [[16, 165], [18.5, 130], [21, 105], [24, 82]];   // font px, words per page
  function paginate(blocks, words) {
    const pages = []; let cur = [], n = 0;
    blocks.forEach((b, i) => {
      if (b.ch) { if (cur.length) pages.push(cur); cur = [i]; n = 18; return; }
      const w = b.p.split(/\s+/).length;
      if (n && n + w > words * 1.12) { pages.push(cur); cur = []; n = 0; }
      cur.push(i); n += w;
    });
    if (cur.length) pages.push(cur); return pages;
  }
  function cover(s, big) {
    const [em, a, b] = TOPIC[s.topic] || TOPIC.clouds;
    const el = h('div', { class: 'st-cover' + (big ? ' big' : ''), style: { background: `linear-gradient(160deg, ${b} 0%, ${a} 70%, ${a} 100%)` } },
      h('div', { class: 'st-cover-em', text: em }), h('div', { class: 'st-cover-t', text: s.title }), h('div', { class: 'st-cover-g', text: s.genre }));
    return el;
  }

  Apps.register('stories', {
    name: 'Stories', keywords: 'stories books read reading library novels clouds weather planes rocks', width: 1180, height: 780,
    icon: () => `<svg viewBox="0 0 48 48"><defs><linearGradient id="stg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b6fe0"/><stop offset="1" stop-color="#3a8fd0"/></linearGradient></defs><rect x="5" y="7" width="38" height="34" rx="6" fill="url(#stg)"/><path d="M24 14c-4-3-10-3-13-2v22c3-1 9-1 13 2 4-3 10-3 13-2V12c-3-1-9-1-13 2z" fill="#fff" opacity=".95"/><path d="M24 14v22" stroke="#6a5fc8" stroke-width="1.6"/><path d="M28 19c2-1 4-1 6-.5M28 23c2-1 4-1 6-.5M28 27c2-1 4-1 6-.5" stroke="#6a5fc8" stroke-width="1.3" stroke-linecap="round"/></svg>`,
    launch(win, args) {
      const root = h('div', { class: 'st-root' }); win.body.append(root);
      let filter = 'All', q = '';
      async function shelf() {
        win.setTitle && win.setTitle('Stories'); root.innerHTML = ''; root.className = 'st-root';
        const idx = await index(); const P = prog();
        const head = h('div', { class: 'st-head' }, h('div', { class: 'st-h1', text: 'Stories' }), h('div', { class: 'muted', text: `${idx.stories.length} stories about the sky, the weather, rocks and flight` }));
        const search = h('input', { class: 'input', placeholder: 'Search stories…', value: q, oninput: () => { q = search.value; draw(); }, style: { width: '240px' } });
        const chips = h('div', { class: 'st-chips' });
        const cats = ['All', 'Long reads', 'Quick reads', 'Continue', 'Finished', ...[...new Set(idx.stories.map(s => s.genre))]];
        cats.forEach(c => chips.append(h('button', { class: 'st-chip' + (c === filter ? ' on' : ''), text: c, onclick: () => { filter = c; chips.querySelectorAll('.st-chip').forEach(b => b.classList.toggle('on', b.textContent === c)); draw(); } })));
        const grid = h('div', { class: 'st-grid' });
        const cont = idx.stories.filter(s => P[s.id] && !P[s.id].done && P[s.id].para > 0).sort((a, b) => P[b.id].at - P[a.id].at)[0];
        root.append(...[head, cont ? h('div', { class: 'st-continue', onclick: () => read(cont) }, cover(cont), h('div', { style: { flex: 1 } }, h('div', { class: 'muted small', text: 'CONTINUE READING' }), h('div', { class: 'st-h2', text: cont.title }), h('div', { class: 'muted', text: cont.blurb }), bar(P[cont.id].para / cont.paras)), h('button', { class: 'btn primary', text: 'Read ▸' })) : null,
          h('div', { class: 'st-tools' }, chips, search), grid].filter(Boolean));
        function draw() {
          grid.innerHTML = ''; const ql = q.toLowerCase();
          const list = idx.stories.filter(s => {
            const p = P[s.id];
            if (filter === 'Long reads' && s.length !== 'long') return false; if (filter === 'Quick reads' && s.length === 'long') return false;
            if (filter === 'Continue' && !(p && !p.done && p.para > 0)) return false; if (filter === 'Finished' && !(p && p.done)) return false;
            if (!['All', 'Long reads', 'Quick reads', 'Continue', 'Finished'].includes(filter) && s.genre !== filter) return false;
            return !ql || (s.title + ' ' + s.blurb + ' ' + s.topic + ' ' + s.genre).toLowerCase().includes(ql);
          });
          if (!list.length) grid.append(h('div', { class: 'muted', style: { padding: '30px' }, text: 'No stories match.' }));
          for (const s of list) {
            const p = P[s.id];
            grid.append(h('div', { class: 'st-card', onclick: () => read(s), title: s.blurb }, cover(s),
              h('div', { class: 'st-card-t', text: s.title }),
              h('div', { class: 'muted small', text: `${s.length === 'long' ? '📖 Long read' : '📄 Quick read'} · ~${s.pages} pages` }),
              p && p.done ? h('div', { class: 'st-done', text: '✓ Finished' }) : p && p.para > 0 ? bar(p.para / s.paras) : null));
          }
        }
        draw();
      }
      shelf = Tri.serial(shelf);
      const bar = f => h('div', { class: 'st-bar' }, h('i', { style: { width: Math.max(3, Math.min(100, f * 100)) + '%' } }));

      async function read(s) {
        const blocks = await load(s.id); win.setTitle && win.setTitle(s.title);
        let size = Settings.get('storySize') ?? 1, paper = Settings.get('storyPaper') || 'auto';
        let pages = paginate(blocks, SIZES[size][1]);
        const p0 = prog()[s.id] || {}; let pg = Math.max(0, pages.findIndex(pp => pp.includes(p0.para || 0)));
        if (p0.done) pg = 0;
        root.innerHTML = ''; root.className = 'st-root reading';
        const page = h('div', { class: 'st-page' }); const num = h('div', { class: 'st-num' }); const prg = h('div', { class: 'st-prog' }, h('i'));
        const chap = h('select', { class: 'input st-chap', onchange: () => { pg = pages.findIndex(pp => pp.includes(+chap.value)); show(); } });
        blocks.forEach((b, i) => b.ch && chap.append(h('option', { value: i, text: b.ch })));
        const sayBtn = h('button', { class: 'tbb', title: 'Read aloud', text: '🔊', onclick: () => speak() });
        const bar2 = h('div', { class: 'st-rbar' },
          h('button', { class: 'tbb', title: 'Back to the shelf', text: '◂ Shelf', onclick: () => { speechSynthesis.cancel(); shelf(); } }),
          h('div', { class: 'st-rtitle', text: s.title }), ...(chap.options.length > 1 ? [chap] : []),
          h('button', { class: 'tbb', title: 'Smaller text', text: 'A−', onclick: () => resize(-1) }), h('button', { class: 'tbb', title: 'Bigger text', text: 'A+', onclick: () => resize(1) }),
          h('button', { class: 'tbb', title: 'Paper colour', text: '🎨', onclick: () => { paper = { auto: 'paper', paper: 'sepia', sepia: 'night', night: 'auto' }[paper]; Settings.set('storyPaper', paper); tint(); } }),
          h('button', { class: 'tbb', title: 'Bookmark this page', text: '🔖', onclick: e => { const on = window.TriStoryMarks.toggle(s.id, pages[pg][0]); e.currentTarget.classList.toggle('on', on); show(); } }),
          h('button', { class: 'tbb', title: 'Your bookmarks in this story', text: '📑', onclick: async () => { const para = await window.TriStoryMarks.pick(s, blocks); if (para != null) { pg = Math.max(0, pages.findIndex(pp => pp.includes(para))); show(); } } }),
          sayBtn);
        const left = h('div', { class: 'st-turn l', title: 'Previous page', onclick: () => go(-1) }), right = h('div', { class: 'st-turn r', title: 'Next page', onclick: () => go(1) });
        const book = h('div', { class: 'st-book' }, left, page, right);
        root.append(bar2, prg, book, num);
        function tint() { book.dataset.paper = paper; }
        function resize(d) { const para = pages[pg][0]; size = Math.max(0, Math.min(3, size + d)); Settings.set('storySize', size); pages = paginate(blocks, SIZES[size][1]); pg = Math.max(0, pages.findIndex(pp => pp.includes(para))); show(); }
        let anim = 0;
        function show(dir) {
          page.innerHTML = ''; page.style.fontSize = SIZES[size][0] + 'px';
          if (pg === 0) page.append(h('div', { class: 'st-titlepage' }, cover(s, true), h('div', { class: 'st-sub', text: s.genre + ' · ' + (s.length === 'long' ? 'Long read' : 'Quick read') })));
          for (const i of pages[pg]) { const b = blocks[i]; page.append(b.ch ? h('h2', { class: 'st-ch', text: b.ch }) : h('p', { text: b.p })); }
          if (window.TriStoryMarks && TriStoryMarks.has(s.id, pages[pg])) page.prepend(h('div', { class: 'st-ribbon', title: 'Bookmarked page', text: '🔖' }));
          if (window.TriGloss) TriGloss(page);
          if (pg === pages.length - 1) page.append(h('div', { class: 'st-end' }, h('div', { text: '✦  The End  ✦' }), h('button', { class: 'btn primary', text: 'Back to the shelf', onclick: () => shelf() })));
          num.textContent = `Page ${pg + 1} of ${pages.length}`; prg.firstChild.style.width = ((pg + 1) / pages.length * 100) + '%';
          left.classList.toggle('off', pg === 0); right.classList.toggle('off', pg === pages.length - 1);
          const para = pages[pg][0]; const chIdx = [...chap.options].map(o => +o.value).filter(v => v <= para).pop(); if (chIdx != null) chap.value = chIdx;
          const wasDone = !!(prog()[s.id] || {}).done; saveProg(s.id, { para: pg === 0 ? 0 : para, done: wasDone || pg === pages.length - 1 }); if (window.TriEco) { TriEco.count('page'); if (!wasDone && pg === pages.length - 1) TriEco.log({ app: 'stories', kind: 'story', title: 'Finished “' + s.title + '”', story: s.id, topic: s.topic, long: s.length === 'long' }); }
          if (dir) { page.classList.remove('in-l', 'in-r'); void page.offsetWidth; page.classList.add(dir > 0 ? 'in-r' : 'in-l'); }
          page.scrollTop = 0;
        }
        function go(d) { const n = pg + d; if (n < 0 || n >= pages.length) return; speechSynthesis.cancel(); sayBtn.textContent = '🔊'; pg = n; show(d); }
        function speak() {
          if (speechSynthesis.speaking) { speechSynthesis.cancel(); sayBtn.textContent = '🔊'; return; }
          const text = pages[pg].map(i => blocks[i].ch || blocks[i].p).join('\n');
          const u = new SpeechSynthesisUtterance(text); u.rate = Settings.get('storyRate') || 0.95; if (window.TriSayHighlight) TriSayHighlight(page, u); const v = speechSynthesis.getVoices().find(v => /en-(IN|GB)/.test(v.lang)) || speechSynthesis.getVoices().find(v => /^en/.test(v.lang)); if (v) u.voice = v;
          u.onend = () => { sayBtn.textContent = '🔊'; if (Settings.get('storyAutoRead') !== false && pg < pages.length - 1) { go(1); speak(); } };
          sayBtn.textContent = '⏹'; speechSynthesis.speak(u);
        }
        const keys = e => { if (!root.isConnected) return document.removeEventListener('keydown', keys); if (win.el.classList.contains('inactive') || win.el.classList.contains('asleep')) return; if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return; if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(1); } if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(-1); } };
        document.addEventListener('keydown', keys);
        let sx = null; book.addEventListener('pointerdown', e => sx = e.clientX); book.addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 60) go(e.clientX < sx ? 1 : -1); sx = null; });
        tint(); show();
      }
      if (args && args.story) index().then(i => { const s = i.stories.find(x => x.id === args.story); s ? read(s) : shelf(); }); else shelf();
    }
  });
  // put Stories on the taskbar once, for everyone who updates
  const pin = () => { if (!Settings.user || Settings.get('storiesPinned')) return; Settings.set('storiesPinned', true); const p = Settings.get('pinned') || []; if (!p.includes('stories')) Settings.set('pinned', [...p, 'stories']); };
  setTimeout(function t() { Settings.user ? pin() : setTimeout(t, 2000); }, 2000);
  // TriShell: "read a story", "stories"
  if (window.TriShell && TriShell.commands) ['stories', 'story'].forEach((n, i) => TriShell.commands[n] = { help: 'Open the Stories app — "story hail" opens a story by name', usage: 'story [name or topic]', alias: i ? 'stories' : null, fn: async (a, x) => { const idx = await index(); const t = a.join(' ').toLowerCase(); const s = t && idx.stories.find(s => s.title.toLowerCase().includes(t) || s.topic === t); Apps.open('stories', s ? { story: s.id } : {}); x.out(s ? `📖 Opening "${s.title}"` : '📚 Opening Stories'); } });
  window.TriStories = { index, load, paginate, SIZES };
})();
