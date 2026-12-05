// Relatório semestral (ESC-04, ESC-05, ESC-06; CT-19 com ESC-77 e ESC-78)
// e ciclos pedagógicos (ESC-26, ESC-27, ESC-28). Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  decidirRelatorio,
  decidirRetificacao,
  enviarRelatorio,
  lerRelatorio,
  listarRelatorios,
  registrarEntrega,
  REENVIO_APROVADO,
  RETIFICACAO_CONCLUIDA,
  RETIFICACAO_DURANTE,
  solicitarRetificacao,
} from "../../src/server/servicos/relatorio.ts";
import {
  abrirCiclo,
  alterarCiclo,
  analisarTarefa,
  lerCiclo,
  listarCiclos,
  MAPA_INDISPONIVEL,
} from "../../src/server/servicos/coordenacao/ciclos.ts";
import { registrarMomentoAtual } from "../../src/server/servicos/professor/momento-atual.ts";
import { listarLinhaDoTempo } from "../../src/server/servicos/professor/jornadas.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J = { id: "", nucleo_id: "" };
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
const chave = () => "teste-rel-" + ++n;
const BLOCOS = ["Conteúdos (fictício)", "Evoluções (fictício)", "Aspectos (fictício)", "Objetivos (fictício)", ""];
const versao = async () => (await lerRelatorio(db.app, coordA(), J.id)).versao;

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
});
after(async () => {
  await db?.encerrar();
});

test("ESC-04 e ESC-05 · envio em cinco blocos, ajuste por bloco e aprovação", async () => {
  assert.equal((await lerRelatorio(db.app, professor(), J.id)).situacao, "Em elaboração");
  const enviar = (s: SessaoPortal, versaoEsperada: number, blocos = BLOCOS) =>
    enviarRelatorio(db.app, s, { jornadaId: J.id, chaveOperacao: chave(), versaoEsperada, blocos });
  await assert.rejects(enviar(professor(), 0, ["a", "", "c", "d", ""]), { codigo: "E-VAL" });
  await assert.rejects(enviar(sessao(P.outro, ["professor"]), 0), { codigo: "E-PERM" });
  await assert.rejects(enviar(coordA(), 0), { codigo: "E-PERM" });
  const r1 = await enviar(professor(), 0);
  assert.deepEqual([r1.situacao, r1.versaoConteudo], ["Em revisão", 1]);
  await assert.rejects(enviar(professor(), 0), { codigo: "E-VER" });
  const decidir = (s: SessaoPortal, extra: Record<string, unknown>) =>
    decidirRelatorio(db.app, s, { jornadaId: J.id, chaveOperacao: chave(), versaoEsperada: r1.versao, ...extra } as never);
  await assert.rejects(decidir(coordB(), { acao: "Aprovar" }), { codigo: "E-PERM" });
  await assert.rejects(decidir(professor(), { acao: "Aprovar" }), { codigo: "E-PERM" });
  await assert.rejects(decidir(coordA(), { acao: "Solicitar ajuste", bloco: "Evoluções percebidas" }), {
    message: "Descreva o ajuste necessário.",
  });
  await decidir(coordA(), { acao: "Solicitar ajuste", bloco: "Evoluções percebidas", comentario: "Detalhar (fictício)" });
  let lido = await lerRelatorio(db.app, professor(), J.id);
  assert.deepEqual([lido.situacao, lido.ajuste], ["Ajustes solicitados", { bloco: "Evoluções percebidas", pedido: "Detalhar (fictício)" }]);
  await assert.rejects(
    decidirRelatorio(db.app, coordA(), { jornadaId: J.id, chaveOperacao: chave(), versaoEsperada: lido.versao, acao: "Aprovar" }),
    { message: "Aguarde o reenvio do professor antes de decidir." },
  );
  const r2 = await enviar(professor(), lido.versao, BLOCOS.map((b, i) => (i === 1 ? "Evoluções detalhadas" : b)));
  assert.equal(r2.versaoConteudo, 2);
  await decidirRelatorio(db.app, direcao(), { jornadaId: J.id, chaveOperacao: chave(), versaoEsperada: r2.versao, acao: "Aprovar" });
  lido = await lerRelatorio(db.app, professor(), J.id);
  assert.deepEqual([lido.situacao, lido.situacaoNaFila, lido.versoes.length, lido.decisoes.map((d) => d.acao)], [
    "Aprovado",
    "Aprovado · aguarda entrega",
    2,
    ["Devolvido para ajuste", "Aprovado"],
  ]);
  await assert.rejects(enviar(professor(), lido.versao), { message: REENVIO_APROVADO }, "reenvio comum sobre aprovado");
  assert.ok((await listarLinhaDoTempo(db.app, professor(), J.id)).some((e) => e.titulo === "Relatório encaminhado"));
});

test("ESC-06 · entrega à família: só versão aprovada, sem data futura; aprovar não é entregar", async () => {
  const entrega = async (extra: Record<string, unknown>) =>
    registrarEntrega(db.app, coordA(), {
      jornadaId: J.id,
      chaveOperacao: chave(),
      versaoEsperada: await versao(),
      meio: "WhatsApp",
      data: "2026-12-01",
      responsavel: "Coordenação fictícia",
      resultado: "Falha na entrega",
      observacao: "Sem resposta (fictício)",
      ...extra,
    } as never);
  await assert.rejects(entrega({ data: "2099-01-01" }), { message: "A entrega não pode ter data futura." });
  await assert.rejects(entrega({ meio: "Pombo" }), { codigo: "E-VAL" });
  await assert.rejects(
    registrarEntrega(db.app, direcao(), {
      jornadaId: J.id,
      chaveOperacao: chave(),
      versaoEsperada: await versao(),
      meio: "WhatsApp",
      data: "2026-12-01",
      responsavel: "x",
      resultado: "Entregue",
      observacao: "x",
    }),
    { codigo: "E-PERM" },
  );
  assert.equal((await entrega({})).situacaoNaFila, "Aprovado · falha na entrega");
  assert.equal((await entrega({ resultado: "Entregue" })).situacaoNaFila, "Aprovado · entregue");
});

test("CT-19 · retificação: solicitar, recusar com motivo, autorizar, nova versão em revisão e retificado", async () => {
  const sol = async (justificativa: string) =>
    solicitarRetificacao(db.app, professor(), { jornadaId: J.id, chaveOperacao: chave(), versaoEsperada: await versao(), justificativa });
  await assert.rejects(sol(" "), { codigo: "E-VAL" });
  await sol("Nome do repertório errado (fictício)");
  await assert.rejects(sol("De novo"), { message: "Já existe uma solicitação aguardando a decisão da Coordenação." });
  assert.equal((await lerRelatorio(db.app, coordA(), J.id)).situacaoNaFila, "Aprovado · retificação solicitada");
  const dec = async (acao: string, comentario?: string, s = coordA()) =>
    decidirRetificacao(db.app, s, { jornadaId: J.id, chaveOperacao: chave(), versaoEsperada: await versao(), acao, comentario });
  await assert.rejects(dec("Recusar retificação"), { message: "Explique ao professor o motivo da recusa." });
  await assert.rejects(dec("Autorizar retificação", undefined, direcao()), { codigo: "E-PERM" });
  await dec("Recusar retificação", "Não altera o conteúdo (fictício)");
  assert.equal((await lerRelatorio(db.app, professor(), J.id)).situacao, "Aprovado", "recusada: continua aprovado");
  await sol("Agora sim (fictício)");
  await dec("Autorizar retificação");
  let lido = await lerRelatorio(db.app, professor(), J.id);
  assert.deepEqual([lido.situacao, lido.etapaRetificacao, lido.mensagem], ["Em retificação", "Em preparação", RETIFICACAO_DURANTE]);
  const env = await enviarRelatorio(db.app, professor(), {
    jornadaId: J.id,
    chaveOperacao: chave(),
    versaoEsperada: lido.versao,
    blocos: BLOCOS.map((b, i) => (i === 0 ? "Conteúdos corrigidos" : b)),
  });
  assert.deepEqual([env.situacao, env.versaoConteudo], ["Em retificação", 3]);
  await assert.rejects(
    enviarRelatorio(db.app, professor(), { jornadaId: J.id, chaveOperacao: chave(), versaoEsperada: env.versao, blocos: BLOCOS }),
    { message: "A nova versão já está em revisão pela Coordenação." },
  );
  await decidirRelatorio(db.app, coordA(), { jornadaId: J.id, chaveOperacao: chave(), versaoEsperada: env.versao, acao: "Aprovar" });
  lido = await lerRelatorio(db.app, professor(), J.id);
  assert.deepEqual([lido.situacao, lido.mensagem, lido.situacaoNaFila], ["Retificado", RETIFICACAO_CONCLUIDA, "Retificado · aguarda entrega"]);
  // A versão aprovada anterior continua no histórico, intacta.
  assert.deepEqual(lido.versoes.map((v) => [v.versaoConteudo, v.retificacao, v.blocos[0]]), [
    [3, true, "Conteúdos corrigidos"],
    [2, false, "Conteúdos (fictício)"],
    [1, false, "Conteúdos (fictício)"],
  ]);
  assert.deepEqual(lido.retificacoes.map((r) => r.estado), ["Recusada", "Autorizada"]);
  assert.equal((await listarRelatorios(db.app, coordB())).length, 0);
});

test("ESC-26 a ESC-28 · ciclo: tarefas por Jornada elegível, análise da versão enviada e encerramento", async () => {
  await assert.rejects(abrirCiclo(db.app, direcao(), { chaveOperacao: chave(), tipo: "Revisão do Momento Atual", nome: "x", prazo: "2027-01-31" }), {
    codigo: "E-PERM",
  });
  await assert.rejects(abrirCiclo(db.app, coordA(), { chaveOperacao: chave(), tipo: "Revisão do mapa", nome: "x", prazo: "2027-01-31" }), {
    message: MAPA_INDISPONIVEL,
  });
  const { cicloId } = await abrirCiclo(db.app, coordA(), {
    chaveOperacao: chave(),
    tipo: "Revisão do Momento Atual",
    nome: "Revisão de dezembro (fictício)",
    prazo: "2027-01-31",
    jornadaId: J.id,
  });
  let c = await lerCiclo(db.app, coordA(), cicloId);
  assert.deepEqual([c.contagem.total, c.tarefas[0].situacao], [1, "Aguardando professor"]);
  await assert.rejects(lerCiclo(db.app, coordB(), cicloId), { codigo: "E-PERM" });
  const t = c.tarefas[0];
  const analisar = (decisao: string, versaoEsperada: number) =>
    analisarTarefa(db.app, coordA(), { tarefaId: t.id, chaveOperacao: chave(), versaoEsperada, decisao, nota: "Orientação (fictícia)" });
  await assert.rejects(analisar("Concluído", 1), { message: "Aguarde o envio do professor." });
  const campos = {
    objetivo: "Objetivo",
    focoAtual: "Foco",
    conteudos: "Conteúdos",
    estrategias: "Estratégias",
    cuidados: "Cuidados",
    proximaRevisao: "2027-03-01",
  };
  await registrarMomentoAtual(db.app, professor(), { jornadaId: J.id, versaoEsperada: 0, chaveOperacao: chave(), campos });
  c = await lerCiclo(db.app, coordA(), cicloId);
  assert.equal(c.tarefas[0].situacao, "Em análise");
  await analisar("Devolvido para ajuste", 1);
  await assert.rejects(analisar("Concluído", 2), { message: "Aguarde o reenvio da atividade corrigida." });
  const encerrar = async () =>
    alterarCiclo(db.app, coordA(), {
      cicloId,
      chaveOperacao: chave(),
      versaoEsperada: (await lerCiclo(db.app, coordA(), cicloId)).versao,
      acao: "Encerrar ciclo",
      prazo: "2027-01-31",
      motivo: "Fim (fictício)",
    });
  await assert.rejects(encerrar(), { message: "Conclua a análise de todas as atividades antes de encerrar o ciclo." });
  await registrarMomentoAtual(db.app, professor(), { jornadaId: J.id, versaoEsperada: 1, chaveOperacao: chave(), campos: { ...campos, focoAtual: "Foco ajustado" } });
  await analisar("Concluído", 2);
  await encerrar();
  c = (await listarCiclos(db.app, coordA())).find((x) => x.id === cicloId)!;
  assert.deepEqual([c.situacao, c.contagem.concluidas, c.historico.map((h) => h.acao)], ["Encerrado", 1, ["Abertura", "Encerrar ciclo"]]);
  // Ciclo de relatório: a tarefa segue a situação do relatório (aprovado/retificado: concluído).
  const rel = await abrirCiclo(db.app, coordA(), {
    chaveOperacao: chave(),
    tipo: "Relatório semestral",
    nome: "Relatório 2027.1 (fictício)",
    prazo: "2027-06-30",
    jornadaId: J.id,
  });
  const cr = await lerCiclo(db.app, coordA(), rel.cicloId);
  assert.equal(cr.tarefas[0].situacao, "Aguardando professor", "base: versão já existente na abertura");
  await assert.rejects(
    analisarTarefa(db.app, coordA(), { tarefaId: cr.tarefas[0].id, chaveOperacao: chave(), versaoEsperada: 1, decisao: "Concluído", nota: "x" }),
    { message: "O relatório é analisado na C-07." },
  );
});
