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
OPRIT = Polygon([(235849.7, 582156.9), (235858.8, 582138.5), (236001.2, 582209.1), (235992.1, 582227.4)])     # oostelijke oprit van de Sontbrug: het hoogtemodel van de grond heeft hier een gat, het oppervlaktemodel niet
# De Sontweg vanaf de Griffebrug, met de Sontbrug tot aan de overkant van het Winschoterdiep
SONTWEG = LineString([(234690, 581600), (234790, 581669), (234835, 581701), (234972, 581784), (235055, 581826), (235145, 581882), (235240, 581937), (235410, 582038), (235492, 582085),
                      (235529, 581990), (235863, 582148), (236064, 582245), (236120, 582290)]).buffer(38)
# Het kantoor van DUO aan de Kempkensberg met de tuin eromheen; het Sterrebos ernaast hoort er niet bij
DUO = Polygon([(234737, 580696), (234880, 580600), (234880, 580521), (234851, 580504), (234784, 580457), (234694, 580448), (234655, 580482), (234612, 580554), (234616, 580632), (234644, 580657), (234666, 580700), (234687, 580721)])
# De laan met de wandelkade tussen het station en de Kempkensberg
LAAN = Polygon([(234850, 580585), (234880, 580568), (235140, 580354), (235100, 580354), (235017, 580398), (234963, 580434), (234924, 580474), (234851, 580504)])
# Zover kun je lopen, ook verder van het ijs: van het station Europapark over de laan naar de tuin van DUO
TE_VOET = unary_union([PERRONS, LAAN, DUO]).buffer(-6)
EXTRA = unary_union([STATION, EUROBORG, EUROPAPARK, PERRONS, EUROPATOREN, SONTWEG, DUO, LAAN])                # stukken die er helemaal bij horen, ook verder van het ijs
# Afsluitingen van de zijtakken (RD). Sluisbrug en Plantsoenbrug zijn tevens de sluizen naar een ander peil.
CUT = [box(232000, 581900, 233045, 582120), box(232000, 581330, 233217, 581400), box(233230, 580000, 233340, 581110),
       # Eemskanaal: voorbij de kruising met het Winschoterdiep, de woonbotenhaven, en het Winschoterdiep ten zuiden van de Sontbrug
       box(235550, 582345, 237500, 583000), box(235815, 582200, 237500, 583000), box(235540, 580800, 237500, 581965),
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
