"""Semente de demonstração para a C-12: parte de qa-state-c11.json e
acrescenta indicações de Recital nos cinco estados de leitura, decisões com
histórico, repertório, formação e uma realização, no formato do domínio.
Inclui uma indicação da edição 2025 só para verificar a independência entre
edições. Vale só na sessão do navegador de captura e QA; não são registros
reais."""
import json
d = json.load(open("qa-state-c11.json"))
C = "Ana Lima · Coordenação"
E26 = "Recital Larmonia 2026"
d["indications"] = [i for i in d["indications"] if not str(i.get("id", "")).startswith("qa-c12-")]
d["presentations"] = [p for p in d["presentations"] if not str(p.get("id", "")).startswith("qa-c12-")]
d["lessons"] = [l for l in d["lessons"] if not str(l.get("id", "")).startswith("qa-c12-")]


T = {"helena-v": "Prof. Rafael Mendonça", **d.get("coordination", {}).get("teachers", {})}


def ind(id, person, reading, author, date, edition=E26, **kw):
    r = {"id": "qa-c12-" + id, "type": "Recital / apresentação", "edition": edition, "reading": reading,
         "contribution": kw.pop("contribution", "Compartilhar a peça trabalhada no semestre com escuta coletiva."),
         "evidence": kw.pop("evidence", "Execução estável nas três últimas aulas."),
         "person": person, "date": date, "at": date + "T10:00:00Z", "author": T.get(person, author),
         "state": "Em análise", "participation": "Não confirmada", "history": []}
    r.update(kw)
    return r


def decide(r, at, justification, **changes):
    """Aplica uma decisão como o formulário faz: snapshot + transição."""
    labels = [("Decisão", "state", "Em análise"), ("Condições", "conditions", "Não"),
              ("Família", "family", "Aguardando"), ("Participação", "participation", "Não confirmada")]
    ch = []
    for label, k, empty in labels:
        if k in changes and (r.get(k) or empty) != changes[k]:
            ch.append(f"{label}: {r.get(k) or empty} → {changes[k]}")
    if "accompanimentPlan" in changes and r.get("accompanimentPlan", "") != changes["accompanimentPlan"]:
        ch.append("Acompanhamento necessário atualizado")
    snap = {k: v for k, v in r.items() if k != "history"}
    snap["transition"] = {"at": at, "author": C, "changes": ch, "justification": justification}
    r.update(changes)
    r["response"] = justification
    r["history"] = [snap] + r["history"]
    return r


confirm = dict(state="Favorável", conditions="Sim", family="Confirmou interesse", participation="Confirmada")

hc = ind("helena-c", "helena-c", "Apto para esta edição", "Prof(a) Marina Alves", "2026-09-14",
         contribution="Cantar em público a canção estudada no semestre.")
decide(hc, "2026-09-20T14:00:00Z", "Leitura favorável; família confirmou interesse.", **confirm)

bruno = ind("bruno", "bruno-v", "Apto com acompanhamento", "Prof(a) Marina Alves", "2026-09-15",
            care="Entrada no palco ao lado do professor; passagem de som antes do ensaio geral.")
decide(bruno, "2026-09-21T14:00:00Z", "Participa em dupla com acompanhamento combinado.",
       accompanimentPlan="Preparar a entrada no palco em duas aulas; o professor titular acompanha na coxia; próximo passo: ensaio geral de 03/10.",
       **confirm)
ana = ind("ana", "ana-v", "Apto para esta edição", "Prof(a) Marina Alves", "2026-09-15")
decide(ana, "2026-09-21T14:05:00Z", "Participa em dupla.", **confirm)

caio = ind("caio", "caio-g", "Continuar em preparação para outra oportunidade", "Prof(a) Rafael Nunes", "2026-09-16",
           contribution="Sustentar a peça inteira sem interrupções.")
decide(caio, "2026-09-22T14:00:00Z", "Segue a preparação em aula; nova leitura em outra oportunidade.", state="Continuar em preparação")

lia = ind("lia", "lia-t", "", "Prof(a) Júlia Prado", "2026-09-18", contribution="Primeira experiência de palco.", evidence="")
leo = ind("leo", "leo-t", "Avaliar com a Coordenação", "Prof(a) Júlia Prado", "2026-09-18")
decide(leo, "2026-09-23T14:00:00Z", "Pedimos o registro de duas aulas com a peça completa.", state="Pedir complemento")

luiza = ind("luiza", "luiza-b", "Apto para esta edição", "Prof(a) Rafael Nunes", "2026-09-17")
decide(luiza, "2026-09-22T15:00:00Z", "Leitura favorável; aguardando a resposta da família.", state="Favorável", conditions="Sim")

davi = ind("davi", "davi-v", "Apto para esta edição", "Prof(a) Marina Alves", "2026-09-10")
decide(davi, "2026-09-12T14:00:00Z", "Participação confirmada.", **confirm)

old = ind("helena-2025", "helena-v", "Continuar em preparação para outra oportunidade", "Prof(a) Marina Alves",
          "2025-09-10", edition="Recital Larmonia 2025")
decide(old, "2025-09-15T14:00:00Z", "EDICAO 2025 QA: seguir em preparação para a próxima edição.", state="Continuar em preparação")

lia25 = ind("lia-2025", "lia-t", "Apto para esta edição", "Profª Juliana Meireles", "2025-09-11", edition="Recital Larmonia 2025")
decide(lia25, "2025-09-16T14:00:00Z", "EDICAO 2025 QA: participação confirmada na edição 2025.", **confirm)

d["indications"] = [hc, bruno, ana, caio, lia, leo, luiza, davi, old, lia25] + d["indications"]


def pres(id, song, composer, duration, members, roles, formation, date, prep, **kw):
    r = {"id": "qa-c12-" + id, "edition": kw.pop("edition", E26), "song": song, "composer": composer, "arrangement": kw.pop("arrangement", ""),
         "duration": duration, "members": members, "roles": roles, "formation": formation, "eventDate": date,
         "preparation": prep, "accompaniment": kw.pop("accompaniment", ""), "care": kw.pop("care", ""),
         "reason": kw.pop("reason", ""), "author": T.get(members[0], "Prof(a) Marina Alves"), "version": 1, "previous": None}
    r.update(kw)
    return r


canto = pres("canto", "Canção do Rio QA", "Autoria tradicional", 150, ["helena-c"], {"helena-c": "Canto"}, "Solo",
             "10/10/2026", "Em ensaio")
duo1 = pres("duo", "Minueto em Sol QA", "Atribuído a C. Petzold", 160, ["bruno-v", "ana-v"],
            {"bruno-v": "Violino 1", "ana-v": "Violino 2"}, "Dupla", "A definir", "Em preparação")
duo = pres("duo", "Minueto em Sol QA", "Atribuído a C. Petzold", 170, ["bruno-v", "ana-v"],
           {"bruno-v": "Violino 1", "ana-v": "Violino 2"}, "Dupla", "09/10/2026", "Pronto para apresentação",
           accompaniment="Estante dupla no palco.", reason="Data definida e andamento ajustado.")
duo["version"] = 2
duo["previous"] = duo1
asa = pres("asa", "Asa Branca QA", "Luiz Gonzaga e Humberto Teixeira", 120, ["davi-v"], {"davi-v": "Violino"}, "Solo",
           "09/10/2026", "Realizada")
ciranda = pres("ciranda-2025", "Ciranda QA 2025", "Autoria tradicional", 110, ["lia-t"], {"lia-t": "Teclado"}, "Solo",
               "A definir", "Realizada", edition="Recital Larmonia 2025")
# Registro antigo, anterior ao vínculo com a edição: sem `edition`, não é atribuído.
antiga = pres("antiga", "Estudo antigo QA", "Autor QA", 100, ["caio-g"], {"caio-g": "Guitarra"}, "Solo", "A definir", "Em preparação")
del antiga["edition"]
d["presentations"] = [canto, duo, asa, ciranda, antiga] + d["presentations"]
d["lessons"] = d["lessons"] + [{
    "id": "qa-c12-real-asa", "occurrence": "experience-qa-c12-asa", "date": "2026-10-09", "author": C, "version": 1,
    "focus": "Experiência realizada · Asa Branca QA", "work": "Apresentação realizada no primeiro dia.", "evidence": "",
    "next": "", "members": [{"id": "davi-v", "presence": "Presente", "note": ""}]}, {
    "id": "qa-c12-real-ciranda", "occurrence": "experience-qa-c12-ciranda-2025", "date": "2025-10-10", "author": C, "version": 1,
    "focus": "Experiência realizada · Ciranda QA 2025", "work": "Apresentação realizada na edição 2025.", "evidence": "",
    "next": "", "members": [{"id": "lia-t", "presence": "Presente", "note": ""}]}]
json.dump(d, open("qa-state-c12.json", "w"), ensure_ascii=False)
print("ok", len(d["indications"]), len(d["presentations"]))
