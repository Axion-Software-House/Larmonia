/**
 * F2 · P-01, P-02 e P-18 ligadas ao servidor. Conversões puras do domínio e
 * conferências de código, sem navegador nem banco (o servidor está coberto em
 * tests/fase1/professor-pendencias.test.ts e professor-aula.test.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  atencaoDaAula,
  aulaComoOcorrencia,
  pendenciaComoAtencao,
  pessoasDasJornadas,
  semanaDe,
  registroComoLesson,
  planoComoRegistro,
  anteriorComoLesson,
  ocorrenciaLidaComoOcorrencia,
  type AulaServidor,
  type JornadaServidor,
  type LeituraRegistroServidor,
} from "../src/domain/professor-servidor.ts";
import { versions } from "../src/domain/records.ts";

const aula = (x: Partial<AulaServidor> = {}): AulaServidor => ({
  id: "o1",
  data: "2026-12-09",
  horaInicio: "14:00",
  horaFim: "14:50",
  tipo: "individual",
  descricao: "Helena · Violino",
  cancelada: false,
  participantes: [{ jornadaId: "j1", pessoaNome: "Helena" }],
  meuPapel: "titular",
  registro: null,
  planejada: false,
  ...x,
});

test("aula do servidor → Occurrence: situação pela data de referência do servidor", () => {
  const ref = "2026-12-09";
  assert.equal(aulaComoOcorrencia(aula(), ref).state, "Agendada");
  assert.equal(aulaComoOcorrencia(aula({ data: "2026-12-08" }), ref).state, "Realizada");
  assert.equal(aulaComoOcorrencia(aula({ registro: { versao: 1, meu: true } }), ref).state, "Realizada");
  assert.equal(aulaComoOcorrencia(aula({ cancelada: true, data: "2026-12-08" }), ref).state, "Cancelada");
  const o = aulaComoOcorrencia(aula({ tipo: "dupla", meuPapel: "substituicao", planejada: true }), ref);
  assert.equal(o.kind, "Dupla");
  assert.equal(o.substitute, true);
  assert.equal(o.planned, true);
  assert.deepEqual(o.members, ["j1"]);
  assert.equal(o.end, "14:50");
});

test("pendência do servidor → Attention e itens da aula (mesma regra de lessonAttention)", () => {
  const itens = [
    pendenciaComoAtencao({ id: "lesson-o1", titulo: "Registro de aula pendente", nota: "Helena · 08/12/2026", tela: "P-04", jornadaId: "j1", ocorrenciaId: "o1", pendente: true }),
    pendenciaComoAtencao({ id: "moment-j1", titulo: "Revisar Momento Atual", nota: "Helena", tela: "P-05", jornadaId: "j1", pendente: true }),
    pendenciaComoAtencao({ id: "lesson-o2", titulo: "Registro de aula pendente", nota: "Helena · 07/12/2026", tela: "P-04", jornadaId: "j1", ocorrenciaId: "o2", pendente: true }),
    pendenciaComoAtencao({ id: "moment-j2", titulo: "Revisar Momento Atual", nota: "Caio", tela: "P-05", jornadaId: "j2", pendente: true }),
  ];
  assert.deepEqual(itens[0], {
    id: "lesson-o1",
    title: "Registro de aula pendente",
    note: "Helena · 08/12/2026",
    screen: "P-04",
    person: "j1",
    occurrence: "o1",
    support: undefined,
    pending: true,
  });
  const o = aulaComoOcorrencia(aula(), "2026-12-09");
  assert.deepEqual(atencaoDaAula(itens, o).map((a) => a.id), ["lesson-o1", "moment-j1"]);
});

test("pessoas por Jornada: carteira completa e participantes de outras aulas", () => {
  const j: JornadaServidor = {
    id: "j1", versao: 1, pessoaId: "p1", pessoaNome: "Helena", nucleoId: "base-musical", nucleoNome: "Base Musical",
    descricao: "Violino", etapa: null, papel: "titular", momentoVersao: 0, proximaRevisao: null, revisaoPendente: true,
  };
  const m = pessoasDasJornadas([j], [aula({ participantes: [{ jornadaId: "j9", pessoaNome: "Davi" }] })]);
  assert.deepEqual(m.get("j1"), { id: "j1", name: "Helena", instrument: "Violino", nucleus: "Base Musical", etapa: null });
  assert.equal(m.get("j9")?.name, "Davi");
});

test("semana de segunda a sábado", () => {
  assert.deepEqual(semanaDe("2026-12-09"), { de: "2026-12-07", ate: "2026-12-12" });
  assert.deepEqual(semanaDe("2026-12-13"), { de: "2026-12-07", ate: "2026-12-12" });
});

const ocorrencia = {
  id: "o1",
  data: "2026-12-08",
  horaInicio: "14:00",
  horaFim: null,
  tipo: "dupla",
  descricao: "Dupla de Violino",
  cancelada: false,
  participantes: [
    { jornadaId: "j1", pessoaNome: "Helena", descricao: "Violino" },
    { jornadaId: "j2", pessoaNome: "Bruno", descricao: "Violino" },
  ],
};

test("P-04 · registro do servidor vira Lesson com versões encadeadas e Singular", () => {
  const v = (versao: number, trabalho: string): LeituraRegistroServidor["registro"] extends infer R
    ? NonNullable<R> extends { vigente: infer V } ? V : never
    : never => ({
    versao,
    foco: "Foco " + versao,
    trabalho,
    apoios: "",
    retomar: "Retomar " + versao,
    motivoCorrecao: versao > 1 ? "Corrigido" : null,
    registradoEm: "2026-12-08T15:00:00.000Z",
    participacoes: [
      { jornadaId: "j1", presenca: "presente", observacao: "", natureza: "atendimento_singular", nivelSuporte: 2, nivelSuporteRotulo: "Nível 2 — Adaptação pedagógica integrada" },
      { jornadaId: "j2", presenca: "ausente", observacao: "Faltou", natureza: "aula", nivelSuporte: null, nivelSuporteRotulo: "" },
    ],
  });
  const lesson = registroComoLesson(
    { id: "r1", autorId: "p1", autorNome: "Prof(a) Marina Alves", substituicao: false, versao: 2, vigente: v(2, "Novo"), historico: [v(1, "Antigo")] },
    ocorrencia,
  );
  assert.equal(lesson.version, 2);
  assert.equal(lesson.work, "Novo");
  assert.equal(lesson.author, "Prof(a) Marina Alves");
  assert.deepEqual(versions(lesson).map((x) => x.version), [2, 1]);
  assert.deepEqual(lesson.members[0], {
    id: "j1",
    presence: "Presente",
    note: "",
    nature: "Atendimento Singular",
    supportLevel: "Nível 2 — Adaptação pedagógica integrada",
  });
  assert.deepEqual(lesson.members[1], { id: "j2", presence: "Ausente", note: "Faltou" });
  assert.equal(anteriorComoLesson({ data: "2026-12-01", foco: "F", trabalho: "T", retomar: "R" }).next, "R");
  const o = ocorrenciaLidaComoOcorrencia(ocorrencia, { substituicao: true, registrada: false, dataReferencia: "2026-12-09" });
  assert.equal(o.kind, "Dupla");
  assert.equal(o.state, "Realizada");
  assert.equal(o.substitute, true);
  assert.deepEqual(o.members, ["j1", "j2"]);
});

test("P-19 · plano do servidor no formato dos campos oficiais, com histórico", () => {
  const x = (versao: number, objetivo: string) => ({
    versao, objetivo, atividades: "A", repertorio: "", observacoes: "", registradoEm: "2026-12-08T10:00:00.000Z",
  });
  const plano = planoComoRegistro(x(2, "Novo"), [x(1, "Antigo")], "Prof(a) Marina Alves");
  assert.equal(plano.objective, "Novo");
  assert.equal(plano.author, "Prof(a) Marina Alves");
  assert.deepEqual(versions(plano).map((y) => y.objective), ["Novo", "Antigo"]);
});

test("P-01, P-02 e P-18 leem do servidor, não do estado de demonstração", () => {
  for (const f of ["overview.tsx", "roster.tsx", "agenda-view.tsx"]) {
    const src = readFileSync("src/features/professor/" + f, "utf8");
    assert.ok(!/@\/data\/catalog/.test(src), f + " ainda lê o catálogo de demonstração");
    assert.ok(!/usePortal\(\)/.test(src), f + " ainda lê o estado da sessão do navegador");
    assert.ok(/from "\.\/servidor"/.test(src), f + " não usa a leitura do servidor");
  }
  const plan = readFileSync("src/features/professor/plan-view.tsx", "utf8");
  assert.ok(!/@\/data\/catalog/.test(plan) && /\/planejamento\//.test(plan), "P-19 ainda lê o catálogo");
  const records = readFileSync("src/features/professor/records.tsx", "utf8");
  const lesson = records.slice(records.indexOf("export function LessonRecord("), records.indexOf("function useMomentReview("));
  assert.ok(/\/registro\//.test(lesson) && !/usePortal\(\)/.test(lesson), "P-04/P-10 ainda gravam no navegador");
  const mural = readFileSync("src/components/organisms/mural.tsx", "utf8");
  assert.ok(/destinoSeguro/.test(mural), "destino do mural sem filtro de esquema");
});
