"use client";
/**
 * P-08 · Mapa de nivelamento (composição Stitch).
 * Matriz oficial do instrumento: dimensões Conteúdo Musical e Conteúdo
 * Técnico, cinco níveis de referência e leitura por conteúdo. Não há nível
 * geral, média, nota ou percentual: cada conteúdo guarda sua própria leitura.
 * Rascunho, revisão obrigatória, exceções "Não aplicável" e versões seguem
 * as regras de learning.tsx (esta tela só organiza a apresentação).
 */
import { RecordHero } from "./record-hero";
import { useId, useState, type ReactNode } from "react";
import { exceptionStatus } from "@/domain/closure";
import type { Person } from "@/domain/models";
import { author, obj, str, versions } from "@/domain/records";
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
  return (
    <div className="lp-rec lp-rec-map tmv ds-scope">
      <RecordHero
        title="Mapa de Nivelamento"
        lead="Matriz formativa oficial do instrumento. Cada conteúdo tem sua própria leitura; não existe nível geral do aluno."
        journey={{ j: p.id }}
        person={p}
        meta={
          <span>
            <Icon name="person" size={16} />
            {author}
          </span>
        }
      >
        <ul className="trw-facts" aria-label="Sobre a leitura">
          <li>
            <Icon name="hub" size={18} />
            <span>
              <strong>Leitura por dimensão</strong> · sem nível geral
            </span>
          </li>
          <li>
            <Icon name="history_edu" size={18} />
            <span>
              {saved ? (
                <>
                  <strong>Versão {str(saved.version)}</strong> vigente ·{" "}
                  {dateLabel(str(saved.date))}
                </>
              ) : (
                "Sem leitura salva"
              )}
            </span>
          </li>
          <li>
            <Icon name="task_alt" size={18} />
            <span>
              <strong>
                {totalReviewed} de {data.length * 2}
              </strong>{" "}
              níveis revisados nesta leitura
            </span>
          </li>
        </ul>
      </RecordHero>

      <section className="tmv-summary" aria-labelledby="map-summary-title">
        <h2 id="map-summary-title" className="tmv-section-title">
          <Icon name="hub" size={22} />
          Leitura curricular atual
        </h2>
        <div className="tmv-summary-grid">
          {[1, 2].map((axis) => {
            const counts = stateCounts(savedContents, axis);
            return (
              <button
                type="button"
                key={axis}
                className={`tmv-dim-card axis-${axis} ${openAxis === axis ? "is-active" : ""}`}
                // A4: só aponta para o painel quando ele existe no DOM.
                aria-controls={
                  openAxis === axis ? uidBase + "-axis-" + axis : undefined
                }
                onClick={() => setOpenAxis(axis)}
              >
                <span className="tmv-dim-icon" aria-hidden>
                  <Icon name={axisIcon(axis)} size={22} />
                </span>
                <span className="tmv-dim-text">
                  <span className="tmv-dim-kicker">Dimensão {axis}</span>
                  <strong>{axisName(axis)}</strong>
                  <span className="tmv-dim-states">
                    {counts.length ? (
                      counts.map(([s, n]) => (
                        <span key={s} className="tmv-count">
                          <StateTag state={s} />
                          <strong>{n}</strong>
                        </span>
                      ))
                    ) : (
                      <span className="tmv-muted">
                        Nenhum conteúdo observado na leitura salva
                      </span>
                    )}
                  </span>
                </span>
                <span className="tmv-dim-go" aria-hidden>
                  {openAxis === axis ? "Aberta abaixo" : "Abrir"}
                  <Icon name="arrow_downward" size={16} />
                </span>
              </button>
            );
          })}
          <div className="tmv-dim-card is-static">
            <span className="tmv-dim-icon" aria-hidden>
              <Icon name="history_edu" size={22} />
            </span>
            <span className="tmv-dim-text">
              <span className="tmv-dim-kicker">Registro da leitura</span>
              <strong>
                {saved ? "Versão " + str(saved.version) : "Sem leitura salva"}
              </strong>
              <span className="tmv-muted">
                {saved
                  ? dateLabel(str(saved.date)) + " · " + str(saved.author)
                  : "A primeira revisão completa cria a versão 1."}
              </span>
              {exceptions > 0 && (
                <span className="tmv-muted">
                  {exceptions === 1
                    ? "1 conteúdo não aplicável"
                    : exceptions + " conteúdos não aplicáveis"}
                </span>
              )}
            </span>
          </div>
        </div>
      </section>

      <div className="tmv-toolbar">
        <span className={`lp-map-draft ${draftError ? "is-error" : ""}`}>
          <Icon name={draftError ? "cloud_off" : "cloud_done"} size={18} />
          {draftError ? "Rascunho não salvo" : "Rascunho salvo"}
        </span>
        <ul className="tmv-legend" aria-label="Estados de cada conteúdo">
          {mapStates.map((s) => (
            <li key={s} className={`tone-${stateTone[s]}`}>
              <span className="tmv-legend-dot" aria-hidden />
              {s}
            </li>
          ))}
        </ul>
        <span className="tmv-toolbar-actions">
          <a className="lp-rec-soft-button" href="#map-history">
            <Icon name="history" size={18} />
            Histórico de leituras
          </a>
          <button
            type="button"
            className="lp-rec-primary d-only"
            onClick={onReview}
          >
            <Icon name="task_alt" size={20} />
            Revisar mapa completo
          </button>
        </span>
      </div>
      {draftError && (
        <p role="alert" className="error">
          {draftError}
        </p>
      )}

      {[1, 2].map((axis) => {
        const open = openAxis === axis;
        const level = levels[axis] ?? 0;
        const l = data[level];
        const panelId = uidBase + "-axis-" + axis;
        const done = reviewedCount(axis);
        return (
          <section
            key={axis}
            className={`tmv-dim axis-${axis} ${open ? "is-open" : ""}`}
            aria-labelledby={panelId + "-title"}
          >
            <button
              type="button"
              className="tmv-dim-head"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpenAxis(open ? 0 : axis)}
            >
              <span className="tmv-dim-icon" aria-hidden>
                <Icon name={axisIcon(axis)} size={22} />
              </span>
              <span className="tmv-dim-title">
                <small>Dimensão {axis}</small>
                <strong id={panelId + "-title"}>{axisName(axis)}</strong>
              </span>
              <span
                className={`tmv-dim-progress ${done === data.length ? "is-done" : ""}`}
              >
                <Icon
                  name={done === data.length ? "check_circle" : "pending"}
                  size={16}
                />
                {done} de {data.length} níveis revisados nesta leitura
              </span>
              <Icon name={open ? "expand_less" : "expand_more"} size={24} />
            </button>
            {open && (
              <div className="tmv-dim-body" id={panelId}>
                <p className="tmv-label">
                  Níveis da matriz · escolha o nível para consultar e registrar
                </p>
                <ol
                  className="tmv-levels"
                  role="group"
                  aria-label={"Níveis da matriz · " + axisName(axis)}
                >
                  {data.map((lv, n) => {
                    const reviewed = !!draft.reviewed[n + "-" + axis];
                    return (
                      <li
                        key={n}
                        className={`${level === n ? "is-current" : ""} ${reviewed ? "is-done" : ""}`}
                      >
                        <button
                          type="button"
                          aria-pressed={level === n}
                          onClick={() => setLevels({ ...levels, [axis]: n })}
                        >
                          <span className="tmv-level-num" aria-hidden>
                            {reviewed && level !== n ? (
                              <Icon name="check" size={18} />
                            ) : (
                              n + 1
                            )}
                          </span>
                          <span className="tmv-level-text">
                            <span className="tmv-level-n">
                              Nível {n + 1}
                              <span className="visually-hidden">
                                {" · " + lv.title}
                                {reviewed ? " (revisado)" : ""}
                              </span>
                            </span>
                            <span className="tmv-level-t" aria-hidden>
                              {lv.title}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>

                <details className="tmv-focus" key={"focus-" + level}>
                  <summary>
                    <span className="tmv-focus-icon" aria-hidden>
                      <Icon name="menu_book" size={20} />
                    </span>
                    <span className="tmv-focus-text">
                      <strong>
                        Foco pedagógico · Nível {level + 1} · {l.title}
                      </strong>
                      <span>
                        {l.columns[0][0]}
                        {l.columns[0].length > 1 &&
                          ` e mais ${l.columns[0].length - 1}`}
                      </span>
                    </span>
                    <span className="tmv-chev">
                      <span className="visually-hidden">Ver foco completo</span>
                      <Icon name="expand_more" size={20} />
                    </span>
                  </summary>
                  <ul>
                    {l.columns[0].map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                </details>

                <div className="tmv-criteria-head">
                  <h3>
                    Conteúdos de {axisName(axis)} · Nível {level + 1}
                  </h3>
                  <span className="tmv-muted">
                    Leitura por conteúdo, sustentada pelo que foi observado.
                  </span>
                </div>
                <ul className="tmv-criteria">
                  {l.columns[axis].map((text, i) => {
                    const k = level + "-" + axis + "-" + i;
                    const c = draft.contents[k] || { state: "Não observado" };
                    const save = (patch: Partial<MapContent>) =>
                      onDraft({
                        ...draft,
                        contents: {
                          ...draft.contents,
                          [k]: { ...c, ...patch },
                        },
                      });
                    const fid = uidBase + "-" + k;
                    return (
                      <li
                        className={`tmv-criterion tone-${stateTone[c.state] || "neutral"}`}
                        key={k}
                      >
                        <div className="tmv-criterion-row">
                          <span className="tmv-criterion-n" aria-hidden>
                            {i + 1}
                          </span>
                          <label htmlFor={fid} className="tmv-criterion-text">
                            {text}
                          </label>
                          <span
                            className={`lp-map-select tmv-select tone-${stateTone[c.state] || "neutral"}`}
                          >
                            <select
                              id={fid}
                              value={c.state}
                              onChange={(e) => save({ state: e.target.value })}
                            >
                              {mapStates.map((s) => (
                                <option key={s}>{s}</option>
                              ))}
                            </select>
                            <Icon name="expand_more" size={18} />
                          </span>
                        </div>
                        {c.state === "Não aplicável" && (
                          <MapException
                            content={c}
                            savedNote={str(
                              obj(obj(savedContents[k]).validation).note,
                            )}
                            onChange={save}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>

                <label
                  className={`tmv-check ${draft.reviewed[level + "-" + axis] ? "is-checked" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={!!draft.reviewed[level + "-" + axis]}
                    onChange={(e) =>
                      onDraft({
                        ...draft,
                        reviewed: {
                          ...draft.reviewed,
                          [level + "-" + axis]: e.target.checked,
                        },
                      })
                    }
                  />
                  <span className="tmv-check-box" aria-hidden>
                    <Icon name="check" size={18} />
                  </span>
                  <span className="tmv-check-text">
                    <strong>
                      Revisei os conteúdos deste nível nesta dimensão
                    </strong>
                    <small>
                      Nível {level + 1} · {axisName(axis)}
                    </small>
                  </span>
                </label>

                <details className="tmv-more">
                  <summary>
                    <Icon name="trending_up" size={18} />
                    Indicadores de progressão do Nível {level + 1}
                    <Icon name="expand_more" size={18} className="tmv-chev" />
                  </summary>
                  <ul>
                    {l.columns[3].map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                </details>
                <label className="field tmv-notes">
                  <span>Evidências e próximos passos desta dimensão</span>
                  <textarea
                    rows={3}
                    placeholder="O que foi observado e o que vem a seguir nesta dimensão."
                    value={draft.notes[axis] || ""}
                    onChange={(e) =>
                      onDraft({
                        ...draft,
                        notes: { ...draft.notes, [axis]: e.target.value },
                      })
                    }
                  />
                </label>
              </div>
            )}
          </section>
        );
      })}

      <button
        type="button"
        className="lp-rec-primary m-only lp-map-mobile-save"
        onClick={onReview}
      >
        <Icon name="task_alt" size={20} />
        Revisar mapa completo
      </button>
      <p className="tmv-footnote">
        <Icon name="info" size={18} />
        Para salvar, revise os cinco níveis nas duas dimensões. Itens sem
        evidência podem permanecer Não observado. Cada revisão gera nova versão;
        a anterior fica no histórico.
      </p>

      <details className="tmv-history" id="map-history">
        <summary>
          <span className="tmv-dim-icon" aria-hidden>
            <Icon name="timeline" size={22} />
          </span>
          <h2>Histórico de leituras</h2>
          <span className="tmv-muted">
            {saved
              ? versions(saved).length === 1
                ? "1 versão"
                : versions(saved).length + " versões"
              : "Nenhuma versão"}
          </span>
          <Icon name="expand_more" size={22} className="tmv-chev" />
        </summary>
        {saved ? (
          <ol className="tmv-versions">
            {versions(saved).map((m, i) => (
              <li key={i} className={i === 0 ? "is-current" : ""}>
                <details>
                  <summary>
                    <span className="tmv-version-dot" aria-hidden />
                    <span className="tmv-version-text">
                      <strong>
                        Versão {str(m.version)}
                        {i === 0 ? " · vigente" : ""}
                      </strong>
                      <small>
                        {dateLabel(str(m.date))} · {str(m.author)}
                      </small>
                    </span>
                    <Icon name="expand_more" size={18} className="tmv-chev" />
                  </summary>
                  <div className="lp-rec-topics tmv-version-body">
                    {archive(m)}
                  </div>
                </details>
              </li>
            ))}
          </ol>
        ) : (
          <p className="tmv-muted tmv-history-empty">
            Nenhuma leitura salva ainda.
          </p>
        )}
      </details>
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
