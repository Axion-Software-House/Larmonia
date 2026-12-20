// Módulo da Coordenação · etapa 1: acompanhamento Singular (ESC-35, C-11),
// orientação no pedido vinculado (DN-03), trava do Nível 3 (B-01) e a
// natureza "Atendimento Singular" na P-04 (CT-09). Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { aulasDiarias, criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import { registrarTransicaoAutorizada, TROCA_DEFINITIVA } from "../../src/server/servicos/titularidade.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { lerPedido } from "../../src/server/servicos/professor/apoio.ts";
import { registrarAula } from "../../src/server/servicos/professor/registro-aula.ts";
import {
  FINALIDADE_OBRIGATORIA,
  lerSingular,
  lerSingularCompartilhado,
  listarSingular,
  MANTER_PRESERVA,
  NIVEIS_SUPORTE,
  NIVEL3_PENDENTE,
  registrarDecisaoSingular,
  type PedidoDecisaoSingular,
} from "../../src/server/servicos/coordenacao/singular.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J = { id: "", nucleo_id: "" };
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
const chave = () => "teste-singular-" + ++n;
const HOMOLOGADO = { LARMONIA_HOMOLOGACAO_NIVEL3: "Ato fictício de homologação" };
const SEM_HOMOLOGACAO = {};

const ativar = (extra: Partial<PedidoDecisaoSingular> = {}): PedidoDecisaoSingular => ({
  jornadaId: J.id,
  chaveOperacao: chave(),
  versaoEsperada: 0,
  decisao: "Ativar acompanhamento",
  barreira: "Barreira observada (fictícia)",
  foco: "Foco fictício",
  nivel: NIVEIS_SUPORTE[1],
  especialista: "Especialista Fictício",
  decisaoConjunta: "Decisão conjunta (fictícia)",
  comunicacaoFamilia: "Comunicação à família (fictícia)",
  estrategias: "Estratégia fictícia A\nEstratégia fictícia B",
  responsavel: "Coordenação Pedagógica",
  revisao: "2027-01-15",
  sintese: "Síntese restrita (fictícia)",
  finalidade: "reply",
  ...extra,
});

async function aulaDeHoje() {
  const oc = (
    await db.app.query(
      `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao)
       VALUES ('portal', current_date, '09:00', 'individual', 'Aula fictícia') RETURNING id`,
    )
  ).rows[0].id as string;
  await db.app.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [oc, J.id]);
  await registrarAula(db.app, professor(), {
    ocorrenciaId: oc,
    versaoEsperada: 0,
    chaveOperacao: chave(),
    realizada: true,
    foco: "Foco da aula",
    trabalho: "Trabalho da aula",
    participacoes: [{ jornadaId: J.id, presenca: "presente" }],
  });
  return (
    await db.admin.query(
      `SELECT p.natureza, p.nivel_suporte FROM registro_aula_participacao p
         JOIN registro_aula_versao v ON v.id = p.versao_id JOIN registro_aula a ON a.id = v.registro_id
        WHERE a.ocorrencia_id = $1`,
      [oc],
    )
  ).rows[0];
}

before(async () => {
  db = await criarBancoTeste();
  P = db.profissionais;
  J = await jornadaPorRef(db, "helena-v");
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $2, $4, current_date), ($3, $5, $4, current_date)`,
    [P.coordenacao, J.nucleo_id, P.outro, P.direcao, J.nucleo_id === "kids" ? "base-musical" : "kids"],
  );
});
after(async () => {
  await db?.encerrar();
});

let PEDIDO = "";

test("ESC-35 · ativar: validações, escopo, Nível 3 sem homologação e orientação no pedido vinculado", async () => {
  const r = (p: Partial<PedidoDecisaoSingular>, s = coord(), amb = SEM_HOMOLOGACAO) =>
    registrarDecisaoSingular(db.app, s, ativar(p), amb);
  await assert.rejects(r({ nivel: "" }), { codigo: "E-VAL" });
  await assert.rejects(r({ especialista: " " }), { codigo: "E-VAL" });
  await assert.rejects(r({ decisaoConjunta: "" }), { codigo: "E-VAL" });
  await assert.rejects(r({ revisao: "" }), { codigo: "E-VAL" });
  await assert.rejects(r({ sintese: "" }), { codigo: "E-VAL" });
  await assert.rejects(r({ finalidade: undefined }), { message: FINALIDADE_OBRIGATORIA });
  await assert.rejects(r({ decisao: "Manter acompanhamento" }), { codigo: "E-VAL" });
  await assert.rejects(r({ nivel: NIVEIS_SUPORTE[2] }), { message: NIVEL3_PENDENTE });
  await assert.rejects(r({}, coordOutro()), { codigo: "E-PERM" });
  await assert.rejects(r({}, professor()), { codigo: "E-PERM" });
  assert.equal(await lerSingularCompartilhado(db.app, professor(), J.id), null);

  const p = ativar();
  const a = await registrarDecisaoSingular(db.app, coord(), p, SEM_HOMOLOGACAO);
  assert.deepEqual([a.versao, a.situacao, a.orientacaoEmitida], [1, "Em acompanhamento", true]);
  assert.deepEqual(await registrarDecisaoSingular(db.app, coord(), p, SEM_HOMOLOGACAO), { ...a, repetida: true });
  PEDIDO = a.pedidoId!;
  const origem = (await db.admin.query(`SELECT origem, estrategias FROM pedido_apoio WHERE id = $1`, [PEDIDO])).rows[0];
  assert.deepEqual([origem.origem, origem.estrategias], ["singular", []]);

  // Professor: a orientação no pedido e o plano compartilhado; nada restrito.
  const visto = await lerPedido(db.app, professor(), PEDIDO);
  assert.equal(visto.assunto, "Acompanhamento Singular");
  const o = visto.historico.at(-1)!;
  assert.match(o.texto, /^Acompanhamento Singular ativado\.\n\nEstratégias para a aula:\nEstratégia fictícia A/);
  assert.deepEqual([o.tipo, o.origem, o.aguardaResposta], ["orientation", "coordenacao", true]);
  const plano = await lerSingularCompartilhado(db.app, professor(), J.id);
  assert.deepEqual(plano, {
    ativo: true,
    foco: "Foco fictício",
    nivel: NIVEIS_SUPORTE[1],
    especialista: "Especialista Fictício",
    estrategias: ["Estratégia fictícia A", "Estratégia fictícia B"],
    responsavel: "Coordenação Pedagógica",
    revisao: "2027-01-15",
    situacao: "Em acompanhamento",
  });
  const tudo = JSON.stringify([visto, plano]);
  for (const restrito of ["Barreira", "Síntese", "Decisão conjunta", "Comunicação à família"])
    assert.ok(!tudo.includes(restrito), restrito);
  await assert.rejects(lerSingularCompartilhado(db.app, sessao(P.outro, ["professor"]), J.id), { codigo: "E-PERM" });
});

test("ESC-35 · manter, ajustar, mudar de nível, encerrar e reabrir; DN-03 decide a emissão", async () => {
  let s = await lerSingular(db.app, coord(), J.id);
  assert.deepEqual(s.decisoes, ["Manter acompanhamento", "Ajustar plano", "Encerrar acompanhamento"]);
  assert.equal(s.historico[0].sintese, "Síntese restrita (fictícia)");
  const base = { jornadaId: J.id, sintese: "Síntese (fictícia)" };
  await assert.rejects(
    registrarDecisaoSingular(db.app, coord(), { ...base, chaveOperacao: chave(), versaoEsperada: 0, decisao: "Ajustar plano" }),
    { codigo: "E-VER" },
  );
  await assert.rejects(
    registrarDecisaoSingular(db.app, coord(), {
      ...base,
      chaveOperacao: chave(),
      versaoEsperada: 1,
      decisao: "Manter acompanhamento",
      foco: "Outro foco",
    }),
    { message: MANTER_PRESERVA },
  );
  // Manter sem mudança: nova versão, sem orientação.
  const m = await registrarDecisaoSingular(db.app, coord(), {
    ...base,
    chaveOperacao: chave(),
    versaoEsperada: 1,
    decisao: "Manter acompanhamento",
  });
  assert.deepEqual([m.versao, m.orientacaoEmitida], [2, false]);
  s = await lerSingular(db.app, coord(), J.id);
  const h = s.pedidoVinculado!.historicoEsperado;
  // Ajustar estratégias: emite no mesmo pedido, com conferência do histórico.
  const ajuste = {
    ...base,
    versaoEsperada: 2,
    decisao: "Ajustar plano" as const,
    estrategias: ["Estratégia fictícia C"],
    finalidade: "info" as const,
  };
  await assert.rejects(
    registrarDecisaoSingular(db.app, coord(), { ...ajuste, chaveOperacao: chave(), historicoPedidoEsperado: h - 1 }),
    { codigo: "E-VER" },
  );
  const aj = await registrarDecisaoSingular(db.app, coord(), { ...ajuste, chaveOperacao: chave(), historicoPedidoEsperado: h });
  assert.deepEqual([aj.versao, aj.orientacaoEmitida, aj.pedidoId], [3, true, PEDIDO]);
  const ultima = (await lerPedido(db.app, professor(), PEDIDO)).historico.at(-1)!;
  assert.match(ultima.texto, /^Mudanças no acompanhamento:\nEstratégias para a aula atualizadas\./);
  assert.equal(ultima.esperaResposta, false, "informativa");
  // Mudar de nível exige decisão conjunta e comunicação à família.
  s = await lerSingular(db.app, coord(), J.id);
  const n3 = {
    ...base,
    versaoEsperada: 3,
    decisao: "Ajustar plano" as const,
    nivel: NIVEIS_SUPORTE[2],
    finalidade: "reply" as const,
    historicoPedidoEsperado: s.pedidoVinculado!.historicoEsperado,
  };
  await assert.rejects(registrarDecisaoSingular(db.app, coord(), { ...n3, chaveOperacao: chave() }, HOMOLOGADO), {
    codigo: "E-VAL",
  });
  const nivel3 = { ...n3, decisaoConjunta: "Nova decisão conjunta", comunicacaoFamilia: "Nova comunicação" };
  await assert.rejects(registrarDecisaoSingular(db.app, coord(), { ...nivel3, chaveOperacao: chave() }, SEM_HOMOLOGACAO), {
    message: NIVEL3_PENDENTE,
  });
  await registrarDecisaoSingular(db.app, coord(), { ...nivel3, chaveOperacao: chave() }, HOMOLOGADO);
  const ult = (await lerPedido(db.app, professor(), PEDIDO)).historico.at(-1)!;
  assert.match(ult.texto, /Nível de suporte: Nível 2 — Adaptação pedagógica integrada → Nível 3 — Atendimento especializado/);

  // CT-09: registro do titular com Singular ativo traz natureza e nível.
  assert.deepEqual(await aulaDeHoje(), { natureza: "atendimento_singular", nivel_suporte: 3 });

  // Encerrar: sem orientação; a P-04 volta à natureza comum.
  const e = await registrarDecisaoSingular(
    db.app,
    direcao(),
    { ...base, chaveOperacao: chave(), versaoEsperada: 4, decisao: "Encerrar acompanhamento" },
    HOMOLOGADO,
  );
  assert.deepEqual([e.situacao, e.orientacaoEmitida], ["Encerrado", false]);
  assert.deepEqual(await aulaDeHoje(), { natureza: "aula", nivel_suporte: null });
  // Reabrir: emite de novo (DN-03), no pedido ainda aberto.
  s = await lerSingular(db.app, coord(), J.id);
  assert.deepEqual(s.decisoes, ["Reabrir acompanhamento"]);
  await registrarDecisaoSingular(
    db.app,
    coord(),
    {
      ...base,
      chaveOperacao: chave(),
      versaoEsperada: 5,
      decisao: "Reabrir acompanhamento",
      nivel: NIVEIS_SUPORTE[0],
      decisaoConjunta: "Decisão conjunta da reabertura",
      comunicacaoFamilia: "Comunicação da reabertura",
      finalidade: "reply",
      historicoPedidoEsperado: s.pedidoVinculado!.historicoEsperado,
    },
    HOMOLOGADO,
  );
  s = await lerSingular(db.app, coord(), J.id);
  assert.equal(s.situacao, "Reaberto · em acompanhamento");
  assert.deepEqual(
    s.historico.map((v) => [v.versao, v.decisao, v.situacaoAntes, v.situacaoDepois, v.origem]),
    [
      [6, "Reabrir acompanhamento", "Encerrado", "Em acompanhamento", "coordenacao"],
      [5, "Encerrar acompanhamento", "Em acompanhamento", "Encerrado", "direcao"],
      [4, "Ajustar plano", "Em acompanhamento", "Em acompanhamento", "coordenacao"],
      [3, "Ajustar plano", "Em acompanhamento", "Em acompanhamento", "coordenacao"],
      [2, "Manter acompanhamento", "Em acompanhamento", "Em acompanhamento", "coordenacao"],
      [1, "Ativar acompanhamento", "Sem acompanhamento", "Em acompanhamento", "coordenacao"],
    ],
  );
  assert.equal(s.historico[0].barreira, "Barreira observada (fictícia)", "restritos seguem da versão anterior");
});

test("C-11 · lista por núcleo, leitura C1 da Direção registrada e auditoria sem conteúdo", async () => {
  const lista = await listarSingular(db.app, coord());
  assert.deepEqual(
    lista.map((x) => [x.jornadaId, x.nivel, x.situacao]),
    [[J.id, NIVEIS_SUPORTE[0], "Reaberto · em acompanhamento"]],
  );
  assert.deepEqual(await listarSingular(db.app, coordOutro()), []);
  await assert.rejects(lerSingular(db.app, coordOutro(), J.id), { codigo: "E-PERM" });
  await assert.rejects(listarSingular(db.app, professor()), { codigo: "E-PERM" });
  const conta = async () =>
    (await db.admin.query(`SELECT count(*)::int AS n FROM auditoria WHERE operacao = 'leitura.c1.direcao'`)).rows[0].n;
  const antes = await conta();
  await lerSingular(db.app, direcao(), J.id);
  assert.equal(await conta(), antes + 1);
  const aud = (
    await db.admin.query(`SELECT categoria, referencias::text AS r FROM auditoria WHERE operacao = 'singular.esc-35'`)
  ).rows;
  assert.equal(aud.length, 6);
  assert.ok(aud.every((x) => x.categoria === "C1" && !x.r.includes("fictíci")));
});

test("CT-10 e CT-09 · Nível 3: o nível não troca o titular; depois da troca na C-14, o novo titular registra", async () => {
  const j2 = (
    await db.app.query<{ id: string; versao: number }>(
      `SELECT j.id, j.versao FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
        WHERE j.nucleo_id = $1 AND j.id <> $2 AND pt.profissional_id = $3 AND pt.tipo = 'titular'
        ORDER BY j.id LIMIT 1`,
      [J.nucleo_id, J.id, P.titular],
    )
  ).rows[0];
  const hojeTxt = (await db.app.query<{ d: string }>(`SELECT current_date::text AS d`)).rows[0].d;
  await aulasDiarias(db, [j2.id], hojeTxt, hojeTxt);
  const oc = (
    await db.app.query<{ id: string }>(
      `SELECT o.id FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
        WHERE op.jornada_id = $1 AND o.data = current_date`,
      [j2.id],
    )
  ).rows[0].id;
  await registrarDecisaoSingular(
    db.app,
    coord(),
    ativar({ jornadaId: j2.id, nivel: NIVEIS_SUPORTE[2], especialista: "Especialista N3 Fictício" }),
    HOMOLOGADO,
  );
  const especialista = (
    await db.app.query<{ id: string }>(`INSERT INTO profissional (nome_exibicao) VALUES ('Especialista N3 Fictício') RETURNING id`)
  ).rows[0].id;
  const aula = (s: SessaoPortal) =>
    registrarAula(db.app, s, {
      ocorrenciaId: oc,
      versaoEsperada: 0,
      chaveOperacao: chave(),
      realizada: true,
      foco: "Foco",
      trabalho: "Trabalho",
      participacoes: [{ jornadaId: j2.id, presenca: "presente" }],
    });
  await assert.rejects(aula(sessao(especialista, ["professor"])), { codigo: "E-PERM" }, "antes da troca na C-14");
  await registrarTransicaoAutorizada(db.app, coord(), {
    jornadaId: j2.id,
    versaoEsperada: j2.versao,
    chaveOperacao: chave(),
    tipo: TROCA_DEFINITIVA,
    profissionalId: especialista,
    inicio: hojeTxt,
  });
  await assert.rejects(aula(professor()), { codigo: "E-PERM" }, "titular anterior não registra mais");
  await aula(sessao(especialista, ["professor"]));
  const reg = (
    await db.admin.query(
      `SELECT a.autor_id, p.natureza, p.nivel_suporte FROM registro_aula a
         JOIN registro_aula_versao v ON v.registro_id = a.id JOIN registro_aula_participacao p ON p.versao_id = v.id
        WHERE a.ocorrencia_id = $1`,
      [oc],
    )
  ).rows[0];
  assert.deepEqual(reg, { autor_id: especialista, natureza: "atendimento_singular", nivel_suporte: 3 });
});
