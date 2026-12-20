// Módulo do professor · incremento 3: pedidos de apoio (ESC-10, ESC-11,
// ESC-12). As orientações da Coordenação são inseridas direto no banco (a
// condução pela C-03 é do módulo da Coordenação). Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  criarPedido,
  lerPedido,
  listarPedidos,
  marcarPedidoLido,
  responderPedido,
} from "../../src/server/servicos/professor/apoio.ts";
import { listarLinhaDoTempo } from "../../src/server/servicos/professor/jornadas.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J = "";
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"] = ["professor"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
let n = 0;
const chave = () => "teste-apoio-" + ++n;
const novo = (extra: Record<string, unknown> = {}) => ({
  jornadaId: J,
  chaveOperacao: chave(),
  assunto: "Leitura rítmica",
  contexto: "Contexto fictício do pedido",
  estrategias: ["Estratégia fictícia"],
  prioridade: "Preciso de orientação",
  ...extra,
});
/** Simula a C-03: entrada da Coordenação e nova situação do pedido. */
const conduzir = async (
  pedidoId: string,
  e: { tipo: string; texto: string; interna?: boolean; decisao?: string; espera?: boolean },
  situacao: string,
  proximo: string,
) => {
  const id = (
    await db.admin.query(
      `INSERT INTO pedido_apoio_entrada (pedido_id, ordem, tipo, texto, autor_id, interna, origem, decisao,
         espera_resposta, responder_a)
       VALUES ($1, (SELECT max(ordem) + 1 FROM pedido_apoio_entrada WHERE pedido_id = $1), $2, $3, $4, $5,
         'coordenacao', $6, $7, CASE WHEN $7 THEN 'coordenacao' END) RETURNING id`,
      [pedidoId, e.tipo, e.texto, P.coordenacao, !!e.interna, e.decisao ?? null, e.espera ?? null],
    )
  ).rows[0].id as string;
  await db.admin.query(
    `UPDATE pedido_apoio SET situacao = $2, proximo_ator = $3, versao = versao + 1 WHERE id = $1`,
    [pedidoId, situacao, proximo],
  );
  return id;
};

before(async () => {
  db = await criarBancoTeste();
  P = db.profissionais;
  J = (await jornadaPorRef(db, "helena-v")).id;
});
after(async () => {
  await db?.encerrar();
});

let PEDIDO = "";

test("ESC-10 · criar pedido: campos, prioridade, um aberto por assunto, só o professor vigente", async () => {
  await assert.rejects(criarPedido(db.app, sessao(P.titular), novo({ estrategias: [] })), { codigo: "E-VAL" });
  await assert.rejects(criarPedido(db.app, sessao(P.titular), novo({ prioridade: "Alta" })), { codigo: "E-VAL" });
  await assert.rejects(criarPedido(db.app, sessao(P.outro), novo()), { codigo: "E-PERM" });
  await assert.rejects(criarPedido(db.app, sessao(P.direcao, ["direcao"]), novo()), { codigo: "E-PERM" });
  const k = chave();
  const r = await criarPedido(db.app, sessao(P.titular), novo({ chaveOperacao: k }));
  PEDIDO = r.pedidoId;
  assert.deepEqual(await criarPedido(db.app, sessao(P.titular), novo({ chaveOperacao: k })), { ...r, repetida: true });
  await assert.rejects(
    criarPedido(db.app, sessao(P.titular), novo({ assunto: "  LEITURA RÍTMICA " })),
    (e: { codigo: string; message: string }) => e.codigo === "E-VAL" && /pedido aberto sobre este assunto/.test(e.message),
  );
  const p = await lerPedido(db.app, sessao(P.titular), PEDIDO);
  assert.deepEqual([p.situacao, p.ator, p.historicoEsperado, p.novaOrientacao], ["Aguardando orientação", "Ação da coordenação", 1, false]);
  await assert.rejects(lerPedido(db.app, sessao(P.outro), PEDIDO), { codigo: "E-PERM" });
});

test("ESC-11 · orientação que aguarda resposta: sem atualização espontânea; resposta exige como ajudou; E-VER", async () => {
  const ori = await conduzir(PEDIDO, { tipo: "orientation", texto: "Orientação fictícia", espera: true }, "Orientação disponível", "Aguardando professor");
  await conduzir(PEDIDO, { tipo: "decision-record", texto: "Justificativa interna fictícia", interna: true }, "Orientação disponível", "Aguardando professor");
  const p = await lerPedido(db.app, sessao(P.titular), PEDIDO);
  assert.equal(p.historicoEsperado, 2, "entrada interna não aparece");
  assert.ok(!JSON.stringify(p).includes("interna fictícia"));
  assert.deepEqual([p.ator, p.novaOrientacao, p.historico.find((h) => h.id === ori)?.aguardaResposta], ["Aguardando professor", true, true]);
  const base = { pedidoId: PEDIDO, historicoEsperado: 2, texto: "Retorno fictício" };
  await assert.rejects(
    responderPedido(db.app, sessao(P.titular), { ...base, chaveOperacao: chave(), tipoRetorno: "atualizacao" }),
    (e: { codigo: string; message: string }) => e.codigo === "E-VAL" && /aguardando sua resposta/.test(e.message),
  );
  await assert.rejects(responderPedido(db.app, sessao(P.titular), { ...base, chaveOperacao: chave(), emRespostaA: ori }), { codigo: "E-VAL" });
  await assert.rejects(
    responderPedido(db.app, sessao(P.titular), { ...base, chaveOperacao: chave(), emRespostaA: ori, resultado: "Ajudou", historicoEsperado: 1 }),
    { codigo: "E-VER" },
  );
  await assert.rejects(responderPedido(db.app, sessao(P.outro), { ...base, chaveOperacao: chave(), emRespostaA: ori, resultado: "Ajudou" }), { codigo: "E-PERM" });
  const r = await responderPedido(db.app, sessao(P.titular), { ...base, chaveOperacao: chave(), emRespostaA: ori, resultado: "Ajudou" });
  assert.deepEqual([r.situacao, r.ator], ["Em acompanhamento", "Ação da coordenação"]);
  const depois = await lerPedido(db.app, sessao(P.titular), PEDIDO);
  const ret = depois.historico.at(-1)!;
  assert.deepEqual([ret.tipo, ret.texto, ret.emRespostaA, ret.resultado], ["teacher-return", "Ajudou · Retorno fictício", ori, "Ajudou"]);
  assert.equal(depois.novaOrientacao, false, "responder marca as orientações como vistas");
  await assert.rejects(
    responderPedido(db.app, sessao(P.titular), { ...base, historicoEsperado: 3, chaveOperacao: chave(), emRespostaA: ori, resultado: "Ajudou" }),
    (e: { codigo: string; message: string }) => e.codigo === "E-VAL" && /não aguarda mais resposta/.test(e.message),
  );
  // Sem pendência: atualização espontânea é aceita.
  const u = await responderPedido(db.app, sessao(P.titular), { ...base, historicoEsperado: 3, chaveOperacao: chave(), tipoRetorno: "atualizacao" });
  assert.equal(u.situacao, "Em acompanhamento");
});

test("ESC-11 · pedido de complemento: complemento sem a pergunta sobre a orientação; pedido encerrado recusa retorno", async () => {
  const comp = await conduzir(PEDIDO, { tipo: "decision", decisao: "Solicitar complemento", texto: "Envie um exemplo fictício", espera: true }, "Precisa de complemento", "Aguardando professor");
  const p = await lerPedido(db.app, sessao(P.titular), PEDIDO);
  const r = await responderPedido(db.app, sessao(P.titular), {
    pedidoId: PEDIDO, chaveOperacao: chave(), historicoEsperado: p.historicoEsperado, texto: "Exemplo fictício", emRespostaA: comp,
  });
  assert.equal(r.situacao, "Em acompanhamento");
  assert.equal((await lerPedido(db.app, sessao(P.titular), PEDIDO)).historico.at(-1)?.texto, "Complemento · Exemplo fictício");
  await conduzir(PEDIDO, { tipo: "decision", decisao: "Encerrar pedido", texto: "Encerrado" }, "Concluído", "Ação da coordenação");
  const fim = await lerPedido(db.app, sessao(P.titular), PEDIDO);
  assert.equal(fim.ator, "Encerrados");
  await assert.rejects(
    responderPedido(db.app, sessao(P.titular), { pedidoId: PEDIDO, chaveOperacao: chave(), historicoEsperado: fim.historicoEsperado, texto: "x", tipoRetorno: "atualizacao" }),
    (e: { codigo: string; message: string }) => e.codigo === "E-VAL" && /encerrado/.test(e.message),
  );
  // Encerrado o anterior, o mesmo assunto pode ser pedido de novo.
  assert.ok((await criarPedido(db.app, sessao(P.titular), novo())).pedidoId);
});

test("ESC-12 · leitura marca só a novidade; linha do tempo e auditoria sem o texto; histórico só cresce", async () => {
  const [ultimo] = await listarPedidos(db.app, sessao(P.titular), J);
  await conduzir(ultimo.id, { tipo: "orientation", texto: "Nova orientação fictícia", espera: false }, "Orientação disponível", "Ação da coordenação");
  assert.equal((await lerPedido(db.app, sessao(P.titular), ultimo.id)).novaOrientacao, true);
  await marcarPedidoLido(db.app, sessao(P.titular), ultimo.id);
  assert.equal((await lerPedido(db.app, sessao(P.titular), ultimo.id)).novaOrientacao, false);
  await assert.rejects(marcarPedidoLido(db.app, sessao(P.outro), ultimo.id), { codigo: "E-PERM" });
  const tl = (await listarLinhaDoTempo(db.app, sessao(P.titular), J)).map((e) => e.titulo);
  assert.ok(tl.includes("Pedido de apoio registrado") && tl.includes("Retorno à Coordenação"));
  const aud = JSON.stringify((await db.admin.query(`SELECT referencias FROM auditoria WHERE operacao LIKE 'apoio.%'`)).rows);
  assert.ok(!/fictíci/i.test(aud));
  await assert.rejects(db.app.query(`UPDATE pedido_apoio_entrada SET texto = 'x'`), /só inclusão|permission denied|permissão negada/);
  await assert.rejects(db.app.query(`DELETE FROM pedido_apoio`), /permission denied|permissão negada/);
  await assert.rejects(db.app.query(`UPDATE pedido_apoio SET assunto = 'x', versao = versao + 1`), /não muda/);
});

test("GOV-06 · P-06/P-12: o professor vê só a assinatura da Direção; o registro completo nunca traz o nome interno nem entradas internas", async () => {
  const { pedidoId } = await criarPedido(db.app, sessao(P.titular), novo({ assunto: "Assinatura GOV-06" }));
  const nomeDirecao = (
    await db.admin.query<{ nome: string }>(`SELECT nome_exibicao AS nome FROM profissional WHERE id = $1`, [P.direcao])
  ).rows[0].nome;
  await db.admin.query(
    `INSERT INTO pedido_apoio_entrada (pedido_id, ordem, tipo, texto, autor_id, origem, identificar_diretora, assinatura)
     VALUES ($1, (SELECT max(ordem) + 1 FROM pedido_apoio_entrada WHERE pedido_id = $1), 'orientation',
       'Orientação assinada fictícia', $2, 'direcao', 'Não', 'Direção Larmonia')`,
    [pedidoId, P.direcao],
  );
  await db.admin.query(
    `INSERT INTO pedido_apoio_entrada (pedido_id, ordem, tipo, texto, autor_id, interna, origem)
     VALUES ($1, (SELECT max(ordem) + 1 FROM pedido_apoio_entrada WHERE pedido_id = $1), 'note',
       'NOTA INTERNA FICTICIA', $2, true, 'coordenacao')`,
    [pedidoId, P.coordenacao],
  );
  const p = (await listarPedidos(db.app, sessao(P.titular), J)).find((x) => x.id === pedidoId)!;
  const assinada = p.registro.find((l) => l.text === "Orientação assinada fictícia");
  assert.equal(assinada?.author, "Direção Larmonia");
  assert.equal(p.historico.find((h) => h.texto === "Orientação assinada fictícia")?.autorNome, "Direção Larmonia");
  const json = JSON.stringify(p);
  assert.ok(!json.includes("NOTA INTERNA FICTICIA"), "sem entradas internas (C1)");
  assert.ok(!p.registro.some((l) => l.author === nomeDirecao), "autoria interna não exibida");
  assert.equal(p.registro.length, p.historicoEsperado, "registro e histórico visto são as mesmas entradas");
});
