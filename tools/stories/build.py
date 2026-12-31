#!/usr/bin/env python3
"""Builds system/shell/stories/index.json from the .md stories and checks them.
Each story file:  key: value header lines, a line '===', then the text.
'# Title' lines are chapter headings, blank lines separate paragraphs."""
import json, os, re, sys
DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'system', 'shell', 'stories')
WORDS_PER_PAGE = 130            # the app's default text size
BANNED = re.compile(r"\b(damn|hell|crap|stupid|idiot|shut up|kill(?! devil)|killed|blood|gun|dead body|sexy|omg|lol|dude|gonna|wanna|ain't)\b", re.I)

def pages(blocks, words=WORDS_PER_PAGE):          # same rule as apps-v183.js paginate()
    n_pages, n, cur = 0, 0, 0
    for b in blocks:
        if b[0] == 'ch':
            if cur: n_pages += 1
            cur, n = 1, 18; continue
        w = len(b[1].split())
        if n and n + w > words * 1.12: n_pages += 1; cur, n = 0, 0
        cur += 1; n += w
    return n_pages + (1 if cur else 0)

out, problems = [], []
for f in sorted(os.listdir(DIR)):
    if not f.endswith('.md'): continue
    raw = open(os.path.join(DIR, f), encoding='utf-8').read()
    head, body = raw.split('\n===', 1)
    meta = dict(l.split(':', 1) for l in head.strip().splitlines())
    meta = {k.strip(): v.strip() for k, v in meta.items()}
    blocks = []
    for p in re.split(r'\n\s*\n', body):
        t = ' '.join(p.split())
        if not t: continue
        blocks.append(('ch', t[2:]) if t.startswith('# ') else ('p', t))
    words = sum(len(b[1].split()) for b in blocks if b[0] == 'p')
    pg = pages(blocks)
    sid = f[:-3]
    for m in BANNED.finditer(body): problems.append(f'{sid}: word "{m.group(0)}"')
    if meta.get('length') == 'long' and pg < 50: problems.append(f'{sid}: long story only {pg} pages')
    if meta.get('length') != 'long' and pg < 8: problems.append(f'{sid}: short story only {pg} pages')
    out.append({'id': sid, 'title': meta['title'], 'topic': meta['topic'], 'genre': meta['genre'], 'length': meta.get('length', 'short'),
                'blurb': meta['blurb'], 'words': words, 'pages': pg, 'paras': len(blocks)})
out.sort(key=lambda s: (s['length'] != 'long', s['id']))
json.dump({'version': 1, 'stories': out}, open(os.path.join(DIR, 'index.json'), 'w'), indent=0)
print(f"{len(out)} stories, {sum(s['words'] for s in out):,} words, {sum(s['pages'] for s in out)} pages "
      f"({sum(1 for s in out if s['length']=='long')} long, {sum(1 for s in out if s['length']!='long')} short)")
for s in out: print(f"  {s['pages']:>3}p {s['words']:>6}w  {s['length']:<5} {s['title']}")
if problems: print('PROBLEMS:'); [print('  ' + p) for p in problems]; sys.exit(1 if '--strict' in sys.argv else 0)
