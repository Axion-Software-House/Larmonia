import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decide } from "../src/domain/support.ts";
import type { PortalState } from "../src/domain/models.ts";

const seed = () =>
  JSON.parse(readFileSync("src/data/legacy-v18.json", "utf8"))
    .integrated as PortalState;

test("C-11: encerrar a conversa do Singular não encerra o acompanhamento", () => {
  const s = seed();
  s.supports.push({
    id: "sg-1",
    person: "helena-v",
    members: ["helena-v"],
    kind: "Acompanhamento Singular",
    context: "Transições entre propostas",
    strategies: [],
    priority: "Preciso de orientação",
    state: "Em acompanhamento",
    log: [
      {
        text: "Plano de suporte",
        at: "2026-09-12T10:00:00Z",
        author: "Coordenação",
        kind: "orientation",
      },
    ],
  } as unknown as PortalState["supports"][number]);
  s.professor.singular["helena-v"] = {
    ...s.professor.singular["helena-v"],
    active: true,
    supportId: "sg-1",
  } as PortalState["professor"]["singular"][string];
  const next = decide(
    s,
    "sg-1",
    {
      internal: false,
      text: "Conversa concluída.",
      action: "Encerrar pedido",
      owner: "Coordenação Pedagógica",
      priority: "Regular",
      deadline: "",
      expectedLogLength: 1,
    },
    "2026-09-27T10:00:00Z",
  );
  assert.equal(next.supports.find((r) => r.id === "sg-1")?.state, "Concluído");
  assert.equal(next.professor.singular["helena-v"].active, true);
});

test("C-11: catálogo sem notas restritas genéricas", () => {
  const catalog = JSON.parse(
    readFileSync("src/data/screen-catalog.json", "utf8"),
  ) as { id: string; rules: string }[];
  const c11 = catalog.find((c) => c.id === "C-11")!;
  assert.ok(!/Notas restritas têm acesso próprio/.test(c11.rules));
  const source = readFileSync(
    "src/features/coordenacao/management.tsx",
    "utf8",
  );
  const singular = source.slice(source.indexOf("function SingularPlan"));
  assert.ok(
    !/nota interna|notas restritas|diário/i.test(
      singular.slice(0, singular.indexOf("function Transitions")),
    ),
  );
});

test("C-08 consome o mesmo registro da P-16 (sem estrutura paralela)", () => {
  const reading = readFileSync(
    "src/features/coordenacao/misa-reading.tsx",
    "utf8",
  );
  assert.match(reading, /useNivelamentoCoordenacao|observacoesMisa/);
  assert.doesNotMatch(reading, /patchApproved|update\(|RecordForm/);
});

test("C-03: justificativa institucional fica vinculada à decisão e fora do log público", async () => {
  const { createSupport, publicLog } = await import("../src/domain/support.ts");
  let s = createSupport(
    seed(),
    {
      person: "helena-v",
      kind: "Assunto C-03",
      context: "Contexto",
      strategies: ["Estratégia"],
      priority: "Preciso de orientação",
    },
    "c03",
    "2026-09-20T12:00:00Z",
  );
  s = decide(
    s,
    "c03",
    {
      internal: false,
      action: "Orientar o professor",
      text: "Orientação compartilhada",
      justification: "Motivo institucional",
      owner: "Ana Lima",
      priority: "Regular",
      deadline: "2026-10-01",
      expectedLogLength: 1,
    },
    "2026-09-20T13:00:00Z",
    "Ana Lima · Coordenação",
  );
  const r = s.supports.find((x) => x.id === "c03")!;
  const record = r.log.at(-1)!;
  assert.equal(record.kind, "decision-record");
  assert.equal(record.internal, true);
  assert.equal(record.author, "Ana Lima · Coordenação");
  assert.equal(record.decision, "Orientar o professor");
  assert.equal(publicLog(r).at(-1)?.text, "Orientação compartilhada");
  assert.ok(!JSON.stringify(publicLog(r)).includes("Motivo institucional"));
  // sem justificativa: nenhuma entrada restrita vazia
  const t = decide(
    s,
    "c03",
    {
      internal: false,
      action: "Solicitar complemento",
      text: "Complemento",
      owner: "Ana Lima",
      priority: "Regular",
      deadline: "2026-10-02",
      expectedLogLength: r.log.length,
    },
    "2026-09-20T14:00:00Z",
  );
  assert.equal(
    t.supports.find((x) => x.id === "c03")!.log.length,
    r.log.length + 1,
  );
});

test("C-03: interface sem nota interna genérica; C-05 usa a mesma observação da C-08", () => {
  const ui = readFileSync(
    "src/features/coordenacao/support-detail.tsx",
    "utf8",
  );
  assert.doesNotMatch(ui, /Nota interna|Nota restrita|Tipo de registro/);
  assert.doesNotMatch(ui, /internal: true/);
  const history = readFileSync(
    "src/components/organisms/journey-history.tsx",
    "utf8",
  );
  const reading = readFileSync(
    "src/features/coordenacao/misa-reading.tsx",
    "utf8",
  );
  assert.match(history, /from "@\/features\/coordenacao\/misa-observation"/);
  assert.match(reading, /from "\.\/misa-observation"/);
});

test("C-01: exceptionStatus aceita a data de referência sem mudar o padrão", async () => {
  const { exceptionStatus, exceptionSignature } = await import(
    "../src/domain/closure.ts"
  );
  const c: Record<string, unknown> = {
    state: "Não aplicável",
    reason: "Revisão prevista",
    duration: "Temporária",
    review: "2026-10-01",
  };
  c.validation = { state: "Validado", signature: exceptionSignature(c) };
  // Referência do portal (14/09/2026): revisão ainda no prazo.
  assert.equal(exceptionStatus(c, "2026-09-14"), "Validado");
  // No próprio dia da revisão: ainda não vencida (regra existente: "<").
  assert.equal(exceptionStatus(c, "2026-10-01"), "Validado");
  // Depois da revisão: vencida.
  assert.equal(exceptionStatus(c, "2026-10-02"), "Revisão vencida");
  // Sem referência: a data de referência do Portal (fonte única, AUD-05),
  // a mesma em P-01, P-08, P-11, C-01 e C-08; nunca a data do navegador.
  assert.equal(exceptionStatus(c), "Validado");
  assert.equal(exceptionStatus(c), exceptionStatus(c, "2026-09-14"));
});

test("C-01: uma única referência temporal (sem data do navegador)", () => {
  const src = readFileSync("src/features/coordenacao/home-view.tsx", "utf8");
  assert.doesNotMatch(src, /new Date\(\)|Date\.now\(\)/);
  assert.match(src, /useVisaoCoordenacao|exceptionStatus\(obj\(c\), today\)/);
});

import { test as testeRef } from "node:test";
import assertRef from "node:assert/strict";
import * as recordsRef from "../src/domain/records.ts";

testeRef("BC-X-04: data e semestre seguem a data do servidor; sem ela, a demonstração", () => {
  assertRef.equal(recordsRef.semesterLabel(recordsRef.today), "2º semestre · 2026");
  assertRef.equal(recordsRef.serverReferenceDate("2027-02-10"), "2027-02-10");
  assertRef.match(recordsRef.serverReferenceDate(""), /^\d{4}-\d{2}-\d{2}$/);
  assertRef.equal(recordsRef.semesterLabel("2027-02-10"), "1º semestre · 2027");
  recordsRef.setReferenceDate("2027-02-10");
  try {
    assertRef.equal(recordsRef.referenceDate(), "2027-02-10");
    assertRef.equal(recordsRef.today, "2027-02-10");
    assertRef.equal(recordsRef.semesterLabel(recordsRef.today), "1º semestre · 2027");
  } finally {
    recordsRef.setReferenceDate(recordsRef.DEMO_REFERENCE_DATE);
  }
});
