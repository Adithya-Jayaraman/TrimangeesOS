#!/usr/bin/env python3
"""Finds things in the TrimangeesOS shell that can silently break each other:
  1. a shared helper (window.X = ...) set in more than one file, so the later file replaces the earlier one;
  2. an app id registered twice (Apps.register('id', ...)), unless the later one deliberately wraps the earlier one;
  3. a Settings key used with two different kinds of value in different files (true/false in one, an object in another).
Run before every release:  python3 tools/check-clashes.py   (exit code 1 = something to look at)"""
import re, glob, os, sys, collections
root = os.path.join(os.path.dirname(__file__), '..', 'system', 'shell', 'js')
files = sorted(glob.glob(os.path.join(root, '*.js')))
sets, regs, kinds = collections.defaultdict(list), collections.defaultdict(list), collections.defaultdict(set)
SAFE_SET = re.compile(r'window\.(\w+)\s*=\s*(window\.\1\s*\|\||Object\.assign\(\s*window\.\1)')
for f in files:
    s = open(f, encoding='utf8').read(); name = os.path.basename(f)
    for m in re.finditer(r'window\.([A-Z]\w+)\s*=(?!=)', s):
        line = s[m.start():s.find('\n', m.start())]
        if SAFE_SET.match(line): continue
        sets[m.group(1)].append(name)
    for m in re.finditer(r"Apps\.register\(\s*'([\w-]+)'", s):
        before = s[max(0, m.start() - 400):m.start()]
        regs[m.group(1)].append((name, bool(re.search(r"Apps\.get\(\s*'" + re.escape(m.group(1)) + r"'\)", before))))
    for m in re.finditer(r"Settings\.set\(\s*'(\w+)'\s*,\s*([^)]{0,40})", s):
        v = m.group(2).strip()
        kind = 'object' if v.startswith('{') else 'list' if v.startswith('[') else 'bool' if re.match(r'^(!|true|false|\w+\s*===|v\b|on\b)', v) else None
        if kind: kinds[m.group(1)].add((kind, name))
# 4. two Settings pages with the same id (the later one hides the earlier one)
pages = collections.defaultdict(list)
BUILTIN = ['system', 'personal', 'apps', 'accounts', 'time', 'network', 'storage', 'update', 'about']
for f in files:
    s = open(f, encoding='utf8').read(); name = os.path.basename(f)
    for m in re.finditer(r"TriSettingsPages(?:\s*=\s*window\.TriSettingsPages\s*\|\|\s*\[\])?\)?\.push\(\[\s*'([\w-]+)'", s): pages[m.group(1)].append(name)
    if name == 'apps-v14.js' or name == 'apps-v110.js':
        for m in re.finditer(r"^\s*\[\s*'([\w-]+)',\s*'[^']+',\s*I\.U\.", s, re.M): pages[m.group(1)].append(name)
for b in BUILTIN: pages[b].append('apps-system.js')
# deliberate replacements, checked by hand (every caller uses the newer one)
KNOWN = {'set:TriShare': '1.10 share sheet replaces 1.5 (callers pass one object)', 'app:terminal': 'real Linux terminal replaces the old one (old one is TriShell)', 'app:snip': '2.6.5 Snipping Tool replaces the 1.x Snip'}
problems = []
for k, fs in sets.items():
    if len(set(fs)) > 1 and 'set:' + k not in KNOWN: problems.append(f'window.{k} is set in {", ".join(sorted(set(fs)))} — the later one replaces the earlier one. Use Object.assign(window.{k} || {{}}, ...) or a new name.')
for k, rs in regs.items():
    later = [r for r in rs[1:] if not r[1]]
    if later and 'app:' + k not in KNOWN: problems.append(f"app '{k}' is registered in {', '.join(r[0] for r in rs)} — the later one replaces the earlier one without wrapping it.")
for k, ks in kinds.items():
    t = {x[0] for x in ks}
    if len(t) > 1 and not (t <= {'bool'}): problems.append(f"Settings '{k}' holds different kinds of value: " + ', '.join(f'{a} in {b}' for a, b in sorted(ks)))
for k, fs in pages.items():
    if len(fs) > 1: problems.append(f"Settings page id '{k}' is used in {', '.join(fs)} — only one of them can be opened.")
for p in problems: print('⚠ ' + p)
print(f'checked {len(files)} files: {len(problems)} thing(s) to look at')
sys.exit(1 if problems else 0)
