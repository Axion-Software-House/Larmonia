/**
 * CT-12 · Marco consolidado de evolução musical (CF-23, P-R6, LT-1). VT-13.
 *
 * Evento derivado e imutável: um marco por validação formal da leitura do
 * mapa na C-08 (ESC-28, tarefa "Revisão do mapa" com análise "Concluído"),
 * listando só os conteúdos cujo nível mudou, cada um com o nível anterior e o
 * novo e a dimensão. Sem nível geral do aluno; sem marco por conteúdo; sem
 * marco quando a validação não muda nenhum conteúdo. A mesma versão validada
 * de novo (E-DUP) não duplica o marco.
 *
 * Base de comparação: a versão validada anterior; sem validação anterior, a
 * versão salva imediatamente antes da validada. Sem base, não há marco.
 */
import type { Person, PortalState } from "./models.ts";
import { list, obj, str, versions, type RecordData } from "./records.ts";
import { DIMENSIONS, mapCycles, matrixOf } from "./levelings.ts";

export interface MilestoneChange {
  dimension: string;
  level: string;
  content: string;
  before: string;
  after: string;
}
export interface Milestone {
  id: string;
  date: string;
  author: string;
  version: number;
  instrument: string;
  changes: MilestoneChange[];
}

const NOT_OBSERVED = "Não observado";
const reading = (contents: RecordData, key: string) =>
  str(obj(contents[key]).state) || NOT_OBSERVED;

/** Validações formais da leitura do mapa da Jornada, sem repetição de versão. */
function validationsOf(state: PortalState, pid: string) {
  const seen = new Set<number>();
  return mapCycles(state)
    .flatMap((c) =>
      list(c.tasks)
        .filter(
          (t) =>
            str(t.pid) === pid &&
            str(t.kind) === "Revisão do mapa" &&
            str(obj(t.review).state) === "Concluído",
        )
        .map((t) => ({ cycle: str(c.id), review: obj(t.review) })),
    )
    .sort((a, b) => Number(a.review.version) - Number(b.review.version))
    .filter(({ review }) => {
      const v = Number(review.version);
      if (seen.has(v)) return false;
      seen.add(v);
      return true;
    });
}

export function consolidatedMilestones(
  state: PortalState,
  p: Person,
): Milestone[] {
  const matrix = matrixOf(p);
  if (!matrix) return [];
  const all = versions(state.maps[p.id]);
  const byVersion = (v: number) => all.find((m) => Number(m.version) === v);
  const out: Milestone[] = [];
  let base: RecordData | undefined;
  for (const { cycle, review } of validationsOf(state, p.id)) {
    const version = Number(review.version);
    const validated = byVersion(version);
    if (!validated) continue;
    const reference = base || obj(validated.previous);
    base = validated;
    if (!Object.keys(obj(reference.contents)).length) continue;
    const before = obj(reference.contents);
    const after = obj(validated.contents);
    const changes: MilestoneChange[] = [];
    matrix.forEach((lvl, n) =>
      DIMENSIONS.forEach(({ axis, name }) =>
        lvl.columns[axis].forEach((content, i) => {
          const key = n + "-" + axis + "-" + i;
          const a = reading(before, key);
          const b = reading(after, key);
          if (a !== b && b !== NOT_OBSERVED)
            changes.push({
              dimension: name,
              level: lvl.title,
              content,
              before: a,
              after: b,
            });
        }),
      ),
    );
    if (!changes.length) continue;
    out.push({
      id: cycle + ":" + version,
      date: str(review.at) || str(validated.date),
      author: str(review.author) || "Coordenação",
      version,
      instrument: p.instrument,
      changes,
    });
  }
  return out;
}
