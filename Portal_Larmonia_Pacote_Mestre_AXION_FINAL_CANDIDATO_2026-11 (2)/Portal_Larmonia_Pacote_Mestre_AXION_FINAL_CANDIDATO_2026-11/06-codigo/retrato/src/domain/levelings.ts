/**
 * C-08 · Acompanhamento de Nivelamentos: leituras dos registros existentes.
 * Nada aqui grava dados. As gravações continuam nos formulários existentes:
 * `exception:` (validação de "Não aplicável"), `task-review` / `leveling-review`
 * (análise da tarefa do ciclo "Revisão do mapa") e `reading-support:`
 * (orientação de continuidade).
 *
 * Fonte única com a P-08: `state.maps[jornada]` (critério a critério, chave
 * `nível-dimensão-critério`, dimensões 1 = Conteúdo Musical e 2 = Conteúdo
 * Técnico; a coluna 0 é Foco pedagógico e a 3, Indicadores de progressão, que
 * são referência e não dimensões). Iniciação Musical (IM1, IM2, IM3) usa a
 * Evolução da criança (MISA, P-16), sem níveis.
 *
 * Referência temporal: a situação de uma exceção ("Revisão vencida") segue a
 * regra existente da P-08 e da C-08 (`exceptionStatus` com a data atual do
 * sistema). A data do registro é a gravada pela P-08; o prazo do ciclo é o
 * gravado pela C-06; a data da decisão é o carimbo da decisão.
 */
import pedagogy from "@/data/pedagogy.json";
import { exceptionStatus, taskStatus } from "./closure";
import { list, obj, str, approved, type RecordData } from "./records";
import type { Person, PortalState } from "./models";

export type MatrixLevel = { title: string; columns: string[][] };
const matrices = pedagogy.matrices as Record<string, MatrixLevel[]>;

export const isMisa = (p: Person) => /IM[123]/.test(p.nucleus);
export const stageOf = (p: Person) => p.nucleus.match(/IM[123]/)?.[0] || "";
export const matrixOf = (p: Person): MatrixLevel[] | undefined =>
  isMisa(p) ? undefined : matrices[p.instrument];

/** As duas dimensões instrumentais (não há outras). */
export const DIMENSIONS = [
  { axis: 1, name: "Conteúdo Musical" },
  { axis: 2, name: "Conteúdo Técnico" },
] as const;
/** Leituras de critério existentes na P-08 ("Não aplicável" é exceção). */
export const READINGS = [
  "Em desenvolvimento",
  "Alcançado",
  "Consolidado",
] as const;
export const NA = "Não aplicável";

/** Estrutura pedagógica aplicável, sem trocar matrizes entre núcleos. */
export function structureOf(p: Person) {
  if (isMisa(p))
    return "Evolução da criança · MISA (" + stageOf(p) + "), sem níveis";
  const m = matrixOf(p);
  if (!m) return "Sem matriz cadastrada para esta modalidade";
  return /Base Musical/.test(p.nucleus)
    ? `Matriz MIL de ${p.instrument} aplicada na Base Musical (mesmos cinco níveis, percurso lúdico)`
    : `Matriz MIL de ${p.instrument} · Formação Musical`;
}

export const mapCycles = (state: PortalState) =>
  list(obj(state.coordination).cycles).filter(
    (c) => str(c.kind) === "Revisão do mapa",
  );
/** Tarefa de nivelamento da Jornada: no ciclo escolhido ou no mais recente. */
export function mapTaskOf(state: PortalState, pid: string, cycleId = "") {
  const withTask = mapCycles(state).filter((c) =>
    list(c.tasks).some((t) => str(t.pid) === pid),
  );
  const cycle = cycleId
    ? withTask.find((c) => str(c.id) === cycleId)
    : withTask.filter((c) => str(c.state) !== "Encerrado").at(-1) ||
      withTask.at(-1);
  const task = cycle
    ? list(cycle.tasks).find((t) => str(t.pid) === pid)
    : undefined;
  return { cycle, task };
}

export type LevelingStatus =
  | "Aguardando validação"
  | "Devolvido para revisão"
  | "Validado"
  | "Aguardando envio do professor"
  | "Leitura registrada fora de ciclo"
  | "Sem leitura registrada"
  | "Evolução individual"
  | "Sem observação registrada";
/** Situação pela regra existente da tarefa (`taskStatus`), sem inferência. */
export function levelingStatus(
  state: PortalState,
  p: Person,
  cycleId = "",
): LevelingStatus {
  if (isMisa(p))
    return list(approved(state).evolution).some((r) => r.person === p.id)
      ? "Evolução individual"
      : "Sem observação registrada";
  const { task } = mapTaskOf(state, p.id, cycleId);
  const map = state.maps[p.id];
  if (!task)
    return map?.contents
      ? "Leitura registrada fora de ciclo"
      : "Sem leitura registrada";
  const s = taskStatus(state, task);
  return s === "Aguardando professor"
    ? "Aguardando envio do professor"
    : s === "Concluído"
      ? "Validado"
      : s === "Devolvido para ajuste"
        ? "Devolvido para revisão"
        : "Aguardando validação";
}
export const STATUS_ORDER: LevelingStatus[] = [
  "Aguardando validação",
  "Devolvido para revisão",
  "Aguardando envio do professor",
  "Validado",
  "Leitura registrada fora de ciclo",
  "Sem leitura registrada",
  "Evolução individual",
  "Sem observação registrada",
];

export interface ExceptionEntry {
  key: string;
  level: number;
  axis: number;
  index: number;
  criterion: string;
  content: RecordData;
  status: string;
}
/** Exceções "Não aplicável" do mapa, com a situação pela regra existente. */
export function exceptionsOf(state: PortalState, p: Person): ExceptionEntry[] {
  const m = matrixOf(p);
  return Object.entries(obj(state.maps[p.id]?.contents))
    .filter(([, v]) => obj(v).state === NA)
    .map(([key, v]) => {
      const [level, axis, index] = key.split("-").map(Number);
      return {
        key,
        level,
        axis,
        index,
        criterion:
          m?.[level]?.columns[axis]?.[index] ||
          "Critério não localizado na matriz",
        content: obj(v),
        status: exceptionStatus(obj(v)),
      };
    })
    .sort((a, b) => a.key.localeCompare(b.key, "pt-BR", { numeric: true }));
}

/** Critérios com leitura registrada numa dimensão, por nível (contagens reais). */
export function dimensionReading(
  state: PortalState,
  p: Person,
  axis: number,
  source?: RecordData,
) {
  const m = matrixOf(p) || [];
  const contents = obj((source || state.maps[p.id])?.contents);
  const levels = m.map((l, n) => {
    const items = l.columns[axis].map((criterion, i) => ({
      key: n + "-" + axis + "-" + i,
      criterion,
      state:
        str(obj(contents[n + "-" + axis + "-" + i]).state) || "Não observado",
    }));
    return {
      level: n,
      title: l.title,
      focus: l.columns[0],
      indicators: l.columns[3],
      items,
      read: items.filter((x) => x.state !== "Não observado" && x.state !== NA),
      exceptions: items.filter((x) => x.state === NA),
    };
  });
  const total = levels.reduce((n, l) => n + l.items.length, 0);
  const read = levels.reduce((n, l) => n + l.read.length, 0);
  return { levels, total, read };
}
