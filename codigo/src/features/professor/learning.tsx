"use client";
import { exceptionStatus, exceptionSignature } from "@/domain/closure";
import { saveMisaObservation } from "@/domain/shared-rules";
import { useState, type ReactNode } from "react";
import { MapView } from "./map-view";
import {
  RecordIdentity,
  RecordTitle,
  RecordTop,
} from "@/components/molecules/record-layout";
import pedagogy from "@/data/pedagogy.json";
import { personById } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { Select, TextArea, Field } from "@/components/molecules/field";
import { Section, Disclosure, Empty } from "@/components/molecules/section";
import { Identity } from "@/components/molecules/identity";
import { Button } from "@/components/atoms/button";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ConfirmDialog } from "@/components/organisms/confirm-dialog";
import { RecordForm } from "@/components/organisms/record-form";
import {
  approved,
  list,
  obj,
  str,
  versions,
  author,
  today,
  event,
  assertVersion,
} from "@/domain/records";
type MatrixLevel = { title: string; columns: string[][] };
const matrices = pedagogy.matrices as Record<string, MatrixLevel[]>;
const im = pedagogy.im as Record<
  string,
  { age: string; summary: string; refs: string[] }
>;
interface Content {
  state: string;
  reason?: string;
  duration?: string;
  review?: string;
}
interface MapDraft {
  contents: Record<string, Content>;
  notes: Record<string, string>;
  reviewed: Record<string, boolean>;
}
function MapArchive({
  value,
  instrument,
}: {
  value: unknown;
  instrument: string;
}) {
  const m = obj(value);
  return (
    <>
      {(matrices[instrument] || []).map((l, n) => (
        <Disclosure title={"Nível " + (n + 1) + " · " + l.title} key={n}>
          {[1, 2].map((a) => (
            <section key={a}>
              <h3>{a === 1 ? "Musical" : "Técnico"}</h3>
              {l.columns[a].map((text, i) => {
                const c = obj(obj(m.contents)[n + "-" + a + "-" + i]);
                return (
                  <div className="topic" key={i}>
                    <strong>{text}</strong>
                    <p>{str(c.state) || "Não observado"}</p>
                    {c.state === "Não aplicável" && (
                      <p>
                        {exceptionStatus(c)} · {str(obj(c.validation).note)}
                      </p>
                    )}
                    {str(c.reason) && (
                      <p>
                        {str(c.reason)} · {str(c.duration)} · {str(c.review)}
                      </p>
                    )}
                  </div>
                );
              })}
            </section>
          ))}
        </Disclosure>
      ))}
    </>
  );
}
export function LearningMap({
  personId,
  readOnly = false,
}: {
  personId: string;
  readOnly?: boolean;
}) {
  const { state, update } = usePortal();
  const p = personById(personId);
  const old = state.maps[personId];
  const base = obj(obj(state.professor.maps)[personId]);
  const source = old?.contents ? old : base;
  const d = useDraft<MapDraft>("map:" + personId, {
    contents: obj(source.contents) as Record<string, Content>,
    notes: obj(source.notes) as Record<string, string>,
    reviewed: obj(source.reviewed) as Record<string, boolean>,
  });
  const [axis, setAxis] = useState(1);
  const [level, setLevel] = useState(0);
  const [review, setReview] = useState(false);
  // P-08 do professor desenha o próprio cabeçalho (padrão Stitch); a
  // consulta da coordenação (readOnly) mantém a apresentação anterior.
  const frame = (content: ReactNode, lead?: string) =>
    readOnly ? (
      content
    ) : (
      <div className="lp-rec ds-scope">
        {p && (
          <RecordTop
            crumbs={["Professor", "Meus alunos", p.name, "Mapa de nivelamento"]}
            journey={{ j: p.id }}
            reverse
          />
        )}
        <RecordTitle title="Mapa de Nivelamento" icon="hub" lead={lead} />
        {content}
      </div>
    );
  if (!p) return frame(<Empty>Jornada não encontrada.</Empty>);
  if (/IM[123]/.test(p.nucleus))
    // MISA-C / CT-13 (VC-12): a P-08 só consulta a Evolução da criança e
    // leva à P-16, único local de criação e edição da observação MISA.
    return frame(
      <>
        {!readOnly && (
          <section
            className="lp-rec-card rt-notice"
            aria-label="Registro da Evolução da criança"
          >
            <span className="lp-rec-head-icon" aria-hidden>
              <Icon name="spa" size={22} />
            </span>
            <div>
              <h2>Observações MISA ficam na P-16</h2>
              <p>
                Aqui você consulta a Evolução da criança. Para registrar ou
                editar uma observação, abra a Evolução da criança.
              </p>
              <p>
                <PortalLink
                  screen="P-16"
                  params={{ j: p.id }}
                  className="lp-rec-soft-button"
                >
                  <Icon name="edit_note" size={18} />
                  Registrar na Evolução da criança (P-16)
                </PortalLink>
              </p>
            </div>
          </section>
        )}
        <Evolution personId={personId} readOnly />
      </>,
      "A Iniciação Musical (MISA) não usa os cinco níveis instrumentais. A leitura desta jornada é a Evolução da criança.",
    );
  const data = matrices[p.instrument];
  if (!data && !readOnly)
    return frame(
      <>
        <RecordIdentity person={p} />
        <Empty>
          A matriz desta modalidade ainda não está carregada. Os registros de
          aula continuam disponíveis.
        </Empty>
      </>,
    );
  if (!data)
    return (
      <>
        <Identity person={p} />
        <Empty>
          A matriz desta modalidade ainda não está carregada. Os registros de
          aula continuam disponíveis.
        </Empty>
      </>
    );
  const l = data[level];
  const dialog = review && (
    <ConfirmDialog
      title="Revisar mapa completo"
      onClose={() => setReview(false)}
      onConfirm={() => {
        update((s) => {
          assertVersion(s.maps[p.id], old);
          if (
            !data.every((_, n) =>
              [1, 2].every((a) => d.value.reviewed[n + "-" + a]),
            )
          )
            throw Error(
              "Confirme a revisão dos cinco níveis em ambas as dimensões. Itens sem evidência podem permanecer Não observado.",
            );
          if (
            Object.values(d.value.contents).some(
              (c) =>
                c.state === "Não aplicável" &&
                (!c.reason?.trim() ||
                  (c.duration !== "Permanente" && !c.review)),
            )
          )
            throw Error(
              "Preencha justificativa e revisão das exceções temporárias.",
            );
          return event(
            {
              ...s,
              maps: {
                ...s.maps,
                [p.id]: {
                  ...d.value,
                  contents: Object.fromEntries(
                    Object.entries(d.value.contents).map(([k, c]) => {
                      const saved = obj(obj(old?.contents)[k]);
                      return [
                        k,
                        {
                          ...c,
                          validation:
                            c.state === "Não aplicável" &&
                            exceptionSignature({ ...c }) ===
                              exceptionSignature(saved)
                              ? saved.validation
                              : undefined,
                          validationHistory: saved.validationHistory,
                        },
                      ];
                    }),
                  ),
                  version: Number(old?.version || 0) + 1,
                  date: today,
                  author,
                  previous: old || null,
                },
              },
            },
            "Mapa por conteúdo atualizado",
            "Leitura individual preservada",
            [p.id],
          );
        });
        d.clear(false);
      }}
    >
      <MapArchive value={d.value} instrument={p.instrument} />
    </ConfirmDialog>
  );
  if (!readOnly)
    return (
      <>
        <MapView
          person={p}
          data={data}
          saved={old?.contents ? (old as Record<string, unknown>) : undefined}
          draft={d.value}
          onDraft={(next) => d.save(next)}
          draftError={d.error}
          onReview={() => setReview(true)}
          archive={(m) => <MapArchive value={m} instrument={p.instrument} />}
        />
        {dialog}
      </>
    );
  return (
    <>
      <Identity person={p} />
      <p>
        Cada conteúdo tem sua própria leitura. Os níveis organizam as
        referências.
      </p>
      {readOnly ? (
        <MapArchive value={old} instrument={p.instrument} />
      ) : (
        <>
          <div className="inline-actions">
            {[1, 2].map((a) => (
              <Button
                key={a}
                aria-pressed={axis === a}
                onClick={() => setAxis(a)}
              >
                {a === 1 ? "Conteúdo Musical" : "Conteúdo Técnico"}
              </Button>
            ))}
          </div>
          <nav className="level-tabs" aria-label="Níveis de referência">
            {data.map((_, n) => (
              <Button
                key={n}
                aria-pressed={level === n}
                onClick={() => setLevel(n)}
              >
                Nível {n + 1}
              </Button>
            ))}
          </nav>
          <Section title={"Nível " + (level + 1) + " · " + l.title}>
            <Disclosure title="Foco pedagógico">
              {l.columns[0].map((text, i) => (
                <p key={i}>{text}</p>
              ))}
            </Disclosure>
            {l.columns[axis].map((text, i) => {
              const k = level + "-" + axis + "-" + i;
              const c = d.value.contents[k] || { state: "Não observado" };
              const save = (patch: Partial<Content>) =>
                d.save({
                  ...d.value,
                  contents: { ...d.value.contents, [k]: { ...c, ...patch } },
                });
              return (
                <div className="map-content" key={k}>
                  <Select
                    label={text}
                    options={[
                      "Não observado",
                      "Em desenvolvimento",
                      "Alcançado",
                      "Consolidado",
                      "Não aplicável",
                    ]}
                    value={c.state}
                    onChange={(e) => save({ state: e.target.value })}
                  />
                  {c.state === "Não aplicável" && (
                    <div className="map-exception">
                      <p>
                        {exceptionStatus({ ...c })} ·{" "}
                        {str(obj(obj(obj(old?.contents)[k]).validation).note)}
                      </p>
                      <TextArea
                        label="Justificativa"
                        value={c.reason || ""}
                        onChange={(e) => save({ reason: e.target.value })}
                      />
                      <Select
                        label="Vigência"
                        options={["Temporária", "Permanente"]}
                        value={c.duration || "Temporária"}
                        onChange={(e) => save({ duration: e.target.value })}
                      />
                      {c.duration !== "Permanente" && (
                        <Field
                          label="Revisão prevista"
                          type="date"
                          value={c.review || ""}
                          onChange={(e) => save({ review: e.target.value })}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <label className="check-line">
              <input
                type="checkbox"
                checked={!!d.value.reviewed[level + "-" + axis]}
                onChange={(e) =>
                  d.save({
                    ...d.value,
                    reviewed: {
                      ...d.value.reviewed,
                      [level + "-" + axis]: e.target.checked,
                    },
                  })
                }
              />
              Revisei os conteúdos deste nível nesta dimensão
            </label>
          </Section>
          <Disclosure title="Indicadores de progressão">
            {l.columns[3].map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </Disclosure>
          <TextArea
            label="Evidências e próximos passos desta dimensão"
            value={d.value.notes[axis] || ""}
            onChange={(e) =>
              d.save({
                ...d.value,
                notes: { ...d.value.notes, [axis]: e.target.value },
              })
            }
          />
          {d.error && <p role="alert">{d.error}</p>}
          <Button variant="primary" onClick={() => setReview(true)}>
            Revisar mapa completo
          </Button>
        </>
      )}
      <Disclosure title="Histórico do mapa">
        {versions(old).map((m, i) => (
          <Disclosure
            key={i}
            title={"Versão " + str(m.version) + " · " + str(m.date)}
          >
            <MapArchive value={m} instrument={p.instrument} />
          </Disclosure>
        ))}
      </Disclosure>
      {dialog}
    </>
  );
}
export function Evolution({
  personId,
  readOnly = false,
}: {
  personId: string;
  readOnly?: boolean;
}) {
  const { state } = usePortal();
  const p = personById(personId);
  const stage = p?.nucleus.match(/IM[123]/)?.[0];
  const [editing, setEditing] = useState<string | null>(null);
  if (!p) return <Empty>Jornada não encontrada.</Empty>;
  if (!stage)
    return (
      <PortalLink screen="P-08" params={{ j: p.id }}>
        Consultar mapa do instrumento
      </PortalLink>
    );
  const info = im[stage];
  const all = list(approved(state).evolution).filter((r) => r.person === p.id);
  return (
    <>
      <Identity person={p} />
      <Section title={stage + " · " + info.age}>
        <p>{info.summary}</p>
      </Section>
      {info.refs.map((reference, i) => {
        const rows = all
          .filter((r) => r.stage === stage && r.reference === reference)
          .sort(
            (a, b) =>
              str(b.date).localeCompare(str(a.date)) ||
              str(b.at).localeCompare(str(a.at)),
          );
        const last = rows[0];
        const old = all.find((r) => r.id === editing);
        const isOpen = editing === String(i) || old?.reference === reference;
        return (
          <Disclosure
            title={reference}
            key={reference}
            meta={
              last
                ? str(last.date) + " · " + str(last.text)
                : "Ainda não observado"
            }
          >
            <p>
              {last ? str(last.text) : "Ainda não há observação registrada."}
            </p>
            {!readOnly && (
              <Button onClick={() => setEditing(String(i))}>
                Registrar observação
              </Button>
            )}
            {isOpen && !readOnly && (
              <RecordForm
                onSaved={() => setEditing(null)}
                key={editing}
                id={
                  "evolution:" +
                  p.id +
                  ":" +
                  stage +
                  ":" +
                  i +
                  ":" +
                  (old?.id || "new")
                }
                initial={{
                  date: str(old?.date) || today,
                  text: str(old?.text),
                  support: str(old?.support),
                }}
                fields={[
                  {
                    name: "date",
                    label: "Data da observação",
                    type: "date",
                    required: true,
                  },
                  {
                    name: "text",
                    label: "Como se manifestou?",
                    placeholder: "Descreva o que você observou, sem interpretar.",
                    required: true,
                  },
                  {
                    name: "support",
                    label: "Mediação ou apoio oferecido · opcional",
                    placeholder: "Que mediação ou apoio você ofereceu?",
                  },
                ]}
                onSave={(s, v) =>
                  // Regra única (DV-04): src/domain/shared-rules.ts. Este
                  // caminho (P-08, Jornada IM) não registra dimensões MISA.
                  saveMisaObservation(s, v, {
                    personId: p.id,
                    stage,
                    reference,
                    old,
                    author,
                    today,
                  })
                }
              />
            )}
            <Disclosure title="Histórico desta referência">
              {rows.map((r) => (
                <div className="topic" key={str(r.id)}>
                  <strong>
                    {str(r.date)} · {str(r.author)}
                  </strong>
                  <p>{str(r.text)}</p>
                  <p>{str(r.support)}</p>
                  {r.author === author && !readOnly && (
                    <Button onClick={() => setEditing(str(r.id))}>
                      Editar observação
                    </Button>
                  )}
                  <Disclosure title="Versões anteriores">
                    {list(r.versions).map((v, n) => (
                      <div className="topic" key={n}>
                        <p>
                          {str(v.date)} · {str(v.text)}
                        </p>
                        <p>{str(v.support)}</p>
                      </div>
                    ))}
                  </Disclosure>
                </div>
              ))}
            </Disclosure>
          </Disclosure>
        );
      })}
      <Disclosure title="Registros de etapas anteriores">
        {all
          .filter((r) => r.stage !== stage)
          .map((r) => (
            <div className="topic" key={str(r.id)}>
              <h3>
                {str(r.stage)} · {str(r.reference)}
              </h3>
              <p>{str(r.text)}</p>
            </div>
          ))}
      </Disclosure>
      <p className="muted">
        A etapa acompanha a matrícula. As observações não geram nota, percentual
        ou passagem automática.
      </p>
    </>
  );
}
