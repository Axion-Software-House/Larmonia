// Módulo da Coordenação · etapa 2: apresentações do Recital (ESC-16,
// ESC-17; CT-11) e a realização na situação da indicação. Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { alterarEdicao, criarEdicao } from "../../src/server/servicos/coordenacao/recital-edicoes.ts";
import { indicarExperiencia, listarMinhasIndicacoes } from "../../src/server/servicos/professor/indicacoes.ts";
import { decidirIndicacao, lerIndicacao } from "../../src/server/servicos/coordenacao/indicacoes.ts";
import {
  listarApresentacoes,
  registrarRealizacao,
  salvarApresentacao,
  type PedidoApresentacao,
} from "../../src/server/servicos/coordenacao/recital-apresentacoes.ts";
import { listarLinhaDoTempo } from "../../src/server/servicos/professor/jornadas.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J = { id: "", nucleo_id: "" };
let J2 = "";
let J3 = "";
let J3Titular = "";
let SEM_CONFIRMACAO = "";
let EDICAO = "";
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
const chave = () => "teste-recital-" + ++n;

async function confirmarNoRecital(jornadaId: string, titular: string, coord: SessaoPortal) {
  const { indicacaoId } = await indicarExperiencia(db.app, sessao(titular, ["professor"]), {
    jornadaId,
    chaveOperacao: chave(),
    tipo: "Recital / apresentação",
    edicaoId: EDICAO,
    contribuicao: "Contribuição",
    evidencias: "Evidência",
  });
  await decidirIndicacao(db.app, coord, {
    indicacaoId,
    chaveOperacao: chave(),
    versaoEsperada: 1,
    decisao: "Favorável",
    familia: "Confirmou interesse",
    condicoes: true,
    participacao: "Confirmada",
    devolutiva: "Confirmada (fictícia)",
  });
  return indicacaoId;
}
const pedido = (extra: Partial<PedidoApresentacao> = {}): PedidoApresentacao => ({
  chaveOperacao: chave(),
  versaoEsperada: 0,
  edicaoId: EDICAO,
  musica: "Canção fictícia",
  autoria: "Compositor fictício",
  duracao: 150,
  formacao: "Dupla",
  preparacao: "Em preparação",
  participantes: [
    { jornadaId: J.id, funcao: "Voz" },
    { jornadaId: J2, funcao: "Violão" },
  ],
  ...extra,
});

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  P.coordB = (await db.admin.query(`INSERT INTO profissional (nome_exibicao) VALUES ('Coord B') RETURNING id`)).rows[0].id;
  J = await jornadaPorRef(db, "helena-v");
  const N2 = J.nucleo_id === "kids" ? "base-musical" : "kids";
  const mesmas = (
    await db.admin.query(
      `SELECT j.id FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
        WHERE j.nucleo_id = $1 AND j.id <> $2 AND pt.profissional_id = $3 AND pt.tipo = 'titular' ORDER BY j.id LIMIT 2`,
      [J.nucleo_id, J.id, P.titular],
    )
  ).rows.map((x) => x.id);
  [J2, SEM_CONFIRMACAO] = mesmas;
  const outra = (
    await db.admin.query(
      `SELECT j.id, pt.profissional_id FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
        WHERE j.nucleo_id = $1 AND pt.tipo = 'titular' ORDER BY j.id LIMIT 1`,
      [N2],
    )
  ).rows[0];
  [J3, J3Titular] = [outra.id, outra.profissional_id];
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $2, $4, current_date), ($3, $5, $4, current_date)`,
    [P.coordenacao, J.nucleo_id, P.coordB, P.direcao, N2],
  );
  EDICAO = (await criarEdicao(db.app, coordA(), { chaveOperacao: chave(), nome: "Recital fictício" })).edicaoId;
  await confirmarNoRecital(J.id, P.titular, coordA());
  await confirmarNoRecital(J2, P.titular, coordA());
  await confirmarNoRecital(J3, J3Titular, coordB());
});
after(async () => {
  await db?.encerrar();
});

let AP = "";

test("ESC-16 · preparar: edição, participantes confirmados na edição, duração, formação e quem grava", async () => {
  await assert.rejects(salvarApresentacao(db.app, sessao(P.outro, ["professor"]), pedido()), { codigo: "E-PERM" });
  await assert.rejects(salvarApresentacao(db.app, professor(), pedido({ duracao: 181 })), { codigo: "E-VAL" });
  await assert.rejects(salvarApresentacao(db.app, professor(), pedido({ formacao: "Trio" })), {
    message: "A quantidade de participantes deve corresponder à formação.",
  });
  await assert.rejects(
    salvarApresentacao(db.app, professor(), pedido({ participantes: [{ jornadaId: J.id }, { jornadaId: SEM_CONFIRMACAO }] })),
    { message: "Todos os participantes precisam estar confirmados nesta edição." },
  );
  await assert.rejects(salvarApresentacao(db.app, professor(), pedido({ edicaoId: "00000000-0000-0000-0000-000000000000" })), {
    message: "Informe a edição do Recital.",
  });
  const r = await salvarApresentacao(db.app, professor(), pedido());
  AP = r.apresentacaoId;
  assert.equal(r.versao, 1);
  // Grupo com Jornada de outro núcleo: a Coordenação de um só núcleo não grava (CT-11, item 9).
  const misto = pedido({ musica: "Grupo fictício", formacao: "Grupo", participantes: [{ jornadaId: J.id }, { jornadaId: J3 }] });
  await assert.rejects(salvarApresentacao(db.app, coordA(), { ...misto, atuacao: "coordenacao" }), { codigo: "E-PERM" });
  await salvarApresentacao(db.app, professor(), misto);
  // Alteração: motivo obrigatório; quem sai fica registrado na versão anterior.
  const alt = pedido({ apresentacaoId: AP, versaoEsperada: 1, formacao: "Solo", participantes: [{ jornadaId: J.id, funcao: "Voz" }] });
  await assert.rejects(salvarApresentacao(db.app, coordA(), alt), { message: "Informe o motivo da alteração." });
  await assert.rejects(salvarApresentacao(db.app, coordB(), { ...alt, motivo: "x" }), { codigo: "E-PERM" });
  await salvarApresentacao(db.app, coordA(), { ...alt, motivo: "Ajuste de formação (fictício)" });
  const versoes = (
    await db.admin.query(`SELECT versao, origem, dados->'participantes' AS p FROM apresentacao_recital_versao WHERE apresentacao_id = $1 ORDER BY versao`, [AP])
  ).rows;
  assert.deepEqual(versoes.map((v) => [v.versao, v.origem, v.p.length]), [
    [1, "professor", 2],
    [2, "coordenacao", 1],
  ]);
  await assert.rejects(salvarApresentacao(db.app, coordA(), { ...alt, chaveOperacao: chave(), motivo: "y" }), { codigo: "E-VER" });
  // Professor vê as apresentações das suas Jornadas; outra Coordenação não vê a que não tem Jornada sua.
  assert.equal((await listarApresentacoes(db.app, professor(), EDICAO)).length, 2);
  assert.deepEqual((await listarApresentacoes(db.app, coordB(), EDICAO)).map((a) => a.musica), ["Grupo fictício"]);
});

test("ESC-17 · realização única, presença de cada participante, linha do tempo e indicação realizada", async () => {
  const realizar = (s: SessaoPortal, extra: Record<string, unknown> = {}) =>
    registrarRealizacao(db.app, s, {
      apresentacaoId: AP,
      chaveOperacao: chave(),
      versaoEsperada: 2,
      texto: "Apresentação realizada (fictício)",
      participantes: [{ jornadaId: J.id, presenca: "Presente" }],
      ...extra,
    } as never);
  await assert.rejects(realizar(professor()), { codigo: "E-PERM" });
  await assert.rejects(realizar(coordA(), { participantes: [] }), { codigo: "E-VAL" });
  await assert.rejects(realizar(coordA(), { texto: "" }), { codigo: "E-VAL" });
  await realizar(coordA());
  await assert.rejects(realizar(coordA(), { versaoEsperada: 3 }), { message: "A realização já está registrada." });
  await assert.rejects(
    salvarApresentacao(db.app, coordA(), pedido({ apresentacaoId: AP, versaoEsperada: 3, formacao: "Solo", participantes: [{ jornadaId: J.id }], motivo: "z" })),
    { message: "A realização já está registrada." },
  );
  const minhas = await listarMinhasIndicacoes(db.app, professor());
  assert.equal(minhas.find((x) => x.jornadaId === J.id)!.situacao, "Realizada");
  assert.equal(minhas.find((x) => x.jornadaId === J2)!.situacao, "Confirmada", "J2 saiu da apresentação");
  assert.ok((await listarLinhaDoTempo(db.app, professor(), J.id)).some((e) => e.titulo === "Experiência realizada"));
  const [a] = (await listarApresentacoes(db.app, coordA(), EDICAO)).filter((x) => x.id === AP);
  assert.deepEqual([a.preparacao, a.participantes[0].presenca], ["Realizada", "Presente"]);
});

test("CT-11 · edição encerrada não aceita nova apresentação nem alteração comum", async () => {
  await alterarEdicao(db.app, coordA(), { edicaoId: EDICAO, chaveOperacao: chave(), versaoEsperada: 1, acao: "Registrar realização" });
  await alterarEdicao(db.app, coordA(), { edicaoId: EDICAO, chaveOperacao: chave(), versaoEsperada: 2, acao: "Encerrar edição" });
  await assert.rejects(salvarApresentacao(db.app, professor(), pedido({ musica: "Nova (fictícia)" })), {
    message: "Edição encerrada: alterações só por retificação na C-12.",
  });
  // A indicação continua legível, com a realização preservada.
  const ind = (await listarMinhasIndicacoes(db.app, professor())).find((x) => x.jornadaId === J.id)!;
  assert.equal((await lerIndicacao(db.app, coordA(), ind.id)).situacao, "Realizada");
});
