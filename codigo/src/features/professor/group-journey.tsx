"use client";
/**
 * P-03 · Jornada da dupla/turma (07/12/2026, pedido do responsável: a tela
 * do grupo estava sem linha do tempo e com pouca ajuda ao professor).
 *
 * Mesma estrutura funcional de antes (INCORPORACAO-STITCH-P02-P03: aulas do
 * grupo com Planejar e Consultar/registrar, participantes com a Jornada
 * individual, orientações e inconsistência), agora no padrão novo:
 * - Linha do tempo das aulas do grupo, com pontos coloridos. Aula futura
 *   (Planejar), aula realizada com registro (foco, trabalho, continuidade e
 *   presença de cada participante), aula realizada aguardando registro e
 *   aula cancelada. Os dados são os mesmos dos registros da P-04/P-10:
 *   nada novo é calculado além de contagens de presença já registradas.
 * - Participantes em cartões: instrumento, presença na última aula
 *   registrada do grupo e acesso à Jornada individual.
 * Sem nota, nível ou escore; sem observações individuais do registro.
 *
 * F2 (09/12/2026): aulas da agenda do servidor e registros pelas aulas de
 * cada Jornada participante (GrupoServidor, fornecido pela P-03). O grupo
 * são as aulas com os mesmos participantes (o servidor não tem identificador
 * de grupo).
 */
import { createContext, useContext } from "react";
import { useLessonModal, usePlanModal } from "./lesson-modal";
import type { Lesson, Occurrence } from "@/domain/models";
import { str } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import { Avatar } from "@/components/molecules/ds";
import type { PessoaDaJornada } from "@/domain/professor-servidor";

/** Dados do grupo lidos do servidor (P-03). */
export const GrupoServidor = createContext<{
  /** Registro vigente por ocorrência, com a presença de cada participante. */
  records: Map<string, Lesson>;
  pessoas: Map<string, PessoaDaJornada>;
  /** Data de referência do servidor. */
  ref: string;
  onChanged?: () => void;
}>({ records: new Map(), pessoas: new Map(), ref: "" });
const mesmoGrupo = (a: Occurrence, b: Occurrence) =>
  a.members.length === b.members.length && a.members.every((m) => b.members.includes(m));

const MONTHS = "jan fev mar abr mai jun jul ago set out nov dez".split(" ");
function dateParts(date: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return { day: "—", rest: "sem data" };
  return { day: m[3], rest: `${MONTHS[Number(m[2]) - 1]} ${m[1]}` };
}

export function useGroupLessons(group: Occurrence, rows: Occurrence[]) {
  const { records: todos, ref } = useContext(GrupoServidor);
  const lessons = rows
    .filter((o) => mesmoGrupo(o, group))
    .sort(
      (a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time),
    );
  const records = new Map(
    lessons.filter((o) => todos.has(o.id)).map((o) => [o.id, todos.get(o.id)!] as const),
  );
  const upcoming = lessons
    .filter(
      (o) =>
        o.state !== "Cancelada" && o.state !== "Realizada" && o.date >= ref,
    )
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
    );
  const recorded = lessons.filter((o) => records.has(o.id));
  return { lessons, records, next: upcoming[0], recorded };
}

type Tone = "future" | "blue" | "orange" | "soft";
const LEGEND: [Tone, string][] = [
  ["future", "Próximas aulas"],
  ["blue", "Aula registrada"],
  ["orange", "Aguardando registro"],
  ["soft", "Cancelada"],
];
function toneOf(o: Occurrence, recorded: boolean, ref: string): Tone {
  if (o.state === "Cancelada") return "soft";
  if (recorded) return "blue";
  if (o.state !== "Realizada" && o.date >= ref) return "future";
  return "orange";
}

export function GroupFacts({
  group,
  rows,
}: {
  group: Occurrence;
  rows: Occurrence[];
}) {
  const { ref } = useContext(GrupoServidor);
  const { next, recorded, lessons } = useGroupLessons(group, rows);
  const waiting = lessons.filter(
    (o) =>
      o.state !== "Cancelada" &&
      !recorded.includes(o) &&
      (o.state === "Realizada" || o.date < ref),
  ).length;
  return (
    <ul className="trw-facts" aria-label="Sobre o grupo">
      <li>
        <Icon name="groups" size={18} />
        <span>
          <strong>{group.members.length} participantes</strong> · jornadas
          individuais
        </span>
      </li>
      {next && (
        <li>
          <Icon name="event_upcoming" size={18} />
          <span>
            Próxima aula <strong>{dateLabel(next.date).slice(0, 5)}</strong> ·{" "}
            {next.time}
            {next.planned ? " · planejada" : ""}
          </span>
        </li>
      )}
      <li>
        <Icon name="edit_note" size={18} />
        <span>
          <strong>
            {recorded.length === 1
              ? "1 aula registrada"
              : `${recorded.length} aulas registradas`}
          </strong>
          {waiting > 0 &&
            ` · ${waiting === 1 ? "1 aguardando" : waiting + " aguardando"} registro`}
        </span>
      </li>
      {group.room && (
        <li>
          <Icon name="meeting_room" size={18} />
          <span>{group.room}</span>
        </li>
      )}
    </ul>
  );
}

export function GroupTimeline({
  group,
  rows,
  personId,
}: {
  group: Occurrence;
  rows: Occurrence[];
  personId: string;
}) {
  const { ref, pessoas, onChanged } = useContext(GrupoServidor);
  const firstName = (id: string) => (pessoas.get(id)?.name || id).split(" ")[0];
  const { lessons, records, next, recorded } = useGroupLessons(group, rows);
  const latest = recorded[0];
  const params = (o: Occurrence) => ({ j: personId, o: o.id, g: group.id });
  const lessonModal = useLessonModal({ onChanged });
  const planModal = usePlanModal({ onChanged });
  const tones = new Set(lessons.map((o) => toneOf(o, records.has(o.id), ref)));
  return (
    <section
      className="tjt tjg"
      id="group-lessons"
      aria-labelledby="group-lessons-title"
    >
      <header className="tjt-head">
        <div className="tjt-head-text">
          <span className="tjt-eyebrow">
            <Icon name="timeline" size={16} />
            Linha do tempo do grupo
          </span>
          <h2 id="group-lessons-title">Aulas do grupo</h2>
          <p>
            {lessons.length === 1 ? "1 aula" : `${lessons.length} aulas`} na
            agenda · {recorded.length} com registro
          </p>
        </div>
      </header>
      {lessons.length > 0 && (
        <ul className="tjt-legend" aria-label="Cores da linha do tempo">
          {LEGEND.filter(([tone]) => tones.has(tone)).map(([tone, label]) => (
            <li key={tone} className={`tone-${tone}`}>
              <span className="tjt-legend-dot" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      )}
      <ol className="tjt-line">
        {lessons.map((o) => {
          const rec = records.get(o.id);
          const cancelled = o.state === "Cancelada";
          const future =
            !cancelled && !rec && o.state !== "Realizada" && o.date >= ref;
          const waiting = !cancelled && !rec && !future;
          // O conteúdo do plano é privado e fica na P-19; aqui só a marca.
          const plan = future && o.planned ? { objective: "" } : undefined;
          const isNext = next?.id === o.id;
          const isLatest = latest?.id === o.id;
          const tone = toneOf(o, !!rec, ref);
          const d = dateParts(o.date);
          const present = rec?.members.filter((m) => m.presence === "Presente");
          return (
            <li
              key={o.id}
              className={`tjt-point tone-${tone} ${future ? "is-future" : ""} ${isNext || isLatest ? "is-featured" : ""}`}
            >
              <time className="tjt-date" dateTime={o.date}>
                <strong>{d.day}</strong>
                <span>{d.rest}</span>
              </time>
              <span className="tjt-dot" aria-hidden>
                <Icon
                  name={
                    cancelled
                      ? "event_busy"
                      : rec
                        ? "music_note"
                        : future
                          ? "event_upcoming"
                          : "pending_actions"
                  }
                  size={20}
                />
              </span>
              <article className="tjt-card">
                <span className="tjt-type">
                  {cancelled
                    ? "Aula cancelada"
                    : rec
                      ? isLatest
                        ? "Última aula registrada"
                        : "Aula registrada"
                      : future
                        ? isNext
                          ? "Próxima aula"
                          : "Aula agendada"
                        : "Aguardando registro"}
                  {o.substitute ? " · substituição" : ""}
                </span>
                <h3>
                  {o.time}
                  {o.end ? "–" + o.end : ""}
                  {rec && str(rec.focus) ? ` · ${str(rec.focus)}` : ""}
                </h3>
                {rec && <p className="tjt-author">{rec.author}</p>}
                {future && (
                  <p className="tjt-note">
                    {plan ? (
                      <>
                        <span className="tjt-flag is-ok">Planejada</span>{" "}
                        {str(plan.objective)}
                      </>
                    ) : (
                      <>
                        <span className="tjt-flag">Sem planejamento</span>{" "}
                        Opcional.
                      </>
                    )}
                  </p>
                )}
                {waiting && (
                  <p className="tjt-note">
                    A data da aula já passou e ela ainda não tem registro.
                  </p>
                )}
                {rec && (
                  <>
                    <ul className="tjg-presence" aria-label="Presença">
                      {rec.members.map((m) => (
                        <li
                          key={m.id}
                          className={
                            m.presence === "Presente"
                              ? "is-present"
                              : m.presence === "Ausente"
                                ? "is-absent"
                                : ""
                          }
                        >
                          <Icon
                            name={
                              m.presence === "Presente"
                                ? "check_circle"
                                : m.presence === "Ausente"
                                  ? "cancel"
                                  : "help"
                            }
                            size={16}
                          />
                          {firstName(m.id)}
                          <span className="visually-hidden">
                            : {m.presence || "não informada"}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {isLatest ? (
                      <div className="tjt-boxes">
                        <div className="tjt-box">
                          <span className="tjt-box-label">
                            <Icon name="target" size={16} />
                            Trabalho realizado
                          </span>
                          <p>{rec.work}</p>
                        </div>
                        <div className="tjt-box is-next">
                          <span className="tjt-box-label">
                            <Icon name="directions" size={16} />
                            Continuidade para o próximo encontro
                          </span>
                          <p>{rec.next || "Sem continuidade registrada"}</p>
                        </div>
                      </div>
                    ) : (
                      <details className="tjt-more">
                        <summary>
                          Ver trabalho e continuidade
                          <Icon name="expand_more" size={18} />
                        </summary>
                        <div className="tjt-more-body">
                          <p>
                            <strong>Trabalho realizado:</strong> {rec.work}
                          </p>
                          <p>
                            <strong>Continuidade:</strong>{" "}
                            {rec.next || "Sem continuidade registrada"}
                          </p>
                        </div>
                      </details>
                    )}
                    <p className="tjt-note tjg-count">
                      {present?.length} de {rec.members.length} presentes
                    </p>
                  </>
                )}
                {!cancelled && (
                  <span className="tjg-actions">
                    {future && (
                      <button
                        type="button"
                        className="tjt-link"
                        aria-haspopup="dialog"
                        onClick={() => planModal.open(params(o))}
                      >
                        {plan ? "Consultar planejamento" : "Planejar esta aula"}
                        <Icon name="arrow_forward" size={16} />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() =>
                        lessonModal.open({ ...params(o), substitution: !!o.substitute })
                      }
                      className={
                        waiting
                          ? "tv-btn tv-btn-primary tjg-register"
                          : "tjt-link"
                      }
                    >
                      {rec
                        ? "Consultar registro"
                        : waiting
                          ? "Registrar aula"
                          : "Consultar / registrar aula"}
                      <Icon name="arrow_forward" size={16} />
                    </button>
                  </span>
                )}
              </article>
            </li>
          );
        })}
        {!lessons.length && (
          <li className="tjt-point tone-soft is-empty">
            <span className="tjt-dot" aria-hidden>
              <Icon name="hourglass_empty" size={20} />
            </span>
            <article className="tjt-card">
              <h3>Nenhuma aula deste grupo na agenda</h3>
            </article>
          </li>
        )}
      </ol>
      {lessonModal.modal}
      {planModal.modal}
    </section>
  );
}

export function GroupMembers({
  group,
  rows,
}: {
  group: Occurrence;
  rows: Occurrence[];
}) {
  const { pessoas } = useContext(GrupoServidor);
  const { records, recorded } = useGroupLessons(group, rows);
  const last = recorded[0] ? records.get(recorded[0].id) : undefined;
  return (
    <section className="tjg-members" aria-labelledby="group-members">
      <h2 id="group-members" className="tjg-title">
        <Icon name="group" size={20} />
        Participantes
      </h2>
      <ul>
        {group.members.map((id, i) => {
          const person = pessoas.get(id);
          const presence = last?.members.find((m) => m.id === id)?.presence;
          const tally = recorded
            .map((o) => records.get(o.id)?.members.find((m) => m.id === id))
            .filter(Boolean);
          const presentCount = tally.filter(
            (m) => m?.presence === "Presente",
          ).length;
          return (
            <li
              key={id}
              className={`tjg-member tone-${["blue", "coral", "yellow", "green"][i % 4]}`}
            >
              <Avatar name={person?.name} size="md" tone="blue" />
              <span className="tjg-member-text">
                <strong>{person?.name || id}</strong>
                {person?.instrument && (
                  <span className="tjg-member-meta">
                    <Icon name="music_note" size={16} />
                    {person.instrument}
                  </span>
                )}
                <span className="tjg-member-meta">
                  <Icon name="how_to_reg" size={16} />
                  {!tally.length
                    ? "Sem aula registrada no grupo"
                    : `Presente em ${presentCount} de ${tally.length} ${tally.length === 1 ? "aula registrada" : "aulas registradas"}`}
                </span>
                {presence && (
                  <span
                    className={`tjg-member-last ${presence === "Presente" ? "is-present" : presence === "Ausente" ? "is-absent" : ""}`}
                  >
                    Última aula: {presence}
                  </span>
                )}
              </span>
              <PortalLink
                screen="P-03"
                params={{ j: id }}
                className="tv-btn tv-btn-ghost tjg-member-link"
              >
                Abrir jornada
                <Icon name="arrow_forward" size={16} />
              </PortalLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
