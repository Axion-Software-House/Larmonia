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
  type RecordData,
  today,
} from "@/domain/records";
import {
  taskStatus,
  exceptionStatus,
  exceptionSignature,
} from "@/domain/closure";
import { personById } from "@/data/catalog";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import type {
  CicloLidoServidor,
  RelatorioLidoServidor,
  TarefaLidaServidor,
} from "@/domain/coordenacao-servidor";
import { useAtuacao } from "./servidor";
import { isFrozenReport } from "@/domain/report-rectification";
import pedagogy from "@/data/pedagogy.json";

export function ReportDelivery({
  personId,
  coordination,
  relatorio,
  onSalvo,
}: {
  personId: string;
  coordination: boolean;
  relatorio?: RelatorioLidoServidor;
  onSalvo?: () => void;
}) {
  const { state } = usePortal();
  const legacy = relatorio ? undefined : state.professor.reports[personId];
  if (!relatorio && !legacy) return null;
  const versao = relatorio ? relatorio.versaoConteudo : Number(legacy?.version ?? 0);
  const versaoEsperada = relatorio ? relatorio.versao : Number(legacy?.version ?? 0);
  const congelado = relatorio
    ? relatorio.situacao === "Aprovado" || relatorio.situacao === "Retificado"
    : isFrozenReport(legacy);
  const entregas = relatorio
    ? relatorio.entregas.map((d) => ({
        date: d.data,
        result: d.resultado,
        medium: d.meio,
        owner: d.responsavel,
        note: d.observacao,
      }))
    : list(legacy?.deliveries).map((d) => ({
        date: str(d.date),
        result: str(d.result),
        medium: str(d.medium),
        owner: str(d.owner),
        note: str(d.note),
      }));

  return (
    <Section title="Entrega do relatório">
      <p>
        Versão {versao} ·{" "}
        {entregas.length ? entregas.at(-1)?.result : "Entrega não registrada"}
      </p>
      {coordination && congelado && (
        <RecordForm
          key={`${personId}:${versaoEsperada}:${entregas.length}`}
          id={"delivery:" + personId + ":" + versao}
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
          onSubmit={async (v) => {
            await enviarApi(`/api/coordenacao/relatorios/${personId}/entrega/`, {
              chaveOperacao: novaChave(),
              versaoEsperada,
              meio: v.medium,
              data: v.date,
              responsavel: v.owner,
              resultado: v.result,
              observacao: v.note,
            });
            onSalvo?.();
          }}
        >
          <p>
            Registre uma entrega realizada fora do portal. Esta ação não envia
            mensagens à família.
          </p>
        </RecordForm>
      )}
      <Disclosure title="Tentativas de entrega">
        {entregas.map((d, i) => (
          <p key={i}>
            {d.date} · {d.result} · {d.medium} · {d.owner} · {d.note}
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
/** Ações do ciclo (prazo, encerrar, reabrir) e histórico. */
export function CycleActions({
  cycle,
  onSalvo,
}: {
  cycle: RecordData | CicloLidoServidor;
  onSalvo?: () => void;
}) {
  const c = cycle as RecordData;
  const id = str(c.id);
  const deadline = str(c.prazo ?? c.deadline);
  const versaoEsperada = Number(c.versao ?? c.version ?? 1);
  return (
    <>
      <RecordForm
        key={`${id}:${versaoEsperada}:${deadline}`}
        id={"cycle-control:" + id}
        initial={{ action: "Atualizar prazo", deadline }}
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
        onSubmit={async (v) => {
          await enviarApi(`/api/coordenacao/ciclos/${id}/alteracao/`, {
            chaveOperacao: novaChave(),
            versaoEsperada,
            acao: v.action,
            prazo: v.deadline,
            motivo: v.reason,
          });
          onSalvo?.();
        }}
      />
    </>
  );
}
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
 * Análise da tarefa do ciclo (C-06 e, para o nivelamento, C-08).
 */
export function TaskReviewForm({
  cycle: _cycle,
  t,
  leveling = false,
  onSalvo,
}: {
  cycle: RecordData | CicloLidoServidor;
  t: RecordData | TarefaLidaServidor;
  leveling?: boolean;
  onSalvo?: () => void;
}) {
  const { atuacao } = useAtuacao();
  const tr = t as RecordData;
  const tId = str(tr.id);
  const ver = Number(tr.versao ?? tr.version ?? 1);
  return (
    <RecordForm
      key={`${tId}:${ver}`}
      id={(leveling ? "leveling-review:" : "task-review:") + tId + ":" + ver}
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
      onSubmit={async (raw) => {
        const decisao = leveling
          ? LEVELING_DECISION[raw.decision] || raw.decision
          : raw.decision;
        const dimensao =
          leveling && decisao === "Devolvido para ajuste"
            ? raw.dimension || LEVELING_TARGETS[0]
            : undefined;
        await enviarApi(`/api/coordenacao/ciclos/tarefas/${tId}/analise/`, {
          chaveOperacao: novaChave(),
          versaoEsperada: ver,
          decisao,
          nota: raw.note,
          ...(dimensao ? { dimensao } : {}),
          ...(atuacao ? { atuacao } : {}),
        });
        onSalvo?.();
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
