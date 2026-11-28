"""Semente de demonstração para a C-11: parte de qa-state-c10.json e
acrescenta acompanhamentos Singular versionados e o pedido de apoio vinculado
(orientações e retorno do professor), no formato do domínio. Só vale na
sessão do navegador de captura e QA; não são registros reais."""
import json
d = json.load(open("qa-state-c10.json"))
C = "Ana Lima · Coordenação"
L1 = "Nível 1 — Suporte consultivo"; L2 = "Nível 2 — Adaptação pedagógica integrada"
def ver(n, prev, active, at, decision, **kw):
    v = {"active": active, "level": L1, "specialist": "Profª Marta Lins", "focus": "", "plan": [], "responsible": C, "review": "",
         "note": "", "since": kw.pop("since", "2026-09-02"), "at": at, "version": n, "previous": prev, "decision": decision, "author": C}
    v.update(kw); return v
S = d["professor"].setdefault("singular", {})
for k in list(S):
    if str(S[k].get("supportId", "")).startswith("qa-c11-"): del S[k]
d["supports"] = [x for x in d["supports"] if not str(x.get("id", "")).startswith("qa-c11-")]
plan = ["Apresentar uma proposta por vez, com demonstração no instrumento antes da explicação.",
        "Anunciar a transição para a próxima atividade com antecedência.",
        "Pausa combinada a cada bloco de prática."]
h1 = ver(1, None, True, "2026-09-02T12:00:00Z", "Ativar acompanhamento", supportId="qa-c11-sup-helena",
         barrier="BARREIRA RESTRITA QA: interrompe a atividade quando recebe duas instruções seguidas; retoma quando a proposta é dividida em passos.",
         focus="Sustentar propostas musicais sequenciais com autonomia.", plan=plan[:2], review="2026-09-30",
         note="NOTA RESTRITA QA: abertura após escuta do professor titular.", jointDecision="DECISAO CONJUNTA RESTRITA QA: titular, especialista e coordenação.",
         familyCommunication="COMUNICACAO FAMILIA RESTRITA QA: conversa presencial em 03/09/2026.", **{"from": "Sem acompanhamento", "to": "Em acompanhamento"})
h2 = ver(2, h1, True, "2026-09-10T15:00:00Z", "Ajustar plano", supportId="qa-c11-sup-helena", barrier=h1["barrier"], focus=h1["focus"], plan=plan,
         review="2026-10-15", note="NOTA RESTRITA QA: inclusão da pausa combinada.", jointDecision=h1["jointDecision"], familyCommunication=h1["familyCommunication"],
         **{"from": "Em acompanhamento", "to": "Em acompanhamento"})
S["helena-v"] = h2
dv = ver(1, None, True, "2026-08-20T12:00:00Z", "Ativar acompanhamento", since="2026-08-20", supportId="qa-c11-sup-davi", level=L2,
         barrier="Dispersa em propostas longas sem referência visual.", focus="Ampliar a permanência em propostas curtas.", plan=["Roteiro visual da aula."],
         review="2026-09-01", note="Abertura.", jointDecision="Titular e coordenação.", familyCommunication="Família informada em 21/08/2026.", **{"from": "Sem acompanhamento", "to": "Em acompanhamento"})
S["davi-v"] = dv
c1 = ver(1, None, True, "2026-07-01T12:00:00Z", "Ativar acompanhamento", since="2026-07-01", supportId="qa-c11-sup-caio", focus="Retomar a regularidade de estudo.",
         plan=["Metas semanais curtas."], review="2026-08-15", note="Abertura.", jointDecision="Titular e coordenação.", familyCommunication="Família informada.",
         **{"from": "Sem acompanhamento", "to": "Em acompanhamento"})
S["caio-g"] = ver(2, c1, False, "2026-08-20T12:00:00Z", "Encerrar acompanhamento", since="2026-07-01", supportId="qa-c11-sup-caio", focus=c1["focus"], plan=c1["plan"],
                  review="2026-08-15", note="Objetivo alcançado; o aluno segue no núcleo de origem.", jointDecision=c1["jointDecision"], familyCommunication=c1["familyCommunication"],
                  **{"from": "Em acompanhamento", "to": "Encerrado"})
l1 = ver(1, None, True, "2026-06-01T12:00:00Z", "Ativar acompanhamento", since="2026-06-01", supportId="qa-c11-sup-luiza", focus="Participar das propostas em grupo.",
         plan=["Combinar o tempo de cada proposta."], review="2026-07-01", note="Abertura.", jointDecision="Titular e coordenação.", familyCommunication="Família informada.",
         **{"from": "Sem acompanhamento", "to": "Em acompanhamento"})
l2 = ver(2, l1, False, "2026-07-05T12:00:00Z", "Encerrar acompanhamento", since="2026-06-01", supportId="qa-c11-sup-luiza", focus=l1["focus"], plan=l1["plan"], review="2026-07-01",
         note="Encerrado após revisão.", **{"from": "Em acompanhamento", "to": "Encerrado"})
S["luiza-b"] = ver(3, l2, True, "2026-09-08T12:00:00Z", "Reabrir acompanhamento", since="2026-06-01", supportId="qa-c11-sup-luiza", focus=l1["focus"], plan=l1["plan"],
                   review="2026-10-20", note="Retomado a pedido do professor.", jointDecision="Titular, especialista e coordenação.", familyCommunication="Família informada em 08/09/2026.",
                   **{"from": "Encerrado", "to": "Em acompanhamento"})
def sup(id, pid, log, state="Em acompanhamento"):
    return {"id": id, "person": pid, "members": [pid], "kind": "Acompanhamento Singular", "context": S[pid]["focus"], "strategies": [], "priority": "Preciso de orientação",
            "state": state, "deadline": S[pid]["review"], "responsible": C, "nextActor": "Ação da coordenação", "log": log}
d["supports"] += [
    sup("qa-c11-sup-helena", "helena-v", [
        {"text": "\n".join(plan[:2]), "kind": "orientation", "author": C, "responsible": C, "at": "2026-09-02T12:00:00Z"},
        {"text": "Ajudou parcialmente · A demonstração antes da explicação funcionou; ainda hesita nas trocas de atividade.", "outcome": "Ajudou parcialmente",
         "at": "2026-09-08T18:00:00Z", "author": "Prof(a) Marina Alves", "kind": "teacher-return"},
        {"text": "\n".join(plan), "kind": "orientation", "author": C, "responsible": C, "at": "2026-09-10T15:00:00Z"}]),
    sup("qa-c11-sup-davi", "davi-v", [{"text": "Roteiro visual da aula.", "kind": "orientation", "author": C, "responsible": C, "at": "2026-08-20T12:00:00Z"}]),
    sup("qa-c11-sup-caio", "caio-g", [{"text": "Metas semanais curtas.", "kind": "orientation", "author": C, "responsible": C, "at": "2026-07-01T12:00:00Z"}], state="Concluído"),
    sup("qa-c11-sup-luiza", "luiza-b", [{"text": "Combinar o tempo de cada proposta.", "kind": "orientation", "author": C, "responsible": C, "at": "2026-09-08T12:00:00Z"}]),
]
json.dump(d, open("qa-state-c11.json", "w"), ensure_ascii=False)
print("ok", len(S))
