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
  REFERENCIA_AUTORIZACAO,
  criarConectorAutorizado,
  situacaoAtivacao,
  transporteHttp,
} from "../../src/server/servicos/emusys/ativacao.ts";
import {
  conferirDivergenciasSemMapeamento,
  contarDivergenciasSemMapeamento,
  ligarJornadaDisciplina,
  mapearDisciplina,
  vincular,
} from "../../src/server/servicos/emusys/configuracao.ts";
import { executarReconciliacao } from "../../src/server/servicos/emusys/sincronizacao.ts";
import { processarWebhook } from "../../src/server/servicos/emusys/webhook-http.ts";
import {
  JANELA_SEM_SEGREDO_HORAS,
  chamadaAgendadaAutorizada,
  execucaoRecente,
  executarAgendada,
  reprocessarEventosPendentes,
} from "../../src/server/servicos/emusys/execucao-http.ts";
import { releituraDevida } from "../../src/server/servicos/emusys/persistencia.ts";
import { MATRICULAS_SINTETICAS } from "../fixtures/emusys-simulador.ts";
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
    intervaloMinimoMs: 0,
  });

/** Evento sintético no envelope documentado (1.8.3). */
const evento = (nome: string, id: number, matriculaId: number, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    evento: nome,
    id,
    data_hora_criacao: "2026-12-01 09:00:00",
    escola_id: 77,
    escola_nome: "Escola Sintética",
    matricula: {
      matricula_id: matriculaId,
      nome_aluno: "Aluno Sintético",
      email_responsavel: "r@exemplo.invalid",
      valor: 123.45,
      lead_id: 7001,
    },
    ...extra,
  });

/** Ambiente ATIVADO só para exercitar a rota; o token é sintético. */
const ATIVO = {
  NODE_ENV: "production",
  LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO,
  CRON_SECRET: "cron-ficticio-de-teste-0123456789",
};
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

test("Ativação · fora de produção ou sem credencial: conector real recusado; só o token ativa", () => {
  assert.equal(situacaoAtivacao({}).ativo, false);
  assert.equal(situacaoAtivacao({ ...ATIVO, NODE_ENV: "development" }).ativo, false);
  assert.equal(situacaoAtivacao({ ...ATIVO, LARMONIA_EMUSYS_TOKEN: " " }).ativo, false);
  // Decisão da Direção (02/12/2026): produção e token bastam.
  assert.deepEqual(situacaoAtivacao({ NODE_ENV: "production", LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO }), {
    ativo: true,
    autorizacao: REFERENCIA_AUTORIZACAO,
  });
  assert.throws(() => criarConectorAutorizado({ NODE_ENV: "test" }), { codigo: "E-PERM" });
  // Nenhuma variável com outro nome é lida (ex.: EMUSYS_API_KEY).
  assert.equal(
    situacaoAtivacao({ NODE_ENV: "production", EMUSYS_API_KEY: "y" } as never).ativo,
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
      intervaloMinimoMs: 0,
    });
    const m = await c.listarMatriculas();
    assert.equal(m[0].idPessoa, "77");
    assert.ok(!JSON.stringify(m).includes("000"), "CPF descartado");
    assert.deepEqual(pedidos[0], {
      metodo: "GET",
      caminho: "/v1/matriculas?status=todas&limite=50",
      token: TOKEN_SINTETICO,
      corpo: "",
    });
    await assert.rejects(c.listarProfessores(), { codigo: "E-TMP" });
    assert.equal(pedidos.length, 2, "o redirecionamento não foi seguido");
    const externo = criarConectorEmusys({
      transporte: transporteHttp({ permitirHttpLocal: true }),
      obterCredencial: () => TOKEN_SINTETICO,
      urlBase: "http://emusys.exemplo.invalid/v1",
      intervaloMinimoMs: 0,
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
  const m1 = await mapearDisciplina(db.app, pedido(), { disciplinaId: 11, modalidade: "im1" });
  const m2 = await mapearDisciplina(db.app, pedido(), { disciplinaId: 11, modalidade: "im2" });
  const versoes = await db.app.query(
    `SELECT id, modalidade, fim IS NULL AS aberto FROM mapeamento_disciplina WHERE disciplina_id = '11' ORDER BY registrado_em, id`,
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
  // A carga fictícia sorteia o titular: fixa o professor 301 (P.titular) como titular desta Jornada,
  // para a substituição da aula do 302 ser determinística.
  await db.admin.query(`ALTER TABLE periodo_titularidade DISABLE TRIGGER USER`);
  await db.admin.query(
    `UPDATE periodo_titularidade SET profissional_id = $2, inicio = '2026-02-01' WHERE jornada_id = $1 AND tipo = 'titular'`,
    [pessoas[0].jornada, P.titular],
  );
  await db.admin.query(`ALTER TABLE periodo_titularidade ENABLE TRIGGER USER`);
  const titularAntes = await contar(`SELECT * FROM periodo_titularidade WHERE tipo = 'titular'`);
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
    `SELECT m.id_matricula_emusys, m.status, m.qtd_contratos,
            m.data_prevista_ultima_aula::text AS prevista, m.data_efetiva_encerramento
       FROM matricula_emusys m JOIN vinculo_integracao v ON v.id = m.vinculo_id WHERE v.id_externo = '501'`,
  )).rows;
  assert.deepEqual(m501, [
    {
      id_matricula_emusys: "9001",
      status: "ativa",
      qtd_contratos: 2,
      prevista: "2027-06-30",
      data_efetiva_encerramento: null,
    },
  ]);
  // aula cancelada (professor 304) não vira indício
  assert.ok(!tem("professor_da_aula_diverge_da_disciplina", (x) => x.idProfessorDaAula === "304"));
  // Titularidade não muda. Desde 20/12/2026 (BC-C-05) as aulas 2 e 3 (professor 302 para o
  // aluno do 301) viram substituição pontual de origem Emusys; o titular segue o mesmo.
  assert.equal(await contar(`SELECT * FROM periodo_titularidade WHERE tipo = 'titular'`), titularAntes);
  assert.equal(
    await contar(`SELECT * FROM periodo_titularidade WHERE tipo = 'substituicao' AND origem = 'emusys'`),
    2,
  );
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

test("Webhooks · 404 sem ativação ou com tipo desconhecido", async () => {
  const corpo = evento("matricula_alterada", 1, 9001);
  for (const [env, tipo] of [
    [{}, "matricula_alterada"],
    [{ ...ATIVO, NODE_ENV: "development" }, "matricula_alterada"],
    [{ ...ATIVO, LARMONIA_EMUSYS_TOKEN: "" }, "matricula_alterada"],
    [ATIVO, "lead_criado"],
  ] as const)
    assert.equal((await processarWebhook(db.app, env, tipo, corpo)).status, 404);
  assert.equal(await contar(`SELECT * FROM evento_integracao`), 0);
});

test("Webhooks · finalização grava só a data efetiva; repetição não tem efeito; texto não muda titularidade", async () => {
  const titularAntes = await contar(`SELECT * FROM periodo_titularidade`);
  assert.equal(await releituraDevida(db.app), false);
  const fim = evento("matricula_finalizacao", 100, 9001, {
    finalizacao: {
      data_ultima_aula: "2026-12-15",
      motivo: "Interrompida",
      observacoes: "texto livre que não deve ser guardado",
    },
  });
  const r1 = await processarWebhook(db.app, ATIVO, "matricula_finalizacao", fim);
  assert.deepEqual({ ...r1, gatilho: { idMatricula: (r1.gatilho as { idMatricula: string }).idMatricula } }, { status: 200, corpo: { situacao: "processado" }, gatilho: { idMatricula: "9001" } });
  const r2 = await processarWebhook(db.app, ATIVO, "matricula_finalizacao", fim);
  assert.deepEqual(r2, { status: 200, corpo: { situacao: "duplicado" } });
  assert.equal(await contar(`SELECT * FROM evento_integracao`), 1);
  const ev = JSON.stringify((await db.admin.query(`SELECT * FROM evento_integracao`)).rows);
  assert.ok(!/texto livre|exemplo\.invalid|123\.45|7001|Sintético/.test(ev), "sem payload no registro técnico");
  const m = (await db.admin.query(
    `SELECT m.data_efetiva_encerramento::text AS efetiva, m.releitura_pendente
       FROM matricula_emusys m WHERE m.id_matricula_emusys = '9001'`,
  )).rows[0];
  assert.deepEqual(m, { efetiva: "2026-12-15", releitura_pendente: true });
  assert.equal(await releituraDevida(db.app), false, "releitura recente (menos de 10 min)");
  await processarWebhook(
    db.app,
    ATIVO,
    "matricula_alterada",
    evento("matricula_alterada", 101, 9001, {
      alteracao: { descricao: "Professor alterado para <b>Prof(a) Sintético 3</b>" },
    }),
  );
  assert.equal(await contar(`SELECT * FROM periodo_titularidade`), titularAntes);
  // Matrícula de pessoa sem vínculo: a releitura registra divergência,
  // sem cadastro automático e sem guardar a matrícula.
  await processarWebhook(db.app, ATIVO, "matricula_renovacao", evento("matricula_renovacao", 102, 9003));
  const comNova = [
    ...MATRICULAS_SINTETICAS,
    { id: 9003, status: "ativa", aluno: { id: 999, nome: "Aluno Sintético C", cpf: "444" }, contrato_atual: { disciplinas: [] } },
  ];
  await executarReconciliacao(db.app, conectorSimulado({ matriculas: comNova }));
  assert.equal(
    await contar(
      `SELECT * FROM divergencia_integracao WHERE tipo = 'evento_sem_vinculo'
          AND referencias->>'idPessoa' = '999' AND referencias->>'idMatricula' = '9003'`,
    ),
    1,
  );
  assert.equal(await contar(`SELECT * FROM vinculo_integracao WHERE id_externo = '999'`), 0);
  const m9003 = (await db.admin.query(
    `SELECT vinculo_id, status, releitura_pendente FROM matricula_emusys WHERE id_matricula_emusys = '9003'`,
  )).rows[0];
  assert.deepEqual(m9003, { vinculo_id: null, status: null, releitura_pendente: false });
  // A releitura não apaga a data efetiva que veio do webhook.
  assert.equal(
    (await db.admin.query(
      `SELECT data_efetiva_encerramento::text AS d, releitura_pendente FROM matricula_emusys WHERE id_matricula_emusys = '9001'`,
    )).rows[0].d,
    "2026-12-15",
  );
  assert.equal(
    (await processarWebhook(db.app, ATIVO, "matricula_alterada", "{não é json")).status,
    400,
  );
  assert.equal(
    (await processarWebhook(db.app, ATIVO, "matricula_alterada", JSON.stringify({ x: 1 }))).status,
    422,
  );
  assert.equal(
    (await processarWebhook(db.app, ATIVO, "matricula_alterada", evento("matricula_nova", 103, 9001))).status,
    422,
    "evento do corpo diferente do da URL",
  );
});

test("Webhooks · escola configurada: evento de outra escola recusado com 403, sem registro", async () => {
  const antes = await contar(`SELECT * FROM evento_integracao`);
  const r = await processarWebhook(
    db.app,
    { ...ATIVO, LARMONIA_EMUSYS_ESCOLA_ID: "78" },
    "matricula_alterada",
    evento("matricula_alterada", 200, 9001),
  );
  assert.equal(r.status, 403);
  assert.equal(await contar(`SELECT * FROM evento_integracao`), antes);
  const ok = await processarWebhook(
    db.app,
    { ...ATIVO, LARMONIA_EMUSYS_ESCOLA_ID: "77" },
    "matricula_alterada",
    evento("matricula_alterada", 201, 9001),
  );
  assert.equal(ok.status, 200);
});

test("Execução agendada · 404 sem ativação ou com CRON_SECRET configurado e errado; pendentes reprocessados", async () => {
  for (const [env, auth] of [
    [{ ...ATIVO, NODE_ENV: "development" }, "Bearer " + ATIVO.CRON_SECRET],
    [ATIVO, null],
    [ATIVO, "Bearer errado"],
  ] as const)
    assert.equal((await executarAgendada(db.app, env, auth)).status, 404);
  assert.equal(chamadaAgendadaAutorizada(ATIVO, "Bearer " + ATIVO.CRON_SECRET), true);
  assert.equal(chamadaAgendadaAutorizada({ ...ATIVO, CRON_SECRET: "curto" }, "Bearer curto"), false);
  // Sem CRON_SECRET (decisão da Direção: só o token), a chamada é aceita,
  // mas no máximo uma execução a cada 20 horas.
  const semSegredo = { NODE_ENV: "production", LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO };
  assert.equal(chamadaAgendadaAutorizada(semSegredo, null), true);
  assert.equal(await execucaoRecente(db.app, JANELA_SEM_SEGREDO_HORAS), true, "conciliações anteriores do teste");
  assert.deepEqual(await executarAgendada(db.app, semSegredo, null), { status: 429, corpo: {} });
  await db.admin.query(
    `INSERT INTO evento_integracao (chave, tipo, situacao, tentativas, efeito)
     VALUES ('emusys:77:matricula_nova:300', 'matricula_nova', 'falha_reprocessavel', 1,
             '{"tipo":"conferir_matricula","idMatricula":"9004","sinal":"matricula_nova"}')`,
  );
  assert.deepEqual(await reprocessarEventosPendentes(db.app), { pendentes: 1, processados: 1 });
  assert.equal(
    (await db.admin.query(`SELECT releitura_pendente FROM matricula_emusys WHERE id_matricula_emusys = '9004'`)).rows[0]
      .releitura_pendente,
    true,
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

test("C-10 · conferência das divergências sem mapeamento: só fica aberta a de disciplina ativa sem modalidade", async () => {
  const div = async (chaveDiv: string, tipo: string, refs: Record<string, unknown>) =>
    (
      await db.admin.query<{ id: string }>(
        `INSERT INTO divergencia_integracao (chave, tipo, referencias) VALUES ($1, $2, $3) RETURNING id`,
        [chaveDiv, tipo, JSON.stringify(refs)],
      )
    ).rows[0].id;
  const inativa = await div("teste-sem-map-900", "disciplina_sem_mapeamento_institucional", { idPessoa: "9001", disciplinaId: "900" });
  const mapeada = await div("teste-sem-map-901", "disciplina_sem_mapeamento_institucional", { idPessoa: "9002", disciplinaId: "901" });
  const ativa = await div("teste-sem-map-902", "disciplina_sem_mapeamento_institucional", { idPessoa: "9003", disciplinaId: "902" });
  const evento = await div("teste-sem-vinc-903", "evento_sem_vinculo", { idPessoa: "9004", idMatricula: "77" });
  await mapearDisciplina(db.app, pedido(), { disciplinaId: 901, modalidade: "regular" });
  const ativas = ["901", "902"];

  const situacao = async (id: string) =>
    (await db.admin.query(`SELECT situacao FROM divergencia_integracao WHERE id = $1`, [id])).rows[0].situacao;
  const previa = await contarDivergenciasSemMapeamento(db.app, ativas);
  assert.ok(previa.conferiveis >= 2 && previa.mantidas >= 1);
  assert.equal(await situacao(inativa), "aberta", "a prévia não grava");

  await assert.rejects(conferirDivergenciasSemMapeamento(db.app, pedido(P.coordenacao), { disciplinasAtivas: ativas }), { codigo: "E-PERM" });
  await assert.rejects(conferirDivergenciasSemMapeamento(db.app, pedido(), { disciplinasAtivas: [] }), { codigo: "E-VAL" });

  const p = pedido();
  const r = await conferirDivergenciasSemMapeamento(db.app, p, { disciplinasAtivas: ativas });
  assert.equal(r.conferidas, previa.conferiveis);
  assert.equal(r.mantidas, previa.mantidas);
  assert.deepEqual(
    [await situacao(inativa), await situacao(mapeada), await situacao(ativa), await situacao(evento)],
    ["conferida", "conferida", "aberta", "aberta"],
  );
  assert.equal((await conferirDivergenciasSemMapeamento(db.app, p, { disciplinasAtivas: ativas })).repetida, true);

  const aud = await db.admin.query(
    `SELECT referencias FROM auditoria WHERE operacao = 'emusys.divergencias-sem-mapeamento' AND entidade_id = $1`,
    [p.chaveOperacao],
  );
  assert.equal(aud.rowCount, 1);
  assert.deepEqual(Object.keys(aud.rows[0].referencias).sort(), ["conferidas", "disciplinasAtivas", "executor", "mantidas"].sort());
});
