import json
d=open('/home/claude/mapa/gen/data.json',encoding='utf-8').read()
d=json.dumps(json.loads(d),ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
t=open('/home/claude/mapa/gen/template.html',encoding='utf-8').read().replace('/*DATA*/',d)
open('/home/claude/mapa/out/MAPA_MESTRE_PORTAL_LARMONIA/01-MAPA-INTERATIVO/index.html','w',encoding='utf-8').write(t)
print(len(t))
