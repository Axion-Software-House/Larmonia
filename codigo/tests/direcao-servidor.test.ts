/**
 * F2 · D-01, D-02 e D-05 ligadas ao servidor. Conversões puras do domínio e
 * conferências de código, sem navegador nem banco (o servidor está coberto em
 * tests/fase1/direcao-decisoes, direcao-visao e direcao-mural-configuracoes).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  concessaoComoConcession,
  concessaoParaEnvio,
  areaDaOperacao,
  eventoCentral,
  eventoComoEntrada,
  registrosDaAuditoria,
  configuracaoComoRegistro,
  configuracaoParaEnvio,
  decisaoComoRegistro,
  itemSituacaoComoSupport,
  situacaoComoSupport,
  type ConfiguracoesServidor,
  type ItemSituacaoServidor,
  type SituacaoServidor,
} from "../src/domain/direcao-servidor.ts";

const valores = {
  revisaoJornada: "Mensal",
  aprovadorRelatorio: "Coordenação",
  entregaRelatorio: "Entrega",
  fusoInstitucional: "America/Fortaleza",
  condicoesAcesso: "Condições",
  notificacoes: "Avisos",
  orientacaoUrgencia: "Urgência",
};

test("D-05 · versões do servidor viram a cadeia de registros da tela, e o envio volta ao formato do servidor", () => {
  const c: ConfiguracoesServidor = {
    versao: 2,
    valores: { ...valores, revisaoJornada: "A cada 4 aulas" },
    vigencia: "2027-02-01",
    historico: [
      { versao: 2, vigencia: "2027-02-01", motivo: "Motivo 2", autorNome: "Direção A", registradoEm: "2026-12-10T12:00:00.000Z", valores: { ...valores, revisaoJornada: "A cada 4 aulas" } },
      { versao: 1, vigencia: "2027-01-01", motivo: "Motivo 1", autorNome: "Direção B", registradoEm: "2026-12-01T12:00:00.000Z", valores },
    ],
  };
  const r = configuracaoComoRegistro(c)!;
  assert.deepEqual([r.version, r.author, r["Revisão da jornada"], r["Vigência"], r["Motivo da alteração"]], [
    2,
    "Direção A",
    "A cada 4 aulas",
    "2027-02-01",
    "Motivo 2",
  ]);
  const anterior = r.previous as Record<string, unknown>;
  assert.deepEqual([anterior.version, anterior["Revisão da jornada"], anterior.previous], [1, "Mensal", undefined]);
  assert.equal(configuracaoComoRegistro({ versao: 0, valores, vigencia: null, historico: [] }), undefined);
  const envio = configuracaoParaEnvio({ ...Object.fromEntries(Object.entries(r).filter(([, v]) => typeof v === "string")) } as Record<string, string>);
  assert.deepEqual(envio, { valores: c.historico[0].valores, vigencia: "2027-02-01", motivo: "Motivo 2" });
});

test("D-02 · decisão do servidor no formato da tela; situação vira o pedido do domínio", () => {
  const d = decisaoComoRegistro({
    versao: 3,
    fundamentacao: "Fundamentação",
    responsavel: "Coordenação",
    proximaRevisao: "2027-01-20",
    providencia: null,
    compartilhamento: "Somente equipe autorizada",
    autorNome: "Direção A",
    registradoEm: "2026-12-10T12:00:00.000Z",
  });
  assert.deepEqual(
    [d.version, d["Decisão e justificativa"], d["Próxima revisão"], d["Providência solicitada à Coordenação"], d.Compartilhamento],
    [3, "Fundamentação", "2027-01-20", "", "Somente equipe autorizada"],
  );
  const s = situacaoComoSupport({
    pedidoId: "p1",
    jornadaId: "j1",
    situacaoPedido: "Em acompanhamento",
    assunto: "Assunto",
    contexto: "Contexto",
    estrategias: ["E1"],
    prioridadeCoordenacao: "Alta",
    responsavel: null,
    prazo: null,
    proximoAtor: "Coordenação",
    registro: [{ text: "Pedido", at: "2026-12-01T12:00:00.000Z", author: "Prof", kind: "request" }],
  } as unknown as SituacaoServidor);
  assert.deepEqual([s.id, s.person, s.coordPriority, s.state, s.log.length], ["p1", "j1", "Alta", "Em acompanhamento", 1]);
  assert.equal("responsible" in s || "deadline" in s, false);
});

test("D-02 · lista: decisão, impedimentos e abertura", () => {
  const base = {
    id: "p1", jornadaId: "j1", pessoaNome: "Helena", descricao: "Violino", nucleoId: "n", nucleoNome: "N",
    assunto: "A", prioridadeProfessor: "Preciso de orientação", prioridadeCoordenacao: "Regular",
    situacao: "Em acompanhamento", responsavel: null, docente: "Prof", ator: "Ação da coordenação",
    fila: "Disponível na fila", responsavelPrincipal: null, novidade: "", prazo: "2026-12-05",
    criadoEm: "2026-12-01T12:00:00.000Z", encaminhamento: null, podeAssumir: false, historicoEsperado: 1,
    decisao: { versao: 1, proximaRevisao: "2027-01-20", registradoEm: "2026-12-02T12:00:00.000Z" },
    situacaoInstitucional: "aberta", impedidas: ["Direção B"],
  } satisfies ItemSituacaoServidor;
  const s = itemSituacaoComoSupport(base);
  assert.deepEqual([s.decisao?.versao, s.impedidas, s.aberturaEm], [1, ["Direção B"], "2026-12-01T12:00:00.000Z"]);
  assert.equal(s.deadline, "2026-12-05");
});

test("D-01, D-02 e D-05 · sem estado de demonstração nem carimbo de data no navegador", () => {
  for (const f of [
    "src/features/institutional/direction-home.tsx",
    "src/features/institutional/direction-sensitive.tsx",
    "src/features/institutional/direction-settings.tsx",
    "src/features/institutional/direction-audit.tsx",
    "src/features/institutional/direction-access.tsx",
    "src/features/institutional/direcao-servidor.tsx",
  ]) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/usePortal\(\)\.state|state\.supports|state\.institutional|saveRecord\(|update\(/.test(src), f + " não lê nem grava o estado");
    assert.ok(!/new Date\(\)/.test(src), f + " não carimba data");
  }
});

test("D-04 · eventos referenciais da auditoria central: área pela operação, sem conteúdo", () => {
  assert.deepEqual(areaDaOperacao("apoio.esc-23"), { rotulo: "Pedido de apoio", area: "Pedidos de apoio (P-06, C-03)", tela: "C-02" });
  assert.deepEqual(areaDaOperacao("desconhecida.x"), { rotulo: "desconhecida.x", area: "Registro institucional" });
  const e = {
    id: "10",
    operacao: "apoio.esc-23",
    entidade: "pedido_apoio",
    entidadeId: "p1",
    versaoAntes: 2,
    versaoDepois: 3,
    categoria: "C1",
    autorNome: null,
    registradoEm: "2026-12-10T12:00:00.000Z",
    jornadaId: "j1",
    referencia: "Helena · Leitura rítmica",
  };
  const a = eventoComoEntrada(e);
  assert.deepEqual([a.source, a.title, a.subtitle, a.author, a.origin.content], [
    "evento",
    "Pedido de apoio · ESC-23",
    "Helena · Leitura rítmica",
    "",
    "metadata",
  ]);
  const c = eventoCentral(e)!;
  assert.deepEqual([c.area, c.screen, c.params, c.restricted, c.reference], ["pedido", "C-03", { j: "j1", s: "p1" }, true, "Helena · Leitura rítmica"]);
  assert.equal(eventoCentral({ ...e, entidade: "conta" }), null, "só pedido e Singular no bloco VT-19");
  const sg = eventoCentral({ ...e, operacao: "singular.esc-35", entidade: "singular_versao", entidadeId: "j1", jornadaId: undefined, categoria: "B" })!;
  assert.deepEqual([sg.area, sg.screen, sg.params, sg.restricted, sg.version], ["singular", "C-11", { j: "j1" }, false, 3]);
});

test("D-04 · decisões e configurações viram os registros versionados que auditEntries lê", () => {
  const v = (versao: number) => ({
    versao,
    fundamentacao: "F" + versao,
    responsavel: "Coordenação",
    proximaRevisao: "2027-01-20",
    providencia: null,
    compartilhamento: "Somente equipe autorizada",
    autorNome: "Direção A",
    registradoEm: "2026-12-0" + versao + "T12:00:00.000Z",
  });
  const r = registrosDaAuditoria({
    decisoes: [{ pedidoId: "p1", jornadaId: "j1", assunto: "Assunto", situacaoPedido: "Em acompanhamento", pessoaNome: "Helena", descricao: "Violino", versoes: [v(2), v(1)] }],
    configuracoes: { versao: 0, valores, vigencia: null, historico: [] },
    eventos: [],
    limite: 2000,
  });
  const d = r.institutional["decision:p1"] as Record<string, unknown>;
  assert.deepEqual([d.version, d["Decisão e justificativa"], (d.previous as Record<string, unknown>).version], [2, "F2", 1]);
  assert.equal("settings" in r.institutional, false, "sem versão de configuração, sem registro");
  assert.deepEqual([r.supports[0].kind, r.supports[0].state], ["Assunto · Helena · Violino", "Em acompanhamento"]);
});

test("D-03 · concessão do servidor no formato da tela (versões, campos) e o envio de volta", () => {
  const v = (versao: number, situacao: string) => ({
    versao,
    papel: "Professor",
    escopo: "Escopo",
    justificativa: "Justificativa " + versao,
    inicio: "2026-01-01",
    fim: "2099-12-31",
    situacao,
    autorNome: "Direção A",
    registradoEm: "2026-12-0" + versao + "T12:00:00.000Z",
    encerradaEm: null,
  });
  const c = concessaoComoConcession({
    id: "c1",
    beneficiario: { id: "p1", nome: "Prof. Fictício" },
    versao: 2,
    versoes: [v(2, "Revogado"), v(1, "Ativo")],
    situacaoInstitucional: "aberta",
    impedimentos: [],
    podeDecidir: true,
    motivoSemDecisao: "",
    versaoSituacao: 0,
  });
  assert.deepEqual([c.key, c.name, c.record["Situação"], c.record.version, c.versions.length], [
    "concessao:c1",
    "Prof. Fictício",
    "Revogado",
    2,
    2,
  ]);
  assert.deepEqual(concessaoParaEnvio({ ...(c.record as Record<string, string>) }), {
    papel: "Professor",
    escopo: "Escopo",
    justificativa: "Justificativa 2",
    inicio: "2026-01-01",
    fim: "2099-12-31",
    situacao: "Revogado",
  });
});

test("D-03 · concessaoComoConcession preserva solicitante, aprovador e podeAprovar em solicitação", () => {
  const c = concessaoComoConcession({
    id: "c2",
    beneficiario: { id: "p1", nome: "Prof. Fictício" },
    solicitante: { id: "c1", nome: "Coordenação A" },
    aprovador: null,
    versao: 1,
    versoes: [
      {
        versao: 1,
        papel: "Professor",
        escopo: "Escopo",
        justificativa: "Pedido",
        inicio: "2026-01-01",
        fim: "2099-12-31",
        situacao: "Solicitada",
        autorNome: "Coordenação A",
        registradoEm: "2026-12-11T12:00:00.000Z",
        encerradaEm: null,
      },
    ],
    situacaoInstitucional: "aberta",
    impedimentos: [],
    podeDecidir: true,
    motivoSemDecisao: "",
    podeAprovar: true,
    motivoSemAprovacao: "",
    versaoSituacao: 0,
  });
  assert.equal(c.servidor.solicitante?.nome, "Coordenação A");
  assert.equal(c.servidor.podeAprovar, true);
});
