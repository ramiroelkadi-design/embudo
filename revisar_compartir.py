#!/usr/bin/env python3
"""Revisa compartir.json antes de subirlo: la forma, los largos, el tono y que no repita algo reciente.
Uso: python3 revisar_compartir.py        Sale con error si algo está mal; lo que solo hay que mirar lo marca con «OJO»."""
import json, re, subprocess, sys, datetime, unicodedata
mal, ojo = [], []
try: j = json.load(open('compartir.json', encoding='utf-8'))
except Exception as e: sys.exit('MAL: compartir.json no se puede leer: %s' % e)
try: a = json.loads(subprocess.run(['git', 'show', 'HEAD:compartir.json'], capture_output=True, text=True, check=True).stdout)
except Exception: a = {'ideas': []}
hoy = datetime.date.today().isoformat(); F = re.compile(r'^\d{4}-\d{2}-\d{2}$'); I = j.get('ideas')
if not isinstance(I, list) or not I: sys.exit('MAL: falta «ideas»')
if len(I) > 60: mal.append('hay %d ideas: dejá las 60 más nuevas' % len(I))
if [x.get('f') for x in I] != sorted([x.get('f') for x in I], reverse=True): mal.append('van ordenadas por día, las más nuevas primero')
sin = lambda t: unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode()
pal = lambda t: {w for w in re.findall(r'[a-z0-9]{4,}', sin(t))} - set('para como esta este esto sobre desde entre hasta donde cuando porque antes despues tiene tienen casa propiedad propiedades'.split())
viejas = {x.get('i') for x in a.get('ideas', [])}; V = set(); nuevas = [x for x in I if x.get('i') not in viejas]
for x in I:
    k = str(x.get('i')); d = lambda t: mal.append('%s: %s' % (k, t)); o = lambda t: ojo.append('%s: %s' % (k, t)); nue = x in nuevas
    if not re.match(r'^\d{6}-\d$', k): d('el id es AAMMDD-número')
    if k in V: d('id repetido')
    V.add(k)
    if x.get('k') not in ('noticia', 'consejo', 'pregunta', 'zona'): d('«k» es noticia, consejo, pregunta o zona')
    if not F.match(str(x.get('f'))) or x['f'] > hoy: d('«f» es la fecha de hoy')
    for c, mi, ma in (('e', 4, 28), ('t', 12, 90), ('c', 0, 140), ('x', 150, 900)):
        n = len(str(x.get(c) or ''))
        if n < mi or n > ma: d('«%s» tiene %d letras: van de %d a %d' % (c, n, mi, ma))
    if not isinstance(x.get('h'), list) or not 2 <= len(x['h']) <= 5 or any('#' in h for h in x['h']): d('«h» lleva de 2 a 5 temas, sin #')
    if x.get('k') in ('noticia', 'zona') and (not str(x.get('u')).startswith('https://') or not x.get('s') or not F.match(str(x.get('n')))): d('falta el medio (s), el link (u) o la fecha de la nota (n)')
    if x.get('k') == 'noticia':
        p = x.get('p')
        if not isinstance(p, dict) or set(p) - {'v', 'a'}: d('falta «p»: qué significa para un propietario, con «v» (vende) y «a» (alquila). Si no le sirve, {}')
        else:
            for q, t in p.items():
                if not 25 <= len(str(t)) <= 170: d('«p.%s» tiene %d letras: van de 25 a 170' % (q, len(str(t))))
        if x.get('z', '') not in ('cb', 'zn', ''): d('«z» es cb (Ciudad), zn (zona norte o Provincia) o vacío')
    if not nue: continue
    t = ' '.join([str(x.get(c) or '') for c in ('t', 'c', 'x')] + [str(v) for v in (x.get('p') or {}).values()])
    if x.get('f') != hoy: o('es nueva y la fecha no es la de hoy')
    if F.match(str(x.get('n'))) and x['n'] < (datetime.date.today() - datetime.timedelta(days=5 if x.get('k') == 'noticia' else 21)).isoformat(): o('la nota es del %s: ¿sigue siendo novedad?' % x['n'])
    if re.search('[\U0001F300-\U0001FAFF\u2600-\u27BF]', t): d('sin emojis')
    if '—' in t or ' – ' in t: d('sin guiones largos')
    if re.search(r'\b(tú|tienes|quieres|puedes|vosotros|contáctame|escríbeme)\b', t, re.I): d('va de vos')
    if re.search(r're/?max|century ?21|toribio achaval|l\.? ?j\.? ?ramos|mieres|izrastzoff', t, re.I): d('nombra a otra inmobiliaria')
    if re.search(r'\b(imperdible|incre[ií]ble|garantizad|sin riesgo|el mejor momento|no te lo pierdas|oportunidad [uú]nica|asegurad[oa]s?)\b', t, re.I): o('suena a promesa o a exageración')
    if re.search(r'\b(milei|kicillof|kirchner|macri|peronis|libertari|gobernador|presidente de la naci)\w*', t, re.I): o('nombra política: mejor sin eso')
    if not re.search(r'(escribime|contame|preguntame|decime|avisame)', t, re.I): o('le falta invitar a escribir')
    if t.count('!') > 2: o('muchos signos de exclamación')
    for y in I:
        if y is x or (y.get('i') in V and y not in nuevas and y is x): continue
        p, q = pal(str(x.get('t'))), pal(str(y.get('t')))
        if p and q and len(p & q) / min(len(p), len(q)) >= 0.6: o('se parece a %s: «%s»' % (y.get('i'), y.get('t')))
        if x.get('u') and x.get('u') == y.get('u'): d('la nota ya está en %s' % y.get('i'))
print('%d nuevas, %d en total\n' % (len(nuevas), len(I))); [print('- [%s] %s' % (x.get('k'), x.get('t'))) for x in nuevas]; print()
[print('OJO', x) for x in ojo]; [print('MAL', x) for x in mal]
print('\nNo se puede subir así.' if mal else '\nListo para subir.'); sys.exit(1 if mal else 0)
