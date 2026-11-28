"""Semente de demonstração para a C-13: parte de qa-state-c12.json e
acrescenta ofertas de Encontros e Sessões com condição de acesso, histórico
próprio, participantes vinculados (confirmados, aguardando e cancelados) e
um homônimo em outra Jornada, no formato do domínio. Vale só na sessão do
navegador de captura e QA; não são registros reais."""
import json
d = json.load(open("qa-state-c12.json"))
C = "Ana Lima · Coordenação"
T = {"helena-v": "Prof. Rafael Mendonça", **d.get("coordination", {}).get("teachers", {})}
offers = d["coordination"].setdefault("offers", [])
offers[:] = [o for o in offers if not str(o.get("id", "")).startswith("qa-c13-")]
d["indications"] = [i for i in d["indications"] if not str(i.get("id", "")).startswith("qa-c13-")]
# A oferta realizada da C-09 ganha o histórico de gestão já previsto no domínio.
for o in offers:
    if o["id"] == "qa-off-setembro" and not o.get("history"):
        o["history"] = [{"state": "Inscrições encerradas", "capacity": "6", "date": "2026-09-12", "time": "10:00",
                         "group": "Turma de setembro", "note": "HISTORICO ENCONTRO QA: inscrições encerradas.",
                         "at": "2026-09-10T12:00:00Z", "author": C},
                        {"state": "Realizada", "capacity": "6", "date": "2026-09-12", "time": "10:00",
                         "group": "Turma de setembro", "note": "HISTORICO ENCONTRO QA: encontro realizado.",
                         "at": "2026-09-13T12:00:00Z", "author": C}]


def offer(id, title, type, objective, audience, access, conditions, date, time, capacity, group, state="Aberta", **kw):
    r = {"id": "qa-c13-" + id, "title": title, "type": type, "objective": objective, "audience": audience,
         "access": access, "conditions": conditions, "date": date, "time": time, "capacity": str(capacity),
         "group": group, "state": state, "at": kw.pop("at", "2026-10-01T12:00:00Z"), "author": C, "history": kw.pop("history", [])}
    r.update(kw)
    return r


cordasB = offer("cordas-b", "Encontro de Cordas B QA", "Encontro Musical", "Escuta compartilhada e afinação coletiva.",
                "Formação Musical; violino ou viola; leitura de cordas iniciada.", "Incluído",
                "Incluído na mensalidade da Jornada.", "2026-11-21", "10:00", 3, "Cordas B")
perc = offer("percussao", "Encontro de Percussão QA", "Encontro Musical", "", "Base Musical e Formação Musical; bateria.",
             "Exceção", "Exceção registrada pela Coordenação para a turma piloto.", "2026-11-28", "14:00", 4, "Percussão piloto")
sess = offer("improviso", "Sessão de Improvisação QA", "Sessão Musical", "Criar frases curtas sobre uma base harmônica.",
             "Formação Musical; teclado ou violão; escala maior consolidada.", "",
             "REGRA SESSAO QA: participação semanal por adesão da família.", "2026-10-20", "16:00", 3, "Sessão C",
             state="Cancelada",
             history=[{"state": "Cancelada", "capacity": "3", "date": "2026-10-20", "time": "16:00", "group": "Sessão C",
                       "note": "HISTORICO SESSAO QA: cancelada por falta de quórum.", "at": "2026-10-15T12:00:00Z", "author": C}])
offers += [cordasB, perc, sess]


def indication(id, person, type, contribution, evidence, author, date, **kw):
    r = {"id": "qa-c13-" + id, "type": type, "edition": "", "contribution": contribution, "evidence": evidence,
         "care": kw.pop("care", ""), "person": person, "date": date, "at": date + "T13:00:00Z",
         "author": T.get(person, author), "state": "Em análise", "participation": "Não confirmada", "history": []}
    r.update(kw)
    return r


def decide(r, at, text, **ch):
    snap = {k: v for k, v in r.items() if k != "history"}
    labels = [("Decisão", "state", "Em análise"), ("Condições", "conditions", "Não"),
              ("Família", "family", "Aguardando"), ("Participação", "participation", "Não confirmada")]
    changes = [f"{l}: {r.get(k) or e} → {ch[k]}" for l, k, e in labels if k in ch and (r.get(k) or e) != ch[k]]
    snap["transition"] = {"at": at, "author": C, "changes": changes, "justification": text}
    r.update(ch)
    r["response"] = text
    r["history"] = [snap] + r["history"]
    return r


ok = dict(state="Favorável", conditions="Sim", family="Confirmou interesse")
hv = indication("helena-v", "helena-v", "Encontro Musical", "Tocar em grupo de cordas.", "Afinação estável em duetos.",
                "Prof. Rafael Mendonça", "2026-10-05")
decide(hv, "2026-10-08T12:00:00Z", "Confirmada no Encontro de Cordas B.", offerId="qa-c13-cordas-b", participation="Confirmada", **ok)
an = indication("ana-v", "ana-v", "Encontro Musical", "Ampliar a escuta em conjunto.", "Participação ativa no Encontro de setembro.",
                "Profª Larissa Prado", "2026-10-06", care="Chegar 10 minutos antes para afinar.")
decide(an, "2026-10-09T12:00:00Z", "Favorável; aguardando resposta da família.", offerId="qa-c13-cordas-b", state="Favorável", conditions="Sim")
lt = indication("lia-sessao", "lia-t", "Sessão Musical", "Criar frases curtas ao teclado.", "Improvisa sobre duas notas com segurança.",
                "Profª Juliana Meireles", "2026-10-02")
decide(lt, "2026-10-05T12:00:00Z", "Confirmada na Sessão de Improvisação.", offerId="qa-c13-improviso", participation="Confirmada", **ok)
lt_prev = dict(lt)
decide(lt, "2026-10-15T12:00:00Z", "HISTORICO SESSAO QA: sessão cancelada.", participation="Cancelada")
d["indications"] = [hv, an, lt] + d["indications"]
json.dump(d, open("qa-state-c13.json", "w"), ensure_ascii=False)
print("ok", len(offers), len([i for i in d["indications"] if i["type"] in ("Encontro Musical", "Sessão Musical")]))
