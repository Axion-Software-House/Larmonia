"""Semente de demonstração para a C-08: parte de qa-state-c06-c07.json e
acrescenta mapas de nivelamento (P-08), análises das tarefas do ciclo de
Nivelamento (C-06) e observações MISA (P-16), no formato do domínio. Só vale
na sessão do navegador de captura e QA; não são registros reais."""
import json, os
here = os.path.dirname(os.path.abspath(__file__))
ped = "../codigo/src/data/pedagogy.json" if os.path.exists("../codigo/src/data/pedagogy.json") else "/home/claude/work2/base/codigo/src/data/pedagogy.json"
M = json.load(open(ped))["matrices"]
d = json.load(open("qa-state-c06-c07.json"))
C = "Ana Lima · Coordenação"
def sig(c):
    return json.dumps([c["state"], c.get("reason", ""), c.get("duration") or "Temporária", c.get("review", "")], ensure_ascii=False, separators=(",", ":"))
def reviewed():
    return {f"{n}-{a}": True for n in range(5) for a in (1, 2)}
def fill(inst, plan):
    """plan: {(nível, dimensão): [leitura por critério]} (None = Não observado)."""
    out = {}
    for (n, a), states in plan.items():
        cols = M[inst][n]["columns"][a]
        for i, s in enumerate(states[: len(cols)]):
            if s: out[f"{n}-{a}-{i}"] = {"state": s}
    return out
CS, AL, ED = "Consolidado", "Alcançado", "Em desenvolvimento"
maps = d.setdefault("maps", {})

# Helena Duarte · Violino (Formação): versão 2 em conferência; v1 devolvida no Conteúdo Técnico.
h1 = fill("Violino", {(0, 1): [CS]*6, (0, 2): [CS]*6, (1, 1): [AL, AL, ED], (1, 2): [AL, ED]})
h2 = fill("Violino", {(0, 1): [CS]*6, (0, 2): [CS]*6, (1, 1): [AL, AL, AL, AL, ED], (1, 2): [AL, AL, AL, ED], (2, 1): [ED]})
h2["1-2-4"] = {"state": "Não aplicável", "reason": "O repertório trabalhado neste momento da Jornada não exige este recurso técnico neste ciclo.", "duration": "Temporária", "review": "2026-11-15"}
notes_h = {"1": "Boa resposta na condução melódica e independência rítmica consolidada nas aulas práticas; mantém pulso estável em melodias com saltos.",
           "2": "Trabalho contínuo de arco em cordas soltas e trocas de corda; tensão residual em andamentos rápidos, estável em andamentos moderados."}
maps["helena-v"] = {"contents": h2, "notes": notes_h, "reviewed": reviewed(), "version": 2, "date": "2026-09-12", "author": "Prof. Rafael Mendonça",
                    "previous": {"contents": h1, "notes": {"1": notes_h["1"], "2": "Trabalho contínuo de arco em cordas soltas."}, "reviewed": reviewed(), "version": 1, "date": "2026-09-03", "author": "Prof. Rafael Mendonça", "previous": None}}

# Caio Mendes · Guitarra (Formação): versão 1 validada; exceção permanente validada.
c1 = fill("Guitarra", {(0, 1): [CS]*6, (0, 2): [CS]*6, (1, 1): [CS, AL, AL], (1, 2): [AL, AL]})
c1["2-2-1"] = {"state": "Não aplicável", "reason": "Recurso fora do repertório escolhido para esta modalidade na Jornada.", "duration": "Permanente"}
c1["2-2-1"]["validation"] = {"state": "Validado", "note": "Justificativa coerente com o repertório.", "signature": sig(c1["2-2-1"]), "at": "2026-09-08T14:00:00Z", "author": C}
c1["2-2-1"]["validationHistory"] = [{"state": "Validado", "note": "Justificativa coerente com o repertório.", "at": "2026-09-08T14:00:00Z", "author": C}]
maps["caio-g"] = {"contents": c1, "notes": {"1": "Leitura de cifras estável e boa percepção de forma nas músicas trabalhadas.", "2": "Palhetada alternada regular em andamento moderado."},
                  "reviewed": reviewed(), "version": 1, "date": "2026-09-06", "author": "Prof. Leandro Martins", "previous": None}

# Bruno Rocha · Violino (Formação): versão 1 em conferência; exceção temporária validada com revisão já passada.
b1 = fill("Violino", {(0, 1): [CS]*6, (0, 2): [CS, CS, CS, AL], (1, 1): [ED, ED]})
b1["0-2-5"] = {"state": "Não aplicável", "reason": "Recurso retomado depois da adaptação ao novo instrumento.", "duration": "Temporária", "review": "2026-10-01"}
b1["0-2-5"]["validation"] = {"state": "Validado", "note": "Exceção temporária conferida.", "signature": sig(b1["0-2-5"]), "at": "2026-09-09T10:00:00Z", "author": C}
b1["0-2-5"]["validationHistory"] = [{"state": "Validado", "note": "Exceção temporária conferida.", "at": "2026-09-09T10:00:00Z", "author": C}]
maps["bruno-v"] = {"contents": b1, "notes": {"1": "Reconhece frases e respirações musicais nas peças do nível 1."}, "reviewed": reviewed(),
                   "version": 1, "date": "2026-09-11", "author": "Profª Clara Antunes", "previous": None}

# Davi Melo · Violino (Base Musical): versão 1 devolvida no Conteúdo Musical.
maps["davi-v"] = {"contents": fill("Violino", {(0, 1): [AL, ED, ED], (0, 2): [AL, AL, ED]}),
                  "notes": {"1": "Explora sons graves e agudos em brincadeiras de pergunta e resposta.", "2": "Segura o arco com apoio e produz som em cordas soltas."},
                  "reviewed": reviewed(), "version": 1, "date": "2026-09-08", "author": "Prof. Rafael Mendonça", "previous": None}

# Homônimo: Helena Duarte · Canto (outra carteira). Não pode aparecer na Jornada de Violino.
maps["helena-c"] = {"contents": fill("Canto", {(0, 1): [CS, CS]}), "notes": {"1": "REGISTRO DA JORNADA DE CANTO"}, "reviewed": reviewed(),
                    "version": 1, "date": "2026-09-07", "author": "Profª Beatriz Nunes", "previous": None}

# Análises das tarefas do ciclo de Nivelamento (C-06).
for c in d["coordination"]["cycles"]:
    if c["id"] != "cic-niv-2026-2": continue
    for t in c["tasks"]:
        if t["pid"] == "helena-v":
            r = {"state": "Devolvido para ajuste", "note": "Detalhar a evidência das trocas de corda em andamento moderado.", "dimension": "Conteúdo Técnico", "version": 1, "at": "2026-09-05T13:15:00Z", "author": C}
            t["review"] = r; t["history"] = [{"decision": r["state"], "note": r["note"], "dimension": r["dimension"], "version": 1, "at": r["at"], "author": C}]
        if t["pid"] == "caio-g":
            r = {"state": "Concluído", "note": "Leitura fundamentada nas duas dimensões.", "version": 1, "at": "2026-09-09T15:00:00Z", "author": C}
            t["review"] = r; t["history"] = [{"decision": r["state"], "note": r["note"], "version": 1, "at": r["at"], "author": C}]
        if t["pid"] == "davi-v":
            r = {"state": "Devolvido para ajuste", "note": "Descrever, com exemplos da aula, como a exploração sonora aparece no repertório lúdico.", "dimension": "Conteúdo Musical", "version": 1, "at": "2026-09-10T09:30:00Z", "author": C}
            t["review"] = r; t["history"] = [{"decision": r["state"], "note": r["note"], "dimension": r["dimension"], "version": 1, "at": r["at"], "author": C}]

# Observações MISA (P-16) para uma criança de IM2.
ev = d["professor"].setdefault("approved", {}).setdefault("evolution", [])
ev[:] = [e for e in ev if not str(e.get("id", "")).startswith("qa-c08-")]
ev.append({"id": "qa-c08-ev-1", "person": "lia-t", "stage": "IM2", "reference": "Mantém pulsação com o corpo.", "dimensions": ["Movimento", "Som"],
           "text": "Acompanhou a pulsação com passos e palmas durante a canção.", "support": "Canção com gestos e pausa combinada.",
           "next": "Convidar a criança a conduzir a pulsação do grupo.", "date": "2026-09-11", "at": "2026-09-11T15:00:00Z", "author": "Profª Juliana Meireles"})
json.dump(d, open("qa-state-c08.json", "w"), ensure_ascii=False)
print("ok")
