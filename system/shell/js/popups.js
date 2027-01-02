/* TrimangeesOS 2.5.1 — popups drawn inside the page.
   On the ISO, Chromium draws dropdown lists, date/time/colour pickers and hover tooltips as separate little
   windows. Without a compositor these sometimes come up as black boxes. This replaces all of them with
   ones drawn inside the page, so they always look right. No other file is needed (works in the picker too). */
(function () {
  if (window.__triPopups) return; window.__triPopups = true;
  const css = `
  .tpop-pop { position: fixed; z-index: 2147483000; background: var(--panel-solid, #1b1e2a); color: var(--text, #f3f4f8);
    border: 1px solid var(--border-2, rgba(255,255,255,.14)); border-radius: 8px; box-shadow: 0 12px 32px rgba(0,0,0,.45);
    font: 13px/1.3 'Segoe UI Variable', 'Segoe UI', Inter, system-ui, sans-serif; padding: 4px; animation: tpIn .08s ease-out; user-select: none; }
  @keyframes tpIn { from { opacity: 0; transform: translateY(-3px); } }
  .tpop-list { overflow-y: auto; }
  .tpop-opt { padding: 7px 12px; border-radius: 5px; white-space: nowrap; cursor: default; display: flex; align-items: center; gap: 8px; }
  .tpop-opt.sel::before { content: ''; width: 3px; height: 14px; border-radius: 2px; background: var(--accent, #ff8a3d); margin-left: -8px; margin-right: 2px; }
  .tpop-opt.hi { background: var(--panel-3, rgba(255,255,255,.09)); }
  .tpop-opt.dis { opacity: .4; pointer-events: none; }
  .tpop-grp { padding: 8px 12px 4px; font-size: 11px; font-weight: 600; opacity: .55; text-transform: uppercase; letter-spacing: .04em; }
  .tpop-cal { padding: 8px; width: 260px; }
  .tpop-cal-h { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; font-weight: 600; }
  .tpop-btn { background: none; border: 0; color: inherit; font: inherit; border-radius: 5px; padding: 5px 9px; cursor: default; }
  .tpop-btn:hover { background: var(--panel-3, rgba(255,255,255,.09)); }
  .tpop-btn.pri { background: var(--accent, #ff8a3d); color: #fff; }
  .tpop-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; }
  .tpop-grid .dn { font-size: 11px; opacity: .5; padding: 4px 0; }
  .tpop-grid .d { padding: 6px 0; border-radius: 50%; cursor: default; }
  .tpop-grid .d:hover { background: var(--panel-3, rgba(255,255,255,.09)); }
  .tpop-grid .d.out { opacity: .35; } .tpop-grid .d.dis { opacity: .2; pointer-events: none; }
  .tpop-grid .d.today { box-shadow: inset 0 0 0 1px var(--accent, #ff8a3d); }
  .tpop-grid .d.sel { background: var(--accent, #ff8a3d); color: #fff; }
  .tpop-foot { display: flex; justify-content: space-between; gap: 6px; margin-top: 8px; }
  .tpop-time { display: flex; gap: 4px; }
  .tpop-col { height: 210px; overflow-y: auto; width: 58px; scrollbar-width: thin; }
  .tpop-col .tpop-opt { justify-content: center; padding: 6px 0; }
  .tpop-col .tpop-opt.sel { background: var(--accent, #ff8a3d); color: #fff; } .tpop-col .tpop-opt.sel::before { display: none; }
  .tpop-sw { display: grid; grid-template-columns: repeat(8, 24px); gap: 5px; padding: 6px; }
  .tpop-sw i { width: 24px; height: 24px; border-radius: 5px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.18); cursor: default; }
  .tpop-sw i:hover { transform: scale(1.12); }
  .tpop-hex { display: flex; gap: 6px; align-items: center; padding: 4px 6px 6px; }
  .tpop-hex input[type=text] { flex: 1; background: rgba(127,127,127,.15); border: 1px solid rgba(127,127,127,.3); color: inherit; border-radius: 5px; padding: 5px 8px; font: inherit; }
  .tpop-hex .prev { width: 28px; height: 28px; border-radius: 5px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
  .tpop-tip { position: fixed; z-index: 2147483001; pointer-events: none; background: var(--panel-solid, #1b1e2a); color: var(--text, #f3f4f8);
    border: 1px solid var(--border-2, rgba(255,255,255,.14)); border-radius: 5px; padding: 5px 9px; max-width: 360px; white-space: pre-wrap;
    font: 12px/1.35 'Segoe UI Variable', 'Segoe UI', Inter, system-ui, sans-serif; box-shadow: 0 6px 18px rgba(0,0,0,.35); animation: tpIn .1s; }
  input[type=date]::-webkit-calendar-picker-indicator, input[type=time]::-webkit-calendar-picker-indicator,
  input[type=datetime-local]::-webkit-calendar-picker-indicator, input[type=month]::-webkit-calendar-picker-indicator { display: none; }
  input[type=date], input[type=time], input[type=datetime-local], input[type=month] { cursor: default; }`;
  const addCss = () => { const s = document.createElement('style'); s.textContent = css; (document.head || document.documentElement).appendChild(s); };
  if (document.head) addCss(); else document.addEventListener('DOMContentLoaded', addCss);

  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const pad = n => String(n).padStart(2, '0');
  const fire = (t) => { t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true })); };

  // ---------- one popup at a time ----------
  let cur = null;
  function close() { if (!cur) return; const c = cur; cur = null; c.pop.remove(); document.removeEventListener('keydown', c.key, true); if (c.onClose) c.onClose(); }
  function open(anchor, pop, key, onClose) {
    close();
    pop.classList.add('tpop-pop'); pop.style.visibility = 'hidden'; document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    pop.style.minWidth = Math.max(r.width, 0) + 'px';
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let top = r.bottom + 3; if (top + ph > H - 6 && r.top - ph - 3 > 6) top = r.top - ph - 3; top = Math.max(6, Math.min(top, H - ph - 6));
    let left = Math.max(6, Math.min(r.left, W - pw - 6));
    pop.style.left = left + 'px'; pop.style.top = top + 'px'; pop.style.visibility = '';
    cur = { pop, anchor, key, onClose, at: [r.left, r.top] };
    if (key) document.addEventListener('keydown', key, true);
  }
  document.addEventListener('mousedown', e => { if (cur && !cur.pop.contains(e.target) && e.target !== cur.anchor) close(); }, true);
  addEventListener('blur', close); addEventListener('resize', close);
  document.addEventListener('scroll', e => { if (!cur || cur.pop.contains(e.target)) return; const b = cur.anchor.getBoundingClientRect(); if (Math.abs(b.left - cur.at[0]) > 2 || Math.abs(b.top - cur.at[1]) > 2) close(); }, true);

  // ---------- dropdowns (<select>) ----------
  function openSelect(s) {
    if (s.disabled) return;
    const pop = el('div'), list = el('div', 'tpop-list'); pop.appendChild(list);
    const rows = [];
    const addOpt = (o) => {
      const r = el('div', 'tpop-opt' + (o.disabled ? ' dis' : '') + (o.selected ? ' sel' : ''), o.label || o.text);
      r.addEventListener('mouseenter', () => hi(rows.indexOf(r)));
      r.addEventListener('mouseup', () => pick(o)); r.addEventListener('click', () => pick(o));
      rows.push(r); r._o = o; list.appendChild(r);
    };
    for (const c of s.children) {
      if (c.tagName === 'OPTGROUP') { list.appendChild(el('div', 'tpop-grp', c.label)); for (const o of c.children) if (o.tagName === 'OPTION' && !o.hidden) addOpt(o); }
      else if (c.tagName === 'OPTION' && !c.hidden) addOpt(c);
    }
    list.style.maxHeight = Math.min(360, innerHeight - 40) + 'px';
    let at = Math.max(0, rows.findIndex(r => r._o.selected));
    function hi(i) { if (i < 0 || i >= rows.length) return; rows[at] && rows[at].classList.remove('hi'); at = i; rows[at].classList.add('hi'); }
    function pick(o) { if (!o || o.disabled) return; close(); if (s.value !== o.value || s.selectedIndex !== o.index) { s.selectedIndex = o.index; fire(s); } s.focus(); }
    let typed = '', tt = 0;
    const key = e => {
      const k = e.key; let used = true;
      if (k === 'Escape' || k === 'Tab') { close(); if (k === 'Escape') s.focus(); else used = false; }
      else if (k === 'ArrowDown') { let i = at + 1; while (rows[i] && rows[i]._o.disabled) i++; hi(i); }
      else if (k === 'ArrowUp') { let i = at - 1; while (rows[i] && rows[i]._o.disabled) i--; hi(i); }
      else if (k === 'Home') hi(0); else if (k === 'End') hi(rows.length - 1);
      else if (k === 'Enter' || k === ' ') pick(rows[at] && rows[at]._o);
      else if (k.length === 1) { clearTimeout(tt); typed += k.toLowerCase(); tt = setTimeout(() => typed = '', 700); const i = rows.findIndex(r => r.textContent.toLowerCase().startsWith(typed)); if (i >= 0) hi(i); }
      else used = false;
      if (used) { e.preventDefault(); e.stopPropagation(); rows[at] && rows[at].scrollIntoView({ block: 'nearest' }); }
    };
    open(s, pop, key);
    hi(at); rows[at] && rows[at].scrollIntoView({ block: 'center' });
  }
  const isPlainSelect = t => t && t.tagName === 'SELECT' && !t.multiple && !(t.size > 1);
  document.addEventListener('mousedown', e => {
    if (e.button !== 0) return; const s = e.target.closest && e.target.closest('select'); if (!isPlainSelect(s)) return;
    e.preventDefault(); if (cur && cur.anchor === s) { close(); return; } s.focus({ preventScroll: true }); openSelect(s);
  }, true);
  document.addEventListener('keydown', e => {
    const s = e.target; if (!isPlainSelect(s) || cur) return;
    if (e.key === ' ' || e.key === 'Enter' || e.key === 'F4' || (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp'))) { e.preventDefault(); openSelect(s); }
  }, true);

  // ---------- date / time pickers ----------
  const DATEY = ['date', 'time', 'datetime-local', 'month'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function openDatey(inp) {
    if (inp.disabled || inp.readOnly) return;
    const type = inp.type, v = inp.value, pop = el('div');
    let date = null, hh = 12, mm = 0;
    if (type === 'date' && v) date = new Date(v + 'T00:00');
    if (type === 'month' && v) date = new Date(v + '-01T00:00');
    if (type === 'datetime-local' && v) { date = new Date(v.slice(0, 10) + 'T00:00'); [hh, mm] = v.slice(11, 16).split(':').map(Number); }
    if (type === 'time') { if (v) [hh, mm] = v.split(':').map(Number); else { const n = new Date(); hh = n.getHours(); mm = n.getMinutes(); } }
    if (date && isNaN(date)) date = null;
    const view = new Date(date || new Date()); view.setDate(1);
    const min = inp.min, max = inp.max;
    const stepMin = Math.max(1, Math.round((Number(inp.step) || 60) / 60));
    const commit = () => {
      let out = '';
      if (type === 'date') out = date ? ymd(date) : '';
      else if (type === 'month') out = date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}` : '';
      else if (type === 'time') out = `${pad(hh)}:${pad(mm)}`;
      else out = date ? `${ymd(date)}T${pad(hh)}:${pad(mm)}` : '';
      close(); if (inp.value !== out) { inp.value = out; fire(inp); } inp.focus();
    };
    const wrap = el('div', 'tpop-cal'); pop.appendChild(wrap);
    if (type === 'time') wrap.style.width = 'auto';
    function drawCal(box) {
      box.innerHTML = '';
      const head = el('div', 'tpop-cal-h'), prev = el('button', 'tpop-btn', '‹'), next = el('button', 'tpop-btn', '›');
      const title = el('span', null, type === 'month' ? String(view.getFullYear()) : `${MONTHS[view.getMonth()]} ${view.getFullYear()}`);
      prev.onclick = () => { type === 'month' ? view.setFullYear(view.getFullYear() - 1) : view.setMonth(view.getMonth() - 1); drawCal(box); };
      next.onclick = () => { type === 'month' ? view.setFullYear(view.getFullYear() + 1) : view.setMonth(view.getMonth() + 1); drawCal(box); };
      head.append(prev, title, next); box.appendChild(head);
      if (type === 'month') {
        const g = el('div', 'tpop-grid'); g.style.gridTemplateColumns = 'repeat(3, 1fr)';
        MONTHS.forEach((m, i) => { const d = el('div', 'd', m.slice(0, 3)); d.style.borderRadius = '6px'; d.style.padding = '10px 0';
          if (date && date.getFullYear() === view.getFullYear() && date.getMonth() === i) d.classList.add('sel');
          d.onclick = () => { date = new Date(view.getFullYear(), i, 1); commit(); }; g.appendChild(d); });
        box.appendChild(g); return;
      }
      const g = el('div', 'tpop-grid'); ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(n => g.appendChild(el('div', 'dn', n)));
      const first = new Date(view); const off = (first.getDay() + 6) % 7; first.setDate(1 - off);
      const today = ymd(new Date());
      for (let i = 0; i < 42; i++) {
        const d = new Date(first); d.setDate(first.getDate() + i); const k = ymd(d);
        const c = el('div', 'd', String(d.getDate()));
        if (d.getMonth() !== view.getMonth()) c.classList.add('out');
        if (k === today) c.classList.add('today');
        if (date && k === ymd(date)) c.classList.add('sel');
        if ((min && k < min.slice(0, 10)) || (max && k > max.slice(0, 10))) c.classList.add('dis');
        c.onclick = () => { date = d; if (type === 'date') commit(); else drawCal(box); };
        g.appendChild(c);
      }
      box.appendChild(g);
    }
    function timeCols() {
      const t = el('div', 'tpop-time');
      const col = (n, step, getv, setv) => {
        const c = el('div', 'tpop-col tpop-list');
        for (let i = 0; i < n; i += step) { const o = el('div', 'tpop-opt' + (i === getv() ? ' sel' : ''), pad(i)); o.onclick = () => { setv(i); c.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); o.classList.add('sel'); }; c.appendChild(o); }
        return c;
      };
      const ch = col(24, 1, () => hh, x => hh = x), cm = col(60, stepMin, () => mm, x => mm = x);
      t.append(ch, cm); setTimeout(() => [ch, cm].forEach(c => { const s = c.querySelector('.sel'); if (s) c.scrollTop = s.offsetTop - 90; }));
      return t;
    }
    const foot = el('div', 'tpop-foot'), left = el('div'), right = el('div');
    if (type !== 'time') { const cal = el('div'); wrap.appendChild(cal); drawCal(cal); }
    if (type === 'time' || type === 'datetime-local') { const tc = timeCols(); if (type === 'datetime-local') { tc.style.marginTop = '8px'; tc.style.justifyContent = 'center'; } wrap.appendChild(tc); }
    const now = el('button', 'tpop-btn', type === 'time' ? 'Now' : 'Today');
    now.onclick = () => { const n = new Date(); if (type !== 'time') date = new Date(n.getFullYear(), n.getMonth(), n.getDate()); if (type === 'time' || type === 'datetime-local') { hh = n.getHours(); mm = n.getMinutes(); } commit(); };
    left.appendChild(now);
    if (!inp.required) { const clr = el('button', 'tpop-btn', 'Clear'); clr.onclick = () => { close(); if (inp.value) { inp.value = ''; fire(inp); } inp.focus(); }; left.appendChild(clr); }
    if (type !== 'date' && type !== 'month') { const ok = el('button', 'tpop-btn pri', 'OK'); ok.onclick = commit; right.appendChild(ok); }
    foot.append(left, right); wrap.appendChild(foot);
    open(inp, pop, e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); inp.focus(); } else if (e.key === 'Enter' && type !== 'date') { e.preventDefault(); e.stopPropagation(); commit(); } });
  }
  const isDatey = t => t && t.tagName === 'INPUT' && DATEY.includes(t.type);
  document.addEventListener('click', e => { const t = e.target; if (isDatey(t) && !(cur && cur.anchor === t)) openDatey(t); }, true);
  document.addEventListener('keydown', e => {
    const t = e.target; if (!isDatey(t) || cur) return;
    if ((e.altKey && e.key === 'ArrowDown') || e.key === 'F4' || (e.key === ' ' && t.type !== 'time')) { e.preventDefault(); openDatey(t); }
  }, true);

  // ---------- colour ----------
  const SW = ['#ffffff', '#c8ccd6', '#8a90a0', '#4b5060', '#262a36', '#000000', '#7a4a2a', '#ff8a3d',
    '#ff5f6d', '#e5484d', '#f76b15', '#ffc53d', '#ffe629', '#a2d64b', '#46a758', '#12a594',
    '#00a2c7', '#0090ff', '#3e63dd', '#6e56cf', '#8e4ec6', '#d6409f', '#e93d82', '#ffb3c6',
    '#fcd9bd', '#fff1b3', '#d3f2c7', '#c2f0f4', '#cce6ff', '#e0d7fb', '#f5d2f0', '#ffd8d8'];
  function openColor(inp) {
    if (inp.disabled) return;
    let val = inp.value || '#000000';
    const pop = el('div'), sw = el('div', 'tpop-sw'), row = el('div', 'tpop-hex'), prev = el('div', 'prev'), txt = el('input'), ok = el('button', 'tpop-btn pri', 'OK');
    txt.type = 'text'; txt.value = val; txt.spellcheck = false; prev.style.background = val;
    const set = c => { val = c; txt.value = c; prev.style.background = c; };
    SW.forEach(c => { const i = el('i'); i.style.background = c; i.title = c; i.onclick = () => { set(c); commit(); }; sw.appendChild(i); });
    txt.addEventListener('input', () => { const c = txt.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(c)) { val = c[0] === '#' ? c.toLowerCase() : '#' + c.toLowerCase(); prev.style.background = val; } });
    const commit = () => { close(); if (inp.value !== val) { inp.value = val; fire(inp); } };
    ok.onclick = commit; row.append(prev, txt, ok); pop.append(sw, row);
    open(inp, pop, e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); commit(); } });
  }
  document.addEventListener('click', e => { const t = e.target; if (t && t.tagName === 'INPUT' && t.type === 'color') { e.preventDefault(); if (!(cur && cur.anchor === t)) openColor(t); } }, true);
  document.addEventListener('keydown', e => { const t = e.target; if (t && t.tagName === 'INPUT' && t.type === 'color' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); openColor(t); } }, true);

  // code that asks for the native picker gets ours
  try {
    const orig = HTMLInputElement.prototype.showPicker;
    HTMLInputElement.prototype.showPicker = function () { if (isDatey(this)) return openDatey(this); if (this.type === 'color') return openColor(this); return orig && orig.call(this); };
    if (window.HTMLSelectElement && HTMLSelectElement.prototype.showPicker) HTMLSelectElement.prototype.showPicker = function () { openSelect(this); };
  } catch {}

  // ---------- hover tooltips ----------
  let tip = null, tipT = 0, tipEl = null;
  const hideTip = () => { clearTimeout(tipT); tipT = 0; tipEl = null; if (tip) { tip.remove(); tip = null; } };
  document.addEventListener('mouseover', e => {
    const t = e.target.closest ? e.target.closest('[title], [data-tri-tip]') : null;
    if (!t || t === document.documentElement) { if (tipEl) hideTip(); return; }
    const raw = t.getAttribute('title'); if (raw != null) { if (raw) t.setAttribute('data-tri-tip', raw); t.removeAttribute('title'); }
    if (t === tipEl) return; hideTip();
    const text = t.getAttribute('data-tri-tip'); if (!text) return;
    tipEl = t; const x = e.clientX, y = e.clientY;
    tipT = setTimeout(() => {
      if (tipEl !== t || !t.isConnected) return;
      tip = el('div', 'tpop-tip', text); tip.style.visibility = 'hidden'; document.body.appendChild(tip);
      const w = tip.offsetWidth, hgt = tip.offsetHeight;
      let left = Math.min(x + 4, innerWidth - w - 6), top = y + 22; if (top + hgt > innerHeight - 6) top = y - hgt - 10;
      tip.style.left = Math.max(6, left) + 'px'; tip.style.top = Math.max(6, top) + 'px'; tip.style.visibility = '';
    }, 550);
  }, true);
  document.addEventListener('mouseout', e => { if (tipEl && (!e.relatedTarget || !tipEl.contains(e.relatedTarget))) hideTip(); }, true);
  ['mousedown', 'wheel', 'keydown'].forEach(ev => document.addEventListener(ev, hideTip, true));
  addEventListener('blur', hideTip);
  // a title set later by code (e.g. the drive's free space) is moved straight away too
  const mo = new MutationObserver(recs => { for (const r of recs) { const t = r.target; const v = t.getAttribute && t.getAttribute('title'); if (v == null) continue; if (v) t.setAttribute('data-tri-tip', v); t.removeAttribute('title'); if (tip && t === tipEl) tip.textContent = v; } });
  const startMo = () => mo.observe(document.documentElement, { attributes: true, attributeFilter: ['title'], subtree: true });
  if (document.documentElement) startMo();
})();
