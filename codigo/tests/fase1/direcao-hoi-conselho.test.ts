// Módulo da Direção · parte C: Histórico de Ocorrências Institucionais
// (CT-14; ESC-73; trava C-01) e Conselho Pedagógico Singular (CT-20; ESC-79,
// ESC-80, ESC-81). Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { listarOcorrencias, registrarOcorrencia, type PedidoOcorrencia } from "../../src/server/servicos/direcao/ocorrencias.ts";
import { VALIDACAO_PENDENTE } from "../../src/server/servicos/direcao/ativacao-juridica.ts";
import { abrirConselho, contribuirNoConselho, encerrarConselho, lerConselho } from "../../src/server/servicos/coordenacao/conselho.ts";
import { lerSingular, NIVEIS_SUPORTE, registrarDecisaoSingular } from "../../src/server/servicos/coordenacao/singular.ts";
import { MSG } from "../../src/domain/singular-council.ts";

let db: BancoTeste;
let P: Record<string, string>;
let J = { id: "", nucleo_id: "" };
const VALIDADO = { LARMONIA_VALIDACAO_JURIDICA_C01: "Parecer fictício" };
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const coordB = () => sessao(P.coordB, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
let n = 0;
const chave = () => "teste-hoi-" + ++n;
const ocorrencia = (extra: Partial<PedidoOcorrencia> = {}): PedidoOcorrencia => ({
  chaveOperacao: chave(),
  versaoEsperada: 0,
  data: "2026-12-01",
  categoria: "Funcionamento institucional",
  descricao: "Descrição objetiva fictícia",
  providencias: "Providência fictícia",
  responsavel: "Direção",
  situacao: "Em acompanhamento",
  ...extra,
});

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

test("CT-14 · HOI: recusado até a validação jurídica; categoria entre as cinco; C2 só das diretoras; versões", async () => {
  await assert.rejects(registrarOcorrencia(db.app, direcao(), ocorrencia(), {}), { message: VALIDACAO_PENDENTE });
  await assert.rejects(listarOcorrencias(db.app, direcao(), {}), { message: VALIDACAO_PENDENTE });
  await assert.rejects(registrarOcorrencia(db.app, coordA(), ocorrencia(), VALIDADO), { codigo: "E-PERM" });
  await assert.rejects(registrarOcorrencia(db.app, direcao(), ocorrencia({ categoria: "Diagnóstico" }), VALIDADO), {
    message: "Escolha a categoria da ocorrência entre as cinco previstas.",
  });
  await assert.rejects(registrarOcorrencia(db.app, direcao(), ocorrencia({ providencias: " " }), VALIDADO), { codigo: "E-VAL" });
  const r = await registrarOcorrencia(db.app, direcao(), ocorrencia(), VALIDADO);
  await assert.rejects(registrarOcorrencia(db.app, direcao(), ocorrencia({ ocorrenciaId: r.ocorrenciaId }), VALIDADO), {
    codigo: "E-VER",
  });
  await registrarOcorrencia(db.app, direcao(), ocorrencia({ ocorrenciaId: r.ocorrenciaId, versaoEsperada: 1, situacao: "Encerrada" }), VALIDADO);
  const [o] = await listarOcorrencias(db.app, direcao(), VALIDADO);
  assert.deepEqual([o.versao, o.vigente.situacao, o.anteriores.length], [2, "Encerrada", 1]);
  const eventos = (await db.admin.query(`SELECT count(*)::int AS n FROM evento_atividade WHERE operacao LIKE 'ocorrencia%'`)).rows[0].n;
  assert.equal(eventos, 0, "nada na P-13");
});

test("CT-20 · Conselho: abrir com recorte sem C1, contribuir, encerrar só pelo responsável; Singular inalterado", async () => {
  await assert.rejects(abrirConselho(db.app, coordA(), { jornadaId: J.id, chaveOperacao: chave(), finalidade: "x", recorte: ["focus"] }), {
    message: MSG.noSingular,
  });
  await registrarDecisaoSingular(db.app, coordA(), {
    jornadaId: J.id,
    chaveOperacao: chave(),
    versaoEsperada: 0,
    decisao: "Ativar acompanhamento",
    barreira: "Barreira restrita (fictícia)",
    foco: "Foco compartilhado (fictício)",
    nivel: NIVEIS_SUPORTE[0],
    especialista: "Especialista fictício",
    decisaoConjunta: "Decisão conjunta (fictícia)",
    comunicacaoFamilia: "Comunicação (fictícia)",
    estrategias: "Estratégia fictícia",
    responsavel: "Coordenação Pedagógica",
    revisao: "2027-02-01",
    sintese: "Síntese restrita (fictícia)",
    finalidade: "info",
  });
  const abrir = (s: SessaoPortal, recorte: string[], finalidade = "Discutir estratégias (fictício)") =>
    abrirConselho(db.app, s, { jornadaId: J.id, chaveOperacao: chave(), finalidade, recorte });
  await assert.rejects(abrir(direcao(), ["focus"]), { message: MSG.direction });
  await assert.rejects(abrir(coordB(), ["focus"]), { codigo: "E-PERM" }, "não é responsável pela Jornada");
  await assert.rejects(abrir(coordA(), ["barrier"]), { message: MSG.protectedField });
  await assert.rejects(abrir(coordA(), []), { message: MSG.excerpt });
  await assert.rejects(abrir(coordA(), ["focus"], " "), { message: MSG.purpose });
  const { conselhoId } = await abrir(coordA(), ["focus", "level"]);
  // Participante de outro núcleo vê só o recorte.
  const visto = await lerConselho(db.app, coordB(), conselhoId);
  assert.deepEqual(visto.recorte.map((r) => [r.chave, r.valor]), [
    ["focus", "Foco compartilhado (fictício)"],
    ["level", NIVEIS_SUPORTE[0]],
  ]);
  assert.ok(!JSON.stringify(visto).includes("restrit"));
  // Contribuições simultâneas viram entradas separadas; só o autor altera a sua.
  const [c1] = await Promise.all([
    contribuirNoConselho(db.app, coordB(), { conselhoId, chaveOperacao: chave(), texto: "Contribuição B (fictícia)" }),
    contribuirNoConselho(db.app, coordA(), { conselhoId, chaveOperacao: chave(), texto: "Contribuição A (fictícia)" }),
  ]);
  await assert.rejects(
    contribuirNoConselho(db.app, coordA(), { conselhoId, chaveOperacao: chave(), texto: "x", contribuicaoId: c1.contribuicaoId, versaoContribuicao: 1 }),
    { message: MSG.notAuthor },
  );
  await contribuirNoConselho(db.app, coordB(), {
    conselhoId,
    chaveOperacao: chave(),
    texto: "Contribuição B revisada (fictícia)",
    contribuicaoId: c1.contribuicaoId,
    versaoContribuicao: 1,
  });
  let l = await lerConselho(db.app, direcao(), conselhoId);
  assert.equal(l.contribuicoes.length, 2);
  assert.ok(l.contribuicoes.some((c) => c.texto === "Contribuição B revisada (fictícia)" && c.versao === 2));
  const encerrar = (s: SessaoPortal, versaoEsperada: number, sintese = "Síntese do conselho (fictícia)") =>
    encerrarConselho(db.app, s, { conselhoId, chaveOperacao: chave(), versaoEsperada, sintese, encaminhamentos: ["Rever estratégias"] });
  await assert.rejects(encerrar(coordB(), l.versaoEsperada), { message: MSG.notResponsible });
  await assert.rejects(encerrar(coordA(), l.versaoEsperada, " "), { message: MSG.synthesis });
  await assert.rejects(encerrar(coordA(), l.versaoEsperada - 1), { codigo: "E-VER" });
  await encerrar(coordA(), l.versaoEsperada);
  await assert.rejects(contribuirNoConselho(db.app, coordB(), { conselhoId, chaveOperacao: chave(), texto: "Depois" }), {
    message: MSG.closed,
  });
  l = await lerConselho(db.app, coordA(), conselhoId);
  assert.deepEqual([l.situacao, l.sintese, l.encaminhamentos], ["Encerrada", "Síntese do conselho (fictícia)", ["Rever estratégias"]]);
  const s = await lerSingular(db.app, coordA(), J.id);
  assert.deepEqual([s.situacao, s.versaoAtual], ["Em acompanhamento", 1], "acompanhamento inalterado");
});
