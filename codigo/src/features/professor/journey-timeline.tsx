"use client";
/**
 * P-03 · Linha do tempo da jornada (07/12/2026, pedido do responsável: a
 * jornada estava pesada e a linha do tempo precisava ser "de verdade", com
 * pontos e a atividade de cada ponto, colorida).
 *
 * Só apresentação: os registros são os mesmos de antes (useJourneyRecords,
 * os mesmos da P-13) e a próxima aula vem de `plannable`, como no cartão
 * que ela substitui. Não cria tipo, número, meta nem ordem nova: só
 * agrupa por tipo com a cor de cada um.
 * - Ponto futuro: próxima aula (com "Planejar"/"Consultar planejamento").
 * - Ponto em destaque: última aula registrada, com o trabalho realizado e a
 *   continuidade para o próximo encontro (substitui o cartão "Última aula").
 * - Marco consolidado de evolução (CT-12/VT-13): um ponto por validação
 *   formal da Coordenação, com os conteúdos cujo nível mudou (anterior →
 *   novo). Mesma fonte e mesmos textos da P-13 (consolidatedMilestones);
 *   sem nível geral do aluno.
 * - Demais pontos: data, tipo, título, autoria e "Ver detalhes".
 */
import { usePlanModal } from "./lesson-modal";
import { useState } from "react";
import type { Lesson } from "@/domain/models";
import { str } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import { usePortal } from "@/infrastructure/portal-provider";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import { Dropdown } from "@/components/molecules/dropdown";
import {
  useJourneyRecords,
  type JourneyRecord,
} from "@/components/organisms/journey-history";
import { personById } from "@/data/catalog";
import { consolidatedMilestones } from "@/domain/milestones";
import { planFor, plannable } from "@/features/professor/planning";

type Tone = "blue" | "coral" | "yellow" | "green" | "orange" | "soft";
const TYPES: Record<string, { icon: string; tone: Tone; label: string }> = {
  Aulas: { icon: "music_note", tone: "blue", label: "Aula" },
  "Momento Atual": {
    icon: "psychology",
    tone: "orange",
    label: "Momento Atual",
  },
  Apoios: { icon: "support_agent", tone: "coral", label: "Apoio pedagógico" },
  Experiências: { icon: "celebration", tone: "yellow", label: "Experiência" },
  Nivelamento: { icon: "hub", tone: "green", label: "Nivelamento" },
  "Evolução individual": { icon: "eco", tone: "green", label: "Evolução" },
  Relatórios: { icon: "description", tone: "soft", label: "Relatório" },
  "Marco consolidado": {
    icon: "military_tech",
    tone: "green",
    label: "Marco consolidado",
  },
};
const MILESTONE = "Marco consolidado";
const typeOf = (t: string) =>
  TYPES[t] || { icon: "description", tone: "soft" as Tone, label: t };
const MONTHS = "jan fev mar abr mai jun jul ago set out nov dez".split(" ");
function dateParts(date: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return { day: "—", rest: "sem data" };
  return { day: m[3], rest: `${MONTHS[Number(m[2]) - 1]} ${m[1]}` };
}
const STEP = 6;

export function JourneyTimeline({
  personId,
  firstName,
  latest,
}: {
  personId: string;
  firstName: string;
  latest?: Lesson;
}) {
  const { state } = usePortal();
  const planModal = usePlanModal();
  const records = useJourneyRecords(personId);
  const person = personById(personId);
  // CT-12: marcos consolidados, como na P-13.
  const milestones: JourneyRecord[] = person
    ? consolidatedMilestones(state, person).map((m) => ({
        id: "milestone-" + m.id,
        type: MILESTONE,
        date: m.date,
        author: m.author,
        title:
          "Evolução validada · " +
          m.instrument +
          " · " +
          (m.changes.length === 1
            ? "1 conteúdo"
            : m.changes.length + " conteúdos"),
        body: (
          <>
            <p className="tjt-note">
              Validação formal da Coordenação sobre a leitura do mapa (versão{" "}
              {m.version}). Lista só os conteúdos que mudaram de nível.
            </p>
            <ul className="lp-tl-milestone">
              {m.changes.map((c, n) => (
                <li key={n}>
                  <span className="lp-tl-milestone-content">
                    <strong>{c.content}</strong>
                    <small>
                      {c.dimension} · {c.level}
                    </small>
                  </span>
                  <span className="lp-tl-milestone-change">
                    {c.before}
                    <Icon name="arrow_forward" size={16} />
                    <strong>{c.after}</strong>
                  </span>
                </li>
              ))}
            </ul>
          </>
        ),
      }))
    : [];
  const all = [...records, ...milestones].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  const [filter, setFilter] = useState("Todos");
  const [limit, setLimit] = useState(STEP);
  const present = [...new Set(all.map((r) => r.type))];
  const rows = filter === "Todos" ? all : all.filter((r) => r.type === filter);
  const shown = rows.slice(0, limit);
  const next = plannable(state, personId)[0];
  const plan = next ? planFor(state, next.id) : undefined;
  const oldest = all[all.length - 1];
  return (
    <section
      className="tjt"
      id="journey-history"
      aria-labelledby="journey-history-title"
    >
      <header className="tjt-head">
        <div className="tjt-head-text">
          <span className="tjt-eyebrow">
            <Icon name="timeline" size={16} />
            Linha do tempo e histórico
          </span>
          <h2 id="journey-history-title">O caminho de {firstName}</h2>
          <p>
            {!all.length
              ? "A jornada começa com o primeiro registro"
              : `${all.length === 1 ? "1 registro" : all.length + " registros"}${oldest ? " desde " + dateLabel(oldest.date) : ""}`}
          </p>
        </div>
        <div className="tjt-tools">
          {present.length > 1 && (
            <Dropdown
              label="Mostrar"
              icon="filter_list"
              value={filter}
              allValue="Todos"
              options={[
                {
                  value: "Todos",
                  label: "Todos os registros",
                  count: all.length,
                },
                ...present.map((t) => ({
                  value: t,
                  label: t,
                  count: all.filter((r) => r.type === t).length,
                })),
              ]}
              onChange={(v) => {
                setFilter(v);
                setLimit(STEP);
              }}
            />
          )}
          <PortalLink
            screen="P-13"
            params={{ j: personId }}
            className="tv-btn tv-btn-ghost"
          >
            Linha do tempo completa
            <Icon name="open_in_new" size={16} />
          </PortalLink>
        </div>
      </header>

      {present.length > 0 && (
        <ul className="tjt-legend" aria-label="Cores da linha do tempo">
          {present.map((t) => (
            <li key={t} className={`tone-${typeOf(t).tone}`}>
              <span className="tjt-legend-dot" aria-hidden />
              {t}
            </li>
          ))}
          {next && (
            <li className="tone-future">
              <span className="tjt-legend-dot" aria-hidden />
              Próxima aula
            </li>
          )}
        </ul>
      )}

      <ol className="tjt-line">
        {next && filter === "Todos" && (
          <li className="tjt-point tone-future is-future">
            <time className="tjt-date" dateTime={next.date}>
              <strong>{dateParts(next.date).day}</strong>
              <span>{dateParts(next.date).rest}</span>
            </time>
            <span className="tjt-dot" aria-hidden>
              <Icon name="event_upcoming" size={20} />
            </span>
            <article className="tjt-card">
              <span className="tjt-type">Próxima aula</span>
              <h3>
                {next.time} ·{" "}
                {next.kind === "Individual" ? "Aula individual" : next.name}
              </h3>
              <p className="tjt-note">
                {plan ? (
                  <>
                    <span className="tjt-flag is-ok">Planejada</span>{" "}
                    {str(plan.objective)}
                  </>
                ) : (
                  <>
                    <span className="tjt-flag">Sem planejamento</span> Opcional.
                  </>
                )}
              </p>
              <button
                type="button"
                className="tjt-link"
                aria-haspopup="dialog"
                onClick={() => planModal.open({ j: personId, o: next.id, g: next.group })}
              >
                {plan ? "Consultar planejamento" : "Planejar esta aula"}
                <Icon name="arrow_forward" size={16} />
              </button>
            </article>
          </li>
        )}
        {shown.map((r) => {
          const t = typeOf(r.type);
          const d = dateParts(r.date);
          const featured =
            r.type === "Aulas" && latest !== undefined && r.id === latest.id;
          const milestone = r.type === MILESTONE;
          return (
            <li
              key={r.type + r.id}
              className={`tjt-point tone-${t.tone} ${featured ? "is-featured" : ""} ${milestone ? "is-milestone" : ""}`}
            >
              <time className="tjt-date" dateTime={r.date.slice(0, 10)}>
                <strong>{d.day}</strong>
                <span>{d.rest}</span>
              </time>
              <span className="tjt-dot" aria-hidden>
                <Icon name={t.icon} size={20} />
              </span>
              <article className="tjt-card">
                <span className="tjt-type">
                  {featured ? "Última aula registrada" : t.label}
                </span>
                <h3>{r.title || t.label}</h3>
                {r.author && <p className="tjt-author">{r.author}</p>}
                {featured && latest && (
                  <div className="tjt-boxes">
                    <div className="tjt-box">
                      <span className="tjt-box-label">
                        <Icon name="target" size={16} />
                        Trabalho realizado
                      </span>
                      <p>{latest.work}</p>
                    </div>
                    <div className="tjt-box is-next">
                      <span className="tjt-box-label">
                        <Icon name="directions" size={16} />
                        Continuidade para o próximo encontro
                      </span>
                      <p>{latest.next || "Sem continuidade registrada"}</p>
                    </div>
                  </div>
                )}
                {milestone ? (
                  <>
                    <div className="tjt-milestone">{r.body}</div>
                    <PortalLink
                      screen="P-08"
                      params={{ j: personId }}
                      className="tjt-link"
                    >
                      Consultar mapa e versões
                      <Icon name="arrow_forward" size={16} />
                    </PortalLink>
                  </>
                ) : (
                  <details className="tjt-more">
                    <summary>
                      Ver detalhes
                      <Icon name="expand_more" size={18} />
                    </summary>
                    <div className="tjt-more-body">{r.body}</div>
                  </details>
                )}
                {featured && latest && (
                  <PortalLink
                    screen={
                      latest.focus === "Aula de substituição" ? "P-10" : "P-04"
                    }
                    params={{ j: personId, o: latest.occurrence }}
                    className="tjt-link"
                  >
                    Consultar registro completo
                    <Icon name="arrow_forward" size={16} />
                  </PortalLink>
                )}
              </article>
            </li>
          );
        })}
        {!rows.length && (
          <li className="tjt-point tone-soft is-empty">
            <span className="tjt-dot" aria-hidden>
              <Icon name="hourglass_empty" size={20} />
            </span>
            <article className="tjt-card">
              <h3>
                {filter === "Todos"
                  ? "Nenhum registro nesta jornada ainda"
                  : `Nenhum registro de ${filter}`}
              </h3>
              <p className="tjt-note">
                Os registros de aula, apoio, experiências e acompanhamento
                aparecem aqui depois de salvos.
              </p>
            </article>
          </li>
        )}
      </ol>
      {rows.length > limit && (
        <button
          type="button"
          className="tv-btn tv-btn-ghost tjt-older"
          onClick={() => setLimit(limit + STEP)}
        >
          <Icon name="expand_more" size={18} />
          Mostrar registros mais antigos ({rows.length - limit})
        </button>
      )}
      {planModal.modal}
    </section>
  );
}
