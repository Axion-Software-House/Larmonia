// Observação MISA (ESC-08; CT-13) e marco consolidado de evolução musical
// (CT-12, efeito da ESC-28). A matriz vem de src/data/pedagogy.json
// (conferida); demais dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  DIMENSOES_INVALIDAS,
  listarObservacoesMisa,
  MISA_PENDENTE,
  registrarObservacaoMisa,
  type PedidoObservacaoMisa,
} from "../../src/server/servicos/professor/misa.ts";
import { publicarMatriz } from "../../src/server/servicos/matrizes.ts";
import { lerMapa, listarMarcos, registrarMapa, type Conteudo } from "../../src/server/servicos/nivelamento.ts";
import { abrirCiclo, analisarTarefa, lerCiclo } from "../../src/server/servicos/coordenacao/ciclos.ts";
import { listarLinhaDoTempo } from "../../src/server/servicos/professor/jornadas.ts";

type Nivel = { title: string; columns: string[][] };
const MATRIZES = JSON.parse(readFileSync("src/data/pedagogy.json", "utf8")).matrices as Record<string, Nivel[]>;
const HOMOLOGADO = { LARMONIA_HOMOLOGACAO_MISA: "Ato fictício de homologação" };

let db: BancoTeste;
let P: Record<string, string>;
let IM = "";
let J = { id: "", nucleo_id: "", descricao: "" };
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const professor = () => sessao(P.titular, ["professor"]);
const substituto = () => sessao(P.outro, ["professor"]);
let n = 0;
const chave = () => "teste-misa-" + ++n;
const obs = (extra: Partial<PedidoObservacaoMisa> = {}): PedidoObservacaoMisa => ({
  jornadaId: IM,
  chaveOperacao: chave(),
  versaoEsperada: 0,
  data: "2026-12-01",
  referencia: "Responde ao som com o corpo.",
  descricao: "Balançou ao ouvir o tambor (fictício)",
  dimensoes: [],
  ...extra,
});

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  IM = (
    await db.admin.query(
      `SELECT j.id FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
        WHERE pt.profissional_id = $1 AND pt.tipo = 'titular' AND j.etapa ~ '^IM[123]$' ORDER BY j.id LIMIT 1`,
      [P.titular],
    )
  ).rows[0].id;
  J = (
    await db.admin.query(
      `SELECT j.id, j.nucleo_id, j.descricao FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
        WHERE pt.profissional_id = $1 AND pt.tipo = 'titular' AND COALESCE(j.etapa, '') !~ '^IM[123]$'
          AND j.descricao = ANY($2) ORDER BY j.id LIMIT 1`,
      [P.titular, Object.keys(MATRIZES)],
    )
  ).rows[0];
  // Substituto vigente na Jornada IM, para a regra "só o autor edita".
  await db.admin.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, registrado_por)
     VALUES ($1, $2, 'substituicao', current_date - 1, current_date + 30, $3)`,
    [IM, P.outro, P.coordenacao],
  );
  const conta = (
    await db.admin.query(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, 'Direção fictícia', 'direcao.misa@ficticio.test', true, 'ativa') RETURNING id`,
      [P.direcao],
    )
  ).rows[0].id;
  await db.admin.query(
    `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio) VALUES ($1, 'direcao', $2, current_date - 1)`,
    [conta, P.coordenacao],
  );
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio) VALUES ($1, $2, $3, current_date)`,
    [P.coordenacao, J.nucleo_id, P.direcao],
  );
});
after(async () => {
  await db?.encerrar();
});

test("ESC-08 · MISA recusado até a homologação B-02", async () => {
  await assert.rejects(registrarObservacaoMisa(db.app, professor(), obs(), {}), { message: MISA_PENDENTE });
});

test("ESC-08 · CT-13: dimensões de zero a quatro, sem nível; só Iniciação Musical; só o autor edita", async () => {
  const reg = (s: SessaoPortal, extra: Partial<PedidoObservacaoMisa> = {}) =>
    registrarObservacaoMisa(db.app, s, obs(extra), HOMOLOGADO);
  await assert.rejects(reg(coordA()), { codigo: "E-PERM" });
  await assert.rejects(reg(sessao(P.direcao, ["professor"])), { codigo: "E-PERM" });
  await assert.rejects(reg(professor(), { jornadaId: J.id }), { message: /Iniciação Musical/ });
  await assert.rejects(reg(professor(), { descricao: " " }), { codigo: "E-VAL" });
  await assert.rejects(reg(professor(), { data: "2099-01-01" }), { message: "Informe uma data até hoje." });
  await assert.rejects(reg(professor(), { dimensoes: ["Movimento", "Interação", "Som", "Acolhimento", "Ritmo"] }), {
    message: DIMENSOES_INVALIDAS,
  });
  await assert.rejects(reg(professor(), { dimensoes: ["Som", "Som"] }), { message: DIMENSOES_INVALIDAS });
  await assert.rejects(reg(professor(), { dimensoes: ["Nota 5"] }), { message: DIMENSOES_INVALIDAS });
  const zero = await reg(professor());
  const quatro = await reg(professor(), { dimensoes: ["Movimento", "Interação", "Som", "Acolhimento"], proximoConvite: "Convite (fictício)" });
  assert.deepEqual([zero.versao, quatro.versao], [1, 1]);
  // Edição: só o autor, por nova versão.
  await assert.rejects(reg(substituto(), { observacaoId: zero.observacaoId, versaoEsperada: 1 }), {
    message: "Edite apenas observações próprias.",
  });
  const editada = await reg(professor(), { observacaoId: zero.observacaoId, versaoEsperada: 1, descricao: "Descrição revisada (fictícia)" });
  assert.equal(editada.versao, 2);
  await assert.rejects(reg(professor(), { observacaoId: zero.observacaoId, versaoEsperada: 1 }), { codigo: "E-VER" });
  // O substituto no período registra as próprias.
  await reg(substituto());
  const lista = await listarObservacoesMisa(db.app, professor(), IM);
  const z = lista.find((o) => o.id === zero.observacaoId)!;
  assert.deepEqual([z.versao, z.descricao, z.anteriores.length, z.anteriores[0].descricao], [
    2,
    "Descrição revisada (fictícia)",
    1,
    "Balançou ao ouvir o tambor (fictício)",
  ]);
  assert.equal(lista.length, 3);
  assert.ok((await listarLinhaDoTempo(db.app, professor(), IM)).some((e) => e.titulo === "Observação individual registrada"));
});

test("CT-12 · marco: um por validação com evolução, com todos os conteúdos alterados; sem evolução, sem marco", async () => {
  await publicarMatriz(db.app, { chaveOperacao: chave(), decididoPor: P.direcao }, { instrumento: J.descricao, niveis: MATRIZES[J.descricao] });
  const niveis = (await lerMapa(db.app, professor(), J.id)).matriz!.niveis;
  const revisados = Object.fromEntries(niveis.flatMap((_, i) => [[`${i}-1`, true], [`${i}-2`, true]]));
  const salvar = async (conteudos: Record<string, Conteudo>) =>
    registrarMapa(db.app, professor(), {
      jornadaId: J.id,
      chaveOperacao: chave(),
      versaoEsperada: (await lerMapa(db.app, professor(), J.id)).versao,
      revisados,
      conteudos,
    });
  const validar = async (cicloNome: string) => {
    const { cicloId } = await abrirCiclo(db.app, coordA(), {
      chaveOperacao: chave(),
      tipo: "Revisão do mapa",
      nome: cicloNome,
      prazo: "2027-03-31",
      jornadaId: J.id,
    });
    return cicloId;
  };
  await salvar({ "0-1-0": { state: "Em desenvolvimento" }, "0-1-1": { state: "Alcançado" } });
  const c1 = await validar("Nivelamento A (fictício)");
  await salvar({
    "0-1-0": { state: "Alcançado" },
    "0-1-1": { state: "Alcançado" },
    "0-1-2": { state: "Em desenvolvimento" },
    "0-2-0": { state: "Consolidado" },
  });
  const t1 = (await lerCiclo(db.app, coordA(), c1)).tarefas[0];
  const k = chave();
  const concluir = { tarefaId: t1.id, chaveOperacao: k, versaoEsperada: t1.versao, decisao: "Concluído", nota: "Validado (fictício)" };
  await analisarTarefa(db.app, coordA(), concluir);
  await analisarTarefa(db.app, coordA(), concluir);
  let marcos = await listarMarcos(db.app, professor(), J.id);
  assert.equal(marcos.length, 1, "um único marco; a repetição (E-DUP) não duplica");
  assert.deepEqual(
    marcos[0].mudancas.map((m) => [m.dimensao, m.antes, m.depois]),
    [
      ["Conteúdo Musical", "Em desenvolvimento", "Alcançado"],
      ["Conteúdo Musical", "Não observado", "Em desenvolvimento"],
      ["Conteúdo Técnico", "Não observado", "Consolidado"],
    ],
  );
  assert.ok(!("nivelGeral" in marcos[0]), "sem nível geral do aluno");
  const eventos = (await listarLinhaDoTempo(db.app, professor(), J.id)).filter((e) => e.titulo === "Marco consolidado de evolução musical");
  assert.equal(eventos.length, 1);
  // Nova validação sem mudança de leitura: sem marco.
  const c2 = await validar("Nivelamento B (fictício)");
  const atual = await lerMapa(db.app, professor(), J.id);
  await salvar(atual.conteudos);
  const t2 = (await lerCiclo(db.app, coordA(), c2)).tarefas[0];
  await analisarTarefa(db.app, coordA(), { tarefaId: t2.id, chaveOperacao: chave(), versaoEsperada: t2.versao, decisao: "Concluído", nota: "Sem evolução (fictício)" });
  marcos = await listarMarcos(db.app, professor(), J.id);
  assert.equal(marcos.length, 1, "avaliação sem evolução não gera marco");
});
