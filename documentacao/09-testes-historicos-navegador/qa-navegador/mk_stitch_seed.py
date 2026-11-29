"""Semente com os dados demonstrativos do Stitch (C-02/C-03), nos alunos do catálogo."""
import json, datetime
d=json.load(open('qa-state-c01.json'))
# Correção 3: data fixa, para a semente ser reproduzível. É a data em que
# qa-state-stitch-c.json foi gerada (04/11/2026); com ela o gerador reproduz o
# arquivo entregue byte a byte. A cadeia c04 a c14 parte desse arquivo.
t=datetime.date(2026, 11, 4); D=lambda n:(t+datetime.timedelta(days=n)).isoformat()
TS=lambda n,h:(datetime.datetime.combine(t+datetime.timedelta(days=n),datetime.time(h))).strftime('%Y-%m-%dT%H:%M:00Z')
def sup(i,person,teacher,kind,state,deadline,prio=None,resp=None,nxt="Ação da coordenação",tp="Preciso de orientação",log=None,ctx=None,strat=None):
    s={"id":f"stitch-s{i}","person":person,"members":[person],"kind":kind,"scope":"Aluno","group":"",
       "context":ctx or kind+".","strategies":strat or ["Redução da proposta em aula"],"priority":tp,"teacherPriority":tp,
       "state":state,"deadline":deadline,"nextActor":nxt,
       "log":log or [{"text":"Pedido de apoio registrado.","at":TS(-6,14),"author":teacher,"kind":"request"}]}
    if prio: s["coordPriority"]=prio
    if resp: s["responsible"]=resp
    return s
ctx=("Helena tem apresentado insegurança expressiva nas retomadas após interrupções de compasso no estudo da Sonatina. "
     "Já reduzimos o trecho para dois compassos e trabalhamos com pulsação compartilhada corporalmente, mas a frustração reaparece ao retornar para o instrumento. "
     "Gostaria de uma orientação metodológica sobre estratégias de escuta ou adaptação temporária do andamento para restaurar a confiança antes do recital.")
main=sup(1,"helena-v","Prof. Rafael Mendonça","Dificuldade de retomada rítmica e insegurança após pausas e interrupções no repertório",
    "Aguardando orientação",D(1),resp=None,tp="Precisa ser visto em breve",ctx=ctx,
    strat=["Redução do trecho para frases de 2 compassos","Pulsação compartilhada com palmas e movimento corporal","Retomada por partes separadas (mão direita isolada)","Demonstração expressiva prévia pelo professor"],
    log=[{"text":"Prof. Rafael Mendonça registrou o Pedido de Apoio pedagógico com relato de tentativas.","at":TS(-2,17),"author":"Prof. Rafael Mendonça","kind":"request"},
         {"text":"Coordenação assumiu o caso (Responsável: Camila Souza).","at":TS(-1,12),"author":"Camila Souza · Coordenação","kind":"decision","changes":["Responsável: Sem responsável → Camila Souza"]},
         {"text":"Caso categorizado e colocado em pauta para orientação metodológica institucional.","at":TS(0,13),"author":"Camila Souza · Coordenação","kind":"decision"}])
main["coordPriority"]="Alta"; main["responsible"]="Camila Souza"
S=[main,
 sup(2,"bruno-v","Profª Clara Antunes","Revisão da condução com detalhamento de evidências","Em acompanhamento",D(0),"Alta","Profª Helena Rocha"),
 sup(3,"luiza-b","Prof. André Siqueira","Alinhamento periódico sobre estímulo sonoro","Em acompanhamento",D(4),"Regular","Profª Helena Rocha"),
 sup(4,"ana-v","Profª Larissa Prado","Dúvida metodológica sobre transição de repertório","Aguardando orientação",D(3)),
 sup(5,"davi-v","Prof. Leandro Martins","Remanejamento da proposta: necessidade de nova leitura","Reaberto",D(2),"Regular","Marina Lopes"),
 sup(6,"caio-g","Prof. Leandro Martins","Indicação pedagógica para prática coletiva preliminar","Em acompanhamento",D(6),"Regular","Profª Helena Rocha"),
 sup(7,"lia-t","Profª Juliana Meireles","Apontamento pós-aula sobre postura","Aguardando orientação",D(7)),
 sup(8,"leo-t","Prof. Rafael Mendonça","Organização da rotina de estudo","Precisa de complemento",D(5),"Regular","Camila Souza",nxt="Aguardando professor"),
 sup(9,"clara-im","Profª Clara Antunes","Adaptação de repertório para a vivência","Orientação disponível",D(8),"Regular","Marina Lopes",nxt="Aguardando professor"),
 sup(10,"bento-im","Prof. André Siqueira","Escuta e participação no coletivo","Concluído","", "Regular","Marina Lopes"),
]
d["supports"]=S
d.setdefault("coordination",{})["seen"]={s["id"]:s["log"][-1]["at"] for s in S}
d["moments"]["helena-v"]={"version":2,"date":"2026-09-07","author":"Prof. Rafael Mendonça","confirmed":True,"values":[
 "Desenvolver segurança e continuidade nas retomadas do repertório.",
 "Organização rítmica e retomada com maior autonomia.",
 "Sonatina, trechos curtos.",
 "Trabalhar trechos menores, pulsação compartilhada e retomada progressiva.",
 "Reduzir a extensão da proposta quando necessário e preservar segurança na retomada.",
 "2026-11-20"]}
json.dump(d,open('qa-state-stitch-c.json','w'),ensure_ascii=False)
draft={"action":"Orientar o professor",
 "text":"Sugerimos para os próximos dois encontros priorizar o jogo rítmico sem instrumento antes de cada frase, utilizando vocalização da pulsação com apoio de respiração. Reduza o andamento em 20% e mantenha foco no relaxamento.",
 "justification":"Alinhado com a supervisão de cordas. Não se trata de atraso motor, mas de ansiedade pontual pré-recital. Monitorar no registro da próxima aula.",
 "owner":"Camila Souza","priority":"Alta","deadline":D(1)}
json.dump(draft,open('qa-draft-stitch-c03.json','w'),ensure_ascii=False)
