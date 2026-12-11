/**
 * F2 · C-02 e C-03 ligadas ao servidor. Conversões puras do domínio e
 * conferências de código, sem navegador nem banco (o servidor está coberto em
 * tests/fase1/coordenacao-apoio.test.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  itemFilaComoSupport,
  pedidoCoordenacaoComoSupport,
  type ItemFilaServidor,
  type PedidoCoordenacaoServidor,
} from "../src/domain/coordenacao-servidor.ts";
import { actor } from "../src/domain/support.ts";
import { queueStatus, queueStatusLabel } from "../src/domain/support-queue.ts";

const item = (x: Partial<ItemFilaServidor> = {}): ItemFilaServidor => ({
  id: "p1",
  jornadaId: "j1",
  pessoaNome: "Helena",
  descricao: "Violino",
  nucleoId: "base-musical",
  nucleoNome: "Base Musical",
  assunto: "Leitura rítmica",
  prioridadeProfessor: "Preciso de orientação",
  prioridadeCoordenacao: null,
  situacao: "Aguardando orientação",
  responsavel: null,
  docente: "Prof(a) Marina Alves",
  ator: "Ação da coordenação",
  fila: "Disponível na fila",
  responsavelPrincipal: null,
  novidade: "Novo pedido",
  prazo: null,
  criadoEm: "2026-12-01T12:00:00.000Z",
  encaminhamento: null,
  podeAssumir: true,
  historicoEsperado: 1,
  ...x,
});

test("C-02 · o ator calculado no servidor é o mesmo que a tela obtém pelo domínio", () => {
  for (const [situacao, ator] of [
    ["Aguardando orientação", "Ação da coordenação"],
    ["Orientação disponível", "Aguardando professor"],
    ["Precisa de complemento", "Aguardando professor"],
    ["Em acompanhamento", "Ação da coordenação"],
    ["Concluído", "Encerrados"],
    ["Cancelado", "Encerrados"],
  ] as const)
    assert.equal(actor(itemFilaComoSupport(item({ situacao, ator }))), ator, situacao);
  // Retorno do professor com a situação anterior: quem age vem do servidor.
  assert.equal(
    actor(itemFilaComoSupport(item({ situacao: "Orientação disponível", ator: "Ação da coordenação" }))),
    "Ação da coordenação",
  );
});

test("C-02 · responsável principal, pendente de atribuição e campos opcionais", () => {
  const livre = itemFilaComoSupport(item());
  assert.equal(queueStatus(livre), "Disponível na fila");
  assert.equal("coordPriority" in livre || "responsible" in livre || "deadline" in livre, false);
  const conduzida = itemFilaComoSupport(
    item({ fila: "Em condução", responsavelPrincipal: { id: "c1", nome: "Coordenação A" }, prazo: "2026-12-20" }),
  );
  assert.equal(queueStatusLabel(conduzida), "Em condução · Coordenação A");
  assert.equal(conduzida.deadline, "2026-12-20");
  const pendente = itemFilaComoSupport(item({ fila: "Pendente de atribuição institucional" }));
  assert.equal(queueStatus(pendente), "Pendente de atribuição institucional");
  assert.deepEqual(
    [livre.pessoaNome, livre.descricao, livre.docente, livre.novidade, livre.podeAssumir],
    ["Helena", "Violino", "Prof(a) Marina Alves", "Novo pedido", true],
  );
});

test("C-03 · o histórico do servidor é o log do domínio, com o tamanho esperado", () => {
  const p: PedidoCoordenacaoServidor = {
    ...item({ historicoEsperado: 2 }),
    contexto: "Contexto",
    estrategias: ["Estratégia"],
    destinosTransferencia: [{ id: "c2", nome: "Coordenação B" }],
    avaliarNaReabertura: [],
    registro: [
      { id: "e1", kind: "request", text: "Pedido", author: "Prof(a) Marina Alves", at: "2026-12-01T12:00:00.000Z" },
      { id: "e2", kind: "decision-record", internal: true, text: "Justificativa", author: "Coordenação A", at: "2026-12-02T12:00:00.000Z" },
    ],
    encaminhamentos: [],
    souResponsavel: false,
    podeReatribuir: false,
  };
  const r = pedidoCoordenacaoComoSupport(p);
  assert.equal(r.log.length, r.historicoEsperado);
  assert.equal(r.context, "Contexto");
  assert.deepEqual(r.strategies, ["Estratégia"]);
  assert.equal(r.log[1].internal, true, "a Coordenação recebe as entradas internas (C1)");
});

test("C-02 e C-03 · sem estado de demonstração nem carimbo de data no navegador", () => {
  for (const f of [
    "src/features/coordenacao/overview.tsx",
    "src/features/coordenacao/support-detail.tsx",
    "src/features/coordenacao/queue-card.tsx",
    "src/features/coordenacao/forwarding-card.tsx",
  ]) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/state\.supports|state\.forwardings|update\(/.test(src), f + " não lê nem grava o estado");
    assert.ok(!/new Date\(\)/.test(src), f + " não carimba data");
  }
});

test("C-06, C-07 e C-10 · sem estado de demonstração nem carimbo de data no navegador", () => {
  for (const f of [
    "src/features/coordenacao/reports-view.tsx",
    "src/features/coordenacao/inconsistencies-view.tsx",
    "src/features/coordenacao/cycles-view.tsx",
    "src/features/coordenacao/mural-management.tsx",
  ]) {
    const src = readFileSync(f, "utf8");
    assert.ok(
      !/state\.professor\.reports|state\.inconsistencies|state\.coordination\.cycles|update\(/.test(src),
      f + " não lê nem grava o estado",
    );
    assert.ok(!/new Date\(\)/.test(src), f + " não carimba data");
  }
});

test("C-08, C-09, C-11, C-12 e C-13 · sem usePortal nem data local no navegador", () => {
  for (const f of [
    "src/features/coordenacao/levelings-view.tsx",
    "src/features/coordenacao/misa-reading.tsx",
    "src/features/coordenacao/experiences-view.tsx",
    "src/features/professor/experiences.tsx",
    "src/features/coordenacao/singular-view.tsx",
    "src/features/coordenacao/recital-view.tsx",
    "src/features/coordenacao/offers.tsx",
    "src/features/coordenacao/encounters-view.tsx",
  ]) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/\busePortal\b/.test(src), f + " não usa usePortal");
    assert.ok(!/new Date\(|Date\.now\(/.test(src), f + " não carimba data local");
  }
});

test("C-01, C-04, C-05 e C-14 · sem usePortal nem data local no navegador", () => {
  for (const f of [
    "src/features/coordenacao/home-view.tsx",
    "src/features/coordenacao/teachers-view.tsx",
    "src/features/coordenacao/students-view.tsx",
    "src/features/coordenacao/journey-full-view.tsx",
    "src/features/coordenacao/transitions-view.tsx",
    "src/features/coordenacao/directory.tsx",
  ]) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/\busePortal\b/.test(src), f + " não usa usePortal");
    assert.ok(!/new Date\(|Date\.now\(/.test(src), f + " não carimba data local");
  }
});
