"""Arma zonas-tokko.json: barrios y localidades de Tokko (CABA y Gran Buenos Aires) para el formulario de carga de propiedades.
Usa solo las consultas públicas de Tokko (sin clave). Lo corre la tarea «Zonas de Tokko» de GitHub Actions."""
import json, time, urllib.request, concurrent.futures as cf

BASE = 'https://www.tokkobroker.com/api/v1/'
REG = [(146, 'CABA'), (147, 'GBA Norte'), (148, 'GBA Oeste'), (149, 'GBA Sur')]

def pedir(ruta, intentos=7):
    for i in range(intentos):
        try:
            r = urllib.request.Request(BASE + ruta + '?format=json&lang=es_ar', headers={'User-Agent': 'juntos-gestion/1.0'})
            with urllib.request.urlopen(r, timeout=40) as f:
                return json.load(f)
        except Exception as e:
            if i == intentos - 1:
                print('ERROR', ruta, e); return None
            time.sleep(1.5 * (i + 1))

filas, cola = [], []   # filas: [id, nombre, id del padre (0 = región), región]
for eid, reg in REG:
    e = pedir('state/%d/' % eid)
    for d in (e or {}).get('divisions') or []:
        filas.append([d['id'], d['name'].strip(), 0, reg]); cola.append((d['id'], reg))

nivel = 1
while cola and nivel <= 3:
    sig, fallas = [], 0
    with cf.ThreadPoolExecutor(3) as ex:
        for (pid, reg), j in zip(cola, ex.map(lambda c: pedir('location/%d/' % c[0]), cola)):
            if j is None: fallas += 1; continue
            for d in j.get('divisions') or []:
                filas.append([d['id'], d['name'].strip(), pid, reg]); sig.append((d['id'], reg))
    print('nivel', nivel, 'consultadas', len(cola), 'nuevas', len(sig), 'fallas', fallas)
    if fallas > len(cola) * 0.02: raise SystemExit('Demasiadas fallas: no se guarda')
    cola, nivel = sig, nivel + 1

vistos, out = set(), []
for f in filas:
    if f[0] in vistos: continue
    vistos.add(f[0]); out.append(f)
json.dump({'t': time.strftime('%Y-%m-%d'), 'z': out}, open('zonas-tokko.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('zonas', len(out))
