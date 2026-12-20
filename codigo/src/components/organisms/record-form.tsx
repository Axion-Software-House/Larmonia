"use client";
import { Fragment, useId, useState, type ReactNode } from "react";
import { useDraft } from "@/infrastructure/use-draft";
import { usePortal } from "@/infrastructure/portal-provider";
import { Field, TextArea, Select } from "@/components/molecules/field";
import { Button } from "@/components/atoms/button";
import { ConfirmDialog } from "./confirm-dialog";
import type { PortalState } from "@/domain/models";
import { legacyDraft } from "@/infrastructure/legacy-drafts";
import { obj } from "@/domain/records";
import { CloudCheck, CloudAlert } from "lucide-react";
import { Icon } from "@/components/atoms/icon";
export type Values = Record<string, string>;
export interface FormField {
  name: string;
  label: string;
  type?: string;
  options?: readonly string[];
  help?: string;
  /** Texto de apoio do campo (sem ele, o padrão de molecules/field). */
  placeholder?: string;
  required?: boolean;
  group?: string;
  /** Variante Stitch: subdivisão dentro da seção (ex.: um participante). */
  subgroup?: string;
  /** Variante Stitch: opções curtas como escolhas visíveis (rádio) ou
   * marcações múltiplas opcionais ("checks", valor separado por vírgulas). */
  display?: "choices" | "checks";
  /** Variante Stitch: campo só aparece quando a condição vale (divulgação progressiva). */
  when?: (values: Values) => boolean;
}
/** Apresentação de uma seção na variante Stitch (P-04/P-05). */
export interface FormSection {
  title: string;
  number?: number;
  icon?: string;
  badge?: ReactNode;
  note?: ReactNode;
  /** Texto de contexto logo abaixo do título (ex.: devolução da coordenação). */
  lead?: ReactNode;
  /** Situação calculada a partir dos valores atuais (ex.: "Preenchido"). */
  status?: (values: Values) => ReactNode;
  /** Seção recolhível (conteúdo preservado; abre sozinha se houver pendência). */
  collapsible?: boolean;
  open?: boolean;
  tone?: "attention";
}
export function RecordForm({
  id,
  fields,
  initial = {},
  submit = "Conferir registro",
  onSave,
  onSubmit,
  onSaved,
  children,
  variant,
  sections = {},
  actions,
  reviewTitle = "Conferir registro",
  draftLabel = "Rascunho preservado ao sair desta tela",
  submitIcon = "check_circle",
  preview,
  insert,
  validate,
  reviewExtra,
}: {
  id: string;
  fields: FormField[];
  initial?: Values;
  submit?: string;
  /** Gravação no estado de demonstração (telas ainda não ligadas ao servidor). */
  onSave?: (s: PortalState, v: Values) => PortalState;
  /**
   * F2 · Gravação no servidor. Com ela, `onSave` não é usado: o rascunho só é
   * apagado depois da confirmação do servidor; em erro, a conferência mostra
   * a mensagem e o rascunho continua.
   */
  onSubmit?: (v: Values) => Promise<void>;
  onSaved?: () => void;
  children?: ReactNode;
  /** "stitch": seções numeradas e barra de ações das telas finais (opt-in). */
  variant?: "stitch";
  sections?: Record<string, FormSection>;
  /** Ações secundárias exibidas na barra (variante Stitch). */
  actions?: ReactNode;
  reviewTitle?: string;
  draftLabel?: string;
  submitIcon?: string;
  /** Variante Stitch: resumo calculado dos valores, antes das ações (ex.: revisão do encaminhamento). */
  preview?: (values: Values) => ReactNode;
  /**
   * B2.3: conteúdo exibido logo depois de um campo (ex.: finalidade da
   * orientação), com acesso ao rascunho. Não entra na lista de campos.
   */
  insert?: {
    after: string;
    render: (values: Values, set: (patch: Values) => void) => ReactNode;
  };
  /** B2.3: validação adicional antes da conferência; devolve a mensagem. */
  validate?: (values: Values) => string;
  /** B2.3: linhas adicionais na conferência. */
  reviewExtra?: (values: Values) => ReactNode;
}) {
  const formId = useId();
  const { state, update } = usePortal();
  const d = useDraft(
    id,
    legacyDraft(
      state,
      id,
      Object.fromEntries(
        fields.map((f) => [f.name, initial[f.name] ?? f.options?.[0] ?? ""]),
      ),
    ),
  );
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const visible = fields.filter((f) => !f.when || f.when(d.value));
  const hidden = fields.filter((f) => !visible.includes(f));
  const payload = () =>
    hidden.length
      ? { ...d.value, ...Object.fromEntries(hidden.map((f) => [f.name, ""])) }
      : d.value;
  const renderField = (f: FormField) =>
    insert && insert.after === f.name ? (
      <Fragment key={f.name}>
        {renderFieldBase(f)}
        {insert.render(d.value, (patch) => d.save({ ...d.value, ...patch }))}
      </Fragment>
    ) : (
      renderFieldBase(f)
    );
  const renderFieldBase = (f: FormField) => {
    const common = {
      label: f.label,
      help: f.help,
      required: f.required,
      ...(f.placeholder ? { placeholder: f.placeholder } : {}),
      value: d.value[f.name] ?? "",
      onChange: (
        e: React.ChangeEvent<
          HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
        >,
      ) => {
        setDone(false);
        d.save({ ...d.value, [f.name]: e.target.value });
      },
    };
    // Marcações múltiplas: opt-in por campo, em qualquer variante.
    if (f.display === "checks" && f.options) {
      const picked = (d.value[f.name] || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      return (
        <fieldset key={f.name} className="lp-choice is-checks">
          <legend>{f.label}</legend>
          <div className="lp-choice-options">
            {f.options.map((o) => (
              <label key={o} className="lp-choice-option">
                <input
                  type="checkbox"
                  value={o}
                  checked={picked.includes(o)}
                  onChange={(e) => {
                    setDone(false);
                    const next = e.target.checked
                      ? [...picked, o]
                      : picked.filter((x) => x !== o);
                    d.save({
                      ...d.value,
                      [f.name]: (f.options || [])
                        .filter((x) => next.includes(x))
                        .join(", "),
                    });
                  }}
                />
                <span>
                  <Icon name="check" size={16} className="lp-choice-check" />
                  {o}
                </span>
              </label>
            ))}
          </div>
          {f.help && <small>{f.help}</small>}
        </fieldset>
      );
    }
    if (variant === "stitch" && f.display === "choices" && f.options)
      return (
        <fieldset key={f.name} className="lp-choice">
          <legend>{f.label}</legend>
          <div className="lp-choice-options">
            {f.options.map((o) => (
              <label key={o} className="lp-choice-option">
                <input
                  type="radio"
                  name={formId + f.name}
                  value={o}
                  checked={(d.value[f.name] ?? "") === o}
                  onChange={common.onChange}
                />
                <span>
                  <Icon name="check" size={16} className="lp-choice-check" />
                  {o}
                </span>
              </label>
            ))}
          </div>
          {f.help && <small>{f.help}</small>}
        </fieldset>
      );
    return f.options ? (
      <Select key={f.name} {...common} options={f.options} />
    ) : f.type === "text" ||
      f.type === "date" ||
      f.type === "number" ||
      f.type === "time" ? (
      <Field key={f.name} {...common} type={f.type} />
    ) : (
      <TextArea key={f.name} {...common} />
    );
  };
  return (
    <>
      <form
        className={variant === "stitch" ? "record-form lp-form" : "record-form"}
        onInvalidCapture={(e) => {
          // Campo obrigatório dentro de seção recolhida: abre a seção.
          const box = (e.target as HTMLElement).closest?.("details");
          if (variant === "stitch" && box && !box.open) box.open = true;
        }}
        onSubmit={(e) => {
          e.preventDefault();
          if (visible.some((f) => f.required && !d.value[f.name]?.trim())) {
            setError("Preencha os campos obrigatórios.");
            return;
          }
          const invalid = validate?.(d.value);
          if (invalid) {
            setError(invalid);
            return;
          }
          setError("");
          setReview(true);
        }}
      >
        {children}
        {[...new Set(visible.map((f) => f.group || ""))].map((group) => {
          const groupFields = visible.filter((f) => (f.group || "") === group);
          if (variant !== "stitch")
            return (
              <fieldset key={group} className="record-fieldset">
                {group && <legend>{group}</legend>}
                {groupFields.map(renderField)}
              </fieldset>
            );
          const section = sections[group] || { title: group };
          const subgroups = [
            ...new Set(groupFields.map((f) => f.subgroup || "")),
          ];
          const num =
            section.number !== undefined ? (
              <span className="lp-form-num" aria-hidden>
                {section.number}
              </span>
            ) : section.icon ? (
              <span className="lp-form-num is-icon" aria-hidden>
                <Icon name={section.icon} size={18} />
              </span>
            ) : null;
          const status = section.status?.(d.value);
          const body = (
            <>
              {section.lead && (
                <div className="lp-form-lead">{section.lead}</div>
              )}
              {subgroups.map((sub) =>
                sub ? (
                  <div
                    className="lp-form-sub"
                    key={sub}
                    role="group"
                    aria-label={sub}
                  >
                    <p className="lp-form-sub-title" aria-hidden>
                      {sub}
                    </p>
                    {groupFields
                      .filter((f) => f.subgroup === sub)
                      .map(renderField)}
                  </div>
                ) : (
                  <Fragment key="-">
                    {groupFields.filter((f) => !f.subgroup).map(renderField)}
                  </Fragment>
                ),
              )}
              {section.note && (
                <div className="lp-form-note">{section.note}</div>
              )}
            </>
          );
          if (section.collapsible || section.status || section.lead)
            return (
              <details
                key={group}
                className={`lp-form-collapse ${section.tone ? "is-" + section.tone : ""} ${section.collapsible ? "" : "is-fixed"}`}
                data-section={group}
                open={section.collapsible ? section.open : true}
              >
                <summary
                  className="lp-form-summary"
                  tabIndex={section.collapsible ? undefined : -1}
                  onClick={
                    section.collapsible ? undefined : (e) => e.preventDefault()
                  }
                >
                  {num}
                  <span className="lp-form-legend-text">{section.title}</span>
                  {status && <span className="lp-form-badge">{status}</span>}
                  {section.collapsible && (
                    <Icon
                      name="expand_more"
                      size={20}
                      className="lp-form-caret"
                    />
                  )}
                </summary>
                <fieldset className="record-fieldset lp-form-section is-inner">
                  <legend className="visually-hidden">{section.title}</legend>
                  {body}
                </fieldset>
              </details>
            );
          return (
            <fieldset
              key={group}
              className="record-fieldset lp-form-section"
              data-section={group}
            >
              {section.title && (
                <legend className="lp-form-legend">
                  {section.number !== undefined ? (
                    <span className="lp-form-num" aria-hidden>
                      {section.number}
                    </span>
                  ) : section.icon ? (
                    <span className="lp-form-num is-icon" aria-hidden>
                      <Icon name={section.icon} size={18} />
                    </span>
                  ) : null}
                  <span className="lp-form-legend-text">{section.title}</span>
                  {section.badge && (
                    <span className="lp-form-badge">{section.badge}</span>
                  )}
                </legend>
              )}
              {subgroups.map((sub) =>
                sub ? (
                  <div
                    className="lp-form-sub"
                    key={sub}
                    role="group"
                    aria-label={sub}
                  >
                    <p className="lp-form-sub-title" aria-hidden>
                      {sub}
                    </p>
                    {groupFields
                      .filter((f) => f.subgroup === sub)
                      .map(renderField)}
                  </div>
                ) : (
                  <Fragment key="-">
                    {groupFields.filter((f) => !f.subgroup).map(renderField)}
                  </Fragment>
                ),
              )}
              {section.note && (
                <div className="lp-form-note">{section.note}</div>
              )}
            </fieldset>
          );
        })}
        {(error || d.error) && (
          <p role="alert" className="error">
            {error || d.error}
          </p>
        )}
        {preview?.(d.value)}
        {done && <p role="status">Registro salvo.</p>}
        <div
          className={
            variant === "stitch"
              ? "form-actions lp-form-actions"
              : "form-actions"
          }
        >
          {variant === "stitch" && actions}
          <Button type="submit" variant="primary" disabled={!d.ready}>
            {variant === "stitch" && <Icon name={submitIcon} size={20} />}
            {submit}
          </Button>
          <span className={d.error ? "draft-status is-error" : "draft-status"}>
            {d.error ? (
              <CloudAlert size={18} aria-hidden />
            ) : (
              <CloudCheck size={18} aria-hidden />
            )}
            {d.error ? "Rascunho não salvo" : draftLabel}
          </span>
        </div>
      </form>
      {review && (
        <ConfirmDialog
          title={reviewTitle}
          onClose={() => setReview(false)}
          onConfirm={async () => {
            if (onSubmit) {
              await onSubmit(payload());
              d.clear(false);
              setDone(true);
              onSaved?.();
              return;
            }
            if (!onSave) throw new Error("Gravação indisponível nesta tela.");
            update((s) => {
              const next = onSave(s, payload());
              return {
                ...next,
                professor: {
                  ...next.professor,
                  nextDraftResolved: {
                    ...obj(next.professor.nextDraftResolved),
                    [id.split(":").slice(0, 2).join(":")]: true,
                  },
                },
              };
            });
            d.clear(false);
            setDone(true);
            onSaved?.();
          }}
        >
          {visible.map((f) => (
            <div className="topic" key={f.name}>
              <h3>{f.label}</h3>
              <p>
                {f.type === "date" &&
                /^\d{4}-\d{2}-\d{2}$/.test(d.value[f.name] || "")
                  ? d.value[f.name].split("-").reverse().join("/")
                  : d.value[f.name] || "Não informado"}
              </p>
            </div>
          ))}
          {reviewExtra?.(d.value)}
        </ConfirmDialog>
      )}
    </>
  );
}
