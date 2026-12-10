// D-01 · Visão Institucional no servidor (F2): só a Direção; contagens e
// referências sobre os registros, na data do servidor. Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { criarPedido } from "../../src/server/servicos/professor/apoio.ts";
import { conduzirPedido, lerPedidoCoordenacao } from "../../src/server/servicos/coordenacao/pedidos.ts";
import { registrarDecisaoInstitucional, SOMENTE_EQUIPE } from "../../src/server/servicos/direcao/decisoes.ts";
import { lerVisaoInstitucional } from "../../src/server/servicos/direcao/visao.ts";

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
const direcao = () => sessao(P.direcao, ["direcao"]);
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const professor = () => sessao(P.titular, ["professor"]);
let n = 0;
const chave = () => "teste-d01-" + ++n;

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  J = await jornadaPorRef(db, "helena-v");
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio) VALUES ($1, $2, $3, current_date)`,
    [P.coordenacao, J.nucleo_id, P.direcao],
  );
  PEDIDO = (
    await criarPedido(db.app, professor(), {
      jornadaId: J.id,
      chaveOperacao: chave(),
      assunto: "Assunto fictício da visão",
      contexto: "Contexto fictício",
      estrategias: ["Estratégia fictícia"],
      prioridade: "É urgente",
    })
  ).pedidoId;
});
after(async () => {
  await db?.encerrar();
});

test("F2 · D-01: só a Direção; panorama, atenção, decisões e encaminhamentos pelo servidor", async () => {
  await assert.rejects(lerVisaoInstitucional(db.app, coordA()), { codigo: "E-PERM" });
  await assert.rejects(lerVisaoInstitucional(db.app, professor()), { codigo: "E-PERM" });
  let v = await lerVisaoInstitucional(db.app, direcao());
  const total = (await db.admin.query(`SELECT count(*)::int AS n FROM jornada`)).rows[0].n;
  assert.equal(v.panorama.journeys, total);
  assert.equal(v.panorama.byModality.reduce((t, x) => t + x.value, 0), total);
  assert.ok(v.panorama.withTeacher >= 1);
  assert.match(v.dataReferencia, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(v.apoio.open, 1);
  assert.equal(v.decisoes, 0);
  assert.ok(!v.atencao.some((a) => a.id === "support-" + PEDIDO), "sem prioridade alta nem prazo vencido, fora da atenção");

  // Coordenação define prioridade urgente: entra na atenção institucional.
  const p = await lerPedidoCoordenacao(db.app, coordA(), PEDIDO);
  await conduzirPedido(db.app, coordA(), {
    pedidoId: PEDIDO,
    chaveOperacao: chave(),
    historicoEsperado: p.historicoEsperado,
    acao: "Manter em acompanhamento",
    texto: "Informação fictícia",
    responsavel: "Coordenação",
    prioridade: "Urgente",
    prazo: "2099-01-31",
  });
  await registrarDecisaoInstitucional(db.app, direcao(), {
    pedidoId: PEDIDO,
    chaveOperacao: chave(),
    versaoEsperada: 0,
    fundamentacao: "Fundamentação restrita (fictícia)",
    responsavel: "Coordenação Pedagógica",
    proximaRevisao: "2099-02-10",
    providencia: "Providência fictícia",
    compartilhamento: SOMENTE_EQUIPE,
  });
  v = await lerVisaoInstitucional(db.app, direcao());
  const item = v.atencao.find((a) => a.id === "support-" + PEDIDO)!;
  assert.ok(item, "pedido urgente na atenção");
  assert.deepEqual([item.kind, item.screen, item.params.s], ["support", "D-02", PEDIDO]);
  assert.match(item.decision!, /^Decisão institucional registrada em \d{2}\/\d{2}$/);
  assert.equal(v.decisoes, 1);
  assert.deepEqual(v.encaminhamentos, { abertos: 1, devolvidos: 0 });
  assert.ok(!JSON.stringify(v).includes("Fundamentação restrita"), "sem conteúdo restrito");
  assert.deepEqual(
    v.ofertas.map((o) => o.kind),
    ["Encontro Musical", "Sessão Musical"],
  );
});
