// F2 · Formação MIL (F-01 a F-11), trazida à V1.0 em 11/12/2026 com a
// autorização da Direção: oferta, registros do professor, gestão por
// professor e categoria D (DI-08). Banco descartável e dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  criarOferta,
  lerDesenvolvimentoProfessor,
  lerFormacaoProfessor,
  lerGestaoFormacao,
  professoresNoEscopo,
  registrarFormacao,
} from "../../src/server/servicos/formacao.ts";

let db: BancoTeste;
let P: Record<string, string>;
let OFERTA = "";

const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const professor = () => sessao(P.titular, ["professor"]);
const outroProfessor = () => sessao(P.outro, ["professor"]);
const coord = () => sessao(P.coordenacao, ["coordenacao"]);
const coordSemNucleo = () => sessao(P.semNucleo, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const tecnico = () => sessao(P.tecnico, ["tecnico"]);

let n = 0;
const chave = () => "teste-formacao-" + ++n;
const codigo = (c: string) => (e: unknown) => (e as { codigo?: string }).codigo === c;

const OFERTA_CAMPOS = {
  "Título": "Formação MIL fictícia",
  Tipo: "Formação",
  Objetivo: "Relacionar a MIL à observação da aula",
  "Público": "Professores",
  "Datas e carga horária": "Outubro · 6 h",
  Ministrante: "Equipe pedagógica",
  "Critérios de conclusão": "Reflexão e aplicação registradas",
  "Aplicação esperada": "Uma ação observável",
};

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  for (const [k, nome] of [
    ["semNucleo", "Coordenação Fictícia sem núcleo"],
    ["tecnico", "Técnico Fictício"],
  ])
    P[k] = (
      await db.admin.query<{ id: string }>(`INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`, [nome])
    ).rows[0].id;
  const helena = await jornadaPorRef(db, "helena-v");
  // Coordenação com o núcleo da Jornada de que o professor titular é titular.
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $2, $3, current_date - 1)`,
    [P.coordenacao, helena.nucleo_id, P.direcao],
  );
});

after(async () => {
  await db?.encerrar();
});

test("F-11 · oferta: só Coordenação ou Direção cria e atualiza, com versão esperada", async () => {
  await assert.rejects(criarOferta(db.app, professor(), { chaveOperacao: chave(), campos: OFERTA_CAMPOS }), codigo("E-PERM"));
  await assert.rejects(criarOferta(db.app, tecnico(), { chaveOperacao: chave(), campos: OFERTA_CAMPOS }), codigo("E-PERM"));
  await assert.rejects(
    criarOferta(db.app, coord(), { chaveOperacao: chave(), campos: { ...OFERTA_CAMPOS, Tipo: "Curso livre" } }),
    codigo("E-VAL"),
  );
  const r = await criarOferta(db.app, coord(), { chaveOperacao: chave(), campos: OFERTA_CAMPOS });
  OFERTA = r.ofertaId;
  assert.equal(r.versao, 1);
  const v2 = await registrarFormacao(db.app, direcao(), {
    chaveOperacao: chave(),
    tipo: "oferta",
    ofertaId: OFERTA,
    versaoEsperada: 1,
    campos: { ...OFERTA_CAMPOS, "Datas e carga horária": "Novembro · 6 h" },
  });
  assert.equal(v2.versao, 2);
  await assert.rejects(
    registrarFormacao(db.app, coord(), {
      chaveOperacao: chave(),
      tipo: "oferta",
      ofertaId: OFERTA,
      versaoEsperada: 1,
      campos: OFERTA_CAMPOS,
    }),
    codigo("E-VER"),
  );
  const cat = await lerFormacaoProfessor(db.app, professor());
  const o = cat.ofertas.find((x) => x.id === OFERTA);
  assert.deepEqual(
    o?.versoes.map((v) => [v.versao, v.origem, v.campos["Datas e carga horária"]]),
    [
      [2, "direcao", "Novembro · 6 h"],
      [1, "coordenacao", "Outubro · 6 h"],
    ],
  );
});

test("F-02, F-05, F-07, F-09 · registros só do próprio professor; nada de outro professor chega", async () => {
  const reflexao = { "Minha reflexão": "Reflexão fictícia sobre a escuta" };
  await assert.rejects(
    registrarFormacao(db.app, coord(), { chaveOperacao: chave(), tipo: "reflexao", ofertaId: OFERTA, versaoEsperada: 0, campos: reflexao }),
    codigo("E-PERM"),
  );
  await assert.rejects(
    registrarFormacao(db.app, professor(), {
      chaveOperacao: chave(),
      tipo: "reflexao",
      ofertaId: OFERTA,
      professorId: P.outro,
      versaoEsperada: 0,
      campos: reflexao,
    }),
    codigo("E-PERM"),
    "o professor não grava em nome de outro",
  );
  await registrarFormacao(db.app, professor(), { chaveOperacao: chave(), tipo: "reflexao", ofertaId: OFERTA, versaoEsperada: 0, campos: reflexao });
  await registrarFormacao(db.app, professor(), {
    chaveOperacao: chave(),
    tipo: "interesse",
    ofertaId: OFERTA,
    versaoEsperada: 0,
    campos: { Interesse: "Tenho interesse" },
  });
  await assert.rejects(
    registrarFormacao(db.app, professor(), {
      chaveOperacao: chave(),
      tipo: "aplicacao",
      ofertaId: OFERTA,
      versaoEsperada: 0,
      campos: { "O que vou experimentar": "x", "Contexto de aplicação": "Aula", "Quando revisar": "amanhã" },
    }),
    codigo("E-VAL"),
    "data no formato do servidor",
  );
  await assert.rejects(
    registrarFormacao(db.app, professor(), {
      chaveOperacao: chave(),
      tipo: "formacao_externa",
      versaoEsperada: 0,
      campos: {
        "Atividade e instituição": "Curso fictício",
        "Carga horária": "0",
        "Relação com a prática pedagógica": "Escuta",
        "Referência do comprovante": "Certificado 1",
      },
    }),
    codigo("E-VAL"),
  );
  await registrarFormacao(db.app, professor(), {
    chaveOperacao: chave(),
    tipo: "formacao_externa",
    versaoEsperada: 0,
    campos: {
      "Atividade e instituição": "Curso fictício",
      "Carga horária": "8",
      "Relação com a prática pedagógica": "Escuta",
      "Referência do comprovante": "Certificado 1",
    },
  });
  const meu = await lerFormacaoProfessor(db.app, professor());
  assert.ok(meu.registros.some((r) => r.tipo === "reflexao" && r.professorId === P.titular));
  const outro = await lerFormacaoProfessor(db.app, outroProfessor());
  assert.equal(outro.registros.length, 0, "registros de outro professor não aparecem");
  await assert.rejects(lerFormacaoProfessor(db.app, coord()), codigo("E-PERM"));
  await assert.rejects(db.app.query(`UPDATE formacao_registro SET campos = '{}'::jsonb`));
  await assert.rejects(db.app.query(`DELETE FROM formacao_registro`));
  const aud = (
    await db.admin.query<{ categoria: string; referencias: unknown }>(
      `SELECT categoria, referencias FROM auditoria WHERE operacao = 'formacao.reflexao'`,
    )
  ).rows;
  assert.equal(aud.length, 1);
  assert.equal(aud[0].categoria, "D");
  assert.ok(!JSON.stringify(aud).includes("Reflexão fictícia"), "auditoria sem o conteúdo");
});

test("F-11 · gestão por professor no escopo: validação, encaminhamento; Coordenação sem núcleo não vê", async () => {
  const noEscopo = await professoresNoEscopo(db.app, coord());
  assert.ok(noEscopo.some((p) => p.id === P.titular));
  assert.deepEqual(await professoresNoEscopo(db.app, coordSemNucleo()), []);
  await assert.rejects(lerGestaoFormacao(db.app, professor()), codigo("E-PERM"));
  const g = await lerGestaoFormacao(db.app, coord());
  assert.ok(g.registros.some((r) => r.tipo === "formacao_externa" && r.professorId === P.titular));
  assert.ok(!g.registros.some((r) => r.tipo === "reflexao"), "reflexão (categoria D) não vem na gestão");
  const semNucleo = await lerGestaoFormacao(db.app, coordSemNucleo());
  assert.equal(semNucleo.registros.length, 0);
  const val = { Situação: "Reconhecida", Justificativa: "Carga e relação com a prática conferidas" };
  await assert.rejects(
    registrarFormacao(db.app, coordSemNucleo(), {
      chaveOperacao: chave(),
      tipo: "validacao_externa",
      professorId: P.titular,
      versaoEsperada: 0,
      campos: val,
    }),
    codigo("E-PERM"),
  );
  await assert.rejects(
    registrarFormacao(db.app, coord(), {
      chaveOperacao: chave(),
      tipo: "validacao_externa",
      professorId: P.outro,
      versaoEsperada: 0,
      campos: val,
    }),
    (e: unknown) => ["E-PERM", "E-VAL"].includes((e as { codigo?: string }).codigo ?? ""),
  );
  await registrarFormacao(db.app, coord(), {
    chaveOperacao: chave(),
    tipo: "validacao_externa",
    professorId: P.titular,
    versaoEsperada: 0,
    campos: val,
  });
  await registrarFormacao(db.app, direcao(), {
    chaveOperacao: chave(),
    tipo: "encaminhamento",
    ofertaId: OFERTA,
    professorId: P.titular,
    versaoEsperada: 0,
    campos: {
      Necessidade: "Mediação da escuta",
      Caráter: "Recomendado",
      "Aplicação esperada": "Uma ação observável",
      Responsável: "Coordenação",
      Prazo: "2026-12-30",
    },
  });
  const meu = await lerFormacaoProfessor(db.app, professor());
  assert.ok(meu.registros.some((r) => r.tipo === "validacao_externa"), "o professor vê a validação");
  assert.ok(meu.registros.some((r) => r.tipo === "encaminhamento" && r.origem === "direcao"));
});

test("F-10 · categoria D: Coordenação do núcleo lê e registra; Direção só com finalidade declarada", async () => {
  const sint = {
    "Síntese a partir das evidências": "Leitura fictícia",
    "Próximos focos e apoio previsto": "Escuta",
    "Quando revisar": "2027-01-30",
  };
  const c = await lerDesenvolvimentoProfessor(db.app, coord(), P.titular);
  assert.ok(c.registros.some((r) => r.tipo === "reflexao"));
  await assert.rejects(lerDesenvolvimentoProfessor(db.app, coordSemNucleo(), P.titular), codigo("E-PERM"));
  await assert.rejects(lerDesenvolvimentoProfessor(db.app, professor(), P.titular), codigo("E-PERM"));
  await assert.rejects(lerDesenvolvimentoProfessor(db.app, direcao(), P.titular), codigo("E-VAL"));
  await assert.rejects(
    registrarFormacao(db.app, direcao(), { chaveOperacao: chave(), tipo: "sintese", professorId: P.titular, versaoEsperada: 0, campos: sint }),
    codigo("E-VAL"),
  );
  const d = await lerDesenvolvimentoProfessor(db.app, direcao(), P.titular, "Planejar a formação do semestre");
  assert.ok(d.registros.some((r) => r.tipo === "reflexao"));
  const lf = (
    await db.admin.query<{ referencias: { finalidade?: string } }>(
      `SELECT referencias FROM auditoria WHERE operacao = 'leitura.d.finalidade' AND entidade_id = $1`,
      [P.titular],
    )
  ).rows;
  assert.equal(lf.at(-1)?.referencias.finalidade, "Planejar a formação do semestre");
  const v1 = await registrarFormacao(db.app, coord(), {
    chaveOperacao: chave(),
    tipo: "sintese",
    professorId: P.titular,
    versaoEsperada: 0,
    campos: sint,
  });
  assert.equal(v1.versao, 1);
  await assert.rejects(
    registrarFormacao(db.app, coord(), { chaveOperacao: chave(), tipo: "sintese", professorId: P.titular, versaoEsperada: 0, campos: sint }),
    codigo("E-VER"),
  );
  const v2 = await registrarFormacao(db.app, direcao(), {
    chaveOperacao: chave(),
    tipo: "sintese",
    professorId: P.titular,
    versaoEsperada: 1,
    campos: sint,
    finalidade: "Revisar o acompanhamento",
  });
  assert.equal(v2.versao, 2);
  const meu = await lerFormacaoProfessor(db.app, professor());
  assert.ok(!meu.registros.some((r) => r.tipo === "sintese"), "a síntese é leitura da Coordenação");
});

test("F-05, F-07, F-09 · vagas e prazo informativos, envio para revisão de efeito e contagem de inscritos sem nomes", async () => {
  await assert.rejects(
    criarOferta(db.app, coord(), { chaveOperacao: chave(), campos: { ...OFERTA_CAMPOS, Vagas: "0" } }),
    codigo("E-VAL"),
  );
  await assert.rejects(
    criarOferta(db.app, coord(), { chaveOperacao: chave(), campos: { ...OFERTA_CAMPOS, "Prazo da atividade": "30/12" } }),
    codigo("E-VAL"),
  );
  const { ofertaId } = await criarOferta(db.app, coord(), {
    chaveOperacao: chave(),
    campos: { ...OFERTA_CAMPOS, Vagas: "12", "Prazo da atividade": "2026-12-30" },
  });
  const aplicacao = { "O que vou experimentar": "Ação", "Contexto de aplicação": "Aula", "Quando revisar": "2026-12-20" };
  await assert.rejects(
    registrarFormacao(db.app, professor(), {
      chaveOperacao: chave(),
      tipo: "aplicacao",
      ofertaId,
      versaoEsperada: 0,
      campos: { ...aplicacao, "Situação da aplicação": "Aprovada" },
    }),
    codigo("E-VAL"),
  );
  await registrarFormacao(db.app, professor(), {
    chaveOperacao: chave(),
    tipo: "aplicacao",
    ofertaId,
    versaoEsperada: 0,
    campos: { ...aplicacao, "Situação da aplicação": "Enviada para revisão de efeito" },
  });
  await registrarFormacao(db.app, professor(), {
    chaveOperacao: chave(),
    tipo: "interesse",
    ofertaId,
    versaoEsperada: 0,
    campos: { Interesse: "Tenho interesse" },
  });
  await registrarFormacao(db.app, outroProfessor(), {
    chaveOperacao: chave(),
    tipo: "interesse",
    ofertaId,
    versaoEsperada: 0,
    campos: { Interesse: "Preciso de informações" },
  });
  const outro = await lerFormacaoProfessor(db.app, outroProfessor());
  assert.equal(outro.inscritos.find((i) => i.ofertaId === ofertaId)?.total, 1, "só 'Tenho interesse' conta");
  assert.ok(!outro.registros.some((r) => r.professorId === P.titular), "a contagem não revela quem");
  const o = outro.ofertas.find((x) => x.id === ofertaId);
  assert.equal(o?.versoes[0].campos.Vagas, "12");
});
