// Nivelamento (M4): publicação das matrizes MIL (ESC-46, serviço), mapa do
// titular (ESC-07), validação de exceções (ESC-29), análise da tarefa do
// ciclo "Revisão do mapa" (ESC-28) e orientação de leitura (ESC-25). A
// matriz vem de src/data/pedagogy.json (conferida); demais dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { publicarMatriz } from "../../src/server/servicos/matrizes.ts";
import {
  EXCECAO_INCOMPLETA,
  lerMapa,
  listarNivelamentos,
  orientarLeitura,
  registrarMapa,
  REVISAO_COMPLETA,
  validarExcecao,
  type Conteudo,
} from "../../src/server/servicos/nivelamento.ts";
import { abrirCiclo, analisarTarefa, lerCiclo } from "../../src/server/servicos/coordenacao/ciclos.ts";
import { lerPedido } from "../../src/server/servicos/professor/apoio.ts";

type Nivel = { title: string; columns: string[][] };
const MATRIZES = JSON.parse(readFileSync("src/data/pedagogy.json", "utf8")).matrices as Record<string, Nivel[]>;

let db: BancoTeste;
let P: Record<string, string>;
let J = { id: "", nucleo_id: "", descricao: "" };
let IM = "";
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const coordB = () => sessao(P.coordB, ["coordenacao"]);
const professor = () => sessao(P.titular, ["professor"]);
let n = 0;
const chave = () => "teste-niv-" + ++n;
const pedidoDirecao = (k = chave()) => ({ chaveOperacao: k, decididoPor: P.direcao, referencia: "pedido-ficticio" });
const todosRevisados = (niveis: Nivel[]) =>
  Object.fromEntries(niveis.flatMap((_, i) => [[`${i}-1`, true], [`${i}-2`, true]]));
const versaoMapa = async () => (await lerMapa(db.app, coordA(), J.id)).versao;

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  P.coordB = (await db.admin.query(`INSERT INTO profissional (nome_exibicao) VALUES ('Coord B') RETURNING id`)).rows[0].id;
  const conta = (
    await db.admin.query(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, 'Direção fictícia', 'direcao.niv@ficticio.test', true, 'ativa') RETURNING id`,
      [P.direcao],
    )
  ).rows[0].id;
  await db.admin.query(
    `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio) VALUES ($1, 'direcao', $2, current_date - 1)`,
    [conta, P.coordenacao],
  );
  J = (
    await db.admin.query(
      `SELECT j.id, j.nucleo_id, j.descricao FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
        WHERE pt.profissional_id = $1 AND pt.tipo = 'titular' AND COALESCE(j.etapa, '') !~ '^IM[123]$'
          AND j.descricao = ANY($2) ORDER BY j.id LIMIT 1`,
      [P.titular, Object.keys(MATRIZES)],
    )
  ).rows[0];
  IM = (
    await db.admin.query(
      `SELECT j.id FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
        WHERE pt.profissional_id = $1 AND pt.tipo = 'titular' AND j.etapa ~ '^IM[123]$' ORDER BY j.id LIMIT 1`,
      [P.titular],
    )
  ).rows[0]?.id;
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $2, $4, current_date), ($3, $5, $4, current_date)`,
    [P.coordenacao, J.nucleo_id, P.coordB, P.direcao, J.nucleo_id === "kids" ? "base-musical" : "kids"],
  );
});
after(async () => {
  await db?.encerrar();
});

test("ESC-46 · publicação da matriz: Direção decide, estrutura conferida, versões e chave", async () => {
  const niveis = MATRIZES[J.descricao];
  await assert.rejects(
    publicarMatriz(db.app, { ...pedidoDirecao(), decididoPor: P.coordenacao }, { instrumento: J.descricao, niveis }),
    { codigo: "E-PERM" },
  );
  await assert.rejects(
    publicarMatriz(db.app, pedidoDirecao(), { instrumento: J.descricao, niveis: [{ title: "x", columns: [["a"]] }] }),
    { codigo: "E-VAL" },
  );
  const k = chave();
  const r = await publicarMatriz(db.app, pedidoDirecao(k), { instrumento: J.descricao, niveis });
  assert.equal(r.versao, 1);
  assert.deepEqual(await publicarMatriz(db.app, pedidoDirecao(k), { instrumento: J.descricao, niveis }), { ...r, repetida: true });
  await assert.rejects(publicarMatriz(db.app, pedidoDirecao(), { instrumento: J.descricao, niveis }), {
    message: "Esta matriz já é a versão publicada.",
  });
  const lido = await lerMapa(db.app, professor(), J.id);
  assert.deepEqual([lido.misa, lido.matriz?.versao, lido.versao], [false, 1, 0]);
  const aud = (await db.admin.query(`SELECT categoria FROM auditoria WHERE operacao = 'matriz.publicacao'`)).rows;
  assert.deepEqual(aud.map((x) => x.categoria), ["A"]);
});

test("ESC-07 · mapa do titular: revisão completa, leituras, exceções e versões", async () => {
  const niveis = (await lerMapa(db.app, professor(), J.id)).matriz!.niveis;
  const base = {
    jornadaId: J.id,
    revisados: todosRevisados(niveis),
    conteudos: {
      "0-1-0": { state: "Alcançado" },
      "0-2-0": { state: "Não aplicável", reason: "Adaptação física (fictício)", duration: "Temporária", review: "2027-06-30" },
      "0-2-1": { state: "Não aplicável", reason: "Fora do repertório (fictício)", duration: "Permanente" },
    } as Record<string, Conteudo>,
  };
  const registrar = (s: SessaoPortal, extra: Record<string, unknown> = {}) =>
    registrarMapa(db.app, s, { ...base, chaveOperacao: chave(), versaoEsperada: 0, ...extra } as never);
  await assert.rejects(registrar(coordA()), { codigo: "E-PERM" });
  await assert.rejects(registrar(professor(), { revisados: { "0-1": true } }), { message: REVISAO_COMPLETA });
  await assert.rejects(
    registrar(professor(), { conteudos: { "0-2-0": { state: "Não aplicável", reason: "", duration: "Temporária" } } }),
    { message: EXCECAO_INCOMPLETA },
  );
  await assert.rejects(registrar(professor(), { conteudos: { "0-3-0": { state: "Alcançado" } } }), {
    message: "Critério fora da matriz publicada.",
  });
  await assert.rejects(registrar(professor(), { conteudos: { "0-1-0": { state: "Excelente" } } }), { codigo: "E-VAL" });
  if (IM)
    await assert.rejects(registrarMapa(db.app, professor(), { ...base, jornadaId: IM, chaveOperacao: chave(), versaoEsperada: 0 }), {
      message: /Iniciação Musical/,
    });
  const r = await registrar(professor());
  assert.deepEqual([r.versaoConteudo, r.versao], [1, 1]);
  await assert.rejects(registrar(professor()), { codigo: "E-VER" });
  const lido = await lerMapa(db.app, coordA(), J.id);
  assert.deepEqual(
    lido.excecoes.map((e) => [e.chave, e.situacao]),
    [
      ["0-2-0", "Aguardando validação"],
      ["0-2-1", "Aguardando validação"],
    ],
  );
});

test("ESC-29 · validação da exceção pela Coordenação: data futura, assinatura e escopo", async () => {
  const validar = async (s: SessaoPortal, chaveCriterio: string, decisao: string, extra: Record<string, unknown> = {}) =>
    validarExcecao(db.app, s, {
      jornadaId: J.id,
      chaveOperacao: chave(),
      versaoEsperada: await versaoMapa(),
      chave: chaveCriterio,
      decisao,
      nota: "Conferido (fictício)",
      ...extra,
    });
  await assert.rejects(validar(professor(), "0-2-0", "Validado"), { codigo: "E-PERM" });
  await assert.rejects(validar(coordB(), "0-2-0", "Validado"), { codigo: "E-PERM" });
  await assert.rejects(validar(coordA(), "0-1-0", "Validado"), { message: "Não há exceção registrada neste critério." });
  await assert.rejects(validar(coordA(), "0-2-0", "Validado", { nota: " " }), { codigo: "E-VAL" });
  await validar(coordA(), "0-2-0", "Validado");
  await validar(coordA(), "0-2-1", "Devolvido para ajuste");
  let lido = await lerMapa(db.app, professor(), J.id);
  assert.deepEqual(lido.excecoes.map((e) => e.situacao), ["Validado", "Devolvido para ajuste"]);
  // Exceção com revisão vencida não é validada.
  const vencida = { state: "Não aplicável", reason: "Motivo (fictício)", duration: "Temporária", review: "2026-01-01" };
  await registrarMapa(db.app, professor(), {
    jornadaId: J.id,
    chaveOperacao: chave(),
    versaoEsperada: lido.versao,
    revisados: lido.revisados,
    conteudos: { ...lido.conteudos, "0-2-1": vencida },
  });
  await assert.rejects(validar(coordA(), "0-2-1", "Validado"), { message: "Confira justificativa e data futura de revisão." });
  lido = await lerMapa(db.app, professor(), J.id);
  assert.deepEqual(
    lido.excecoes.map((e) => [e.chave, e.situacao]),
    [
      ["0-2-0", "Validado"],
      ["0-2-1", "Aguardando validação"],
    ],
    "exceção alterada volta a aguardar validação; a inalterada continua validada",
  );
});

test("ESC-28 · ciclo de revisão do mapa: conclui só com as exceções validadas; devolução com dimensão", async () => {
  const { cicloId } = await abrirCiclo(db.app, coordA(), {
    chaveOperacao: chave(),
    tipo: "Revisão do mapa",
    nome: "Nivelamento 2027 (fictício)",
    prazo: "2027-03-31",
    jornadaId: J.id,
  });
  let c = await lerCiclo(db.app, coordA(), cicloId);
  assert.equal(c.tarefas[0].situacao, "Aguardando professor");
  let lido = await lerMapa(db.app, professor(), J.id);
  const semVencida = Object.fromEntries(Object.entries(lido.conteudos).filter(([k]) => k !== "0-2-1"));
  await registrarMapa(db.app, professor(), {
    jornadaId: J.id,
    chaveOperacao: chave(),
    versaoEsperada: lido.versao,
    revisados: lido.revisados,
    conteudos: { ...semVencida, "0-2-1": { state: "Não aplicável", reason: "Novo motivo (fictício)", duration: "Permanente" } },
  });
  c = await lerCiclo(db.app, coordA(), cicloId);
  const t = c.tarefas[0];
  assert.equal(t.situacao, "Em análise");
  const analisar = (decisao: string, extra: Record<string, unknown> = {}, versaoEsperada = t.versao) =>
    analisarTarefa(db.app, coordA(), { tarefaId: t.id, chaveOperacao: chave(), versaoEsperada, decisao, nota: "Orientação (fictícia)", ...extra });
  await assert.rejects(analisar("Concluído"), { message: "Valide as exceções do mapa antes de concluir." });
  await assert.rejects(analisar("Devolvido para ajuste", { dimensao: "Outra" }), { message: "Escolha a dimensão a revisar." });
  lido = await lerMapa(db.app, coordA(), J.id);
  await validarExcecao(db.app, coordA(), {
    jornadaId: J.id,
    chaveOperacao: chave(),
    versaoEsperada: lido.versao,
    chave: "0-2-1",
    decisao: "Validado",
    nota: "Validada (fictício)",
  });
  await analisar("Concluído");
  c = await lerCiclo(db.app, coordA(), cicloId);
  assert.equal(c.tarefas[0].situacao, "Concluído");
});

test("ESC-25 · orientação de leitura no pedido \"Leitura pedagógica\", com finalidade", async () => {
  const orientar = (extra: Record<string, unknown> = {}) =>
    orientarLeitura(db.app, coordA(), {
      jornadaId: J.id,
      chaveOperacao: chave(),
      texto: "Retomar a dimensão técnica (fictício)",
      prazo: "2027-02-15",
      finalidade: "reply",
      historicoEsperado: 0,
      ...extra,
    } as never);
  await assert.rejects(orientar({ finalidade: undefined }), { message: "Escolha a finalidade da orientação." });
  await assert.rejects(orientarLeitura(db.app, coordB(), { jornadaId: J.id, chaveOperacao: chave(), texto: "x", prazo: "2027-02-15", finalidade: "info", historicoEsperado: 0 }), {
    codigo: "E-PERM",
  });
  const { pedidoId } = await orientar();
  const visto = await lerPedido(db.app, professor(), pedidoId);
  assert.equal(visto.assunto, "Leitura pedagógica");
  assert.ok(visto.historico.some((h) => h.tipo === "orientation" && h.aguardaResposta && h.origem === "coordenacao"));
  assert.equal((await db.admin.query(`SELECT origem FROM pedido_apoio WHERE id = $1`, [pedidoId])).rows[0].origem, "leitura");
  await assert.rejects(orientar({ finalidade: "info" }), { codigo: "E-VER" }, "pedido aberto: confere o histórico");
  const segundo = await orientar({ finalidade: "info", historicoEsperado: visto.historicoEsperado });
  assert.equal(segundo.pedidoId, pedidoId, "mesmo pedido aberto");
});

test("C-09 · listagem com Jornada MISA (IM1–IM3): lê as observações sem erro de coluna", async () => {
  assert.ok(IM, "a base fictícia precisa de uma Jornada IM");
  const r = await listarNivelamentos(db.app, sessao(P.direcao, ["direcao"]));
  assert.ok(r.misa.some((m) => m.jornadaId === IM));
});

test("P-08 · disciplina do Emusys com sufixo \"Individual\" lê a matriz publicada pelo instrumento", async () => {
  await db.admin.query(`UPDATE jornada SET descricao = $2 WHERE id = $1`, [J.id, `${J.descricao} Individual`]);
  try {
    const r = await lerMapa(db.app, professor(), J.id);
    assert.ok(r.matriz, "a matriz do instrumento é encontrada");
    assert.equal(r.matriz!.instrumento, J.descricao);
  } finally {
    await db.admin.query(`UPDATE jornada SET descricao = $2 WHERE id = $1`, [J.id, J.descricao]);
  }
});
