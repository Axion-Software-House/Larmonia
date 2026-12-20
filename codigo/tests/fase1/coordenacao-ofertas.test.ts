// Módulo da Coordenação · etapa 2: ofertas de Encontro e Sessão Musical
// (ESC-31, ESC-32, ESC-75; CT-02, CT-16) e disponibilidade e participação
// docente (ESC-15, ESC-63, ESC-76; CT-03, CT-04, CT-05, CT-17). Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  alterarOferta,
  criarTipoOferta,
  lerOferta,
  listarTiposOferta,
  listarOfertas,
  proporOferta,
  publicarOferta,
  responderPeloNucleo,
  type PedidoOferta,
} from "../../src/server/servicos/coordenacao/ofertas.ts";
import { confirmarParticipacao, decidirSinalizacao } from "../../src/server/servicos/coordenacao/participacao.ts";
import { informarDisponibilidade, listarOfertasDoProfessor } from "../../src/server/servicos/professor/ofertas.ts";

let db: BancoTeste;
let P: Record<string, string>;
let N1 = "";
let N2 = "";
let N3 = "";
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const coordA2 = () => sessao(P.coordA2, ["coordenacao"]);
const coordB = () => sessao(P.coordB, ["coordenacao"]);
const semNucleo = () => sessao(P.semNucleo, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const prof = (id: string) => sessao(id, ["professor"]);
let n = 0;
const chave = () => "teste-oferta-" + ++n;
const FUTURA = "2027-03-10";
const proposta = (extra: Partial<PedidoOferta> = {}): PedidoOferta => ({
  chaveOperacao: chave(),
  tipo: "Encontro Musical",
  titulo: "Encontro de cordas (fictício)",
  objetivo: "Objetivo fictício",
  publico: "Público fictício",
  nucleos: [N1, N2, N3],
  condicao: "Incluída",
  detalheCondicao: "Sem custo adicional (fictício)",
  datas: [
    { data: FUTURA, hora: "10:00" },
    { data: "2027-03-17", hora: "10:00" },
  ],
  vagas: 12,
  grupo: "Turma fictícia",
  ...extra,
});
const novoProf = async (nome: string) =>
  (await db.admin.query(`INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`, [nome])).rows[0].id as string;

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  N1 = (await jornadaPorRef(db, "helena-v")).nucleo_id;
  [N2, N3] = ["kids", "base-musical", "formacao-musical-7"].filter((x) => x !== N1);
  for (const k of ["coordA2", "coordB", "semNucleo", "profN1", "profN3", "semJornada"]) P[k] = await novoProf(k + " (fictício)");
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $4, $6, current_date), ($2, $4, $6, current_date), ($3, $5, $6, current_date), ($3, $7, $6, current_date)`,
    [P.coordenacao, P.coordA2, P.coordB, N1, N2, P.direcao, N3],
  );
  // Professores fictícios: um com Jornada no núcleo 1, outro só no núcleo 3.
  for (const [k, nucleo] of [
    ["profN1", N1],
    ["profN3", N3],
  ])
    await db.admin.query(
      `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, registrado_por)
       SELECT id, $1, 'substituicao', current_date - 1, current_date + 60, $3 FROM jornada WHERE nucleo_id = $2
        ORDER BY id LIMIT 1`,
      [P[k], nucleo, P.coordenacao],
    );
});
after(async () => {
  await db?.encerrar();
});

let OFERTA = "";

test("ESC-31 · propor: competência, campos, nenhum campo financeiro e nome único por data", async () => {
  await assert.rejects(proporOferta(db.app, semNucleo(), proposta()), { codigo: "E-PERM" });
  await assert.rejects(proporOferta(db.app, prof(P.profN1), proposta()), { codigo: "E-PERM" });
  await assert.rejects(proporOferta(db.app, coordA(), proposta({ nucleos: [] })), { codigo: "E-VAL" });
  await assert.rejects(proporOferta(db.app, coordA(), proposta({ condicao: "Pagamento" })), { codigo: "E-VAL" });
  await assert.rejects(proporOferta(db.app, coordA(), proposta({ vagas: 0 })), { codigo: "E-VAL" });
  await assert.rejects(proporOferta(db.app, coordA(), proposta({ datas: [] })), { codigo: "E-VAL" });
  await assert.rejects(proporOferta(db.app, coordA(), proposta({ tipo: "Oficina" })), { codigo: "E-VAL" });
  const p = proposta();
  const r = await proporOferta(db.app, coordA(), p);
  OFERTA = r.ofertaId;
  assert.deepEqual(await proporOferta(db.app, coordA(), p), { ...r, repetida: true });
  await assert.rejects(proporOferta(db.app, coordA(), proposta({ datas: [{ data: FUTURA, hora: "15:00" }] })), {
    message: /Já existe oferta com esse nome e data/,
  });
  const colunas = (
    await db.admin.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'oferta'`)
  ).rows.map((x) => x.column_name);
  assert.ok(!colunas.some((c) => /valor|preco|pagamento|cobranca/.test(c)), "nenhum campo financeiro");
  const o = await lerOferta(db.app, coordB(), OFERTA);
  assert.deepEqual([o.situacao, o.fase, o.nucleos.map((x) => x.resposta)], ["Proposta", "Proposta", ["Pendente", "Pendente", "Pendente"]]);
  assert.equal((await listarOfertas(db.app, semNucleo())).length, 0);
  assert.deepEqual(await listarOfertasDoProfessor(db.app, prof(P.profN1)), [], "proposta não aparece ao professor");
});

test("BC-C-02 · tipos de oferta: só a Direção cria; Coordenação usa os ativos; ofertas antigas seguem válidas", async () => {
  // Coordenação não cria tipo; professor também não.
  await assert.rejects(criarTipoOferta(db.app, coordA(), { nome: "Oficina X", finalidade: "f" }), { codigo: "E-PERM" });
  await assert.rejects(criarTipoOferta(db.app, prof(P.profN1), { nome: "Oficina X", finalidade: "f" }), { codigo: "E-PERM" });
  // Validação e duplicidade (sem diferenciar maiúsculas).
  await assert.rejects(criarTipoOferta(db.app, direcao(), { nome: "  ", finalidade: "f" }), { codigo: "E-VAL" });
  await assert.rejects(criarTipoOferta(db.app, direcao(), { nome: "x", finalidade: "" }), { codigo: "E-VAL" });
  await assert.rejects(criarTipoOferta(db.app, direcao(), { nome: "encontro MUSICAL", finalidade: "f" }), { codigo: "E-VAL" });
  // Tipo inexistente é recusado antes de existir.
  await assert.rejects(proporOferta(db.app, coordA(), proposta({ tipo: "Oficina Fictícia", titulo: "Oficina A" })), { codigo: "E-VAL" });
  // Direção cria; a Coordenação passa a listar e a usar.
  const { tipoId } = await criarTipoOferta(db.app, direcao(), { nome: "Oficina Fictícia", finalidade: "Finalidade fictícia" });
  assert.ok(tipoId);
  const tipos = await listarTiposOferta(db.app, coordA());
  assert.deepEqual(
    tipos.map((t) => t.nome).sort(),
    ["Encontro Musical", "Oficina Fictícia", "Sessão Musical"],
  );
  await assert.rejects(listarTiposOferta(db.app, prof(P.profN1)), { codigo: "E-PERM" });
  const nova = await proporOferta(db.app, coordA(), proposta({ tipo: "Oficina Fictícia", titulo: "Oficina B" }));
  assert.equal((await lerOferta(db.app, coordA(), nova.ofertaId)).tipo, "Oficina Fictícia");
  // Ofertas dos tipos antigos continuam válidas.
  const antiga = await proporOferta(db.app, coordA(), proposta({ tipo: "Sessão Musical", titulo: "Sessão antiga" }));
  assert.equal((await lerOferta(db.app, coordA(), antiga.ofertaId)).tipo, "Sessão Musical");
  // Auditoria da criação.
  const aud = await db.admin.query(`SELECT 1 FROM auditoria WHERE operacao = 'oferta.tipo-criar' AND entidade_id = $1`, [tipoId]);
  assert.equal(aud.rowCount, 1);
});

test("ESC-75 · CT-16: uma resposta por núcleo, com autoria; quem chega depois recebe a existente", async () => {
  const v = (await lerOferta(db.app, coordA(), OFERTA)).versao;
  const resp = (s: SessaoPortal, nucleoId: string, resposta: "Confirmado" | "Recusou", versaoEsperada = v) =>
    responderPeloNucleo(db.app, s, { ofertaId: OFERTA, chaveOperacao: chave(), versaoEsperada, nucleoId, resposta });
  await assert.rejects(resp(coordB(), N1, "Confirmado"), { codigo: "E-PERM" }, "sem o núcleo");
  await assert.rejects(resp(direcao(), N1, "Confirmado"), { codigo: "E-PERM" }, "Direção acompanha");
  const r = await Promise.all([resp(coordA(), N1, "Confirmado"), resp(coordA2(), N1, "Confirmado")]);
  assert.equal(r.filter((x) => !x.jaRespondido).length, 1, "uma única confirmação vale");
  const valeu = r.find((x) => !x.jaRespondido)!;
  const segundo = r.find((x) => x.jaRespondido)!;
  assert.deepEqual([segundo.resposta, segundo.respondidoPor], [valeu.resposta, valeu.respondidoPor], "o segundo recebe o resultado existente");
  assert.equal(
    (await db.admin.query(`SELECT count(*)::int AS n FROM oferta_historico WHERE oferta_id = $1 AND acao = 'Resposta do núcleo'`, [OFERTA])).rows[0].n,
    1,
  );
  await assert.rejects(resp(coordB(), N2, "Recusou", v), { codigo: "E-VER" });
  await resp(coordB(), N2, "Recusou", valeu.versao);
  const o = await lerOferta(db.app, coordA(), OFERTA);
  assert.deepEqual(
    o.nucleos.map((x) => [x.nucleoId, x.resposta]),
    [N1, N2, N3].map((id) => [id, id === N1 ? "Confirmado" : id === N2 ? "Recusou" : "Pendente"]).sort(
      (a, b) => o.nucleos.findIndex((x) => x.nucleoId === a[0]) - o.nucleos.findIndex((x) => x.nucleoId === b[0]),
    ),
  );
  assert.equal(o.fase, "Aguardando confirmação dos núcleos");
});

test("CT-02 · publicar só para os confirmados; confirmação tardia só entra por nova publicação", async () => {
  let o = await lerOferta(db.app, coordA(), OFERTA);
  await assert.rejects(publicarOferta(db.app, semNucleo(), { ofertaId: OFERTA, chaveOperacao: chave(), versaoEsperada: o.versao }), {
    codigo: "E-PERM",
  });
  await publicarOferta(db.app, coordA(), { ofertaId: OFERTA, chaveOperacao: chave(), versaoEsperada: o.versao });
  o = await lerOferta(db.app, coordA(), OFERTA);
  assert.deepEqual([o.situacao, o.nucleos.filter((x) => x.publicado).map((x) => x.nucleoId)], ["Aberta", [N1]]);
  assert.equal((await listarOfertasDoProfessor(db.app, prof(P.profN1))).length, 1);
  assert.deepEqual(await listarOfertasDoProfessor(db.app, prof(P.profN3)), [], "pendente não entra");
  // Núcleo 3 confirma depois: ainda não entra.
  const tardia = await responderPeloNucleo(db.app, coordB(), {
    ofertaId: OFERTA,
    chaveOperacao: chave(),
    versaoEsperada: o.versao,
    nucleoId: N3,
    resposta: "Confirmado",
  });
  assert.deepEqual(await listarOfertasDoProfessor(db.app, prof(P.profN3)), []);
  await publicarOferta(db.app, direcao(), { ofertaId: OFERTA, chaveOperacao: chave(), versaoEsperada: tardia.versao });
  o = await lerOferta(db.app, coordA(), OFERTA);
  assert.equal((await listarOfertasDoProfessor(db.app, prof(P.profN3))).length, 1);
  assert.deepEqual(
    o.historico.map((h) => h.acao),
    ["Proposta", "Resposta do núcleo", "Resposta do núcleo", "Publicação", "Resposta do núcleo", "Atualização da publicação"],
  );
  await assert.rejects(publicarOferta(db.app, coordA(), { ofertaId: OFERTA, chaveOperacao: chave(), versaoEsperada: o.versao }), {
    message: "Todos os núcleos confirmados já estão na publicação.",
  });
});

test("ESC-32 · alterar: proposta não abre sem publicação; conclusão só depois das datas; histórico com síntese", async () => {
  const outra = await proporOferta(db.app, coordA(), proposta({ titulo: "Sessão fictícia", tipo: "Sessão Musical", nucleos: [N1] }));
  const base = { chaveOperacao: "", vagas: 10, grupo: "Turma", sintese: "Ajuste fictício" };
  await assert.rejects(
    alterarOferta(db.app, coordA(), { ...base, ofertaId: outra.ofertaId, chaveOperacao: chave(), versaoEsperada: 1, situacao: "Aberta" }),
    { codigo: "E-VAL" },
  );
  const o = await lerOferta(db.app, coordA(), OFERTA);
  const alt = (extra: Record<string, unknown>) =>
    alterarOferta(db.app, coordA(), {
      ...base,
      ofertaId: OFERTA,
      chaveOperacao: chave(),
      versaoEsperada: o.versao,
      situacao: "Aberta",
      ...extra,
    } as Parameters<typeof alterarOferta>[2]);
  await assert.rejects(alt({ sintese: " " }), { codigo: "E-VAL" });
  await assert.rejects(alt({ situacao: "Realizada" }), { codigo: "E-VAL" }, "datas futuras");
  await assert.rejects(alt({ versaoEsperada: o.versao - 1 }), { codigo: "E-VER" });
  const r = await alt({ datas: [{ id: o.datas[1].id, data: "2027-03-18", hora: "11:00" }, { data: "2027-03-24", hora: "10:00" }] });
  const depois = await lerOferta(db.app, coordA(), OFERTA);
  assert.equal(r.versao, o.versao + 1);
  assert.deepEqual(depois.datas.map((d) => d.data + " " + d.hora), ["2027-03-10 10:00", "2027-03-18 11:00", "2027-03-24 10:00"]);
  assert.deepEqual([depois.vagas, depois.historico.at(-1)!.texto], [10, "Ajuste fictício"]);
});

test("ESC-15, ESC-63, ESC-76 · disponibilidade por data, confirmação pela Coordenação e sinalização", async () => {
  const minha = async (id: string) => (await listarOfertasDoProfessor(db.app, prof(id))).find((x) => x.id === OFERTA)!;
  const d1 = (await minha(P.profN1)).datas[0];
  const disp = (id: string, resposta: string, versaoEsperada: number, dataId = d1.ofertaDataId) =>
    informarDisponibilidade(db.app, prof(id), { ofertaDataId: dataId, chaveOperacao: chave(), versaoEsperada, resposta });
  await assert.rejects(disp(P.profN1, "Talvez", 0), { codigo: "E-VAL" });
  await assert.rejects(disp(P.semJornada, "Posso participar", 0), { codigo: "E-PERM" }, "fora dos núcleos participantes");
  await disp(P.profN1, "Não posso", 0);
  await disp(P.profN1, "Posso participar", 1);
  await disp(P.profN3, "Posso participar", 0);
  await assert.rejects(disp(P.profN1, "Posso participar", 1), { codigo: "E-VER" });

  // CT-04: a Coordenação vê, por data, quem pode, com o professor identificado.
  let o = await lerOferta(db.app, coordA(), OFERTA);
  const p1 = o.participacoes.find((x) => x.profissionalId === P.profN1)!;
  assert.deepEqual([p1.professorNome, p1.resposta, p1.situacao], [
    "profN1 (fictício)",
    "Posso participar",
    "Disponibilidade informada: Posso participar",
  ]);
  // CT-03, item 9: um professor não vê a disponibilidade de outro.
  assert.ok(!JSON.stringify(await minha(P.profN3)).includes("profN1"));

  const conf = (s: SessaoPortal, participacaoId: string, versaoEsperada: number) =>
    confirmarParticipacao(db.app, s, { participacaoId, chaveOperacao: chave(), versaoEsperada });
  await assert.rejects(conf(semNucleo(), p1.id, p1.versao), { codigo: "E-PERM" });
  await assert.rejects(conf(prof(P.profN1), p1.id, p1.versao), { codigo: "E-PERM" });
  const c = await conf(coordA(), p1.id, p1.versao);
  assert.equal(c.situacao, "Participação confirmada");
  await assert.rejects(conf(coordA(), p1.id, c.versao), { message: "Esta participação já está confirmada." });
  assert.equal((await minha(P.profN1)).datas[0].situacao, "Participação confirmada");

  // Depois da confirmação, a mudança só sinaliza; a participação continua.
  await disp(P.profN1, "Não posso", c.versao);
  o = await lerOferta(db.app, coordA(), OFERTA);
  const sinal = o.participacoes.find((x) => x.id === p1.id)!;
  assert.deepEqual([sinal.confirmacao, sinal.sinal, sinal.situacao], [
    "Confirmada",
    "Não posso",
    "Mudança sinalizada, aguardando decisão da Coordenação",
  ]);
  const dec = (extra: Record<string, unknown>) =>
    decidirSinalizacao(db.app, coordA(), {
      participacaoId: p1.id,
      chaveOperacao: chave(),
      versaoEsperada: sinal.versao,
      decisao: "Cancelar",
      justificativa: "Justificativa fictícia",
      ...extra,
    } as Parameters<typeof decidirSinalizacao>[2]);
  await assert.rejects(dec({ justificativa: "" }), { codigo: "E-VAL" });
  await assert.rejects(dec({ decisao: "Ignorar" }), { codigo: "E-VAL" });
  const d = await dec({});
  assert.equal(d.situacao, "Confirmação cancelada");
  const final = (await minha(P.profN1)).datas[0];
  assert.deepEqual([final.confirmacao, final.resposta, final.sinal], ["Cancelada", "Não posso", null]);
  const hist = (
    await db.admin.query(`SELECT acao, decisao FROM participacao_docente_historico WHERE participacao_id = $1 ORDER BY versao`, [p1.id])
  ).rows.map((x) => [x.acao, x.decisao]);
  assert.deepEqual(hist, [
    ["Resposta", null],
    ["Resposta", null],
    ["Participação confirmada", null],
    ["Sinalização", null],
    ["Decisão da Coordenação", "Cancelar"],
  ]);
  const aud = (
    await db.admin.query(`SELECT referencias::text AS r FROM auditoria WHERE operacao LIKE 'oferta.%'`)
  ).rows;
  assert.ok(aud.length > 0 && aud.every((x) => !x.r.includes("fictíci")), "auditoria sem texto");
});
