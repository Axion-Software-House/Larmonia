// Módulo da Coordenação · etapa 2: edições do Recital (CT-11; ESC-70 a
// ESC-72), indicações de experiência (ESC-14, ESC-30; CT-01) e presença na
// oferta (ESC-33), com as regras de vagas, conclusão e cancelamento da
// oferta. Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  alterarEdicao,
  criarEdicao,
  lerEdicao,
  retificarEdicao,
} from "../../src/server/servicos/coordenacao/recital-edicoes.ts";
import { indicarExperiencia, listarMinhasIndicacoes } from "../../src/server/servicos/professor/indicacoes.ts";
import {
  decidirIndicacao,
  lerIndicacao,
  listarIndicacoes,
  registrarPresenca,
  type PedidoDecisaoIndicacao,
} from "../../src/server/servicos/coordenacao/indicacoes.ts";
import {
  alterarOferta,
  lerOferta,
  proporOferta,
  publicarOferta,
  responderPeloNucleo,
} from "../../src/server/servicos/coordenacao/ofertas.ts";
import { listarLinhaDoTempo } from "../../src/server/servicos/professor/jornadas.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J = { id: "", nucleo_id: "" };
let J2 = "";
let N2 = "";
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
const chave = () => "teste-exp-" + ++n;

async function ofertaPublicada(titulo: string, data: string, vagas: number) {
  const { ofertaId } = await proporOferta(db.app, coordA(), {
    chaveOperacao: chave(),
    tipo: "Encontro Musical",
    titulo,
    objetivo: "Objetivo",
    publico: "Público",
    nucleos: [J.nucleo_id],
    condicao: "Incluída",
    detalheCondicao: "Detalhe",
    datas: [{ data, hora: "10:00" }],
    vagas,
    grupo: "Turma",
  });
  const r = await responderPeloNucleo(db.app, coordA(), {
    ofertaId,
    chaveOperacao: chave(),
    versaoEsperada: 1,
    nucleoId: J.nucleo_id,
    resposta: "Confirmado",
  });
  await publicarOferta(db.app, coordA(), { ofertaId, chaveOperacao: chave(), versaoEsperada: r.versao });
  return ofertaId;
}
const indicarEncontro = async (jornadaId: string, referencia: string) =>
  (
    await indicarExperiencia(db.app, professor(), {
      jornadaId,
      chaveOperacao: chave(),
      tipo: "Encontro Musical",
      referencia,
      contribuicao: "Contribuição fictícia",
      evidencias: "Evidência fictícia",
    })
  ).indicacaoId;
const versao = async (id: string) => (await lerIndicacao(db.app, coordA(), id)).versao;
const confirmar = async (id: string, ofertaId: string, extra: Partial<PedidoDecisaoIndicacao> = {}) =>
  decidirIndicacao(db.app, coordA(), {
    indicacaoId: id,
    chaveOperacao: chave(),
    versaoEsperada: await versao(id),
    decisao: "Favorável",
    familia: "Confirmou interesse",
    condicoes: true,
    participacao: "Confirmada",
    devolutiva: "Participação confirmada (fictícia)",
    ofertaId,
    ...extra,
  });

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  P.coordB = (await db.admin.query(`INSERT INTO profissional (nome_exibicao) VALUES ('Coord B') RETURNING id`)).rows[0].id;
  J = await jornadaPorRef(db, "helena-v");
  N2 = J.nucleo_id === "kids" ? "base-musical" : "kids";
  J2 = (
    await db.admin.query(
      `SELECT j.id FROM jornada j JOIN periodo_titularidade pt ON pt.jornada_id = j.id
        WHERE j.nucleo_id = $1 AND j.id <> $2 AND pt.profissional_id = $3 AND pt.tipo = 'titular' ORDER BY j.id LIMIT 1`,
      [J.nucleo_id, J.id, P.titular],
    )
  ).rows[0].id;
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $2, $4, current_date), ($3, $5, $4, current_date)`,
    [P.coordenacao, J.nucleo_id, P.coordB, P.direcao, N2],
  );
});
after(async () => {
  await db?.encerrar();
});

let EDICAO = "";

test("CT-11 · edição do Recital: única, encerra só realizada e retifica sem reabrir", async () => {
  await assert.rejects(criarEdicao(db.app, direcao(), { chaveOperacao: chave(), nome: "Recital fictício 2027" }), {
    codigo: "E-PERM",
  });
  await assert.rejects(criarEdicao(db.app, professor(), { chaveOperacao: chave(), nome: "Recital fictício 2027" }), {
    codigo: "E-PERM",
  });
  const c = await criarEdicao(db.app, coordA(), { chaveOperacao: chave(), nome: "Recital fictício 2027", periodo: "Junho" });
  EDICAO = c.edicaoId;
  await assert.rejects(criarEdicao(db.app, coordB(), { chaveOperacao: chave(), nome: " recital FICTÍCIO 2027 " }), {
    message: "Já existe uma edição com essa identificação.",
  });
  const alt = (acao: "Alterar" | "Registrar realização" | "Encerrar edição", versaoEsperada: number, extra = {}) =>
    alterarEdicao(db.app, coordA(), { edicaoId: EDICAO, chaveOperacao: chave(), versaoEsperada, acao, ...extra });
  await assert.rejects(alt("Encerrar edição", 1), { message: "Só a edição realizada pode ser encerrada." });
  await alt("Alterar", 1, { local: "Auditório fictício" });
  await assert.rejects(alt("Registrar realização", 1), { codigo: "E-VER" });
  await alt("Registrar realização", 2);
  await alt("Encerrar edição", 3);
  await assert.rejects(alt("Alterar", 4, { local: "Outro" }), { message: /Edição encerrada não aceita alteração comum/ });
  await assert.rejects(
    retificarEdicao(db.app, coordA(), { edicaoId: EDICAO, chaveOperacao: chave(), versaoEsperada: 4, justificativa: " " }),
    { codigo: "E-VAL" },
  );
  const r = await retificarEdicao(db.app, coordB(), {
    edicaoId: EDICAO,
    chaveOperacao: chave(),
    versaoEsperada: 4,
    periodo: "Julho",
    justificativa: "Data registrada errada (fictício)",
  });
  assert.equal(r.situacao, "Encerrada");
  const e = await lerEdicao(db.app, direcao(), EDICAO);
  const ret = e.historico.at(-1)!;
  assert.deepEqual(
    [e.situacao, e.periodo, ret.acao, ret.antes, ret.texto],
    ["Encerrada", "Julho", "Retificação posterior ao encerramento", { periodo: "Junho", local: "Auditório fictício" }, "Data registrada errada (fictício)"],
  );
});

let RECITAL = "";

test("ESC-14 · indicação do titular: edição do Recital, campos, sem repetir; evento na linha do tempo", async () => {
  const base = { jornadaId: J.id, contribuicao: "Contribuição fictícia", evidencias: "Evidência fictícia" };
  const ind = (s: SessaoPortal, extra: Record<string, unknown>) =>
    indicarExperiencia(db.app, s, { ...base, chaveOperacao: chave(), tipo: "Recital / apresentação", edicaoId: EDICAO, ...extra } as never);
  await assert.rejects(ind(coordA(), {}), { codigo: "E-PERM" });
  await assert.rejects(ind(sessao(P.outro, ["professor"]), {}), { codigo: "E-PERM" });
  await assert.rejects(ind(professor(), { edicaoId: undefined }), { message: "Informe a edição do Recital." });
  await assert.rejects(ind(professor(), { tipo: "Outra experiência", edicaoId: undefined }), {
    message: "Descreva a outra experiência.",
  });
  await assert.rejects(ind(professor(), { evidencias: "" }), { codigo: "E-VAL" });
  await assert.rejects(ind(professor(), { leitura: "Excelente" }), { codigo: "E-VAL" });
  RECITAL = (await ind(professor(), { leitura: "Não avaliado" })).indicacaoId;
  await assert.rejects(ind(professor(), {}), { message: "Já existe indicação para esta experiência e edição." });
  const [minha] = await listarMinhasIndicacoes(db.app, professor());
  assert.deepEqual([minha.situacao, minha.leitura, minha.edicaoNome, minha.participacao], [
    "Indicada",
    null,
    "Recital fictício 2027",
    "Não confirmada",
  ]);
  assert.ok((await listarLinhaDoTempo(db.app, professor(), J.id)).some((e) => e.titulo === "Indicação enviada"));
});

test("ESC-30 · CT-01: devolutiva ao professor e justificativa interna versionada, nunca vista pelo professor", async () => {
  const decidir = (s: SessaoPortal, extra: Partial<PedidoDecisaoIndicacao>, versaoEsperada = 1) =>
    decidirIndicacao(db.app, s, {
      indicacaoId: RECITAL,
      chaveOperacao: chave(),
      versaoEsperada,
      decisao: "Favorável",
      familia: "Aguardando",
      condicoes: false,
      participacao: "Não confirmada",
      devolutiva: "Devolutiva fictícia",
      justificativaInterna: "Justificativa interna fictícia",
      ...extra,
    });
  await assert.rejects(decidir(coordB(), {}), { codigo: "E-PERM" });
  await assert.rejects(decidir(professor(), {}), { codigo: "E-PERM" });
  await assert.rejects(decidir(coordA(), { devolutiva: " " }), { codigo: "E-VAL" });
  await assert.rejects(decidir(coordA(), { decisao: "Pedir complemento", disponibilidade: "Aguardando vaga", motivoEspera: "x" }), {
    message: "Aguardando vaga exige decisão pedagógica favorável.",
  });
  await assert.rejects(decidir(coordA(), { disponibilidade: "Aguardando vaga" }), { message: "Informe o motivo da espera." });
  await assert.rejects(decidir(coordA(), { participacao: "Confirmada" }), { message: /Confirmação requer decisão favorável/ });
  await decidir(coordA(), {});
  await assert.rejects(decidir(coordA(), {}), { codigo: "E-VER" });
  // Mesma justificativa: sem nova versão. Mudou: nova versão, a anterior preservada.
  await decidir(coordA(), { familia: "Confirmou interesse" }, 2);
  await decidir(direcao(), { decisao: NAO_AGORA, familia: "Confirmou interesse", justificativaInterna: "Revisada (fictícia)" }, 3);
  const c = await lerIndicacao(db.app, coordA(), RECITAL);
  assert.deepEqual(c.justificativaInterna.map((x) => [x.versao, x.texto]), [
    [2, "Revisada (fictícia)"],
    [1, "Justificativa interna fictícia"],
  ]);
  assert.equal(c.situacao, "Não indicada neste momento");
  assert.deepEqual(c.historico[0].alteracoes, ["Decisão: Favorável → Não indicada neste momento", "Justificativa interna atualizada"]);
  assert.equal(c.historico[0].origem, "direcao");
  // Professor: devolutiva e histórico, nunca a justificativa interna.
  const minha = (await listarMinhasIndicacoes(db.app, professor())).find((x) => x.id === RECITAL)!;
  assert.equal(minha.devolutiva, "Devolutiva fictícia");
  assert.ok(!JSON.stringify(minha).includes("interna fictícia") && !JSON.stringify(minha).includes("Revisada"));
  await assert.rejects(lerIndicacao(db.app, professor(), RECITAL), { codigo: "E-PERM" });
  assert.equal((await listarIndicacoes(db.app, coordB())).length, 0);
});

test("ESC-30 e ESC-33 · oferta: vagas, presença depois da data, conclusão e cancelamento", async () => {
  const futura = await ofertaPublicada("Encontro futuro (fictício)", "2027-05-10", 2);
  const passada = await ofertaPublicada("Encontro passado (fictício)", "2026-11-20", 1);
  const i1 = await indicarEncontro(J.id, "Encontro de maio");
  const i2 = await indicarEncontro(J2, "Encontro de maio");
  const i3 = await indicarEncontro(J.id, "Encontro de novembro");
  await assert.rejects(confirmar(i1, futura, { ofertaId: null }), { message: "Selecione uma oferta aberta do mesmo tipo." });
  await confirmar(i1, futura);
  await confirmar(i2, futura);
  assert.equal((await lerOferta(db.app, coordA(), futura)).vagas, 2);
  const o = await lerOferta(db.app, coordA(), futura);
  await assert.rejects(
    alterarOferta(db.app, coordA(), {
      ofertaId: futura,
      chaveOperacao: chave(),
      versaoEsperada: o.versao,
      situacao: "Aberta",
      vagas: 1,
      grupo: "Turma",
      sintese: "Redução fictícia",
    }),
    { message: "As vagas não podem ser inferiores às confirmações." },
  );
  await assert.rejects(
    registrarPresenca(db.app, coordA(), {
      indicacaoId: i1,
      chaveOperacao: chave(),
      versaoEsperada: await versao(i1),
      presenca: "Presente",
      observacao: "Obs",
    }),
    { message: "Registre a presença após a data da oferta." },
  );
  // Oferta passada com uma vaga: o mesmo aluno não entra duas vezes, e a vaga acaba.
  await confirmar(i3, passada);
  const extra = await indicarEncontro(J2, "Encontro de novembro");
  await assert.rejects(confirmar(extra, passada), { message: "Esta oferta não possui vagas disponíveis." });
  const op = await lerOferta(db.app, coordA(), passada);
  const concluir = (versaoEsperada: number) =>
    alterarOferta(db.app, coordA(), {
      ofertaId: passada,
      chaveOperacao: chave(),
      versaoEsperada,
      situacao: "Realizada",
      vagas: 1,
      grupo: "Turma",
      sintese: "Concluída (fictício)",
    });
  await assert.rejects(concluir(op.versao), { message: /registre a presença de todos/ });
  await assert.rejects(
    registrarPresenca(db.app, coordA(), { indicacaoId: i3, chaveOperacao: chave(), versaoEsperada: await versao(i3), presenca: "Presente", observacao: " " }),
    { codigo: "E-VAL" },
  );
  await registrarPresenca(db.app, coordA(), {
    indicacaoId: i3,
    chaveOperacao: chave(),
    versaoEsperada: await versao(i3),
    presenca: "Presente",
    observacao: "Participou (fictício)",
  });
  assert.equal((await lerIndicacao(db.app, coordA(), i3)).situacao, "Realizada");
  await concluir(op.versao);
  // Cancelar a oferta cancela as participações dos alunos, com a síntese como devolutiva.
  const of = await lerOferta(db.app, coordA(), futura);
  await alterarOferta(db.app, coordA(), {
    ofertaId: futura,
    chaveOperacao: chave(),
    versaoEsperada: of.versao,
    situacao: "Cancelada",
    vagas: 2,
    grupo: "Turma",
    sintese: "Cancelada por chuva (fictício)",
  });
  for (const id of [i1, i2]) {
    const x = await lerIndicacao(db.app, coordA(), id);
    assert.deepEqual([x.situacao, x.devolutiva, x.historico[0].acao], [
      "Cancelada",
      "Cancelada por chuva (fictício)",
      "Cancelamento da oferta",
    ]);
  }
});

const NAO_AGORA = "Não indicada neste momento";
