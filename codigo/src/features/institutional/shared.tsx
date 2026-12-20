"use client";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import {
  RecordForm,
  type FormField,
  type Values,
} from "@/components/organisms/record-form";
import { Section, Disclosure, Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { usePortal } from "@/infrastructure/portal-provider";
import { obj, list, str, stamp, uid, assertVersion } from "@/domain/records";
import type { PortalState } from "@/domain/models";
export const data = (s: PortalState) => obj(s.institutional);
export function saveRecord(
  s: PortalState,
  key: string,
  v: Values,
  author: string,
  expected: unknown,
): PortalState {
  const current = data(s)[key];
  assertVersion(current, expected);
  const record = {
    ...v,
    version: Number(obj(current).version || 0) + 1,
    at: stamp(),
    author,
    previous: current,
  };
  return {
    ...s,
    institutional: {
      ...data(s),
      [key]: record,
      audit: [
        {
          id: uid(),
          key,
          at: record.at,
          author,
          before: current,
          after: record,
        },
        ...list(data(s).audit),
      ],
    },
  };
}
export function SavedForm({
  recordKey,
  title,
  fields,
  initial = {},
  author = "Coordenação",
  effect,
  plain = false,
}: {
  recordKey: string;
  title: string;
  /** Só o formulário, sem título nem histórico de versões (uso em modal). */
  plain?: boolean;
  fields: FormField[];
  initial?: Values;
  author?: string;
  effect?: (s: PortalState, v: Values) => PortalState;
}) {
  const { state } = usePortal();
  const acting = useActingAuthor();
  const current = data(state)[recordKey];
  const record = obj(current);
  const form = (
    <RecordForm
      key={recordKey + str(record.version)}
      id={"institutional:" + recordKey + ":" + str(record.version)}
      fields={fields}
      initial={
        {
          ...initial,
          ...Object.fromEntries(
            Object.entries(record).filter(([, v]) => typeof v === "string"),
          ),
        } as Values
      }
      onSave={(s, v) => {
        const next = saveRecord(
          s,
          recordKey,
          v,
          acting.direction ? acting.author : author,
          current,
        );
        return effect ? effect(next, v) : next;
      }}
    />
  );
  if (plain) return form;
  return (
    <Section title={title}>
      {form}
      {current !== undefined && <History record={record} />}
    </Section>
  );
}
export function History({ record }: { record: unknown }) {
  const rows = [];
  let r = obj(record);
  while (Object.keys(r).length) {
    rows.push(r);
    r = obj(r.previous);
  }
  return (
    <Disclosure title="Histórico de versões">
      {rows.map((v, i) => (
        <div className="topic" key={i}>
          <strong>
            Versão {str(v.version)} · {str(v.author)} · {str(v.at)}
          </strong>
          <dl>
            {Object.entries(v)
              .filter(
                ([k, val]) =>
                  !["previous", "version", "at", "author"].includes(k) &&
                  typeof val === "string",
              )
              .map(([k, val]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{str(val)}</dd>
                </div>
              ))}
          </dl>
        </div>
      ))}
    </Disclosure>
  );
}
export function Links({ items }: { items: [string, string, string?][] }) {
  return (
    <div className="institutional-links">
      {items.map(([screen, title, note]) => (
        <PortalLink
          key={screen + title}
          screen={screen}
          className="institutional-link"
        >
          <span>
            <strong>{title}</strong>
            {note && <small>{note}</small>}
          </span>
          <span aria-hidden>→</span>
        </PortalLink>
      ))}
    </div>
  );
}
export function RecordList({
  prefix,
  title,
}: {
  prefix: string;
  title: string;
}) {
  const { state } = usePortal();

  const records = Object.entries(data(state)).filter(([k]) =>
    k.startsWith(prefix),
  );
  return (
    <Section title={title}>
      {records.length ? (
        records.map(([key, r]) => <History key={key} record={r} />)
      ) : (
        <Empty>Nenhum registro nesta sessão.</Empty>
      )}
    </Section>
  );
}
/** Textos de apoio específicos dos campos de registro (orientam a escrita, não criam regra). */
const HINTS: Record<string, string> = {
  "Entrega do relatório": "Ex.: operação autorizada após aprovação",
  "Fuso institucional": "Ex.: America/Fortaleza",
  "Condições de acesso às experiências": "Descreva as condições conforme a regra vigente",
  Notificações: "Descreva como os avisos devem chegar",
  "Orientação para urgência": "Indique a quem recorrer em necessidade imediata",
  "Motivo da alteração": "Ex.: explique por que a regra muda",
  "Lote ou referência": "Ex.: identificação do lote ou da execução",
  "Ocorrência observada": "Descreva o que foi observado",
  "Plano de conferência": "Liste os passos de conferência previstos",
  "Matriz e versão": "Ex.: nome da matriz e versão conferida",
  "Referência homologada": "Ex.: documento ou ata de homologação",
  "Responsável pedagógico": "Nome de quem responde pela matriz",
  "Resultado da conferência": "Descreva o resultado da conferência",
  "Retorno para a coordenação": "Descreva o que foi conferido no Emusys",
  "Cópia e data de referência": "Ex.: identificação da cópia e data",
  "Responsável pela autorização": "Nome de quem autoriza a verificação",
  "Ambiente isolado": "Ex.: ambiente de teste utilizado",
  "Critérios de integridade": "Liste o que será conferido para dar a cópia por íntegra",
  "Resultado observado": "Descreva o resultado, se já houver",
};
export const field = (
  name: string,
  type = "textarea",
  required = true,
): FormField => ({
  name,
  label: name,
  type,
  required,
  ...(HINTS[name]
    ? { placeholder: HINTS[name] }
    : type === "textarea"
      ? { placeholder: "Escreva aqui" }
      : type === "text"
        ? { placeholder: "Preencha este campo" }
        : {}),
});
export const choice = (name: string, options: string[]): FormField => ({
  name,
  label: name,
  options,
  required: true,
});
