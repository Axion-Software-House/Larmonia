/**
 * B2.3 · DN-03 (alternativa B ampliada): regra de emissão de orientação do
 * Núcleo Singular e composição do texto. Domínio, sem navegador.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ENCERRAR,
  NO_EMISSION_NOTE,
  singularEmission,
  singularOrientationText,
  type SingularPlanLike,
} from "../src/domain/singular-emission.ts";

const OLD: SingularPlanLike = {
  active: true,
  focus: "Retomada rítmica",
  plan: ["Contar a entrada em voz alta.", "Tocar primeiro com o professor."],
  level: "Nível 1 — Suporte consultivo",
  specialist: "Profª Marta Lins",
};
const same = {
  focus: "Retomada rítmica",
  plan: "Contar a entrada em voz alta.\nTocar primeiro com o professor.",
  level: "Nível 1 — Suporte consultivo",
  specialist: "Profª Marta Lins",
};
const adj = (over: Record<string, string> = {}) => ({ action: "Ajustar plano", ...same, ...over });

test("1 · ativação emite, sem comparação artificial", () => {
  const v = { action: "Ativar acompanhamento", ...same };
  const e = singularEmission(undefined, v);
  assert.deepEqual(e, { emit: true, reason: "ativacao", changed: [] });
  const t = singularOrientationText(undefined, v, e);
  assert.ok(t.startsWith("Acompanhamento Singular ativado."));
  assert.ok(t.includes("Estratégias para a aula:\nContar a entrada em voz alta."));
  assert.ok(!t.includes("→"));
});

test("2 · reabertura emite", () => {
  const v = { action: "Reabrir acompanhamento", ...same };
  const e = singularEmission({ ...OLD, active: false }, v);
  assert.deepEqual(e, { emit: true, reason: "reabertura", changed: [] });
  assert.ok(singularOrientationText(OLD, v, e).startsWith("Acompanhamento Singular reaberto."));
});

test("3 a 6 · cada campo relevante isolado emite e só ele aparece na síntese", () => {
  const cases: [Record<string, string>, string, string][] = [
    [{ focus: "Leitura de frases curtas" }, "focus", "Foco do acompanhamento: Leitura de frases curtas."],
    [{ plan: same.plan + "\nGravar a prática." }, "plan", "Estratégias para a aula atualizadas."],
    [{ level: "Nível 2 — Suporte compartilhado" }, "level", "Nível de suporte: Nível 1 — Suporte consultivo → Nível 2 — Suporte compartilhado."],
    [{ specialist: "Prof. Caio Reis" }, "specialist", "Especialista: Profª Marta Lins → Prof. Caio Reis."],
  ];
  for (const [over, field, line] of cases) {
    const v = adj(over);
    const e = singularEmission(OLD, v);
    assert.deepEqual(e, { emit: true, reason: "mudanca", changed: [field] }, field);
    const t = singularOrientationText(OLD, v, e);
    assert.ok(t.startsWith("Mudanças no acompanhamento:\n" + line), t);
    assert.equal(t.split("\n").filter((x) => x.includes("→") || x.startsWith("Foco") || x.endsWith("atualizadas.")).length, 1, "só o campo que mudou");
    assert.ok(t.includes("\n\nEstratégias para a aula:\n"), "estratégias vigentes ao fim");
  }
});

test("7 a 10 · sem mudança relevante não emite", () => {
  assert.equal(singularEmission(OLD, { action: "Manter acompanhamento", ...same }).emit, false, "7 manter");
  // Data, responsável e campos restritos não entram na regra: valores relevantes iguais.
  assert.equal(singularEmission(OLD, adj()).emit, false, "8 a 10 ajuste administrativo ou restrito");
  assert.ok(NO_EMISSION_NOTE.includes("sem enviar uma nova orientação"));
});

test("11 a 13 · alterações mistas: uma única orientação, só com o que é relevante", () => {
  const e11 = singularEmission(OLD, adj({ plan: "Nova estratégia." }));
  assert.deepEqual(e11.changed, ["plan"]);
  const v12 = adj({ level: "Nível 2 — Suporte compartilhado", specialist: "Prof. Caio Reis" });
  const e12 = singularEmission(OLD, v12);
  assert.deepEqual(e12.changed, ["level", "specialist"]);
  const t = singularOrientationText(OLD, v12, e12);
  assert.ok(t.includes("Nível de suporte: ") && t.includes("Especialista: "));
  assert.ok(!t.includes("Foco do acompanhamento") && !t.includes("atualizadas."), "não apresenta o que não mudou");
});

test("14 · encerrar não emite", () => {
  assert.deepEqual(singularEmission(OLD, { action: ENCERRAR, ...same }), { emit: false, reason: "", changed: [] });
});

test("especialista definido pela primeira vez: sem valor anterior inventado", () => {
  const v = adj({ specialist: "Prof. Caio Reis" });
  const old = { ...OLD, specialist: "" };
  const t = singularOrientationText(old, v, singularEmission(old, v));
  assert.ok(t.includes("Especialista: Prof. Caio Reis.") && !t.includes("→"));
});

test("plano antigo gravado como texto (compatibilidade)", () => {
  const old = { ...OLD, plan: same.plan };
  assert.equal(singularEmission(old, adj()).emit, false);
});
