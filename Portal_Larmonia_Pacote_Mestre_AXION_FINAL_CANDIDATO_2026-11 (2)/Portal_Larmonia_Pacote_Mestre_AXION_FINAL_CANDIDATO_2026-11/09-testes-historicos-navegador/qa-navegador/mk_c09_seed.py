"""Semente de demonstração para a C-09: parte de qa-state-c08.json e
acrescenta indicações (P-07), decisões da Coordenação com transição, ofertas
da C-13 e presença, no formato do domínio. Só vale na sessão do navegador de
captura e QA; não são registros reais nem ofertas oficiais."""
import json
d = json.load(open("qa-state-c08.json"))
C = "Ana Lima · Coordenação"
d["coordination"]["offers"] = [
    {"id": "qa-off-cordas", "title": "Encontro de Cordas", "type": "Encontro Musical", "objective": "Tocar em grupo repertório de cordas.",
     "audience": "Formação Musical, cordas", "conditions": "Repertório do nível 1 consolidado", "date": "2026-10-03", "time": "15:00",
     "capacity": "2", "group": "Cordas A", "state": "Aberta", "at": "2026-09-02T12:00:00Z", "history": []},
    {"id": "qa-off-setembro", "title": "Encontro de Setembro", "type": "Encontro Musical", "objective": "Prática coletiva.",
     "audience": "Base e Formação", "conditions": "Indicação favorável", "date": "2026-09-12", "time": "10:00",
     "capacity": "6", "group": "Turma de setembro", "state": "Realizada", "at": "2026-08-25T12:00:00Z", "history": []},
    {"id": "qa-off-sessao", "title": "Sessão de Repertório", "type": "Sessão Musical", "objective": "Apresentar peças em ambiente acolhedor.",
     "audience": "Formação Musical", "conditions": "Peça preparada com o professor", "date": "2026-10-10", "time": "16:00",
     "capacity": "4", "group": "Sessão B", "state": "Aberta", "at": "2026-09-03T12:00:00Z", "history": []},
]
def ind(id, person, type, author, date, contribution, evidence, care="", edition="", **kw):
    r = {"id": id, "type": type, "edition": edition, "contribution": contribution, "evidence": evidence, "care": care,
         "person": person, "date": date, "at": date + "T13:00:00Z", "author": author, "state": "Em análise",
         "participation": "Não confirmada", "history": []}
    r.update(kw); return r
def decide(r, at, changes, justification, **fields):
    snap = {k: v for k, v in r.items() if k != "history"}
    r["history"] = [{**snap, "transition": {"at": at, "author": C, "changes": changes, "justification": justification}}] + r["history"]
    r.update(fields); r["response"] = justification
I = [x for x in d.get("indications", []) if not str(x.get("id", "")).startswith("qa-c09-")]
# Recital (Helena · Violino): indicada, segue na C-12.
# Encontro confirmado (Bruno) e realizado (Ana).
bruno = ind("qa-c09-bruno", "bruno-v", "Encontro Musical", "Profª Clara Antunes", "2026-09-15", "Tocar com outras pessoas e ganhar segurança na retomada.", "Mantém pulso estável em duetos com o professor.")
decide(bruno, "2026-09-17T10:00:00Z", ["Decisão: Em análise → Favorável", "Condições: Não → Sim", "Família: Aguardando → Confirmou interesse", "Participação: Não confirmada → Confirmada"], "Indicação coerente com o momento da Jornada.",
       state="Favorável", conditions="Sim", family="Confirmou interesse", participation="Confirmada", offerId="qa-off-cordas")
ana = ind("qa-c09-ana", "ana-v", "Encontro Musical", "Profª Larissa Prado", "2026-09-01", "Fortalecer vínculo e participação em grupo.", "Interesse em tocar com colegas.")
decide(ana, "2026-09-04T10:00:00Z", ["Decisão: Em análise → Favorável", "Condições: Não → Sim", "Família: Aguardando → Confirmou interesse", "Participação: Não confirmada → Confirmada"], "Favorável para a turma de setembro.",
       state="Favorável", conditions="Sim", family="Confirmou interesse", participation="Confirmada", offerId="qa-off-setembro")
ana["history"] = [{**{k: v for k, v in ana.items() if k != "history"}}] + ana["history"]
ana.update(attendance="Presente", attendanceNote="Participou das duas peças do grupo.")
davi_c = ind("qa-c09-davi-cordas", "davi-v", "Encontro Musical", "Prof. Rafael Mendonça", "2026-09-14", "Experimentar nova prática com outras crianças.", "Responde bem a propostas lúdicas em grupo.")
decide(davi_c, "2026-09-18T10:00:00Z", ["Decisão: Em análise → Favorável", "Condições: Não → Sim", "Família: Aguardando → Confirmou interesse", "Participação: Não confirmada → Confirmada"], "Favorável.",
       state="Favorável", conditions="Sim", family="Confirmou interesse", participation="Confirmada", offerId="qa-off-cordas")
# Aguardando vaga (Caio): aprovação pedagógica sem vaga.
caio = ind("qa-c09-caio", "caio-g", "Encontro Musical", "Prof. Leandro Martins", "2026-09-16", "Ampliar repertório tocando com outros instrumentistas.", "Leitura de cifras estável.", care="Combinar o repertório com antecedência.")
decide(caio, "2026-09-19T15:00:00Z", ["Decisão: Em análise → Favorável", "Disponibilidade: Não registrada → Aguardando vaga"], "Indicação adequada; aguardar vaga numa turma compatível.",
       state="Favorável", availability="Aguardando vaga", availabilityReason="Encontro de Cordas sem vagas e sem outra turma compatível no momento")
# Não indicada neste momento (Davi · Sessão).
davi_s = ind("qa-c09-davi-sessao", "davi-v", "Sessão Musical", "Prof. Rafael Mendonça", "2026-09-10", "Preparar-se para tocar para outras pessoas.", "Começa a tocar peças curtas com apoio.")
decide(davi_s, "2026-09-12T09:00:00Z", ["Decisão: Em análise → Continuar em preparação"], "Retomar a indicação quando a peça estiver mais segura; por ora, seguir com a exploração lúdica em aula.",
       state="Continuar em preparação")
# Em análise (Léo · avaliar com a Coordenação).
leo = ind("qa-c09-leo", "leo-t", "Quero avaliar com a Coordenação", "Prof. Rafael Mendonça", "2026-09-13", "Fortalecer vínculo e participação.", "Demonstra intenção ao tocar em grupo na aula coletiva.", care="Criança de IM2: proposta curta e acolhedora.")
decide(leo, "2026-09-14T11:00:00Z", [], "Conversar com o professor sobre a experiência mais adequada.", state="Em análise")
# Complemento solicitado (Clara).
clara = ind("qa-c09-clara", "clara-im", "Prática de Banda", "Prof(a) Marina Alves", "2026-09-11", "Tocar com outras pessoas.", "Gosta de propostas rítmicas.", bandRole="Percussão leve")
decide(clara, "2026-09-12T14:00:00Z", ["Decisão: Em análise → Pedir complemento"], "Descrever como a proposta de banda se adapta à faixa etária da IM1.", state="Pedir complemento")
# Cancelada com motivo (Luiza).
luiza = ind("qa-c09-luiza", "luiza-b", "Sessão Musical", "Prof. André Siqueira", "2026-09-05", "Desenvolver segurança.", "Mantém pulso com o corpo.")
decide(luiza, "2026-09-09T10:00:00Z", ["Participação: Não confirmada → Cancelada"], "Família informou mudança de horário; indicação cancelada.", participation="Cancelada")
# Homônimo de outra carteira (Helena · Canto): indicação própria.
hc = ind("qa-c09-helena-canto", "helena-c", "Sessão Musical", "Profª Beatriz Nunes", "2026-09-12", "INDICACAO DA JORNADA DE CANTO", "Projeção vocal estável.")
d["indications"] = I + [bruno, ana, davi_c, caio, davi_s, leo, clara, luiza, hc]
json.dump(d, open("qa-state-c09.json", "w"), ensure_ascii=False)
print("ok", len(d["indications"]))
