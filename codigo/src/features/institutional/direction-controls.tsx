"use client";
/**
 * Controles das decisões recentes nas telas D (VIS v1.6: VT-16 e VT-19),
 * acrescentados às composições aprovadas, sem reformulá-las:
 *
 * - VT-19 · D-04: eventos do Singular e da C-03 vindos da auditoria central
 *   (`CentralAuditBlock`; D-PD-06; EN-32), só referências, sem conteúdo;
 * - VC-13 · D-02: Histórico de Ocorrências Institucionais com a seleção da
 *   categoria (`OccurrencesPanel`; CT-14);
 * - VC-14 · D-02 e D-03: impedimento, impedimento simultâneo e ações
 *   indisponíveis à diretora impedida (`ImpedimentPanel`; CT-15);
 * - VC-15 · D-02: "Identificar a diretora responsável: Sim / Não"
 *   (`IdentifyChoice`; GOV-06).
 *
 * Fluxos sensíveis (HOI, impedimento): construídos com ATIVAÇÃO CONDICIONADA à
 * validação jurídica (E8 C-01). A tela declara isso e não promete sigilo a
 * quem comunica perante as diretoras (CA CT-14).
 *
 * Os formulários abrem só a pedido (botão), para não somar formulários à
 * decisão da situação e para não sugerir registro prévio como condição de
 * agir numa situação grave.
 */
import { useState, type ReactNode } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { RecordForm, type FormField } from "@/components/organisms/record-form";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";
import {
  byDay,
  screenName,
  SectionHead,
  timeLabel,
} from "./direction-light";
import { dateLabel } from "@/domain/selectors";
import { str, today, type RecordData } from "@/domain/records";
import {
  centralAuditEvents,
  type CentralAuditArea,
  type CentralAuditEvent,
} from "@/domain/central-audit";
import {
  CATEGORY_PLACEHOLDER,
  OCCURRENCE_CATEGORIES,
  OCCURRENCE_STATES,
  occurrenceError,
  occurrencesOf,
  saveOccurrence,
  type Occurrence,
} from "@/domain/occurrences";
import {
  BY_DIRECTION,
  DIRECTORS,
  FORMS,
  IMPEDED_LABEL,
  PENDING_INSTITUTIONAL,
  SELF_DECLARED,
  bothImpeded,
  impededDirectors,
  impedimentsOf,
  isImpeded,
  registerImpediment,
} from "@/domain/impediments";
import {
  DIRECTION_SIGNATURE,
  IDENTIFY_DEFAULT,
  IDENTIFY_LABEL,
  IDENTIFY_OPTIONS,
  signatureFor,
} from "@/domain/direction-signature";

const NO_AUTHOR = "Autoria não informada";
/** Carimbo real do registro (data e hora em Fortaleza). */
const when = (at: string) => {
  if (!at) return "Data não informada";
  if (at.length <= 10) return dateLabel(at);
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return at;
  return (
    d.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" }) +
    " · " +
    d.toLocaleTimeString("pt-BR", {
      timeZone: "America/Fortaleza",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
};

/** Aviso comum dos fluxos sensíveis (E8 C-01). */
export function LegalActivationNotice({ children }: { children?: ReactNode }) {
  return (
    <p className="dc-legal" role="note">
      <Icon name="gavel" size={16} />
      <span>
        <strong>Ativação condicionada à validação jurídica</strong> dos fluxos
        sensíveis (E8, C-01). Nesta versão, só demonstração com dados fictícios.{" "}
        {children}
      </span>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* VT-19 · D-04                                                         */
/* ------------------------------------------------------------------ */

const AREAS: ["" | CentralAuditArea, string][] = [
  ["", "Todas as origens"],
  ["singular", screenName("C-11")],
  ["pedido", screenName("C-03")],
];

export function CentralAuditBlock({ events }: { events?: CentralAuditEvent[] } = {}) {
  const { state } = usePortal();
  // F2: a D-04 passa os eventos da auditoria central do servidor.
  const all = events ?? centralAuditEvents(state);
  const [area, setArea] = useState<"" | CentralAuditArea>("");
  const rows = all.filter((e) => !area || e.area === area);
  return (
    <section
      className="dv-board au-board tone-yellow dc-central"
      aria-labelledby="dc-central-title"
      data-block="auditoria-central"
    >
      <div className="dv-board-head au-head">
        <div className="au-head-row">
          <SectionHead
            id="dc-central-title"
            icon="hub"
            tone="yellow"
            title={`Eventos do ${screenName("C-11")} e do ${screenName("C-03")}`}
            count={all.length}
            countLabel={all.length === 1 ? "evento" : "eventos"}
          />
          <Dropdown
            label="Origem"
            icon="filter_list"
            value={area}
            allValue=""
            onChange={(k) => setArea(k as "" | CentralAuditArea)}
            options={AREAS.map(([k, label]) => ({
              value: k,
              label: `${label} (${all.filter((e) => !k || e.area === k).length})`,
            }))}
          />
        </div>
        {/* EN-32: só a referência; o conteúdo fica na tela de origem. */}
        <p className="au-count">
          Referências da auditoria central: ato, data, autoria e origem, sem o
          conteúdo.
        </p>
      </div>
      {rows.length ? (
        <div className="au-list au-list--flat">
          {byDay(rows, (e) => e.at).map((g) => (
            <div className="au-day" key={g.day}>
              <h3 className="au-day-title">{g.day}</h3>
              <ul className="au-rows">
                {g.rows.map((e) => (
                  <li
                    key={e.id}
                    className="au-row au-event"
                    data-kind={e.area}
                    data-central={e.id}
                  >
                    <span className="au-dot" aria-hidden />
                    <span className="au-row-main">
                      <strong>
                        {e.operation}
                        {e.restricted && (
                          <span className="au-restricted">
                            <Icon name="lock" size={12} />
                            <span aria-hidden>Só referência</span>
                            <span className="visually-hidden">
                              Restrito à Coordenação: só a referência aparece
                              aqui.
                            </span>
                          </span>
                        )}
                      </strong>
                      <span className="au-row-sub">
                        {e.entity}
                        {e.version ? " · versão " + e.version : ""} ·{" "}
                        {e.reference} · {e.author || NO_AUTHOR}
                      </span>
                    </span>
                    <span className="au-row-time">{timeLabel(e.at)}</span>
                    <PortalLink
                      screen={e.screen}
                      params={e.params}
                      className="au-open"
                    >
                      <span className="visually-hidden">
                        Consultar na tela de origem ({e.screen})
                      </span>
                      <span aria-hidden>{screenName(e.screen)}</span>
                      <Icon name="chevron_right" size={16} />
                    </PortalLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <div className="dg-empty au-empty" role="status">
          <strong>Nenhum evento do Singular ou da C-03 nesta seleção</strong>
          <p>Os eventos aparecem quando a C-11 ou a C-03 registram atos.</p>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* VC-15 · D-02 (GOV-06)                                                */
/* ------------------------------------------------------------------ */

export const IDENTIFY = "__identificar";

/** "Identificar a diretora responsável: Sim / Não" (padrão Não). */
export function IdentifyChoice({
  name,
  value,
  author,
  onChange,
}: {
  name: string;
  value: string;
  author: string;
  onChange: (v: string) => void;
}) {
  const current = value || IDENTIFY_DEFAULT;
  return (
    <fieldset className="op-purpose dc-identify">
      <legend className="op-purpose-legend">{IDENTIFY_LABEL}</legend>
      <div className="op-purpose-options">
        {IDENTIFY_OPTIONS.map((o) => (
          <label key={o} className="op-purpose-option">
            <input
              type="radio"
              name={name}
              value={o}
              checked={current === o}
              onChange={() => onChange(o)}
            />
            <span>
              <strong>{o}</strong>
              <small>
                {o === "Não"
                  ? "Assinatura: " + DIRECTION_SIGNATURE + " (padrão)."
                  : "Assinatura com o nome: " + author + "."}
              </small>
            </span>
          </label>
        ))}
      </div>
      <p className="op-after">
        Assinatura exibida ao professor e à Coordenação:{" "}
        <strong>{signatureFor(current, author)}</strong>. A autoria interna
        continua registrada para a Direção.
      </p>
    </fieldset>
  );
}

/* ------------------------------------------------------------------ */
/* VC-14 · D-02 e D-03 (CT-15)                                          */
/* ------------------------------------------------------------------ */

const IMPEDED_FIELDS: FormField[] = [
  {
    name: "Pessoas impedidas",
    label: "Diretora ou diretoras impedidas",
    options: DIRECTORS,
    display: "checks",
    required: true,
  },
  {
    name: "Forma",
    label: "Forma do registro",
    options: FORMS,
    required: true,
    help: "Registro por integrante da Direção ou autodeclaração da própria pessoa (A-01, art. 5º).",
  },
  {
    name: "Motivo",
    label: "Motivo",
    type: "textarea",
    required: true,
    help: "Obrigatório. Fica restrito à Direção.",
  },
  { name: "Data", label: "Data do impedimento", type: "date", required: true },
];

/** Situação da decisão diante dos impedimentos (chips da D-02 e da D-03). */
export function ImpedimentChips({ subject }: { subject: string }) {
  const { state } = usePortal();
  const impeded = impededDirectors(state, subject);
  if (!impeded.length) return null;
  return (
    <>
      {bothImpeded(state, subject) ? (
        <span className="di-status dc-tone--pending">
          {PENDING_INSTITUTIONAL}
        </span>
      ) : (
        <span className="di-status dc-tone--impeded">
          Impedimento registrado · {impeded.length} de {DIRECTORS.length}
        </span>
      )}
    </>
  );
}

/**
 * Aviso que substitui as ações de mérito para a diretora impedida (ou para
 * as duas, quando ambas estão impedidas). A consulta continua integral.
 */
export function ImpededActionNotice({
  subject,
  action,
}: {
  subject: string;
  action: string;
}) {
  const { state } = usePortal();
  const { author } = useActingAuthor();
  const both = bothImpeded(state, subject);
  if (!both && !isImpeded(state, subject, author)) return null;
  return (
    <div className="dc-unavailable" role="note" data-unavailable={action}>
      <Icon name="block" size={20} />
      <div>
        <strong>{action}: ação indisponível</strong>
        <p>
          {both
            ? "As duas diretoras estão impedidas nesta situação: " +
              PENDING_INSTITUTIONAL.toLowerCase() +
              ". O encerramento administrativo depende de encaminhamento institucional válido e documentado (CT-21, designação excepcional). O Portal não designa autoridade automaticamente."
            : IMPEDED_LABEL +
              " (" +
              author +
              "). A consulta continua integral, mas ela não aprova nem encerra o mérito (CT-15; A-01, art. 6º, I). A outra diretora pode decidir, se não tiver impedimento próprio."}
        </p>
      </div>
    </div>
  );
}

export function ImpedimentPanel({
  subject,
  n,
  numbered = "mobile",
}: {
  subject: string;
  /** Número da seção (composição numerada da tela). */
  n?: number;
  /** D-02 numera só no mobile; a D-03 numera sempre. */
  numbered?: "mobile" | "always";
}) {
  const { state } = usePortal();
  const { author } = useActingAuthor();
  const [open, setOpen] = useState(false);
  const records = impedimentsOf(state, subject);
  const current = (
    state.institutional as Record<string, unknown> | undefined
  )?.["impediment:" + subject];
  const impeded = impededDirectors(state, subject);
  return (
    <section
      className="dg-card dc-impediment"
      aria-label="Impedimento"
      data-subject={subject}
    >
      <div className="dg-card-head">
        <span className="dg-card-icon" aria-hidden>
          <Icon name="person_off" size={20} />
        </span>
        <h2>
          {n ? (
            <span className={numbered === "mobile" ? "m-only" : undefined}>
              {n}.{" "}
            </span>
          ) : null}
          Impedimento
        </h2>
        <ImpedimentChips subject={subject} />
      </div>
      <LegalActivationNotice>
        A diretora impedida mantém acesso integral: consulta, mas não aprova nem
        encerra o mérito.
      </LegalActivationNotice>
      {impeded.length ? (
        <dl className="dg-facts">
          {DIRECTORS.map((d) => (
            <div key={d}>
              <dt>{d}</dt>
              <dd>
                {impeded.includes(d as never)
                  ? "Impedida nesta situação"
                  : "Sem impedimento registrado"}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="dg-muted">
          Nenhum impedimento registrado nesta situação.
        </p>
      )}
      {records.length > 0 && (
        <ol className="dg-timeline">
          {records.map((r: RecordData, i) => (
            <li key={i} data-kind="direction">
              <p className="dg-tl-head">
                <strong>
                  {str(r.Forma) || "Registro"} · versão {str(r.version)}
                </strong>
                <span>{when(str(r.at))}</span>
              </p>
              <p className="dg-tl-author">{str(r.author) || NO_AUTHOR}</p>
              <p>
                {str(r["Pessoas impedidas"])} · desde {dateLabel(str(r.Data))}
              </p>
              <p className="dg-restricted-text">
                <Icon name="lock" size={14} />
                <span>Motivo (restrito à Direção): {str(r.Motivo)}</span>
              </p>
            </li>
          ))}
        </ol>
      )}
      {open ? (
        <RecordForm
          key={"impediment:" + subject + ":" + records.length}
          id={"institutional:impediment:" + subject + ":" + records.length}
          fields={IMPEDED_FIELDS}
          submit="Conferir impedimento"
          reviewTitle={"Conferir impedimento · registro de " + author}
          initial={{
            "Pessoas impedidas": author,
            Forma: BY_DIRECTION,
            Data: today,
          }}
          onSave={(s, v) =>
            registerImpediment(
              s,
              {
                subject,
                impeded: str(v["Pessoas impedidas"])
                  .split(",")
                  .map((x) => x.trim())
                  .filter(Boolean),
                reason: str(v.Motivo),
                date: str(v.Data),
                form: str(v.Forma),
              },
              author,
              current,
            )
          }
          onSaved={() => setOpen(false)}
        />
      ) : (
        <button
          type="button"
          className="da-secondary"
          onClick={() => setOpen(true)}
        >
          <Icon name="person_off" size={18} />
          Registrar impedimento
        </button>
      )}
      <p className="dg-muted">
        {SELF_DECLARED}: a própria diretora registra o impedimento sobre si. O
        registro não tira o acesso de ninguém e não designa autoridade.
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* VC-13 · D-02 (CT-14)                                                 */
/* ------------------------------------------------------------------ */

const OCCURRENCE_FORM: FormField[] = [
  { name: "Data", label: "Data", type: "date", required: true },
  {
    name: "Categoria",
    label: "Categoria da ocorrência",
    options: [CATEGORY_PLACEHOLDER, ...OCCURRENCE_CATEGORIES],
    required: true,
    help: "Finalidade só organizacional: não é diagnóstico, conclusão jurídica nem atribuição de responsabilidade.",
  },
  {
    name: "Descrição objetiva",
    label: "Descrição objetiva",
    type: "textarea",
    required: true,
  },
  {
    name: "Providências",
    label: "Providências",
    type: "textarea",
    required: true,
  },
  { name: "Responsável", label: "Responsável", type: "text", required: true },
  {
    name: "Situação do acompanhamento",
    label: "Situação do acompanhamento",
    options: OCCURRENCE_STATES,
    required: true,
  },
];

function OccurrenceForm({
  situation,
  occurrence,
  onDone,
}: {
  situation: string;
  occurrence?: Occurrence;
  onDone: () => void;
}) {
  const { author, direction } = useActingAuthor();
  const r = occurrence?.record;
  return (
    <RecordForm
      key={"occurrence:" + (occurrence?.id || "nova") + ":" + str(r?.version)}
      id={
        "institutional:occurrence:" +
        (occurrence?.id || "nova:" + situation) +
        ":" +
        str(r?.version)
      }
      fields={OCCURRENCE_FORM}
      submit="Conferir ocorrência"
      reviewTitle={
        (occurrence
          ? "Conferir nova versão da ocorrência"
          : "Conferir ocorrência") +
        " · registro de " +
        author
      }
      initial={{
        Data: today,
        Categoria: CATEGORY_PLACEHOLDER,
        "Situação do acompanhamento": OCCURRENCE_STATES[0],
        ...Object.fromEntries(
          Object.entries(r || {}).filter(([, v]) => typeof v === "string"),
        ),
      }}
      validate={(v) => occurrenceError(v)}
      onSave={(s, v) =>
        saveOccurrence(s, {
          id: occurrence?.id,
          situation,
          values: v,
          author,
          direction,
          expected: r,
        })
      }
      onSaved={onDone}
    />
  );
}

export function OccurrencesPanel({
  situation,
  n,
}: {
  /** Pedido em que a ocorrência é registrada na D-02. */
  situation: string;
  n?: number;
}) {
  const { state } = usePortal();
  // null: formulário fechado; "nova": nova ocorrência; id: nova versão.
  const [editing, setEditing] = useState<string | null>(null);
  const items = occurrencesOf(state, situation);
  const target = items.find((o) => o.id === editing);
  return (
    <section
      className="dg-card dc-occurrences"
      aria-label="Histórico de Ocorrências Institucionais"
    >
      <div className="dg-card-head">
        <span className="dg-card-icon" aria-hidden>
          <Icon name="assignment" size={20} />
        </span>
        <h2>
          {n ? <span className="m-only">{n}. </span> : null}
          Histórico de Ocorrências Institucionais
        </h2>
        <span className="dg-pill">{items.length}</span>
      </div>
      <LegalActivationNotice />
      <p className="dg-muted">
        <Icon name="lock" size={14} />
        <span>
          Registro restrito às diretoras, com acesso integral e equivalente das
          duas, inclusive à identidade de quem comunicou. Não gera notificação,
          não aparece na linha do tempo da Jornada (P-13) nem em indicadores e
          não aceita anexos. A comunicação imediata de situação grave continua
          prioritária: o registro nunca é condição para agir.
        </span>
      </p>
      {items.length ? (
        <ol className="dg-timeline">
          {items.map((o) => (
            <li key={o.id} data-kind="direction" data-occurrence={o.id}>
              <p className="dg-tl-head">
                <strong>{str(o.record.Categoria)}</strong>
                <span>{dateLabel(str(o.record.Data))}</span>
              </p>
              <p className="dg-tl-author">
                {str(o.record.author) || NO_AUTHOR} · versão{" "}
                {str(o.record.version)} de {o.versions.length}
              </p>
              <p>
                <span className="di-status di-tone--secondary">
                  {str(o.record["Situação do acompanhamento"])}
                </span>{" "}
                Responsável: {str(o.record.Responsável) || "não informado"}
              </p>
              <p>{str(o.record["Descrição objetiva"])}</p>
              <p>
                <strong>Providências:</strong> {str(o.record.Providências)}
              </p>
              {editing !== o.id && (
                <button
                  type="button"
                  className="da-secondary"
                  onClick={() => setEditing(o.id)}
                >
                  <Icon name="edit_note" size={18} />
                  Registrar nova versão
                </button>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="dg-muted">
          Nenhuma ocorrência institucional registrada nesta situação.
        </p>
      )}
      {editing !== null ? (
        <OccurrenceForm
          situation={situation}
          occurrence={target}
          onDone={() => setEditing(null)}
        />
      ) : (
        <button
          type="button"
          className="da-secondary"
          onClick={() => setEditing("nova")}
        >
          <Icon name="add_circle" size={18} />
          Registrar ocorrência
        </button>
      )}
    </section>
  );
}
