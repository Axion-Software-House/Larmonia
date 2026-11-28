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
}: {
  recordKey: string;
  title: string;
  fields: FormField[];
  initial?: Values;
  author?: string;
  effect?: (s: PortalState, v: Values) => PortalState;
}) {
  const { state } = usePortal();
  const acting = useActingAuthor();
  const current = data(state)[recordKey];
  const record = obj(current);
  return (
    <Section title={title}>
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
          const next = saveRecord(s, recordKey, v, acting.direction ? acting.author : author, current);
          return effect ? effect(next, v) : next;
        }}
      />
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
export const field = (
  name: string,
  type = "textarea",
  required = true,
): FormField => ({ name, label: name, type, required });
export const choice = (name: string, options: string[]): FormField => ({
  name,
  label: name,
  options,
  required: true,
});
