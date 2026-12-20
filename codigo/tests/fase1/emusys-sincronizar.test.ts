// BC-D-01 · Sincronização disparada pelo Portal. SOMENTE simulador sintético.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import { criarSimulador, TOKEN_SINTETICO } from "../fixtures/emusys-simulador.ts";
import { criarConectorEmusys } from "../../src/server/servicos/emusys/cliente.ts";
import { sincronizarAgora, estadoSincronizacao, validarOrigem } from "../../src/server/servicos/emusys/sincronizar-manual.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";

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
