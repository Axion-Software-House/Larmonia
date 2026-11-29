"""Semente de demonstração para C-04/C-05: parte de qa-state-stitch-c.json e
distribui as Jornadas entre professores pelo mecanismo existente de troca
definitiva (coordination.teachers), só na sessão do navegador."""
import json
d=json.load(open('qa-state-stitch-c.json'))
c=d.setdefault('coordination',{})
c['teachers']={"leo-t":"Prof. Rafael Mendonça","davi-v":"Prof. Rafael Mendonça",
 "bruno-v":"Profª Clara Antunes","luiza-b":"Prof. André Siqueira","ana-v":"Profª Larissa Prado",
 "caio-g":"Prof. Leandro Martins","lia-t":"Profª Juliana Meireles","helena-c":"Profª Clara Antunes"}
c['transitions']=[{"type":"Troca definitiva","teacher":"Prof. Rafael Mendonça","previous":"Prof(a) Marina Alves","start":"2026-09-01","end":"","pid":"helena-v","id":"qa-t0","note":"Nova distribuição de carteiras no semestre.","at":"2026-08-28T12:00:00Z","occurrences":["a1","a4","a5"]},{"type":"Substituição pontual","teacher":"Prof. Rafael Mendonça","start":"2026-09-01","end":"2026-09-10","pid":"caio-g","id":"qa-t1","note":"Cobertura durante afastamento pontual.","at":"2026-08-30T12:00:00Z","occurrences":["a2"]}]
json.dump(d,open('qa-state-c04-c05.json','w'),ensure_ascii=False)
print(len(d['supports']))
