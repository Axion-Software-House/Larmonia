// Módulo da Coordenação · etapa 1: fila e condução dos pedidos de apoio
// (ESC-23, ESC-24, ESC-64, ESC-65, ESC-66) e PROC-01 com a devolução do
// CT-18. Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { criarPedido, lerPedido, responderPedido } from "../../src/server/servicos/professor/apoio.ts";
import {
  assumirDemanda,
  conduzirPedido,
  devolverDemanda,
  lerPedidoCoordenacao,
  listarFila,
  marcarPedidoVisto,
  reatribuirDemanda,
  transferirDemanda,
} from "../../src/server/servicos/coordenacao/pedidos.ts";
import { atribuirNucleo, encerrarAtribuicaoNucleo } from "../../src/server/servicos/atribuicoes.ts";
import {
  atuarNoEncaminhamento,
  registrarDecisaoInstitucional,
  SOMENTE_EQUIPE,
} from "../../src/server/servicos/direcao/decisoes.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J = { id: "", nucleo_id: "" };
let OUTRO_NUCLEO = "";
const ATRIB: Record<string, string> = {};
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const coordB = () => sessao(P.coordB, ["coordenacao"]);
const coordC = () => sessao(P.coordC, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const professor = () => sessao(P.titular, ["professor"]);
let n = 0;
const chave = () => "teste-coord-apoio-" + ++n;
const proc = () => ({ chaveOperacao: chave(), decididoPor: P.direcao, referencia: "pedido-ficticio" });

async function conta(profissionalId: string, competencia: string, decisor: string) {
  const c = (
    await db.admin.query(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, 'Conta fictícia', $2, true, 'ativa') RETURNING id`,
      [profissionalId, `c${profissionalId.slice(0, 8)}@ficticio.test`],
    )
  ).rows[0].id;
  await db.admin.query(
    `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio) VALUES ($1, $2, $3, current_date - 1)`,
    [c, competencia, decisor],
  );
}
const novoPedido = async (assunto: string) =>
  (
    await criarPedido(db.app, professor(), {
      jornadaId: J.id,
      chaveOperacao: chave(),
      assunto,
      contexto: "Contexto fictício",
      estrategias: ["Estratégia fictícia"],
      prioridade: "Preciso de orientação",
    })
  ).pedidoId;
const versaoHist = async (id: string) => (await lerPedidoCoordenacao(db.app, coordA(), id)).historicoEsperado;

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  for (const k of ["coordB", "coordC"])
    P[k] = (
      await db.admin.query(`INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`, [
        k === "coordB" ? "Coordenação Fictícia B" : "Coordenação Fictícia C",
      ])
    ).rows[0].id;
  await conta(P.direcao, "direcao", P.coordenacao);
  for (const k of ["coordenacao", "coordB", "coordC"]) await conta(P[k], "coordenacao", P.direcao);
  J = await jornadaPorRef(db, "helena-v");
  OUTRO_NUCLEO = J.nucleo_id === "kids" ? "base-musical" : "kids";
  for (const k of ["coordenacao", "coordB"])
    ATRIB[k] = (await atribuirNucleo(db.app, proc(), { profissionalId: P[k], nucleoId: J.nucleo_id })).atribuicaoId;
  ATRIB.coordC = (await atribuirNucleo(db.app, proc(), { profissionalId: P.coordC, nucleoId: OUTRO_NUCLEO }))
    .atribuicaoId;
});
after(async () => {
  await db?.encerrar();
});

test("PROC-01 · atribuir: Direção decide, sem autoatribuição, conta de Coordenação, chave não duplica", async () => {
  await assert.rejects(
    atribuirNucleo(db.app, { ...proc(), decididoPor: P.coordenacao }, { profissionalId: P.coordB, nucleoId: OUTRO_NUCLEO }),
    { codigo: "E-PERM" },
  );
  await assert.rejects(
    atribuirNucleo(db.app, proc(), { profissionalId: P.direcao, nucleoId: OUTRO_NUCLEO }),
    { codigo: "E-PERM" },
    "autoatribuição",
  );
  await assert.rejects(
    atribuirNucleo(db.app, proc(), { profissionalId: P.titular, nucleoId: OUTRO_NUCLEO }),
    { codigo: "E-VAL" },
    "professor sem conta de Coordenação",
  );
  await assert.rejects(
    atribuirNucleo(db.app, proc(), { profissionalId: P.coordenacao, nucleoId: J.nucleo_id }),
    { codigo: "E-VAL" },
    "já vigente",
  );
  const p = proc();
  const r = await atribuirNucleo(db.app, p, { profissionalId: P.coordB, nucleoId: OUTRO_NUCLEO });
  assert.deepEqual(await atribuirNucleo(db.app, p, { profissionalId: P.coordB, nucleoId: OUTRO_NUCLEO }), {
    ...r,
    repetida: true,
  });
  await encerrarAtribuicaoNucleo(db.app, proc(), { atribuicaoId: r.atribuicaoId });
});

let PEDIDO = "";

test("C-02 e C-03 · fila por núcleo, novidade, leitura C1 e ESC-24", async () => {
  PEDIDO = await novoPedido("Leitura rítmica");
  const fila = await listarFila(db.app, coordA());
  const item = fila.find((x) => x.id === PEDIDO)!;
  assert.deepEqual([item.fila, item.novidade, item.responsavelPrincipal], ["Disponível na fila", "Novo pedido", null]);
  assert.equal((await listarFila(db.app, coordC())).some((x) => x.id === PEDIDO), false, "outro núcleo não vê");
  await assert.rejects(lerPedidoCoordenacao(db.app, coordC(), PEDIDO), { codigo: "E-PERM" });
  await assert.rejects(lerPedidoCoordenacao(db.app, professor(), PEDIDO), { codigo: "E-PERM" });
  await assert.rejects(listarFila(db.app, professor()), { codigo: "E-PERM" });
  assert.ok((await listarFila(db.app, direcao())).some((x) => x.id === PEDIDO));
  const antes = (
    await db.admin.query(`SELECT count(*)::int AS n FROM auditoria WHERE operacao = 'leitura.c1.direcao'`)
  ).rows[0].n;
  await lerPedidoCoordenacao(db.app, direcao(), PEDIDO);
  const depois = (
    await db.admin.query(`SELECT count(*)::int AS n FROM auditoria WHERE operacao = 'leitura.c1.direcao'`)
  ).rows[0].n;
  assert.equal(depois, antes + 1, "leitura da Direção registrada (LR)");
  assert.deepEqual(await marcarPedidoVisto(db.app, coordA(), PEDIDO), { visto: true });
  assert.equal((await listarFila(db.app, coordA())).find((x) => x.id === PEDIDO)!.novidade, "");
  assert.equal((await listarFila(db.app, coordB())).find((x) => x.id === PEDIDO)!.novidade, "Novo pedido", "por pessoa");
});

test("ESC-64 · CT-06: só um responsável; o perdedor recebe E-VER; uma única entrada de assunção", async () => {
  const h = await versaoHist(PEDIDO);
  await assert.rejects(
    assumirDemanda(db.app, coordC(), { pedidoId: PEDIDO, chaveOperacao: chave(), historicoEsperado: h }),
    { codigo: "E-PERM" },
  );
  await assert.rejects(
    assumirDemanda(db.app, direcao(), { pedidoId: PEDIDO, chaveOperacao: chave(), historicoEsperado: h }),
    { codigo: "E-PERM" },
  );
  const r = await Promise.allSettled([
    assumirDemanda(db.app, coordA(), { pedidoId: PEDIDO, chaveOperacao: chave(), historicoEsperado: h }),
    assumirDemanda(db.app, coordB(), { pedidoId: PEDIDO, chaveOperacao: chave(), historicoEsperado: h }),
  ]);
  assert.equal(r.filter((x) => x.status === "fulfilled").length, 1);
  const perdeu = r.find((x) => x.status === "rejected") as PromiseRejectedResult;
  assert.equal(perdeu.reason.codigo, "E-VER");
  assert.match(perdeu.reason.message, /já está em condução por/);
  const p = await lerPedidoCoordenacao(db.app, coordA(), PEDIDO);
  assert.equal(p.historico.filter((x) => x.ato === "assumir").length, 1);
  assert.equal(p.fila, "Em condução");
  // Para os passos seguintes, A é a responsável.
  if (p.responsavelPrincipal!.id !== P.coordenacao)
    await transferirDemanda(db.app, coordB(), {
      pedidoId: PEDIDO,
      chaveOperacao: chave(),
      historicoEsperado: p.historicoEsperado,
      destinoId: P.coordenacao,
      justificativa: "Ajuste fictício",
    });
  // O professor não vê entradas da fila.
  const visto = await lerPedido(db.app, professor(), PEDIDO);
  assert.ok(visto.historico.every((x) => x.tipo !== "assignment"));
});

test("ESC-23 · conduzir: orientação ao professor, justificativa interna, concorrência e origem", async () => {
  const h = await versaoHist(PEDIDO);
  const base = {
    pedidoId: PEDIDO,
    acao: "Orientar o professor" as const,
    texto: "Orientação fictícia",
    justificativa: "Memória interna fictícia",
    responsavel: "Professor titular",
    prioridade: "Regular",
    prazo: "2026-12-20",
    finalidade: "reply" as const,
  };
  await assert.rejects(conduzirPedido(db.app, coordA(), { ...base, chaveOperacao: chave(), historicoEsperado: h - 1 }), {
    codigo: "E-VER",
  });
  await assert.rejects(
    conduzirPedido(db.app, coordA(), { ...base, chaveOperacao: chave(), historicoEsperado: h, prazo: "" }),
    { codigo: "E-VAL" },
  );
  await assert.rejects(
    conduzirPedido(db.app, coordA(), { ...base, chaveOperacao: chave(), historicoEsperado: h, acao: "Reabrir pedido" }),
    { codigo: "E-VAL" },
    "ação não corresponde à situação",
  );
  await assert.rejects(conduzirPedido(db.app, coordC(), { ...base, chaveOperacao: chave(), historicoEsperado: h }), {
    codigo: "E-PERM",
  });
  await assert.rejects(conduzirPedido(db.app, professor(), { ...base, chaveOperacao: chave(), historicoEsperado: h }), {
    codigo: "E-PERM",
  });
  const k = chave();
  const r = await conduzirPedido(db.app, coordA(), { ...base, chaveOperacao: k, historicoEsperado: h });
  assert.deepEqual([r.situacao, r.ator], ["Orientação disponível", "Aguardando professor"]);
  assert.deepEqual(await conduzirPedido(db.app, coordA(), { ...base, chaveOperacao: k, historicoEsperado: h }), {
    ...r,
    repetida: true,
  });
  const c = await lerPedidoCoordenacao(db.app, coordA(), PEDIDO);
  const [orientacao, registro] = c.historico.slice(-2);
  assert.deepEqual(
    [orientacao.tipo, orientacao.origem, orientacao.esperaResposta, orientacao.aguardaResposta],
    ["orientation", "coordenacao", true, true],
  );
  assert.deepEqual([registro.tipo, registro.interna, registro.texto], ["decision-record", true, "Memória interna fictícia"]);
  assert.ok(orientacao.alteracoes.some((x) => x.startsWith("Situação:")));
  // Professor: vê a orientação, nunca a justificativa interna.
  const visto = await lerPedido(db.app, professor(), PEDIDO);
  assert.equal(visto.situacao, "Orientação disponível");
  assert.ok(visto.historico.some((x) => x.texto === "Orientação fictícia" && x.aguardaResposta));
  assert.ok(visto.historico.every((x) => x.texto !== "Memória interna fictícia"));
  // Auditoria sem conteúdo.
  const aud = (
    await db.admin.query(`SELECT categoria, referencias::text AS ref FROM auditoria WHERE operacao = 'apoio.esc-23'`)
  ).rows;
  assert.equal(aud.length, 1);
  assert.equal(aud[0].categoria, "C1");
  assert.ok(!aud[0].ref.includes("fictícia"));
  // Retorno do professor vira novidade da Coordenação.
  await marcarPedidoVisto(db.app, coordA(), PEDIDO);
  await responderPedido(db.app, professor(), {
    pedidoId: PEDIDO,
    chaveOperacao: chave(),
    historicoEsperado: visto.historicoEsperado,
    texto: "Retorno fictício",
    resultado: "Ajudou",
    emRespostaA: orientacao.id,
  });
  assert.equal((await listarFila(db.app, coordA())).find((x) => x.id === PEDIDO)!.novidade, "Novo retorno");
  // Direção conduz com origem "direcao"; com as duas competências precisa informar.
  const h2 = await versaoHist(PEDIDO);
  const manter = {
    pedidoId: PEDIDO,
    acao: "Manter em acompanhamento" as const,
    texto: "Acompanhamento fictício",
    responsavel: "Coordenação",
    prioridade: "Alta",
    prazo: "2026-12-30",
  };
  await assert.rejects(
    conduzirPedido(db.app, sessao(P.coordenacao, ["coordenacao", "direcao"]), {
      ...manter,
      chaveOperacao: chave(),
      historicoEsperado: h2,
    }),
    { codigo: "E-VAL" },
  );
  await conduzirPedido(db.app, direcao(), { ...manter, chaveOperacao: chave(), historicoEsperado: h2 });
  const ultima = (await lerPedidoCoordenacao(db.app, coordA(), PEDIDO)).historico.at(-1)!;
  assert.deepEqual([ultima.origem, ultima.tipo], ["direcao", "decision"]);
});

test("ESC-65 e ESC-66 · CT-07: transferir, devolver e reatribuir com justificativa", async () => {
  let h = await versaoHist(PEDIDO);
  const t = { pedidoId: PEDIDO, justificativa: "Redistribuição fictícia" };
  await assert.rejects(
    transferirDemanda(db.app, coordB(), { ...t, chaveOperacao: chave(), historicoEsperado: h, destinoId: P.coordB }),
    { codigo: "E-PERM" },
    "só o responsável atual",
  );
  await assert.rejects(
    transferirDemanda(db.app, coordA(), {
      ...t,
      chaveOperacao: chave(),
      historicoEsperado: h,
      destinoId: P.coordB,
      justificativa: " ",
    }),
    { codigo: "E-VAL" },
  );
  await assert.rejects(
    transferirDemanda(db.app, coordA(), { ...t, chaveOperacao: chave(), historicoEsperado: h, destinoId: P.coordC }),
    { codigo: "E-PERM" },
    "destino sem o núcleo",
  );
  await assert.rejects(
    transferirDemanda(db.app, coordA(), { ...t, chaveOperacao: chave(), historicoEsperado: h, destinoId: "" }),
    { codigo: "E-VAL" },
  );
  const r = await transferirDemanda(db.app, coordA(), {
    ...t,
    chaveOperacao: chave(),
    historicoEsperado: h,
    destinoId: P.coordB,
  });
  assert.equal(r.responsavelPrincipal, P.coordB);
  let c = await lerPedidoCoordenacao(db.app, coordB(), PEDIDO);
  const e = c.historico.at(-1)!;
  assert.deepEqual(
    [e.ato, e.responsavelAnterior, e.responsavelNovo, e.justificativa, e.interna],
    ["transferir", "Coordenação Fictícia A", "Coordenação Fictícia B", "Redistribuição fictícia", true],
  );
  h = c.historicoEsperado;
  await devolverDemanda(db.app, coordB(), { ...t, chaveOperacao: chave(), historicoEsperado: h });
  c = await lerPedidoCoordenacao(db.app, coordB(), PEDIDO);
  assert.deepEqual([c.fila, c.responsavelPrincipal], ["Disponível na fila", null]);
  await assert.rejects(
    reatribuirDemanda(db.app, coordB(), {
      ...t,
      chaveOperacao: chave(),
      historicoEsperado: c.historicoEsperado,
      destinoId: P.coordenacao,
    }),
    { codigo: "E-PERM" },
  );
  await reatribuirDemanda(db.app, direcao(), {
    ...t,
    chaveOperacao: chave(),
    historicoEsperado: c.historicoEsperado,
    destinoId: P.coordenacao,
  });
  c = await lerPedidoCoordenacao(db.app, coordA(), PEDIDO);
  assert.deepEqual([c.responsavelPrincipal?.id, c.historico.at(-1)!.ato, c.historico.at(-1)!.origem], [
    P.coordenacao,
    "reatribuir",
    "direcao",
  ]);
});

test("CT-18 · encerrar a atribuição devolve as demandas abertas; sem outro coordenador, pendente", async () => {
  // Pedido encerrado sob A: não muda.
  const encerrado = await novoPedido("Postura fictícia");
  await assumirDemanda(db.app, coordA(), {
    pedidoId: encerrado,
    chaveOperacao: chave(),
    historicoEsperado: await versaoHist(encerrado),
  });
  await conduzirPedido(db.app, coordA(), {
    pedidoId: encerrado,
    chaveOperacao: chave(),
    historicoEsperado: await versaoHist(encerrado),
    acao: "Encerrar pedido",
    texto: "Encerramento fictício",
    responsavel: "Coordenação",
    prioridade: "Regular",
  });
  const hEncerrado = await versaoHist(encerrado);
  await assert.rejects(
    encerrarAtribuicaoNucleo(db.app, { ...proc(), decididoPor: P.coordenacao }, { atribuicaoId: ATRIB.coordenacao }),
    { codigo: "E-PERM" },
  );
  const r = await encerrarAtribuicaoNucleo(db.app, proc(), { atribuicaoId: ATRIB.coordenacao });
  assert.deepEqual([r.devolvidas, r.pendentes], [1, 0], "volta à fila: B ainda tem o núcleo");
  await assert.rejects(lerPedidoCoordenacao(db.app, coordA(), PEDIDO), { codigo: "E-PERM" });
  let c = await lerPedidoCoordenacao(db.app, coordB(), PEDIDO);
  const e = c.historico.at(-1)!;
  assert.deepEqual([c.fila, e.ato, e.responsavelAnterior, e.justificativa], [
    "Disponível na fila",
    "perda-de-atribuicao",
    "Coordenação Fictícia A",
    "Encerramento da atribuição",
  ]);
  assert.equal((await lerPedidoCoordenacao(db.app, coordB(), encerrado)).historicoEsperado, hEncerrado);
  await assert.rejects(encerrarAtribuicaoNucleo(db.app, proc(), { atribuicaoId: ATRIB.coordenacao }), {
    codigo: "E-VAL",
  });
  // B assume e perde o núcleo: ninguém mais tem o núcleo, fica pendente.
  await assumirDemanda(db.app, coordB(), { pedidoId: PEDIDO, chaveOperacao: chave(), historicoEsperado: c.historicoEsperado });
  const r2 = await encerrarAtribuicaoNucleo(db.app, proc(), { atribuicaoId: ATRIB.coordB });
  assert.deepEqual([r2.devolvidas, r2.pendentes], [1, 1]);
  const d = (await listarFila(db.app, direcao(), { fila: "Pendente de atribuição institucional" })).map((x) => x.id);
  assert.deepEqual(d, [PEDIDO]);
  c = await lerPedidoCoordenacao(db.app, direcao(), PEDIDO);
  assert.equal(c.historico.at(-1)!.ato, "perda-de-atribuicao");
  // Quem passar a ter o núcleo assume a demanda pendente.
  await atribuirNucleo(db.app, proc(), { profissionalId: P.coordC, nucleoId: J.nucleo_id });
  await assumirDemanda(db.app, coordC(), { pedidoId: PEDIDO, chaveOperacao: chave(), historicoEsperado: c.historicoEsperado });
  c = await lerPedidoCoordenacao(db.app, coordC(), PEDIDO);
  assert.deepEqual([c.fila, c.responsavelPrincipal?.id], ["Em condução", P.coordC]);
});

test("F2 · C-02 e C-03: dados das telas (autoria, Jornada, encaminhamento, o que a sessão pode fazer)", async () => {
  // Depois do CT-18, a Coordenação C é quem tem o núcleo; a B volta a tê-lo.
  await atribuirNucleo(db.app, proc(), { profissionalId: P.coordB, nucleoId: J.nucleo_id });
  const id = await novoPedido("Postura ao instrumento");
  const jornada = (
    await db.admin.query(
      `SELECT pe.nome, j.descricao, n.nome AS nucleo FROM jornada j JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN nucleo_formacao n ON n.id = j.nucleo_id WHERE j.id = $1`,
      [J.id],
    )
  ).rows[0];
  const autor = (
    await db.admin.query(`SELECT nome_exibicao FROM profissional WHERE id = $1`, [P.titular])
  ).rows[0].nome_exibicao;
  let item = (await listarFila(db.app, coordC())).find((x) => x.id === id)!;
  assert.deepEqual(
    [item.pessoaNome, item.descricao, item.docente, item.responsavel, item.encaminhamento, item.podeAssumir, item.historicoEsperado],
    [jornada.nome, jornada.descricao, autor, null, null, true, 1],
  );
  assert.equal((await listarFila(db.app, direcao())).find((x) => x.id === id)!.podeAssumir, false, "Direção não assume");
  let c = await lerPedidoCoordenacao(db.app, coordC(), id);
  assert.deepEqual(
    [c.pessoaNome, c.descricao, c.nucleoNome, c.docente, c.podeAssumir, c.souResponsavel, c.podeReatribuir],
    [jornada.nome, jornada.descricao, jornada.nucleo, autor, true, false, false],
  );
  assert.equal(c.registro.length, c.historicoEsperado);
  assert.equal(c.registro[0].kind, "request");
  await assumirDemanda(db.app, coordC(), { pedidoId: id, chaveOperacao: chave(), historicoEsperado: c.historicoEsperado });
  c = await lerPedidoCoordenacao(db.app, coordC(), id);
  assert.deepEqual([c.podeAssumir, c.souResponsavel], [false, true]);
  assert.equal((await lerPedidoCoordenacao(db.app, coordB(), id)).souResponsavel, false);
  assert.equal((await lerPedidoCoordenacao(db.app, direcao(), id)).podeReatribuir, true);
  // Entrada interna (assunção) chega à Coordenação no registro do domínio.
  assert.ok(c.registro.some((l) => l.internal && l.assignment === "assumir"));
  // Encaminhamento da Direção: marca na fila e cartão no detalhe.
  await registrarDecisaoInstitucional(db.app, direcao(), {
    pedidoId: id,
    chaveOperacao: chave(),
    versaoEsperada: 0,
    fundamentacao: "Fundamentação restrita (fictícia)",
    responsavel: "Coordenação Pedagógica",
    proximaRevisao: "2027-01-20",
    providencia: "Conversar com a família (fictício)",
    compartilhamento: SOMENTE_EQUIPE,
  });
  item = (await listarFila(db.app, coordC())).find((x) => x.id === id)!;
  assert.equal(item.encaminhamento, "Enviado");
  c = await lerPedidoCoordenacao(db.app, coordC(), id);
  assert.equal(c.encaminhamentos.length, 1);
  assert.ok(!JSON.stringify(c).includes("Fundamentação restrita"), "fundamentação não chega à Coordenação");
  const f = c.encaminhamentos[0];
  await atuarNoEncaminhamento(db.app, coordC(), {
    encaminhamentoId: f.id,
    chaveOperacao: chave(),
    eventosEsperados: f.events.length,
    acao: "recebimento",
  });
  assert.equal((await listarFila(db.app, coordC())).find((x) => x.id === id)!.encaminhamento, "Recebido");
});
