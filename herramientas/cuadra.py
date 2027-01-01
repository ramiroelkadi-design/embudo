"""Arma cuadra.json: qué hay cerca de cada propiedad. Usa solo datos públicos, no necesita claves.
   - Estaciones, plazas, colegios, supermercados, hospitales y shoppings: OpenStreetMap (© colaboradores de OpenStreetMap, licencia ODbL), de la Ciudad y zona norte.
   - Ruido de día y de noche, y obras registradas: Buenos Aires Data (licencia CC-BY 2.5 AR), solo de la Ciudad.
   La página (80_cuadra.js) lo baja recién cuando alguien abre «Qué hay cerca».
     e, p, h, m, s, c: [lat*1e5, lng*1e5, nombre, más]     r: la grilla de ruido     o: obras nuevas de los últimos dos años"""
import csv, datetime, io, json, math, re, sys, time, urllib.parse, urllib.request
CAJA = (-34.72, -58.95, -34.33, -58.33)   # sur, oeste, norte, este
UA = {'User-Agent': 'JuntosGestion/1.0 (+https://ramiroelkadi-design.github.io/embudo/)'}
csv.field_size_limit(1 << 30)
def baja(u, datos=None, t=300):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, data=datos, headers=UA), timeout=t).read()
        except Exception as e: print('  reintento', u[:80], str(e)[:120]); time.sleep(20 * (i + 1))
    return None
def over(q):
    for v in range(2):
        for s in ('https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'):
            b = baja(s, urllib.parse.urlencode({'data': q}).encode(), 400)
            if b:
                try:
                    j = json.loads(b)
                    if j.get('elements'): return j['elements']
                    print('  vino vacío', s, str(j.get('remark'))[:120])
                except Exception as e: print('  no se entiende', s, str(e)[:80], b[:120])
    return []
def punto(x):
    b = x.get('bounds')
    if b: return ((b['minlat'] + b['maxlat']) / 2, (b['minlon'] + b['maxlon']) / 2)
    return (x['lat'], x['lon']) if 'lat' in x else None
def metros(a, b): R = math.pi / 180; return 12742000 * math.asin(math.sqrt(math.sin((b[0]-a[0])*R/2)**2 + math.cos(a[0]*R)*math.cos(b[0]*R)*math.sin((b[1]-a[1])*R/2)**2))
def ent(p): return [round(p[0] * 1e5), round(p[1] * 1e5)]
def juntos(L, m):   # el mismo lugar cargado dos veces: vale el primero
    S, G = [], {}
    for p, n, x in L:
        k = n.lower(); V = G.setdefault(k, [])
        if all(metros(p, q) >= m for q in V): V.append(p); S.append((p, n, x))
    return S
def osm():
    b = '(%s,%s,%s,%s)' % CAJA; D = {}
    def trae(k, q, arma, m=250):
        L = []
        for x in over('[out:json][timeout:300];(' + q.replace('@', b) + ');out tags bb;'):
            p = punto(x); t = x.get('tags') or {}; y = p and arma(t, x)
            if y: L.append((p, re.sub(r'\s+', ' ', y[0]).strip()[:48], y[1:]))
        L = juntos(L, m); D[k] = sorted([ent(p) + [n] + list(x) for p, n, x in L]); print(k, len(D[k]), D[k][:3])
    def est(t, x):
        if not t.get('name') or any(t.get(z) for z in ('disused', 'abandoned', 'proposed', 'construction')): return None
        su = t.get('station') == 'subway' or t.get('subway') == 'yes'; return (re.sub(r'^Estaci[oó]n\s+', '', t['name']), 's' if su else 't', (t.get('line') or t.get('ref') or t.get('network') or '')[:30])
    def parque(t, x):
        bb = x.get('bounds')
        if not t.get('name') or not bb: return None
        a = metros((bb['minlat'], bb['minlon']), (bb['maxlat'], bb['minlon'])) * metros((bb['minlat'], bb['minlon']), (bb['minlat'], bb['maxlon']))
        return (t['name'], round(a / 1e4, 1)) if a > 4000 else None
    def nom(t, x): return (t['name'],) if t.get('name') else None
    trae('e', 'node["railway"~"^(station|halt)$"]@;', est, 400); trae('p', 'way["leisure"="park"]["name"]@;relation["leisure"="park"]["name"]@;', parque); trae('h', 'nwr["amenity"="hospital"]["name"]@;', lambda t, x: None if re.search(r'consultorio|vacunatorio|odontol|veterin|laboratorio', t['name'], re.I) else (t['name'],))
    trae('m', 'nwr["shop"="mall"]["name"]@;', lambda t, x: (t['name'],) if re.search(r'shopping|\bmall\b|unicenter|^dot|norcenter|tortugas|abasto|alto palermo|alto avellaneda|patio bullrich|galer[ií]as pac|soleil|factory|distrito arcos|caballito|plaza oeste|parque brown|solar|portal|palmas|terrazas|boulevard', t['name'], re.I) else None); trae('s', 'nwr["shop"="supermarket"]["name"]@;', nom, 120)
    trae('c', 'nwr["amenity"="school"]["name"]@;', lambda t, x: (re.sub(r'Escuela de Educaci[oó]n (Primaria|Secundaria|T[eé]cnica|Media)', r'Escuela \1', t['name']),), 120); return D
BA = 'https://data.buenosaires.gob.ar/dataset/mapa-ruido/resource/'
CD = 'https://cdn.buenosaires.gob.ar/datosabiertos/datasets/subsecretaria-de-planeamiento/obras-registradas/obrasregistradas-acumulado.csv'
S0, O0, N0, E0 = -34.706, -58.532, -34.526, -58.334   # la Ciudad
def ruido():
    """El mapa de ruido viene en manchas, cada una con su rango. Se pinta en una grilla de diez metros y después se promedia, como se suma el sonido, en casilleros de cien"""
    import numpy as np; from PIL import Image, ImageDraw
    K = math.cos(math.radians(-34.62)); H = round((N0 - S0) * 111320 / 10); W = round((E0 - O0) * 111320 * K / 10); H -= H % 10; W -= W % 10; G = {'s': S0, 'o': O0, 'n': N0, 'e': E0, 'f': H // 10, 'c': W // 10}
    for k, u in (('d', '4911251e-a614-4526-b062-d3d2fd557475'), ('n', 'b9566f33-6837-471a-ad79-441d900ba525')):
        b = baja(BA + u + '/download', None, 900)
        if not b: print('sin ruido', k); return None
        M = np.zeros((H, W), 'uint8'); n = 0
        for r in csv.DictReader(io.StringIO(b.decode('utf-8-sig', 'replace'))):
            try: v = (float(r['dba_low']) + float(r['dba_high'])) / 2
            except ValueError: continue
            for po in re.findall(r'\(\((.*?)\)\)', r['geometry'].split('(', 1)[1]):
                A = []
                for an in re.split(r'\)\s*,\s*\(', po):
                    P = [tuple(map(float, c.split()[:2])) for c in an.replace('(', '').replace(')', '').split(',') if c.strip()]; A.append([((x - O0) / (E0 - O0) * W, (N0 - y) / (N0 - S0) * H) for x, y in P])
                X = [p[0] for p in A[0]]; Y = [p[1] for p in A[0]]; x0, y0, x1, y1 = max(0, int(min(X)) - 1), max(0, int(min(Y)) - 1), min(W, int(max(X)) + 2), min(H, int(max(Y)) + 2)
                if x1 <= x0 or y1 <= y0 or len(A[0]) < 3: continue
                I = Image.new('1', (x1 - x0, y1 - y0)); D = ImageDraw.Draw(I); D.polygon([(x - x0, y - y0) for x, y in A[0]], fill=1)
                for h in A[1:]:
                    if len(h) > 2: D.polygon([(x - x0, y - y0) for x, y in h], fill=0)
                M[y0:y1, x0:x1][np.array(I)] = round(v); n += 1
        F = M.reshape(H // 10, 10, W // 10, 10).astype(float); hay = (F > 0).sum(axis=(1, 3)); E = np.where(F > 0, 10 ** (F / 10), 0).sum(axis=(1, 3)); Q = np.where(hay > 20, 10 * np.log10(np.maximum(E, 1) / np.maximum(hay, 1)), 0)
        G[k * 2] = ''.join(chr(48 + int(min(60, max(0, round(x - 30))))) if x else '.' for x in Q.ravel()); V = np.sort(Q[Q > 0]); G['q' + k] = [int(round(float(V[int(len(V) * z)]))) for z in (.2, .4, .6, .8)]; print('ruido', k, n, 'manchas', M.shape, G['q' + k], 'con dato', int((hay > 20).sum()), 'medio', round(float(Q[Q > 0].mean()), 1)); del M
    return G
def obras():
    """Permisos de obra nueva y de demolición de los últimos dos años. De cada dirección, el último"""
    b = baja(CD, None, 600)
    if not b: return []
    t = b.decode('utf-8-sig', 'replace'); d = ';' if t.split('\n', 1)[0].count(';') > 3 else ','; de = (datetime.date.today() - datetime.timedelta(days=730)).isoformat(); V, C = {}, {}
    for x in csv.DictReader(io.StringIO(t), delimiter=d):
        f, q, m = str(x.get('fecha'))[:10], str(x.get('descripcio')).upper(), re.search(r'(-58\.\d+)\s+(-34\.\d+)', str(x.get('wkt_2')))
        if f < de or not m: continue
        C[q] = C.get(q, 0) + 1; k = 'd' if 'DEMOLICION' in q and 'PERMISO' in q else 'o' if re.search(r'PERMISO DE EJECUCI[OÓ]N DE OBRA CIVIL|REGISTRO-PERMISO OBRA|PERMISO DE OBRA (NUEVA|CIVIL|MAYOR|MEDIA)', q) else ''
        if not k: continue
        u = re.sub(r'\s+', ' ', str(x.get('ubicacion'))).strip().title()[:40]; y = ent((float(m[2]), float(m[1]))) + [u, f[:7], k]
        if u not in V or V[u][3] <= y[3]: V[u] = y
    print('obras', len(V), sorted(C.items(), key=lambda z: -z[1])[:40]); return sorted(V.values())
if __name__ == '__main__':
    D = osm()
    if len(D.get('e', [])) < 150 or len(D.get('p', [])) < 500 or len(D.get('s', [])) < 800: print('::error::Faltan datos de OpenStreetMap: no se cambia nada.'); sys.exit(1)
    D['r'] = ruido(); D['o'] = obras()
    try: A = json.load(open('cuadra.json', encoding='utf-8'))
    except Exception: A = {}
    for k in ('r', 'o'):
        if not D[k]: D[k] = A.get(k) or None   # si la Ciudad no contesta, queda lo anterior
    D['t'] = datetime.date.today().isoformat(); t = json.dumps(D, ensure_ascii=False, separators=(',', ':')); print({k: len(json.dumps(v)) for k, v in D.items()}, 'total', len(t))
    if sys.argv[1:] != ['mira']: open('cuadra.json', 'w', encoding='utf-8').write(t)
