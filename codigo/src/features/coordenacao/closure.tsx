"use client";
import { initials } from "@/components/atoms/initials";
import { ShieldCheck as ShieldCheckIcon } from "lucide-react";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { PortalLink } from "@/components/atoms/portal-link";
import { usePortal } from "@/infrastructure/portal-provider";
import { RecordForm } from "@/components/organisms/record-form";
import { Section, Disclosure } from "@/components/molecules/section";
import { Collection } from "@/components/organisms/collection";
import {
  obj,
  list,
  str,
  stamp,
  assertVersion,
  taskVersion,
  type RecordData,
  today,
} from "@/domain/records";
import {
  taskStatus,
  exceptionStatus,
  exceptionSignature,
} from "@/domain/closure";
import { personById } from "@/data/catalog";
import { isFrozenReport } from "@/domain/report-rectification";
import pedagogy from "@/data/pedagogy.json";

export function ReportDelivery({
  personId,
  coordination,
}: {
  personId: string;
  coordination: boolean;
}) {
  const { state } = usePortal();

  const r = state.professor.reports[personId];
  if (!r) return null;
  return (
    <Section title="Entrega do relatório">
      <p>
        Versão {r.version} ·{" "}
        {list(r.deliveries).length
          ? str(list(r.deliveries).at(-1)?.result)
          : "Entrega não registrada"}
      </p>
      {coordination && isFrozenReport(r) && (
        <RecordForm
          key={JSON.stringify(r)}
          id={"delivery:" + personId + ":" + r.version}
          submit="Conferir registro de entrega"
          fields={[
            {
              name: "medium",
              label: "Meio da entrega",
              options: ["WhatsApp", "E-mail", "Presencial", "Outro"],
              required: true,
            },
            {
              name: "date",
              label: "Data da tentativa / entrega",
              type: "date",
              required: true,
            },
            {
              name: "owner",
              label: "Responsável pela entrega",
              type: "text",
              required: true,
            },
            {
              name: "result",
              label: "Resultado",
              options: ["Entregue", "Falha na entrega"],
              required: true,
            },
            {
              name: "note",
              label: "Comprovante ou observação",
              required: true,
            },
          ]}
          onSave={(s, v) => {
            assertVersion(s.professor.reports[personId], r);
            // CT-19: a entrega vale para a versão Aprovada ou Retificada.
            if (!isFrozenReport(r))
              throw Error("A entrega exige uma versão aprovada.");
            if (v.date > today)
              throw Error("A entrega não pode ter data futura.");
            return {
              ...s,
              professor: {
                ...s.professor,
                reports: {
                  ...s.professor.reports,
                  [personId]: {
                    ...r,
                    deliveries: [
                      ...list(r.deliveries),
                      { ...v, version: r.version, at: stamp() },
                    ],
                  },
                },
              },
            };
          }}
        >
          <p>
            Registre uma entrega realizada fora do portal. Esta ação não envia
            mensagens à família.
          </p>
        </RecordForm>
      )}
      <Disclosure title="Tentativas de entrega">
        {list(r.deliveries).map((d, i) => (
          <p key={i}>
            {str(d.date)} · {str(d.result)} · {str(d.medium)} · {str(d.owner)} ·{" "}
            {str(d.note)}
          </p>
        ))}
      </Disclosure>
    </Section>
  );
}
/**
 * Validação de uma exceção "Não aplicável" do mapa (formulário existente,
 * usado na C-08). Regras inalteradas: justificativa e revisão futura para
 * validar; a assinatura invalida a decisão se a exceção mudar.
 */
export function ExceptionForm({
  personId,
  k,
  v,
}: {
  personId: string;
  k: string;
  v: unknown;
}) {
  const { state } = usePortal();
  const { author } = useActingAuthor();
  const r = state.maps[personId];
  if (!r) return null;
  return (
    <RecordForm
      key={JSON.stringify(r)}
      id={"exception:" + personId + ":" + k + ":" + r.version}
      fields={[
        {
          name: "decision",
          label: "Validação da exceção",
          options: ["Validado", "Devolvido para ajuste"],
          required: true,
        },
        {
          name: "note",
          label: "Justificativa da decisão",
          required: true,
        },
      ]}
      onSave={(s, values) => {
        assertVersion(s.maps[personId], r);
        const c = obj(v);
        if (
          values.decision === "Validado" &&
          (!str(c.reason).trim() ||
            (c.duration !== "Permanente" && str(c.review) <= today))
        )
          throw Error("Confira justificativa e data futura de revisão.");
        return {
          ...s,
          maps: {
            ...s.maps,
            [personId]: {
              ...r,
              contents: {
                ...obj(r.contents),
                [k]: {
                  ...c,
                  validation: {
                    state: values.decision,
                    note: values.note,
                    signature: exceptionSignature(c),
                    at: stamp(),
                    author,
                  },
                  validationHistory: [
                    ...list(c.validationHistory),
                    {
                      state: values.decision,
                      note: values.note,
                      at: stamp(),
                      author,
                    },
                  ],
                },
              },
            },
          },
        };
      }}
    />
  );
}
export function MapValidation({ personId }: { personId: string }) {
  const { state } = usePortal();
  const r = state.maps[personId];
  const p = personById(personId);
  if (!r || !p) return null;
  const matrix = (
    pedagogy.matrices as Record<string, { columns: string[][] }[]>
  )[p.instrument];
  const entries = Object.entries(obj(r.contents)).filter(
    ([, v]) => obj(v).state === "Não aplicável",
  );
  return (
    <Section title="Validar exceções do mapa">
      <Collection
        id={"exceptions:" + personId}
        media={() => <ShieldCheckIcon size={20} />}
        items={entries}
        getId={(e) => e[0]}
        search={([k, v]) => k + " " + str(obj(v).reason)}
        label="exceções"
        renderRow={([k, v]) => {
          const [n, a, i] = k.split("-").map(Number);
          return (
            <div>
              <h3>{matrix?.[n]?.columns[a]?.[i] || k}</h3>
              <p>{exceptionStatus(obj(v))}</p>
            </div>
          );
        }}
        renderDetail={([k, v]) => (
          <>
            <p>
              {str(obj(v).reason)} · {str(obj(v).duration) || "Temporária"} ·{" "}
              {str(obj(v).review)}
            </p>
            <ExceptionForm personId={personId} k={k} v={v} />
            <Disclosure title="Histórico da validação">
              {list(obj(v).validationHistory).map((d, i) => (
                <p key={i}>
                  {str(d.state)} · {str(d.note)} · {str(d.at)}
                </p>
              ))}
            </Disclosure>
          </>
        )}
      />
    </Section>
  );
}
/** Ações do ciclo (prazo, encerrar, reabrir) e histórico. Regras inalteradas. */
export function CycleActions({ cycle }: { cycle: RecordData }) {
  const { author } = useActingAuthor();
  return (
    <>
      <RecordForm
        key={JSON.stringify(cycle)}
        id={"cycle-control:" + str(cycle.id)}
        initial={{ action: "Atualizar prazo", deadline: str(cycle.deadline) }}
        fields={[
          {
            name: "action",
            label: "Ação no ciclo",
            options: ["Atualizar prazo", "Encerrar ciclo", "Reabrir ciclo"],
            required: true,
          },
          {
            name: "deadline",
            label: "Prazo revisado",
            type: "date",
            required: true,
          },
          { name: "reason", label: "Motivo", required: true },
        ]}
        onSave={(s, v) => {
          const cs = obj(s.coordination);
          assertVersion(
            list(cs.cycles).find((c) => c.id === cycle.id),
            cycle,
          );
          if (
            v.action === "Encerrar ciclo" &&
            list(cycle.tasks).some((t) => taskStatus(s, t) !== "Concluído")
          )
            throw Error(
              "Conclua a análise de todas as atividades antes de encerrar o ciclo.",
            );
          return {
            ...s,
            coordination: {
              ...cs,
              cycles: list(cs.cycles).map((c) =>
                c.id !== cycle.id
                  ? c
                  : {
                      ...c,
                      deadline: v.deadline,
                      state:
                        v.action === "Encerrar ciclo"
                          ? "Encerrado"
                          : v.action === "Reabrir ciclo"
                            ? "Aberto"
                            : c.state || "Aberto",
                      history: [
                        ...list(c.history),
                        { ...v, at: stamp(), author },
                      ],
                    },
              ),
            },
          };
        }}
      />
    </>
  );
}
/** Análise de uma tarefa de mapa ou Momento Atual (regras inalteradas). */
/** Rótulos da C-08 para os valores existentes da análise da tarefa. */
const LEVELING_DECISION: Record<string, string> = {
  "Validar leitura": "Concluído",
  "Devolver para revisão": "Devolvido para ajuste",
};
export const LEVELING_TARGETS = [
  "Conteúdo Musical",
  "Conteúdo Técnico",
  "Exceção Não aplicável",
];
/**
 * Análise da tarefa do ciclo (C-06 e, para o nivelamento, C-08). Regras
 * inalteradas. A autoria da decisão passa a ser gravada (`author`). Na C-08
 * (`leveling`) os rótulos são "Validar leitura" / "Devolver para revisão",
 * gravados com os mesmos valores do domínio ("Concluído" / "Devolvido para
 * ajuste"), e a devolução indica a dimensão ou a exceção a revisar.
 */
export function TaskReviewForm({
  cycle,
  t,
  leveling = false,
}: {
  cycle: RecordData;
  t: RecordData;
  leveling?: boolean;
}) {
  const { state } = usePortal();
  const { author } = useActingAuthor();
  return (
    <RecordForm
      id={
        (leveling ? "leveling-review:" : "task-review:") +
        str(t.id) +
        ":" +
        taskVersion(state, str(t.pid), str(t.kind))
      }
      submit={leveling ? "Conferir decisão" : undefined}
      reviewTitle={leveling ? "Conferir decisão sobre a leitura" : undefined}
      fields={
        leveling
          ? [
              {
                name: "decision",
                label: "Decisão",
                options: Object.keys(LEVELING_DECISION),
                required: true,
              },
              {
                name: "dimension",
                label: "Dimensão a revisar (na devolução)",
                options: LEVELING_TARGETS,
              },
              {
                name: "note",
                label: "Orientação ao professor",
                required: true,
              },
            ]
          : [
              {
                name: "decision",
                label: "Resultado da análise",
                options: ["Concluído", "Devolvido para ajuste"],
                required: true,
              },
              {
                name: "note",
                label: "Orientação / síntese",
                required: true,
              },
            ]
      }
      initial={
        leveling
          ? { decision: "Validar leitura", dimension: LEVELING_TARGETS[0] }
          : undefined
      }
      onSave={(s, raw) => {
        const v = leveling
          ? {
              decision: LEVELING_DECISION[raw.decision] || raw.decision,
              note: raw.note,
              ...(LEVELING_DECISION[raw.decision] === "Devolvido para ajuste"
                ? { dimension: raw.dimension || LEVELING_TARGETS[0] }
                : {}),
            }
          : raw;
        const cs = obj(s.coordination);
        assertVersion(
          list(cs.cycles).find((c) => c.id === cycle.id),
          cycle,
        );
        const version = taskVersion(s, str(t.pid), str(t.kind));
        if (
          obj(t.review).state === "Devolvido para ajuste" &&
          obj(t.review).version === version &&
          v.decision === "Concluído"
        )
          throw Error("Aguarde o reenvio da atividade corrigida.");
        if (version <= Number(t.baseline))
          throw Error("Aguarde o envio do professor.");
        if (
          v.decision === "Concluído" &&
          t.kind === "Revisão do mapa" &&
          Object.values(obj(s.maps[str(t.pid)]?.contents)).some(
            (c) =>
              obj(c).state === "Não aplicável" &&
              exceptionStatus(obj(c)) !== "Validado",
          )
        )
          throw Error("Valide as exceções do mapa antes de concluir.");
        return {
          ...s,
          coordination: {
            ...cs,
            cycles: list(cs.cycles).map((c) =>
              c.id !== cycle.id
                ? c
                : {
                    ...c,
                    tasks: list(c.tasks).map((x) =>
                      x.id !== t.id
                        ? x
                        : {
                            ...x,
                            review: {
                              state: v.decision,
                              note: v.note,
                              ...(v.dimension
                                ? { dimension: v.dimension }
                                : {}),
                              version,
                              at: stamp(),
                              author,
                            },
                            history: [
                              ...list(x.history),
                              { ...v, version, at: stamp(), author },
                            ],
                          },
                    ),
                  },
            ),
          },
        };
      }}
    />
  );
}
export function CycleControl({ cycle }: { cycle: RecordData }) {
  const { state } = usePortal();
  return (
    <>
      <p>{str(cycle.state) || "Aberto"}</p>
      <CycleActions cycle={cycle} />
      <Disclosure title="Histórico do ciclo">
        {list(cycle.history).map((h, i) => (
          <p key={i}>
            {str(h.action)} · {str(h.reason)} · {str(h.at)}
          </p>
        ))}
      </Disclosure>
      {cycle.state !== "Encerrado" && (
        <Collection
          id={"cycle-review:" + str(cycle.id)}
          media={(t) => initials(personById(str(t.pid))?.name)}
          items={list(cycle.tasks)}
          getId={(t) => str(t.id)}
          search={(t) => personById(str(t.pid))?.name || ""}
          label="análises"
          renderRow={(t) => (
            <p>
              {personById(str(t.pid))?.name} · {taskStatus(state, t)}
            </p>
          )}
          renderDetail={(t) => (
            <>
              {t.kind === "Relatório semestral" ? (
                <PortalLink screen="C-07" params={{ j: str(t.pid) }}>
                  Analisar relatório
                </PortalLink>
              ) : (
                <TaskReviewForm cycle={cycle} t={t} />
              )}
            </>
          )}
        />
      )}
    </>
  );
}
