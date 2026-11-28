"""Semente de demonstração para a C-14: parte de qa-state-c13.json e
acrescenta substituições (programada, em vigor e encerrada), uma troca
definitiva com pendências registradas e uma concessão da Direção (D-03), no
formato do domínio. Vale só na sessão do navegador de captura e QA; não são
registros reais."""
import json
d = json.load(open("qa-state-c13.json"))
C = "Coordenação"
co = d["coordination"]
co["transitions"] = [t for t in co.get("transitions", []) if not str(t.get("id", "")).startswith("qa-c14-")]


def tr(id, pid, type, teacher, previous, start, end, occ, note, reason, at, pending=None):
    return {"id": "qa-c14-" + id, "pid": pid, "type": type, "teacher": teacher, "previous": previous, "start": start,
            "end": end, "occurrences": occ, "note": note, "reason": reason, "at": at, "author": C,
            **({"pending": pending} if pending is not None else {})}


co["transitions"] += [
    tr("sub-lia", "lia-t", "Substituição pontual", "Prof. Leandro Martins", "Profª Juliana Meireles", "2026-09-01",
       "2026-09-09", ["a3"], "SUBSTITUICAO ENCERRADA QA: manter a rotina de leitura rítmica.", "Afastamento pontual da titular.",
       "2026-08-29T12:00:00Z",
       [{"kind": "Pendências do professor (P-11)", "count": 1, "detail": "Registro de aula pendente"}]),
    tr("sub-davi", "davi-v", "Substituição pontual", "Profª Juliana Meireles", "Prof. Rafael Mendonça", "2026-09-12",
       "2026-09-16", ["p-a5"], "SUBSTITUICAO EM VIGOR QA: retomar a peça curta do Momento Atual.", "Licença curta do titular.",
       "2026-09-11T12:00:00Z"),
    tr("sub-luiza", "luiza-b", "Substituição pontual", "Prof(a) Marina Alves", "Prof. André Siqueira", "2026-09-15",
       "2026-09-20", ["p-a6"], "SUBSTITUICAO PROGRAMADA QA: foco em pulso e independência.", "Viagem institucional do titular.",
       "2026-09-13T12:00:00Z"),
    tr("def-bruno", "bruno-v", "Troca definitiva", "Prof. André Siqueira", "Profª Clara Antunes", "2026-09-12", "",
       ["p-a7"], "TROCA DEFINITIVA QA: continuidade do repertório de cordas.", "Redistribuição de carteira.",
       "2026-09-10T12:00:00Z",
       [{"kind": "Pedidos de apoio em aberto (P-06)", "count": 1, "detail": "Acompanhamento"},
        {"kind": "Experiências em andamento (C-09)", "count": 2, "detail": "Encontro Musical, Recital / apresentação"}]),
]
co.setdefault("teachers", {})["bruno-v"] = "Prof. André Siqueira"
inst = d.setdefault("institutional", {})
inst["access:Profª Juliana Meireles"] = {
    "Papel": "Professor substituto", "Escopo": "Davi Melo · Violino", "Início": "2026-09-12", "Expiração": "2026-09-16",
    "Situação": "Ativo", "Justificativa": "JUSTIFICATIVA RESTRITA DIRECAO QA", "author": "Priscilla · Direção (demonstração)",
    "at": "2026-09-11T15:00:00Z", "version": 1}
json.dump(d, open("qa-state-c14.json", "w"), ensure_ascii=False)
print("ok", len(co["transitions"]))
