"""Semente de demonstração para C-06/C-07: parte de qa-state-c04-c05.json e
acrescenta ciclos e relatórios no formato do domínio (só na sessão do navegador)."""
import json
d=json.load(open('qa-state-c04-c05.json'))
L=["Conteúdos e experiências","Evoluções percebidas","Aspectos em desenvolvimento","Próximos objetivos","Observações"]
C="Ana Lima · Coordenação"
def vals(n):
    return [f"Durante o semestre, {n} aprofundou o estudo do repertório e participou das práticas em conjunto.",
            "Apresenta maior autonomia na leitura e refinamento do toque expressivo.",
            "Apresenta instabilidade rítmica em andamentos rápidos e retenção em passagens com saltos.",
            "Consolidar a estabilidade rítmica e preparar uma peça para o recital.",
            "Assiduidade constante e vínculo familiar colaborativo."]
def rep(name,author,version,state,date,previous=None,decisions=None,deliveries=None,block="",request=""):
    r={"values":vals(name),"state":state,"version":version,"date":date,"author":author,"previous":previous}
    if decisions: r["decisions"]=decisions
    if deliveries: r["deliveries"]=deliveries
    if block: r["reviewBlock"]=block
    if request: r["request"]=request
    return r
R=d["professor"].setdefault("reports",{})
v1=rep("Helena","Prof. Rafael Mendonça",1,"Devolvido para ajuste","2026-09-05",decisions=[{"action":"Devolvido para ajuste","at":"2026-09-08T13:15:00Z","author":C,"comment":"Detalhar quais estratégias favoreceram a retomada e o que precisa de continuidade.","block":L[2],"version":1}],block=L[2],request=L[2]+": Detalhar quais estratégias favoreceram a retomada.")
R["helena-v"]=rep("Helena","Prof. Rafael Mendonça",2,"Em análise","2026-09-12",previous=v1)
R["caio-g"]=rep("Caio","Prof. Leandro Martins",1,"Em análise","2026-09-13")
R["bruno-v"]=rep("Bruno","Profª Clara Antunes",2,"Aprovado","2026-09-09",decisions=[{"action":"Aprovado","at":"2026-09-11T14:00:00Z","author":C,"comment":"Versão conferida.","block":L[0],"version":2}],previous=rep("Bruno","Profª Clara Antunes",1,"Devolvido para ajuste","2026-09-02",decisions=[{"action":"Devolvido para ajuste","at":"2026-09-04T10:00:00Z","author":C,"comment":"Acrescentar evidências das evoluções.","block":L[1],"version":1}],block=L[1]))
R["davi-v"]=rep("Davi","Prof. Rafael Mendonça",1,"Devolvido para ajuste","2026-09-06",decisions=[{"action":"Devolvido para ajuste","at":"2026-09-10T09:30:00Z","author":C,"comment":"Explicitar os próximos objetivos de forma observável.","block":L[3],"version":1}],block=L[3],request=L[3]+": Explicitar os próximos objetivos.")
R["leo-t"]=rep("Léo","Prof. Rafael Mendonça",1,"Aprovado","2026-09-03",decisions=[{"action":"Aprovado","at":"2026-09-05T15:00:00Z","author":C,"comment":"Conferido.","block":L[0],"version":1}],deliveries=[{"medium":"E-mail","date":"2026-09-08","owner":"Atendimento","result":"Entregue","note":"Confirmado pela família","version":1,"at":"2026-09-08T12:00:00Z"}])
R["lia-t"]=rep("Lia","Profª Juliana Meireles",1,"Aprovado","2026-09-04",decisions=[{"action":"Aprovado","at":"2026-09-06T11:00:00Z","author":C,"comment":"Conferido.","block":L[0],"version":1}],deliveries=[{"medium":"WhatsApp","date":"2026-09-09","owner":"Atendimento","result":"Falha na entrega","note":"Número desatualizado","version":1,"at":"2026-09-09T12:00:00Z"}])
base=["helena-v","caio-g","lia-t","bruno-v","ana-v","leo-t","clara-im","bento-im","luiza-b","davi-v"]
c=d.setdefault("coordination",{})
c["cycles"]=[
 {"id":"cic-rel-2026-2","state":"Aberto","name":"Relatório Semestral · 2º semestre 2026","kind":"Relatório semestral","deadline":"2026-10-04","at":"2026-09-01T11:30:00Z","author":C,
  "tasks":[{"id":"cic-rel-2026-2-"+p,"pid":p,"kind":"Relatório semestral","baseline":0} for p in base],
  "history":[{"action":"Atualizar prazo","deadline":"2026-10-04","reason":"Alinhamento com o calendário de entrega às famílias.","at":"2026-09-10T13:00:00Z","author":C}]},
 {"id":"cic-niv-2026-2","state":"Aberto","name":"Nivelamento · 2º semestre 2026","kind":"Revisão do mapa","deadline":"2026-09-10","at":"2026-08-20T12:00:00Z","author":C,
  "tasks":[{"id":"cic-niv-2026-2-"+p,"pid":p,"kind":"Revisão do mapa","baseline":0} for p in base if p not in ("lia-t","leo-t","clara-im","bento-im","luiza-b")]},
 {"id":"cic-jor-2026-1","state":"Encerrado","name":"Revisão da Jornada · 1º semestre 2026","kind":"Revisão do Momento Atual","deadline":"2026-06-30","at":"2026-05-10T12:00:00Z","author":C,
  "tasks":[],"history":[{"action":"Encerrar ciclo","deadline":"2026-06-30","reason":"Revisões concluídas.","at":"2026-07-02T12:00:00Z","author":C}]},
]
json.dump(d,open('qa-state-c06-c07.json','w'),ensure_ascii=False)
print("ok")
