// Módulo da Coordenação · etapa 1: conferência de inconsistências (ESC-34,
// C-10) e publicação de orientações gerais (ESC-37). Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  informarInconsistencia,
  listarMinhasInconsistencias,
} from "../../src/server/servicos/professor/inconsistencias.ts";
import { listarOrientacoes } from "../../src/server/servicos/professor/orientacoes.ts";
import {
  CONFERENCIA_EXIGIDA,
  CORRECAO_EXIGIDA,
  listarInconsistencias,
  registrarAcaoInconsistencia,
} from "../../src/server/servicos/coordenacao/inconsistencias.ts";
import {
  listarOrientacoesPublicadas,
  publicarOrientacao,
  SEM_DESTINATARIOS,
} from "../../src/server/servicos/coordenacao/orientacoes.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J = { id: "", nucleo_id: "" };
let OUTRO_NUCLEO = "";
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const coord = () => sessao(P.coordenacao, ["coordenacao"]);
const coordOutro = () => sessao(P.outro, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const professor = () => sessao(P.titular, ["professor"]);
let n = 0;
const chave = () => "teste-coord-inc-" + ++n;

before(async () => {
  db = await criarBancoTeste();
  P = db.profissionais;
  J = await jornadaPorRef(db, "helena-v");
  OUTRO_NUCLEO = J.nucleo_id === "kids" ? "base-musical" : "kids";
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $2, $4, current_date), ($3, $5, $4, current_date)`,
    [P.coordenacao, J.nucleo_id, P.outro, P.direcao, OUTRO_NUCLEO],
  );
});
after(async () => {
  await db?.encerrar();
});

test("ESC-34 · escopo por núcleo, ações da C-10 e acompanhamento na P-14", async () => {
  const { inconsistenciaId: id } = await informarInconsistencia(db.app, professor(), {
    chaveOperacao: chave(),
    tipo: "Horário",
    jornadaId: J.id,
    descricao: "Horário diferente (fictício)",
  });
  const { inconsistenciaId: semJornada } = await informarInconsistencia(db.app, professor(), {
    chaveOperacao: chave(),
    tipo: "Aluno não aparece",
    nomeInformado: "Aluno Fictício",
    descricao: "Não aparece na lista (fictício)",
  });
  assert.deepEqual((await listarInconsistencias(db.app, coord())).map((x) => x.id), [id]);
  assert.deepEqual(await listarInconsistencias(db.app, coordOutro()), []);
  assert.deepEqual((await listarInconsistencias(db.app, direcao())).map((x) => x.id).sort(), [id, semJornada].sort());
  await assert.rejects(listarInconsistencias(db.app, professor()), { codigo: "E-PERM" });

  const acao = (extra: Record<string, unknown>) =>
    registrarAcaoInconsistencia(db.app, coord(), {
      inconsistenciaId: id,
      chaveOperacao: chave(),
      versaoEsperada: 1,
      acao: "Registrar devolutiva",
      texto: "Devolutiva fictícia",
      ...extra,
    } as Parameters<typeof registrarAcaoInconsistencia>[2]);
  await assert.rejects(acao({ texto: " " }), { codigo: "E-VAL" });
  await assert.rejects(acao({ acao: "Corrigir cadastro" }), { codigo: "E-VAL" });
  await assert.rejects(
    registrarAcaoInconsistencia(db.app, coordOutro(), {
      inconsistenciaId: id,
      chaveOperacao: chave(),
      versaoEsperada: 1,
      acao: "Registrar devolutiva",
      texto: "x",
    }),
    { codigo: "E-PERM" },
  );
  await assert.rejects(
    registrarAcaoInconsistencia(db.app, coord(), {
      inconsistenciaId: semJornada,
      chaveOperacao: chave(),
      versaoEsperada: 1,
      acao: "Registrar devolutiva",
      texto: "x",
    }),
    { codigo: "E-PERM" },
  );
  assert.deepEqual(await acao({}).then((r) => [r.situacao, r.versao]), ["Devolutiva disponível", 2]);
  await assert.rejects(acao({ acao: "Encaminhar ao Atendimento" }), { codigo: "E-VER" });
  await acao({ versaoEsperada: 2, acao: "Encaminhar ao Atendimento", texto: "Encaminhado (fictício)" });
  // Sem o retorno do Atendimento (fora da V1.0), conferir e encerrar ficam indisponíveis.
  await assert.rejects(acao({ versaoEsperada: 3, acao: "Confirmar sincronização", conferidaNoPortal: true }), {
    message: CORRECAO_EXIGIDA,
  });
  // Simula o retorno do Atendimento (A-01) direto no banco.
  await db.admin.query(
    `UPDATE inconsistencia SET situacao_atendimento = 'Correção na origem concluída', versao = versao + 1 WHERE id = $1`,
    [id],
  );
  await assert.rejects(acao({ versaoEsperada: 4, acao: "Confirmar sincronização" }), { message: CORRECAO_EXIGIDA });
  await assert.rejects(acao({ versaoEsperada: 4, acao: "Encerrar após conferência", conferidaNoPortal: true }), {
    message: CONFERENCIA_EXIGIDA,
  });
  await acao({ versaoEsperada: 4, acao: "Confirmar sincronização", conferidaNoPortal: true, texto: "Conferido (fictício)" });
  let [i] = await listarInconsistencias(db.app, coord());
  assert.ok(i.conferidaEm);
  await acao({ versaoEsperada: 5, acao: "Reabrir", texto: "Reaberta (fictício)" });
  [i] = await listarInconsistencias(db.app, coord());
  assert.deepEqual([i.situacao, i.conferidaEm, i.destino], ["Reaberta", null, "Atendimento"]);
  assert.deepEqual(
    i.historico.map((h) => [h.acao, h.situacaoAntes, h.situacaoDepois]),
    [
      ["Registrar devolutiva", "Aguardando conferência", "Devolutiva disponível"],
      ["Encaminhar ao Atendimento", "Devolutiva disponível", "Aguardando Atendimento"],
      ["Confirmar sincronização", "Aguardando Atendimento", "Sincronização conferida"],
      ["Reabrir", "Sincronização conferida", "Reaberta"],
    ],
  );
  // P-14: o professor vê a devolutiva, o destino e o acompanhamento.
  const minha = (await listarMinhasInconsistencias(db.app, professor())).find((x) => x.id === id)!;
  assert.deepEqual([minha.situacao, minha.devolutiva, minha.destino], ["Reaberta", "Reaberta (fictício)", "Atendimento"]);
  assert.equal(minha.historico.length, 4);
  const aud = (
    await db.admin.query(`SELECT referencias::text AS r FROM auditoria WHERE operacao = 'inconsistencia.esc-34'`)
  ).rows;
  assert.equal(aud.length, 4);
  assert.ok(aud.every((x) => !x.r.includes("fictício")));
});

test("ESC-37 · publicar orientação: escopo do núcleo, destinatários, versões e origem", async () => {
  const base = { nucleoId: J.nucleo_id, texto: "Orientação geral (fictícia)", versaoEsperada: 0 };
  await assert.rejects(publicarOrientacao(db.app, coord(), { ...base, chaveOperacao: chave(), texto: " " }), {
    codigo: "E-VAL",
  });
  await assert.rejects(
    publicarOrientacao(db.app, coord(), { ...base, chaveOperacao: chave(), nucleoId: OUTRO_NUCLEO }),
    { codigo: "E-PERM" },
    "GOV-03: só nos núcleos do coordenador",
  );
  await assert.rejects(publicarOrientacao(db.app, professor(), { ...base, chaveOperacao: chave() }), {
    codigo: "E-PERM",
  });
  await assert.rejects(
    publicarOrientacao(db.app, coord(), { ...base, chaveOperacao: chave(), etapa: "Etapa inexistente" }),
    { message: SEM_DESTINATARIOS },
  );
  const k = chave();
  const r = await publicarOrientacao(db.app, coord(), { ...base, chaveOperacao: k });
  assert.equal(r.versao, 1);
  assert.deepEqual(await publicarOrientacao(db.app, coord(), { ...base, chaveOperacao: k }), { ...r, repetida: true });
  await assert.rejects(publicarOrientacao(db.app, coord(), { ...base, chaveOperacao: chave() }), { codigo: "E-VER" });
  // Mesmo destino, nova versão pela Direção: origem da versão.
  const r2 = await publicarOrientacao(db.app, direcao(), {
    ...base,
    chaveOperacao: chave(),
    versaoEsperada: 1,
    texto: "Orientação revisada (fictícia)",
  });
  assert.deepEqual([r2.orientacaoId, r2.versao], [r.orientacaoId, 2]);
  const individual = await publicarOrientacao(db.app, coord(), {
    ...base,
    chaveOperacao: chave(),
    jornadaId: J.id,
    titulo: "Assunto fictício",
    texto: "Orientação individual (fictícia)",
  });
  // Professor: as duas, com assunto e origem da versão vigente.
  const os = await listarOrientacoes(db.app, professor(), J.id);
  const g = os.find((o) => o.orientacaoId === r.orientacaoId)!;
  assert.deepEqual([g.versao, g.origem, g.titulo], [2, "direcao", "Orientação da Direção"]);
  const ind = os.find((o) => o.orientacaoId === individual.orientacaoId)!;
  assert.deepEqual([ind.origem, ind.titulo], ["coordenacao", "Assunto fictício"]);
  // Listagem da gestão por núcleo.
  assert.equal((await listarOrientacoesPublicadas(db.app, coord())).length, 2);
  assert.equal((await listarOrientacoesPublicadas(db.app, coordOutro())).length, 0);
  await assert.rejects(
    publicarOrientacao(db.app, sessao(P.coordenacao, ["coordenacao", "direcao"]), {
      ...base,
      chaveOperacao: chave(),
      versaoEsperada: 2,
    }),
    { codigo: "E-VAL" },
    "com as duas competências, informa a atuação",
  );
  const r3 = await publicarOrientacao(db.app, sessao(P.coordenacao, ["coordenacao", "direcao"]), {
    ...base,
    chaveOperacao: chave(),
    versaoEsperada: 2,
    atuacao: "coordenacao",
  });
  assert.equal(r3.versao, 3);
});
