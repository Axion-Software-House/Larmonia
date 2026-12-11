// F2 · Leituras consolidadas da Coordenação (C-01, C-04, C-05, C-07, C-08, C-11, C-14).
// Banco descartável por arquivo, dados exclusivamente fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { aulasDiarias, criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { ErroServico } from "../../src/server/erros.ts";
import {
  detalharJornadaCoordenacao,
  listarJornadasCoordenacao,
} from "../../src/server/servicos/coordenacao/jornadas.ts";
import { listarProfessoresCoordenacao } from "../../src/server/servicos/coordenacao/professores.ts";
import { listarTransicoesCoordenacao } from "../../src/server/servicos/coordenacao/transicoes.ts";
import { lerVisaoCoordenacao } from "../../src/server/servicos/coordenacao/visao.ts";
import {
  lerMapa,
  listarNivelamentos,
  registrarMapa,
} from "../../src/server/servicos/nivelamento.ts";
import {
  abrirConselho,
  contribuirNoConselho,
  lerConselho,
  listarConselhos,
} from "../../src/server/servicos/coordenacao/conselho.ts";
import { lerSingular, registrarDecisaoSingular } from "../../src/server/servicos/coordenacao/singular.ts";
import { listarRelatorios } from "../../src/server/servicos/relatorio.ts";
import { publicarMatriz } from "../../src/server/servicos/matrizes.ts";
import { registrarTransicao, SUBSTITUICAO } from "../../src/server/servicos/titularidade.ts";

const MATRIZES = JSON.parse(readFileSync("src/data/pedagogy.json", "utf8")).matrices as Record<
  string,
  { title: string; columns: string[][] }[]
>;

let db: BancoTeste;
let P: Record<string, string>;
let helenaV: { id: string; pessoa_id: string; nucleo_id: string; versao: number };
let helenaDesc = "";
let liaT: { id: string; pessoa_id: string; nucleo_id: string; versao: number };

const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});

const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const coordSemNucleo = () => sessao(P.coordSemNucleo, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const professor = () => sessao(P.titular, ["professor"]);
const codigo = (c: string) => (e: unknown) => e instanceof ErroServico && e.codigo === c;

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  P.coordSemNucleo = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO profissional (nome_exibicao) VALUES ('Coord Sem Núcleo') RETURNING id`,
    )
  ).rows[0].id;
  helenaV = await jornadaPorRef(db, "helena-v");
  helenaDesc = (await db.admin.query<{ descricao: string }>(`SELECT descricao FROM jornada WHERE id = $1`, [helenaV.id])).rows[0].descricao;
  liaT = await jornadaPorRef(db, "lia-t");
  // Coordenação A cobre apenas o núcleo de helena-v (não cobre kids de lia-t).
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $2, $3, current_date - 1)`,
    [P.coordenacao, helenaV.nucleo_id, P.direcao],
  );
  // Conta ativa e competência de professor para P.titular (para validar todosDocentes).
  const contaTitular = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, 'Titular Teste', 'titular-c-leituras@ficticio.test', false, 'ativa') RETURNING id`,
      [P.titular],
    )
  ).rows[0].id;
  await db.admin.query(
    `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio)
     VALUES ($1, 'professor', $2, current_date - 1)`,
    [contaTitular, P.direcao],
  );
  const contaDir = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, 'Direção Leituras', 'direcao-c-leituras@ficticio.test', true, 'ativa') RETURNING id`,
      [P.direcao],
    )
  ).rows[0].id;
  await db.admin.query(
    `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio)
     VALUES ($1, 'direcao', $2, current_date - 1)`,
    [contaDir, P.coordenacao],
  );
  await aulasDiarias(db, [helenaV.id], "2026-09-01", "2027-01-31");
});

after(async () => {
  await db?.encerrar();
});

test("C-05 · listarJornadasCoordenacao e detalharJornadaCoordenacao respeitam escopo de núcleo e E-PERM", async () => {
  await assert.rejects(listarJornadasCoordenacao(db.app, professor()), codigo("E-PERM"));
  const vazio = await listarJornadasCoordenacao(db.app, coordSemNucleo());
  assert.equal(vazio.jornadas.length, 0);

  const listaA = await listarJornadasCoordenacao(db.app, coordA());
  assert.ok(listaA.jornadas.some((j) => j.id === helenaV.id));
  assert.ok(!listaA.jornadas.some((j) => j.id === liaT.id), "não vaza jornada de outro núcleo");

  await assert.rejects(detalharJornadaCoordenacao(db.app, coordA(), liaT.id), codigo("E-PERM"));
  const det = await detalharJornadaCoordenacao(db.app, coordA(), helenaV.id);
  assert.equal(det.jornada.id, helenaV.id);
  assert.ok(det.historicoTitularidade.length >= 1);
  // Outras Jornadas da mesma pessoa (helena-c, em outro núcleo) não vazam para coordA.
  assert.ok(det.outrasJornadasDaPessoa.every((o) => o.nucleoId === helenaV.nucleo_id));

  const listaDir = await listarJornadasCoordenacao(db.app, direcao());
  assert.ok(listaDir.jornadas.some((j) => j.id === liaT.id));
});

test("C-04 e C-14 · listarProfessoresCoordenacao e listarTransicoesCoordenacao respeitam escopo e trazem motivo", async () => {
  await assert.rejects(listarProfessoresCoordenacao(db.app, professor()), codigo("E-PERM"));
  await assert.rejects(listarTransicoesCoordenacao(db.app, professor()), codigo("E-PERM"));

  const r = await registrarTransicao(db.app, { profissionalId: P.coordenacao }, {
    jornadaId: helenaV.id,
    versaoEsperada: helenaV.versao,
    chaveOperacao: randomUUID(),
    tipo: SUBSTITUICAO,
    profissionalId: P.outro,
    inicio: "2026-09-10",
    fim: "2026-09-15",
    motivo: "Substituição de teste C-14",
  });
  assert.equal(r.versao, helenaV.versao + 1);

  const profs = await listarProfessoresCoordenacao(db.app, coordA());
  assert.ok(profs.professores.length >= 1);
  assert.ok(
    profs.professores.every((p) => p.jornadas.every((j) => j.nucleoId === helenaV.nucleo_id)),
    "não vaza jornadas de outro núcleo na carteira do professor",
  );
  assert.ok(profs.todosDocentes.length >= 1);

  const trans = await listarTransicoesCoordenacao(db.app, coordA());
  const item = trans.transicoes.find((t) => t.id === r.periodoId);
  assert.ok(item);
  assert.equal(item.motivo, "Substituição de teste C-14");
  assert.equal(item.tipo, "Substituição pontual");
  assert.ok(item.aulasNoPeriodo.length >= 1);
});

test("C-01, C-07 e C-08 · visao, relatorios (incluirSemEnvio) e nivelamentos sem C1/C2", async () => {
  await assert.rejects(lerVisaoCoordenacao(db.app, professor()), codigo("E-PERM"));
  const visaoVazia = await lerVisaoCoordenacao(db.app, coordSemNucleo());
  assert.equal(visaoVazia.atencao.length, 0);
  assert.equal(visaoVazia.kpis.atencaoTotal, 0);

  const visaoA = await lerVisaoCoordenacao(db.app, coordA());
  assert.match(visaoA.dataReferencia, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(visaoA.nucleos.map((n) => n.id), [helenaV.nucleo_id]);

  // C-07 com incluirSemEnvio lista Jornadas "Em elaboração" apenas do núcleo da sessão
  const rels = await listarRelatorios(db.app, coordA(), { incluirSemEnvio: true });
  assert.ok(rels.some((r) => r.jornadaId === helenaV.id && r.situacao === "Em elaboração"));
  assert.ok(!rels.some((r) => r.jornadaId === liaT.id));

  // C-08: listarNivelamentos e lerMapa enriquecido
  await publicarMatriz(
    db.app,
    { chaveOperacao: randomUUID(), decididoPor: P.direcao, referencia: "leituras-c08" },
    { instrumento: helenaDesc, niveis: MATRIZES[helenaDesc] },
  );
  const mapaAntes = await lerMapa(db.app, coordA(), helenaV.id);
  assert.equal(mapaAntes.pessoaNome !== undefined, true);
  assert.equal(mapaAntes.misa, false);
  assert.ok(mapaAntes.matriz, "matriz publicada para helena-v");
  const revisados: Record<string, boolean> = {};
  mapaAntes.matriz.niveis.forEach((_, n) => {
    revisados[`${n}-1`] = true;
    revisados[`${n}-2`] = true;
  });
  await registrarMapa(db.app, sessao(P.titular, ["professor"]), {
    jornadaId: helenaV.id,
    chaveOperacao: randomUUID(),
    versaoEsperada: mapaAntes.versao,
    conteudos: {
      "0-1-0": {
        state: "Não aplicável",
        reason: "Adaptação temporária fictícia",
        duration: "Temporária",
        review: "2027-06-01",
      },
    },
    revisados,
  });
  const niv = await listarNivelamentos(db.app, coordA());
  const itemNiv = niv.instrumental.find((i) => i.jornadaId === helenaV.id);
  assert.ok(itemNiv);
  assert.equal(itemNiv.excecoes.aguardando, 1);
  assert.equal(niv.misa.length, 0, "lia-t (IM) fora do núcleo da coordA");
});

test("C-11 · conselhos e lerSingular com apenas recorte compartilhável (sem C1)", async () => {
  await assert.rejects(listarConselhos(db.app, professor()), codigo("E-PERM"));
  await registrarDecisaoSingular(db.app, coordA(), {
    jornadaId: helenaV.id,
    chaveOperacao: randomUUID(),
    versaoEsperada: 0,
    decisao: "Ativar acompanhamento",
    barreira: "BARREIRA_C1_SECRETA",
    foco: "Escuta rítmica compartilhável",
    nivel: "Nível 1 — Suporte consultivo",
    especialista: "Equipe Singular",
    decisaoConjunta: "DECISAO_CONJUNTA_C1_SECRETA",
    comunicacaoFamilia: "COMUNICACAO_C1_SECRETA",
    estrategias: ["Estratégia 1"],
    responsavel: "Coordenação",
    revisao: "2027-05-01",
    sintese: "SINTESE_C1_SECRETA",
    finalidade: "reply",
  });
  const ab = await abrirConselho(db.app, coordA(), {
    jornadaId: helenaV.id,
    chaveOperacao: randomUUID(),
    finalidade: "Discussão interdisciplinar de estratégias",
    recorte: ["focus", "plan"],
  });
  await contribuirNoConselho(db.app, coordA(), {
    conselhoId: ab.conselhoId,
    chaveOperacao: randomUUID(),
    texto: "Primeira contribuição",
  });

  const conselhos = await listarConselhos(db.app, coordA());
  const serial = JSON.stringify(conselhos);
  assert.ok(conselhos.some((c) => c.id === ab.conselhoId));
  assert.ok(!serial.includes("BARREIRA_C1_SECRETA"));
  assert.ok(!serial.includes("SINTESE_C1_SECRETA"));
  assert.ok(!serial.includes("DECISAO_CONJUNTA_C1_SECRETA"));

  const lido = await lerConselho(db.app, coordA(), ab.conselhoId);
  assert.equal(lido.souResponsavel, true);
  assert.equal(lido.contribuicoes[0].souAutor, true);

  const sing = await lerSingular(db.app, coordA(), helenaV.id);
  assert.equal(sing.conselhos?.length, 1);
  assert.equal(sing.conselhos?.[0].id, ab.conselhoId);
});
