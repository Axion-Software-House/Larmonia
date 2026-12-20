"use client";
/**
 * P-16 · Evolução da Criança (Iniciação Musical · MISA) — composição Stitch final.
 * NÃO é nivelamento: sem níveis, nota, percentual, média ou passagem automática.
 * A etapa (IM1/IM2/IM3) vem da matrícula (núcleo da Jornada). Cada observação
 * continua ligada a uma das referências oficiais da etapa, com data, resposta
 * observada e mediação; por decisão da Direção (27/09/2026) ganha também, de
 * forma opcional, o próximo convite e as dimensões MISA observadas (Movimento,
 * Interação, Som, Acolhimento). Nenhuma dimensão é obrigatória. Edição só da
 * própria observação, com versão anterior preservada.
 */
import { ScreenHero } from "@/features/institutional/screen-hero";
import { useEffect, useState } from "react";
import pedagogy from "@/data/pedagogy.json";
import { useDraft } from "@/infrastructure/use-draft";
import { list, str, type RecordData } from "@/domain/records";
import { useRef } from "react";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import {
  observacaoComoRegistro,
  type LeituraMomentoServidor,
  type ObservacaoMisaServidor,
} from "@/domain/professor-servidor";
import { PageLoading } from "@/components/molecules/page-loading";
import { usePessoaDaJornada } from "./servidor";
import { dateLabel } from "@/domain/selectors";
import { RecordForm } from "@/components/organisms/record-form";
import { SoftChip } from "@/components/molecules/record-layout";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";
import { RecordHero } from "./record-hero";

const im = pedagogy.im as Record<
  string,
  { age: string; summary: string; refs: string[] }
>;
/** As quatro dimensões oficiais MISA (sem níveis). */
export const misa = [
  {
    key: "Movimento",
    letter: "M",
    tone: "blue",
    text: "Participação corporal nas propostas musicais.",
  },
  {
    key: "Interação",
    letter: "I",
    tone: "orange",
    text: "Relação com o adulto, o grupo e os convites.",
  },
  {
    key: "Som",
    letter: "S",
    tone: "yellow",
    text: "Respostas e explorações sonoras.",
  },
  {
    key: "Acolhimento",
    letter: "A",
    tone: "neutral",
    text: "O que favorece segurança e participação.",
  },
] as const;
const dimsOf = (r: RecordData) =>
  Array.isArray(r.dimensions) ? (r.dimensions as string[]) : [];
const sortRecent = (a: RecordData, b: RecordData) =>
  str(b.date).localeCompare(str(a.date)) || str(b.at).localeCompare(str(a.at));

function DimTags({ dims }: { dims: string[] }) {
  if (!dims.length) return null;
  return (
    <span className="lp-evo-dims">
      {dims.map((d) => (
        <span
          key={d}
          className={`lp-evo-dim tone-${misa.find((m) => m.key === d)?.tone || "neutral"}`}
        >
          {d}
        </span>
      ))}
    </span>
  );
}

function Triad({ r }: { r: RecordData }) {
  return (
    <div className="lp-evo-triad">
      <div>
        <p className="lp-evo-triad-label">
          <Icon name="visibility" size={16} />
          Resposta observada
        </p>
        <p>{str(r.text)}</p>
      </div>
      <div>
        <p className="lp-evo-triad-label">
          <Icon name="tune" size={16} />
          Mediação
        </p>
        <p>{str(r.support) || "Não registrada"}</p>
      </div>
      <div className="is-next">
        <p className="lp-evo-triad-label">
          <Icon name="redeem" size={16} />
          Próximo convite
        </p>
        <p>{str(r.next) || "Não registrado"}</p>
      </div>
    </div>
  );
}

export function EvolutionView({
  personId,
  readOnly = false,
}: {
  personId: string;
  readOnly?: boolean;
}) {
  // F2 (09/12/2026): Jornada, observações (ESC-08) e Momento Atual do
  // servidor; gravação por POST /api/professor/jornadas/{j}/misa/, com versão
  // esperada e chave de operação. O uso definitivo da MISA depende da
  // homologação da Coordenação (regra 10): sem ela, o servidor recusa.
  const pessoa = usePessoaDaJornada(personId || undefined);
  const obs = useLeitura<ObservacaoMisaServidor[]>(personId ? `/api/professor/jornadas/${personId}/misa/` : null);
  const momento = useLeitura<LeituraMomentoServidor>(personId ? `/api/professor/jornadas/${personId}/momento-atual/` : null);
  const hoje = useHojeServidor();
  const chave = useRef(novaChave());
  const p = pessoa.person;
  const stage = pessoa.etapa?.match(/IM[123]/)?.[0];
  const today = hoje?.iso || momento.dados?.dataReferencia || "";
  const titular = pessoa.titular;
  const [editing, setEditing] = useState<string | null>(null);
  const view = useDraft("evolution-view:" + personId, { dim: "Todas" });
  // Celular: dimensões recolhidas (toque para ver), como na referência.
  useEffect(() => {
    try {
      if (window.matchMedia("(max-width: 850px)").matches)
        document
          .querySelectorAll<HTMLDetailsElement>(".lp-evo-dimcard")
          .forEach((d) => (d.open = false));
    } catch {}
  }, []);
  if (!personId || pessoa.leitura.codigo === "E-PERM")
    return (
      <div className="lp-rec ds-scope">
        <h1 id="page-title" tabIndex={-1}>
          Evolução da criança
        </h1>
        <Empty>Jornada não encontrada.</Empty>
      </div>
    );
  if (!p || (stage && !obs.dados && !obs.erro))
    return (
      <div className="lp-rec ds-scope">
        <h1 id="page-title" tabIndex={-1}>
          Evolução da criança
        </h1>
        <PageLoading label="Abrindo a evolução da criança…" />
      </div>
    );
  if (!stage)
    return (
      <div className="lp-rec ds-scope">
        <ScreenHero
          title="Evolução da criança"
          lead="Esta Jornada não é de Iniciação Musical. A leitura do instrumento é feita no Mapa de Nivelamento."
        >
          <div className="tv-welcome-actions">
            <PortalLink
              screen="P-08"
              params={{ j: p.id }}
              className="tv-btn tv-btn-primary"
            >
              Consultar mapa do instrumento
              <Icon name="chevron_right" size={16} />
            </PortalLink>
          </div>
        </ScreenHero>
      </div>
    );
  const info = im[stage];
  const all = (obs.dados ?? []).map((o) => observacaoComoRegistro(o, p.id)) as RecordData[];
  const current = all.filter((r) => r.stage === stage).sort(sortRecent);
  const earlier = all.filter((r) => r.stage !== stage).sort(sortRecent);
  const old = all.find((r) => r.id === editing);
  const refIndex = old
    ? info.refs.indexOf(str(old.reference))
    : editing !== null && /^\d+$/.test(editing)
      ? Number(editing)
      : -1;
  const reference = info.refs[refIndex];
  const dim = view.value.dim;
  const history = current.filter(
    (r) => dim === "Todas" || dimsOf(r).includes(dim),
  );
  const mv = momento.dados?.vigente;
  const moment = mv ? { values: [mv.objetivo, mv.focoAtual] } : undefined;
  const observedRefs = info.refs.filter((ref) =>
    current.some((r) => r.reference === ref),
  ).length;
  return (
    <div className="lp-rec lp-rec-evo tpx-rec ds-scope">
      <RecordHero
        title="Evolução da criança"
        lead="Acompanhamento observacional na Iniciação Musical · MISA. Descritivo, sem níveis nem classificação."
        journey={{ j: p.id }}
        person={p}
        tools={
          !readOnly && (
            <a
              href="#evo-registrar"
              className="tv-btn tv-btn-primary tj-tool d-only"
              onClick={() => {
                const box = document.getElementById("evo-registrar");
                if (box instanceof HTMLDetailsElement) box.open = true;
              }}
            >
              <Icon name="add_circle" size={18} />
              Nova observação
            </a>
          )
        }
        tags={
          <>
            <span className="tj-tag">
              <Icon name="child_care" size={16} />
              Iniciação Musical · {stage} ({info.summary} · {info.age})
            </span>
            <span className="tj-tag">MISA</span>
            {p.age ? <span className="tj-tag">{p.age} anos</span> : null}
          </>
        }
        meta={
          <span>
            <Icon name="person" size={16} />
            {titular}
          </span>
        }
      />

      <div className="lp-rec-grid lp-evo-grid">
        <div className="lp-rec-main">
          <section
            className="lp-rec-card lp-evo-stage"
            aria-labelledby="evo-stage"
          >
            <div className="lp-evo-stage-head">
              <span className="lp-evo-stage-icon" aria-hidden>
                <Icon name="child_care" size={22} />
              </span>
              <div>
                <p className="lp-evo-eyebrow">Etapa da matrícula</p>
                <h2 id="evo-stage">
                  {stage} · {info.summary}
                </h2>
              </div>
              <SoftChip>{info.age}</SoftChip>
            </div>
            {moment?.values[1] && (
              <div className="lp-evo-moment">
                <p className="lp-evo-eyebrow">
                  <Icon name="psychology" size={16} />
                  Momento Atual · foco
                </p>
                <p>“{moment.values[1]}”</p>
              </div>
            )}
            <p className="lp-evo-note">
              Documentação descritiva e não classificatória. A etapa acompanha a
              matrícula; as observações não geram nota, percentual ou passagem
              automática. Nenhuma dimensão é obrigatória em uma observação.
            </p>
          </section>

          <section className="lp-evo-dims-sec" aria-labelledby="evo-misa">
            <div className="lp-evo-refs-head">
              <h2 id="evo-misa">
                <Icon name="interests" size={22} />
                Dimensões MISA
              </h2>
              <span className="lp-rec-muted d-only">
                Leitura pela observação mais recente de cada dimensão
              </span>
            </div>
            <div className="lp-evo-refs">
              {misa.map((m) => {
                const rows = current.filter((r) => dimsOf(r).includes(m.key));
                const last = rows[0];
                return (
                  <details
                    className="lp-rec-card lp-evo-ref lp-evo-dimcard"
                    key={m.key}
                    data-dim={m.key}
                    open={!!last || undefined}
                  >
                    <summary>
                      <span
                        className={`lp-evo-letter tone-${m.tone}`}
                        aria-hidden
                      >
                        {m.letter}
                      </span>
                      <span className="lp-evo-ref-title">
                        <strong>{m.key}</strong>
                        <small>
                          {last
                            ? `Última observação · ${dateLabel(str(last.date))}`
                            : m.text}
                        </small>
                      </span>
                      <Icon
                        name="expand_more"
                        size={20}
                        className="lp-evo-caret"
                      />
                    </summary>
                    <div className="lp-evo-ref-body">
                      {last ? (
                        <>
                          <p className="lp-evo-dim-ref">
                            <Icon name="category" size={16} />
                            {str(last.reference)} · {str(last.author)}
                          </p>
                          <Triad r={last} />
                          <button
                            type="button"
                            className="lp-link lp-evo-seeall"
                            onClick={() => {
                              view.save({ dim: m.key });
                              document
                                .getElementById("evo-hist")
                                ?.scrollIntoView({ block: "start" });
                            }}
                          >
                            Ver observações ({rows.length})
                            <Icon name="chevron_right" size={16} />
                          </button>
                        </>
                      ) : (
                        <p className="lp-rec-muted">
                          Ainda sem observação marcada nesta dimensão.
                        </p>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </section>

          <details className="lp-rec-card lp-evo-refbox">
            <summary>
              <span className="lp-evo-stage-icon" aria-hidden>
                <Icon name="category" size={22} />
              </span>
              <span className="lp-evo-ref-title">
                <strong>Referências da etapa {stage}</strong>
                <small>
                  {observedRefs}{" "}
                  {observedRefs === 1 ? "observada" : "observadas"} ·{" "}
                  {info.refs.length - observedRefs} ainda sem registro
                </small>
              </span>
              <span className="lp-link lp-evo-new-open d-only">
                Ver referências
              </span>
              <Icon name="expand_more" size={20} className="lp-evo-caret" />
            </summary>
            <div className="lp-evo-refs">
              {info.refs.map((ref, i) => {
                const rows = current.filter((r) => r.reference === ref);
                const last = rows[0];
                return (
                  <details className="lp-rec-card lp-evo-ref" key={ref}>
                    <summary>
                      <span className="lp-evo-ref-num" aria-hidden>
                        {i + 1}
                      </span>
                      <span className="lp-evo-ref-title">
                        <strong>{ref}</strong>
                        <small>
                          {last
                            ? `Última observação em ${dateLabel(str(last.date))} · ${rows.length} ${rows.length === 1 ? "registro" : "registros"}`
                            : "Ainda não observada"}
                        </small>
                      </span>
                      {last && <DimTags dims={dimsOf(last)} />}
                      <Icon
                        name="expand_more"
                        size={20}
                        className="lp-evo-caret"
                      />
                    </summary>
                    <div className="lp-evo-ref-body">
                      {last ? (
                        <Triad r={last} />
                      ) : (
                        <p className="lp-rec-muted">
                          Ainda não há observação registrada nesta referência.
                        </p>
                      )}
                      {!readOnly && (
                        <a
                          href="#evo-registrar"
                          className="lp-link"
                          onClick={() => setEditing(String(i))}
                        >
                          <Icon name="edit_note" size={18} />
                          Registrar observação nesta referência
                        </a>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </details>

          {!readOnly && (
            <details
              className="lp-rec-card lp-evo-new"
              id="evo-registrar"
              open={!!reference}
              key={reference ? "open" : "closed"}
            >
              <summary className="lp-evo-new-head">
                <span className="lp-evo-stage-icon" aria-hidden>
                  <Icon name="edit_note" size={22} />
                </span>
                <div>
                  <h2 id="evo-new-title">
                    {old ? "Editar observação" : "Registrar observação"}
                  </h2>
                  <p className="lp-rec-muted">
                    {reference
                      ? "Referência: " + reference
                      : "Escolha a referência observada. Preencha apenas o que foi observado nesta aula."}
                  </p>
                </div>
                {!reference && (
                  <span className="lp-link lp-evo-new-open">
                    Preencher
                    <Icon name="expand_more" size={18} />
                  </span>
                )}
              </summary>
              {!reference ? (
                <div
                  className="lp-evo-pick"
                  role="group"
                  aria-label="Referência observada"
                >
                  {info.refs.map((ref, i) => (
                    <button
                      type="button"
                      key={ref}
                      onClick={() => setEditing(String(i))}
                    >
                      {ref}
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <RecordForm
                    variant="stitch"
                    onSaved={() => setEditing(null)}
                    key={editing}
                    id={
                      "evolution:" +
                      p.id +
                      ":" +
                      stage +
                      ":" +
                      refIndex +
                      ":" +
                      (old?.id || "new")
                    }
                    submit={
                      old ? "Conferir nova versão" : "Conferir observação"
                    }
                    reviewTitle="Conferir observação"
                    initial={{
                      date: str(old?.date) || today,
                      text: str(old?.text),
                      support: str(old?.support),
                      next: str(old?.next),
                      dimensions: old ? dimsOf(old).join(", ") : "",
                    }}
                    fields={[
                      {
                        name: "date",
                        label: "Data da observação",
                        type: "date",
                        required: true,
                      },
                      {
                        name: "dimensions",
                        label: "Dimensões MISA observadas · opcional",
                        options: misa.map((m) => m.key),
                        display: "checks",
                        help: "Marque só o que foi observado; nenhuma é obrigatória.",
                      },
                      {
                        name: "text",
                        label: "Resposta observada · como se manifestou?",
                        placeholder:
                          "Descreva o que você observou, sem interpretar.",
                        required: true,
                      },
                      {
                        name: "support",
                        label: "Mediação ou apoio oferecido · opcional",
                        placeholder: "Que mediação ou apoio você ofereceu?",
                      },
                      {
                        name: "next",
                        label: "Próximo convite · opcional",
                        placeholder:
                          "Que proposta você pretende fazer em seguida?",
                      },
                    ]}
                    actions={
                      <button
                        type="button"
                        className="lp-form-secondary"
                        onClick={() => setEditing(null)}
                      >
                        Cancelar
                      </button>
                    }
                    onSubmit={async (v) => {
                      // ESC-08 no servidor (mesmas regras de saveMisaObservation:
                      // data até hoje, autoria própria, versões preservadas).
                      await enviarApi(`/api/professor/jornadas/${p.id}/misa/`, {
                        ...(old?.id ? { observacaoId: str(old.id) } : {}),
                        chaveOperacao: chave.current,
                        versaoEsperada: old ? Number(old.version) : 0,
                        data: v.date,
                        referencia: reference,
                        descricao: v.text,
                        mediacao: v.support || "",
                        proximoConvite: v.next || "",
                        dimensoes: String(v.dimensions || "")
                          .split(",")
                          .map((x) => x.trim())
                          .filter((x) => misa.some((m) => m.key === x)),
                      });
                      chave.current = novaChave();
                      obs.recarregar();
                    }}
                  />
                </>
              )}
            </details>
          )}
        </div>

        <aside className="lp-rec-side" aria-label="Histórico de observações">
          <section
            className="lp-rec-card lp-evo-history"
            aria-labelledby="evo-hist"
          >
            <div className="lp-evo-history-head">
              <h2 id="evo-hist">Histórico de observações</h2>
              <SoftChip>
                {current.length === 1
                  ? "1 registro"
                  : current.length + " registros"}
              </SoftChip>
            </div>
            {/* Filtro por dimensão MISA em menu suspenso (09/12/2026, no
                lugar dos botões lado a lado). */}
            <div className="lp-evo-filters">
              <Dropdown
                label="Dimensão MISA"
                icon="filter_list"
                options={[
                  { value: "Todas", label: "Todas", count: current.length },
                  ...misa.map((m) => ({
                    value: m.key,
                    label: m.key,
                    count: current.filter((r) => dimsOf(r).includes(m.key))
                      .length,
                  })),
                ]}
                value={dim}
                allValue="Todas"
                onChange={(k) => view.save({ dim: k })}
              />
            </div>
            {history.length ? (
              <ol className="lp-evo-list">
                {history.map((r) => (
                  <li key={str(r.id)}>
                    <div className="lp-evo-list-head">
                      <time>{dateLabel(str(r.date))}</time>
                      <span>{str(r.author)}</span>
                    </div>
                    {dimsOf(r).length ? (
                      <DimTags dims={dimsOf(r)} />
                    ) : (
                      <span className="lp-evo-nodim">
                        Dimensão não registrada
                      </span>
                    )}
                    <p className="lp-evo-list-ref">{str(r.reference)}</p>
                    <p className="lp-evo-list-text">{str(r.text)}</p>
                    <details className="lp-evo-more">
                      <summary>
                        Ver detalhes
                        <Icon name="expand_more" size={16} />
                      </summary>
                      <dl>
                        <div>
                          <dt>Mediação</dt>
                          <dd>{str(r.support) || "Não registrada"}</dd>
                        </div>
                        <div>
                          <dt>Próximo convite</dt>
                          <dd>{str(r.next) || "Não registrado"}</dd>
                        </div>
                        <div>
                          <dt>Etapa</dt>
                          <dd>{str(r.stage)}</dd>
                        </div>
                      </dl>
                      {list(r.versions).length > 0 && (
                        <details className="lp-evo-more">
                          <summary>
                            Versões anteriores ({list(r.versions).length})
                            <Icon name="expand_more" size={16} />
                          </summary>
                          {list(r.versions).map((v, n) => (
                            <div className="lp-evo-version" key={n}>
                              <strong>{dateLabel(str(v.date))}</strong>
                              <p>{str(v.text)}</p>
                              {str(v.support) && <p>{str(v.support)}</p>}
                              {str(v.next) && <p>{str(v.next)}</p>}
                            </div>
                          ))}
                        </details>
                      )}
                      {r.author === titular && !readOnly && (
                        <a
                          href="#evo-registrar"
                          className="lp-link"
                          onClick={() => setEditing(str(r.id))}
                        >
                          <Icon name="edit" size={16} />
                          Editar observação
                        </a>
                      )}
                    </details>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="lp-rec-muted">
                {current.length
                  ? "Nenhuma observação marcada com esta dimensão."
                  : "Nenhuma observação nesta etapa ainda."}
              </p>
            )}
            {earlier.length > 0 && (
              <details className="lp-evo-more lp-evo-earlier">
                <summary>
                  Registros de etapas anteriores ({earlier.length})
                  <Icon name="expand_more" size={16} />
                </summary>
                {earlier.map((r) => (
                  <div className="lp-evo-version" key={str(r.id)}>
                    <strong>
                      {str(r.stage)} · {dateLabel(str(r.date))}
                    </strong>
                    <p>{str(r.reference)}</p>
                    <p>{str(r.text)}</p>
                  </div>
                ))}
              </details>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
