#!/usr/bin/env python3
"""One-off conversion of the WordPress export + live snapshot into src/data, data/ and public/. Kept for reference.
Run again only before the cutover: it overwrites src/data/{pages,posts,casino,hry} and data/*.json."""
import gzip, html, json, os, re, shutil, subprocess, urllib.parse, zipfile
from pathlib import Path
R = Path(__file__).resolve().parents[1]; WS = R.parents[1]; B = WS / 'backups/spiny-wp-2026-12-23'; H = 'https://spiny.sk'
ex = json.loads((B / 'export.json').read_text())
snap = lambda p: gzip.open(B / 'html' / (urllib.parse.quote(p, safe='') + '.html.gz')).read().decode()
dump = lambda f, o, **k: (f.parent.mkdir(parents=True, exist_ok=True), f.write_text(json.dumps(o, ensure_ascii=False, indent=1, **k) + '\n'))
def ext(h):
    # Rank Math opened external links in a new tab
    def f(m):
        t = m[0]
        if 'target=' in t: return t
        t = re.sub(r'rel="(?![^"]*noopener)([^"]*)"', r'rel="\1 noopener"', t) if 'rel=' in t else t[:-1] + ' rel="noopener">'
        return t[:-1] + ' target="_blank">'
    return re.sub(r'<a\b[^>]*href="https?://(?!spiny\.sk)[^>]*>', f, h)
who = json.loads(os.environ['SPINY_PREVADZKOVATEL'])
def operator(s):
    for k, v in who.items(): s = s.replace(v, f'%%{k}%%')
    return s
images = {}
for m in ('page', 'post', 'casino', 'sp_hra'):
    for u in re.findall(r'<url>(.*?)</url>', (B / f'sm-{m}.xml').read_text(), re.S):
        images[re.search('<loc>(.*?)</loc>', u)[1].replace(H, '')] = [html.unescape(i).replace(H, '') for i in re.findall('<image:loc>(.*?)</image:loc>', u)]
KIND = {'page': 'pages', 'post': 'posts', 'casino': 'casino', 'sp_hra': 'hry'}
for d in KIND.values(): shutil.rmtree(R / 'src/data' / d, ignore_errors=True)
blob = []; styles = {}
for p in ex['posts']:
    if p['type'] not in KIND: continue
    path = p['url'].replace(H, ''); x = snap(path); hd = x[:x.find('</head>')]; blob.append(x)
    for i, s in re.findall(r'<style id="([^"]+)">(.*?)</style>', x, re.S): styles.setdefault(i, {}).setdefault(re.sub(r'/\*# sourceURL.*?\*/', '', s).strip(), path)
    mt = {k: html.unescape(v) for k, v in re.findall(r'<meta (?:name|property)="([^"]+)" content="([^"]*)"', hd)}
    ld = next((json.loads(l)['@graph'] for l in re.findall(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', hd, re.S) if '@graph' in l), [])
    h = [re.sub(r'<style\b[^>]*>.*?</style>', '', c, flags=re.S | re.I) if p['type'] == 'page' else c for c in p['html']]
    o = {'type': 'hra' if p['type'] == 'sp_hra' else p['type'], 'slug': p['slug'], 'path': path, 'title': p['title'],
         'seo_title': html.unescape(re.search('<title>(.*?)</title>', hd, re.S)[1]), 'description': mt.get('description', ''), 'date': p['date'], 'modified': p['modified']}
    if o['modified'] != o['date'] and 'og:updated_time' not in mt: o['modified'] = o['date']
    rd = [mt[f'twitter:data{i}'] for i in (1, 2) if mt.get(f'twitter:label{i}') == 'Čas na čítanie']
    if rd: o['read'] = rd[0]
    if 'noindex' in mt.get('robots', ''): o['noindex'] = True
    if 'article:section' in mt: o['section'] = mt['article:section']
    kw = next((g['keywords'] for g in ld if 'keywords' in g), None)
    if kw: o['keywords'] = kw
    if p['type'] == 'post': o['perex'] = p['perex']
    if p['type'] == 'page': o['layout'] = 'modern' if 'spiny-modern' in p['html'][0] else 'prose'
    if 'og:image' in mt: o['image'] = {'src': mt['og:image'].replace(H, ''), 'w': int(mt['og:image:width']), 'h': int(mt['og:image:height']), 'alt': mt.get('og:image:alt', ''), 'type': mt['og:image:type']}
    if path == '/': o['image'] = {'src': next(g['url'] for g in ld if g['@type'] == 'ImageObject').replace(H, ''), 'w': 135, 'h': 135, 'alt': '', 'type': 'image/webp'}; h = ['']
    if p.get('thumb'): o['thumb'] = p['thumb']
    if images.get(path): o['sitemap_images'] = images[path]
    if p['type'] == 'sp_hra':
        g = {k[4:]: v for k, v in p['meta'].items() if k.startswith('_sh_')}; g['poradie'] = int(g['poradie']); g['tagy'] = list(g['tagy'] or []); o['hra'] = g
    if p['type'] != 'sp_hra': h = [ext(c) for c in h]
    if len(h) > 1: o['intro'] = h[0]; h = h[1:]
    o['html'] = h[0].strip()
    o['html'] = operator(o['html'])
    dump(R / 'src/data' / KIND[p['type']] / f"{p['slug']}.json", o)
# --- live data -------------------------------------------------------------------------------------------
O = ex['opt']; num = lambda v: None if v in ('', None) else int(v)
FIELDS = ('hash', 'partner', 'suma', 'typ', 'nazov', 'druh', 'podmienky', 'hodnota_spinu', 'detaily', 'plati_do_text', 'plati_do_ts', 'plati_od_ts', 'opakovanie', 'stav', 'first_seen', 'last_seen', 'skoncila')
ak = []
for a in ex['akcie']:
    a = {k: a[k] for k in FIELDS}; a['detaily'] = a['detaily'] or {}
    for k in ('plati_do_ts', 'plati_od_ts', 'first_seen', 'last_seen', 'skoncila'): a[k] = num(a[k])
    ak.append(a)
dump(R / 'data/akcie.json', {'stav': O['sp_import_stav'], 'tyzden': O['sp_tyzden'], 'registracne': O['sp_registracne'], 'ostatne': [dict(a, detaily=a.get('detaily') or {}) for a in O['sp_ostatne']], 'akcie': ak})
lot = {k: {'archiv': [dict(z, extra=z['extra'] or {}) for z in v['archiv']]} for k, v in O['sp_loterie'].items()}
(R / 'data/loterie.json').write_text('{\n' + ',\n'.join(json.dumps(k) + ': {"archiv": [\n' + ',\n'.join(json.dumps(z, ensure_ascii=False) for z in v['archiv']) + '\n]}' for k, v in lot.items()) + '\n}\n')
pairs = lambda d: [[int(k), v] for k, v in d.items()]
dump(R / 'data/loterie-stat.json', {k: {'pocet': s['pocet'], 'od': s['od'], 'do': s['do'], 'frekv': pairs(s['frekv']), 'dlzka': pairs(s['dlzka'])} for k, s in O['sp_loterie_stat'].items()})
dump(R / 'src/data/affiliate.json', {p['slug']: p['url'] for p in ex['prli'] if p['link_status'] == 'enabled'})
# --- assets ----------------------------------------------------------------------------------------------
P = R / 'public/wp-content'; T = P / 'themes/spiny-child/assets'; src = WS / 'weby/spiny'
shutil.copytree(src / 'spiny-child/assets', T, dirs_exist_ok=True, ignore=shutil.ignore_patterns('src', 'build.sh', 'main.css', 'main.js', 'fonts.css', 'kredity.json'))
shutil.copytree(src / 'spiny-core/assets', P / 'plugins/spiny-core/assets', dirs_exist_ok=True)
S = R / 'src/styles'; S.mkdir(exist_ok=True)
for f in ('base', 'komponenty', 'povodne'): shutil.copy(src / f'spiny-child/assets/src/{f}.css', S / f'{f}.css')
shutil.copy(src / 'spiny-child/assets/fonts/fonts.css', S / 'fonts.css')
json.dump({k: list(v) for k, v in styles.items()}, open(B / 'styles.json', 'w'))
need = set(re.findall(r'/wp-content/uploads/[^"\'\s,)<>&?\\]+', '\n'.join(blob + [''.join(f'{i} ' for l in images.values() for i in l), (S / 'povodne.css').read_text()]))) | {'/wp-content/uploads/2024/12/cropped-logo-32x32.png'}
z = zipfile.ZipFile(B / 'wp-full.zip'); names = set(z.namelist()); miss = []; size = 0
for u in sorted(need) + [n[len('wp-content/'):] and '/' + n for n in names if n.startswith('wp-content/uploads/loterie-data/') and n.endswith('.csv')]:
    n = u.lstrip('/')
    if n not in names: miss.append(u); continue
    f = R / 'public' / n; f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(z.read(n)); size += f.stat().st_size
print('docs', {k: len(list((R / 'src/data' / k).glob('*.json'))) for k in KIND.values()}, 'uploads', len(need), f'{size >> 20} MB', 'missing', miss)
print('styles', {k: [len(s) for s in v] for k, v in styles.items()})
