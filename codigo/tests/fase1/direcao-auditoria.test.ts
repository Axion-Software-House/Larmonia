// D-04 · Auditoria Institucional no servidor (F2): só a Direção; registros
// versionados (decisões e configurações) e eventos só referenciais pela
// função `consultar_auditoria`; a aplicação continua sem SELECT na tabela.
// Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { criarPedido } from "../../src/server/servicos/professor/apoio.ts";
import { registrarDecisaoInstitucional, SOMENTE_EQUIPE } from "../../src/server/servicos/direcao/decisoes.ts";
import { alterarConfiguracoes, CONFIGURACAO_INICIAL } from "../../src/server/servicos/direcao/mural-configuracoes.ts";
import { lerAuditoria } from "../../src/server/servicos/direcao/auditoria.ts";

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
const chave = () => "teste-d04-" + ++n;

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  J = await jornadaPorRef(db, "helena-v");
  PEDIDO = (
    await criarPedido(db.app, professor(), {
      jornadaId: J.id,
      chaveOperacao: chave(),
      assunto: "Assunto fictício da auditoria",
      contexto: "Contexto fictício",
      estrategias: ["Estratégia fictícia"],
      prioridade: "Preciso de orientação",
    })
  ).pedidoId;
  for (const versaoEsperada of [0, 1])
    await registrarDecisaoInstitucional(db.app, direcao(), {
      pedidoId: PEDIDO,
      chaveOperacao: chave(),
      versaoEsperada,
      fundamentacao: "Fundamentação restrita v" + (versaoEsperada + 1),
      responsavel: "Coordenação Pedagógica",
      proximaRevisao: "2099-01-20",
      compartilhamento: SOMENTE_EQUIPE,
    });
  await alterarConfiguracoes(db.app, direcao(), {
    chaveOperacao: chave(),
    versaoEsperada: 0,
    valores: CONFIGURACAO_INICIAL,
    vigencia: "2099-01-01",
    motivo: "Motivo fictício",
  });
});
after(async () => {
  await db?.encerrar();
});

test("F2 · D-04: só a Direção; registros versionados e eventos referenciais; tabela sem leitura direta", async () => {
  await assert.rejects(lerAuditoria(db.app, coordA()), { codigo: "E-PERM" });
  await assert.rejects(lerAuditoria(db.app, professor()), { codigo: "E-PERM" });
  await assert.rejects(db.app.query(`SELECT 1 FROM auditoria LIMIT 1`), /permission denied/, "aplicação sem SELECT na tabela");
  const a = await lerAuditoria(db.app, direcao());
  const d = a.decisoes.find((x) => x.pedidoId === PEDIDO)!;
  assert.deepEqual(
    d.versoes.map((v) => [v.versao, v.fundamentacao]),
    [
      [2, "Fundamentação restrita v2"],
      [1, "Fundamentação restrita v1"],
    ],
  );
  assert.equal(d.assunto, "Assunto fictício da auditoria");
  assert.equal(a.configuracoes.historico.length, 1);
  const pedido = a.eventos.find((e) => e.operacao === "apoio.esc-10" && e.entidadeId === PEDIDO)!;
  assert.ok(pedido, "pedido de apoio como evento referencial");
  assert.ok(pedido.autorNome, "autor pelo nome");
  assert.match(pedido.registradoEm, /^\d{4}-\d{2}-\d{2}T/);
  assert.ok(!a.eventos.some((e) => e.operacao === "decisao.esc-41" || e.operacao === "configuracao.esc-43"), "sem repetir os registros");
  assert.ok(!JSON.stringify(a.eventos).includes("Fundamentação"), "eventos sem conteúdo");
  const ordem = a.eventos.map((e) => e.registradoEm);
  assert.deepEqual(ordem, [...ordem].sort().reverse(), "mais recentes primeiro");
});
