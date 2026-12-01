/**
 * Fase 0 · Consolidação das regras duplicadas (DV-04; D-PD-20, Etapas 2 e 5).
 *
 * Cada função é a definição única de uma regra que antes estava copiada em
 * mais de um componente. Os caminhos de interface continuam os mesmos; só a
 * regra passou a ter um ponto compartilhado. Comportamento preservado: cada
 * função reproduz exatamente o resultado das implementações anteriores
 * (verificado em tests/fase0/consolidacao.test.cjs antes e depois da troca).
 *
 * Não é camada de servidor: autoria e data continuam as do protótipo
 * (DV-06, DV-07), a serem substituídas pela identidade autenticada e pela data
 * do servidor na Fase 1.
 */
import type { PortalState } from "./models.ts";
import { answerAvailability } from "./encounter-flow.ts";
import {
  approved,
  assertVersion,
  author,
  event,
  list,
  patchApproved,
  stamp,
  uid,
  type RecordData,
} from "./records.ts";

type Values = Record<string, string>;

/*
 * ESC-15 · Disponibilidade do professor para um Encontro (P-01 e P-07).
 * CT-03 (v1.6): resposta por professor e por data; depois da confirmação,
 * vira sinalização (src/domain/encounter-flow.ts). Autoria do protótipo.
 */
export function setAvailability(
  s: PortalState,
  offerId: string,
  value: string,
  teacher = author,
): PortalState {
  return answerAvailability(s, offerId, teacher, value);
}

/* ESC-04 · Envio de nova versão do relatório semestral pelo professor (P-09). */
export function submitReport(
  s: PortalState,
  personId: string,
  old: RecordData | undefined,
  v: Values,
  ctx: { labels: string[]; author: string; today: string },
): PortalState {
  assertVersion(s.professor.reports[personId], old);
  const currentVersion = Number(old?.version || 0);
  return event(
    {
      ...s,
      professor: {
        ...s.professor,
        reports: {
          ...s.professor.reports,
          [personId]: {
            values: ctx.labels.map((_, i) => v["r" + i] || ""),
            state: "Em análise",
            version: currentVersion + 1,
            date: ctx.today,
            author: ctx.author,
            previous: old || null,
          },
        },
      },
    },
    "Relatório encaminhado",
    "Aguardando análise da coordenação",
    [personId],
  );
}

/* ESC-05 · Decisão da Coordenação sobre a versão do relatório (C-07). */
export function decideReport(
  s: PortalState,
  personId: string,
  old: RecordData,
  v: Values,
  actingAuthor: string,
): PortalState {
  assertVersion(s.professor.reports[personId], old);
  const approve = v.action === "Aprovar esta versão";
  if (old.state !== "Em análise")
    throw Error("Aguarde o reenvio do professor antes de decidir.");
  if (!approve && !v.comment?.trim())
    throw Error("Descreva o ajuste necessário.");
  return {
    ...s,
    professor: {
      ...s.professor,
      reports: {
        ...s.professor.reports,
        [personId]: {
          ...old,
          state: approve ? "Aprovado" : "Devolvido para ajuste",
          request: approve ? "" : v.block + ": " + v.comment,
          reviewBlock: v.block,
          decisions: [
            ...list(old.decisions),
            {
              action: approve ? "Aprovado" : "Devolvido para ajuste",
              at: stamp(),
              author: actingAuthor,
              comment: v.comment,
              block: v.block,
              version: old.version,
            },
          ],
        },
      },
    },
  } as PortalState;
}

/*
 * ESC-08 · Observação da Evolução da criança (MISA).
 * `dimensions` informado: caminho da P-16 (dimensões MISA e próximo convite).
 * `dimensions` ausente: caminho da P-08 para Jornadas IM, que não registra
 * esses campos (diferença registrada para deliberação; preservada aqui).
 */
export function saveMisaObservation(
  s: PortalState,
  v: Values,
  ctx: {
    personId: string;
    stage: unknown;
    reference: unknown;
    old: RecordData | undefined;
    author: string;
    today: string;
    dimensions?: string[];
  },
): PortalState {
  const { old, author } = ctx;
  if (v.date > ctx.today) throw Error("Informe uma data até hoje.");
  const records = list(approved(s).evolution);
  if (old) {
    const current = records.find((r) => r.id === old.id);
    assertVersion(current, old);
    if (old.author !== author)
      throw Error("Edite apenas observações próprias.");
  }
  const misa = ctx.dimensions !== undefined;
  const next = {
    ...old,
    id: old?.id || uid(),
    person: ctx.personId,
    stage: ctx.stage,
    reference: ctx.reference,
    date: v.date,
    text: v.text,
    support: v.support,
    ...(misa ? { next: v.next || "", dimensions: ctx.dimensions } : {}),
    author,
    at: old?.at || stamp(),
    ...(old ? { edited: stamp() } : {}),
    versions: old
      ? [
          misa
            ? {
                date: old.date,
                text: old.text,
                support: old.support,
                next: old.next,
                dimensions: old.dimensions,
                at: old.at,
                edited: old.edited,
              }
            : {
                date: old.date,
                text: old.text,
                support: old.support,
                at: old.at,
                edited: old.edited,
              },
          ...list(old.versions),
        ]
      : [],
  };
  return event(
    patchApproved(s, {
      evolution: [next, ...records.filter((r) => r.id !== next.id)],
    }),
    "Observação individual registrada",
    ctx.reference as string,
    [ctx.personId],
  );
}
