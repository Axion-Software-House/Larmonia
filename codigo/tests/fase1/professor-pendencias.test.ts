// Módulo do professor · pendências e novidades no servidor (P-01, P-02,
// P-11, P-18), com as regras de attention()/teacherAttention() do protótipo.
// Banco descartável e dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { listarPendencias } from "../../src/server/servicos/professor/pendencias.ts";
import { registrarAula } from "../../src/server/servicos/professor/registro-aula.ts";
import { listarMinhasJornadas } from "../../src/server/servicos/professor/jornadas.ts";
import { registrarLeituraOrientacao } from "../../src/server/servicos/professor/orientacoes.ts";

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
const ocorrencia = async (data: string, jornadas: string[], cancelada = false) => {
  const id = (
    await db.app.query<{ id: string }>(
      `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao, cancelada)
       VALUES ('portal', $1::date, '14:00', 'individual', 'Aula fictícia', $2) RETURNING id`,
      [data, cancelada],
    )
  ).rows[0].id;
  for (const j of jornadas)
    await db.app.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [id, j]);
  return id;
};
let HELENA = "";
let DE_OUTRO = "";
let MISA = "";
const O: Record<string, string> = {};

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
  MISA =
    (
      await db.admin.query<{ id: string }>(
        `SELECT j.id FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
          WHERE pt.profissional_id = $1 AND j.etapa ~ '^IM[123]$' LIMIT 1`,
        [P.titular],
      )
    ).rows[0]?.id ?? "";
  O.ontem = await ocorrencia(await dia(-1), [HELENA]);
  O.hoje = await ocorrencia(await dia(0), [HELENA]);
  O.futura = await ocorrencia(await dia(2), [HELENA]);
  O.cancelada = await ocorrencia(await dia(-2), [HELENA], true);
  O.deOutro = await ocorrencia(await dia(-1), [DE_OUTRO]);
});
after(async () => {
  await db?.encerrar();
});

test("Pendências · registro de aula só nas aulas que conduzo, já ocorridas, não canceladas", async () => {
  const { itens, dataReferencia } = await listarPendencias(db.app, sessao(P.titular));
  assert.match(dataReferencia, /^\d{4}-\d{2}-\d{2}$/);
  const aulas = itens.filter((i) => i.id.startsWith("lesson-"));
  assert.deepEqual(aulas.map((i) => i.ocorrenciaId).sort(), [O.ontem, O.hoje].sort());
  assert.ok(aulas.every((i) => i.tela === "P-04" && i.pendente && i.jornadaId === HELENA));
  assert.match(aulas[0].nota, / · \d{2}\/\d{2}\/\d{4}$/);
  const doOutro = await listarPendencias(db.app, sessao(P.outro));
  assert.deepEqual(
    doOutro.itens.filter((i) => i.id.startsWith("lesson-")).map((i) => i.ocorrenciaId),
    [O.deOutro],
  );
});

test("Pendências · aula registrada deixa de ser pendência", async () => {
  await registrarAula(db.app, sessao(P.titular), {
    ocorrenciaId: O.ontem,
    versaoEsperada: 0,
    chaveOperacao: "teste-pendencia-1",
    realizada: true,
    foco: "Foco fictício",
    trabalho: "Trabalho fictício",
    participacoes: [{ jornadaId: HELENA, presenca: "Presente" }],
  });
  const { itens } = await listarPendencias(db.app, sessao(P.titular));
  assert.ok(!itens.some((i) => i.ocorrenciaId === O.ontem));
  assert.ok(itens.some((i) => i.ocorrenciaId === O.hoje));
});

test("Pendências · pela Jornada só na titularidade vigente; mapa fora da Iniciação Musical", async () => {
  const { itens } = await listarPendencias(db.app, sessao(P.titular));
  const jornadaItens = itens.filter((i) => !i.ocorrenciaId);
  assert.ok(!jornadaItens.some((i) => i.jornadaId === DE_OUTRO));
  // Sem Momento Atual registrado: revisão pendente em cada Jornada titular.
  assert.ok(itens.some((i) => i.id === "moment-" + HELENA && i.tela === "P-05"));
  // Sem mapa: avaliação pendente, exceto Iniciação Musical (MISA).
  assert.ok(itens.some((i) => i.id === "map-" + HELENA && i.tela === "P-08"));
  if (MISA) assert.ok(!itens.some((i) => i.id === "map-" + MISA));
});

test("Pendências · substituição vigente leva o registro à P-10 do substituto", async () => {
  const data = await dia(-1);
  await db.admin.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, registrado_por)
     VALUES ($1, $2, 'substituicao', $3::date, $3::date, $4)`,
    [DE_OUTRO, P.titular, data, P.coordenacao],
  );
  const sub = await ocorrencia(data, [DE_OUTRO]);
  const { itens } = await listarPendencias(db.app, sessao(P.titular));
  const item = itens.find((i) => i.ocorrenciaId === sub);
  assert.equal(item?.tela, "P-10");
  // A aula substituída sai das pendências do titular naquela data.
  const doOutro = await listarPendencias(db.app, sessao(P.outro));
  assert.ok(!doOutro.itens.some((i) => i.ocorrenciaId === sub));
  // Substituição não traz pendências da Jornada (só a titularidade).
  assert.ok(!itens.some((i) => !i.ocorrenciaId && i.jornadaId === DE_OUTRO));
});

test("P-02 · carteira só com Jornadas de titularidade ou substituição vigente", async () => {
  const vigentes = async (prof: string) =>
    (
      await db.admin.query<{ jornada_id: string }>(
        `SELECT DISTINCT jornada_id FROM periodo_titularidade
          WHERE profissional_id = $1 AND tipo IN ('titular', 'substituicao')
            AND inicio <= current_date AND (fim IS NULL OR fim >= current_date)`,
        [prof],
      )
    ).rows.map((x) => x.jornada_id).sort();
  const minhas = (await listarMinhasJornadas(db.app, sessao(P.titular))).jornadas;
  assert.deepEqual(minhas.map((j) => j.id).sort(), await vigentes(P.titular));
  assert.ok(!minhas.some((j) => j.id === DE_OUTRO));
  assert.ok(minhas.every((j) => j.papel === "titular"));
  const doOutro = (await listarMinhasJornadas(db.app, sessao(P.outro))).jornadas;
  assert.deepEqual(doOutro.map((j) => j.id), [DE_OUTRO]);
});

test("Pendências · tarefa de ciclo aberto aguardando o professor; ciclo encerrado sai (C-06 → P-11)", async () => {
  const ciclo = async (nome: string, situacao: string) => {
    const id = (
      await db.admin.query<{ id: string }>(
        `INSERT INTO ciclo (tipo, nome, prazo, origem, criado_por, situacao)
         VALUES ('Revisão do Momento Atual', $1, current_date + 30, 'coordenacao', $2, $3) RETURNING id`,
        [nome, P.coordenacao, situacao],
      )
    ).rows[0].id;
    await db.admin.query(`INSERT INTO ciclo_tarefa (ciclo_id, jornada_id, base) VALUES ($1, $2, 99)`, [id, HELENA]);
    return id;
  };
  await ciclo("Ciclo fictício aberto", "Aberto");
  await ciclo("Ciclo fictício encerrado", "Encerrado");
  const { itens } = await listarPendencias(db.app, sessao(P.titular));
  const t = itens.find((i) => i.titulo === "Ciclo fictício aberto");
  assert.ok(t, "tarefa do ciclo aberto");
  assert.equal(t.tela, "P-05");
  assert.equal(t.jornadaId, HELENA);
  assert.match(t.nota, /Revisão do Momento Atual$/);
  assert.ok(!itens.some((i) => i.titulo === "Ciclo fictício encerrado"), "ciclo encerrado não gera pendência");
  // Só na titularidade vigente.
  const doOutro = await listarPendencias(db.app, sessao(P.outro));
  assert.ok(!doOutro.itens.some((i) => i.titulo === "Ciclo fictício aberto"));
});

test("Novidades · orientação pedagógica vigente não lida (C-06 → P-03/P-11), some após a leitura", async () => {
  const nucleo = (await jornadaPorRef(db, "helena-v")).nucleo_id;
  const o = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO orientacao_geral (nucleo_id, origem, criada_por, jornada_id)
       VALUES ($1, 'coordenacao', $2, $3) RETURNING id`,
      [nucleo, P.coordenacao, HELENA],
    )
  ).rows[0].id;
  await db.admin.query(
    `INSERT INTO orientacao_geral_versao (orientacao_id, versao, titulo, texto, autor_id)
     VALUES ($1, 1, 'Assunto fictício', 'Orientação fictícia', $2)`,
    [o, P.coordenacao],
  );
  const antes = await listarPendencias(db.app, sessao(P.titular));
  const n = antes.itens.find((i) => i.id === `guidance-${o}-1-${HELENA}`);
  assert.ok(n, "orientação nova");
  assert.equal(n.pendente, false);
  assert.equal(n.tela, "P-17");
  await registrarLeituraOrientacao(db.app, sessao(P.titular), { jornadaId: HELENA, orientacaoId: o, versao: 1 });
  const depois = await listarPendencias(db.app, sessao(P.titular));
  assert.ok(!depois.itens.some((i) => i.id === n.id), "lida: deixa de ser novidade");
});

test("Pendências · sem competência de professor, lista vazia", async () => {
  const { itens } = await listarPendencias(db.app, sessao(P.direcao, ["direcao"]));
  assert.deepEqual(itens, []);
});

test("P-15 · perfil: nome e e-mail só da própria conta; outra conta ou outro perfil recusados", async () => {
  const { lerMeuPerfil } = await import("../../src/server/servicos/professor/perfil.ts");
  const conta = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO conta (profissional_id, nome, email) VALUES ($1, 'Conta fictícia', 'perfil-ficticio@exemplo.invalid') RETURNING id`,
      [P.titular],
    )
  ).rows[0].id;
  const s = { ...sessao(P.titular), contaId: conta };
  const perfil = await lerMeuPerfil(db.app, s);
  assert.equal(perfil.email, "perfil-ficticio@exemplo.invalid");
  assert.equal(
    perfil.nome,
    (await db.admin.query<{ n: string }>(`SELECT nome_exibicao AS n FROM profissional WHERE id = $1`, [P.titular])).rows[0].n,
  );
  // Conta de outro profissional na sessão: recusado (sem revelar dados).
  await assert.rejects(lerMeuPerfil(db.app, { ...sessao(P.outro), contaId: conta }), { codigo: "E-PERM" });
  await assert.rejects(lerMeuPerfil(db.app, { ...sessao(P.direcao, ["direcao"]), contaId: conta }), { codigo: "E-PERM" });
});
