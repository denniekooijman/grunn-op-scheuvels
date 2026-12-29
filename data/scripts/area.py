"""Speelgebied: diepenring + binnenstad + eerste rij bebouwing langs de buitenkant + stationsfront + het Winschoterdiep tot de Euroborg."""
from common import *
from shapely.strtree import STRtree
ICE_Y = .53      # streefpeil Eemskanaalboezem (NAP +0,53 m)
STATION = box(233440, 581090, 233860, 581240)
EUROBORG = box(235325, 580480, 235625, 580840)
# Om het stadion heen: het Europapark tussen het diep en de snelweg, het station met zijn perrons, en de hoek met de Europatoren
EUROPAPARK = Polygon([(235055, 581020), (235150, 581075), (235240, 581128), (235275, 581128), (235465, 580940), (235487, 580900), (235400, 580830),
                      (235330, 580830), (235330, 580635), (235270, 580635), (235130, 580780), (235100, 580900)])
PERRONS = Polygon([(234880, 580622), (234950, 580632), (235000, 580642), (235030, 580672), (235100, 580692), (235190, 580622), (235290, 580512), (235330, 580420),
                   (235260, 580352), (235140, 580354), (234862, 580578)])
EUROPATOREN = Polygon([(234980, 581105), (235045, 581138), (235180, 581222), (235190, 581262), (235055, 581262), (234980, 581180)])
VERDIEPT = Polygon([(235044, 580551), (235203, 580427), (235130, 580334), (234971, 580459)])   # paden naar de onderdoorgang van station Europapark: daar ligt de grond echt lager dan het ijs
EXTRA = unary_union([STATION, EUROBORG, EUROPAPARK, PERRONS, EUROPATOREN])                # stukken die er helemaal bij horen, ook verder van het ijs
# Afsluitingen van de zijtakken (RD). Sluisbrug en Plantsoenbrug zijn tevens de sluizen naar een ander peil.
CUT = [box(232000, 581900, 233045, 582120), box(232000, 581330, 233217, 581400), box(233230, 580000, 233340, 581110),
       box(234640, 581640, 237500, 582400),                 # Eemskanaal
       # Oude Winschoterdiep: twee zijtakken met lage bruggetjes, en het einde voorbij het stadion
       box(234850, 580760, 234988, 580840), box(234930, 580560, 235085, 580680), box(235605, 579500, 237500, 580800)]

def ice():
    w = unary_union([g for g, p in bgt('waterdeel') if g.area > 60 and p['type'] != 'greppel, droge sloot']).buffer(.3, join_style=2).buffer(-.3, join_style=2)
    w = w.difference(unary_union(CUT))
    p = max(polys(w), key=lambda g: g.area)
    return p.simplify(.05)

def build_area():
    i = ice()
    inner = Polygon(i.exterior)                               # ijs + eilanden (museum)
    holes = [Polygon(h) for h in i.interiors]
    city = max(holes, key=lambda h: h.area)                  # de binnenstad zelf
    return i, inner, city

def outer_row(i, inner, cand):
    """Panden buiten de ring die vrij zicht op het ijs hebben, hooguit 60 m ervandaan."""
    tree = STRtree(cand); keep = []
    for k, g in enumerate(cand):
        if g.intersects(inner): continue
        d = g.distance(i)
        if d > 60 or g.area < 9: continue
        c = g.simplify(1).exterior
        ok = False
        for f in np.linspace(0, 1, 24, endpoint=False):
            a = c.interpolate(f, normalized=True)
            if a.distance(i) > d + 6: continue
            b = i.exterior.interpolate(i.exterior.project(a))
            l = LineString([a, b])
            if not any(cand[j].intersection(l).length > .5 for j in tree.query(l) if j != k): ok = True; break
        if ok: keep.append(k)
    return keep
