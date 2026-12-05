// Módulo do professor · incremento 2: agenda (EN-10), registro de aula
// (ESC-01, ESC-02) e planejamento privado (ESC-09). Banco descartável e
// dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  lerRegistroAula,
  listarAgenda,
  registrarAula,
  type PedidoRegistroAula,
} from "../../src/server/servicos/professor/registro-aula.ts";
import { lerPlanejamento, registrarPlanejamento } from "../../src/server/servicos/professor/planejamento.ts";
import { listarLinhaDoTempo } from "../../src/server/servicos/professor/jornadas.ts";

let db: BancoTeste;
let P: Record<string, string>;
let HOJE = "";
const dia = async (d: number) =>
  (await db.admin.query<{ d: string }>(`SELECT (current_date + $1::int)::text AS d`, [d])).rows[0].d;
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const titular = () => sessao(P.titular, ["professor"]);
const outro = () => sessao(P.outro, ["professor"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const coord = () => sessao(P.coordenacao, ["coordenacao"]);
let n = 0;
const chave = () => "teste-aula-" + ++n;
const ocorrencia = async (data: string, jornadas: string[], cancelada = false, tipo = "individual") => {
  const id = (
    await db.app.query<{ id: string }>(
      `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao, cancelada)
       VALUES ('portal', $1::date, '14:00', $2, 'Aula fictícia', $3) RETURNING id`,
      [data, tipo, cancelada],
    )
  ).rows[0].id;
  for (const j of jornadas)
    await db.app.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [id, j]);
  return id;
};
let HELENA = "";
let DUPLA: string[] = [];
let DE_OUTRO = "";
const O: Record<string, string> = {};
const pedido = (ocorrenciaId: string, jornadas: string[], extra: Partial<PedidoRegistroAula> = {}): PedidoRegistroAula => ({
  ocorrenciaId,
  versaoEsperada: 0,
  chaveOperacao: chave(),
  realizada: true,
  foco: "Foco fictício",
  trabalho: "Trabalho fictício",
  participacoes: jornadas.map((j) => ({ jornadaId: j, presenca: "Presente" })),
  ...extra,
});

before(async () => {
  db = await criarBancoTeste();
  P = db.profissionais;
  HOJE = await dia(0);
  HELENA = (await jornadaPorRef(db, "helena-v")).id;
  const doTitular = (
    await db.admin.query<{ jornada_id: string }>(
      `SELECT jornada_id FROM periodo_titularidade WHERE profissional_id = $1 AND jornada_id <> $2 ORDER BY jornada_id LIMIT 2`,
      [P.titular, HELENA],
    )
  ).rows.map((x) => x.jornada_id);
  DUPLA = doTitular;
  DE_OUTRO = (
    await db.admin.query<{ jornada_id: string }>(
      `SELECT jornada_id FROM periodo_titularidade WHERE profissional_id = $1 LIMIT 1`,
      [P.outro],
    )
  ).rows[0].jornada_id;
  O.ontem = await ocorrencia(await dia(-1), [HELENA]);
  O.hoje = await ocorrencia(HOJE, [HELENA]);
  O.futura = await ocorrencia(await dia(3), [HELENA]);
  O.cancelada = await ocorrencia(await dia(-2), [HELENA], true);
  O.dupla = await ocorrencia(await dia(-1), DUPLA, false, "dupla");
  O.deOutro = await ocorrencia(await dia(-1), [DE_OUTRO]);
});
after(async () => {
  await db?.encerrar();
});

test("Agenda · só as aulas em que sou o responsável na data; período limitado", async () => {
  const a = await listarAgenda(db.app, titular(), { de: await dia(-7), ate: await dia(7) });
  assert.deepEqual(
    a.aulas.map((x) => x.id).sort(),
    [O.ontem, O.hoje, O.futura, O.cancelada, O.dupla].sort(),
  );
  assert.ok(a.aulas.every((x) => x.meuPapel === "titular" && x.registro === null && !x.planejada));
  assert.equal(a.aulas.find((x) => x.id === O.cancelada)?.cancelada, true);
  const b = await listarAgenda(db.app, outro(), { de: await dia(-7), ate: await dia(7) });
  assert.deepEqual(b.aulas.map((x) => x.id), [O.deOutro]);
  await assert.rejects(listarAgenda(db.app, titular(), { de: await dia(0), ate: await dia(90) }), { codigo: "E-VAL" });
  await assert.rejects(listarAgenda(db.app, titular(), { de: "2026-02-30", ate: HOJE }), { codigo: "E-VAL" });
});

test("ESC-01 · validações: futura, cancelada, realização, participação de todos, campos", async () => {
  await assert.rejects(registrarAula(db.app, titular(), pedido(O.futura, [HELENA])), { codigo: "E-VAL" });
  await assert.rejects(registrarAula(db.app, titular(), pedido(O.cancelada, [HELENA])), { codigo: "E-VAL" });
  await assert.rejects(registrarAula(db.app, titular(), pedido(O.ontem, [HELENA], { realizada: false })), { codigo: "E-VAL" });
  await assert.rejects(registrarAula(db.app, titular(), pedido(O.dupla, [DUPLA[0]])), { codigo: "E-VAL" });
  await assert.rejects(
    registrarAula(db.app, titular(), pedido(O.dupla, DUPLA, { participacoes: DUPLA.map((j) => ({ jornadaId: j, presenca: "Não informada" })) })),
    { codigo: "E-VAL" },
  );
  await assert.rejects(registrarAula(db.app, titular(), pedido(O.ontem, [HELENA], { foco: " " })), { codigo: "E-VAL" });
  await assert.rejects(registrarAula(db.app, outro(), pedido(O.ontem, [HELENA])), { codigo: "E-PERM" });
  await assert.rejects(registrarAula(db.app, direcao(), pedido(O.ontem, [HELENA])), { codigo: "E-PERM" });
});

test("ESC-01 · registro, correção só pelo autor e com motivo, versão esperada e chave", async () => {
  const k = chave();
  const r1 = await registrarAula(db.app, titular(), pedido(O.dupla, DUPLA, {
    chaveOperacao: k,
    participacoes: [
      { jornadaId: DUPLA[0], presenca: "presente", observacao: "Observação fictícia" },
      { jornadaId: DUPLA[1], presenca: "ausente" },
    ],
  }));
  assert.deepEqual([r1.versao, r1.substituicao, r1.repetida], [1, false, false]);
  assert.deepEqual(await registrarAula(db.app, titular(), pedido(O.dupla, DUPLA, { chaveOperacao: k })), { ...r1, repetida: true });
  await assert.rejects(registrarAula(db.app, titular(), pedido(O.dupla, DUPLA)), { codigo: "E-VER" }, "sem duplicar a aula");
  await assert.rejects(registrarAula(db.app, titular(), pedido(O.dupla, DUPLA, { versaoEsperada: 1 })), { codigo: "E-VAL" }, "correção exige motivo");
  const r2 = await registrarAula(db.app, titular(), pedido(O.dupla, DUPLA, { versaoEsperada: 1, foco: "Foco corrigido", motivoCorrecao: "Ajuste fictício" }));
  assert.equal(r2.versao, 2);
  const l = await lerRegistroAula(db.app, titular(), O.dupla);
  assert.equal(l.meuPapel, "titular");
  assert.deepEqual([l.registro?.vigente.foco, l.registro?.historico.map((x) => x.foco)], ["Foco corrigido", ["Foco fictício"]]);
  assert.deepEqual(
    l.registro?.historico[0].participacoes.map((x) => [x.presenca, x.observacao]).sort(),
    [["ausente", ""], ["presente", "Observação fictícia"]],
  );
  // Gestão lê (Direção; Coordenação só com o núcleo).
  assert.equal((await lerRegistroAula(db.app, direcao(), O.dupla)).registro?.versao, 2);
  await assert.rejects(lerRegistroAula(db.app, coord(), O.dupla), { codigo: "E-PERM" });
  await db.app.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     SELECT $1, nucleo_id, $2, current_date FROM jornada WHERE id = ANY($3::uuid[]) GROUP BY nucleo_id`,
    [P.coordenacao, P.direcao, DUPLA],
  );
  assert.equal((await lerRegistroAula(db.app, coord(), O.dupla)).meuPapel, null);
  await assert.rejects(lerRegistroAula(db.app, outro(), O.dupla), { codigo: "E-PERM" });
  // Linha do tempo das duas Jornadas.
  for (const j of DUPLA)
    assert.deepEqual((await listarLinhaDoTempo(db.app, titular(), j)).map((e) => e.texto), ["Foco corrigido", "Foco fictício"]);
  const aud = JSON.stringify((await db.admin.query(`SELECT referencias FROM auditoria WHERE operacao = 'registro-aula.esc-01'`)).rows);
  assert.ok(!/fictíci|corrigido/i.test(aud), "auditoria sem conteúdo");
  await assert.rejects(db.app.query(`DELETE FROM registro_aula`), /permission denied|permissão negada/);
  await assert.rejects(db.app.query(`UPDATE registro_aula_versao SET foco = 'x'`), /só inclusão|permission denied|permissão negada/);
});

test("ESC-02 · substituição vigente na data: o substituto registra; o titular não; não muda a titularidade", async () => {
  await db.app.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, registrado_por)
     VALUES ($1, $2, 'substituicao', current_date, current_date, $3)`,
    [HELENA, P.outro, P.coordenacao],
  );
  await assert.rejects(registrarAula(db.app, titular(), pedido(O.hoje, [HELENA])), { codigo: "E-PERM" });
  const ag = await listarAgenda(db.app, outro(), { de: HOJE, ate: HOJE });
  assert.deepEqual(ag.aulas.map((x) => [x.id, x.meuPapel]), [[O.hoje, "substituicao"]]);
  const r = await registrarAula(db.app, outro(), pedido(O.hoje, [HELENA], { foco: "Aula de substituição" }));
  assert.equal(r.substituicao, true);
  // A aula de ontem continua do titular.
  assert.equal((await registrarAula(db.app, titular(), pedido(O.ontem, [HELENA]))).substituicao, false);
  await assert.rejects(
    registrarAula(db.app, titular(), pedido(O.hoje, [HELENA], { versaoEsperada: 1, motivoCorrecao: "x" })),
    { codigo: "E-PERM" },
  );
  const titulares = (
    await db.admin.query(`SELECT profissional_id FROM periodo_titularidade WHERE jornada_id = $1 AND tipo = 'titular'`, [HELENA])
  ).rows.map((x) => x.profissional_id);
  assert.deepEqual(titulares, [P.titular]);
  assert.equal(
    (await db.admin.query(`SELECT count(*)::int AS n FROM auditoria WHERE operacao = 'registro-aula.esc-02'`)).rows[0].n,
    1,
  );
});

test("ESC-09 · planejamento privado: só o autor titular, aula futura; ninguém mais lê", async () => {
  const p0 = await lerPlanejamento(db.app, titular(), O.futura);
  assert.deepEqual([p0.planejavel, p0.vigente], [true, null]);
  await assert.rejects(
    registrarPlanejamento(db.app, titular(), { ocorrenciaId: O.futura, versaoEsperada: 0, chaveOperacao: chave(), objetivo: " ", atividades: "x" }),
    { codigo: "E-VAL" },
  );
  const r = await registrarPlanejamento(db.app, titular(), {
    ocorrenciaId: O.futura, versaoEsperada: 0, chaveOperacao: chave(),
    objetivo: "Plano fictício secreto", atividades: "Sequência fictícia",
  });
  assert.equal(r.versao, 1);
  await assert.rejects(
    registrarPlanejamento(db.app, titular(), { ocorrenciaId: O.futura, versaoEsperada: 0, chaveOperacao: chave(), objetivo: "a", atividades: "b" }),
    { codigo: "E-VER" },
  );
  for (const s of [direcao(), coord(), outro()])
    await assert.rejects(lerPlanejamento(db.app, s, O.futura), { codigo: "E-PERM" });
  // Aula passada ou já registrada: só consulta.
  await assert.rejects(
    registrarPlanejamento(db.app, titular(), { ocorrenciaId: O.ontem, versaoEsperada: 0, chaveOperacao: chave(), objetivo: "a", atividades: "b" }),
    { codigo: "E-VAL" },
  );
  const ag = await listarAgenda(db.app, titular(), { de: HOJE, ate: await dia(7) });
  assert.equal(ag.aulas.find((x) => x.id === O.futura)?.planejada, true);
  const tudo = JSON.stringify([
    (await db.admin.query(`SELECT * FROM auditoria WHERE operacao = 'planejamento.esc-09'`)).rows,
    await listarLinhaDoTempo(db.app, direcao(), HELENA),
  ]);
  assert.ok(!tudo.includes("secreto"), "conteúdo do plano fora da auditoria e da linha do tempo");
  assert.ok(tudo.includes("Conteúdo visível somente ao professor."));
});
