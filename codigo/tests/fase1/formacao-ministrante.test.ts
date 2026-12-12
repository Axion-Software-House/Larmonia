// F2 · Formação MIL: ministrante por oferta (F-12 reaberta), presença,
// conclusão, devolutiva, material e anexos (VJ-15 liberada para a
// Formação), por decisão da Direção de 11/12/2026
// (docs/DECISAO-FORMACAO-MIL-ANEXOS-MINISTRANTE.md). Banco descartável.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  baixarAnexo,
  criarOferta,
  designarMinistrante,
  enviarAnexo,
  lerAreaMinistrante,
  lerFormacaoProfessor,
  lerGestaoFormacao,
  registrarFormacao,
} from "../../src/server/servicos/formacao.ts";

let db: BancoTeste;
let P: Record<string, string>;
let OFERTA = "";
let OUTRA_OFERTA = "";

const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const professor = () => sessao(P.titular, ["professor"]);
const outroProfessor = () => sessao(P.outro, ["professor"]);
const coord = () => sessao(P.coordenacao, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const ministrante = () => sessao(P.ministrante, ["professor"]);

let n = 0;
const chave = () => "teste-ministrante-" + ++n;
const codigo = (c: string) => (e: unknown) => (e as { codigo?: string }).codigo === c;
const PDF = Buffer.from("%PDF-1.4\n% arquivo fictício\n").toString("base64");

const OFERTA_CAMPOS = {
  "Título": "LPM fictício",
  Tipo: "LPM",
  Objetivo: "Mediação da escuta",
  "Público": "Professores",
  "Datas e carga horária": "Outubro · 4 h",
  Ministrante: "Equipe",
  "Critérios de conclusão": "Presença e devolutiva",
  "Aplicação esperada": "Uma ação",
};

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  P.ministrante = (
    await db.admin.query<{ id: string }>(`INSERT INTO profissional (nome_exibicao) VALUES ('Ministrante Fictício') RETURNING id`)
  ).rows[0].id;
  P.semConta = (
    await db.admin.query<{ id: string }>(`INSERT INTO profissional (nome_exibicao) VALUES ('Sem conta') RETURNING id`)
  ).rows[0].id;
  await db.admin.query(`INSERT INTO conta (profissional_id, nome, email) VALUES ($1, 'Ministrante Fictício', 'ministrante@exemplo.invalid')`, [
    P.ministrante,
  ]);
  const helena = await jornadaPorRef(db, "helena-v");
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio) VALUES ($1, $2, $3, current_date - 1)`,
    [P.coordenacao, helena.nucleo_id, P.direcao],
  );
  OFERTA = (await criarOferta(db.app, coord(), { chaveOperacao: chave(), campos: OFERTA_CAMPOS })).ofertaId;
  OUTRA_OFERTA = (await criarOferta(db.app, coord(), { chaveOperacao: chave(), campos: OFERTA_CAMPOS })).ofertaId;
  // O titular participa da oferta (interesse); o outro professor não.
  await registrarFormacao(db.app, professor(), {
    chaveOperacao: chave(),
    tipo: "interesse",
    ofertaId: OFERTA,
    versaoEsperada: 0,
    campos: { Interesse: "Tenho interesse" },
  });
  await registrarFormacao(db.app, professor(), {
    chaveOperacao: chave(),
    tipo: "reflexao",
    ofertaId: OFERTA,
    versaoEsperada: 0,
    campos: { "Minha reflexão": "Reflexão fictícia" },
  });
});

after(async () => {
  await db?.encerrar();
});

test("F-11 · designação do ministrante: só gestão, só com conta ativa, uma aberta por oferta, com histórico", async () => {
  await assert.rejects(
    designarMinistrante(db.app, professor(), { chaveOperacao: chave(), ofertaId: OFERTA, profissionalId: P.ministrante }),
    codigo("E-PERM"),
  );
  await assert.rejects(
    designarMinistrante(db.app, coord(), { chaveOperacao: chave(), ofertaId: OFERTA, profissionalId: P.semConta }),
    codigo("E-VAL"),
  );
  await designarMinistrante(db.app, coord(), { chaveOperacao: chave(), ofertaId: OFERTA, profissionalId: P.ministrante });
  const g = await lerGestaoFormacao(db.app, direcao());
  assert.equal(g.ministrantes.find((m) => m.ofertaId === OFERTA)?.profissionalId, P.ministrante);
  assert.ok(g.profissionais.some((p) => p.id === P.ministrante));
  assert.ok(!g.profissionais.some((p) => p.id === P.semConta), "só profissionais com conta ativa");
  await assert.rejects(db.app.query(`DELETE FROM formacao_ministrante`));
  await assert.rejects(db.app.query(`UPDATE formacao_ministrante SET profissional_id = $1`, [P.direcao]));
});

test("F-12 · ministrante vê só a oferta designada e os participantes dela; registra presença, conclusão e devolutiva", async () => {
  const area = await lerAreaMinistrante(db.app, ministrante());
  assert.deepEqual(area.ofertas.map((o) => o.id), [OFERTA]);
  assert.deepEqual(area.participantes.map((p) => p.id), [P.titular]);
  assert.ok(area.registros.some((r) => r.tipo === "reflexao"), "lê a reflexão dos participantes na oferta ministrada");
  assert.equal((await lerAreaMinistrante(db.app, outroProfessor())).ofertas.length, 0);
  // Presença: justificativa obrigatória na ausência; estados restritos no banco.
  await assert.rejects(
    registrarFormacao(db.app, ministrante(), {
      chaveOperacao: chave(),
      tipo: "presenca",
      ofertaId: OFERTA,
      professorId: P.titular,
      versaoEsperada: 0,
      campos: { Situação: "Ausente" },
    }),
    codigo("E-VAL"),
  );
  await registrarFormacao(db.app, ministrante(), {
    chaveOperacao: chave(),
    tipo: "presenca",
    ofertaId: OFERTA,
    professorId: P.titular,
    versaoEsperada: 0,
    campos: { Situação: "Presente" },
  });
  // Não participante e oferta não designada: recusado.
  await assert.rejects(
    registrarFormacao(db.app, ministrante(), {
      chaveOperacao: chave(),
      tipo: "presenca",
      ofertaId: OFERTA,
      professorId: P.outro,
      versaoEsperada: 0,
      campos: { Situação: "Presente" },
    }),
    codigo("E-PERM"),
  );
  await assert.rejects(
    registrarFormacao(db.app, ministrante(), {
      chaveOperacao: chave(),
      tipo: "devolutiva",
      ofertaId: OUTRA_OFERTA,
      professorId: P.titular,
      versaoEsperada: 0,
      campos: { Devolutiva: "x" },
    }),
    codigo("E-PERM"),
  );
  // Devolutiva é do ministrante: nem a gestão a registra.
  await assert.rejects(
    registrarFormacao(db.app, coord(), {
      chaveOperacao: chave(),
      tipo: "devolutiva",
      ofertaId: OFERTA,
      professorId: P.titular,
      versaoEsperada: 0,
      campos: { Devolutiva: "x" },
    }),
    codigo("E-PERM"),
  );
  await registrarFormacao(db.app, ministrante(), {
    chaveOperacao: chave(),
    tipo: "devolutiva",
    ofertaId: OFERTA,
    professorId: P.titular,
    versaoEsperada: 0,
    campos: { Devolutiva: "Boa relação com a escuta", "Próximo passo": "Experimentar na aula" },
  });
  await registrarFormacao(db.app, coord(), {
    chaveOperacao: chave(),
    tipo: "conclusao",
    ofertaId: OFERTA,
    professorId: P.titular,
    versaoEsperada: 0,
    campos: { Situação: "Concluída", "Critérios observados": "Presença e devolutiva" },
  });
  // Estado fora da lista recusado também pelo banco.
  await assert.rejects(
    db.admin.query(
      `INSERT INTO formacao_registro (tipo, oferta_id, professor_id, versao, campos, origem, autor_id)
       VALUES ('presenca', $1, $2, 9, '{"Situação":"Talvez"}', 'ministrante', $3)`,
      [OFERTA, P.outro, P.ministrante],
    ),
  );
  const meu = await lerFormacaoProfessor(db.app, professor());
  const tipos = meu.registros.filter((r) => r.ofertaId === OFERTA).map((r) => [r.tipo, r.origem]);
  assert.ok(tipos.some(([t, o]) => t === "devolutiva" && o === "ministrante"), "o professor vê a devolutiva");
  assert.ok(tipos.some(([t]) => t === "presenca"));
  assert.ok(tipos.some(([t]) => t === "conclusao"));
  // Troca: o ministrante anterior perde o acesso na hora.
  await designarMinistrante(db.app, direcao(), { chaveOperacao: chave(), ofertaId: OFERTA, profissionalId: null });
  assert.equal((await lerAreaMinistrante(db.app, ministrante())).ofertas.length, 0);
  await assert.rejects(
    registrarFormacao(db.app, ministrante(), {
      chaveOperacao: chave(),
      tipo: "devolutiva",
      ofertaId: OFERTA,
      professorId: P.titular,
      versaoEsperada: 1,
      campos: { Devolutiva: "depois da troca" },
    }),
    codigo("E-PERM"),
  );
  await designarMinistrante(db.app, coord(), { chaveOperacao: chave(), ofertaId: OFERTA, profissionalId: P.ministrante });
});

test("ESC-49 · anexos: tipo conferido pelo conteúdo, até 2 MB, presos ao registro e lidos com a permissão dele", async () => {
  await assert.rejects(
    enviarAnexo(db.app, professor(), {
      chaveOperacao: chave(),
      tipo: "aplicacao",
      ofertaId: OFERTA,
      nome: "plano.pdf",
      mime: "application/pdf",
      conteudo: PDF,
    }),
    codigo("E-VAL"),
    "sem registro, não há anexo",
  );
  await assert.rejects(
    enviarAnexo(db.app, professor(), {
      chaveOperacao: chave(),
      tipo: "reflexao",
      ofertaId: OFERTA,
      nome: "falso.pdf",
      mime: "application/pdf",
      conteudo: Buffer.from("não é PDF").toString("base64"),
    }),
    codigo("E-VAL"),
  );
  await assert.rejects(
    enviarAnexo(db.app, professor(), {
      chaveOperacao: chave(),
      tipo: "reflexao",
      ofertaId: OFERTA,
      nome: "grande.pdf",
      mime: "application/pdf",
      conteudo: Buffer.concat([Buffer.from("%PDF-"), Buffer.alloc(2 * 1024 * 1024)]).toString("base64"),
    }),
    codigo("E-VAL"),
  );
  const { id } = await enviarAnexo(db.app, professor(), {
    chaveOperacao: chave(),
    tipo: "reflexao",
    ofertaId: OFERTA,
    nome: "evidencia.pdf",
    mime: "application/pdf",
    conteudo: PDF,
  });
  assert.equal((await baixarAnexo(db.app, professor(), id)).conteudo.toString("base64"), PDF);
  assert.equal((await baixarAnexo(db.app, ministrante(), id)).nome, "evidencia.pdf", "ministrante da oferta lê");
  assert.ok(await baixarAnexo(db.app, coord(), id), "Coordenação do núcleo lê");
  await assert.rejects(baixarAnexo(db.app, outroProfessor(), id), codigo("E-PERM"));
  await assert.rejects(baixarAnexo(db.app, direcao(), id), codigo("E-VAL"), "Direção declara a finalidade");
  assert.ok(await baixarAnexo(db.app, direcao(), id, "Acompanhar a formação"));
  // Material do ministrante: lido por qualquer professor.
  await registrarFormacao(db.app, ministrante(), {
    chaveOperacao: chave(),
    tipo: "material",
    ofertaId: OFERTA,
    versaoEsperada: 0,
    campos: { Orientação: "Leiam antes do encontro" },
  });
  const m = await enviarAnexo(db.app, ministrante(), {
    chaveOperacao: chave(),
    tipo: "material",
    ofertaId: OFERTA,
    nome: "roteiro.txt",
    mime: "text/plain",
    conteudo: Buffer.from("Roteiro fictício").toString("base64"),
  });
  assert.equal((await baixarAnexo(db.app, outroProfessor(), m.id)).conteudo.toString(), "Roteiro fictício");
  const meu = await lerFormacaoProfessor(db.app, professor());
  assert.ok(meu.anexos.some((a) => a.id === id) && meu.anexos.some((a) => a.id === m.id));
  assert.ok(!(await lerFormacaoProfessor(db.app, outroProfessor())).anexos.some((a) => a.id === id));
  await assert.rejects(db.app.query(`UPDATE formacao_anexo SET nome = 'x'`));
  await assert.rejects(db.app.query(`DELETE FROM formacao_anexo`));
  const aud = (
    await db.admin.query<{ referencias: unknown }>(`SELECT referencias FROM auditoria WHERE operacao = 'formacao.anexo'`)
  ).rows;
  assert.equal(aud.length, 2);
  assert.ok(!JSON.stringify(aud).includes("evidencia.pdf"), "auditoria sem o nome nem o conteúdo");
});
