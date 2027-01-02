// TrimangeesOS Max 3.0 — real Office files: TriWrite saves .docx, TriGrid saves .xlsx (every sheet kept),
// TriSlides opens and saves .pptx (text boxes, pictures, positions), plus PDF tools and print preview.
// Word/Excel/PowerPoint files are kept in their own format. Before a file from Office is saved over for the
// first time, a copy "Name (original).docx" is kept next to it, because our apps don't know every Office feature.
(function () {
  const { h, esc, baseName, parentPath, joinPath, Settings, Bus, Notify, Apps, dialog, confirmBox } = Tri;
  const I = Icons; const me = () => Settings.user;
  const lib = (src, name) => (window.TriLib && TriLib.script ? TriLib.script(src) : new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); })).then(() => window[name]);
  const L = { docx: () => lib('/lib/office/docx.iife.js', 'docx'), pptx: () => lib('/lib/office/pptxgen.bundle.js', 'PptxGenJS'), pdf: () => lib('/lib/office/pdf-lib.min.js', 'PDFLib'), xlsx: () => lib('/lib/office/xlsx.full.min.js', 'XLSX') };
  const bytes = async p => new Uint8Array(await (await fetch(API.url(p), { cache: 'no-store' })).arrayBuffer());

  // keep the file as it came from Office, once, before we first save over it
  async function keepOriginal(p) {
    const m = /^(.*?)(\.[^.]+)$/.exec(p); if (!m) return;
    const copy = m[1] + ' (original)' + m[2];
    try { if (await API.exists(p) && !(await API.exists(copy))) { await API.write(copy, new Blob([await bytes(p)])); Bus.emit('fs:changed', parentPath(p)); return copy; } } catch {}
  }

  // ===================================================================== HTML → .docx
  const SIZES = { 1: 8, 2: 10, 3: 12, 4: 14, 5: 18, 6: 24, 7: 36 };
  const hex = c => { if (!c) return null; c = c.trim(); let m = /^#([0-9a-f]{3})$/i.exec(c); if (m) return m[1].split('').map(x => x + x).join(''); m = /^#([0-9a-f]{6})$/i.exec(c); if (m) return m[1]; m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(c); if (m) { if (m[4] !== undefined && +m[4] === 0) return null; return [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join(''); } return null; };
  async function imgData(src) {
    try { const b = await (await fetch(src)).arrayBuffer(); const u8 = new Uint8Array(b);
      const type = u8[0] === 0x89 ? 'png' : u8[0] === 0xff ? 'jpg' : u8[0] === 0x47 ? 'gif' : u8[0] === 0x42 ? 'bmp' : 'png';
      return { data: u8, type }; } catch { return null; }
  }
  async function htmlToDocx(root, title) {
    const D = await L.docx();
    const runs = async (node, st = {}) => {
      const out = [];
      for (const n of node.childNodes) {
        if (n.nodeType === 3) { if (n.nodeValue) out.push(new D.TextRun({ text: n.nodeValue.replace(/\s+/g, ' '), bold: st.b, italics: st.i, underline: st.u ? {} : undefined, strike: st.s, color: st.color || undefined, size: st.size, font: st.font, shading: st.mark ? { type: D.ShadingType.CLEAR, fill: st.mark, color: 'auto' } : undefined, superScript: st.sup, subScript: st.sub })); continue; }
        if (n.nodeType !== 1) continue;
        const t = n.tagName, s = { ...st }, cs = n.style || {};
        if (t === 'BR') { out.push(new D.TextRun({ break: 1 })); continue; }
        if (t === 'IMG') { const d = await imgData(n.src); if (d) { let w = n.naturalWidth || n.width || 300, hh = n.naturalHeight || n.height || 200; const k = Math.min(1, 600 / w); out.push(new D.ImageRun({ data: d.data, type: d.type, transformation: { width: Math.round(w * k), height: Math.round(hh * k) } })); } continue; }
        if (t === 'INPUT' && n.type === 'checkbox') { out.push(new D.TextRun({ text: n.checked || n.hasAttribute('checked') ? '☑ ' : '☐ ' })); continue; }
        if (/^(B|STRONG)$/.test(t) || +cs.fontWeight >= 600 || cs.fontWeight === 'bold') s.b = true;
        if (/^(I|EM)$/.test(t) || cs.fontStyle === 'italic') s.i = true;
        if (t === 'U' || /underline/.test(cs.textDecoration || '')) s.u = true;
        if (/^(S|STRIKE|DEL)$/.test(t) || /line-through/.test(cs.textDecoration || '')) s.s = true;
        if (t === 'SUP') s.sup = true; if (t === 'SUB') s.sub = true;
        if (t === 'CODE') s.font = 'Consolas';
        if (t === 'FONT') { if (n.getAttribute('color')) s.color = hex(n.getAttribute('color')); if (n.getAttribute('size')) s.size = (SIZES[n.getAttribute('size')] || 12) * 2; if (n.getAttribute('face')) s.font = n.getAttribute('face'); }
        if (cs.color) s.color = hex(cs.color) || s.color; if (cs.backgroundColor) s.mark = hex(cs.backgroundColor) || s.mark; if (cs.fontFamily) s.font = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        if (cs.fontSize && /px$/.test(cs.fontSize)) s.size = Math.round(parseFloat(cs.fontSize) * 0.75 * 2); else if (cs.fontSize && /pt$/.test(cs.fontSize)) s.size = Math.round(parseFloat(cs.fontSize) * 2);
        if (t === 'A' && n.getAttribute('href')) { out.push(new D.ExternalHyperlink({ link: n.getAttribute('href'), children: (await runs(n, { ...s, u: true, color: '0563c1' })) })); continue; }
        out.push(...await runs(n, s));
      }
      return out;
    };
    const align = el => { const a = (el.style && el.style.textAlign) || el.getAttribute && el.getAttribute('align'); return { center: D.AlignmentType.CENTER, right: D.AlignmentType.RIGHT, justify: D.AlignmentType.JUSTIFIED }[a] || undefined; };
    const HEAD = { H1: D.HeadingLevel.HEADING_1, H2: D.HeadingLevel.HEADING_2, H3: D.HeadingLevel.HEADING_3, H4: D.HeadingLevel.HEADING_4, H5: D.HeadingLevel.HEADING_5, H6: D.HeadingLevel.HEADING_6 };
    const blocks = [];
    const block = async (el, list) => {
      const t = el.tagName;
      if (HEAD[t]) return blocks.push(new D.Paragraph({ heading: HEAD[t], alignment: align(el), children: await runs(el) }));
      if (t === 'UL' || t === 'OL') { for (const li of el.children) if (li.tagName === 'LI') { const sub = [...li.children].filter(c => c.tagName === 'UL' || c.tagName === 'OL'); const clone = li.cloneNode(true); clone.querySelectorAll('ul,ol').forEach(x => x.remove());
          blocks.push(new D.Paragraph({ children: await runs(clone), ...(t === 'OL' ? { numbering: { reference: 'tri-num', level: (list || 0) } } : { bullet: { level: (list || 0) } }) })); for (const s of sub) await block(s, (list || 0) + 1); } return; }
      if (t === 'TABLE') {
        const rows = []; for (const tr of el.querySelectorAll('tr')) { const cells = []; for (const td of tr.children) cells.push(new D.TableCell({ children: [new D.Paragraph({ children: await runs(td, { b: td.tagName === 'TH' }) })], shading: td.tagName === 'TH' ? { fill: 'EEF1F6', type: D.ShadingType.CLEAR, color: 'auto' } : undefined })); if (cells.length) rows.push(new D.TableRow({ children: cells })); }
        if (rows.length) blocks.push(new D.Table({ rows, width: { size: 100, type: D.WidthType.PERCENTAGE } })); return;
      }
      if (t === 'HR') return blocks.push(new D.Paragraph({ border: { bottom: { color: 'AAAAAA', space: 1, style: D.BorderStyle.SINGLE, size: 6 } }, children: [] }));
      if (t === 'BLOCKQUOTE') return blocks.push(new D.Paragraph({ indent: { left: 720 }, children: await runs(el, { i: true }), alignment: align(el) }));
      if (t === 'PRE') { for (const line of el.innerText.split('\n')) blocks.push(new D.Paragraph({ children: [new D.TextRun({ text: line, font: 'Consolas', size: 20 })] })); return; }
      const inner = [...el.children].filter(c => /^(P|DIV|H[1-6]|UL|OL|TABLE|BLOCKQUOTE|PRE|HR)$/.test(c.tagName));
      if ((t === 'DIV' || t === 'SECTION' || t === 'ARTICLE') && inner.length) { for (const c of el.childNodes) { if (c.nodeType === 1 && /^(P|DIV|H[1-6]|UL|OL|TABLE|BLOCKQUOTE|PRE|HR|SECTION|ARTICLE)$/.test(c.tagName)) await block(c); else if ((c.textContent || '').trim()) { const w = document.createElement('p'); w.append(c.cloneNode(true)); await block(w); } } return; }
      blocks.push(new D.Paragraph({ alignment: align(el), children: await runs(el) }));
    };
    // loose text and inline tags at the top level become paragraphs
    let pend = null; const flush = async () => { if (pend && pend.textContent.trim()) await block(pend); pend = null; };
    for (const n of root.childNodes) {
      if (n.nodeType === 1 && /^(P|DIV|H[1-6]|UL|OL|TABLE|BLOCKQUOTE|PRE|HR|SECTION|ARTICLE)$/.test(n.tagName)) { await flush(); await block(n); }
      else { pend = pend || document.createElement('p'); pend.append(n.cloneNode(true)); }
    }
    await flush();
    const doc = new D.Document({ creator: 'TrimangeesOS Max', title: title || 'Document',
      styles: { default: { document: { run: { font: 'Calibri', size: 24 } } } },
      numbering: { config: [{ reference: 'tri-num', levels: [0, 1, 2, 3].map(l => ({ level: l, format: D.LevelFormat.DECIMAL, text: `%${l + 1}.`, alignment: D.AlignmentType.START, style: { paragraph: { indent: { left: 720 * (l + 1), hanging: 360 } } } })) }] },
      sections: [{ children: blocks.length ? blocks : [new D.Paragraph('')] }] });
    return D.Packer.toBlob(doc);
  }
  async function docxToHtml(p) {
    const m = await TriLib.mammoth();
    // mammoth drops text size, alignment and highlight: carry them through as class names, then turn those into styles
    const T = m.transforms, sizes = []; for (let n = 12; n <= 160; n++) sizes.push(n);
    const styleMap = ['u => u', 'strike => s', 'highlight => mark', ...sizes.map(n => `r[style-name='trifs${n}'] => span.trifs${n}:fresh`), ...['center', 'right', 'both'].map(a => `p[style-name='trial${a}'] => p.trial${a}:fresh`)];
    const transformDocument = T.paragraph(pa => (pa.alignment && /^(center|right|both)$/.test(pa.alignment) && !pa.styleName) ? Object.assign({}, pa, { styleName: 'trial' + pa.alignment }) : pa);
    const tr2 = doc => T.run(r => (r.fontSize && !r.styleName) ? Object.assign({}, r, { styleName: 'trifs' + Math.round(r.fontSize * 2) }) : r)(transformDocument(doc));
    // 3.3: text colours — mark each coloured run with a made-up character style, which mammoth then passes through
    let buf = (await bytes(p)).buffer; const colors = new Set();
    try { const ents = await TriZip.read(buf); const doc = ents.find(e => e.name === 'word/document.xml'), sty = ents.find(e => e.name === 'word/styles.xml');
      if (doc && sty) { const dec = new TextDecoder(), enc = new TextEncoder(); let x = dec.decode(await doc.get());
        x = x.replace(/<w:rPr>((?:(?!<\/w:rPr>)[\s\S])*?)<\/w:rPr>/g, (all, inner) => { if (/<w:rStyle /.test(inner)) return all; const c = /<w:color w:val="([0-9A-Fa-f]{6})"/.exec(inner); if (!c || /^0{6}$/.test(c[1])) return all; const sz = (/<w:sz w:val="(\d+)"/.exec(inner) || [])[1]; const id = c[1].toUpperCase() + (sz ? 'S' + sz : ''); colors.add(id); return `<w:rPr><w:rStyle w:val="TriC${id}"/>${inner}</w:rPr>`; });
        if (colors.size) { let y = dec.decode(await sty.get()); y = y.replace('</w:styles>', [...colors].map(c => `<w:style w:type="character" w:customStyle="1" w:styleId="TriC${c}"><w:name w:val="TriC${c}"/></w:style>`).join('') + '</w:styles>');
          const out = []; for (const e of ents) out.push({ name: e.name, data: e.name === 'word/document.xml' ? enc.encode(x) : e.name === 'word/styles.xml' ? enc.encode(y) : e.dir ? new Uint8Array(0) : await e.get() });
          buf = await (await TriZip.make(out)).arrayBuffer(); } } } catch (e) { console.warn('[docx colours]', e); }
    for (const c of colors) styleMap.push(`r[style-name='TriC${c}'] => span.tric${c}:fresh`);
    const r = await m.convertToHtml({ arrayBuffer: buf }, { styleMap, transformDocument: tr2 });
    return r.value.replace(/<span class="tric([0-9A-F]{6})(?:S(\d+))?">/g, (_, c, sz) => `<span style="color:#${c}${sz ? ';font-size:' + sz / 2 + 'pt' : ''}">`).replace(/<span class="trifs(\d+)">/g, (_, n) => `<span style="font-size:${n / 2}pt">`).replace(/<p class="trial(center|right|both)">/g, (_, a) => `<p style="text-align:${a === 'both' ? 'justify' : a}">`).replace(/<mark>/g, '<span style="background-color:#fff176">').replace(/<\/mark>/g, '</span>');
  }

  // ===================================================================== .xlsx workbooks
  async function readBook(p) { const X = await L.xlsx(); return X.read(await bytes(p), { cellFormula: true, cellStyles: true, cellDates: false }); }
  function sheetRows(X, ws) {
    const ref = ws['!ref']; if (!ref) return [];
    const R = X.utils.decode_range(ref); const rows = [];
    for (let r = 0; r <= R.e.r; r++) { const row = []; for (let c = 0; c <= R.e.c; c++) { const cell = ws[X.utils.encode_cell({ r, c })]; row.push(!cell ? '' : cell.f ? '=' + cell.f : cell.w != null && cell.t !== 'n' ? String(cell.w) : cell.v != null ? String(cell.v) : ''); } rows.push(row); }
    while (rows.length && !rows[rows.length - 1].some(x => x)) rows.pop(); return rows;
  }
  function rowsToSheet(X, rows, old) {
    const ws = {}; let maxC = 0;
    rows.forEach((row, r) => row.forEach((v, c) => { if (v === '' || v == null) return; maxC = Math.max(maxC, c); const a = X.utils.encode_cell({ r, c }); const prev = old && old[a];
      if (String(v).startsWith('=')) ws[a] = { t: 'n', f: String(v).slice(1) };
      else { const n = Number(String(v).replace(/,/g, '')); ws[a] = String(v).trim() !== '' && !isNaN(n) && !/^0\d/.test(v) ? { t: 'n', v: n } : { t: 's', v: String(v) }; }
      if (prev && prev.s) ws[a].s = prev.s; if (prev && prev.z) ws[a].z = prev.z; }));
    ws['!ref'] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, rows.length - 1), c: maxC } });
    if (old) for (const k of ['!cols', '!rows', '!merges', '!autofilter']) if (old[k]) ws[k] = old[k];
    return ws;
  }
  async function writeBook(p, wb) { const X = await L.xlsx(); const type = /\.ods$/i.test(p) ? 'ods' : /\.xls$/i.test(p) ? 'biff8' : 'xlsx'; const out = X.write(wb, { type: 'array', bookType: type, cellStyles: true }); await API.write(p, new Blob([out])); }

  // ===================================================================== .pptx in and out
  const W = 960, H = 540;
  async function pptxToDeck(p) {
    const zip = await TriZip.read((await bytes(p)).buffer); const get = n => zip.find(e => e.name === n);
    const txt = async n => { const e = get(n); return e ? new TextDecoder().decode(await e.get()) : ''; };
    const pres = await txt('ppt/presentation.xml'); const sz = /<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/.exec(pres) || [0, 12192000, 6858000];
    const kx = W / +sz[1], ky = H / +sz[2];
    const order = []; const presRels = await txt('ppt/_rels/presentation.xml.rels');
    for (const m of pres.matchAll(/<p:sldId [^>]*r:id="([^"]+)"/g)) { const rel = new RegExp(`Id="${m[1]}"[^>]*Target="([^"]+)"|Target="([^"]+)"[^>]*Id="${m[1]}"`).exec(presRels); if (rel) order.push('ppt/' + (rel[1] || rel[2]).replace(/^\.?\//, '')); }
    if (!order.length) zip.filter(e => /^ppt\/slides\/slide\d+\.xml$/.test(e.name)).sort((a, b) => parseInt(a.name.match(/\d+/)) - parseInt(b.name.match(/\d+/))).forEach(e => order.push(e.name));
    const deck = { theme: 'light', slides: [] };
    const dec = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
    for (const sp of order) {
      const x = await txt(sp); const rels = await txt(sp.replace(/slides\/(slide\d+\.xml)$/, 'slides/_rels/$1.rels'));
      const boxes = [];
      for (const m of x.matchAll(/<p:(sp|pic)>([\s\S]*?)<\/p:\1>/g)) {
        const body = m[2]; const off = /<a:off x="(-?\d+)" y="(-?\d+)"\/>/.exec(body), ext = /<a:ext cx="(\d+)" cy="(\d+)"\/>/.exec(body);
        const isTitle = /<p:ph[^>]*type="(title|ctrTitle)"/.test(body);
        let box = off && ext ? { x: Math.round(+off[1] * kx), y: Math.round(+off[2] * ky), w: Math.round(+ext[1] * kx), h: Math.round(+ext[2] * ky) } : isTitle ? { x: 60, y: 40, w: 840, h: 80 } : { x: 60, y: 140, w: 840, h: 340 };
        if (m[1] === 'pic') { const id = (/r:embed="([^"]+)"/.exec(body) || [])[1]; const t = id && new RegExp(`Id="${id}"[^>]*Target="([^"]+)"|Target="([^"]+)"[^>]*Id="${id}"`).exec(rels);
          if (t) { const media = 'ppt/' + (t[1] || t[2]).replace(/^\.\.\//, ''); const e = get(media); if (e) { const u8 = await e.get(); const mime = /\.png$/i.test(media) ? 'image/png' : /\.gif$/i.test(media) ? 'image/gif' : /\.svg$/i.test(media) ? 'image/svg+xml' : 'image/jpeg';
            const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(new Blob([u8], { type: mime })); }); boxes.push({ t: 'img', ...box, src: b64 }); } } continue; }
        const paras = [...body.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map(pm => dec([...pm[1].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(t => t[1]).join(''))); const text = paras.join('\n').replace(/\n+$/, '');
        if (text.trim()) boxes.push({ t: 'text', k: isTitle ? 'title' : 'body', ...box, s: text });
      }
      if (!boxes.length) boxes.push({ t: 'text', k: 'title', x: 60, y: 40, w: 840, h: 80, s: '' });
      deck.slides.push({ boxes });
    }
    return deck;
  }
  async function deckToPptx(deck, themes) {
    const P = await L.pptx(); const pp = new P(); pp.layout = 'LAYOUT_16x9'; const inch = v => v / 96;
    const th = themes[deck.theme] || themes.light; const bg = (/#([0-9a-f]{6})/i.exec(th.bg) || [, 'FFFFFF'])[1]; const fg = (/#([0-9a-f]{6})/i.exec(th.fg) || [, '1F2330'])[1];
    for (const s of deck.slides) {
      const sl = pp.addSlide(); sl.background = { color: bg };
      for (const b of s.boxes) {
        if (b.t === 'img' && b.src) sl.addImage({ data: b.src, x: inch(b.x), y: inch(b.y), w: inch(b.w), h: inch(b.h), sizing: { type: 'contain', w: inch(b.w), h: inch(b.h) } });
        else if (b.t === 'text') sl.addText(b.s || '', { x: inch(b.x), y: inch(b.y), w: inch(b.w), h: inch(b.h), fontFace: 'Calibri', fontSize: b.k === 'title' ? 36 : 20, bold: b.k === 'title', color: fg, valign: 'top', margin: 4 });
      }
    }
    return pp.write({ outputType: 'blob' });
  }

  // ===================================================================== PDF tools
  async function pdfMerge(paths, out) { const { PDFDocument } = await L.pdf(); const doc = await PDFDocument.create(); for (const p of paths) { const src = await PDFDocument.load(await bytes(p), { ignoreEncryption: true }); (await doc.copyPages(src, src.getPageIndices())).forEach(pg => doc.addPage(pg)); } await API.write(out, new Blob([await doc.save()])); return out; }
  const ranges = (spec, n) => { const out = []; for (const part of String(spec).split(',')) { const m = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part); if (!m) continue; const a = +m[1], b = m[2] ? +m[2] : a; for (let i = Math.min(a, b); i <= Math.max(a, b); i++) if (i >= 1 && i <= n) out.push(i - 1); } return out; };
  async function pdfExtract(p, spec, out) { const { PDFDocument } = await L.pdf(); const src = await PDFDocument.load(await bytes(p), { ignoreEncryption: true }); const idx = ranges(spec, src.getPageCount()); if (!idx.length) throw new Error('No pages match ' + spec); const doc = await PDFDocument.create(); (await doc.copyPages(src, idx)).forEach(pg => doc.addPage(pg)); await API.write(out, new Blob([await doc.save()])); return out; }
  async function pdfRotate(p, spec, deg, out) { const { PDFDocument, degrees } = await L.pdf(); const doc = await PDFDocument.load(await bytes(p), { ignoreEncryption: true }); for (const i of ranges(spec || '1-9999', doc.getPageCount())) { const pg = doc.getPage(i); pg.setRotation(degrees((pg.getRotation().angle + deg) % 360)); } await API.write(out, new Blob([await doc.save()])); return out; }
  const kindOf = (Lb, x) => x instanceof Lb.PDFTextField ? 'Text' : x instanceof Lb.PDFCheckBox ? 'CheckBox' : x instanceof Lb.PDFDropdown ? 'Dropdown' : x instanceof Lb.PDFOptionList ? 'OptionList' : x instanceof Lb.PDFRadioGroup ? 'RadioGroup' : 'Other';
  async function pdfFields(p) { const Lb = await L.pdf(); const doc = await Lb.PDFDocument.load(await bytes(p), { ignoreEncryption: true }); const f = doc.getForm();
    return f.getFields().map(x => { const kind = kindOf(Lb, x); return { name: x.getName(), kind, value: kind === 'Text' ? (x.getText() || '') : kind === 'CheckBox' ? x.isChecked() : (kind === 'Dropdown' || kind === 'OptionList') ? x.getSelected() : kind === 'RadioGroup' ? x.getSelected() : '', options: (kind === 'Dropdown' || kind === 'OptionList' || kind === 'RadioGroup') ? x.getOptions() : null }; }).filter(x => x.kind !== 'Other'); }
  async function pdfFill(p, values, out, flatten) { const { PDFDocument } = await L.pdf(); const doc = await PDFDocument.load(await bytes(p), { ignoreEncryption: true }); const f = doc.getForm();
    const Lb = await L.pdf(); for (const [k, v] of Object.entries(values)) { let x; try { x = f.getField(k); } catch { continue; } const kind = kindOf(Lb, x);
      if (kind === 'Text') x.setText(String(v)); else if (kind === 'CheckBox') v ? x.check() : x.uncheck(); else if (kind !== 'Other') { try { x.select(String(v)); } catch {} } }
    if (flatten) f.flatten(); await API.write(out, new Blob([await doc.save()])); return out; }
  async function pdfStamp(p, items, out) {   // items: [{ page, x, y, text, size, color } | { page, x, y, w, h, png }] — x/y from the top-left, in points
    const { PDFDocument, StandardFonts, rgb } = await L.pdf(); const doc = await PDFDocument.load(await bytes(p), { ignoreEncryption: true }); const font = await doc.embedFont(StandardFonts.Helvetica);
    for (const it of items) { const pg = doc.getPage(Math.min(doc.getPageCount() - 1, it.page | 0)); const ph = pg.getHeight();
      if (it.png) { const img = await doc.embedPng(it.png); pg.drawImage(img, { x: it.x, y: ph - it.y - it.h, width: it.w, height: it.h }); }
      else { const c = hex(it.color || '#111111') || '111111'; pg.drawText(String(it.text || ''), { x: it.x, y: ph - it.y - (it.size || 14), size: it.size || 14, font, color: rgb(parseInt(c.slice(0, 2), 16) / 255, parseInt(c.slice(2, 4), 16) / 255, parseInt(c.slice(4), 16) / 255) }); } }
    await API.write(out, new Blob([await doc.save()])); return out;
  }
  async function pdfInfo(p) { const { PDFDocument } = await L.pdf(); const doc = await PDFDocument.load(await bytes(p), { ignoreEncryption: true }); return { pages: doc.getPageCount(), size: doc.getPage(0).getSize() }; }

  // ===================================================================== print preview (3.0)
  async function printPreview(html, name) {
    const frame = h('iframe', { style: { width: '794px', height: '1123px', border: 0, background: '#fff', transformOrigin: '0 0', transform: 'scale(.5)', boxShadow: '0 6px 30px rgba(0,0,0,.35)' } });
    const holder = h('div', { style: { width: '425px', maxWidth: '100%', height: '62vh', overflow: 'auto', background: '#5b5f6b', borderRadius: '10px', padding: '14px', boxSizing: 'border-box' } }, h('div', { style: { width: '397px', height: '562px' } }, frame));
    const zoom = h('input', { type: 'range', min: 35, max: 100, value: 50, oninput: e => { const k = e.target.value / 100; frame.style.transform = `scale(${k})`; holder.firstChild.style.width = 794 * k + 'px'; holder.firstChild.style.height = frame.contentDocument ? frame.contentDocument.documentElement.scrollHeight * k + 'px' : ''; } });
    frame.srcdoc = `<!doctype html><html><head><meta charset="utf-8"><style>@page{size:A4;margin:16mm}body{font-family:Calibri,Inter,Segoe UI,sans-serif;font-size:12pt;line-height:1.5;color:#111;margin:16mm}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:4px 8px}img{max-width:100%}h1{font-size:22pt}h2{font-size:17pt}</style></head><body>${html}</body></html>`;
    frame.onload = () => { const hh = frame.contentDocument.documentElement.scrollHeight; frame.style.height = Math.max(1123, hh) + 'px'; holder.firstChild.style.height = Math.max(1123, hh) * (zoom.value / 100) + 'px'; };
    const ok = await dialog({ title: 'Print ' + (name || ''), body: h('div', {}, holder, h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' } }, h('span', { class: 'small muted', text: 'Zoom' }), zoom, h('span', { class: 'small muted', text: 'The next window picks the printer, pages and copies — or Save as PDF.' }))),
      buttons: [{ label: 'Cancel', value: false }, { label: 'Print…', value: true, primary: true }] });
    if (!ok) return;
    const f = h('iframe', { style: { position: 'fixed', width: 0, height: 0, border: 0, left: '-10px' } }); document.body.append(f); f.srcdoc = frame.srcdoc; f.onload = () => { try { f.contentWindow.print(); } catch {} setTimeout(() => f.remove(), 60000); };
  }
  if (window.TriPrint) { const orig = TriPrint.file.bind(TriPrint);
    TriPrint.preview = printPreview;
    TriPrint.file = async p => { const e = (p.split('.').pop() || '').toLowerCase();
      try {
        if (e === 'docx') return printPreview(await docxToHtml(p), baseName(p));
        if (['xlsx', 'xls', 'ods'].includes(e)) { const X = await L.xlsx(); const wb = await readBook(p); return printPreview(wb.SheetNames.map(n => `<h2>${esc(n)}</h2>` + X.utils.sheet_to_html(wb.Sheets[n], { header: '', footer: '' })).join('<div style="page-break-after:always"></div>'), baseName(p)); }
        if (e === 'pptx') { const d = await pptxToDeck(p); return printPreview(d.slides.map((s, i) => `<div style="position:relative;width:100%;aspect-ratio:16/9;border:1px solid #ccc;margin-bottom:8mm;page-break-inside:avoid;overflow:hidden">${s.boxes.map(b => b.t === 'img' ? `<img src="${b.src}" style="position:absolute;left:${b.x / 9.6}%;top:${b.y / 5.4}%;width:${b.w / 9.6}%;height:${b.h / 5.4}%;object-fit:contain">` : `<div style="position:absolute;left:${b.x / 9.6}%;top:${b.y / 5.4}%;width:${b.w / 9.6}%;white-space:pre-wrap;font-size:${b.k === 'title' ? 20 : 11}pt;font-weight:${b.k === 'title' ? 700 : 400}">${esc(b.s || '')}</div>`).join('')}</div>`).join(''), baseName(p)); }
        if (['tridoc', 'html', 'htm'].includes(e)) { const t = await API.readText(p); return printPreview(t.replace(/^<!--tridoc[^>]*-->\s*/, '').replace(/<script[\s\S]*?<\/script>/gi, ''), baseName(p)); }
      } catch (err) { return Notify.push({ app: 'Printing', title: 'Could not prepare ' + baseName(p), body: err.message }); }
      return orig(p); };
  }

  // ===================================================================== Files: copy / move with progress, pause and a choice for names already there
  const TriTransfer = window.TriTransfer = {
    async run(paths, toDir, o = {}) {
      paths = paths.filter(p => p && p !== toDir && !(o.move && parentPath(p) === toDir)); if (!paths.length) return { done: 0 };
      let paused = false, cancel = false, all = null, done = 0, skipped = 0, failed = [];
      const bar = h('i', { style: { width: '0%' } }), msg = h('div', { class: 'small muted', style: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' } });
      const pb = h('button', { class: 'btn', text: 'Pause', onclick: () => { paused = !paused; pb.textContent = paused ? 'Resume' : 'Pause'; } });
      const card = h('div', { class: 'card tri-xfer', style: { position: 'fixed', right: '18px', bottom: '64px', width: '340px', zIndex: 99990, padding: '12px 14px', boxShadow: 'var(--shadow)' } },
        h('b', { text: `${o.move ? 'Moving' : 'Copying'} ${paths.length} item${paths.length > 1 ? 's' : ''} to ${baseName(toDir) || 'the drive'}` }), h('div', { class: 'bar', style: { height: '6px', margin: '8px 0' } }, bar), msg,
        h('div', { style: { display: 'flex', gap: '6px', justifyContent: 'flex-end', marginTop: '8px' } }, pb, h('button', { class: 'btn', text: 'Cancel', onclick: () => { cancel = true; } })));
      const show = paths.length > 1 || o.alwaysShow; let shown = false; const showT = setTimeout(() => { if (!shown) { document.body.append(card); shown = true; } }, show ? 0 : 700);
      for (const p of paths) {
        while (paused && !cancel) await new Promise(r => setTimeout(r, 200)); if (cancel) break;
        msg.textContent = baseName(p);
        let r = await API.post('/api/v300/transfer', { from: p, toDir, move: !!o.move, on: all || undefined }).catch(e => ({ ok: false, error: e.message }));
        if (r.conflict) {
          const same = h('input', { type: 'checkbox' });
          const choice = await dialog({ title: 'There is already a "' + r.name + '"', body: h('div', {}, h('div', { style: { marginBottom: '10px' }, text: `${baseName(toDir) || 'This folder'} already has an item with this name. What should happen?` }), paths.length > 1 ? h('label', { class: 'small', style: { display: 'flex', gap: '6px', alignItems: 'center' } }, same, 'Do this for every clash') : ''),
            buttons: [{ label: 'Replace it', value: 'replace' }, { label: 'Skip this one', value: 'skip' }, { label: 'Keep both', value: 'keep', primary: true }] });
          if (!choice) { cancel = true; break; } if (same.checked) all = choice;
          r = await API.post('/api/v300/transfer', { from: p, toDir, move: !!o.move, on: choice }).catch(e => ({ ok: false, error: e.message }));
        }
        if (r.ok && r.skipped) skipped++; else if (r.ok) done++; else failed.push(baseName(p) + ': ' + (r.error || 'failed'));
        bar.style.width = Math.round((done + skipped + failed.length) / paths.length * 100) + '%';
      }
      clearTimeout(showT); Bus.emit('fs:changed', toDir); paths.forEach(p => Bus.emit('fs:changed', parentPath(p)));
      if (shown) { bar.style.width = '100%'; msg.textContent = cancel ? 'Stopped' : failed.length ? `${failed.length} couldn't be ${o.move ? 'moved' : 'copied'}` : 'Done'; setTimeout(() => card.remove(), failed.length ? 6000 : 1500); }
      if (failed.length) Notify.push({ app: 'Files', title: `${failed.length} item${failed.length > 1 ? 's' : ''} couldn't be ${o.move ? 'moved' : 'copied'}`, body: failed.slice(0, 3).join('\n') });
      return { done, skipped, failed: failed.length, cancelled: cancel };
    }
  };

  // ===================================================================== app permissions (camera, microphone, location)
  // Installed apps ask once for the camera, microphone or your location; the answer is kept and can be changed in Settings.
  // (Installed apps can still read and write files through TrimangeesOS, and use the internet — this covers devices.)
  const PERMS = { camera: ['📷', 'Camera', /getUserMedia|mediaDevices|video\s*:\s*true|capture=/], microphone: ['🎙', 'Microphone', /getUserMedia|mediaDevices|audio\s*:\s*true|SpeechRecognition/], geolocation: ['📍', 'Location', /geolocation/] };
  const permsOf = () => Settings.get('appPerms') || {};
  const TriAppPerms = window.TriAppPerms = {
    async needs(app) { try { const t = await API.readText('/Apps/' + app.file); return Object.keys(PERMS).filter(k => PERMS[k][2].test(t)); } catch { return []; } },
    async allowFor(app, win) {
      const all = permsOf(); const mine = { ...(all[app.file] || {}) }; let changed = false;
      const ask = (await this.needs(app)).filter(k => mine[k] === undefined);
      if (ask.length) {   // one question for everything it needs
        const names = ask.map(k => PERMS[k][1].toLowerCase()); const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
        const ok = await dialog({ title: `Let ${app.name} use your ${list}?`, host: win && win.body, body: h('div', { style: { width: '360px', lineHeight: 1.5 } }, h('div', { style: { fontSize: '34px' }, text: ask.map(k => PERMS[k][0]).join(' ') }), h('div', { text: `${app.name} would like to use the ${list}. You can change this any time in Settings → Apps → App updates & permissions.` })),
          buttons: [{ label: "Don't allow", value: false }, { label: 'Allow', value: true, primary: true }] });
        ask.forEach(k => mine[k] = !!ok); changed = true;
      }
      if (changed) Settings.set('appPerms', { ...permsOf(), [app.file]: mine });
      return ['clipboard-read', 'clipboard-write', 'fullscreen', 'autoplay', ...Object.keys(PERMS).filter(k => mine[k] !== false && (mine[k] || false))].join('; ');
    }
  };

  // ===================================================================== app updates for the apps that come with TrimangeesOS (the Trimangees collection)
  async function appUpdates() {
    const list = await API.readJSON('/Apps/apps.json', []); const out = [];
    for (const a of list.filter(x => x.bundled)) { try { const [mine, fresh] = await Promise.all([API.readText('/Apps/' + a.file), fetch('/store-apps/' + encodeURIComponent(a.name) + '.html', { cache: 'no-store' }).then(r => r.ok ? r.text() : '')]); if (fresh.length > 200 && fresh !== mine) out.push({ a, fresh }); } catch {} }
    return out;
  }
  async function applyUpdate(u) { await API.write('/Apps/' + u.a.file, u.fresh); const list = await API.readJSON('/Apps/apps.json', []); const e = list.find(x => x.file === u.a.file); if (e) { e.updated = new Date().toISOString(); await API.writeJSON('/Apps/apps.json', list); } }
  window.TriAppUpdates = { check: appUpdates, apply: applyUpdate };
  Bus.on('signedin', () => setTimeout(async () => { const k = me() + new Date().toDateString(); if (Settings.get('appUpdChecked') === k) return; Settings.set('appUpdChecked', k); const u = await appUpdates().catch(() => []);
    if (u.length) Notify.push({ app: 'TrimangeesStore', title: `${u.length} app update${u.length > 1 ? 's' : ''} ready`, body: u.map(x => x.a.name).join(', '), actions: [{ label: 'Update all', primary: true, run: async () => { for (const x of u) await applyUpdate(x); Notify.push({ app: 'TrimangeesStore', title: 'Apps updated', body: u.map(x => x.a.name).join(', '), silent: true }); } }, { label: 'See them', run: () => Apps.open('settings', { page: 'appmanage' }) }] }); }, 15000));

  (window.TriSettingsPages = window.TriSettingsPages || []).push(['appmanage', 'App updates & permissions', I.U.apps || '', async ({ main, title, sub, row, toggle, refresh }) => {
    title('App updates & permissions');
    sub('Updates'); const upBox = h('div'); main.append(upBox); upBox.append(h('div', { class: 'muted small', text: 'Looking for updates…' }));
    appUpdates().then(u => { upBox.innerHTML = '';
      if (!u.length) return upBox.append(row(I.U.check || '', 'Your apps are up to date', 'Apps from the Trimangees collection update with TrimangeesOS; library apps update by themselves.'));
      upBox.append(row(I.U.refresh || '', `${u.length} update${u.length > 1 ? 's' : ''} ready`, u.map(x => x.a.name).join(', '), h('button', { class: 'btn primary', text: 'Update all', onclick: async e => { e.target.disabled = true; for (const x of u) await applyUpdate(x); refresh(); } })));
      u.forEach(x => upBox.append(row('', x.a.name, 'A newer version came with TrimangeesOS', h('button', { class: 'btn', text: 'Update', onclick: async e => { e.target.disabled = true; await applyUpdate(x); refresh(); } })))); });
    sub('Permissions'); main.append(h('div', { class: 'muted small', style: { margin: '-4px 0 8px' }, text: 'Which installed apps may use the camera, microphone and your location. Apps ask the first time they need one.' }));
    const list = await API.readJSON('/Apps/apps.json', []); const all = permsOf(); let any = false;
    for (const a of list) { const need = await TriAppPerms.needs(a); if (!need.length) continue; any = true;
      const box = h('div', { style: { display: 'flex', gap: '14px', flexWrap: 'wrap' } });
      need.forEach(k => box.append(h('label', { class: 'small', style: { display: 'flex', gap: '6px', alignItems: 'center' } }, PERMS[k][0] + ' ' + PERMS[k][1], toggle(!!(all[a.file] || {})[k], v => { const cur = permsOf(); Settings.set('appPerms', { ...cur, [a.file]: { ...(cur[a.file] || {}), [k]: v } }); }))));
      main.append(row(a.iconData ? `<img src="${a.iconData}" style="width:22px;height:22px;border-radius:5px">` : '', a.name, '', box)); }
    if (!any) main.append(h('div', { class: 'muted', text: 'None of your installed apps use the camera, microphone or location.' }));
  }]);

  // ===================================================================== check and repair the system files
  (window.TriSettingsPages = window.TriSettingsPages || []).push(['repair', 'Check & repair system files', I.U.shield || '', async ({ main, title, row, refresh }) => {
    title('Check & repair system files');
    main.append(h('div', { class: 'muted', style: { marginBottom: '14px', lineHeight: 1.6 }, text: 'Every update comes with a list of its files and their fingerprints. This compares your system with that list, and can put back any damaged file from the built-in copy. Your own files are never touched.' }));
    const out = h('div'); const go = h('button', { class: 'btn primary', text: 'Check now', onclick: async () => { go.disabled = true; go.textContent = 'Checking…'; const r = await API.get('/api/v300/syscheck').catch(e => ({ ok: false, error: e.message })); go.disabled = false; go.textContent = 'Check again'; out.innerHTML = '';
      if (!r.ok) return out.append(h('div', { class: 'card', style: { padding: '12px' }, text: 'Could not check: ' + r.error }));
      if (!r.checked) return out.append(h('div', { class: 'card', style: { padding: '12px' }, text: r.note || 'This version has no file list yet — it starts with 3.0.' }));
      if (!r.bad.length) return out.append(row(I.U.check || '', 'Everything is fine', `${r.checked} system files checked — all match.`));
      out.append(row('', `${r.bad.length} file${r.bad.length > 1 ? 's' : ''} don't match`, r.bad.slice(0, 5).join(', ') + (r.bad.length > 5 ? ' …' : ''), h('button', { class: 'btn primary', text: 'Repair', onclick: async e => { e.target.disabled = true; const x = await API.post('/api/v300/repair').catch(er => ({ ok: false, note: er.message })); Notify.push({ app: 'System repair', title: x.fixed ? `Repaired ${x.fixed} file${x.fixed > 1 ? 's' : ''}` : 'Nothing could be repaired automatically', body: x.note || (x.left && x.left.length ? x.left.length + ' left — reinstall this version\'s .triupdate.' : 'Restart TrimangeesOS to use the repaired files.') }); } }))); } });
    main.append(go, h('div', { style: { height: '12px' } }), out);
  }]);

  // ===================================================================== App Maker (SDK 2): start your own app from a template
  const TPL = {
    blank: ['✨ Blank app', 'A title and a button — start here.', `<h1>My app</h1>\n<p id="msg">Hello!</p>\n<button onclick="hello()">Press me</button>\n<script>\n  async function hello() {\n    const name = await TriOS.user();          // who is signed in\n    document.getElementById('msg').textContent = 'Hello, ' + name + '!';\n    TriOS.notify('My app', 'You pressed the button');\n  }\n</script>`],
    list: ['📝 List keeper', 'Add and tick off things; it remembers them.', `<h1>My list</h1>\n<input id="t" placeholder="Add something"> <button onclick="add()">Add</button>\n<ul id="l"></ul>\n<script>\n  let items = [];\n  async function start() { items = await TriOS.store.get('items', []); draw(); }   // load what was saved\n  function draw() {\n    const l = document.getElementById('l'); l.innerHTML = '';\n    items.forEach((it, i) => { const li = document.createElement('li'); li.textContent = (it.done ? '✅ ' : '⬜ ') + it.text;\n      li.onclick = () => { it.done = !it.done; save(); }; l.append(li); });\n  }\n  function add() { const t = document.getElementById('t'); if (!t.value) return; items.push({ text: t.value, done: false }); t.value = ''; save(); }\n  function save() { TriOS.store.set('items', items); draw(); }          // keep it on the pendrive\n  start();\n</script>`],
    quiz: ['❓ Quiz', 'Questions with buttons and a score.', `<h1>Cloud quiz</h1>\n<p id="q"></p><div id="a"></div><p id="s"></p>\n<script>\n  const QUIZ = [\n    ['Which cloud brings thunderstorms?', ['Cirrus', 'Cumulonimbus', 'Stratus'], 1],\n    ['Which cloud looks like fish scales?', ['Cirrocumulus', 'Nimbostratus', 'Fog'], 0]\n  ];\n  let n = 0, score = 0;\n  function show() {\n    if (n >= QUIZ.length) { document.getElementById('q').textContent = 'Done! Score: ' + score + '/' + QUIZ.length; document.getElementById('a').innerHTML = ''; return; }\n    const [q, answers, right] = QUIZ[n]; document.getElementById('q').textContent = q;\n    const a = document.getElementById('a'); a.innerHTML = '';\n    answers.forEach((t, i) => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => { if (i === right) score++; n++; show(); }; a.append(b); });\n  }\n  show();\n</script>`],
    sky: ['⛅ Sky widget', 'Shows the weather TrimangeesOS already has.', `<h1>Sky now</h1>\n<div id="w">Loading…</div>\n<script>\n  async function start() {\n    const w = await TriOS.weather();                  // the same forecast the OS uses\n    const c = w && w.current;\n    document.getElementById('w').textContent = c ? Math.round(c.temperature_2m) + '°C, wind ' + Math.round(c.wind_speed_10m) + ' km/h' : 'No weather yet (needs the internet once).';\n  }\n  start(); TriOS.on('weather', start);                 // update when new weather comes in\n</script>`],
    draw: ['🎨 Drawing pad', 'Draw with the mouse, then save a picture.', `<h1>Draw</h1>\n<canvas id="c" width="600" height="360" style="background:#fff;border-radius:8px"></canvas><br>\n<button onclick="clearIt()">Clear</button> <button onclick="saveIt()">Save picture</button>\n<script>\n  const c = document.getElementById('c'), x = c.getContext('2d'); let down = false;\n  x.lineWidth = 4; x.lineCap = 'round'; x.strokeStyle = '#ff8a3d';\n  c.onpointerdown = e => { down = true; x.beginPath(); x.moveTo(e.offsetX, e.offsetY); };\n  c.onpointermove = e => { if (down) { x.lineTo(e.offsetX, e.offsetY); x.stroke(); } };\n  c.onpointerup = () => down = false;\n  function clearIt() { x.clearRect(0, 0, c.width, c.height); }\n  function saveIt() { c.toBlob(b => TriOS.fs.save('drawing.png', b)); }   // goes to Downloads\n</script>`] };
  const shellOf = (name, body, color) => `<!doctype html>\n<html><head><meta charset="utf-8"><title>${name}</title>\n<!-- made with App Maker (TrimangeesOS SDK 2). TriOS gives your app saving, weather, files and more: see /sdk/README.md -->\n<script src="/sdk/tri.js"></script>\n<style>\n  body { font-family: Inter, 'Segoe UI', sans-serif; margin: 24px; background: #15171f; color: #eef; }\n  button { font: inherit; padding: 8px 14px; border: 0; border-radius: 8px; background: ${color}; color: #111; cursor: pointer; margin: 4px; }\n  input { font: inherit; padding: 8px; border-radius: 8px; border: 1px solid #444; background: #222; color: #eef; }\n  li { padding: 6px 0; cursor: pointer; }\n</style></head>\n<body>\n${body}\n</body></html>\n`;
  Apps.register('appmaker', {
    name: 'App Maker', keywords: 'app maker make my own app sdk template code beginner create', icon: () => (window.TriTileIcon || ((a, b, g) => g))('#8b5cf6', '#1e1b4b', '🧩'), width: 760, height: 600, single: true,
    launch(win) {
      const m = h('div', { style: { flex: 1, overflow: 'auto', padding: '20px 24px' } }); win.body.append(m); let pick = 'blank';
      const name = h('input', { class: 'input', value: 'My app', style: { width: '260px' } }); const color = h('input', { type: 'color', value: '#ff8a3d' });
      const draw = () => { m.innerHTML = '';
        m.append(h('h2', { style: { margin: '0 0 4px' }, text: '🧩 App Maker' }), h('div', { class: 'muted', style: { marginBottom: '14px' }, text: 'Pick a start, give it a name, and TrimangeesOS makes a small app you can change in TriCode Studio and install like any other app.' }));
        const g = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '10px', marginBottom: '16px' } });
        Object.entries(TPL).forEach(([k, [t, d]]) => g.append(h('div', { class: 'card', style: { padding: '12px 14px', cursor: 'default', borderColor: pick === k ? 'var(--accent)' : '' }, onclick: () => { pick = k; draw(); } }, h('b', { text: t }), h('div', { class: 'small muted', text: d }))));
        m.append(g, h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } }, h('span', { class: 'small', text: 'Name' }), name, h('span', { class: 'small', text: 'Colour' }), color, h('span', { style: { flex: 1 } }),
          h('button', { class: 'btn', text: 'Make and edit in TriCode Studio', onclick: () => make(false) }), h('button', { class: 'btn primary', text: 'Make and install', onclick: () => make(true) })));
        m.append(h('div', { class: 'small muted', style: { marginTop: '16px', lineHeight: 1.6 }, html: 'Apps are saved in Documents › My apps. Inside, <code>TriOS</code> can save things (<code>TriOS.store</code>), read files, show notifications, get the weather and more — every command is listed in <b>/sdk/README.md</b>.' })); };
      async function make(install) {
        const n = (name.value || 'My app').replace(/[\\/:*?"<>|]/g, '').trim() || 'My app'; const dir = `/Users/${me()}/Documents/My apps`; await API.ensureDir(dir);
        const p = await uniq(dir, n + '.html'); const html = shellOf(n, TPL[pick][2], color.value); await API.write(p, html); Bus.emit('fs:changed', dir);
        if (install && window.TriStoreAPI) { const f = await TriStoreAPI.install(n, baseName(p), html, null, { desc: 'Made with App Maker', category: 'My apps' }); Notify.push({ app: 'App Maker', title: n + ' is installed', body: 'Find it in Start. To change it, open ' + baseName(p) + ' in TriCode Studio, then install again.', actions: [{ label: 'Open', primary: true, run: () => Apps.open('x:' + f) }, { label: 'Edit', run: () => Apps.open('studio', { path: p }) }] }); }
        else Apps.open('studio', { path: p });
      }
      draw();
    }
  });

  // remember the apps you open (Start → Recommended)
  { const open0 = Apps.open.bind(Apps); Apps.open = (id, args) => { const w = open0(id, args); try { if (w && Settings.user && !String(id).startsWith('lo-') && !['settings'].includes(id)) { const l = (Settings.get('recentApps') || []).filter(x => x !== id); l.unshift(id); Settings.set('recentApps', l.slice(0, 10)); } } catch {} return w; }; }

  window.TriOfficeIO = { htmlToDocx, docxToHtml, readBook, sheetRows, rowsToSheet, writeBook, pptxToDeck, deckToPptx, keepOriginal, pdf: { merge: pdfMerge, extract: pdfExtract, rotate: pdfRotate, fields: pdfFields, fill: pdfFill, stamp: pdfStamp, info: pdfInfo, ranges }, lib: L };

  // ===================================================================== PDF Tools app
  const uniq = async (dir, name) => (window.TriNew && TriNew.uniquePath) ? TriNew.uniquePath(dir, name) : joinPath(dir, name);
  Apps.register('pdftools', {
    name: 'PDF Tools', keywords: 'pdf merge combine split extract pages rotate fill form sign signature stamp', icon: () => (window.TriTileIcon || ((a, b, g) => g))('#ef4444', '#7f1d1d', '📑'), width: 820, height: 620, single: true,
    launch(win, args) {
      const m = h('div', { style: { flex: 1, overflow: 'auto', padding: '20px 24px' } }); win.body.append(m);
      let tool = 'home', files = args && args.path ? [args.path] : [];
      win.onargs = a => { if (a && a.path) { files = [a.path]; if (a.tool) tool = a.tool; draw(); } };
      const pick = async (multi) => { const p = await Tri.filePicker({ title: 'Choose a PDF', host: win.body, start: `/Users/${me()}/Documents`, filter: ['pdf'] }); if (p) { if (multi) files.push(p); else files = [p]; draw(); } };
      const done = async out => { Bus.emit('fs:changed', parentPath(out)); Notify.push({ app: 'PDF Tools', title: 'Made ' + baseName(out), actions: [{ label: 'Open', primary: true, run: () => Tri.openFile(out) }, { label: 'Show', run: () => Apps.open('explorer', { path: parentPath(out) }) }] }); };
      const TOOLS = [['merge', '🧩', 'Merge', 'Join PDFs into one'], ['extract', '✂️', 'Split / extract pages', 'Save some pages as a new PDF'], ['rotate', '🔄', 'Rotate pages', 'Turn pages the right way up'], ['fill', '📝', 'Fill a form', 'Type into the boxes of a PDF form'], ['sign', '✍️', 'Sign or add text', 'Draw your signature or type text onto a page']];
      async function draw() {
        m.innerHTML = '';
        if (tool === 'home') { m.append(h('h2', { style: { margin: '0 0 14px' }, text: 'PDF Tools' }));
          const g = h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' } });
          TOOLS.forEach(([id, e, n, d]) => g.append(h('div', { class: 'card', style: { padding: '14px 16px', cursor: 'default' }, onclick: () => { tool = id; draw(); } }, h('div', { style: { fontSize: '26px' }, text: e }), h('b', { text: n }), h('div', { class: 'small muted', text: d }))));
          m.append(g); return; }
        const t = TOOLS.find(x => x[0] === tool);
        m.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' } }, h('button', { class: 'btn', text: '‹ All tools', onclick: () => { tool = 'home'; draw(); } }), h('h2', { style: { margin: 0 }, text: t[1] + ' ' + t[2] })));
        const list = h('div', { class: 'card', style: { padding: '10px 14px', marginBottom: '12px' } });
        if (!files.length) list.append(h('div', { class: 'muted', text: tool === 'merge' ? 'Add the PDFs to join, in order.' : 'Choose a PDF.' }));
        files.forEach((f, i) => list.append(h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0' } }, h('span', { text: '📄' }), h('span', { style: { flex: 1 }, text: f.replace(/^\/Users\/[^/]+/, '~') }),
          tool === 'merge' && i ? h('button', { class: 'btn', text: '↑', onclick: () => { [files[i - 1], files[i]] = [files[i], files[i - 1]]; draw(); } }) : '', h('button', { class: 'btn', text: '✕', onclick: () => { files.splice(i, 1); draw(); } }))));
        list.append(h('button', { class: 'btn', style: { marginTop: '6px' }, text: tool === 'merge' ? '+ Add a PDF' : files.length ? 'Choose another PDF' : 'Choose a PDF', onclick: () => pick(tool === 'merge') }));
        m.append(list); if (!files.length) return;
        const info = await pdfInfo(files[0]).catch(e => ({ error: e.message })); if (info.error) { m.append(h('div', { class: 'card', style: { padding: '12px', color: '#ff7b72' }, text: 'Could not read this PDF: ' + info.error })); return; }
        const dir = parentPath(files[0]), base = baseName(files[0]).replace(/\.pdf$/i, '');
        const run = async (fn) => { try { const out = await fn(); await done(out); } catch (e) { Notify.push({ app: 'PDF Tools', title: 'Could not finish', body: e.message }); } };
        if (tool === 'merge') { m.append(h('button', { class: 'btn primary', text: `Merge ${files.length} PDFs`, disabled: files.length < 2, onclick: () => run(async () => pdfMerge(files, await uniq(dir, base + ' (merged).pdf'))) })); }
        if (tool === 'extract') { const inp = h('input', { class: 'input', placeholder: 'e.g. 1-3, 5', style: { width: '200px' } }); m.append(h('div', { class: 'muted small', style: { marginBottom: '6px' }, text: `${info.pages} pages. Which pages?` }), inp, ' ', h('button', { class: 'btn primary', text: 'Save as a new PDF', onclick: () => run(async () => pdfExtract(files[0], inp.value, await uniq(dir, `${base} (pages ${inp.value.replace(/\s/g, '')}).pdf`))) }),
          h('button', { class: 'btn', style: { marginLeft: '8px' }, text: 'Split into single pages', onclick: () => run(async () => { let last; for (let i = 1; i <= info.pages; i++) last = await pdfExtract(files[0], String(i), await uniq(dir, `${base} - page ${i}.pdf`)); return last; }) })); }
        if (tool === 'rotate') { const inp = h('input', { class: 'input', placeholder: 'All pages', style: { width: '160px' } }); const deg = h('select', { class: 'select' }, [[90, '90° right'], [180, '180°'], [270, '90° left']].map(([v, n]) => h('option', { value: v, text: n }))); m.append(h('div', { class: 'muted small', style: { marginBottom: '6px' }, text: `${info.pages} pages. Pages to turn (blank = all):` }), inp, ' ', deg, ' ', h('button', { class: 'btn primary', text: 'Rotate and save', onclick: () => run(async () => pdfRotate(files[0], inp.value || '1-' + info.pages, +deg.value, await uniq(dir, base + ' (rotated).pdf'))) })); }
        if (tool === 'fill') { const fs = await pdfFields(files[0]).catch(() => []); if (!fs.length) { m.append(h('div', { class: 'card', style: { padding: '12px' }, text: 'This PDF has no fillable boxes. Use "Sign or add text" to type onto it instead.' })); return; }
          const vals = {}; const form = h('div', { style: { display: 'grid', gridTemplateColumns: 'minmax(140px, 240px) 1fr', gap: '8px 12px', alignItems: 'center', marginBottom: '12px' } });
          fs.forEach(f => { let c; if (f.kind === 'CheckBox') { c = h('input', { type: 'checkbox', checked: !!f.value, onchange: e => vals[f.name] = e.target.checked }); } else if (f.options) { c = h('select', { class: 'select', onchange: e => vals[f.name] = e.target.value }, ['', ...f.options].map(o => h('option', { value: o, text: o, selected: [].concat(f.value).includes(o) }))); } else { c = h('input', { class: 'input', value: f.value || '', oninput: e => vals[f.name] = e.target.value }); } form.append(h('span', { class: 'small', text: f.name }), c); });
          const flat = h('input', { type: 'checkbox' }); m.append(form, h('label', { class: 'small', style: { display: 'flex', gap: '6px', alignItems: 'center', marginBottom: '10px' } }, flat, 'Lock the answers (can\'t be changed afterwards)'), h('button', { class: 'btn primary', text: 'Save filled PDF', onclick: () => run(async () => pdfFill(files[0], vals, await uniq(dir, base + ' (filled).pdf'), flat.checked)) })); }
        if (tool === 'sign') {
          const pg = h('input', { class: 'input', type: 'number', min: 1, max: info.pages, value: info.pages, style: { width: '80px' } });
          const pad = h('canvas', { width: 420, height: 140, style: { background: '#fff', borderRadius: '8px', touchAction: 'none', display: 'block', margin: '8px 0' } }); const px = pad.getContext('2d'); px.lineWidth = 2.5; px.lineCap = 'round'; px.strokeStyle = '#1a237e'; let drawn = false, dn = false;
          pad.onpointerdown = e => { dn = true; pad.setPointerCapture(e.pointerId); px.beginPath(); px.moveTo(e.offsetX, e.offsetY); }; pad.onpointermove = e => { if (!dn) return; px.lineTo(e.offsetX, e.offsetY); px.stroke(); drawn = true; }; pad.onpointerup = () => dn = false;
          const text = h('input', { class: 'input', placeholder: 'Or type text, e.g. your name and the date', style: { width: '100%' } });
          const where = h('select', { class: 'select' }, [['br', 'Bottom right'], ['bl', 'Bottom left'], ['tr', 'Top right'], ['c', 'Middle']].map(([v, n]) => h('option', { value: v, text: n })));
          m.append(h('div', { class: 'small muted', text: `Draw your signature (${info.pages} pages in this PDF):` }), pad, h('button', { class: 'btn', text: 'Clear', onclick: () => { px.clearRect(0, 0, 420, 140); drawn = false; } }), h('div', { style: { height: '10px' } }), text,
            h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', margin: '10px 0' } }, h('span', { class: 'small', text: 'Page' }), pg, h('span', { class: 'small', text: 'Where' }), where),
            h('button', { class: 'btn primary', text: 'Add and save', onclick: () => run(async () => { const { width: pw, height: phh } = info.size; const items = []; const p = Math.max(0, Math.min(info.pages, +pg.value) - 1);
              const pos = (w, hh) => ({ br: [pw - w - 40, phh - hh - 40], bl: [40, phh - hh - 40], tr: [pw - w - 40, 40], c: [(pw - w) / 2, (phh - hh) / 2] }[where.value]);
              if (drawn) { const png = await new Promise(r => pad.toBlob(b => b.arrayBuffer().then(r), 'image/png')); const [x, y] = pos(180, 60); items.push({ page: p, x, y, w: 180, h: 60, png: new Uint8Array(png) }); }
              if (text.value.trim()) { const [x, y] = pos(Math.min(pw - 80, text.value.length * 7), 14); items.push({ page: p, x, y: drawn ? y + 66 : y, text: text.value.trim(), size: 12 }); }
              if (!items.length) throw new Error('Draw a signature or type some text first.'); return pdfStamp(files[0], items, await uniq(dir, base + ' (signed).pdf')); }) }));
        }
      }
      draw();
    }
  });
  Tri.fileApps && Tri.fileApps.add('pdftools', ['pdf'], { label: 'PDF Tools (merge, split, fill, sign)' });

  // ===================================================================== open Office files in LibreOffice, when it is installed (PC edition)
  const LO = { docx: 'libreoffice-writer', doc: 'libreoffice-writer', odt: 'libreoffice-writer', rtf: 'libreoffice-writer', xlsx: 'libreoffice-calc', xls: 'libreoffice-calc', ods: 'libreoffice-calc', pptx: 'libreoffice-impress', ppt: 'libreoffice-impress', odp: 'libreoffice-impress' };
  let loApps = null;
  async function loReady() { if (loApps) return loApps; try { const r = await (await fetch('/api/native/apps', { cache: 'no-store' })).json(); loApps = new Set((r.apps || r || []).map(a => a.id)); } catch { loApps = new Set(); } setTimeout(() => loApps = null, 60000); return loApps; }
  for (const [e, id] of Object.entries(LO)) Tri.fileApps && Tri.fileApps.add('lo-' + id, [e], { key: 'lo-' + e, label: 'LibreOffice (keeps every Office detail)', open: async p => { const s = await loReady(); if (!s.has(id)) return Notify.push({ app: 'Office files', title: 'LibreOffice isn\'t installed', body: 'Get it from TrimangeesStore → PC programs (PC and VirtualBox editions).', actions: [{ label: 'Open the Store', primary: true, run: () => Apps.open('store', { tab: 'pc' }) }] }); const r = await TriNative.run({ desktop: id, file: p }); if (!r.ok) Notify.push({ title: 'Could not start LibreOffice', body: r.error }); } });
  // the fileApps list needs an app behind each entry: LibreOffice entries are just launchers
  for (const id of new Set(Object.values(LO))) Apps.register('lo-' + id, { name: { 'libreoffice-writer': 'LibreOffice Writer', 'libreoffice-calc': 'LibreOffice Calc', 'libreoffice-impress': 'LibreOffice Impress' }[id], hidden: true, icon: () => '📝', launch(win) { Tri.WM.close(win); TriNative && TriNative.run({ desktop: id }); } });
})();
