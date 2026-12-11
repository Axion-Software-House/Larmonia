// D-03 · Concessões extraordinárias versionadas (F2; D14; DI-07): primeira
// versão com papel e situação; nova versão com a versão esperada, sem
// autoconcessão e com impedimento (CT-15); a anterior só recebe o
// encerramento; Revogado deixa de autorizar na hora. Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { registrarConcessaoExtraordinaria } from "../../src/server/servicos/impedimento.ts";
import { possuiConcessaoVigente } from "../../src/server/autorizacao/politica.ts";
import {
  decidirConcessao,
  listarConcessoes,
  listarMinhasSolicitacoes,
  listarProfissionaisDaConcessao,
  novaVersaoConcessao,
  situacaoDaConcessao,
  solicitarConcessao,
} from "../../src/server/servicos/direcao/concessoes.ts";

let db: BancoTeste;
let P: Record<string, string>;
let RAIZ = "";
const ESCOPO = "escopo:teste-d03";
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const direcao = () => sessao(P.direcao, ["direcao"]);
const direcao2 = () => sessao(P.direcao2, ["direcao"]);
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const professor = () => sessao(P.titular, ["professor"]);
const versao = (extra: Record<string, unknown> = {}) => ({
  concessaoId: RAIZ,
  chaveOperacao: randomUUID(),
  versaoEsperada: 1,
  papel: "Apoio autorizado",
  escopo: ESCOPO,
  justificativa: "Justificativa restrita v2 (fictícia)",
  inicio: "2026-01-01",
  fim: "2099-12-31",
  situacao: "Ativo",
  ...extra,
});

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  P.direcao2 = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO profissional (nome_exibicao) VALUES ('Direção Fictícia 2') RETURNING id`,
    )
  ).rows[0].id;
  const c2 = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, 'Direção 2', 'direcao2-d03@ficticio.test', true, 'ativa') RETURNING id`,
      [P.direcao2],
    )
  ).rows[0].id;
  await db.admin.query(
    `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio)
     VALUES ($1, 'direcao', $2, current_date - 1)`,
    [c2, P.direcao],
  );
  for (const [id, email] of [
    [P.titular, "titular-d03@ficticio.test"],
    [P.outro, "outro-d03@ficticio.test"],
  ] as const) {
    await db.admin.query(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, 'Conta fictícia', $2, true, 'ativa')
       ON CONFLICT DO NOTHING`,
      [id, email],
    );
  }
});
after(async () => {
  await db?.encerrar();
});

test("F2 · D-03: primeira versão com papel e situação; lista só da Direção, com o beneficiário identificado", async () => {
  await assert.rejects(
    registrarConcessaoExtraordinaria(db.app, direcao(), {
      beneficiarioId: P.coordenacao,
      escopo: ESCOPO,
      justificativa: "x",
      inicio: "2026-01-01",
      fim: "2099-12-31",
      chaveOperacao: randomUUID(),
      papel: "Inventado",
    }),
    { codigo: "E-VAL" },
  );
  RAIZ = (
    await registrarConcessaoExtraordinaria(db.app, direcao(), {
      beneficiarioId: P.coordenacao,
      escopo: ESCOPO,
      justificativa: "Justificativa restrita v1 (fictícia)",
      inicio: "2026-01-01",
      fim: "2099-12-31",
      chaveOperacao: randomUUID(),
      papel: "Professor",
    })
  ).concessaoId;
  assert.equal(await possuiConcessaoVigente(db.app, P.coordenacao, ESCOPO), true);
  await assert.rejects(listarConcessoes(db.app, coordA()), { codigo: "E-PERM" });
  await assert.rejects(listarProfissionaisDaConcessao(db.app, coordA()), { codigo: "E-PERM" });
  const { concessoes, eu } = await listarConcessoes(db.app, direcao());
  const c = concessoes.find((x) => x.id === RAIZ)!;
  assert.equal(eu, P.direcao);
  assert.deepEqual([c.versao, c.beneficiario.id, c.versoes[0].papel, c.versoes[0].situacao, c.podeDecidir], [
    1,
    P.coordenacao,
    "Professor",
    "Ativo",
    true,
  ]);
});

test("F2 · D-03: nova versão com versão esperada; Revogado encerra na hora; histórico protegido", async () => {
  await assert.rejects(novaVersaoConcessao(db.app, coordA(), versao()), { codigo: "E-PERM" });
  await assert.rejects(novaVersaoConcessao(db.app, direcao(), versao({ versaoEsperada: 0 })), { codigo: "E-VER" });
  await assert.rejects(novaVersaoConcessao(db.app, direcao(), versao({ situacao: "Suspenso" })), { codigo: "E-VAL" });
  await assert.rejects(novaVersaoConcessao(db.app, direcao(), versao({ fim: "2025-01-01" })), { codigo: "E-VAL" });
  assert.deepEqual(await novaVersaoConcessao(db.app, direcao(), versao()), { versao: 2, repetida: false });
  assert.equal(await possuiConcessaoVigente(db.app, P.coordenacao, ESCOPO), true, "a versão 2 autoriza");
  await novaVersaoConcessao(db.app, direcao(), versao({ versaoEsperada: 2, situacao: "Revogado", justificativa: "Revogação (fictícia)" }));
  assert.equal(await possuiConcessaoVigente(db.app, P.coordenacao, ESCOPO), false, "revogada não autoriza");
  const c = (await listarConcessoes(db.app, direcao())).concessoes.find((x) => x.id === RAIZ)!;
  assert.deepEqual(
    c.versoes.map((v) => [v.versao, v.situacao, !!v.encerradaEm]),
    [
      [3, "Revogado", true],
      [2, "Ativo", true],
      [1, "Ativo", true],
    ],
  );
  await assert.rejects(
    db.admin.query(`UPDATE concessao_extraordinaria SET papel = 'Direção' WHERE raiz_id = $1 AND versao = 1`, [RAIZ]),
    /histórico/,
  );
});

test("F2 · D-03 · CT-15: diretora impedida não decide nova versão; a consulta continua", async () => {
  const sit = await situacaoDaConcessao(db.admin, RAIZ);
  await db.admin.query(
    `INSERT INTO impedimento (situacao_id, profissional_id, registrado_por, motivo) VALUES ($1, $2, $2, 'Motivo fictício')`,
    [sit, P.direcao],
  );
  const c = (await listarConcessoes(db.app, direcao())).concessoes.find((x) => x.id === RAIZ)!;
  assert.deepEqual([c.podeDecidir, c.impedimentos.map((i) => i.profissionalId)], [false, [P.direcao]]);
  await assert.rejects(novaVersaoConcessao(db.app, direcao(), versao({ versaoEsperada: 3 })), {
    message: "Há impedimento registrado para esta decisão.",
  });
});

test("F2 · D-03 · DI-07 (pendências 2 e 5): solicitação, aprovação, recusa, segregação e proteção no banco", async () => {
  const ESCOPO_SOL = "escopo:teste-solicitacao";
  // Professor não solicita concessão; autossolicitação é recusada.
  await assert.rejects(
    solicitarConcessao(db.app, professor(), {
      beneficiarioId: P.outro,
      papel: "Professor",
      escopo: ESCOPO_SOL,
      justificativa: "Justificativa fictícia",
      inicio: "2026-01-01",
      fim: "2099-12-31",
      chaveOperacao: randomUUID(),
    }),
    { codigo: "E-PERM" },
  );
  await assert.rejects(
    solicitarConcessao(db.app, coordA(), {
      beneficiarioId: P.coordenacao,
      papel: "Professor",
      escopo: ESCOPO_SOL,
      justificativa: "Autossolicitação",
      inicio: "2026-01-01",
      fim: "2099-12-31",
      chaveOperacao: randomUUID(),
    }),
    { codigo: "E-PERM" },
  );

  // Direção 1 solicita concessão para o titular; nasce Solicitada e ainda não autoriza.
  const sol1 = await solicitarConcessao(db.app, direcao(), {
    beneficiarioId: P.titular,
    papel: "Apoio autorizado",
    escopo: ESCOPO_SOL,
    justificativa: "Solicitação de apoio temporário (fictícia)",
    inicio: "2026-01-01",
    fim: "2099-12-31",
    chaveOperacao: randomUUID(),
  });
  assert.equal(sol1.situacao, "Solicitada");
  assert.equal(await possuiConcessaoVigente(db.app, P.titular, ESCOPO_SOL), false);

  // Pendência 2 (segregação): quem solicitou não aprova, não recusa e vê podeAprovar = false.
  const listaD1 = await listarConcessoes(db.app, direcao());
  const itemD1 = listaD1.concessoes.find((x) => x.id === sol1.concessaoId)!;
  assert.equal(itemD1.podeAprovar, false);
  assert.match(itemD1.motivoSemAprovacao, /Segregação/);
  await assert.rejects(
    decidirConcessao(db.app, direcao(), {
      concessaoId: sol1.concessaoId,
      chaveOperacao: randomUUID(),
      versaoEsperada: 1,
      decisao: "aprovar",
      justificativa: "Tentativa de autoaprovação",
    }),
    { codigo: "E-PERM" },
  );
  await assert.rejects(
    novaVersaoConcessao(db.app, direcao2(), {
      concessaoId: sol1.concessaoId,
      chaveOperacao: randomUUID(),
      versaoEsperada: 1,
      papel: "Apoio autorizado",
      escopo: ESCOPO_SOL,
      justificativa: "Pular aprovação",
      inicio: "2026-01-01",
      fim: "2099-12-31",
      situacao: "Ativo",
    }),
    { codigo: "E-VAL" },
  );

  // Outra diretora (direcao2) aprova -> v2 Ativo, passa a autorizar; solicitante != aprovador.
  const listaD2 = await listarConcessoes(db.app, direcao2());
  assert.equal(listaD2.concessoes.find((x) => x.id === sol1.concessaoId)!.podeAprovar, true);
  const aprov = await decidirConcessao(db.app, direcao2(), {
    concessaoId: sol1.concessaoId,
    chaveOperacao: randomUUID(),
    versaoEsperada: 1,
    decisao: "aprovar",
    justificativa: "Justificativa C2 da aprovação (fictícia)",
  });
  assert.deepEqual([aprov.versao, aprov.situacao], [2, "Ativo"]);
  assert.equal(await possuiConcessaoVigente(db.app, P.titular, ESCOPO_SOL), true);
  const aprovada = (await listarConcessoes(db.app, direcao2())).concessoes.find((x) => x.id === sol1.concessaoId)!;
  assert.deepEqual([aprovada.solicitante?.id, aprovada.aprovador?.id], [P.direcao, P.direcao2]);

  // Solicitante não pode alterar para Ativo, mas pode revogar (preservando aprovado_por).
  await assert.rejects(
    novaVersaoConcessao(db.app, direcao(), {
      concessaoId: sol1.concessaoId,
      chaveOperacao: randomUUID(),
      versaoEsperada: 2,
      papel: "Apoio autorizado",
      escopo: ESCOPO_SOL,
      justificativa: "Tentativa de manter ativa",
      inicio: "2026-01-01",
      fim: "2099-12-31",
      situacao: "Ativo",
    }),
    { codigo: "E-PERM" },
  );
  await novaVersaoConcessao(db.app, direcao(), {
    concessaoId: sol1.concessaoId,
    chaveOperacao: randomUUID(),
    versaoEsperada: 2,
    papel: "Apoio autorizado",
    escopo: ESCOPO_SOL,
    justificativa: "Revogação pelo solicitante (fictícia)",
    inicio: "2026-01-01",
    fim: "2099-12-31",
    situacao: "Revogado",
  });
  assert.equal(await possuiConcessaoVigente(db.app, P.titular, ESCOPO_SOL), false);

  // Coordenação solicita segunda concessão; Direção recusa -> Recusada, sem autorizar e sem nova versão.
  const ESCOPO_REC = "escopo:teste-recusa";
  const sol2 = await solicitarConcessao(db.app, coordA(), {
    beneficiarioId: P.outro,
    papel: "Professor substituto",
    escopo: ESCOPO_REC,
    justificativa: "Pedido da Coordenação (fictício)",
    inicio: "2026-01-01",
    fim: "2099-12-31",
    chaveOperacao: randomUUID(),
  });
  const rec = await decidirConcessao(db.app, direcao(), {
    concessaoId: sol2.concessaoId,
    chaveOperacao: randomUUID(),
    versaoEsperada: 1,
    decisao: "recusar",
    justificativa: "Justificativa C2 da recusa (segredo)",
  });
  assert.deepEqual([rec.versao, rec.situacao], [2, "Recusada"]);
  assert.equal(await possuiConcessaoVigente(db.app, P.outro, ESCOPO_REC), false);
  await assert.rejects(
    novaVersaoConcessao(db.app, direcao2(), {
      concessaoId: sol2.concessaoId,
      chaveOperacao: randomUUID(),
      versaoEsperada: 2,
      papel: "Professor substituto",
      escopo: ESCOPO_REC,
      justificativa: "Reabrir recusada",
      inicio: "2026-01-01",
      fim: "2099-12-31",
      situacao: "Ativo",
    }),
    { codigo: "E-VAL" },
  );

  // Coordenação consulta suas solicitações sem receber a justificativa C2 da Direção.
  const minhas = await listarMinhasSolicitacoes(db.app, coordA());
  assert.ok(minhas.some((x) => x.id === sol2.concessaoId && x.situacao === "Recusada"));
  assert.ok(!JSON.stringify(minhas).includes("Justificativa C2 da recusa"));

  // CT-15: diretora impedida não aprova solicitação pendente.
  const sol3 = await solicitarConcessao(db.app, coordA(), {
    beneficiarioId: P.outro,
    papel: "Professor",
    escopo: "escopo:teste-impedimento",
    justificativa: "Pedido com impedimento",
    inicio: "2026-01-01",
    fim: "2099-12-31",
    chaveOperacao: randomUUID(),
  });
  const sit3 = await situacaoDaConcessao(db.admin, sol3.concessaoId);
  await db.admin.query(
    `INSERT INTO impedimento (situacao_id, profissional_id, registrado_por, motivo) VALUES ($1, $2, $2, 'Motivo fictício')`,
    [sit3, P.direcao],
  );
  await assert.rejects(
    decidirConcessao(db.app, direcao(), {
      concessaoId: sol3.concessaoId,
      chaveOperacao: randomUUID(),
      versaoEsperada: 1,
      decisao: "aprovar",
      justificativa: "Impedida tentando aprovar",
    }),
    { message: "Há impedimento registrado para esta decisão." },
  );

  // Banco de dados também bloqueia solicitante_id = aprovado_por.
  await assert.rejects(
    db.admin.query(
      `INSERT INTO concessao_extraordinaria (raiz_id, beneficiario_id, decidido_por, solicitante_id, aprovado_por,
                                             escopo, justificativa, inicio, fim, papel, situacao)
       VALUES (gen_random_uuid(), $1, $2, $2, $2, 'x', 'y', '2026-01-01', '2099-12-31', 'Professor', 'Ativo')`,
      [P.outro, P.direcao],
    ),
    /segregacao/,
  );
});
