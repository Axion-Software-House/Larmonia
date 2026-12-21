// BC-D-01 · Sincronização disparada pelo Portal. SOMENTE simulador sintético.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import { criarSimulador, TOKEN_SINTETICO } from "../fixtures/emusys-simulador.ts";
import { criarConectorEmusys } from "../../src/server/servicos/emusys/cliente.ts";
import { sincronizarAgora, estadoSincronizacao, validarOrigem } from "../../src/server/servicos/emusys/sincronizar-manual.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import pg from "pg";
import { opcoesPool } from "../../src/server/db/conexao.ts";
import {
  CHAVE_TRAVA,
  VALIDADE_TRAVA_SEGUNDOS,
  comTrava,
  soltarTrava,
  tentarTrava,
} from "../../src/server/servicos/emusys/trava.ts";

let db: BancoTeste;
const sessao = (competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000000",
  profissionalId: "00000000-0000-0000-0000-000000000000",
  competencias,
  segundoFatorAtivo: true,
});
const conector = (porta?: Promise<void>) => {
  const c = criarConectorEmusys({
    transporte: criarSimulador({}).transporte,
    obterCredencial: () => TOKEN_SINTETICO,
    esperar: async () => {},
    tentativas429: 1,
    intervaloMinimoMs: 0,
  });
  if (!porta) return c;
  const lista = c.listarMatriculas.bind(c);
  return { ...c, listarMatriculas: async () => (await porta, lista()) };
};
const INATIVO = { NODE_ENV: "development" };
const ATIVO = { NODE_ENV: "production", LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO };

before(async () => {
  db = await criarBancoTeste();
});
after(async () => {
  await db?.encerrar();
});

test("permissão: Direção e Coordenação sincronizam; Professor recebe E-PERM", async () => {
  for (const c of ["direcao", "coordenacao"] as const) {
    const r = await sincronizarAgora(db.app, ATIVO, sessao([c]), "manual", conector());
    assert.equal(r.estado, "concluida");
  }
  await assert.rejects(
    sincronizarAgora(db.app, ATIVO, sessao(["professor"]), "manual", conector()),
    (e: { codigo?: string }) => e.codigo === "E-PERM",
  );
});

test("estado inativo: sem ativação responde inativa, sem erro", async () => {
  const r = await sincronizarAgora(db.app, INATIVO, sessao(["direcao"]), "manual");
  assert.deepEqual(r, { estado: "inativa" });
  assert.equal((await estadoSincronizacao(db.app, INATIVO)).ativa, false);
});

test("intervalo: automática recusa dentro de 15 min; manual força", async () => {
  await db.app.query(`DELETE FROM execucao_conector`).catch(() => undefined);
  const s = sessao(["direcao"]);
  assert.equal((await sincronizarAgora(db.app, ATIVO, s, "manual", conector())).estado, "concluida");
  assert.equal((await sincronizarAgora(db.app, ATIVO, s, "automatica", conector())).estado, "recente");
  assert.equal((await sincronizarAgora(db.app, ATIVO, s, "manual", conector())).estado, "concluida");
  const e = await estadoSincronizacao(db.app, ATIVO);
  assert.equal(e.ultima?.origem, "manual");
});

test("simultaneidade: a segunda chamada vê em_andamento, mesmo manual", async () => {
  let abrir!: () => void;
  const porta = new Promise<void>((r) => (abrir = r));
  const s = sessao(["coordenacao"]);
  const primeira = sincronizarAgora(db.app, ATIVO, s, "manual", conector(porta));
  await new Promise((r) => setTimeout(r, 300));
  const segunda = await sincronizarAgora(db.app, ATIVO, s, "manual", conector());
  assert.equal(segunda.estado, "em_andamento");
  abrir();
  assert.equal((await primeira).estado, "concluida");
});

test("validação: origem diferente de manual/automatica (inclusive ausente) é E-VAL", () => {
  assert.equal(validarOrigem("manual"), "manual");
  assert.equal(validarOrigem("automatica"), "automatica");
  for (const v of [undefined, null, "", "Manual", "agendada", 1])
    assert.throws(() => validarOrigem(v), (e: { codigo?: string }) => e.codigo === "E-VAL");
});

// Hotfix 0.6.2: produção usa LARMONIA_DB_POOL_MAX=1. A trava antiga reservava a
// única conexão e a sincronização esperava por ela mesma até a Vercel cortar.
test("pool de uma conexão (produção): sincroniza, recusa a simultânea e a trava não fica presa", { timeout: 60_000 }, async () => {
  const unico = new pg.Pool({ ...opcoesPool(db.urlApp), max: 1 });
  try {
    const s = sessao(["direcao"]);
    assert.equal((await sincronizarAgora(unico, ATIVO, s, "manual", conector())).estado, "concluida");
    const e = await estadoSincronizacao(unico, ATIVO);
    assert.equal(e.ultima?.origem, "manual");
    assert.equal(e.emAndamento, false);
    // Uma em curso (porta fechada): a segunda, pelo mesmo pool, vê em_andamento sem travar.
    let abrir!: () => void;
    const porta = new Promise<void>((r) => (abrir = r));
    const primeira = sincronizarAgora(unico, ATIVO, s, "manual", conector(porta));
    await new Promise((r) => setTimeout(r, 300));
    assert.equal((await sincronizarAgora(unico, ATIVO, s, "manual", conector())).estado, "em_andamento");
    abrir();
    assert.equal((await primeira).estado, "concluida");
    // Solta ao terminar: a próxima obtém a trava.
    const r = await comTrava(unico, async () => "ok");
    assert.deepEqual(r, { obtida: true, valor: "ok" });
  } finally {
    await unico.end();
  }
});

test("trava com prazo: vencida, outra execução obtém; a antiga não solta a nova", async () => {
  const antiga = await tentarTrava(db.app);
  assert.ok(antiga);
  assert.equal(await tentarTrava(db.app), null);
  // Simula uma função cortada pela Vercel: a trava passa do prazo sem ser solta.
  await db.admin.query(
    `UPDATE carimbo_conector SET em = now() - make_interval(secs => $1::int + 1) WHERE chave = $2`,
    [VALIDADE_TRAVA_SEGUNDOS, CHAVE_TRAVA],
  );
  const nova = await tentarTrava(db.app);
  assert.ok(nova);
  await soltarTrava(db.app, antiga!);
  assert.equal(await tentarTrava(db.app), null, "a ficha vencida não pode soltar a trava nova");
  await soltarTrava(db.app, nova!);
  const depois = await tentarTrava(db.app);
  assert.ok(depois);
  await soltarTrava(db.app, depois!);
});
