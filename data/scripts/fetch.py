"""Haalt alle brondata op naar raw/. Bestaande bestanden worden overgeslagen."""
import json, gzip, sys, time
from pathlib import Path
import requests, pyogrio
from pyproj import Transformer
RAW = Path(__file__).resolve().parents[2] / 'raw'
BB = (232400, 580200, 236200, 582900)          # RD, ruim om het spelgebied
S = requests.Session(); S.headers['User-Agent'] = 'open-data-fetch/1.0'

def get(url, **kw):
    for i in range(5):
        try:
            r = S.get(url, timeout=180, **kw)
            if r.status_code < 500 and r.status_code != 429:
                r.raise_for_status(); return r
        except requests.ConnectionError: pass
        time.sleep(2 ** i)
    raise RuntimeError(url)

def ogc(base, coll, extra=''):
    out = RAW / f"{base.split('/')[-3]}_{coll}.json"
    if out.exists(): return
    crs = 'http://www.opengis.net/def/crs/EPSG/0/28992'
    url = f"{base}/collections/{coll}/items?f=json&limit=1000&bbox={','.join(map(str, BB))}&bbox-crs={crs}&crs={crs}{extra}"
    feats = []
    while url:
        d = get(url).json(); feats += d['features']
        url = next((l['href'] for l in d['links'] if l['rel'] == 'next'), None)
    out.write_text(json.dumps(feats)); print(coll, len(feats), flush=True)

def main():
    RAW.mkdir(exist_ok=True)
    bgt = 'https://api.pdok.nl/lv/bgt/ogc/v1'
    for c in ['waterdeel', 'ondersteunendwaterdeel', 'wegdeel', 'ondersteunendwegdeel', 'begroeidterreindeel',
              'onbegroeidterreindeel', 'overbruggingsdeel', 'kunstwerkdeel_vlak', 'kunstwerkdeel_lijn', 'pand',
              'overigbouwwerk', 'scheiding_vlak', 'scheiding_lijn', 'spoor', 'paal', 'mast', 'vegetatieobject_punt',
              'straatmeubilair', 'openbareruimtelabel', 'waterinrichtingselement_vlak', 'waterinrichtingselement_lijn',
              'ongeclassificeerdobject', 'tunneldeel']:
        try: ogc(bgt, c)
        except requests.HTTPError as e: print('overgeslagen', c, e)
    ogc('https://api.pdok.nl/rws/nationaal-wegenbestand-wegen/ogc/v1', 'wegvakken')
    bag = 'https://api.pdok.nl/kadaster/bag/ogc/v2'
    for c in ['adres', 'verblijfsobject', 'pand', 'ligplaats', 'standplaats', 'openbare_ruimte']:
        try: ogc(bag, c)
        except requests.HTTPError as e: print('overgeslagen', c, e)
    for k in ('dtm', 'dsm'):                     # WCS geeft hooguit 4000 px per as: negen stukken
        for i, (x0, x1) in enumerate([(232400, 233600), (233600, 234900), (234900, 235900), (235900, 236200)]):
            for j, (y0, y1) in enumerate([(580200, 581000), (581000, 581800), (581800, 582900)]):
                p = RAW / f'{k}_{i}{j}.tif'
                if p.exists(): continue
                r = get('https://service.pdok.nl/rws/ahn/wcs/v1_0?service=WCS&version=2.0.1&request=GetCoverage'
                        f'&coverageId={k}_05m&format=image/tiff&subset=x({x0},{x1})&subset=y({y0},{y1})')
                assert 'tiff' in r.headers.get('content-type', ''), r.text[:300]
                p.write_bytes(r.content); print(p.name, len(r.content), flush=True)
    for name, layer in [('bomen', 'Bomen gemeente Groningen'), ('lichtmasten', 'Lichtmasten gemeente Groningen')]:
        p = RAW / f'{name}.json'
        if p.exists(): continue
        r = get('https://maps.groningen.nl/geoserver/geo-data/ows', params=dict(service='WFS', version='1.0.0', request='GetFeature',
            typeName='geo-data:' + layer, outputFormat='application/json', srsName='EPSG:28992',
            bbox=','.join(map(str, BB)) + ',EPSG:28992'))
        p.write_bytes(r.content); print(name, len(r.json()['features']))
    idx = RAW / 'tile_index.fgb'
    if not idx.exists(): idx.write_bytes(get('https://data.3dbag.nl/latest/tile_index.fgb').content)
    meta, _, geom, fields = pyogrio.raw.read(idx, bbox=BB)
    cols = list(meta['fields']); print(cols, len(geom))
    col = next(i for i, c in enumerate(cols) if 'cj' in c and 'download' in c)
    for u in fields[col]:
        q = RAW / 'cj' / u.split('/')[-1]; q.parent.mkdir(exist_ok=True)
        if not q.exists(): q.write_bytes(get(u).content); print(q.name, q.stat().st_size, flush=True)
main()
