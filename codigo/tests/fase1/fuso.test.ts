// Fuso do banco: entre 21h e 24h de Fortaleza o dia do banco (UTC) já é o
// seguinte. A sessão da aplicação deve usar America/Fortaleza.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import { opcoesPool, transacao } from "../../src/server/db/conexao.ts";

let db: BancoTeste;
before(async () => { db = await criarBancoTeste(); });
after(async () => { await db?.encerrar(); });

// 2026-12-20 01:30 UTC = 2026-12-19 22:30 em Fortaleza.
const INSTANTE = "2026-12-20 01:30:00+00";

test("pool da aplicação: o dia da sessão é o de Fortaleza às 22h30", async () => {
  const r = await db.app.query<{ d: string; t: string }>(
    `SELECT ($1::timestamptz)::date::text AS d, current_setting('TimeZone') AS t`, [INSTANTE]);
  assert.equal(r.rows[0].t, "America/Fortaleza");
  assert.equal(r.rows[0].d, "2026-12-19");
});

test("pool sem a opção (UTC) discorda do dia: o teste acima reprova sem a correção", async () => {
  const cru = new pg.Pool({ connectionString: db.urlApp, max: 1 });
  try {
    const r = await cru.query<{ d: string }>(`SELECT ($1::timestamptz)::date::text AS d`, [INSTANTE]);
    assert.equal(r.rows[0].d, "2026-12-20");
  } finally { await cru.end(); }
});

test("transacao() fixa o fuso mesmo em pool sem a opção (pooler)", async () => {
  const cru = new pg.Pool({ connectionString: db.urlApp, max: 1 });
  try {
    const d = await transacao(cru, async (tx) =>
      (await tx.query<{ d: string }>(`SELECT ($1::timestamptz)::date::text AS d`, [INSTANTE])).rows[0].d);
    assert.equal(d, "2026-12-19");
  } finally { await cru.end(); }
});

test("opcoesPool não envia 'options' ao pooler em modo transação", () => {
  assert.equal(opcoesPool("postgresql://u:p@aws-0.pooler.supabase.com:6543/postgres").options, undefined);
  assert.equal(opcoesPool("postgresql://u:p@localhost:54329/db").options, "-c timezone=America/Fortaleza");
});

test("larmonia_hoje() devolve o dia de Fortaleza em pool SEM a opção (vale atrás do pooler)", async () => {
  const cru = new pg.Pool({ connectionString: db.urlApp, max: 1 });
  try {
    const r = await cru.query<{ h: string; ref: string }>(
      `SELECT larmonia_hoje()::text AS h, (now() AT TIME ZONE 'America/Fortaleza')::date::text AS ref`);
    assert.equal(r.rows[0].h, r.rows[0].ref);
    // Instante fixo: a mesma expressão da função às 22h30 de Fortaleza.
    const f = await cru.query<{ d: string }>(
      `SELECT ($1::timestamptz AT TIME ZONE 'America/Fortaleza')::date::text AS d`, [INSTANTE]);
    assert.equal(f.rows[0].d, "2026-12-19");
  } finally { await cru.end(); }
});

test("padrão das colunas 'data' usa larmonia_hoje()", async () => {
  const r = await db.app.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM information_schema.columns
      WHERE column_name = 'data' AND column_default LIKE '%larmonia_hoje%'`);
  assert.equal(r.rows[0].n, "4");
});
