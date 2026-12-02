"use client";
import { NUCLEI, PARTICIPATION } from "@/domain/encounter-flow";
import { initials } from "@/components/atoms/initials";
import { Music2 as Music2Icon } from "lucide-react";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { usePortal } from "@/infrastructure/portal-provider";
import { RecordForm } from "@/components/organisms/record-form";
import { Collection } from "@/components/organisms/collection";
import { Section, Disclosure } from "@/components/molecules/section";
import {
  list,
  obj,
  str,
  uid,
  stamp,
  assertVersion,
  type RecordData,
  today,
} from "@/domain/records";
import { personById } from "@/data/catalog";

export function Offers({
  coordination = false,
  personId,
}: {
  coordination?: boolean;
  personId?: string;
}) {
  const { state } = usePortal();

  const offers = list(obj(state.coordination).offers);
  return (
    <Section title="Ofertas de encontros e sessões">
      {coordination && (
        <Disclosure title="Criar oferta">
          <OfferCreateForm />
        </Disclosure>
      )}
      <Collection
        id={"offers-" + (coordination ? "coord" : personId || "prof")}
        media={() => <Music2Icon size={20} />}
        items={offers}
        getId={(o) => str(o.id)}
        search={(o) => [o.title, o.type, o.group, o.audience].join(" ")}
        filters={[
          { key: "type", label: "Tipo", value: (o) => str(o.type) },
          { key: "state", label: "Situação", value: (o) => str(o.state) },
        ]}
        label="ofertas"
        renderRow={(o) => (
          <div>
            <h3>{str(o.title)}</h3>
            <p>
              {str(o.type)} · {str(o.date)} · {str(o.state)}
            </p>
            <p>
              {
                list(state.indications).filter(
                  (i) => i.offerId === o.id && i.participation === "Confirmada",
                ).length
              }{" "}
              / {str(o.capacity)} vagas ocupadas
            </p>
          </div>
        )}
        renderDetail={(o) => (
          <OfferDetail
            offer={o}
            coordination={coordination}
            personId={personId}
          />
        )}
      />
    </Section>
  );
}
function OfferDetail({
  offer: o,
  coordination,
  personId,
}: {
  offer: RecordData;
  coordination: boolean;
  personId?: string;
}) {
  const { state } = usePortal();
  const participants = list(state.indications).filter(
    (i) => i.offerId === o.id && i.participation === "Confirmada",
  );
  return (
    <>
      <p>{str(o.objective)}</p>
      <p>Público: {str(o.audience)}</p>
      <p>Condição de acesso: {str(o.conditions)}</p>
      <p>
        {str(o.date)} · {str(o.time)} · {str(o.group)}
      </p>
      {coordination && <OfferManageForm offer={o} />}
      <Collection
        id={"participants:" + o.id + ":" + (coordination ? "coord" : personId)}
        media={(i) => initials(personById(str(i.person))?.name)}
        items={participants.filter(
          (i) => coordination || i.person === personId,
        )}
        getId={(i) => str(i.id)}
        search={(i) => personById(str(i.person))?.name || ""}
        label="participantes"
        renderRow={(i) => (
          <p>
            {personById(str(i.person))?.name} ·{" "}
            {str(i.attendance) || "Presença não registrada"}
          </p>
        )}
        renderDetail={(i) => (
          <>
            {coordination && <AttendanceForm offer={o} i={i} />}
            <p>{str(i.attendanceNote)}</p>
          </>
        )}
      />
      <Disclosure title="Histórico da oferta">
        {list(o.history).map((h, i) => (
          <p key={i}>
            {str(h.at)} · {str(h.state)} · {str(h.note)}
          </p>
        ))}
      </Disclosure>
    </>
  );
}

/**
 * Condições de participação (D6, D-PD-26), para Encontros e Sessões.
 * Mantido o nome exportado; valores da v1.6, sem campo financeiro.
 */
export const ENCOUNTER_ACCESS = PARTICIPATION;
const CHOOSE_ACCESS = "Selecione a condição";

/**
 * Proposta de oferta (`offer-create`, CT-02). Núcleos participantes (um,
 * vários ou todos) e condição de participação obrigatórios. A oferta nasce
 * "Proposta": só é publicada, para os núcleos que confirmarem (CT-16), pela
 * ação de publicação na C-13. Indicação não vira inscrição.
 */
export function OfferCreateForm({ onSaved }: { onSaved?: () => void }) {
  const { author } = useActingAuthor();
  return (
    <RecordForm
      id="offer-create"
      onSaved={onSaved}
      fields={[
        {
          name: "title",
          label: "Nome da oferta",
          type: "text",
          required: true,
        },
        {
          name: "type",
          label: "Tipo de oferta",
          options: ["Encontro Musical", "Sessão Musical"],
          required: true,
        },
        { name: "objective", label: "Objetivo", required: true },
        {
          name: "audience",
          label: "Público e critérios",
          help: "Idade, núcleo, nível, instrumento, repertório ou habilidade, conforme a experiência. A elegibilidade é conferida pela Coordenação; o Portal não seleciona alunos.",
          required: true,
        },
        {
          name: "nuclei",
          label: "Núcleos participantes",
          options: [...NUCLEI],
          display: "checks",
          required: true,
          help: "Cada núcleo confirma ou recusa. A oferta é publicada só para os núcleos que confirmarem.",
        },
        {
          name: "access",
          label: "Condição de participação",
          options: [CHOOSE_ACCESS, ...PARTICIPATION],
          required: true,
        },
        {
          name: "conditions",
          label: "Detalhe da condição",
          help: "Como a condição escolhida se aplica. Sem valores, cobrança ou pagamento.",
          required: true,
        },
        { name: "date", label: "Data", type: "date", required: true },
        { name: "time", label: "Horário", type: "time", required: true },
        {
          name: "capacity",
          label: "Vagas",
          type: "number",
          required: true,
        },
        {
          name: "group",
          label: "Grupo / turma",
          type: "text",
          required: true,
        },
      ]}
      onSave={(s, v) => {
        if (!["Encontro Musical", "Sessão Musical"].includes(v.type))
          throw Error("Escolha Encontro Musical ou Sessão Musical.");
        const nuclei = (v.nuclei || "")
          .split(",")
          .map((x) => x.trim())
          .filter((x) => (NUCLEI as readonly string[]).includes(x));
        if (!nuclei.length)
          throw Error("Escolha ao menos um núcleo participante.");
        if (!(PARTICIPATION as readonly string[]).includes(v.access))
          throw Error(
            "Informe a condição de acesso: Incluída, Inscrição específica ou Exceção autorizada.",
          );
        if (
          list(obj(s.coordination).offers).some(
            (o) => o.title === v.title && o.date === v.date,
          )
        )
          throw Error(
            "Já existe oferta com esse nome e data. Use um nome que identifique a turma.",
          );
        if (!Number.isInteger(Number(v.capacity)) || Number(v.capacity) < 1)
          throw Error("Informe um número inteiro positivo de vagas.");
        const at = stamp();
        return {
          ...s,
          coordination: {
            ...obj(s.coordination),
            offers: [
              ...list(obj(s.coordination).offers),
              {
                ...v,
                nuclei: nuclei.join(", "),
                nucleusResponses: {},
                id: uid(),
                state: "Proposta",
                at,
                author,
                history: [],
              },
            ],
          },
        };
      }}
    />
  );
}

/** Situação, vagas, data e grupo da oferta (`offer-manage`), com histórico. */
export function OfferManageForm({ offer: o }: { offer: RecordData }) {
  const { author } = useActingAuthor();
  return (
    <RecordForm
      key={JSON.stringify(o)}
      id={"offer-manage:" + o.id}
      initial={{
        state: str(o.state),
        capacity: str(o.capacity),
        date: str(o.date),
        time: str(o.time),
        group: str(o.group),
      }}
      fields={[
        {
          name: "state",
          label: "Situação da oferta",
          options: [
            "Aberta",
            "Inscrições encerradas",
            "Realizada",
            "Cancelada",
          ],
          required: true,
        },
        {
          name: "capacity",
          label: "Vagas",
          type: "number",
          required: true,
        },
        { name: "date", label: "Data", type: "date", required: true },
        { name: "time", label: "Horário", type: "time", required: true },
        {
          name: "group",
          label: "Grupo / turma",
          type: "text",
          required: true,
        },
        { name: "note", label: "Síntese / motivo", required: true },
      ]}
      onSave={(s, v) => {
        assertVersion(
          list(obj(s.coordination).offers).find((x) => x.id === o.id),
          o,
        );
        const current = list(s.indications).filter(
          (i) => i.offerId === o.id && i.participation === "Confirmada",
        );
        if (
          !Number.isInteger(Number(v.capacity)) ||
          Number(v.capacity) < Math.max(1, current.length)
        )
          throw Error("As vagas não podem ser inferiores às confirmações.");
        if (
          v.state === "Realizada" &&
          (v.date > today ||
            current.some(
              (i) => !["Presente", "Ausente"].includes(str(i.attendance)),
            ))
        )
          throw Error(
            "Confira a data e registre a presença de todos antes de concluir.",
          );
        return {
          ...s,
          indications:
            v.state === "Cancelada"
              ? list(s.indications).map((i) =>
                  i.offerId !== o.id
                    ? i
                    : {
                        ...i,
                        participation: "Cancelada",
                        response: v.note,
                        history: [
                          { ...i, history: undefined },
                          ...list(i.history),
                        ],
                      },
                )
              : s.indications,
          coordination: {
            ...obj(s.coordination),
            offers: list(obj(s.coordination).offers).map((x) =>
              x.id !== o.id
                ? x
                : {
                    ...x,
                    ...v,
                    history: [
                      ...list(x.history),
                      { ...v, at: stamp(), author },
                    ],
                  },
            ),
          },
        };
      }}
    />
  );
}

/** Presença de um participante confirmado (`attendance`), após a data. */
export function AttendanceForm({
  offer: o,
  i,
}: {
  offer: RecordData;
  i: RecordData;
}) {
  return (
    <RecordForm
      key={JSON.stringify(i)}
      id={"attendance:" + i.id}
      fields={[
        {
          name: "attendance",
          label: "Presença",
          options: ["Presente", "Ausente"],
          required: true,
        },
        {
          name: "note",
          label: "Observação da participação",
          required: true,
        },
      ]}
      onSave={(s, v) => {
        assertVersion(
          list(s.indications).find((x) => x.id === i.id),
          i,
        );
        if (o.state === "Cancelada") throw Error("A oferta está cancelada.");
        if (str(o.date) > today)
          throw Error("Registre a presença após a data da oferta.");
        return {
          ...s,
          indications: list(s.indications).map((x) =>
            x.id !== i.id
              ? x
              : {
                  ...x,
                  attendance: v.attendance,
                  attendanceNote: v.note,
                  history: [{ ...x, history: undefined }, ...list(x.history)],
                },
          ),
        };
      }}
    />
  );
}
