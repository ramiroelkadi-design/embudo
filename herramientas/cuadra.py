"""Arma cuadra.json: qué hay cerca de cada propiedad. Usa solo datos públicos, no necesita claves.
   - Estaciones, plazas, colegios, supermercados, hospitales y shoppings: OpenStreetMap (© colaboradores de OpenStreetMap, licencia ODbL), de la Ciudad y zona norte.
   - Ruido de día y de noche, y obras iniciadas: Buenos Aires Data (licencia CC-BY 2.5 AR), solo de la Ciudad.
   La página (80_cuadra.js) lo baja recién cuando alguien abre «La cuadra».
     e, p, c, s, h, m: [lat*1e5, lng*1e5, nombre, más]     r: una grilla de ruido     o: obras de los últimos dos años"""
import csv, datetime, io, json, math, sys, time, urllib.parse, urllib.request
CAJA = (-34.72, -58.95, -34.33, -58.33)   # sur, oeste, norte, este
UA = {'User-Agent': 'JuntosGestion/1.0 (+https://ramiroelkadi-design.github.io/embudo/)'}
def baja(u, datos=None, t=300):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, data=datos, headers=UA), timeout=t).read()
        except Exception as e: print('  reintento', u[:80], str(e)[:120]); time.sleep(20 * (i + 1))
    return None
def over(q):
    for s in ('https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'):
        b = baja(s, urllib.parse.urlencode({'data': q}).encode(), 400)
        if b:
            try: return json.loads(b)['elements']
            except Exception as e: print('  no se entiende', s, str(e)[:80], b[:120])
    return []
def punto(x):
    c = x.get('center') or x; return (c['lat'], c['lon']) if 'lat' in c else None
def metros(a, b): R = math.pi / 180; return 6371000 * 2 * math.asin(math.sqrt(math.sin((b[0]-a[0])*R/2)**2 + math.cos(a[0]*R)*math.cos(b[0]*R)*math.sin((b[1]-a[1])*R/2)**2))
def ent(p): return [round(p[0] * 1e5), round(p[1] * 1e5)]
def juntos(L, m):   # el mismo lugar cargado dos veces
    S = []
    for p, n, x in L:
        if not any(n.lower() == n2.lower() and metros(p, p2) < m for p2, n2, _ in S): S.append((p, n, x))
    return S
def osm():
    b = '(%s,%s,%s,%s)' % CAJA; D = {}
    def trae(k, q, arma, m=250):
        L = []
        for x in over('[out:json][timeout:300];(' + q.replace('@', b) + ');out center bb tags;'):
            p = punto(x); t = x.get('tags') or {}
            if p:
                y = arma(t, x)
                if y: L.append((p, y[0], y[1:]))
        L = juntos(L, m); D[k] = sorted([ent(p) + [n] + list(x) for p, n, x in L]); print(k, len(D[k]), D[k][:3])
    def est(t, x):
        if not t.get('name') or any(t.get(z) for z in ('disused', 'abandoned', 'proposed', 'construction')): return None
        su = t.get('station') == 'subway' or t.get('subway') == 'yes'; return (t['name'].replace('Estación ', ''), 's' if su else 't', (t.get('line') or t.get('ref') or t.get('network') or '')[:40])
    def parque(t, x):
        if not t.get('name'): return None
        bb = x.get('bounds'); a = metros((bb['minlat'], bb['minlon']), (bb['maxlat'], bb['minlon'])) * metros((bb['minlat'], bb['minlon']), (bb['minlat'], bb['maxlon'])) if bb else 0
        return (t['name'][:50], round(a / 1000)) if a > 3000 else None
    def nom(t, x): return (t['name'][:50],) if t.get('name') else None
    trae('e', 'node["railway"~"^(station|halt)$"]@;', est, 400); trae('p', 'way["leisure"="park"]@;relation["leisure"="park"]@;', parque); trae('h', 'nwr["amenity"="hospital"]["name"]@;', nom); trae('m', 'nwr["shop"="mall"]["name"]@;', nom)
    trae('s', 'nwr["shop"="supermarket"]["name"]@;', nom, 120); trae('c', 'nwr["amenity"="school"]["name"]@;', nom, 120); return D
BA = 'https://data.buenosaires.gob.ar/dataset/mapa-ruido/resource/'
def ruido():
    """El mapa de ruido, en una grilla de unos cien metros. Cada casillero: el promedio de lo que cae adentro"""
    G = {}
    for k, u in (('d', '4911251e-a614-4526-b062-d3d2fd557475'), ('n', 'b9566f33-6837-471a-ad79-441d900ba525')):
        b = baja(BA + u + '/download', None, 600)
        if not b: print('sin ruido', k); continue
        t = b.decode('utf-8', 'replace'); print('ruido', k, len(t), repr(t[:400])); G[k] = t
    return G
def obras():
    b = baja('https://data.buenosaires.gob.ar/api/3/action/package_show?id=obras-iniciadas'); print('obras', (b or b'')[:200])
    if b:
        for r in json.loads(b)['result']['resources']: print('  ', r.get('name'), r.get('format'), r.get('size'), r.get('url'))
if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'mira':
        G = ruido(); obras()
        for k in G: print(k, '\n'.join(G[k].split('\n')[1:4])[:900])
        b = baja('https://data.buenosaires.gob.ar/api/3/action/package_show?id=obras-registradas')
        if b:
            for r in json.loads(b)['result']['resources']: print('  reg', r.get('name'), r.get('format'), r.get('size'), r.get('url'))
        D = osm(); print({k: len(json.dumps(v)) for k, v in D.items()}); sys.exit()
