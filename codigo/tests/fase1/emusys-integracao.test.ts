// INT-01 · Conector Emusys sobre o banco descartável (critério de aceite
// INT-01 §13). SOMENTE simulador e dados sintéticos: nenhuma chamada ao
// Emusys, nenhuma credencial real. O transporte HTTP é provado contra um
// servidor local falso.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import {
  criarSimulador,
  TOKEN_SINTETICO,
} from "../fixtures/emusys-simulador.ts";
import { criarConectorEmusys } from "../../src/server/servicos/emusys/cliente.ts";
import {
  criarConectorAutorizado,
  situacaoAtivacao,
  transporteHttp,
} from "../../src/server/servicos/emusys/ativacao.ts";
import {
  ligarJornadaDisciplina,
  mapearDisciplina,
  vincular,
} from "../../src/server/servicos/emusys/configuracao.ts";
import { executarReconciliacao } from "../../src/server/servicos/emusys/sincronizacao.ts";
import { processarWebhook } from "../../src/server/servicos/emusys/webhook-http.ts";
import { listarDivergencias } from "../../src/server/servicos/emusys/divergencias.ts";
import { criarConta } from "../../src/server/servicos/contas.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";

let db: BancoTeste;
const P: Record<string, string> = {};
const pessoas: { id: string; jornada: string; nucleo: string }[] = [];
let chave = 0;
const pedido = (decididoPor = P.direcao) => ({
  chaveOperacao: "teste-int01-" + ++chave,
  decididoPor,
});
const conectorSimulado = (op: Parameters<typeof criarSimulador>[0] = {}) =>
  criarConectorEmusys({
    transporte: criarSimulador(op).transporte,
    obterCredencial: () => TOKEN_SINTETICO,
    esperar: async () => {},
    tentativas429: 1,
  });

/** Ambiente ATIVADO só para exercitar a rota; o token é sintético. */
const ATIVO = {
  NODE_ENV: "production",
  LARMONIA_EMUSYS_AUTORIZACAO: "AUTORIZACAO-FICTICIA-TESTE",
  LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO,
  LARMONIA_EMUSYS_WEBHOOK_SEGREDO: "segredo-ficticio-de-teste-0123456789",
};
const SEGREDO = ATIVO.LARMONIA_EMUSYS_WEBHOOK_SEGREDO;
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000000",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const contar = async (sql: string, p: unknown[] = []) =>
  (await db.admin.query<{ n: number }>(`SELECT count(*)::int AS n FROM (${sql}) x`, p)).rows[0].n;

before(async () => {
  db = await criarBancoTeste();
  Object.assign(P, db.profissionais);
  // Carga inicial da Direção (LF-01B): decidida por outro profissional.
  await criarConta(db.app, pedido(P.coordenacao), {
    profissionalId: P.direcao,
    nome: "Direção Fictícia",
    email: "direcao@exemplo.invalid",
    competencias: ["direcao"],
  });
  const r = await db.app.query<{ id: string; jornada: string; nucleo: string }>(
    `SELECT DISTINCT ON (p.id) p.id, j.id AS jornada, j.nucleo_id AS nucleo
       FROM pessoa p JOIN jornada j ON j.pessoa_id = p.id
      ORDER BY p.id, j.id LIMIT 3`,
  );
  pessoas.push(...r.rows);
});
after(async () => {
  await db?.encerrar();
});

test("Ativação · fora de produção, sem autorização ou sem credencial: conector real recusado", () => {
  assert.equal(situacaoAtivacao({}).ativo, false);
  assert.equal(situacaoAtivacao({ ...ATIVO, NODE_ENV: "development" }).ativo, false);
  assert.equal(situacaoAtivacao({ ...ATIVO, LARMONIA_EMUSYS_AUTORIZACAO: " " }).ativo, false);
  assert.equal(situacaoAtivacao({ ...ATIVO, LARMONIA_EMUSYS_TOKEN: "" }).ativo, false);
  assert.equal(situacaoAtivacao(ATIVO).ativo, true);
  assert.throws(() => criarConectorAutorizado({ NODE_ENV: "test" }), { codigo: "E-PERM" });
  // Nenhuma variável com outro nome é lida (ex.: EMUSYS_API_KEY).
  assert.equal(
    situacaoAtivacao({ NODE_ENV: "production", LARMONIA_EMUSYS_AUTORIZACAO: "X", EMUSYS_API_KEY: "y" } as never).ativo,
    false,
  );
});

test("Transporte HTTP · só GET, sem corpo, token no cabeçalho, sem seguir redirecionamento; HTTPS exigido", async () => {
  const pedidos: { metodo?: string; caminho?: string; token?: string; corpo: string }[] = [];
  const srv = createServer(async (req: IncomingMessage, res) => {
    let corpo = "";
    for await (const c of req) corpo += c;
    pedidos.push({ metodo: req.method, caminho: req.url, token: req.headers.token as string, corpo });
    if (req.url?.startsWith("/v1/professores")) {
      res.writeHead(302, { location: "http://127.0.0.1:1/outro" }).end();
      return;
    }
    res.writeHead(200, { "content-type": "application/json", "X-RateLimit-Remaining": "100" });
    res.end(JSON.stringify([{ id: 1, aluno: { id: 77, nome: "N", cpf: "000" }, contrato_atual: { disciplinas: [] } }]));
  });
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok));
  const porta = (srv.address() as AddressInfo).port;
  try {
    const c = criarConectorEmusys({
      transporte: transporteHttp({ permitirHttpLocal: true, tempoLimiteMs: 5000 }),
      obterCredencial: () => TOKEN_SINTETICO,
      urlBase: `http://127.0.0.1:${porta}/v1`,
    });
    const m = await c.listarMatriculas();
    assert.equal(m[0].idPessoa, "77");
    assert.ok(!JSON.stringify(m).includes("000"), "CPF descartado");
    assert.deepEqual(pedidos[0], { metodo: "GET", caminho: "/v1/matriculas", token: TOKEN_SINTETICO, corpo: "" });
    await assert.rejects(c.listarProfessores(), { codigo: "E-TMP" });
    assert.equal(pedidos.length, 2, "o redirecionamento não foi seguido");
    const externo = criarConectorEmusys({
      transporte: transporteHttp({ permitirHttpLocal: true }),
      obterCredencial: () => TOKEN_SINTETICO,
      urlBase: "http://emusys.exemplo.invalid/v1",
    });
    await assert.rejects(externo.listarMatriculas(), { codigo: "E-TMP" });
  } finally {
    srv.close();
  }
});

test("Configuração · vínculos e mapeamento só por decisão da Direção, com chave e auditoria sem nomes", async () => {
  const [a, b, c] = pessoas;
  await assert.rejects(
    vincular(db.app, pedido(P.coordenacao), { tipo: "pessoa", alvoId: a.id, idExterno: 501 }),
    { codigo: "E-PERM" },
  );
  const p1 = pedido();
  const r1 = await vincular(db.app, p1, { tipo: "pessoa", alvoId: a.id, idExterno: 501 });
  assert.equal((await vincular(db.app, p1, { tipo: "pessoa", alvoId: a.id, idExterno: 501 })).repetida, true);
  await assert.rejects(
    vincular(db.app, pedido(), { tipo: "pessoa", alvoId: b.id, idExterno: 501 }),
    { codigo: "E-VAL" },
  );
  await vincular(db.app, pedido(), { tipo: "pessoa", alvoId: b.id, idExterno: 502 });
  await vincular(db.app, pedido(), { tipo: "pessoa", alvoId: c.id, idExterno: 503 });
  await vincular(db.app, pedido(), { tipo: "profissional", alvoId: P.titular, idExterno: 301 });
  await vincular(db.app, pedido(), { tipo: "profissional", alvoId: P.outro, idExterno: 302 });
  const m1 = await mapearDisciplina(db.app, pedido(), { disciplinaId: 11, nucleoId: "kids", etapa: "IM1" });
  const m2 = await mapearDisciplina(db.app, pedido(), { disciplinaId: 11, nucleoId: "kids", etapa: "IM2" });
  const versoes = await db.app.query(
    `SELECT id, etapa, fim IS NULL AS aberto FROM mapeamento_disciplina WHERE disciplina_id = '11' ORDER BY registrado_em, id`,
  );
  assert.equal(versoes.rowCount, 2, "versão anterior preservada");
  assert.deepEqual(
    versoes.rows.map((x) => [x.id, x.aberto]).sort(),
    [[m1.id, false], [m2.id, true]].sort(),
  );
  const j = await ligarJornadaDisciplina(db.app, pedido(), { jornadaId: a.jornada, disciplinaId: 11 });
  assert.equal(j.id, a.jornada);
  assert.ok(r1.id);
  const aud = await db.admin.query(`SELECT referencias::text AS t FROM auditoria WHERE operacao LIKE 'emusys.%'`);
  assert.ok(aud.rowCount! >= 7);
  for (const x of aud.rows) assert.ok(!/Prof\(a\)|Fictíci|Sintétic/.test(x.t), x.t);
});

test("Conciliação · minimiza antes de gravar, registra divergências para a C-10 e não muda titularidade", async () => {
  const titularAntes = await contar(`SELECT * FROM periodo_titularidade`);
  const r = await executarReconciliacao(db.app, conectorSimulado(), { incluirAulas: true });
  assert.equal(r.situacao, "em_dia");
  assert.equal(r.matriculasLidas, 2);
  const tipos = (await db.app.query<{ tipo: string; referencias: Record<string, string> }>(
    `SELECT tipo, referencias FROM divergencia_integracao ORDER BY tipo`,
  )).rows;
  const tem = (t: string, f: (x: Record<string, string>) => boolean = () => true) =>
    tipos.some((x) => x.tipo === t && f(x.referencias));
  assert.ok(tem("disciplina_sem_mapeamento_institucional", (x) => x.disciplinaId === "12"));
  assert.ok(tem("disciplina_sem_mapeamento_institucional", (x) => x.disciplinaId === "99"));
  assert.ok(!tem("disciplina_sem_mapeamento_institucional", (x) => x.disciplinaId === "11"));
  assert.ok(tem("professor_da_aula_diverge_da_disciplina", (x) => x.idProfessorDaAula === "302"));
  assert.ok(tem("vinculo_sem_correspondente", (x) => x.idPessoa === "503"));
  assert.equal(
    (await db.app.query(`SELECT situacao FROM vinculo_integracao WHERE id_externo = '503'`)).rows[0].situacao,
    "sem_correspondente",
  );
  // Minimização no que foi gravado (critério INT-01 §13).
  const gravado = JSON.stringify((await db.admin.query(`SELECT * FROM matricula_emusys`)).rows);
  for (const proibido of ["cpf", "000.000", "valor_mensal", "123.45", "financeiro", "Contratante", "Aluno Sintético", "lead"])
    assert.ok(!gravado.includes(proibido), proibido);
  const m501 = (await db.admin.query(
    `SELECT m.qtd_contratos, m.data_prevista_ultima_aula::text AS prevista, m.data_efetiva_encerramento
       FROM matricula_emusys m JOIN vinculo_integracao v ON v.id = m.vinculo_id WHERE v.id_externo = '501'`,
  )).rows[0];
  assert.deepEqual(m501, { qtd_contratos: 2, prevista: "2027-06-30", data_efetiva_encerramento: null });
  assert.equal(await contar(`SELECT * FROM periodo_titularidade`), titularAntes);
  // Repetir não duplica divergências.
  const antes = await contar(`SELECT * FROM divergencia_integracao`);
  await executarReconciliacao(db.app, conectorSimulado(), { incluirAulas: true });
  assert.equal(await contar(`SELECT * FROM divergencia_integracao`), antes);
  const ex = await db.admin.query(`SELECT situacao, matriculas_lidas FROM execucao_conector ORDER BY id`);
  assert.deepEqual(ex.rows.map((x) => x.situacao), ["em_dia", "em_dia"]);
  const aud = await db.admin.query(
    `SELECT ator_id, referencias::text AS t FROM auditoria WHERE operacao = 'conector.emusys.reconciliacao'`,
  );
  assert.equal(aud.rowCount, 2);
  assert.equal(aud.rows[0].ator_id, null);
  assert.ok(!/Sintétic|cpf/.test(aud.rows[0].t));
});

test("Conciliação · limite do fornecedor esgotado: execução 'limitada_429' e erro reprocessável", async () => {
  await assert.rejects(
    executarReconciliacao(db.app, conectorSimulado({ respostas429: 5 })),
    { codigo: "E-TMP" },
  );
  const ult = await db.admin.query(`SELECT situacao FROM execucao_conector ORDER BY id DESC LIMIT 1`);
  assert.equal(ult.rows[0].situacao, "limitada_429");
});

test("Webhooks · 404 sem ativação, segredo errado ou tipo desconhecido", async () => {
  const corpo = JSON.stringify({ aluno: { id: 501 } });
  for (const [env, seg, tipo] of [
    [{}, SEGREDO, "matricula_alterada"],
    [{ ...ATIVO, NODE_ENV: "development" }, SEGREDO, "matricula_alterada"],
    [ATIVO, "segredo-errado", "matricula_alterada"],
    [ATIVO, SEGREDO, "matricula_excluida"],
  ] as const)
    assert.equal((await processarWebhook(db.app, env, seg, tipo, corpo)).status, 404);
  assert.equal(await contar(`SELECT * FROM evento_integracao`), 0);
});

test("Webhooks · finalização grava só a data efetiva; repetição não tem efeito; texto não muda titularidade", async () => {
  const titularAntes = await contar(`SELECT * FROM periodo_titularidade`);
  const fim = JSON.stringify({
    aluno: { id: 501, cpf: "000.000.000-00" },
    motivo: "Interrompida",
    data_ultima_aula: "2026-12-15",
    observacao: "texto livre que não deve ser guardado",
  });
  const r1 = await processarWebhook(db.app, ATIVO, SEGREDO, "matricula_finalizacao", fim);
  assert.deepEqual(r1, { status: 200, corpo: { situacao: "processado" } });
  const r2 = await processarWebhook(db.app, ATIVO, SEGREDO, "matricula_finalizacao", fim);
  assert.deepEqual(r2, { status: 200, corpo: { situacao: "duplicado" } });
  assert.equal(await contar(`SELECT * FROM evento_integracao`), 1);
  const ev = JSON.stringify((await db.admin.query(`SELECT * FROM evento_integracao`)).rows);
  assert.ok(!/cpf|texto livre|000\.000/.test(ev), "sem payload no registro técnico");
  const m = (await db.admin.query(
    `SELECT m.data_efetiva_encerramento::text AS efetiva, m.releitura_pendente
       FROM matricula_emusys m JOIN vinculo_integracao v ON v.id = m.vinculo_id WHERE v.id_externo = '501'`,
  )).rows[0];
  assert.deepEqual(m, { efetiva: "2026-12-15", releitura_pendente: true });
  await processarWebhook(
    db.app,
    ATIVO,
    SEGREDO,
    "matricula_alterada",
    JSON.stringify({ aluno: { id: 501 }, descricao: "Professor alterado para Prof(a) Sintético 3" }),
  );
  assert.equal(await contar(`SELECT * FROM periodo_titularidade`), titularAntes);
  // Pessoa sem vínculo: vira divergência, não cadastro automático.
  await processarWebhook(db.app, ATIVO, SEGREDO, "matricula_renovacao", JSON.stringify({ id_aluno: 999 }));
  assert.equal(
    await contar(`SELECT * FROM divergencia_integracao WHERE tipo = 'evento_sem_vinculo' AND referencias->>'idPessoa' = '999'`),
    1,
  );
  assert.equal(await contar(`SELECT * FROM vinculo_integracao WHERE id_externo = '999'`), 0);
  assert.equal(
    (await processarWebhook(db.app, ATIVO, SEGREDO, "matricula_alterada", "{não é json")).status,
    400,
  );
  assert.equal(
    (await processarWebhook(db.app, ATIVO, SEGREDO, "matricula_alterada", JSON.stringify({ x: 1 }))).status,
    422,
  );
});

test("C-10 · Direção vê todas; Coordenação só as dos seus núcleos e sem configuração; professor não vê", async () => {
  const todas = await listarDivergencias(db.app, sessao(P.direcao, ["direcao"]));
  assert.ok(todas.length >= 5);
  assert.ok(todas.every((d) => d.situacao === "aberta"));
  const a = pessoas[0];
  await db.app.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio) VALUES ($1, $2, $3, current_date)`,
    [P.coordenacao, a.nucleo, P.direcao],
  );
  const coord = await listarDivergencias(db.app, sessao(P.coordenacao, ["coordenacao"]));
  assert.ok(coord.length > 0);
  assert.ok(coord.every((d) => d.tipo !== "disciplina_sem_mapeamento_institucional"));
  const pessoasNoNucleo = new Set(
    (await db.app.query<{ pessoa_id: string }>(`SELECT pessoa_id FROM jornada WHERE nucleo_id = $1`, [a.nucleo])).rows.map(
      (x) => x.pessoa_id,
    ),
  );
  assert.ok(coord.every((d) => d.pessoaId && pessoasNoNucleo.has(d.pessoaId)));
  assert.ok(coord.length < todas.length);
  await assert.rejects(listarDivergencias(db.app, sessao(P.titular, ["professor"])), { codigo: "E-PERM" });
});

test("Banco · a aplicação não apaga vínculos, mapeamentos, eventos nem divergências; vínculo não troca de alvo", async () => {
  for (const sql of [
    `DELETE FROM vinculo_integracao`,
    `DELETE FROM mapeamento_disciplina`,
    `DELETE FROM evento_integracao`,
    `DELETE FROM divergencia_integracao`,
    `DELETE FROM matricula_emusys`,
    `UPDATE vinculo_integracao SET id_externo = '9999' WHERE id_externo = '501'`,
    `UPDATE mapeamento_disciplina SET nucleo_id = 'base-musical' WHERE disciplina_id = '11'`,
  ])
    await assert.rejects(db.app.query(sql), Error, sql);
});
