"use client";
/**
 * P-08 · Mapa de nivelamento (composição Stitch).
 * Matriz oficial do instrumento: dimensões Conteúdo Musical e Conteúdo
 * Técnico, cinco níveis de referência e leitura por conteúdo. Não há nível
 * geral, média, nota ou percentual: cada conteúdo guarda sua própria leitura.
 * Rascunho, revisão obrigatória, exceções "Não aplicável" e versões seguem
 * as regras de learning.tsx (esta tela só organiza a apresentação).
 */
import { useId, useState, type ReactNode } from "react";
import { exceptionStatus } from "@/domain/closure";
import type { Person } from "@/domain/models";
import { author, obj, str, versions } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import { Icon } from "@/components/atoms/icon";
import {
  RecordIdentity,
  RecordTitle,
  RecordTop,
  SoftChip,
} from "@/components/molecules/record-layout";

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
  return (
    <div className="lp-rec lp-rec-map ds-scope">
      <RecordTop
        crumbs={["Professor", "Meus alunos", p.name, "Mapa de nivelamento"]}
        journey={{ j: p.id }}
        reverse
      />
      <RecordTitle
        title="Mapa de Nivelamento"
        icon="hub"
        chip={<SoftChip tone="blue">Leitura por dimensão</SoftChip>}
        lead="Matriz formativa oficial do instrumento. Cada conteúdo tem sua própria leitura; não existe nível geral do aluno."
      />
      <RecordIdentity person={p} note={author} />

      <section
        className="lp-rec-card lp-map-summary"
        aria-labelledby="map-summary-title"
      >
        <h2 id="map-summary-title">
          <Icon name="hub" size={22} />
          Leitura curricular atual
        </h2>
        <div className="lp-map-summary-grid">
          {[1, 2].map((axis) => {
            const counts = stateCounts(savedContents, axis);
            return (
              <button
                type="button"
                key={axis}
                className={`lp-map-dim-card ${openAxis === axis ? "is-active" : ""}`}
                // A4: só aponta para o painel quando ele existe no DOM.
                aria-controls={
                  openAxis === axis ? uidBase + "-axis-" + axis : undefined
                }
                onClick={() => setOpenAxis(axis)}
              >
                <span className="lp-map-dim-kicker">
                  <Icon name={axisIcon(axis)} size={16} />
                  {axis}. {axisName(axis)}
                </span>
                <span className="lp-map-dim-states">
                  {counts.length ? (
                    counts.map(([s, n]) => (
                      <span key={s} className="lp-map-count">
                        <StateTag state={s} />
                        <strong>{n}</strong>
                      </span>
                    ))
                  ) : (
                    <span className="lp-rec-muted">
                      Nenhum conteúdo observado na leitura salva
                    </span>
                  )}
                </span>
              </button>
            );
          })}
          <div className="lp-map-dim-card is-static">
            <span className="lp-map-dim-kicker">
              <Icon name="history_edu" size={16} />
              Registro da leitura
            </span>
            <strong className="lp-map-dim-value">
              {saved ? "Versão " + str(saved.version) : "Sem leitura salva"}
            </strong>
            <span className="lp-rec-muted">
              {saved
                ? dateLabel(str(saved.date)) + " · " + str(saved.author)
                : "A primeira revisão completa cria a versão 1."}
            </span>
            {exceptions > 0 && (
              <span className="lp-rec-muted">
                {exceptions === 1
                  ? "1 conteúdo não aplicável"
                  : exceptions + " conteúdos não aplicáveis"}
              </span>
            )}
          </div>
        </div>
      </section>

      <div className="lp-rec-card lp-map-toolbar">
        <span className={`lp-map-draft ${draftError ? "is-error" : ""}`}>
          <Icon name={draftError ? "cloud_off" : "cloud_done"} size={18} />
          {draftError ? "Rascunho não salvo" : "Rascunho salvo"}
        </span>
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
        return (
          <section
            key={axis}
            className={`lp-rec-card lp-map-dim ${open ? "is-open" : ""}`}
            aria-labelledby={panelId + "-title"}
          >
            <button
              type="button"
              className="lp-map-dim-head"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpenAxis(open ? 0 : axis)}
            >
              <span className="lp-map-dim-num" aria-hidden>
                {axis}
              </span>
              <span className="lp-map-dim-title">
                <strong id={panelId + "-title"}>{axisName(axis)}</strong>
                <small>
                  {reviewedCount(axis)} de {data.length} níveis revisados nesta
                  leitura
                </small>
              </span>
              <Icon name={open ? "expand_less" : "expand_more"} size={22} />
            </button>
            {open && (
              <div className="lp-map-dim-body" id={panelId}>
                <p className="ds-label">
                  Níveis da matriz · escolha o nível para consultar e registrar
                </p>
                <div
                  className="lp-map-ruler"
                  role="group"
                  aria-label={"Níveis da matriz · " + axisName(axis)}
                >
                  {data.map((lv, n) => (
                    <button
                      type="button"
                      key={n}
                      aria-pressed={level === n}
                      onClick={() => setLevels({ ...levels, [axis]: n })}
                    >
                      <span className="lp-map-ruler-n">
                        Nível {n + 1}
                        {draft.reviewed[n + "-" + axis] && (
                          <Icon
                            name="check_circle"
                            size={16}
                            className="lp-map-ruler-check"
                          />
                        )}
                        <span className="visually-hidden">
                          {" · " + lv.title}
                          {draft.reviewed[n + "-" + axis] ? " (revisado)" : ""}
                        </span>
                      </span>
                      <span className="lp-map-ruler-t" aria-hidden>
                        {lv.title}
                      </span>
                    </button>
                  ))}
                </div>
                <details className="lp-map-focus" key={"focus-" + level}>
                  <summary>
                    <Icon name="menu_book" size={20} />
                    <span className="lp-map-focus-text">
                      <strong>
                        Foco pedagógico · Nível {level + 1} · {l.title}
                      </strong>
                      <span className="lp-map-focus-preview">
                        {l.columns[0][0]}
                        {l.columns[0].length > 1 &&
                          ` e mais ${l.columns[0].length - 1}`}
                      </span>
                    </span>
                    <span className="lp-map-focus-more">
                      <span className="visually-hidden">Ver foco completo</span>
                      <Icon name="expand_more" size={18} />
                    </span>
                  </summary>
                  <ul>
                    {l.columns[0].map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                </details>
                <div className="lp-map-criteria-head">
                  <h3>
                    Conteúdos de {axisName(axis)} · Nível {level + 1}
                  </h3>
                  <span className="lp-rec-muted">
                    Leitura por conteúdo, sustentada pelo que foi observado.
                  </span>
                </div>
                <ul className="lp-map-criteria">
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
                      <li className="lp-map-criterion" key={k}>
                        <div className="lp-map-criterion-row">
                          <label
                            htmlFor={fid}
                            className="lp-map-criterion-text"
                          >
                            {text}
                          </label>
                          <span
                            className={`lp-map-select tone-${stateTone[c.state] || "neutral"}`}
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
                <label className="lp-map-check">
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
                  <span>Revisei os conteúdos deste nível nesta dimensão</span>
                </label>
                <details className="lp-rec-more lp-map-indicators">
                  <summary>
                    Indicadores de progressão do Nível {level + 1}
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <ul>
                    {l.columns[3].map((text, i) => (
                      <li key={i}>{text}</li>
                    ))}
                  </ul>
                </details>
                <label className="field lp-map-notes">
                  <span>Evidências e próximos passos desta dimensão</span>
                  <textarea
                    rows={3}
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
      <p className="lp-rec-footnote">
        <Icon name="info" size={16} />
        Para salvar, revise os cinco níveis nas duas dimensões. Itens sem
        evidência podem permanecer Não observado. Cada revisão gera nova versão;
        a anterior fica no histórico.
      </p>

      <details className="lp-rec-card lp-map-history" id="map-history">
        <summary>
          <h2>
            <Icon name="timeline" size={22} />
            Histórico de leituras
          </h2>
          <span className="lp-rec-muted">
            {saved
              ? versions(saved).length === 1
                ? "1 versão"
                : versions(saved).length + " versões"
              : "Nenhuma versão"}
          </span>
          <Icon name="expand_more" size={20} className="lp-ctx-caret" />
        </summary>
        {saved ? (
          <ol className="lp-map-timeline">
            {versions(saved).map((m, i) => (
              <li key={i}>
                <details>
                  <summary>
                    <span className="lp-dot" aria-hidden />
                    <span className="lp-map-timeline-text">
                      <strong>
                        Versão {str(m.version)}
                        {i === 0 ? " · vigente" : ""}
                      </strong>
                      <small>
                        {dateLabel(str(m.date))} · {str(m.author)}
                      </small>
                    </span>
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <div className="lp-rec-topics">{archive(m)}</div>
                </details>
              </li>
            ))}
          </ol>
        ) : (
          <p className="lp-rec-muted">Nenhuma leitura salva ainda.</p>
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
