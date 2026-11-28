/**
 * B2.6.1 · DB26-02 · responsabilidade nos encaminhamentos (alternativa A
 * ratificada). Nada muda no comportamento: estes testes documentam que a
 * competência da Direção, a confirmação pela Coordenação e os estados do
 * encaminhamento seguem a DEC-03 e a DI-02. Numeração: autorização
 * complementar B2.6.1, seção 13 (DB26-02, 21 a 24).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSupport } from "../src/domain/support.ts";
import {
  FORWARDING_STATES,
  actOnForwarding,
  allowedActions,
  applyDecision,
  forwardingCurrent,
  forwardingStatus,
  forwardings,
  pendingWithCoordination,
} from "../src/domain/forwarding.ts";
import { forwardingActOf } from "../src/domain/act-nature.ts";
import type { PortalState } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;
const DIR = "Priscilla · Direção (demonstração)";
const COORD = "Ana Lima · Coordenação";
const at = (n: number) => `2026-11-${String(10 + n).padStart(2, "0")}T12:00:00.000Z`;
const sent = (responsible: string) =>
  applyDecision(
    createSupport(seed(), { person: "helena-v", kind: "K", context: "c", strategies: ["x"], priority: "Preciso de orientação" }, "p1", at(0)),
    { supportId: "p1", person: "helena-v", decisionKey: "decision:p1", decisionVersion: 1, request: "Providência", responsible, due: "2026-11-30", at: at(1), author: DIR },
  );

test("21 · competência da Direção preservada: envio é ato próprio; execução, da Coordenação", () => {
  const s = sent("Coordenação");
  const f = forwardings(s)[0];
  const env = forwardingActOf(f.events[0]);
  assert.deepEqual([env.act, env.competence, env.origin], ["Encaminhamento institucional", "Direção · competência própria", "Direção"]);
  assert.deepEqual(allowedActions(f, "direcao"), [], "a Direção acompanha o encaminhamento enviado");
});

test("22 · confirmação pela Coordenação, qualquer que seja o responsável registrado", () => {
  for (const responsible of ["Coordenação", "Direção", "Ana Lima"]) {
    const s = sent(responsible);
    const f = forwardings(s)[0];
    assert.equal(forwardingCurrent(f).responsible, responsible, "valor registrado preservado, sem efeito no fluxo");
    assert.throws(() => actOnForwarding(s, f.id, "recebimento", { at: at(2), author: DIR, origin: "direcao", expectedEvents: 1 }));
    const r = actOnForwarding(s, f.id, "recebimento", { at: at(2), author: COORD, origin: "coordenacao", expectedEvents: 1 });
    assert.equal(forwardingStatus(forwardings(r)[0]), "Recebido");
    assert.equal(forwardingActOf(forwardings(r)[0].events[1]).competence, "Coordenação");
  }
});

test("23 · texto de ajuda aprovado no campo da D-02", () => {
  const src = readFileSync("src/features/institutional/direction-sensitive.tsx", "utf8");
  assert.ok(src.includes("Informe o responsável pelo acompanhamento desta providência na Coordenação. A atuação direta da Direção ocorre pelos fluxos institucionais próprios."));
});

test("24 · estados do encaminhamento inalterados e continuidade com a Coordenação", () => {
  assert.deepEqual([...FORWARDING_STATES], ["Enviado", "Recebido", "Em andamento", "Concluído", "Devolvido à Direção"]);
  const s = sent("Direção");
  const f = forwardings(s)[0];
  assert.equal(pendingWithCoordination(f), true);
  assert.deepEqual(allowedActions(f, "coordenacao"), ["recebimento"]);
});
