"""Semente de demonstração para a C-10: parte de qa-state-c09.json e
acrescenta inconsistências (P-14), ações da Coordenação e retornos do
Atendimento (A-01), no formato do domínio. Só vale na sessão do navegador de
captura e QA; não são registros reais."""
import json
d = json.load(open("qa-state-c09.json"))
C = "Ana Lima · Coordenação"
def issue(id, person, kind, author, date, text, **kw):
    r = {"id": id, "person": person, "kind": kind, "issue": kind, "name": kw.pop("name", ""), "description": text, "text": text,
         "date": date, "at": date + "T10:15:00Z", "author": author, "destination": "Equipe administrativa", "state": "Aguardando conferência", "history": []}
    r.update(kw); return r
def act(r, at, action, text, to, author=C):
    r["history"].append({"text": text, "action": action, "at": at, "author": author, "from": r["state"], "to": to})
    r["state"] = to; r["response"] = text
    if action == "Encaminhar ao Atendimento": r["destination"] = "Atendimento"
def ops(key, versions):
    prev = None
    for n, (at, sit, ret) in enumerate(versions, 1):
        prev = {"Situação": sit, "Retorno para a coordenação": ret, "version": n, "at": at, "author": "Atendimento", "previous": prev}
    d.setdefault("institutional", {})["ops:" + key] = prev
    return prev
I = [x for x in d.get("inconsistencies", []) if not str(x.get("id", "")).startswith("qa-c10-")]
caio = issue("qa-c10-caio", "caio-g", "Professor vinculado", "Prof. Leandro Martins", "2026-09-10", "No Portal aparece outro professor como responsável; a família foi informada de que as aulas continuam comigo.")
act(caio, "2026-09-11T11:30:00Z", "Encaminhar ao Atendimento", "Conferir no Emusys o professor do vínculo desta matrícula.", "Aguardando Atendimento")
o = ops("qa-c10-caio", [("2026-09-12T09:00:00Z", "Em conferência no Emusys", "Conferindo o vínculo com a secretaria.")])
caio.update(operationalStatus=o["Situação"], operationalReturn=o["Retorno para a coordenação"], operationalAt=o["at"])
bruno = issue("qa-c10-bruno", "bruno-v", "Modalidade", "Profª Clara Antunes", "2026-09-08", "A modalidade no Portal está como Violino, mas o aluno migrou para Viola no início do semestre.")
act(bruno, "2026-09-09T10:00:00Z", "Encaminhar ao Atendimento", "Conferir a modalidade da matrícula no Emusys.", "Aguardando Atendimento")
o = ops("qa-c10-bruno", [("2026-09-10T09:00:00Z", "Em conferência no Emusys", "Em conferência."), ("2026-09-12T16:00:00Z", "Correção na origem concluída", "Modalidade ajustada no Emusys; aguardar a atualização no Portal.")])
bruno.update(operationalStatus=o["Situação"], operationalReturn=o["Retorno para a coordenação"], operationalAt=o["at"])
davi = issue("qa-c10-davi", "davi-v", "Situação da matrícula", "Prof. Rafael Mendonça", "2026-09-02", "A matrícula aparece como trancada, mas o aluno segue frequentando as aulas.")
act(davi, "2026-09-03T10:00:00Z", "Encaminhar ao Atendimento", "Conferir a situação da matrícula no Emusys.", "Aguardando Atendimento")
o = ops("qa-c10-davi", [("2026-09-05T15:00:00Z", "Correção na origem concluída", "Situação corrigida no Emusys.")])
davi.update(operationalStatus=o["Situação"], operationalReturn=o["Retorno para a coordenação"], operationalAt=o["at"])
act(davi, "2026-09-08T09:00:00Z", "Confirmar sincronização", "Conferido no Portal: a Jornada segue ativa.", "Sincronização conferida")
davi["syncCheckedAt"] = "2026-09-08T09:00:00Z"
ana = issue("qa-c10-ana", "ana-v", "Horário", "Profª Larissa Prado", "2026-08-25", "A aula de quinta aparece às 15h, mas foi remanejada para as 16h.")
act(ana, "2026-08-26T10:00:00Z", "Encaminhar ao Atendimento", "Conferir a grade no Emusys.", "Aguardando Atendimento")
o = ops("qa-c10-ana", [("2026-08-28T10:00:00Z", "Correção na origem concluída", "Grade ajustada no Emusys.")])
ana.update(operationalStatus=o["Situação"], operationalReturn=o["Retorno para a coordenação"], operationalAt=o["at"])
act(ana, "2026-09-01T10:00:00Z", "Confirmar sincronização", "Horário conferido no Portal.", "Sincronização conferida"); ana["syncCheckedAt"] = "2026-09-01T10:00:00Z"
act(ana, "2026-09-01T10:30:00Z", "Encerrar após conferência", "Divergência tratada e conferida.", "Encerrada")
ghost = issue("qa-c10-ghost", None, "Aluno não aparece", "Prof(a) Marina Alves", "2026-09-12", "Aluna nova de Violino não aparece na minha lista.", name="Helena Duarte")
canto = issue("qa-c10-canto", "helena-c", "Horário", "Profª Beatriz Nunes", "2026-09-11", "DIVERGENCIA DA JORNADA DE CANTO: aula de sábado não aparece.")
d["inconsistencies"] = I + [caio, bruno, davi, ana, ghost, canto]
json.dump(d, open("qa-state-c10.json", "w"), ensure_ascii=False)
print("ok", len(d["inconsistencies"]))
