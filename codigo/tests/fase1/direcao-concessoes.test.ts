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
  listarConcessoes,
  listarProfissionaisDaConcessao,
  novaVersaoConcessao,
  situacaoDaConcessao,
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
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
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
