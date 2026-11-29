import json, datetime
d=json.load(open('qa-state-c01.json'))
# Data de referência do Portal (Correção 3): semente reproduzível, sem a data do dia.
today=datetime.date(2026, 9, 14)
D=lambda n:(today+datetime.timedelta(days=n)).isoformat()
T="Prof(a) Marina Alves"; C="Ana Lima · Coordenação"
def sup(i,person,kind,state,deadline,log,prio=None,resp=None,nxt=None,tp="Preciso de orientação",strategies=None,ctx=None):
    s={"id":f"qa-c02-s{i}","person":person,"members":[person],"kind":kind,"scope":"Aluno","group":"",
       "context":ctx or "Nas retomadas depois de pausas, a aluna perde a segurança e prefere parar. Já reduzimos o trecho e usamos pulsação compartilhada, mas a insegurança volta no instrumento.",
       "strategies":strategies or ["Redução do trecho para frases de dois compassos","Pulsação compartilhada com palmas","Retomada por partes separadas"],
       "priority":tp,"teacherPriority":tp,"state":state,"deadline":deadline,"log":log}
    if prio: s["coordPriority"]=prio
    if resp: s["responsible"]=resp
    if nxt: s["nextActor"]=nxt
    return s
req=lambda at,txt="Pedido registrado pelo professor.":{"text":txt,"at":at,"author":T,"kind":"request"}
S=[
 sup(1,"helena-v","Retomada rítmica após pausas","Aguardando orientação",D(1),[req("2026-10-26T17:30:00Z")],tp="É urgente"),
 sup(2,"bruno-v","Condução da aula","Em acompanhamento",D(-4),[req("2026-10-20T12:00:00Z"),{"text":"Seguimos acompanhando a próxima aula.","at":"2026-10-21T13:00:00Z","author":C,"kind":"decision","changes":["Situação: Aguardando orientação → Em acompanhamento"]},{"text":"Alinhado com a supervisão de cordas.","at":"2026-10-21T13:00:00Z","author":C,"kind":"decision-record","internal":True,"decision":"Manter em acompanhamento","changes":[]}],prio="Alta",resp="Camila Souza",nxt="Ação da coordenação"),
 sup(3,"lia-t","Adaptação da condução ou cuidado específico","Precisa de complemento",D(0),[req("2026-10-22T11:10:00Z"),{"text":"Conte quais trechos geram mais insegurança.","at":"2026-10-23T14:00:00Z","author":C,"kind":"decision"}],prio="Regular",resp="Ana Lima",nxt="Aguardando professor"),
 sup(4,"ana-v","Transições entre propostas","Reaberto",D(6),[req("2026-10-10T12:00:00Z"),{"text":"Pedido reaberto para nova leitura.","at":"2026-10-28T12:00:00Z","author":C,"kind":"decision"}],prio="Urgente",resp="Camila Souza",nxt="Ação da coordenação"),
 sup(5,"leo-t","Repertório e escolhas","Concluído","",[req("2026-10-01T12:00:00Z"),{"text":"Encerrado após retorno positivo.","at":"2026-10-15T12:00:00Z","author":C,"kind":"decision"}],prio="Regular",resp="Ana Lima",nxt="Ação da coordenação"),
]
names=["luiza-b","davi-v","clara-im","bento-im","helena-c","caio-g","lia-t","bruno-v"]
for k,p in enumerate(names):
    S.append(sup(10+k,p,"Organização da rotina de estudo","Aguardando orientação",D(3+k),[req(f"2026-10-{10+k:02d}T12:00:00Z")]))
d["supports"]=[s for s in d["supports"] if s["id"]=="apoio-demo-1"]+S
d.setdefault("coordination",{})["seen"]={}
# Momento Atual registrado (dado de teste) só para Bruno Rocha; as demais Jornadas ficam sem registro.
d.setdefault("moments",{})["bruno-v"]={"version":1,"date":"2026-09-10","author":"Prof(a) Marina Alves","confirmed":True,"values":["Retomar com segurança após pausas.","Pulsação compartilhada em frases curtas.","Estudos de cordas soltas.","Modelo sonoro antes da execução.","Pausar quando houver tensão.","2026-09-30"]}
json.dump(d,open('qa-state-c02.json','w'),ensure_ascii=False)
print(len(d["supports"]))
