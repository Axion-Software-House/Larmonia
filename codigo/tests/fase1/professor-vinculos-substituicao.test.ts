// P-02 · vínculos encerrados por troca definitiva (guia funcional P-02;
// CFF-01.1, item 4) e P-10 · período e observação da substituição (C-14)
// entregues ao substituto. Banco descartável e dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { listarVinculosEncerrados } from "../../src/server/servicos/professor/vinculos-encerrados.ts";
import { lerRegistroAula } from "../../src/server/servicos/professor/registro-aula.ts";

let db: BancoTeste;
let P: Record<string, string>;
let HELENA = "";
let DE_OUTRO = "";

const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"] = ["professor"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const dia = async (d: number) =>
  (await db.admin.query<{ d: string }>(`SELECT (current_date + $1::int)::text AS d`, [d])).rows[0].d;
const codigo = (c: string) => (e: unknown) => (e as { codigo?: string }).codigo === c;

before(async () => {
  db = await criarBancoTeste();
  P = db.profissionais;
  HELENA = (await jornadaPorRef(db, "helena-v")).id;
  DE_OUTRO = (
    await db.admin.query<{ jornada_id: string }>(
      `SELECT jornada_id FROM periodo_titularidade WHERE profissional_id = $1 AND jornada_id <> $2 LIMIT 1`,
      [P.outro, HELENA],
    )
  ).rows[0].jornada_id;
});

after(async () => {
  await db?.encerrar();
});

test("P-02 · troca definitiva: a Jornada sai da carteira e aparece só nos vínculos encerrados do antigo titular", async () => {
  assert.deepEqual(await listarVinculosEncerrados(db.app, sessao(P.titular)), [], "sem troca, nada encerrado");
  // Troca definitiva (C-14): o período do titular termina ontem e outro começa hoje.
  const hoje = await dia(0);
  await db.admin.query(
    `UPDATE periodo_titularidade SET fim = current_date - 1
      WHERE jornada_id = $1 AND profissional_id = $2 AND tipo = 'titular' AND fim IS NULL`,
    [HELENA, P.titular],
  );
  await db.admin.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, registrado_por, motivo)
     VALUES ($1, $2, 'titular', current_date, $3, 'Troca definitiva fictícia')`,
    [HELENA, P.outro, P.coordenacao],
  );
  const lista = await listarVinculosEncerrados(db.app, sessao(P.titular));
  const v = lista.find((x) => x.jornadaId === HELENA);
  assert.ok(v, "vínculo encerrado listado");
  assert.equal(v.desde, hoje);
  assert.ok(v.novoTitular, "nome do novo titular");
  assert.ok(!("motivo" in v), "o motivo da troca não vai ao antigo titular");
  assert.ok(
    !(await listarVinculosEncerrados(db.app, sessao(P.outro))).some((x) => x.jornadaId === HELENA),
    "o novo titular não vê como encerrado",
  );
  await assert.rejects(listarVinculosEncerrados(db.app, sessao(P.coordenacao, ["coordenacao"])), codigo("E-PERM"));
});

test("P-10 · o substituto recebe o período e a observação da C-14; o titular não", async () => {
  const data = await dia(-1);
  await db.admin.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, registrado_por, motivo)
     VALUES ($1, $2, 'substituicao', $3::date, $3::date, $4, 'Retomar a escala de ré maior')`,
    [DE_OUTRO, P.titular, data, P.coordenacao],
  );
  const oc = (
    await db.app.query<{ id: string }>(
      `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao)
       VALUES ('portal', $1::date, '15:00', 'individual', 'Aula fictícia') RETURNING id`,
      [data],
    )
  ).rows[0].id;
  await db.app.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [oc, DE_OUTRO]);
  const l = await lerRegistroAula(db.app, sessao(P.titular), oc);
  assert.equal(l.meuPapel, "substituicao");
  assert.deepEqual(l.substituicao, { inicio: data, fim: data, motivo: "Retomar a escala de ré maior" });
  const t = await lerRegistroAula(db.app, sessao(P.outro), oc).catch((e) => e);
  assert.ok(t.codigo === "E-PERM" || t.substituicao === null, "o titular não recebe a substituição");
});
