"""Maaiveld, oppervlakken, looppolygoon, bomen, lantaarns, boten/steigers, straatnamen, adressen, manifest. Draai na build_core.py."""
from area import *
import warnings, re, collections, datetime; warnings.filterwarnings('ignore')
from scipy import ndimage
CELL, TILE = 2, 200
unloc = lambda q: Polygon([(x + OX, OY - z) for x, z in q['outer']], [[(x + OX, OY - z) for x, z in h] for h in q.get('holes', [])]).buffer(0)
read = lambda n: json.loads((OUT / n).read_text())

def tiled(kind_geoms, **extra):
    out = []
    for kind, g in kind_geoms:
        x0, y0, x1, y1 = g.bounds
        for i in range(int((x0 - OX) // TILE), int((x1 - OX) // TILE) + 1):
            for j in range(int((OY - y1) // TILE), int((OY - y0) // TILE) + 1):
                c = g.intersection(box(OX + i * TILE, OY - (j + 1) * TILE, OX + (i + 1) * TILE, OY - j * TILE))
                for p in polys(c):
                    p = p.simplify(.06)
                    if p.area > .4 and p.geom_type == 'Polygon': out.append({**({'kind': kind} if kind else {}), 'tile': f'{i}_{j}', **pj(p)})
    return out

def main():
    i, inner, city = build_area(); dsm, dtm = raster('dsm'), raster('dtm')
    B = read('buildings.json'); foot = [unloc(b) for b in B]; tree = STRtree(foot)
    allb = unary_union(foot); br = read('bridges.json'); decks = unary_union([unloc(b) for b in br])
    outer = unary_union([f for f, b in zip(foot, B) if not f.intersects(inner) and not b.get('back')])
    ground = unary_union([inner, i.buffer(48), EXTRA, outer.buffer(4)]).buffer(6).buffer(-6)
    ground = Polygon(max(polys(ground), key=lambda g: g.area).exterior)
    # -- maaiveld
    x0, y1 = math.floor(ground.bounds[0] / 2) * 2 - 10, math.ceil(ground.bounds[3] / 2) * 2 + 10
    nx, nz = int((ground.bounds[2] + 10 - x0) // CELL) + 1, int((y1 - ground.bounds[1] + 10) // CELL) + 1
    wat = unary_union([g for g, _ in bgt('waterdeel')])
    a = dtm.copy(); a[~geometry_mask([wat.buffer(.8), decks.buffer(.5)], a.shape, T)] = np.nan
    op = ~geometry_mask([OPRIT], a.shape, T) & np.isnan(a); a[op] = dsm[op]
    # vast raster van rasterpunten: mediaan van 2x2 m rond elk punt
    g = np.full((nz, nx), np.nan, 'f4')
    for r in range(nz):
        for c in range(nx):
            rr, cc = int((BB[3] - (y1 - r * CELL)) * 2), int((x0 + c * CELL - BB[0]) * 2)
            w = a[max(rr - 2, 0):rr + 2, max(cc - 2, 0):cc + 2]; w = w[~np.isnan(w)]
            if len(w) > 2: g[r, c] = np.median(w)
    hole = np.isnan(g); ix = ndimage.distance_transform_edt(hole, return_distances=False, return_indices=True); f = g[tuple(ix)]
    s = ndimage.gaussian_filter(f, 2.0); f = np.where(hole, s, ndimage.gaussian_filter(f, .5)); 
    laag = ~geometry_mask([VERDIEPT], f.shape, from_origin(x0 - CELL / 2, y1 + CELL / 2, CELL, CELL)); f = np.where(laag, f, np.maximum(f, ICE_Y + .35))
    (OUT / 'terrain.bin').write_bytes(np.round(f * 100).astype('<i2').tobytes())
    (OUT / 'terrain.json').write_text(json.dumps({'x0': x0 - OX, 'z0': OY - y1, 'cell': CELL, 'nx': nx, 'nz': nz, 'unit': 'cm NAP', 'file': 'terrain.bin', 'low': [pj(VERDIEPT)['outer']]}))
    print('terrain', nx, nz, f.min(), f.max())
    H = lambda x, y: float(f[min(max(round((y1 - y) / CELL), 0), nz - 1), min(max(round((x - x0) / CELL), 0), nx - 1)])
    # -- oppervlakken
    far = unary_union([g_ for g_, p in bgt('waterdeel') if g_.area > 60 and p['type'] != 'greppel, droge sloot']).difference(DUO).intersection(ground).difference(i.buffer(.4)).buffer(-1).buffer(1)
    far = unary_union([q for q in polys(far) if q.area > 40])      # water voorbij de afsluitingen: wel te zien, niet te schaatsen
    land = ground.difference(i).difference(far); K = collections.defaultdict(list)
    fn = {'voetpad': 'pavement', 'voetpad op trap': 'pavement', 'fietspad': 'cycle', 'voetgangersgebied': 'square', 'spoorbaan': 'rail'}
    for g_, p in bgt('wegdeel'):
        if p['relatieve_hoogteligging'] >= 0: K[fn.get(p['functie'], 'road')].append(g_)
    for g_, p in bgt('ondersteunendwegdeel'): K['grass' if p['functie'] == 'berm' and 'groen' in str(p.get('fysiek_voorkomen')) else 'pavement'].append(g_)
    for g_, p in bgt('begroeidterreindeel'): K['grass'].append(g_)
    for g_, p in bgt('onbegroeidterreindeel'): K['square' if p['fysiek_voorkomen'] in ('open verharding', 'gesloten verharding') else 'yard'].append(g_)
    for g_, p in bgt('scheiding_vlak') + bgt('ondersteunendwaterdeel'):
        if p['type'] in ('kademuur', 'oever, slootkant'): K['quay'].append(g_)
    pv = unary_union(K['pavement']); sq = pv.buffer(-8).buffer(8.5).intersection(pv)    # brede stukken voetpad zijn pleinen
    K['square'].append(sq); K['pavement'] = [pv.difference(sq)]
    done, surf = i, [('ice-far', far)]
    for k in ['quay', 'rail', 'road', 'cycle', 'pavement', 'square', 'grass', 'yard']:
        u = unary_union([q for q in K[k] if q.intersects(land)]).intersection(land).difference(done)
        done = done.union(u.buffer(.01)); surf.append((k, u)); print(k, round(u.area))
    rest = land.difference(done).difference(allb).buffer(-.15).buffer(.15); surf.append(('yard', rest)); print('rest->yard', round(rest.area))
    S = tiled(surf); dump('surfaces.json', S)
    # -- looppolygoon: grond zonder gebouwen, met brugdekken; alleen wat vanaf de kade bereikbaar is
    reach = unary_union([inner, i.buffer(45), EXTRA]).intersection(ground)
    walk = unary_union([reach.difference(i).difference(far), decks]).difference(allb).buffer(-.3).buffer(.3)
    parts = [p for p in polys(walk) if p.area > 25]
    pub = unary_union([u for k, u in surf[1:7]])
    parts = [p for p in parts if p.intersection(pub).area > 15]
    dump('walkable.json', tiled([(None, unary_union(parts))])); print('loopvlak', round(sum(p.area for p in parts)), len(parts))
    # -- bomen, lantaarns
    hh = {'tot 6 m.': 5, '6 tot 9 m.': 7.5, '9 tot 12 m.': 10.5, '12 tot 15 m.': 13.5, '15 tot 18 m.': 16.5, '18 tot 24 m.': 21, '24 m. en hoger': 26, None: 9}
    tr, seen = [], []
    for x in features('bomen'):
        q = shape(x['geometry']); p = x['properties']
        if not land.contains(q) or any(foot[k].contains(q) for k in tree.query(q)): continue
        tr.append({**dict(zip('xz', loc([(q.x, q.y)])[0])), 'y': round(H(q.x, q.y), 2), 'h': hh[p['BOOMHOOGTE']], 'soort': p['BOOMSOORT']})
    dump('trees.json', tr)
    la = []
    for x in features('lichtmasten'):
        q = shape(x['geometry']); k = {'Lichtmast': 'mast', 'Wandverlichting': 'wall', 'Overspanningsverlichting': 'span'}.get(x['properties']['LICHTPUNT_SOORT'])
        if k and (land.contains(q) or decks.contains(q)):
            if k == 'mast' and any(foot[j].buffer(-.3).contains(q) for j in tree.query(q)): k = 'wall'
            la.append({**dict(zip('xz', loc([(q.x, q.y)])[0])), 'y': round(H(q.x, q.y), 2), 'kind': k})
    dump('lamps.json', la)
    # -- obstakels op het ijs
    ob = []
    for x in json.loads((RAW / 'bag_ligplaats.json').read_text()):
        g_ = shape(x['geometry']); p = x['properties']
        if p['status'] != 'Plaats aangewezen' or g_.intersection(i).area < .5 * g_.area: continue
        g_ = g_.intersection(i).buffer(-.2); v = sample(dsm, g_.buffer(-.8)) if not g_.is_empty else []
        v = v[v < 8] if len(v) else v
        for q in polys(g_)[:1]:
            ob.append({'kind': 'boat', 'id': p['identificatie'], 'name': f"{p['openbare_ruimte_naam']} {p['huisnummer']}", **pj(q), 'y0': ICE_Y, 'y1': round(max(float(np.percentile(v, 75)), ICE_Y + 1.4), 2) if len(v) > 8 else 3.1})
    for g_, p in bgt('kunstwerkdeel_vlak'):
        if p['type'] == 'steiger' and g_.intersects(i):
            v = sample(dsm, g_); 
            for q in polys(g_.intersection(i)):
                if q.area > 2: ob.append({'kind': 'pier', **pj(q), 'y0': ICE_Y, 'y1': round(float(np.percentile(v, 30)), 2) if len(v) else 1.2})
    for g_, p in bgt('overbruggingsdeel'):
        if p['type_overbruggingsdeel'] == 'pijler':
            for q in polys(g_.intersection(i)):
                if q.area > .5: ob.append({'kind': 'pillar', **pj(q), 'y0': ICE_Y, 'y1': 2.5})
    for o in ob: o.pop('holes', None)
    dump('obstacles.json', ob); print(collections.Counter(o['kind'] for o in ob))
    # -- straatnamen
    st = collections.defaultdict(list)
    near = ground.buffer(5)
    for x in json.loads(next(RAW.glob('*wegvakken.json')).read_text()):
        n = x['properties']['stt_naam']; g_ = shape(x['geometry'])
        if n and g_.intersects(near): st[n].append(g_.intersection(near))
    from shapely.ops import linemerge
    lines = []
    for n, gs in sorted(st.items()):
        u = unary_union(gs); m = linemerge(u) if u.geom_type != 'LineString' else u
        for l in getattr(m, 'geoms', [m]):
            if l.geom_type == 'LineString' and l.length > 3: lines.append({'name': n, 'line': loc(l.simplify(.3).coords)})
    for g_, p in bgt('openbareruimtelabel'):
        if p['openbareruimtetype'] == 'Water' and g_.distance(i) < 5:
            x, z = loc([(g_.x, g_.y)])[0]; lines.append({'name': p['openbareruimtenaam'], 'kind': 'water', 'line': [[x, z], [x, z]]})
    dump('streets.json', lines)
    # -- adressen: alleen geldige, gekoppeld aan het pand
    vb = {}
    for t in ('verblijfsobject', 'ligplaats'):
        for x in json.loads((RAW / f'bag_{t}.json').read_text()):
            if 'ingetrokken' not in x['properties']['status'] and 'Niet gerealiseerd' not in x['properties']['status']: vb[x['properties']['identificatie']] = shape(x['geometry']).representative_point()
    ad = collections.defaultdict(dict)
    for x in json.loads((RAW / 'bag_adres.json').read_text()):
        p = x['properties']; q = vb.get(p['adresseerbaar_object_identificatie'])
        if q is None or p['status'] != 'Naamgeving uitgegeven' or not ground.contains(q): continue
        k = next((int(j) for j in tree.query(q) if foot[j].covers(q)), -1)
        if k < 0 and p['adresseerbaar_object_type'] != 'Ligplaats': continue
        nr = f"{p['huisnummer']}{p['huisletter'] or ''}" + (f"-{p['toevoeging']}" if p['toevoeging'] else '')
        ad[p['openbare_ruimte_naam']][nr] = [nr, p['postcode'], *loc([(q.x, q.y)])[0], k]
    key = lambda r: (int(re.match(r'\d+', r[0]).group()), r[0])
    dump('addresses.json', {s: sorted(v.values(), key=key) for s, v in sorted(ad.items())}); print('adressen', sum(map(len, ad.values())))
    dump('ground.json', [pj(ground.simplify(.5))])
    b = ground.bounds; sizes = {q.name: q.stat().st_size for q in OUT.iterdir() if q.is_file() and q.name != 'manifest.json'}
    m = {'version': 1, 'built': datetime.date.today().isoformat(), 'crs': 'EPSG:28992', 'origin': [OX, OY], 'bounds': {'minX': round(b[0] - OX, 1), 'minZ': round(OY - b[3], 1), 'maxX': round(b[2] - OX, 1), 'maxZ': round(OY - b[1], 1)}, 'iceY': ICE_Y, 'walk': [pj(q) for q in polys(TE_VOET)],
         'files': {k.split('.')[0] if k != 'terrain.bin' else 'terrainBin': k for k in sizes}, 'tileSize': TILE, 'tiles': sorted(q.stem for q in (OUT / 'tiles').glob('*.glb')),
         'sources': [
            {'name': '3DBAG', 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/', 'credit': '© 3DBAG by tudelft3d and 3DGI', 'url': 'https://docs.3dbag.nl/en/copyright/', 'modified': True, 'required': True},
            {'name': 'Gemeente Groningen, open data', 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/', 'credit': 'Bomen en verlichting: Gemeente Groningen (CC BY 4.0), bewerkt', 'url': 'https://data.groningen.nl', 'modified': True, 'required': True},
            {'name': 'BGT, AHN, BAG (PDOK/Kadaster) en NWB (Rijkswaterstaat)', 'license': 'CC0 / publiek domein', 'credit': 'BGT, AHN, BAG en NWB via PDOK', 'url': 'https://www.pdok.nl', 'required': False}]}
    (OUT / 'manifest.json').write_text(json.dumps(m, indent=1, ensure_ascii=False)); print(m['bounds'])
main()
