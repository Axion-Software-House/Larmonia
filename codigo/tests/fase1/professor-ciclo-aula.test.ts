// Módulo do professor · ciclo da aula ligado às telas (P-04, P-10, P-19):
// leitura do registro com responsável na data, continuidade anterior e
// Singular ativo (CT-09). Banco descartável e dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { listarMarcos } from "../../src/server/servicos/nivelamento.ts";
import { lerRegistroAula, registrarAula } from "../../src/server/servicos/professor/registro-aula.ts";
import { lerPlanejamento, registrarPlanejamento } from "../../src/server/servicos/professor/planejamento.ts";
import { detalharJornada, listarAulasDaJornada } from "../../src/server/servicos/professor/jornadas.ts";

let db: BancoTeste;
let P: Record<string, string>;
const dia = async (d: number) =>
  (await db.admin.query<{ d: string }>(`SELECT (current_date + $1::int)::text AS d`, [d])).rows[0].d;
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"] = ["professor"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const ocorrencia = async (data: string, jornadas: string[], hora = "14:00") => {
  const id = (
    await db.app.query<{ id: string }>(
      `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao)
       VALUES ('portal', $1::date, $2::time, 'individual', 'Aula fictícia') RETURNING id`,
      [data, hora],
    )
  ).rows[0].id;
  for (const j of jornadas)
    await db.app.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [id, j]);
  return id;
};
let n = 0;
const registrar = (ocorrenciaId: string, jornadaId: string, retomar: string, prof = P.titular) =>
  registrarAula(db.app, sessao(prof), {
    ocorrenciaId,
    versaoEsperada: 0,
    chaveOperacao: "ciclo-" + ++n,
    realizada: true,
    foco: "Foco " + retomar,
    trabalho: "Trabalho " + retomar,
    retomar,
    participacoes: [{ jornadaId, presenca: "Presente" }],
  });
let HELENA = "";
let DE_OUTRO = "";

before(async () => {
  db = await criarBancoTeste();
  P = db.profissionais;
  HELENA = (await jornadaPorRef(db, "helena-v")).id;
  DE_OUTRO = (
    await db.admin.query<{ jornada_id: string }>(
      `SELECT jornada_id FROM periodo_titularidade WHERE profissional_id = $1 LIMIT 1`,
      [P.outro],
    )
  ).rows[0].jornada_id;
});
after(async () => {
  await db?.encerrar();
});

test("P-04 · responsável na data e continuidade da aula anterior da Jornada", async () => {
  const antiga = await ocorrencia(await dia(-7), [HELENA]);
  const ontem = await ocorrencia(await dia(-1), [HELENA]);
  const hoje = await ocorrencia(await dia(0), [HELENA]);
  await registrar(antiga, HELENA, "Retomar a escala");
  await registrar(ontem, HELENA, "Retomar o arco");
  const l = await lerRegistroAula(db.app, sessao(P.titular), hoje);
  assert.equal(l.meuPapel, "titular");
  assert.equal(l.responsavelNome, "Prof(a) Marina Alves");
  assert.deepEqual(l.anterior, {
    data: await dia(-1),
    foco: "Foco Retomar o arco",
    trabalho: "Trabalho Retomar o arco",
    retomar: "Retomar o arco",
  });
  assert.deepEqual(l.singular, []);
  // A própria aula não é a "anterior" dela mesma.
  const a = await lerRegistroAula(db.app, sessao(P.titular), ontem);
  assert.equal(a.anterior?.retomar, "Retomar a escala");
  assert.equal(a.registro?.vigente.participacoes[0].nivelSuporteRotulo, "");
});

test("P-04 · Singular ativo traz natureza e rótulo oficial do nível, só para o titular", async () => {
  // Acompanhamento fictício ativo (a decisão completa está coberta em
  // coordenacao-singular.test.ts; aqui interessa só a leitura do professor).
  await db.admin.query(
    `INSERT INTO singular_versao (jornada_id, versao, ativo, decisao, nivel, especialista, foco,
       estrategias, responsavel, revisao, origem, situacao_antes, situacao_depois, desde, autor_id)
     VALUES ($1, 1, true, 'Ativar acompanhamento', 2, 'Especialista fictício', 'Foco fictício',
       ARRAY['Estratégia fictícia'], 'Coordenação', current_date + 30, 'coordenacao',
       'Sem acompanhamento', 'Em acompanhamento', current_date, $2)`,
    [HELENA, P.coordenacao],
  );
  const o = await ocorrencia(await dia(-2), [HELENA]);
  const l = await lerRegistroAula(db.app, sessao(P.titular), o);
  assert.deepEqual(l.singular, [{ jornadaId: HELENA, nivel: 2, rotulo: "Nível 2 — Adaptação pedagógica integrada" }]);
  await registrar(o, HELENA, "Singular");
  const r = await lerRegistroAula(db.app, sessao(P.titular), o);
  assert.equal(r.registro?.vigente.participacoes[0].natureza, "atendimento_singular");
  assert.equal(r.registro?.vigente.participacoes[0].nivelSuporteRotulo, "Nível 2 — Adaptação pedagógica integrada");
});

test("P-10 · substituto vê responsável e continuidade; sem Singular; registro próprio", async () => {
  const data = await dia(-1);
  await db.admin.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, registrado_por)
     VALUES ($1, $2, 'substituicao', $3::date, $3::date, $4)`,
    [DE_OUTRO, P.titular, data, P.coordenacao],
  );
  const antes = await ocorrencia(await dia(-8), [DE_OUTRO]);
  await registrar(antes, DE_OUTRO, "Continuar a peça", P.outro);
  const sub = await ocorrencia(data, [DE_OUTRO]);
  const l = await lerRegistroAula(db.app, sessao(P.titular), sub);
  assert.equal(l.meuPapel, "substituicao");
  assert.equal(l.responsavelNome, "Prof(a) Marina Alves");
  assert.equal(l.anterior?.retomar, "Continuar a peça");
  assert.deepEqual(l.singular, []);
  const r = await registrar(sub, DE_OUTRO, "Para o titular");
  assert.equal(r.substituicao, true);
  // O titular, na data da substituição, não é o responsável: sem continuidade.
  const doTitular = await lerRegistroAula(db.app, sessao(P.outro), sub).catch((e) => e);
  assert.ok(doTitular.codigo === "E-PERM" || doTitular.anterior === null);
});

test("P-19 · plano privado: titular planeja aula futura; substituto não lê", async () => {
  const futura = await ocorrencia(await dia(3), [HELENA]);
  const l0 = await lerPlanejamento(db.app, sessao(P.titular), futura);
  assert.equal(l0.planejavel, true);
  assert.equal(l0.vigente, null);
  await registrarPlanejamento(db.app, sessao(P.titular), {
    ocorrenciaId: futura,
    versaoEsperada: 0,
    chaveOperacao: "plano-1",
    objetivo: "Objetivo fictício",
    atividades: "Atividades fictícias",
  });
  const l1 = await lerPlanejamento(db.app, sessao(P.titular), futura);
  assert.equal(l1.vigente?.versao, 1);
  await assert.rejects(
    registrarPlanejamento(db.app, sessao(P.titular), {
      ocorrenciaId: futura,
      versaoEsperada: 0,
      chaveOperacao: "plano-2",
      objetivo: "Conflito",
      atividades: "Conflito",
    }),
    { codigo: "E-VER" },
  );
  await assert.rejects(lerPlanejamento(db.app, sessao(P.outro), futura), { codigo: "E-PERM" });
});

test("P-03/P-05/P-13 · aulas da Jornada: só a participação desta Jornada, filtro por data e escopo", async () => {
  const outra = (
    await db.admin.query<{ jornada_id: string }>(
      `SELECT jornada_id FROM periodo_titularidade WHERE profissional_id = $1 AND jornada_id <> $2 LIMIT 1`,
      [P.titular, HELENA],
    )
  ).rows[0].jornada_id;
  const o = (
    await db.app.query<{ id: string }>(
      `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao)
       VALUES ('portal', current_date - 3, '09:00', 'dupla', 'Dupla fictícia') RETURNING id`,
    )
  ).rows[0].id;
  for (const j of [HELENA, outra])
    await db.app.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [o, j]);
  await registrarAula(db.app, sessao(P.titular), {
    ocorrenciaId: o,
    versaoEsperada: 0,
    chaveOperacao: "ciclo-dupla",
    realizada: true,
    foco: "Foco da dupla",
    trabalho: "Trabalho da dupla",
    participacoes: [
      { jornadaId: HELENA, presenca: "Presente", observacao: "Nota da Helena" },
      { jornadaId: outra, presenca: "Ausente", observacao: "Nota do colega" },
    ],
  });
  const lista = await listarAulasDaJornada(db.app, sessao(P.titular), HELENA);
  const a = lista.find((x) => x.ocorrenciaId === o);
  assert.ok(a);
  assert.equal(a.presenca, "presente");
  assert.equal(a.observacao, "Nota da Helena");
  assert.ok(!JSON.stringify(lista).includes("Nota do colega"), "observação dos colegas não aparece");
  assert.ok(lista.every((x, i) => i === 0 || lista[i - 1].data >= x.data), "mais recente primeiro");
  const desde = await listarAulasDaJornada(db.app, sessao(P.titular), HELENA, await dia(-2));
  assert.ok(!desde.some((x) => x.ocorrenciaId === o), "filtro desde a data");
  await assert.rejects(listarAulasDaJornada(db.app, sessao(P.outro), HELENA), { codigo: "E-PERM" });
});

test("BC-P-01 · histórico da Jornada vem do servidor: titular lê, professor alheio recebe E-PERM", async () => {
  const d = await detalharJornada(db.app, sessao(P.titular), HELENA);
  assert.equal(d.id, HELENA);
  assert.ok(Array.isArray(await listarAulasDaJornada(db.app, sessao(P.titular), HELENA)));
  assert.ok(Array.isArray(await listarMarcos(db.app, sessao(P.titular), HELENA)));
  await assert.rejects(detalharJornada(db.app, sessao(P.outro), HELENA), { codigo: "E-PERM" });
  await assert.rejects(listarAulasDaJornada(db.app, sessao(P.outro), HELENA), { codigo: "E-PERM" });
  await assert.rejects(listarMarcos(db.app, sessao(P.outro), HELENA), { codigo: "E-PERM" });
});
