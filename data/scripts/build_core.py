"""water, bruggen, gebouwen (voetafdruk + 3D-tegels)."""
from area import *
import warnings; warnings.filterwarnings('ignore')
import mapbox_earcut, re, struct, sys
BRUGGEN = json.loads((Path(__file__).parent / 'bruggen.json').read_text())   # [naam, RD x, RD y]
# Vrije hoogte is een spelkeuze, geen meting: bij KLUNEN ga je eromheen, onder BUKKEN duik je, de rest is ruim.
KLUNEN = {'Eelderbrug', 'Maagdenbrug', 'St. Jansbrug', 'Museumbrug', 'Griffebrug'}
BUKKEN = {'Abrug', 'Bontebrug', 'Visserbrug', 'Plantsoenbrug', 'Kattenbrug', 'Poelebrug', 'Steentilbrug', 'Brug bij de zuidelijke ringweg',
          'Voetbrug Oude Winschoterdiep', 'Boumabrug', 'Van Julsinghabrug', 'Brug Verlengde Winschoterdiep', 'Brug Nanningapad'}
# Het echte dek ligt te laag om onderdoor te bukken en op de kade is geen plek om te klunen (woonboten): in het spel ligt het hoger.
OPGETILD = {'Van Julsinghabrug': 2.45}
LANGS = {'Sontbrug'}            # hier is de as de lange kant van het dek, niet de kortste oversteek
DEK = {'Sontbrug': 6.25}      # hoogte van het vlakke deel boven de vaargeul; de lange aanbrug loopt daar vanaf 1,7 m naartoe
TILE = 200

def bridges(i, dsm):
    parts = [(g, p) for g, p in bgt('overbruggingsdeel') if p['type_overbruggingsdeel'] != 'pijler' and p['relatieve_hoogteligging'] >= 1]
    out = []
    reach = i.buffer(5); water = unary_union([g for g, _ in bgt('waterdeel')])
    for name, x, y in BRUGGEN:
        q = Point(x, y)
        if q.distance(i) > 8: continue
        near = [g for g, _ in parts if g.distance(q) < 8 and g.intersects(reach)]
        if name == 'H.N. Werkmanbrug': near = [g for g, _ in parts if g.intersects(box(233725, 581205, 233748, 581312)) and g.area < 1000]
        if name == 'Sontbrug': near = [g for g, _ in parts if g.area > 400 and g.intersects(LineString([(235600, 582040), (235840, 582140)]).buffer(6))]
        src = 'bgt'
        if near: deck = unary_union(near).buffer(.2).buffer(-.2)
        else:                                               # dek ontbreekt in BGT: uit de DSM halen
            src = 'ahn'; m = i.buffer(3).intersection(q.buffer(14))
            xs = []
            for x in np.arange(q.x - 14, q.x + 14, .5):
                for y in np.arange(q.y - 14, q.y + 14, .5):
                    v = dsm[int((BB[3] - y) * 2), int((x - BB[0]) * 2)]
                    if 2.5 < v < 3.6 and m.contains(Point(x, y)): xs.append(Point(x, y).buffer(.36, cap_style=3))
            deck = max(polys(unary_union(xs).buffer(-1).buffer(1)), key=lambda g: g.area).minimum_rotated_rectangle
        # as: richting waarin het dek het water oversteekt
        r = list(deck.minimum_rotated_rectangle.exterior.coords)[:4]
        c = deck.centroid; best = None
        for a, b in ((r[0], r[1]), (r[1], r[2])):
            u = np.array(b) - a; L = np.hypot(*u); u /= L
            cross = LineString([(c.x - u[0] * 80, c.y - u[1] * 80), (c.x + u[0] * 80, c.y + u[1] * 80)]).intersection(water)
            seg = min(getattr(cross, 'geoms', [cross]), key=lambda s: s.distance(c)) if not cross.is_empty else None
            s = seg.length if seg is not None else 999
            if name in LANGS: s = -L                          # een lange brug die schuin langs de haven loopt: de as is de lange kant
            if best is None or s < best[0]: best = (s, u, L)
        _, u, L = best
        n = np.array([-u[1], u[0]]); w = np.ptp([np.dot(n, k) for k in r])
        a, b = (c.x - u[0] * L / 2, c.y - u[1] * L / 2), (c.x + u[0] * L / 2, c.y + u[1] * L / 2)
        v = sample(dsm, deck.buffer(-.5)); deckY = OPGETILD.get(name) or DEK.get(name) or float(np.percentile(v, 40))
        ends = []                                            # hoogte van de weg bij de landhoofden
        for e, s in ((a, -1), (b, 1)):
            z = sample(dsm, Point(e[0] + s * u[0] * 3, e[1] + s * u[1] * 3).buffer(1.5)); ends.append(round(float(np.percentile(z, 30)), 2) if len(z) else round(deckY, 2))
        under = ICE_Y + 1.0 if name in KLUNEN else ICE_Y + 1.65 if name in BUKKEN else deckY - (.6 if name == 'Sluisbrug' else 1.0)
        under = round(min(under, deckY - .25), 2)
        for k, d in enumerate(sorted(polys(deck), key=lambda g: -g.area)[:1]):
            out.append({'id': re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-'), 'name': name, **pj(d.simplify(.05)), 'deckY': round(deckY, 2),
                        'clearanceY': under, 'axis': loc([a, b]), 'width': round(float(w), 2), 'endsY': ends,
                        'headroom': round(under - ICE_Y, 2), 'clearanceSource': 'spel', 'deckSource': 'spel' if name in OPGETILD else src})
            print(name, out[-1]['deckY'], out[-1]['headroom'], round(L, 1), out[-1]['width'], ends)
    dump('bridges.json', out)

def load3d():
    """BAG-id -> (attributen, lod0, [(ring-lijst, soort)])"""
    B = {}
    for f in sorted((RAW / 'cj').glob('*')):
        d = json.loads(f.read_bytes()); V = np.array(d['vertices'], 'f8'); CO = d['CityObjects']
        t = d.get('transform')
        if t: V = V * t['scale'] + t['translate']
        for k, c in CO.items():
            if c['type'] != 'Building': continue
            x0, y0, _, x1, y1, _ = c['geographicalExtent']
            if x1 < BB[0] or x0 > BB[2] or y1 < BB[1] or y0 > BB[3]: continue
            fs = []
            for ch in [k] + c.get('children', []):
                for g in CO[ch].get('geometry', []):
                    if g['lod'] != '2.2': continue
                    sh = g['boundaries'] if g['type'] == 'Solid' else [g['boundaries']]
                    sv = g['semantics']['values'] if g['type'] == 'Solid' else [g['semantics']['values']]
                    for s, vals in zip(sh, sv):
                        for face, m in zip(s, vals): fs.append(([V[r] for r in face], g['semantics']['surfaces'][m]['type']))
            a = c['attributes']
            B[k.split('.')[-1]] = (a, fs)
        del d
    return B

def tri(rings):
    """Trianguleert een vlak (met gaten) in zijn eigen vlak; geeft punten, indices, normaal."""
    o = rings[0]; n = np.zeros(3)
    q = np.roll(o, -1, 0); n = np.cross(o - o[0], q - o[0]).sum(0); L = np.linalg.norm(n)
    if L < 1e-3: return None
    n /= L; P = np.vstack(rings)
    k = int(np.argmax(np.abs(n))); ax = [(1, 2), (2, 0), (0, 1)][k]; uv = P[:, ax] * 1.0
    if n[k] < 0: uv = uv[:, ::-1]
    idx = mapbox_earcut.triangulate_float64(uv, np.cumsum([len(r) for r in rings]).astype('u4')).reshape(-1, 3)
    t = P[idx]; f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) @ n
    idx[f < 0] = idx[f < 0][:, ::-1]
    return P, idx, n

def glb(path, pos, nrm, bid, srf, ind):
    pos = np.asarray(pos, '<f4'); n8 = np.zeros((len(nrm), 4), 'i1'); n8[:, :3] = np.round(np.asarray(nrm) * 127)
    ind = np.asarray(ind, '<u4' if len(pos) > 65535 else '<u2')
    bufs = [pos.tobytes(), n8.tobytes(), np.asarray(bid, '<f4').tobytes(), np.asarray(srf, '<f4').tobytes(), ind.tobytes()]
    bv, off = [], 0
    for k, b in enumerate(bufs):
        bv.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(b), 'target': 34963 if k == 4 else 34962, **({'byteStride': 4} if k == 1 else {})}); off += len(b) + (-len(b)) % 4
    n = len(pos); acc = lambda v, ct, ty, c=n, **e: {'bufferView': v, 'componentType': ct, 'type': ty, 'count': c, **e}
    j = {'asset': {'version': '2.0', 'copyright': '© 3DBAG by tudelft3d and 3DGI, CC BY 4.0, bewerkt'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
         'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': path.stem}],
         'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, '_BUILDING': 2, '_SURFACE': 3}, 'indices': 4, 'mode': 4}]}],
         'accessors': [acc(0, 5126, 'VEC3', min=pos.min(0).tolist(), max=pos.max(0).tolist()), acc(1, 5120, 'VEC3', normalized=True), acc(2, 5126, 'SCALAR'), acc(3, 5126, 'SCALAR'), acc(4, 5125 if ind.dtype.itemsize == 4 else 5123, 'SCALAR', len(ind))],
         'bufferViews': bv, 'buffers': [{'byteLength': off}]}
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    body = b''.join(b + b'\0' * (-len(b) % 4) for b in bufs)
    path.write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(body)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(body), b'BIN\0') + body)

def main():
    i, inner, city = build_area(); dsm, dtm = raster('dsm'), raster('dtm')
    dump('water.json', [{'id': 'diepenring', 'name': 'Diepenring', **pj(i)}])
    bridges(i, dsm)
    B = load3d()
    foot, ids, pr = [], [], []
    for x in json.loads((RAW / 'bag_pand.json').read_text()):
        p = x['properties']; g = shape(x['geometry'])
        if not (p['status'].startswith('Pand in gebruik') or p['status'] in ('Verbouwing pand', 'Sloopvergunning verleend')): continue
        if not g.is_valid: g = max(polys(make_valid(g)), key=lambda q: q.area)
        foot.append(g); ids.append(p['identificatie']); pr.append(p)
    keep = set(outer_row(i, inner, foot))
    for k, g in enumerate(foot):
        if g.intersects(inner) or (g.intersects(EXTRA) and g.area > 25): keep.add(k)
    # Wat net achter de eerste rij staat zie je tussen de huizen door. Je kunt er niet komen.
    voor = unary_union([unary_union([inner, i.buffer(48), EXTRA]).buffer(45), unary_union([foot[k] for k in keep]).buffer(25)]); achter = {int(k) for k in STRtree(foot).query(voor, 'intersects') if k not in keep and foot[k].area > 25}; keep |= achter
    print('achter de eerste rij:', len(achter))
    out, tiles, miss, under = [], {}, [], []
    for k in sorted(keep, key=lambda k: ids[k]):
        g = foot[k].simplify(.03); a, fs = B.get(ids[k], (None, []))
        gz = (a or {}).get('b3_h_maaiveld'); c = g.representative_point()
        if gz is None:
            z = sample(dtm, g.buffer(4)); gz = float(np.percentile(z, 30)) if len(z) else 2.
        src = '3dbag'
        if not fs:                                            # geen 3D-model: blokje uit BAG-omtrek + DSM
            z = sample(dsm, g.buffer(-.5)); h = float(np.percentile(z, 60)) if len(z) else gz + 4
            over = sum(g.intersection(foot[j]).area for j in keep if j != k and foot[j].intersects(g)) / g.area
            open_ = len(sample(dtm, g)) / 4 / g.area           # maaiveld zichtbaar binnen de omtrek
            if h < gz + 2 or over > .3 or open_ > .25: under.append(ids[k]); continue     # ondergronds (parkeergarages, kelders)
            miss.append(ids[k]); src = 'extrusie'
            from shapely.geometry.polygon import orient
            o = orient(g)
            rs = [np.array(r.coords[:-1]) for r in [o.exterior, *o.interiors]]
            fs = [([np.c_[r, np.full(len(r), h)] for r in rs], 'RoofSurface')]
            for r in rs:
                for q in range(len(r)):
                    s, e = r[q], r[(q + 1) % len(r)]; fs.append(([np.array([[*s, gz], [*e, gz], [*e, h], [*s, h]])], 'WallSurface'))
        idx = len(out); tx, ty = int((c.x - OX) // TILE), int((OY - c.y) // TILE); tn = f'{tx}_{ty}'
        t = tiles.setdefault(tn, dict(p=[], n=[], b=[], s=[], i=[], c=0)); roof = []
        for rings, kind in fs:
            if kind == 'GroundSurface': continue
            r = tri([np.asarray(q, 'f8') for q in rings])
            if r is None: continue
            P, ix, nn = r; s = 0. if kind == 'RoofSurface' else 1.
            if s == 0: roof += P[:, 2].tolist()
            t['p'].append(np.c_[P[:, 0] - OX, P[:, 2], OY - P[:, 1]]); t['n'].append(np.tile([nn[0], nn[2], -nn[1]], (len(P), 1)))
            t['b'].append(np.full(len(P), idx)); t['s'].append(np.full(len(P), s)); t['i'].append(ix.reshape(-1) + t['c']); t['c'] += len(P)
        z = np.array(roof) if roof else np.array([gz + 3])
        out.append({'id': ids[k], **pj(g), 'ground': round(gz, 2), 'eave': round(float(np.percentile(z, 10)), 2), 'top': round(float(z.max()), 2), 'tile': tn, 'year': pr[k]['bouwjaar'], 'use': pr[k]['gebruiksdoel'], **({'src': src} if src != '3dbag' else {}), **({'back': 1} if k in achter else {})})
    dump('buildings.json', out); print('zonder 3D-model:', len(miss), 'ondergronds weggelaten:', len(under))
    td = OUT / 'tiles'; td.mkdir(exist_ok=True); [f.unlink() for f in td.glob('*.glb')]
    nt = 0
    for tn, t in tiles.items():
        glb(td / f'{tn}.glb', *(np.concatenate(t[q]) for q in 'pnbsi')); nt += sum(map(len, t['i'])) // 3
    print('tegels', len(tiles), 'driehoeken', nt, sum(f.stat().st_size for f in td.glob('*.glb')) // 1024, 'kB')
if __name__ == '__main__': main()
