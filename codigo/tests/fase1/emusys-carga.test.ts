// G-03 · Carga inicial controlada a partir do Emusys, sobre o banco
// descartável. SOMENTE simulador e dados sintéticos: nenhuma chamada ao
// Emusys, nenhuma credencial real.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import { criarSimulador, TOKEN_SINTETICO } from "../fixtures/emusys-simulador.ts";
import { criarConectorEmusys } from "../../src/server/servicos/emusys/cliente.ts";
import { mapearDisciplina } from "../../src/server/servicos/emusys/configuracao.ts";
import {
  executarCarga,
  lerPlanilhaPreenchida,
  levantarPlanilha,
  planilhaCsv,
} from "../../src/server/servicos/emusys/carga.ts";
import {
  chamadaCargaAutorizada,
  executarCargaHttp,
  nomesDaPlanilha,
  obterPlanilha,
} from "../../src/server/servicos/emusys/carga-http.ts";
import { registrarProfissional } from "../../src/server/servicos/profissionais.ts";
import { criarConta } from "../../src/server/servicos/contas.ts";

let db: BancoTeste;
const P: Record<string, string> = {};
let n = 0;
const pedido = (decididoPor = P.direcao) => ({
  chaveOperacao: "teste-g03-" + ++n,
  decididoPor,
});
const conector = (matriculas?: unknown[]) =>
  criarConectorEmusys({
    transporte: criarSimulador(matriculas ? { matriculas } : {}).transporte,
    obterCredencial: () => TOKEN_SINTETICO,
    esperar: async () => {},
    tentativas429: 1,
    intervaloMinimoMs: 0,
  });
const contar = async (sql: string, p: unknown[] = []) =>
  (await db.admin.query<{ n: number }>(`SELECT count(*)::int AS n FROM (${sql}) x`, p)).rows[0].n;

const mat = (
  id: number,
  aluno: number,
  status: string,
  disciplinas: { disciplina_id: number; tipo: string; id_professor?: number }[],
) => ({
  id,
  status,
  aluno: { id: aluno, nome: `Aluno Carga ${aluno}`, cpf: "000.000.000-00", email: "a@exemplo.invalid" },
  responsavel: { nome: "Contratante", cpf: "111", telefone: "(00) 0000-0000" },
  contrato_atual: { valor_mensal: 99.9, disciplinas },
  qtd_contratos: 1,
});
const MATRICULAS = [
  mat(8001, 601, "ativa", [
    { disciplina_id: 11, tipo: "individual", id_professor: 301 },
    { disciplina_id: 12, tipo: "turma", id_professor: 302 },
  ]),
  mat(8002, 602, "ativa", [{ disciplina_id: 11, tipo: "individual", id_professor: 301 }]),
  mat(8003, 603, "ativa", [{ disciplina_id: 77, tipo: "individual" }]),
  mat(8004, 604, "ativa", [{ disciplina_id: 55, tipo: "individual", id_professor: 303 }]),
  mat(8005, 605, "inativa", [{ disciplina_id: 11, tipo: "individual", id_professor: 301 }]),
];

before(async () => {
  db = await criarBancoTeste();
  Object.assign(P, db.profissionais);
});
after(async () => {
  await db?.encerrar();
});

test("G-03 · registro de profissional: carga inicial sem Direção; depois só com Direção vigente", async () => {
  const r = await registrarProfissional(
    db.app,
    { chaveOperacao: "teste-g03-prof-1" },
    { nome: "Direção Sintética G03" },
  );
  assert.equal(r.repetida, false);
  const a = await db.admin.query(
    `SELECT referencias FROM auditoria WHERE operacao = 'profissional.lf-01b.registrar' AND entidade_id = $1`,
    [r.profissionalId],
  );
  assert.equal(a.rows[0].referencias.cargaInicial, true);
  assert.ok(!JSON.stringify(a.rows).includes("Sintética G03"), "auditoria sem nome");
  assert.deepEqual(
    await registrarProfissional(db.app, { chaveOperacao: "teste-g03-prof-1" }, { nome: "x" }),
    { ...r, repetida: true },
  );
  // Primeira conta de Direção (carga inicial, LF-01B).
  await criarConta(db.app, pedido(P.coordenacao), {
    profissionalId: P.direcao,
    nome: "Direção Fictícia",
    email: "direcao-g03@exemplo.invalid",
    competencias: ["direcao"],
  });
  await assert.rejects(
    registrarProfissional(db.app, { chaveOperacao: "teste-g03-prof-2" }, { nome: "Sem decisor" }),
    { codigo: "E-VAL" },
  );
  await assert.rejects(
    registrarProfissional(db.app, pedido(P.coordenacao), { nome: "Decisor sem Direção" }),
    { codigo: "E-PERM" },
  );
  const ok = await registrarProfissional(db.app, pedido(), { nome: "Coordenação Sintética" });
  assert.equal(ok.repetida, false);
});

test("G-03 · planilha: uma linha por disciplina e tipo ativos, com nome e professores, sem alunos", async () => {
  const linhas = await levantarPlanilha(conector(), { desde: "2026-01-01" });
  assert.deepEqual(linhas, [
    {
      disciplinaId: "11",
      tipo: "individual",
      nome: "Disciplina Sintética",
      matriculasAtivas: 1,
      professores: ["Prof(a) Sintético 1"],
    },
  ]);
  const csv = planilhaCsv(linhas);
  assert.match(csv, /^disciplina_id;tipo;nome;matriculas_ativas;professores;nucleo;etapa\r\n/);
  assert.ok(!/Aluno|000\.000|exemplo\.invalid|123\.45/.test(csv), "sem dados de alunos");
  assert.deepEqual(nomesDaPlanilha(csv), { "11": "Disciplina Sintética" });
});

test("G-03 · planilha preenchida: só linhas com núcleo; aspas e separador", () => {
  const t =
    "﻿disciplina_id;tipo;nome;matriculas_ativas;professores;nucleo;etapa\r\n" +
    '11;individual;"Piano; Individual";3;"A, B";kids;Etapa 1\r\n' +
    "12;turma;Coral;2;C;;\r\n" +
    "13;;Teoria;1;;base-musical;\r\n";
  assert.deepEqual(lerPlanilhaPreenchida(t), [
    { disciplinaId: "11", tipo: "individual", nucleoId: "kids", etapa: "Etapa 1" },
    { disciplinaId: "13", tipo: null, nucleoId: "base-musical", etapa: null },
  ]);
  assert.throws(() => lerPlanilhaPreenchida("x;y\n1;2"), { codigo: "E-VAL" });
});

test("G-03 · carga: cria só o que tem mapeamento, com titular do contrato; idempotente; sem dados extras", async () => {
  await assert.rejects(executarCarga(db.app, pedido(P.coordenacao), conector(MATRICULAS)), {
    codigo: "E-PERM",
  });
  await mapearDisciplina(db.app, pedido(), {
    disciplinaId: "11",
    tipo: "individual",
    nucleoId: "kids",
    etapa: "Etapa 1",
  });
  await mapearDisciplina(db.app, pedido(), { disciplinaId: "12", nucleoId: "base-musical" });
  await mapearDisciplina(db.app, pedido(), { disciplinaId: "77", nucleoId: "formacao-musical-7" });

  const p1 = pedido();
  const r = await executarCarga(db.app, p1, conector(MATRICULAS), {
    nomesDisciplina: { "11": "Piano Sintético" },
  });
  assert.deepEqual(r, {
    repetida: false,
    matriculasAtivas: 4,
    profissionaisCriados: 2,
    pessoasCriadas: 3,
    jornadasCriadas: 4,
    titularesRegistrados: 3,
    jornadasSemProfessor: 1,
    disciplinasSemMapeamento: 1,
  });
  const j = (
    await db.admin.query(
      `SELECT v.id_externo AS aluno, j.nucleo_id, j.etapa, j.descricao, j.disciplina_emusys_id AS disc,
              vp.id_externo AS titular
         FROM jornada j
         JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id
         LEFT JOIN periodo_titularidade t ON t.jornada_id = j.id AND t.fim IS NULL AND t.tipo = 'titular'
         LEFT JOIN vinculo_integracao vp ON vp.profissional_id = t.profissional_id
        ORDER BY 1, 5`,
    )
  ).rows;
  assert.deepEqual(j, [
    { aluno: "601", nucleo_id: "kids", etapa: "Etapa 1", descricao: "Piano Sintético", disc: "11", titular: "301" },
    { aluno: "601", nucleo_id: "base-musical", etapa: null, descricao: "Disciplina 12", disc: "12", titular: "302" },
    { aluno: "602", nucleo_id: "kids", etapa: "Etapa 1", descricao: "Piano Sintético", disc: "11", titular: "301" },
    { aluno: "603", nucleo_id: "formacao-musical-7", etapa: null, descricao: "Disciplina 77", disc: "77", titular: null },
  ]);
  assert.equal(
    (await db.admin.query(`SELECT nome FROM pessoa p JOIN vinculo_integracao v ON v.pessoa_id = p.id WHERE v.id_externo = '601'`))
      .rows[0].nome,
    "Aluno Carga 601",
  );
  assert.equal(await contar(`SELECT * FROM vinculo_integracao WHERE id_externo IN ('604', '605', '303')`), 0);
  const aud = (
    await db.admin.query(`SELECT ator_id, referencias FROM auditoria WHERE operacao = 'emusys.carga-inicial'`)
  ).rows;
  assert.equal(aud.length, 1);
  assert.equal(aud[0].ator_id, P.direcao);
  assert.equal(aud[0].referencias.origem, "carga inicial conferida");
  assert.ok(!/Aluno|Prof\(a\)|000\.000|99\.9/.test(JSON.stringify(aud)), "auditoria só referencial");

  assert.deepEqual(await executarCarga(db.app, p1, conector(MATRICULAS)), { ...r, repetida: true });
  const r2 = await executarCarga(db.app, pedido(), conector(MATRICULAS));
  assert.equal(r2.pessoasCriadas + r2.jornadasCriadas + r2.profissionaisCriados + r2.titularesRegistrados, 0);
});

test("G-03 · rota da carga: 404 sem ativação ou sem segredo técnico (32+ caracteres)", async () => {
  const seg = "segredo-ficticio-carga-0123456789abcdef";
  const ativo = { NODE_ENV: "production", LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO, LARMONIA_CARGA_SEGREDO: seg };
  assert.equal(chamadaCargaAutorizada(ativo, "Bearer " + seg), true);
  assert.equal(chamadaCargaAutorizada({ ...ativo, LARMONIA_CARGA_SEGREDO: "curto" }, "Bearer curto"), false);
  assert.equal(chamadaCargaAutorizada({ ...ativo, LARMONIA_CARGA_SEGREDO: "" }, "Bearer "), false);
  for (const [env, auth] of [
    [{ ...ativo, NODE_ENV: "development" }, "Bearer " + seg],
    [ativo, null],
    [ativo, "Bearer errado"],
    [{ ...ativo, LARMONIA_CARGA_SEGREDO: undefined }, "Bearer " + seg],
  ] as const) {
    assert.equal((await obterPlanilha(db.app, env, auth)).status, 404);
    assert.equal((await executarCargaHttp(db.app, env, auth, "{}")).status, 404);
  }
});
