// TrimangeesOS Max 1.8.4 — Settings > Taskbar apps: choose which apps are pinned, and in what order.
(function () {
  const { h, Settings, Apps } = Tri; const I = Icons;
  const DEFAULT = ['explorer', 'browser', 'store', 'settings', 'notepad', 'terminal', 'photos', 'calc', 'mail', 'stories'];
  const pinned = () => (Settings.get('pinned') || []).filter(id => Apps.get(id));
  const set = list => Settings.set('pinned', list);
  (window.TriSettingsPages = window.TriSettingsPages || []).unshift(['taskbarapps', 'Taskbar apps', I.U.pin || I.U.apps, ({ main, title, sub }) => {
    title('Taskbar apps');
    main.append(h('div', { class: 'muted', style: { marginBottom: '14px', maxWidth: '680px', lineHeight: 1.5 }, text: 'Pick which apps sit on your taskbar, and in what order. You can also right-click any app on the taskbar or in Start and choose Pin or Unpin.' }));
    const top = h('div'); const all = h('div'); let q = '';
    const search = h('input', { class: 'input', placeholder: 'Find an app…', style: { width: '240px' }, oninput: () => { q = search.value.toLowerCase(); drawAll(); } });
    main.append(top);
    sub('All apps');
    main.append(h('div', { style: { margin: '0 0 10px' } }, search), all);
    const icon = id => h('span', { class: 'tp-ic', html: Apps.icon(id) });
    function drawTop() {
      top.innerHTML = ''; const p = pinned();
      top.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', margin: '4px 0 8px' } }, h('b', { text: `Pinned (${p.length})`, style: { flex: 1 } }),
        h('button', { class: 'btn', text: 'Reset to default', onclick: () => { set(DEFAULT.filter(id => Apps.get(id))); redraw(); } }),
        h('button', { class: 'btn', text: 'Unpin all', onclick: () => { set([]); redraw(); } })));
      if (!p.length) top.append(h('div', { class: 'muted', style: { padding: '12px 0' }, text: 'Nothing pinned. Your taskbar will only show apps that are open.' }));
      const box = h('div', { class: 'tp-list' });
      p.forEach((id, i) => box.append(h('div', { class: 'tp-row' }, icon(id), h('span', { class: 'tp-name', text: Apps.get(id).name }),
        h('button', { class: 'tbb', title: 'Move left on the taskbar', text: '▲', disabled: i === 0, onclick: () => { const l = pinned(); [l[i - 1], l[i]] = [l[i], l[i - 1]]; set(l); redraw(); } }),
        h('button', { class: 'tbb', title: 'Move right on the taskbar', text: '▼', disabled: i === p.length - 1, onclick: () => { const l = pinned(); [l[i + 1], l[i]] = [l[i], l[i + 1]]; set(l); redraw(); } }),
        h('button', { class: 'btn', text: 'Unpin', onclick: () => { set(pinned().filter(x => x !== id)); redraw(); } }))));
      top.append(box);
    }
    function drawAll() {
      all.innerHTML = ''; const p = new Set(pinned());
      const list = Object.entries(Apps.list).filter(([id, a]) => !a.hidden && a.name && (!q || a.name.toLowerCase().includes(q))).sort((a, b) => a[1].name.localeCompare(b[1].name));
      const grid = h('div', { class: 'tp-grid' });
      for (const [id, a] of list) {
        const on = p.has(id);
        grid.append(h('label', { class: 'tp-app' + (on ? ' on' : '') }, icon(id), h('span', { class: 'tp-name', text: a.name }),
          h('input', { type: 'checkbox', checked: on, onchange: e => { set(e.target.checked ? [...pinned(), id] : pinned().filter(x => x !== id)); redraw(); } })));
      }
      if (!list.length) grid.append(h('div', { class: 'muted', text: 'No apps match.' }));
      all.append(grid);
    }
    function redraw() { drawTop(); drawAll(); }
    redraw();
  }]);
})();
