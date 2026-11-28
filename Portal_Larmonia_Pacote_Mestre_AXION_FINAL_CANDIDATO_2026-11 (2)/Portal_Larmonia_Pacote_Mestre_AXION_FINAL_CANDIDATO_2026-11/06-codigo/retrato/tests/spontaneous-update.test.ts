/**
 * B2.6.1 · DB26-03 · atualizações espontâneas (`returnKind`) e pergunta sobre
 * a orientação dispensada. Domínio, sem navegador. Numeração: autorização
 * complementar B2.6.1, seção 13 (DB26-03, 25 a 30).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SPONTANEOUS_UPDATE,
  actor,
  createSupport,
  decide,
  reply,
  type DecisionInput,
} from "../src/domain/support.ts";
import { SPONTANEOUS_LABEL, actOf } from "../src/domain/act-nature.ts";
import type { LogEntry, PortalState, Support } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const COORD = "Ana Lima · Coordenação";
const at = (n: number) => `2026-11-${String(10 + n).padStart(2, "0")}T12:00:00.000Z`;
const sup = (s: PortalState) => s.supports.find((r) => r.id === "p1")!;
const last = (s: PortalState) => sup(s).log.at(-1)!;
const len = (s: PortalState) => sup(s).log.length;
const inp = (s: PortalState, o: Partial<DecisionInput> = {}) =>
  ({ action: "Orientar o professor", internal: false, text: "Registro", owner: "Ana Lima", priority: "Alta", deadline: "2026-11-30", expectedLogLength: len(s), ...o }) as DecisionInput;
const base = () =>
  createSupport(seed(), { person: "helena-v", kind: "Condução da aula", context: "c", strategies: ["x"], priority: "Preciso de orientação" }, "p1", at(0));
/** Pedido com orientação já respondida: sem pendência, com a Coordenação. */
function answered() {
  let s = decide(base(), "p1", inp(base(), { purpose: "reply" }), at(1), COORD, "coordenacao");
  const o = last(s);
  s = reply(s, "p1", "Apliquei", "Ajudou", at(2), len(s), o.id);
  return { s, o };
}

test("25 e 29 · atualização espontânea: returnKind gravado, sem pergunta sobre a orientação", () => {
  const { s } = answered();
  assert.equal(actor(sup(s)), "Ação da coordenação");
  const a = reply(s, "p1", "Novidade da semana", "", at(3), len(s), undefined, "atualizacao");
  const e = last(a);
  assert.equal(e.returnKind, "atualizacao");
  assert.equal("inReplyTo" in e, false);
  assert.equal("replyTo" in e, false, "nenhum destinatário inventado");
  assert.equal(e.outcome, "");
  assert.equal(e.text, "Atualização · Novidade da semana");
  assert.equal(e.author, "Prof(a) Marina Alves");
  assert.equal(actOf(sup(a), e).act, SPONTANEOUS_LABEL);
  assert.equal(actOf(sup(a), e).competence, "Professor · retorno ao pedido");
  assert.equal(sup(a).state, "Em acompanhamento");
  assert.throws(() => reply(s, "p1", " ", "", at(3), len(s), undefined, "atualizacao"));
});

test("26 e 30 · resposta vinculada: sem returnKind; validações preservadas", () => {
  let s = decide(base(), "p1", inp(base(), { purpose: "reply" }), at(1), COORD, "coordenacao");
  const o = last(s);
  assert.throws(() => reply(s, "p1", "x", "", at(2), len(s), o.id), "pergunta da orientação continua exigida");
  assert.throws(() => reply(s, "p1", "x", "Ajudou", at(2), len(s), o.id, "atualizacao"), (e: Error) => e.message === SPONTANEOUS_UPDATE);
  assert.throws(() => reply(s, "p1", "x", "Ajudou", at(2), len(s), undefined, "atualizacao"), (e: Error) => e.message === SPONTANEOUS_UPDATE, "com pendência não é espontânea");
  s = reply(s, "p1", "Apliquei", "Ajudou", at(2), len(s), o.id);
  assert.equal("returnKind" in last(s), false);
  assert.equal(actOf(sup(s), last(s)).act, "Resposta à orientação");
});

test("27 · complemento vinculado: sem classificação espontânea", () => {
  let s = decide(base(), "p1", inp(base(), { action: "Solicitar complemento", text: "C", requestReply: true }), at(1), COORD, "coordenacao");
  const c = last(s);
  s = reply(s, "p1", "Trecho", "", at(2), len(s), c.id);
  assert.equal("returnKind" in last(s), false);
  assert.equal(actOf(sup(s), last(s)).act, "Envio de complemento");
});

test("28 e 34 · retorno histórico e retorno novo sem identificação: rótulo neutro, nada inferido", () => {
  const { s } = answered();
  const plain = reply(s, "p1", "Sem modo", "Ajudou", at(3), len(s));
  assert.equal("returnKind" in last(plain), false, "sem a indicação explícita, nada é gravado");
  assert.equal(actOf(sup(plain), last(plain)).act, "Retorno do professor");
  const old: LogEntry = { text: "Retorno antigo", at: at(1), author: "Prof(a) Marina Alves", kind: "teacher-return" };
  const h = { ...sup(s), log: [old] } as Support;
  assert.equal(actOf(h, old).act, "Retorno do professor");
});

test("valor desconhecido de returnKind é recusado; sessão do professor e evento coerentes", () => {
  const { s } = answered();
  assert.throws(() => reply(s, "p1", "x", "", at(3), len(s), undefined, "outro" as never), (e: Error) => e.message === SPONTANEOUS_UPDATE);
  const a = reply(s, "p1", "Novidade", "", at(3), len(s), undefined, "atualizacao");
  assert.equal(a.events.at(-1)!.text, "Atualização");
});
