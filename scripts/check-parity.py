#!/usr/bin/env python3
"""Compare dist/ with the WordPress snapshot: SEO head, JSON-LD, text, links and images. Build with SPINY_NOW = time of the snapshot.
Usage: check-parity.py [--show N] [path ...]"""
import argparse, collections, gzip, html, json, pathlib, re, urllib.parse
from html.parser import HTMLParser
A = argparse.ArgumentParser(); A.add_argument('--snapshot', default='/home/kenny/ai/backups/spiny-wp-2026-12-23'); A.add_argument('--show', type=int, default=1); A.add_argument('paths', nargs='*'); a = A.parse_args()
ROOT = pathlib.Path(__file__).resolve().parents[1]; SNAP = pathlib.Path(a.snapshot); H = 'https://spiny.sk'
class Body(HTMLParser):
    def __init__(s): super().__init__(convert_charrefs=True); s.t = []; s.skip = 0
    def handle_starttag(s, tag, at):
        if tag in ('script', 'style'): s.skip = 1; return
        x = [tag]
        for k, v in sorted((k, v or '') for k, v in at):
            if k in ('data-do', 'data-cfemail', 'data-rsssl') or (k == 'class' and tag == 'body') or (k, v) == ('class', ''): continue
            if k in ('class', 'style'): v = ' '.join(v.split())
            if k == 'src' and '?ver=' in v: v = v.split('?')[0]
            if k in ('data-cfg', 'data-ziebr'): v = json.dumps(json.loads(v))
            if k == 'data-sp-miesto': v = re.sub(r'^stranka-automat-.*', 'stranka-automat', v)
            x.append(f'{k}={v}')
        s.t.append(' '.join(x))
    handle_startendtag = handle_starttag
    def handle_endtag(s, tag):
        if tag in ('script', 'style'): s.skip = 0
    def handle_data(s, d):
        d = ' '.join(d.split())
        if s.skip or not d: return
        if s.t and s.t[-1][0] == '"': s.t[-1] += ' ' + d
        else: s.t.append('"' + d)
def decf(h):
    dec = lambda x: ''.join(chr(int(x[i:i + 2], 16) ^ int(x[:2], 16)) for i in range(2, len(x), 2))
    h = re.sub(r'<(a|span) [^>]*__cf_email__"[^>]*data-cfemail="([0-9a-f]+)"[^>]*>.*?</\1>', lambda m: dec(m[2]), h, flags=re.S)
    return re.sub(r'/cdn-cgi/l/email-protection#([0-9a-f]+)', lambda m: 'mailto:' + dec(m[1]), h)
def norm(o):
    if isinstance(o, dict): return {k: norm(v) for k, v in sorted(o.items()) if k != 'potentialAction'}
    if isinstance(o, list): return [norm(x) for x in o]
    return ' '.join(html.unescape(html.unescape(o)).split()) if isinstance(o, str) else o
def head(h):
    x = h[:h.find('</head>')]; o = {'title': html.unescape(re.search('<title>(.*?)</title>', x, re.S)[1])}
    for k, v in re.findall(r'<meta (?:name|property)="([^"]+)" content="([^"]*)"', x):
        if k not in ('theme-color', 'viewport') and not k.startswith(('msapplication', 'apple')): o[k] = html.unescape(v)
    for r, u in re.findall(r'<link rel="(canonical|alternate" hreflang="[^"]+)" href="([^"]+)"', x): o[r] = u
    return o
ld = lambda h: sorted(json.dumps(norm(json.loads(m)), ensure_ascii=False) for m in re.findall(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', h, re.S))
bad = collections.Counter(); ex = collections.defaultdict(list); n = ok = 0; miss = []
for p, v in sorted(json.loads((SNAP / 'crawl.json').read_text()).items()):
    if v['s'] != 200 or (a.paths and p not in a.paths): continue
    g = ROOT / 'dist' / p.strip('/') / 'index.html'
    if not g.exists(): miss.append(p); continue
    f = SNAP / 'html' / (urllib.parse.quote(p, safe='') + '.html.gz'); w, d = decf(gzip.open(f).read().decode()), g.read_text(); e = []
    if p == '/feed/' or '<title>' not in w: continue
    n += 1; hw, hd = head(w), head(d)
    for k in sorted(hw.keys() | hd.keys()):
        if k == 'robots': hw[k], hd[k] = (set(q.get(k, '').split(', ')) - {'max-video-preview:-1'} for q in (hw, hd))
        if hw.get(k) != hd.get(k): e.append(('head ' + k, hw.get(k), hd.get(k)))
    lw, l2 = ld(w), ld(d)
    for x in lw:
        if x not in l2:
            y = min(l2, key=lambda z: abs(len(z) - len(x)), default=''); i = next((i for i, (q, r) in enumerate(zip(x, y)) if q != r), 0); e.append(('ld ' + re.search(r'"@type": "(\w+)', x)[1], x[max(0, i - 60):i + 120], y[max(0, i - 60):i + 120]))
    if len(lw) != len(l2): e.append(('ld count', len(lw), len(l2)))
    bw, bd = Body(), Body(); bw.feed(w[w.find('<body'):]); bd.feed(d[d.find('<body'):])
    i = next((i for i, (x, y) in enumerate(zip(bw.t, bd.t)) if x != y), None)
    if i is None and len(bw.t) != len(bd.t): i = min(len(bw.t), len(bd.t))
    if i is not None: e.append(('body', bw.t[max(0, i - 1):i + 2], bd.t[max(0, i - 1):i + 2]))
    if not e: ok += 1
    for k, x, y in e: bad[k] += 1; ex[k].append((p, x, y))
print(f'{n} pages, {ok} identical, missing: {miss}'); print(dict(bad))
for k, l in ex.items():
    for p, x, y in l[:a.show]: print(f'\n[{k}] {p} ({len(l)}x)\n  WP    {str(x)[:700]}\n  ASTRO {str(y)[:700]}')
