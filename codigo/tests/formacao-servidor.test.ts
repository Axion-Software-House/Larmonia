// F2 · Conversão das respostas da Formação MIL para o mapa de registros das
// telas F (mesmas chaves do protótipo). As regras ficam no servidor
// (tests/fase1/formacao.test.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EU,
  chaveRegistro,
  ofertaComoOffer,
  registrosComoRecords,
  versaoAtual,
  type RegistroFormacaoServidor,
} from "../src/domain/formacao-servidor.ts";

const reg = (p: Partial<RegistroFormacaoServidor>): RegistroFormacaoServidor => ({
  tipo: "reflexao",
  ofertaId: "o1",
  professorId: "p1",
  versao: 1,
  campos: {},
  origem: "professor",
  autorNome: "Prof(a) Fictícia",
  registradoEm: "2026-12-11T10:00:00.000Z",
  ...p,
});

test("chaves do protótipo por tipo; encaminhamento por professor só na gestão", () => {
  const k = (p: Partial<RegistroFormacaoServidor>, porProf = false) => chaveRegistro(reg(p), () => EU, porProf);
  assert.equal(k({ tipo: "oferta", professorId: null }), "offer:o1");
  assert.equal(k({ tipo: "interesse" }), "interest:o1");
  assert.equal(k({ tipo: "aplicacao" }), "application:o1");
  assert.equal(k({ tipo: "formacao_externa", ofertaId: null }), "external:eu");
  assert.equal(k({ tipo: "validacao_externa", ofertaId: null }), "external-review:eu");
  assert.equal(k({ tipo: "encaminhamento" }), "referral:o1");
  assert.equal(chaveRegistro(reg({ tipo: "encaminhamento" }), (id) => id, true), "referral:o1:p1");
  assert.equal(chaveRegistro(reg({ tipo: "sintese", ofertaId: null }), (id) => id), "development:p1");
});

test("versões encadeadas em `previous`, com versão, data e autoria", () => {
  const records = registrosComoRecords(
    [
      reg({ versao: 2, campos: { "Minha reflexão": "nova" }, registradoEm: "2026-12-11T11:00:00.000Z" }),
      reg({ versao: 1, campos: { "Minha reflexão": "antiga" } }),
    ],
    [{ id: "o1", criadaEm: "", versoes: [reg({ tipo: "oferta", professorId: null, campos: { "Título": "MIL 01", Tipo: "Formação" } })] }],
    () => EU,
  );
  const r = records["reflection:o1"];
  assert.equal(r["Minha reflexão"], "nova");
  assert.equal(versaoAtual(r), 2);
  assert.equal((r.previous as Record<string, unknown>)["Minha reflexão"], "antiga");
  assert.equal(records["offer:o1"]["Título"], "MIL 01");
  assert.equal(versaoAtual(undefined), 0);
});

test("oferta no formato das telas", () => {
  assert.deepEqual(
    ofertaComoOffer({ id: "o1", criadaEm: "", versoes: [reg({ tipo: "oferta", campos: { "Título": "MIL", Tipo: "LPM", Objetivo: "Escuta" } })] }),
    { id: "o1", name: "MIL", type: "LPM", goal: "Escuta" },
  );
  assert.equal(ofertaComoOffer({ id: "o2", criadaEm: "", versoes: [] }).name, "Oferta sem título");
});
