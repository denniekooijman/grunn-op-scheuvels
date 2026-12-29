import json, glob, math
from pathlib import Path
import numpy as np, rasterio
from rasterio.features import geometry_mask
from rasterio.transform import from_origin
from shapely.geometry import shape, Polygon, MultiPolygon, box, Point, LineString
from shapely.ops import unary_union
from shapely import make_valid
ROOT = Path(__file__).resolve().parents[2]
RAW, OUT = ROOT / 'raw', ROOT / 'data' / 'out'
OX, OY = 233500, 581800
BB = (232400, 580200, 236200, 582900)
T = from_origin(BB[0], BB[3], .5, .5)
ROWS, COLS = (BB[3] - BB[1]) * 2, (BB[2] - BB[0]) * 2      # halve meters

def bgt(name):
    """Alleen actuele objecten: de OGC API levert ook de historie."""
    out = []
    for x in json.loads((RAW / f'bgt_{name}.json').read_text()):
        p = x['properties']
        if p.get('eind_registratie') is None and p.get('termination_date') is None and p.get('status') == 'bestaand':
            g = shape(x['geometry'])
            out.append((g if g.is_valid else make_valid(g), p))
    return out

def features(name): return json.loads((RAW / f'{name}.json').read_text())['features']

def raster(kind):
    a = np.full((ROWS, COLS), np.nan, 'f4')
    for f in sorted(RAW.glob(f'{kind}_??.tif')):
        with rasterio.open(f) as s:
            v = s.read(1); c, r = s.bounds.left, s.bounds.top
            i, j = round((BB[3] - r) * 2), round((c - BB[0]) * 2)
            v[np.abs(v) > 500] = np.nan
            h, w = min(v.shape[0], ROWS - i), min(v.shape[1], COLS - j)
            a[i:i + h, j:j + w] = v[:h, :w]
    return a

def sample(a, geom):
    """Rasterwaarden binnen een vlak. Alleen het stukje raster eromheen, anders kost elk vlak de hele kaart."""
    x0, y0, x1, y1 = geom.bounds
    i, j = max(int((BB[3] - y1) * 2) - 1, 0), max(int((x0 - BB[0]) * 2) - 1, 0)
    w = a[i:int((BB[3] - y0) * 2) + 2, j:int((x1 - BB[0]) * 2) + 2]
    if not w.size: return w.ravel()
    v = w[~geometry_mask([geom], w.shape, from_origin(BB[0] + j / 2, BB[3] - i / 2, .5, .5), all_touched=False)]
    return v[~np.isnan(v)]

def polys(g):
    if g.is_empty: return []
    return [p for p in getattr(g, 'geoms', [g]) for p in ([p] if p.geom_type == 'Polygon' else polys(p) if hasattr(p, 'geoms') else [])]

def loc(c): return [[round(x - OX, 2), round(OY - y, 2)] for x, y, *_ in c]
def ring(r): return loc(list(r.coords)[:-1])
def pj(p): return {'outer': ring(p.exterior), 'holes': [ring(h) for h in p.interiors if Polygon(h).area > .3]}
def dump(name, d):
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / name).write_text(json.dumps(d, separators=(',', ':'), ensure_ascii=False)); print(name, len(d), (OUT / name).stat().st_size // 1024, 'kB', flush=True)
