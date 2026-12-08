"use client";
/**
 * P-08 · Mapa de nivelamento (composição Stitch).
 * Matriz oficial do instrumento: dimensões Conteúdo Musical e Conteúdo
 * Técnico, cinco níveis de referência e leitura por conteúdo. Não há nível
 * geral, média, nota ou percentual: cada conteúdo guarda sua própria leitura.
 * Rascunho, revisão obrigatória, exceções "Não aplicável" e versões seguem
 * as regras de learning.tsx (esta tela só organiza a apresentação).
 */
import { SideCard, TeacherHead } from "./teacher-head";
import { useId, useState, type ReactNode } from "react";
import { exceptionStatus } from "@/domain/closure";
import type { Person } from "@/domain/models";
import { obj, str, versions } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import { Icon } from "@/components/atoms/icon";

export type MatrixLevel = { title: string; columns: string[][] };
export interface MapContent {
  state: string;
  reason?: string;
  duration?: string;
  review?: string;
}
export interface MapDraftValue {
  contents: Record<string, MapContent>;
  notes: Record<string, string>;
  reviewed: Record<string, boolean>;
}
export const mapStates = [
  "Não observado",
  "Em desenvolvimento",
  "Alcançado",
  "Consolidado",
  "Não aplicável",
] as const;
const stateTone: Record<string, string> = {
  "Não observado": "neutral",
  "Em desenvolvimento": "amber",
  Alcançado: "blue",
  Consolidado: "strong",
  "Não aplicável": "outline",
};
const axisName = (a: number) =>
  a === 1 ? "Conteúdo Musical" : "Conteúdo Técnico";
const axisIcon = (a: number) => (a === 1 ? "music_note" : "handyman");

/** Contagem por estado numa dimensão — só leitura, sem agregação em nível. */
function stateCounts(contents: Record<string, unknown>, axis: number) {
  const out: Record<string, number> = {};
  Object.entries(contents).forEach(([k, c]) => {
    if (k.split("-")[1] !== String(axis)) return;
    const s = str(obj(c).state);
    if (s && s !== "Não observado") out[s] = (out[s] || 0) + 1;
  });
  return mapStates.filter((s) => out[s]).map((s) => [s, out[s]] as const);
}

export function StateTag({ state }: { state: string }) {
  return (
    <span className={`lp-state-tag tone-${stateTone[state] || "neutral"}`}>
      {state}
    </span>
  );
}

export function MapView({
  person: p,
  data,
  saved,
  draft,
  onDraft,
  draftError,
  onReview,
  archive,
}: {
  person: Person;
  data: MatrixLevel[];
  /** Leitura salva (versão vigente), se houver. */
  saved?: Record<string, unknown>;
  draft: MapDraftValue;
  onDraft: (next: MapDraftValue) => void;
  draftError?: string;
  onReview: () => void;
  /** Conteúdo de uma versão salva (reaproveita o arquivo do mapa). */
  archive: (version: unknown) => ReactNode;
}) {
  const uidBase = useId();
  const [openAxis, setOpenAxis] = useState(1);
  const [levels, setLevels] = useState<Record<number, number>>({ 1: 0, 2: 0 });
  const savedContents = obj(saved?.contents);
  const reviewedCount = (axis: number) =>
    data.filter((_, n) => draft.reviewed[n + "-" + axis]).length;
  const exceptions = Object.values(savedContents).filter(
    (c) => obj(c).state === "Não aplicável",
  ).length;
  const totalReviewed = reviewedCount(1) + reviewedCount(2);
  const axis = openAxis === 2 ? 2 : 1;
  const level = levels[axis] ?? 0;
  const l = data[level];
  const levelKey = level + "-" + axis;
  const history = saved ? versions(saved) : [];
  return (
    <div className="pz pz-map lp-rec-map ds-scope">
      <TeacherHead
        kicker="Nivelamento MIL"
        icon="bar_chart"
        tone="blue"
        title="Mapa de Nivelamento"
        lead="Matriz formativa oficial do instrumento. Cada conteúdo tem sua própria leitura; não existe nível geral do aluno."
        journey={{ j: p.id }}
        person={p}
        facts={[
          {
            icon: "history_edu",
            label: "Leitura vigente",
            value: saved
              ? "Versão " + str(saved.version) + " · " + dateLabel(str(saved.date))
              : "Ainda não salva",
          },
          {
            icon: "task_alt",
            label: "Revisados agora",
            value: totalReviewed + " de " + data.length * 2 + " níveis",
          },
          {
            icon: draftError ? "cloud_off" : "cloud_done",
            label: "Rascunho",
            value: draftError ? "Não salvo" : "Salvo neste aparelho",
          },
        ]}
        actions={
          <button type="button" className="pz-btn is-primary d-only" onClick={onReview}>
            <Icon name="task_alt" size={20} />
            Revisar mapa completo
          </button>
        }
      />
      {draftError && (
        <p role="alert" className="error">
          {draftError}
        </p>
      )}

      <div className="pz-grid">
        <div className="pz-main">
          <section
            className={`pz-panel pz-matrix axis-${axis}`}
            aria-labelledby={uidBase + "-matrix"}
          >
            <h2 id={uidBase + "-matrix"} className="visually-hidden">
              Matriz do instrumento
            </h2>
            <div className="pz-switch" role="group" aria-label="Dimensão">
              {[1, 2].map((a) => (
                <button
                  type="button"
                  key={a}
                  className={`pz-switch-item axis-${a}`}
                  aria-pressed={axis === a}
                  onClick={() => setOpenAxis(a)}
                >
                  <span className="pz-switch-icon" aria-hidden>
                    <Icon name={axisIcon(a)} size={20} />
                  </span>
                  <span className="pz-switch-text">
                    <small>Dimensão {a}</small>
                    <strong>{axisName(a)}</strong>
                  </span>
                  <span className="pz-switch-count">
                    {reviewedCount(a)}/{data.length}
                    <span className="visually-hidden"> níveis revisados</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="pz-matrix-body">
              <ol
                className="pz-ladder"
                role="group"
                aria-label={"Níveis da matriz · " + axisName(axis)}
              >
                {data.map((lv, n) => {
                  const reviewed = !!draft.reviewed[n + "-" + axis];
                  return (
                    <li key={n}>
                      <button
                        type="button"
                        className={`${level === n ? "is-current" : ""} ${reviewed ? "is-done" : ""}`}
                        aria-pressed={level === n}
                        onClick={() => setLevels({ ...levels, [axis]: n })}
                      >
                        <span className="pz-ladder-num" aria-hidden>
                          {reviewed ? <Icon name="check" size={18} /> : n + 1}
                        </span>
                        <span className="pz-ladder-text">
                          <strong>
                            Nível {n + 1}
                            <span className="visually-hidden">
                              {" · " + lv.title}
                              {reviewed ? " (revisado)" : ""}
                            </span>
                          </strong>
                          <small aria-hidden>{lv.title}</small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>

              <div className="pz-level" key={levelKey}>
                <header className="pz-level-head">
                  <p className="pz-kicker">
                    Nível {level + 1} de {data.length} · {axisName(axis)}
                  </p>
                  <h3>{l.title}</h3>
                  <span className={`pz-level-state ${draft.reviewed[levelKey] ? "is-done" : ""}`}>
                    <Icon name={draft.reviewed[levelKey] ? "check_circle" : "pending"} size={16} />
                    {draft.reviewed[levelKey] ? "Revisado nesta leitura" : "A revisar nesta leitura"}
                  </span>
                </header>

                <details className="pz-focus">
                  <summary>
                    <Icon name="menu_book" size={18} />
                    <span>
                      <strong>Foco pedagógico</strong>
                      <span className="pz-focus-sum">
                        {l.columns[0][0]}
                        {l.columns[0].length > 1 && ` e mais ${l.columns[0].length - 1}`}
                      </span>
                    </span>
                    <Icon name="expand_more" size={18} className="pz-chev" />
                  </summary>
                  <ul>
                    {l.columns[0].map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                </details>

                <ol className="pz-criteria">
                  {l.columns[axis].map((text, i) => {
                    const k = level + "-" + axis + "-" + i;
                    const c = draft.contents[k] || { state: "Não observado" };
                    const save = (patch: Partial<MapContent>) =>
                      onDraft({
                        ...draft,
                        contents: { ...draft.contents, [k]: { ...c, ...patch } },
                      });
                    const fid = uidBase + "-" + k;
                    return (
                      <li
                        key={k}
                        className={`pz-criterion tone-${stateTone[c.state] || "neutral"}`}
                      >
                        <fieldset>
                          <legend className="pz-criterion-text">
                            <span className="pz-criterion-n" aria-hidden>
                              {i + 1}
                            </span>
                            {text}
                          </legend>
                          <div className="pz-states">
                            {mapStates.map((s) => (
                              <label
                                key={s}
                                className={`pz-state tone-${stateTone[s]} ${c.state === s ? "is-on" : ""}`}
                              >
                                <input
                                  type="radio"
                                  name={fid}
                                  value={s}
                                  checked={c.state === s}
                                  onChange={() => save({ state: s })}
                                />
                                <span className="pz-state-dot" aria-hidden />
                                {s}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                        {c.state === "Não aplicável" && (
                          <MapException
                            content={c}
                            savedNote={str(obj(obj(savedContents[k]).validation).note)}
                            onChange={save}
                          />
                        )}
                      </li>
                    );
                  })}
                </ol>

                <label className={`pz-confirm ${draft.reviewed[levelKey] ? "is-checked" : ""}`}>
                  <input
                    type="checkbox"
                    checked={!!draft.reviewed[levelKey]}
                    onChange={(e) =>
                      onDraft({
                        ...draft,
                        reviewed: { ...draft.reviewed, [levelKey]: e.target.checked },
                      })
                    }
                  />
                  <span className="pz-confirm-box" aria-hidden>
                    <Icon name="check" size={18} />
                  </span>
                  <span>
                    <strong>Revisei os conteúdos deste nível nesta dimensão</strong>
                    <small>
                      Nível {level + 1} · {axisName(axis)}
                    </small>
                  </span>
                </label>

                <details className="pz-focus is-plain">
                  <summary>
                    <Icon name="trending_up" size={18} />
                    <span>
                      <strong>Indicadores de progressão do Nível {level + 1}</strong>
                    </span>
                    <Icon name="expand_more" size={18} className="pz-chev" />
                  </summary>
                  <ul>
                    {l.columns[3].map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                </details>
              </div>
            </div>

            <label className="field pz-notes">
              <span>Evidências e próximos passos · {axisName(axis)}</span>
              <textarea
                rows={3}
                placeholder="O que foi observado e o que vem a seguir nesta dimensão."
                value={draft.notes[axis] || ""}
                onChange={(e) =>
                  onDraft({ ...draft, notes: { ...draft.notes, [axis]: e.target.value } })
                }
              />
            </label>
          </section>

          <button type="button" className="pz-btn is-primary m-only pz-wide" onClick={onReview}>
            <Icon name="task_alt" size={20} />
            Revisar mapa completo
          </button>
        </div>

        <aside className="pz-aside" aria-label="Leitura salva e histórico">
          <SideCard icon="hub" title="Leitura salva" tone="blue">
            {[1, 2].map((a) => {
              const counts = stateCounts(savedContents, a);
              return (
                <div key={a} className={`pz-saved axis-${a}`}>
                  <p className="pz-saved-name">
                    <Icon name={axisIcon(a)} size={16} />
                    {axisName(a)}
                  </p>
                  {counts.length ? (
                    <ul className="pz-saved-counts">
                      {counts.map(([s, n]) => (
                        <li key={s}>
                          <StateTag state={s} />
                          <strong>{n}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="pz-muted">Nenhum conteúdo observado.</p>
                  )}
                </div>
              );
            })}
            {exceptions > 0 && (
              <p className="pz-muted">
                {exceptions === 1
                  ? "1 conteúdo não aplicável"
                  : exceptions + " conteúdos não aplicáveis"}
              </p>
            )}
          </SideCard>

          <SideCard icon="palette" title="Estados de cada conteúdo">
            <ul className="pz-legend">
              {mapStates.map((s) => (
                <li key={s} className={`tone-${stateTone[s]}`}>
                  <span className="pz-state-dot" aria-hidden />
                  {s}
                </li>
              ))}
            </ul>
            <p className="pz-note">
              <Icon name="info" size={16} />
              Para salvar, revise os cinco níveis nas duas dimensões. Itens sem
              evidência podem ficar Não observado. Cada revisão gera nova
              versão; a anterior fica no histórico.
            </p>
          </SideCard>

          <SideCard
            icon="timeline"
            title="Histórico de leituras"
            id="map-history"
            meta={
              history.length === 1
                ? "1 versão"
                : history.length
                  ? history.length + " versões"
                  : "Nenhuma"
            }
          >
            {history.length ? (
              <ol className="pz-versions">
                {history.map((m, i) => (
                  <li key={i} className={i === 0 ? "is-current" : ""}>
                    <details>
                      <summary>
                        <span className="pz-version-dot" aria-hidden />
                        <span className="pz-version-text">
                          <strong>
                            Versão {str(m.version)}
                            {i === 0 ? " · vigente" : ""}
                          </strong>
                          <small>
                            {dateLabel(str(m.date))} · {str(m.author)}
                          </small>
                        </span>
                        <Icon name="expand_more" size={18} className="pz-chev" />
                      </summary>
                      <div className="lp-rec-topics pz-version-body">{archive(m)}</div>
                    </details>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="pz-muted">
                A primeira revisão completa cria a versão 1.
              </p>
            )}
          </SideCard>
        </aside>
      </div>
    </div>
  );
}

/**
 * Detalhes de "Não aplicável": aparecem só para o conteúdo marcado assim.
 * Abertos enquanto faltam dados; completos, ficam resumidos (editar sob demanda).
 */
function MapException({
  content: c,
  savedNote,
  onChange,
}: {
  content: MapContent;
  savedNote: string;
  onChange: (patch: Partial<MapContent>) => void;
}) {
  const incomplete =
    !c.reason?.trim() || (c.duration !== "Permanente" && !c.review);
  const [open] = useState(incomplete);
  return (
    <details className="lp-map-exception" open={open || undefined}>
      <summary>
        <Icon name="verified_user" size={16} />
        <span className="lp-map-exception-status">
          {exceptionStatus({ ...c })}
          {savedNote ? " · " + savedNote : ""}
        </span>
        <span className="lp-map-exception-sum">
          {c.reason?.trim()
            ? (c.duration || "Temporária") +
              (c.duration !== "Permanente" && c.review
                ? " até " + dateLabel(c.review)
                : "")
            : "Justificativa pendente"}
        </span>
        <span className="lp-map-exception-edit">
          Detalhes
          <Icon name="expand_more" size={16} />
        </span>
      </summary>
      <div className="lp-map-exception-body">
        <p className="lp-rec-muted">
          Não aplicável não significa reprovação: registra um contexto que a
          Coordenação valida.
        </p>
        <label className="field">
          <span>Justificativa</span>
          <textarea
            rows={2}
            value={c.reason || ""}
            onChange={(e) => onChange({ reason: e.target.value })}
          />
        </label>
        <div className="lp-map-exception-row">
          <label className="field">
            <span>Vigência</span>
            <select
              value={c.duration || "Temporária"}
              onChange={(e) => onChange({ duration: e.target.value })}
            >
              <option>Temporária</option>
              <option>Permanente</option>
            </select>
          </label>
          {c.duration !== "Permanente" && (
            <label className="field">
              <span>Revisão prevista</span>
              <input
                type="date"
                value={c.review || ""}
                onChange={(e) => onChange({ review: e.target.value })}
              />
            </label>
          )}
        </div>
      </div>
    </details>
  );
}
