// Módulo da Direção · parte B: decisão institucional (ESC-41; D-02; GOV-06),
// encaminhamento Direção → Coordenação (ESC-39, ESC-40; DEC-03), impedimento
// na decisão (CT-15) e a trava da validação jurídica (C-01). Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { criarPedido, lerPedido } from "../../src/server/servicos/professor/apoio.ts";
import { lerPedidoCoordenacao } from "../../src/server/servicos/coordenacao/pedidos.ts";
import {
  atuarNoEncaminhamento,
  ESPECIFICA,
  lerSituacaoDoPedido,
  listarEncaminhamentos,
  registrarDecisaoInstitucional,
  SOMENTE_EQUIPE,
  type PedidoDecisaoInstitucional,
} from "../../src/server/servicos/direcao/decisoes.ts";
import { exigirValidacaoJuridica, VALIDACAO_PENDENTE } from "../../src/server/servicos/direcao/ativacao-juridica.ts";
import { lerSituacaoCompleta, listarSituacoes } from "../../src/server/servicos/direcao/situacoes.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J = { id: "", nucleo_id: "" };
let PEDIDO = "";
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const coordB = () => sessao(P.coordB, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const professor = () => sessao(P.titular, ["professor"]);
let n = 0;
const chave = () => "teste-d02-" + ++n;
const decisao = (extra: Partial<PedidoDecisaoInstitucional> = {}): PedidoDecisaoInstitucional => ({
  pedidoId: PEDIDO,
  chaveOperacao: chave(),
  versaoEsperada: 0,
  fundamentacao: "Fundamentação restrita (fictícia)",
  responsavel: "Coordenação Pedagógica",
  proximaRevisao: "2027-01-20",
  providencia: "Conversar com a família sobre a rotina (fictício)",
  compartilhamento: SOMENTE_EQUIPE,
  ...extra,
});
const encaminhamento = async () => (await lerSituacaoDoPedido(db.app, direcao(), PEDIDO)).encaminhamentos[0];

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  P.coordB = (await db.admin.query(`INSERT INTO profissional (nome_exibicao) VALUES ('Coord B') RETURNING id`)).rows[0].id;
  J = await jornadaPorRef(db, "helena-v");
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $2, $4, current_date), ($3, $5, $4, current_date)`,
    [P.coordenacao, J.nucleo_id, P.coordB, P.direcao, J.nucleo_id === "kids" ? "base-musical" : "kids"],
  );
  PEDIDO = (
    await criarPedido(db.app, professor(), {
      jornadaId: J.id,
      chaveOperacao: chave(),
      assunto: "Situação delicada (fictícia)",
      contexto: "Contexto fictício",
      estrategias: ["Estratégia fictícia"],
      prioridade: "É urgente",
    })
  ).pedidoId;
});
after(async () => {
  await db?.encerrar();
});

test("ESC-41 · decisão da Direção: fundamentação C2, orientação com assinatura e encaminhamento", async () => {
  await assert.rejects(registrarDecisaoInstitucional(db.app, coordA(), decisao()), { codigo: "E-PERM" });
  await assert.rejects(registrarDecisaoInstitucional(db.app, professor(), decisao()), { codigo: "E-PERM" });
  await assert.rejects(registrarDecisaoInstitucional(db.app, direcao(), decisao({ fundamentacao: " " })), { codigo: "E-VAL" });
  await assert.rejects(registrarDecisaoInstitucional(db.app, direcao(), decisao({ compartilhamento: ESPECIFICA })), {
    message: "Escreva a orientação que será compartilhada.",
  });
  await assert.rejects(
    registrarDecisaoInstitucional(db.app, direcao(), decisao({ compartilhamento: ESPECIFICA, orientacao: "Orientação" })),
    { message: "Escolha a finalidade da orientação." },
  );
  const r = await registrarDecisaoInstitucional(
    db.app,
    direcao(),
    decisao({
      compartilhamento: ESPECIFICA,
      orientacao: "Orientação compartilhada (fictícia)",
      finalidade: "reply",
      historicoEsperado: 1,
    }),
  );
  assert.deepEqual([r.versao, r.encaminhamento], [1, "Enviado"]);
  await assert.rejects(registrarDecisaoInstitucional(db.app, direcao(), decisao()), { codigo: "E-VER" });
  // Professor: vê a orientação assinada "Direção Larmonia"; nunca a fundamentação.
  const visto = await lerPedido(db.app, professor(), PEDIDO);
  const o = visto.historico.at(-1)!;
  assert.deepEqual([o.texto, o.autorNome, o.origem, o.aguardaResposta], [
    "Orientação compartilhada (fictícia)",
    "Direção Larmonia",
    "direcao",
    true,
  ]);
  assert.ok(!JSON.stringify(visto).includes("Fundamentação restrita"));
  // Coordenação vê a assinatura; a Direção, também a autoria interna e a fundamentação.
  const c = await lerPedidoCoordenacao(db.app, coordA(), PEDIDO);
  assert.equal(c.historico.at(-1)!.autorNome, "Direção Larmonia");
  const d = await lerSituacaoDoPedido(db.app, direcao(), PEDIDO);
  assert.deepEqual([d.decisoes[0].fundamentacao, d.historico.at(-1)!.autorNome, d.historico.at(-1)!.assinatura], [
    "Fundamentação restrita (fictícia)",
    "Direção Fictícia",
    "Direção Larmonia",
  ]);
  await assert.rejects(lerSituacaoDoPedido(db.app, coordA(), PEDIDO), { codigo: "E-PERM" });
  const aud = (await db.admin.query(`SELECT categoria, referencias::text AS r FROM auditoria WHERE operacao = 'decisao.esc-41'`)).rows;
  assert.ok(aud.length === 1 && aud[0].categoria === "C2" && !aud[0].r.includes("fictíci"));
});

test("ESC-39 e ESC-40 · encaminhamento: confirmação explícita, providência, devolução, reenvio e atualização", async () => {
  const ato = async (s: SessaoPortal, acao: string, texto?: string, eventosEsperados?: number) => {
    const e = await encaminhamento();
    return atuarNoEncaminhamento(db.app, s, {
      encaminhamentoId: e.id,
      chaveOperacao: chave(),
      eventosEsperados: eventosEsperados ?? e.eventosEsperados,
      acao,
      ...(texto ? { texto } : {}),
    });
  };
  await assert.rejects(ato(coordB(), "recebimento"), { codigo: "E-PERM" });
  await assert.rejects(ato(direcao(), "recebimento"), { message: /registrados pela Coordenação/ });
  await assert.rejects(ato(coordA(), "providencia", "x"), { message: /Confirme o recebimento/ });
  assert.equal((await ato(coordA(), "recebimento")).situacao, "Recebido");
  await assert.rejects(ato(coordA(), "providencia"), { message: "Descreva a providência registrada." });
  assert.equal((await ato(coordA(), "providencia", "Família contatada (fictício)")).situacao, "Em andamento");
  await assert.rejects(ato(coordA(), "conclusao", "x", 1), { codigo: "E-VER" });
  assert.equal((await ato(coordA(), "devolucao", "Precisa de decisão da Direção (fictício)")).situacao, "Devolvido à Direção");
  await assert.rejects(ato(coordA(), "reenvio", "x"), { message: /Só a Direção reenvia/ });
  assert.equal((await ato(direcao(), "reenvio", "Retomar com nova orientação (fictício)")).situacao, "Enviado");
  // Nova versão da decisão: providência alterada volta a "Enviado" (atualização); só o prazo, ajuste.
  await ato(coordA(), "recebimento");
  await registrarDecisaoInstitucional(db.app, direcao(), decisao({ versaoEsperada: 1, providencia: "Nova providência (fictícia)" }));
  let e = await encaminhamento();
  assert.deepEqual([e.situacao, e.providencia, e.eventos.at(-1)!.type], ["Enviado", "Nova providência (fictícia)", "atualizacao"]);
  await registrarDecisaoInstitucional(db.app, direcao(), decisao({ versaoEsperada: 2, providencia: "", proximaRevisao: "2027-02-10" }));
  e = await encaminhamento();
  assert.deepEqual([e.situacao, e.prazo, e.eventos.at(-1)!.type], ["Enviado", "2027-02-10", "ajuste"]);
  assert.equal((await listarEncaminhamentos(db.app, coordA())).length, 1);
  assert.deepEqual(await listarEncaminhamentos(db.app, coordB()), []);
});

test("CT-15 · diretora impedida não decide; C-01 · fluxos sensíveis aguardam a validação jurídica", async () => {
  const sit = (await db.admin.query(`SELECT id FROM situacao_institucional WHERE referencia = $1`, ["pedido:" + PEDIDO])).rows[0].id;
  await db.admin.query(
    `INSERT INTO impedimento (situacao_id, profissional_id, registrado_por, motivo) VALUES ($1, $2, $3, 'Motivo fictício')`,
    [sit, P.direcao, P.direcao],
  );
  await assert.rejects(registrarDecisaoInstitucional(db.app, direcao(), decisao({ versaoEsperada: 3 })), {
    message: "Há impedimento registrado para esta decisão.",
  });
  assert.equal((await lerSituacaoDoPedido(db.app, direcao(), PEDIDO)).decisoes.length, 3, "impedida mantém a leitura");
  assert.throws(() => exigirValidacaoJuridica({}), { message: VALIDACAO_PENDENTE });
  assert.doesNotThrow(() => exigirValidacaoJuridica({ LARMONIA_VALIDACAO_JURIDICA_C01: "Parecer fictício" }));
});

test("F2 · D-02: lista com decisão e impedimento; situação completa com a Jornada e o que a sessão pode fazer", async () => {
  await assert.rejects(listarSituacoes(db.app, coordA()), { codigo: "E-PERM" });
  await assert.rejects(lerSituacaoCompleta(db.app, coordA(), PEDIDO), { codigo: "E-PERM" });
  const item = (await listarSituacoes(db.app, direcao())).find((x) => x.id === PEDIDO)!;
  assert.equal(item.decisao?.versao, 3);
  const vigente = (
    await db.admin.query(
      `SELECT proxima_revisao::text AS d FROM decisao_institucional WHERE pedido_id = $1 ORDER BY versao DESC LIMIT 1`,
      [PEDIDO],
    )
  ).rows[0].d;
  assert.equal(item.decisao?.proximaRevisao, vigente, "próxima revisão da versão vigente");
  assert.equal(item.situacaoInstitucional, "aberta");
  assert.equal(item.impedidas.length, 1, "impedimento do teste anterior");
  const s = await lerSituacaoCompleta(db.app, direcao(), PEDIDO);
  const jornada = (
    await db.admin.query(`SELECT pe.nome, j.descricao FROM jornada j JOIN pessoa pe ON pe.id = j.pessoa_id WHERE j.id = $1`, [J.id])
  ).rows[0];
  assert.deepEqual([s.pessoaNome, s.descricao, s.assunto, s.contexto], [
    jornada.nome,
    jornada.descricao,
    "Situação delicada (fictícia)",
    "Contexto fictício",
  ]);
  assert.equal(s.registro.length, s.historicoEsperado);
  assert.equal(s.impedimentos[0].profissionalId, P.direcao);
  assert.equal(s.impedimentos[0].motivo, "Motivo fictício");
  assert.deepEqual([s.podeDecidir, s.motivoSemDecisao], [false, "Há impedimento registrado para esta decisão."]);
  assert.equal(s.eu, P.direcao);
  assert.ok(s.encaminhamentosDominio.length >= 1);
  assert.equal(s.encaminhamentosDominio[0].supportId, PEDIDO);
  assert.equal(typeof s.singularAtivo, "boolean");
  assert.ok(s.versaoSituacao >= 1);
});
