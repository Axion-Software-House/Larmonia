// F1.2 · Estrutura de dados do escopo por núcleo (diretriz de 23/11/2026).
// Prepara a política da F1.4; ainda não é autorização (sem sessão).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import {
  nucleosVigentes,
  jornadaNoEscopoDoCoordenador,
} from "../../src/server/servicos/escopo-nucleos.ts";

let db: BancoTeste;
before(async () => {
  db = await criarBancoTeste();
});
after(async () => {
  await db?.encerrar();
});

const atribuir = (
  prof: string,
  nucleo: string,
  inicio: string,
  fim: string | null = null,
) =>
  db.app.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio, fim) VALUES ($1, $2, $3, $4::date, $5::date) RETURNING id`,
    [prof, nucleo, db.profissionais.direcao, inicio, fim],
  );

test("Coordenador com dois núcleos (KIDS e Base Musical) acompanha só as Jornadas desses núcleos", async () => {
  const c = db.profissionais.coordenacao;
  await atribuir(c, "kids", "2026-02-01");
  await atribuir(c, "base-musical", "2026-02-01");
  assert.deepEqual(await nucleosVigentes(db.app, c, "2026-09-14"), [
    "base-musical",
    "kids",
  ]);
  assert.equal(
    await jornadaNoEscopoDoCoordenador(
      db.app,
      c,
      (await jornadaPorRef(db, "lia-t")).id,
      "2026-09-14",
    ),
    true,
  );
  assert.equal(
    await jornadaNoEscopoDoCoordenador(
      db.app,
      c,
      (await jornadaPorRef(db, "davi-v")).id,
      "2026-09-14",
    ),
    true,
  );
  assert.equal(
    await jornadaNoEscopoDoCoordenador(
      db.app,
      c,
      (await jornadaPorRef(db, "helena-v")).id,
      "2026-09-14",
    ),
    false,
    "Formação Musical 7+ fora do escopo",
  );
});

test("Coordenador com os três núcleos; uma única conta, sem conta por núcleo", async () => {
  const c = (
    await db.app.query<{ id: string }>(
      `INSERT INTO profissional (nome_exibicao) VALUES ('Coordenação Fictícia B') RETURNING id`,
    )
  ).rows[0].id;
  for (const n of ["kids", "base-musical", "formacao-musical-7"])
    await atribuir(c, n, "2026-02-01");
  assert.equal((await nucleosVigentes(db.app, c, "2026-09-14")).length, 3);
});

test("Vigência e histórico: atribuição encerrada deixa de valer, continua registrada e não muda mais", async () => {
  const c = (
    await db.app.query<{ id: string }>(
      `INSERT INTO profissional (nome_exibicao) VALUES ('Coordenação Fictícia C') RETURNING id`,
    )
  ).rows[0].id;
  const a = (await atribuir(c, "formacao-musical-7", "2026-02-01")).rows[0].id;
  await db.app.query(
    `UPDATE atribuicao_nucleo SET fim = DATE '2026-06-30' WHERE id = $1`,
    [a],
  );
  assert.deepEqual(await nucleosVigentes(db.app, c, "2026-05-01"), [
    "formacao-musical-7",
  ]);
  assert.deepEqual(await nucleosVigentes(db.app, c, "2026-09-14"), []);
  await assert.rejects(
    db.app.query(
      `UPDATE atribuicao_nucleo SET fim = DATE '2026-12-31' WHERE id = $1`,
      [a],
    ),
    /histórico/,
  );
  await assert.rejects(
    db.app.query(`DELETE FROM atribuicao_nucleo WHERE id = $1`, [a]),
    /permission denied|permissão negada/,
  );
  assert.equal(
    (
      await db.app.query(
        `SELECT count(*)::int AS n FROM atribuicao_nucleo WHERE profissional_id = $1`,
        [c],
      )
    ).rows[0].n,
    1,
  );
});

test("Atribuição exige decisor diferente do atribuído (autoatribuição recusada) e núcleo existente", async () => {
  const c = db.profissionais.coordenacao;
  await assert.rejects(
    db.app.query(
      `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio) VALUES ($1, 'kids', $1, DATE '2026-02-01')`,
      [c],
    ),
    /autoatribuicao_check/,
  );
  await assert.rejects(
    atribuir(c, "singular", "2026-02-01"),
    /atribuicao_nucleo_nucleo_id_fkey/,
    "Singular não é núcleo de formação",
  );
  await assert.rejects(
    atribuir(c, "kids", "2026-03-01"),
    /atribuicao_nucleo_aberta_key/,
    "sem duplicar atribuição aberta",
  );
});
