/**
 * Ciclos pedagógicos (C-06) e fila de relatórios (C-07): leituras dos
 * registros existentes. Nada aqui grava dados; as gravações continuam nos
 * formulários já existentes (`cycle-create`, `cycle-control`, `task-review`,
 * `report-decision`, `delivery`).
 *
 * Tipos de ciclo do domínio (não há outros):
 * - "Relatório semestral" → Relatório Semestral (tarefa: P-09; revisão: C-07);
 * - "Revisão do mapa" → Nivelamento (tarefa: mapa da P-08; fora da Iniciação
 *   Musical, que usa a observação MISA);
 * - "Revisão do Momento Atual" → Revisão da Jornada (tarefa: P-05).
 */
import { people, journeyLabel } from "@/data/catalog";
import pedagogy from "@/data/pedagogy.json";
import { taskStatus } from "./closure";
import {
  isFrozenReport,
  pendingRectification,
  reportStateLabel,
} from "./report-rectification";
import { isTestRecord } from "./people";
import { list, obj, str, versions, type RecordData } from "./records";
import type { Person, PortalState } from "./models";

export const CYCLE_KINDS = [
  "Relatório semestral",
  "Revisão do mapa",
  "Revisão do Momento Atual",
] as const;
/** Nome institucional de cada tipo existente. */
export const kindName = (kind: string) =>
  kind === "Revisão do mapa"
    ? "Nivelamento"
    : kind === "Revisão do Momento Atual"
      ? "Revisão da Jornada"
      : "Relatório Semestral";
export const kindTask = (kind: string) =>
  kind === "Revisão do mapa"
    ? "Mapa de nivelamento (P-08)"
    : kind === "Revisão do Momento Atual"
      ? "Momento Atual (P-05)"
      : "Relatório semestral (P-09)";

/**
 * Público elegível: mesma regra da abertura existente. Jornadas da base, fora
 * de outra carteira e sem os registros de teste da demonstração; "Jornada selecionada" pelo rótulo único da Jornada; a
 * revisão do mapa exclui a Iniciação Musical (MISA não usa o mapa de níveis).
 */
export function eligibleJourneys(
  kind: string,
  audience: string,
  personLabel?: string,
): Person[] {
  return people.filter(
    (p) =>
      !p.other &&
      !isTestRecord(p) &&
      (audience === "Todas as jornadas" || journeyLabel(p) === personLabel) &&
      (kind !== "Revisão do mapa" || !/IM[123]/.test(p.nucleus)),
  );
}
/** Estrutura pedagógica aplicável a uma Jornada no tipo de ciclo. */
export function structureFor(p: Person, kind: string) {
  const im = /IM[123]/.test(p.nucleus);
  if (kind === "Revisão do mapa")
    return im
      ? "Fora do nivelamento por mapa (Iniciação Musical usa a observação MISA)"
      : (pedagogy.matrices as Record<string, unknown[]>)[p.instrument]
        ? `Matriz MIL de ${p.instrument} · Conteúdo Musical e Conteúdo Técnico`
        : "Sem matriz cadastrada para esta modalidade";
  if (kind === "Relatório semestral")
    return "Relatório em cinco blocos institucionais";
  return im ? "Momento Atual · Iniciação Musical" : "Momento Atual da Jornada";
}

export type Bucket = "waiting" | "review" | "returned" | "done";
/** Situação da tarefa, pela regra existente (`taskStatus`). */
export function bucketOf(state: PortalState, t: RecordData): Bucket {
  const s = taskStatus(state, t);
  return s === "Aguardando professor"
    ? "waiting"
    : s === "Concluído"
      ? "done"
      : s === "Devolvido para ajuste"
        ? "returned"
        : "review";
}
export const bucketLabel: Record<Bucket, string> = {
  waiting: "Aguardando envio do professor",
  review: "Enviado · em revisão",
  returned: "Devolvido para ajuste",
  done: "Concluído",
};
/** Contagens reais das tarefas do ciclo (sem indicador de produtividade). */
export function cycleCounts(state: PortalState, cycle: RecordData) {
  const tasks = list(cycle.tasks);
  const by = (b: Bucket) =>
    tasks.filter((t) => bucketOf(state, t) === b).length;
  const delivered =
    str(cycle.kind) === "Relatório semestral"
      ? tasks.filter((t) =>
          list(state.professor.reports[str(t.pid)]?.deliveries).some(
            (d) =>
              str(d.result) === "Entregue" &&
              d.version === state.professor.reports[str(t.pid)]?.version,
          ),
        ).length
      : 0;
  return {
    total: tasks.length,
    waiting: by("waiting"),
    review: by("review"),
    returned: by("returned"),
    done: by("done"),
    delivered,
  };
}
export const cycleState = (c: RecordData) => str(c.state) || "Aberto";

/** Ciclos de relatório semestral que incluem a Jornada. */
export const reportCyclesOf = (state: PortalState, pid: string) =>
  list(obj(state.coordination).cycles).filter(
    (c) =>
      str(c.kind) === "Relatório semestral" &&
      list(c.tasks).some((t) => str(t.pid) === pid),
  );

/**
 * Situação do relatório na fila da C-07, com os nomes institucionais da P-R7
 * (E2 v1.3 §3) e a entrega à família separada do estado (CT-19).
 */
export function reportStatus(r: RecordData | undefined) {
  if (!r || !Object.keys(r).length) return "Não iniciado";
  const label = reportStateLabel(r);
  if (pendingRectification(r)) return label + " · retificação solicitada";
  if (!isFrozenReport(r)) return label;
  const last = list(r.deliveries)
    .filter((d) => d.version === r.version)
    .at(-1);
  if (str(last?.result) === "Entregue") return label + " · entregue";
  if (str(last?.result) === "Falha na entrega")
    return label + " · falha na entrega";
  return label + " · aguarda entrega";
}
export const STATUS_TABS = [
  ["Todos", "Todos"],
  ["Não iniciado", "Não iniciados"],
  ["Em revisão", "Aguardando revisão"],
  ["Ajustes solicitados", "Ajustes solicitados"],
  ["Aprovado", "Aprovados"],
  ["Em retificação", "Retificação"],
  ["Retificado", "Retificados"],
  ["Entregue", "Entregues"],
] as const;
export const statusMatches = (status: string, tab: string) =>
  tab === "Todos" ||
  (tab === "Entregue"
    ? status.endsWith("· entregue")
    : tab === "Em retificação"
      ? status.startsWith("Em retificação") ||
        status.endsWith("retificação solicitada")
      : tab === "Aprovado" || tab === "Retificado"
        ? status.startsWith(tab)
        : status === tab);

/** Versões do relatório, da mais recente para a mais antiga (histórico). */
export const reportVersions = (r: unknown) => versions(r);
