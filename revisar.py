#!/usr/bin/env python3
"""Revisa mercado.json antes de subirlo: la forma, los rangos y qué cambió contra el mes anterior (la versión guardada en git).
Uso: python3 revisar.py        Sale con error si algo está mal; lo que solo hay que confirmar lo marca con «OJO»."""
import json, re, subprocess, sys, datetime
R = {'v': (1000, 8000), 'm': (-15, 15), 'a': (-60, 100), 'd2': (30000, 600000), 'd3': (40000, 900000), 'l2': (1e5, 5e7), 'la': (-60, 400), 'r': (1, 20),
     'esc.n': (500, 15000), 'esc.a': (-95, 400), 'esc.h': (0, 12000), 'esc.ha': (-100, 2000), 'esc.p': (30000, 500000), 'esc.pa': (-60, 100), 'esc.ac': (500, 150000), 'esc.aca': (-95, 400), 'esc.v': (1000, 40000), 'esc.va': (-95, 400),
     'baj.d': (1, 90), 'baj.p': (0.5, 40), 'neg.v': (0.5, 40), 'inf': (-10, 400)}
MES = re.compile(r'^\d{4}-(0[1-9]|1[0-2])$'); mal, ojo = [], []
num = lambda x: isinstance(x, (int, float)) and not isinstance(x, bool)
def planos(j):
    P = {}
    for g in ('zn', 'cb', 'esc', 'baj', 'neg'):
        for k, v in (j.get(g) or {}).items():
            if k != 'mes': P[g + '.' + k] = v
    P['inf'] = j.get('inf'); return P
try: j = json.load(open('mercado.json', encoding='utf-8'))
except Exception as e: sys.exit('MAL: mercado.json no se puede leer: %s' % e)
try: a = json.loads(subprocess.run(['git', 'show', 'HEAD:mercado.json'], capture_output=True, text=True, check=True).stdout)
except Exception: a = {}
hoy = datetime.date.today()
if not MES.match(str(j.get('mes'))): mal.append('«mes» tiene que ser AAAA-MM')
elif j['mes'] >= hoy.strftime('%Y-%m'): mal.append('«mes» es %s: todavía no terminó' % j['mes'])
for g, L in (('zn', 'v m a d2 d3 l2 la r'), ('cb', 'v m a d2 d3 l2 la r'), ('esc', 'n a h ha p pa ac aca v va'), ('baj', 'd p'), ('neg', 'v mes')):
    if not isinstance(j.get(g), dict): mal.append('falta «%s»' % g); continue
    for k in L.split():
        if k not in j[g]: mal.append('falta «%s.%s» (va null si no se publicó)' % (g, k))
    for k in j[g]:
        if k not in L.split(): mal.append('«%s.%s» no va' % (g, k))
N, V = planos(j), planos(a)
for k, v in N.items():
    if v is None: ojo.append('%s: sin dato' % k); continue
    r = R.get(k) or R.get(k.split('.')[-1])
    if not num(v): mal.append('%s tiene que ser un número: %r' % (k, v)); continue
    if r and not r[0] <= v <= r[1]: mal.append('%s = %s está fuera de lo posible (%s a %s)' % (k, v, r[0], r[1]))
for g in ('zn', 'cb'):
    if not num((j.get(g) or {}).get('v')): mal.append('sin %s.v no sirve: es el dato principal' % g)
if (j.get('neg') or {}).get('mes') and not MES.match(str(j['neg']['mes'])): mal.append('«neg.mes» tiene que ser AAAA-MM')
for g in ('z', 'pa'):
    L = j.get(g)
    if not isinstance(L, list) or any(not (isinstance(x, list) and len(x) == 2 and isinstance(x[0], str) and num(x[1]) and 500 <= x[1] <= 15000) for x in L or []): mal.append('«%s» tiene que ser una lista de [nombre, valor]' % g)
if not isinstance(j.get('fuentes'), list) or not j['fuentes'] or any(not str(u).startswith('https://') for u in j['fuentes']): mal.append('«fuentes» tiene que tener los links que usaste')
print('Mes: %s (antes: %s)\n' % (j.get('mes'), a.get('mes', '-'))); print('%-10s %12s %12s' % ('', 'antes', 'ahora'))
for k in N:
    x, y = V.get(k), N[k]; m = ''
    if num(x) and num(y) and x:
        u = k.split('.')[-1]; dif = (y / x - 1) * 100
        if re.match(r'^(zn|cb)\.(v|d2|d3)$', k) and abs(dif) > 8 or re.match(r'^(zn|cb)\.l2$', k) and abs(dif) > 15 or k == 'esc.p' and abs(dif) > 15: m = 'OJO: cambió %.0f%%' % dif
        if re.match(r'^(zn|cb)\.(a|la)$', k) and abs(y - x) > 10 or k == 'inf' and abs(y - x) > 10 or re.match(r'^(zn|cb)\.r$', k) and abs(y - x) > 1: m = 'OJO: cambió %.1f puntos' % (y - x)
        if re.match(r'^(zn|cb)\.m$', k) and abs(y) > 4: m = 'OJO: es mucho para un mes'
    if y is None: m = 'sin dato'
    print('%-10s %12s %12s  %s' % (k, x if x is not None else '-', y if y is not None else 'null', m))
    if m.startswith('OJO'): ojo.append(k + ' ' + m[5:])
# dos cuentas que tienen que cerrar
try:
    for g in ('zn', 'cb'):
        x, y, m = V.get(g + '.v'), N[g + '.v'], N[g + '.m']; ma, mb = a['mes'], j['mes']; seg = (int(mb[:4]) * 12 + int(mb[5:])) - (int(ma[:4]) * 12 + int(ma[5:]))
        if seg == 1 and num(x) and num(m) and abs((y / x - 1) * 100 - m) > 0.4: ojo.append('%s: de %s a %s da %.1f%%, y el informe dice %s%%' % (g, x, y, (y / x - 1) * 100, m))
        if seg == 1 and g == 'cb' and mb[5:] != '01' and num(V.get('esc.ac')) and num(N['esc.ac']) and num(N['esc.n']) and abs(V['esc.ac'] + N['esc.n'] - N['esc.ac']) > 60: ojo.append('escrituras: el acumulado (%s) no es el anterior (%s) más las del mes (%s)' % (N['esc.ac'], V['esc.ac'], N['esc.n']))
except Exception: pass
print(); [print('OJO', x) for x in ojo]; [print('MAL', x) for x in mal]
print('\nNo se puede subir así.' if mal else '\nListo para subir.' + (' Antes confirmá en la fuente cada OJO que no sea «sin dato».' if any('sin dato' not in x for x in ojo) else '')); sys.exit(1 if mal else 0)
