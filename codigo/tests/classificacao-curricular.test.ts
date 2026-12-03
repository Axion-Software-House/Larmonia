// D-PD-25 (adendo da Direção de 03/12/2026) · Regra pura de classificação
// inicial por matrícula e referência de transição. Datas fictícias.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classificarMatricula,
  idadeEmMeses,
  normalizarData,
  referenciaAtingida,
  referenciaSeguinte,
} from "../src/domain/classificacao-curricular.ts";

const REF = "2026-12-03";
const c = (modalidade: Parameters<typeof classificarMatricula>[0]["modalidade"], nascimento: string | null) =>
  classificarMatricula({ modalidade, nascimento, referencia: REF });

test("D-PD-25 · idade em meses completos e datas do fornecedor", () => {
  assert.equal(normalizarData("2019-12-03"), "2019-12-03");
  assert.equal(normalizarData("03/12/2019"), "2019-12-03");
  assert.equal(normalizarData("2019-12-03T00:00:00-03:00"), "2019-12-03");
  for (const x of ["", "31/02/2019", "2019-13-01", null, 20191203]) assert.equal(normalizarData(x), null);
  assert.equal(idadeEmMeses("2019-12-03", REF), 84); // 7 anos no dia
  assert.equal(idadeEmMeses("2019-12-04", REF), 83); // véspera dos 7 anos
  assert.equal(idadeEmMeses("2027-01-01", REF), null);
});

test("D-PD-25 · IM1, IM2 e IM3 explícitas → KIDS na etapa; idade fora da faixa só alerta", () => {
  assert.deepEqual(c("im1", "2025-06-03"), { classificada: true, nucleoId: "kids", etapa: "IM1", alertas: [] });
  assert.deepEqual(c("im2", "2023-12-03"), { classificada: true, nucleoId: "kids", etapa: "IM2", alertas: [] });
  assert.deepEqual(c("im3", "2022-06-03"), { classificada: true, nucleoId: "kids", etapa: "IM3", alertas: [] });
  assert.deepEqual(c("im2", "2019-01-01"), {
    classificada: true, nucleoId: "kids", etapa: "IM2", alertas: ["idade_fora_da_referencia_im"],
  });
  assert.deepEqual(c("im1", null), {
    classificada: true, nucleoId: "kids", etapa: "IM1", alertas: ["sem_data_nascimento"],
  });
});

test("D-PD-25 · regular: 5–6 anos Base Musical; 7+ Formação Musical 7+; fora disso, análise", () => {
  assert.equal((c("regular", "2021-12-03") as { nucleoId: string }).nucleoId, "base-musical"); // 5
  assert.equal((c("regular", "2019-12-04") as { nucleoId: string }).nucleoId, "base-musical"); // 6a11m
  assert.equal((c("regular", "2019-12-03") as { nucleoId: string }).nucleoId, "formacao-musical-7");
  assert.deepEqual(c("regular", "2021-12-04"), { classificada: false, motivo: "idade_abaixo_da_base_musical" });
  assert.deepEqual(c("regular", null), { classificada: false, motivo: "sem_data_nascimento" });
  assert.deepEqual(c("nao_contemplada", "2010-01-01"), { classificada: false, motivo: "modalidade_nao_contemplada" });
  assert.deepEqual(c(null, "2010-01-01"), { classificada: false, motivo: "sem_modalidade" });
});

test("D-PD-25 · referência da etapa seguinte é só sinal", () => {
  assert.deepEqual(referenciaSeguinte("base-musical", null), { idadeMeses: 84, nucleoId: "formacao-musical-7", etapa: null });
  assert.deepEqual(referenciaSeguinte("kids", "IM3"), { idadeMeses: 60, nucleoId: "base-musical", etapa: null });
  assert.equal(referenciaSeguinte("formacao-musical-7", null), null);
  assert.equal(referenciaAtingida("base-musical", null, "2019-12-04", REF), null);
  assert.equal(referenciaAtingida("base-musical", null, "2019-12-03", REF)?.nucleoId, "formacao-musical-7");
  assert.equal(referenciaAtingida("base-musical", null, null, REF), null);
});
