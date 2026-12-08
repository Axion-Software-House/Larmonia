"use client";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { ReportDelivery } from "@/features/coordenacao/closure";
import { Collection } from "@/components/organisms/collection";
import { applicableGuidance } from "@/domain/guidance";
import { useState, type ReactNode } from "react";
import {
  ClipboardList,
  NotebookPen,
  MessageSquareText,
  FileText,
  ChartColumn,
  PenLine,
  Send,
  Undo2,
  CircleCheck,
  MailCheck,
} from "lucide-react";
import { initials } from "@/components/atoms/initials";
import { people, personById, occurrences, momentLabels } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import {
  RecordForm,
  type FormField,
  type Values,
} from "@/components/organisms/record-form";
import {
  LessonRecordView,
  MomentRecordView,
  MomentReviewModal,
} from "./record-views";
import { ReportView } from "./report-view";
import { SubstitutionView } from "./substitution-view";
import { Identity } from "@/components/molecules/identity";
import { Section, Disclosure, Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { RecordTopics } from "@/components/organisms/journey-history";
import {
  approved,
  patchApproved,
  list,
  obj,
  str,
  strings,
  versions,
  author,
  today,
  stamp,
  uid,
  event,
  assertVersion,
} from "@/domain/records";
import { schedule, attention } from "@/domain/selectors";
import { decideReport, submitReport } from "@/domain/shared-rules";
import {
  isFrozenReport,
  rectificationStage,
  requestRectification,
  submitRectification,
} from "@/domain/report-rectification";
import type { Lesson, PortalState } from "@/domain/models";
import pedagogy from "@/data/pedagogy.json";
export function LessonRecord({
  personId,
  occurrenceId,
  groupId,
  substitution = false,
  onClose,
}: {
  personId: string;
  occurrenceId?: string;
  groupId?: string;
  substitution?: boolean;
  /** Abre em modal sobre a tela de origem (Agenda, Jornada). */
  onClose?: () => void;
}) {
  const { state } = usePortal();
  const p = personById(personId);
  const o = schedule(state, occurrences).find(
    (o) =>
      o.id === (occurrenceId || state.occurrence) &&
      o.members.includes(personId),
  );
  // P-04 desenha o próprio cabeçalho (padrão Stitch); P-10 mantém o anterior.
  const frame = (content: ReactNode) => (
    <div className="lp-rec ds-scope">
      <ScreenHero
        title={substitution ? "Aula de substituição" : "Registrar aula"}
        lead={
          substitution
            ? "Registro da aula dada no lugar do professor titular, aberto pela Agenda."
            : "Registro da aula, aberto pela Agenda a partir da aula escolhida."
        }
      />
      {content}
    </div>
  );
  if (!p || !o)
    return frame(
      <Empty>
        Selecione uma aula na Agenda.{" "}
        <PortalLink screen="P-18" className="tv-btn tv-btn-primary">
          Abrir agenda
        </PortalLink>
      </Empty>,
    );
  if (o.state === "Cancelada")
    return frame(
      <Empty>
        Aula cancelada. Não há registro a preencher.{" "}
        <PortalLink screen="P-18" className="tv-btn tv-btn-ghost">
          Voltar à agenda
        </PortalLink>
      </Empty>,
    );
  if (substitution && !o.substitute)
    return frame(
      <Empty>
        Abra a aula de substituição autorizada pela Agenda.{" "}
        <PortalLink screen="P-18" className="tv-btn tv-btn-primary">
          Abrir agenda
        </PortalLink>
      </Empty>,
    );
  const old = state.lessons.find((l) => l.occurrence === o.id);
  const prior = state.lessons
    .filter(
      (l) =>
        l.occurrence !== o.id &&
        l.date <= o.date &&
        l.members.some((m) => o.members.includes(m.id)),
    )
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  // CT-09 (VT-15): Jornada com acompanhamento Singular ativo → o registro traz
  // a natureza "Atendimento Singular" e o nível de suporte registrado pela
  // Coordenação na C-11 (ESC-35). O professor não escolhe o nível.
  const singularOf = (s: PortalState, id: string) => {
    const sg = s.professor.singular[id];
    return sg?.active ? sg : undefined;
  };
  const singularMembers = substitution
    ? []
    : o.members.filter((id) => singularOf(state, id));
  const fields: FormField[] = [
    ...(o.state !== "Realizada"
      ? [
          {
            name: "realized",
            label: "Esta aula já foi realizada?",
            options: ["Selecione", "Sim"],
            required: true,
            group: "Aula",
          },
        ]
      : []),
    {
      name: "focus",
      label: "Foco da aula",
      placeholder: "Ex.: leitura rítmica, postura, repertório.",
      type: "text",
      required: true,
      group: "1. Trabalho realizado",
    },
    {
      name: "work",
      label: "O que foi trabalhado?",
      placeholder: "Descreva o que foi feito na aula, em poucas frases.",
      required: true,
      group: "1. Trabalho realizado",
    },
    {
      name: "support",
      label: "Estratégias e apoios · opcional",
      placeholder: "Como você conduziu e que apoios ofereceu?",
      group: "1. Trabalho realizado",
    },
    ...o.members.flatMap((id) => [
      {
        name: "presence-" + id,
        label: "Participação",
        options: ["Não informada", "Presente", "Ausente"],
        group: "2. " + personById(id)?.name,
      },
      {
        name: "note-" + id,
        label: "Observação individual",
        placeholder: "Algo específico deste aluno que vale registrar.",
        group: "2. " + personById(id)?.name,
      },
      ...(singularMembers.includes(id)
        ? [
            {
              name: "singular-" + id,
              label: "Natureza do registro",
              options: ["Atendimento Singular"],
              required: true,
              group: "2. " + personById(id)?.name,
            },
            ...(str(singularOf(state, id)?.level)
              ? [
                  {
                    name: "level-" + id,
                    label: "Nível de suporte",
                    options: [str(singularOf(state, id)?.level)],
                    required: true,
                    group: "2. " + personById(id)?.name,
                  },
                ]
              : []),
          ]
        : []),
    ]),
    {
      name: "next",
      label: "O que retomar na próxima aula?",
      placeholder: "O que deve continuar ou ser revisto na próxima aula.",
      group: "3. Continuidade",
    },
    ...(old
      ? [
          {
            name: "correction",
            label: "Motivo da correção",
            placeholder: "Explique o que está sendo corrigido e por quê.",
            required: true,
            group: "3. Continuidade",
          },
        ]
      : []),
  ];
  const initial = {
    focus: str(old?.focus) || (substitution ? "Aula de substituição" : ""),
    work: old?.work || "",
    support: old?.support || "",
    next: old?.next || "",
    ...Object.fromEntries(
      o.members.flatMap((id) => {
        const m = old?.members.find((m) => m.id === id);
        return [
          ["presence-" + id, m?.presence || "Não informada"],
          ["note-" + id, m?.note || ""],
          ...(singularMembers.includes(id)
            ? [
                ["singular-" + id, "Atendimento Singular"],
                ["level-" + id, str(singularOf(state, id)?.level)],
              ]
            : []),
        ];
      }),
    ),
  };
  const onSave = (s: PortalState, v: Values) => {
    const current = s.lessons.find((l) => l.occurrence === o.id);
    assertVersion(current, old);
    const actual = schedule(s, occurrences).find((x) => x.id === o.id);
    if (
      !actual ||
      actual.state === "Cancelada" ||
      (actual.state !== "Realizada" && v.realized !== "Sim")
    )
      throw Error("Confirme a realização da aula.");
    if (substitution && !actual.substitute)
      throw Error("Substituição não disponível.");
    if (old && old.author !== author)
      throw Error("Você pode editar apenas os próprios registros.");
    if (
      o.members.some(
        (id) => !["Presente", "Ausente"].includes(v["presence-" + id]),
      )
    )
      throw Error("Informe a participação de todos os alunos.");
    const lesson: Lesson = {
      ...old,
      id: old?.id || uid(),
      occurrence: o.id,
      guidanceSnapshot: old
        ? old.guidanceSnapshot
        : o.members.map((id) => ({
            person: id,
            orientations: applicableGuidance(
              s,
              personById(id)!,
              occurrences,
            ).map(([key, g]) => ({ key, ...g })),
          })),
      date: o.date,
      at: stamp(),
      author,
      version: (old?.version || 0) + 1,
      focus: v.focus,
      work: v.work,
      support: v.support,
      evidence: "",
      next: v.next,
      members: o.members.map((id) => {
        const sg = substitution ? undefined : singularOf(s, id);
        return {
          id,
          presence: v["presence-" + id],
          note: v["note-" + id] || "",
          // Lido do estado no momento do registro, não do formulário.
          ...(sg
            ? {
                nature: "Atendimento Singular",
                supportLevel: str(sg.level),
              }
            : {}),
        };
      }),
      correction: v.correction || "",
      previous: old || null,
    };
    let next = {
      ...s,
      lessons: [lesson, ...s.lessons.filter((l) => l.occurrence !== o.id)],
    };
    if (substitution)
      next = patchApproved(next, {
        substitution: {
          ...obj(approved(s).substitution),
          [o.id]: {
            ...lesson,
            presence: lesson.members[0]?.presence,
            note: lesson.members[0]?.note,
            previous: obj(approved(s).substitution)[o.id] || null,
          },
        },
      });
    return event(next, "Registro de aula salvo", v.focus, o.members);
  };
  const journeyParams = {
    j: p.id,
    ...(groupId &&
    occurrences.some((x) => x.id === groupId && x.members.includes(p.id))
      ? { g: groupId, o: groupId }
      : {}),
  };
  if (substitution)
    return (
      <SubstitutionView
        person={p}
        occurrence={o}
        old={old}
        prior={prior}
        fields={fields}
        initial={initial}
        onSave={onSave}
        journeyParams={journeyParams}
        grouped={!!groupId}
        onClose={onClose}
      />
    );
  return (
    <LessonRecordView
      person={p}
      occurrence={o}
      old={old}
      prior={prior}
      fields={fields}
      initial={initial}
      onSave={onSave}
      journeyParams={journeyParams}
      grouped={!!groupId}
      onClose={onClose}
    />
  );
}
/**
 * Campos, valores iniciais e gravação da revisão do Momento Atual. Mesma
 * regra na P-05 e no modal aberto pela Jornada (P-03): cada conclusão gera
 * uma nova versão e a anterior vai para o histórico.
 */
function momentReview(state: PortalState, p: { id: string }) {
  const old = state.moments[p.id];
  // Sem registro, o formulário começa vazio e a primeira gravação é a versão 1.
  const m = old || { values: [] as string[], version: 0 };
  const fields: FormField[] = momentLabels.map((label, i) => ({
    name: "m" + i,
    label,
    type: i === 5 ? "date" : undefined,
    required: true,
    placeholder: [
      "Ex.: foco atual da jornada em poucas palavras",
      "Ex.: o que orienta os próximos passos formativos",
      "Ex.: o que está em desenvolvimento neste momento",
      "Ex.: como o aluno vem respondendo ao trabalho",
      "Ex.: o que dará continuidade ao processo",
      "",
    ][i],
    group: [
      "Direção da jornada",
      "Trabalho em desenvolvimento",
      "Continuidade",
    ][Math.floor(i / 2)],
  }));
  const onSave = (s: PortalState, v: Values) => {
    assertVersion(s.moments[p.id], old);
    const record = {
      person: p.id,
      version: m.version + 1,
      values: momentLabels.map((_, i) => v["m" + i]),
      date: today,
      author,
      confirmed: true,
    };
    return event(
      {
        ...s,
        moments: { ...s.moments, [p.id]: record },
        momentHistory: [
          ...list(s.momentHistory),
          ...(old ? [{ ...old, person: p.id }] : []),
        ],
      },
      "Momento Atual revisado",
      record.values[0],
      [p.id],
    );
  };
  const initial = Object.fromEntries(
    momentLabels.map((_, i) => ["m" + i, m.values[i] || ""]),
  );
  return { old, m, fields, onSave, initial };
}

export function MomentRecord({ personId }: { personId: string }) {
  const { state } = usePortal();
  const p = personById(personId);
  if (!p)
    return (
      <div className="lp-rec ds-scope">
        <ScreenHero title="Momento Atual da Jornada" />
        <Empty>Jornada não encontrada.</Empty>
      </div>
    );
  const { old, m, fields, onSave, initial } = momentReview(state, p);
  // Mesmo critério da pendência "Revisar Momento Atual" (selectors.ts).
  const pending =
    !!old && (!old.confirmed || (!!old.values[5] && old.values[5] <= today));
  return (
    <MomentRecordView
      person={p}
      old={old}
      moment={m}
      pending={pending}
      fields={fields}
      initial={initial}
      onSave={onSave}
    />
  );
}

/** Revisão do Momento Atual em modal, aberta direto da Jornada (P-03). */
export function MomentReview({
  personId,
  onClose,
}: {
  personId: string;
  onClose: () => void;
}) {
  const { state } = usePortal();
  const p = personById(personId);
  if (!p) return null;
  const { old, m, fields, onSave, initial } = momentReview(state, p);
  return (
    <MomentReviewModal
      person={p}
      first={!old}
      version={m.version}
      fields={fields}
      initial={initial}
      onSave={onSave}
      onClose={onClose}
    />
  );
}
/**
 * Etapas do relatório (padrão Stitch J07). Só leitura do estado existente.
 * Nomes da P-R7 (CT-19): a entrega à família é a última etapa, separada.
 */
function ReportSteps({
  report,
}: {
  report?: { state: string; version: number; [key: string]: unknown };
}) {
  const st = report?.state || "";
  const delivered = list(report?.deliveries).some(
    (d) => str(d.result) === "Entregue" && d.version === report?.version,
  );
  const frozen = isFrozenReport(report);
  const current = !report ? 0 : frozen ? (delivered ? 3 : 2) : 1;
  const adjusting =
    st === "Devolvido para ajuste" ||
    rectificationStage(report) === "Ajustes solicitados";
  const steps = [
    ["Em elaboração", PenLine],
    [
      st === "Em retificação"
        ? "Em retificação"
        : adjusting
          ? "Ajustes solicitados"
          : "Em revisão",
      adjusting ? Undo2 : Send,
    ],
    [st === "Retificado" ? "Retificado" : "Aprovado", CircleCheck],
    ["Entregue", MailCheck],
  ] as const;
  return (
    <ol className="report-steps" aria-label="Etapas do relatório">
      {steps.map(([label, Icon], i) => {
        const cls =
          i < current || (i === 3 && delivered)
            ? "done"
            : i === current
              ? "current" + (i === 1 && adjusting ? " alert" : "")
              : "";
        return (
          <li
            key={label}
            className={cls}
            aria-current={i === current ? "step" : undefined}
          >
            <span className="step-dot" aria-hidden>
              <Icon size={18} />
            </span>
            {label}
            <span className="sr-only">
              {cls.startsWith("done")
                ? " (concluída)"
                : i === current
                  ? " (etapa atual)"
                  : " (a seguir)"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
export function ReportRecord({
  personId,
  coordination = false,
}: {
  personId: string;
  coordination?: boolean;
}) {
  const { state } = usePortal();
  const { author: actingAuthor } = useActingAuthor();
  const p = personById(personId);
  if (!p)
    return coordination ? (
      <Empty>Jornada não encontrada.</Empty>
    ) : (
      <div className="lp-rec ds-scope">
        <ScreenHero title="Relatório Semestral" />
        <Empty>Jornada não encontrada.</Empty>
      </div>
    );
  const old = state.professor.reports[p.id];
  const values = strings(old?.values);
  const currentVersion = old?.version || 0;
  // P-09 (professor) na composição Stitch; C-07 mantém a apresentação atual.
  if (!coordination)
    return (
      <ReportView
        person={p}
        report={old}
        values={values}
        currentVersion={currentVersion}
        steps={<ReportSteps report={old} />}
        onSave={(s, v) =>
          // Retificação autorizada (CT-19): nova versão sem sobrescrever a
          // aprovada. Fora dela, regra única do envio (DV-04).
          old?.state === "Em retificação"
            ? submitRectification(s, p.id, old, v, {
                labels: pedagogy.reportLabels,
                author,
                today,
              })
            : submitReport(s, p.id, old, v, {
                labels: pedagogy.reportLabels,
                author,
                today,
              })
        }
        onRequestRectification={(s, v) =>
          requestRectification(s, p.id, old, v, { author, today })
        }
      />
    );
  return (
    <>
      <Identity person={p} />
      <ReportSteps report={old} />
      {old?.state === "Devolvido para ajuste" && (
        <Section
          title="Ajuste solicitado pela coordenação"
          className="attention-panel"
        >
          <p>{str(old.request)}</p>
        </Section>
      )}
      {old && (
        <p>
          {old.state} · versão {old.version}
        </p>
      )}
      {coordination ? (
        <>
          <RecordTopics record={old} labels={pedagogy.reportLabels} />
          {old && old.state === "Em análise" && (
            <RecordForm
              key={JSON.stringify(old)}
              id={"report-decision:" + p.id + ":" + currentVersion}
              fields={[
                {
                  name: "action",
                  label: "Decisão",
                  options: ["Solicitar ajuste", "Aprovar esta versão"],
                  required: true,
                },
                {
                  name: "block",
                  label: "Bloco para ajuste",
                  options: pedagogy.reportLabels,
                },
                { name: "comment", label: "Comentário / orientação" },
              ]}
              initial={{
                action: "Solicitar ajuste",
                block: pedagogy.reportLabels[0],
              }}
              onSave={(s, v) =>
                // Regra única (DV-04): src/domain/shared-rules.ts.
                decideReport(s, p.id, old, v, actingAuthor)
              }
            />
          )}
          {!old && <Empty>Nenhum relatório encaminhado pelo professor.</Empty>}
        </>
      ) : (
        <RecordForm
          key={currentVersion + ":" + old?.state}
          id={"report:" + p.id + ":" + currentVersion}
          initial={Object.fromEntries(
            pedagogy.reportLabels.map((_, i) => ["r" + i, values[i] || ""]),
          )}
          fields={pedagogy.reportLabels.map((label, i) => ({
            name: "r" + i,
            label,
            required: i < 4,
            group:
              label +
              (old?.reviewBlock === label &&
              old?.state === "Devolvido para ajuste"
                ? " · Ajuste solicitado"
                : ""),
          }))}
          submit="Conferir envio à coordenação"
          onSave={(s, v) => {
            // Regra única (DV-04): src/domain/shared-rules.ts.
            return submitReport(s, p.id, old, v, {
              labels: pedagogy.reportLabels,
              author,
              today,
            });
          }}
        />
      )}
      <Disclosure title="Histórico do relatório">
        {versions(old).map((r, i) => (
          <Disclosure key={i} title={"Versão " + r.version + " · " + r.state}>
            <RecordTopics record={r} labels={pedagogy.reportLabels} />
            {list(r.deliveries).map((d, n) => (
              <p key={"delivery-" + n}>
                {str(d.date)} · {str(d.result)} · {str(d.medium)} ·{" "}
                {str(d.owner)}
              </p>
            ))}
            {list(r.decisions).map((d, n) => (
              <p key={n}>
                {str(d.action)} · {str(d.comment)} · {str(d.at)}
              </p>
            ))}
          </Disclosure>
        ))}
      </Disclosure>
      <ReportDelivery personId={p.id} coordination={coordination} />
    </>
  );
}
function pendingIcon(title: string) {
  const Icon = /Registro de aula/.test(title)
    ? NotebookPen
    : /orientação|pedido/i.test(title)
      ? MessageSquareText
      : /relatório/i.test(title)
        ? FileText
        : /mapa/i.test(title)
          ? ChartColumn
          : ClipboardList;
  return <Icon size={20} />;
}
export function Pending() {
  const { state } = usePortal();
  const items = attention(state, people, schedule(state, occurrences)).filter(
    (a) => a.pending,
  );
  return (
    <>
      <Collection
        id="teacher-pending"
        media={(a) => pendingIcon(a.title)}
        tone={(a) => (a.pending ? "amber" : "blue")}
        items={items}
        getId={(a) => a.id}
        search={(a) => a.title + " " + a.note}
        label="pendências"
        searchLabel="Buscar aluno ou pendência"
        filters={[{ key: "type", label: "Tipo", value: (a) => a.title }]}
        renderRow={(a) => (
          <>
            <div>
              <h2>{a.title}</h2>
              <p>{a.note}</p>
            </div>
            <PortalLink
              screen={a.screen}
              params={{ j: a.person, o: a.occurrence, s: a.support }}
              className="button secondary"
            >
              Abrir pendência
            </PortalLink>
          </>
        )}
      />
      <Section title="Rascunhos">
        <p>Os formulários preservam o que você preencheu ao trocar de tela.</p>
        <DraftList />
      </Section>
    </>
  );
}
function DraftList() {
  const [keys] = useState(() =>
    typeof window === "undefined"
      ? []
      : Object.keys(sessionStorage).filter(
          (k) =>
            k.startsWith("larmonia-next-draft:") &&
            /lesson:|moment:|report:|map:|evolution:|issue:|experience:/.test(
              k,
            ),
        ),
  );
  return (
    <>
      {keys.map((k) => {
        const parts = k.replace("larmonia-next-draft:", "").split(":");
        const route = (
          {
            lesson: "P-04",
            moment: "P-05",
            report: "P-09",
            map: "P-08",
            evolution: "P-16",
            issue: "P-14",
            experience: "P-07",
          } as Record<string, string>
        )[parts[0]];
        const o = occurrences.find((o) => o.id === parts[1]);
        return (
          <div className="list-row" key={k}>
            <span>
              {
                (
                  {
                    lesson: "Registro de aula",
                    moment: "Momento Atual",
                    report: "Relatório",
                    map: "Mapa",
                    evolution: "Evolução",
                    issue: "Inconsistência",
                    experience: "Experiência",
                  } as Record<string, string>
                )[parts[0]]
              }{" "}
              · {personById(o?.members[0] || parts[1])?.name}
            </span>
            <PortalLink
              screen={o?.substitute ? "P-10" : route}
              params={{ j: o?.members[0] || parts[1], o: o?.id }}
            >
              Retomar rascunho
            </PortalLink>
          </div>
        );
      })}
    </>
  );
}
export function Orientations() {
  const { state } = usePortal();
  const rows = state.supports.filter((r) =>
    r.log.some((l) => l.kind === "orientation" && !l.internal),
  );
  return (
    <Collection
      id="teacher-orientations"
      media={(r) => initials(personById(r.person)?.name)}
      tone={(r) =>
        r.state === "Concluída" || r.state === "Concluído"
          ? "neutral"
          : /Requer|complemento/i.test(r.state)
            ? "amber"
            : "blue"
      }
      items={rows}
      getId={(r) => r.id}
      search={(r) =>
        [
          personById(r.person)?.name,
          r.kind,
          personById(r.person)?.instrument,
        ].join(" ")
      }
      label="orientações"
      searchLabel="Buscar aluno ou assunto"
      filters={[{ key: "state", label: "Situação", value: (r) => r.state }]}
      renderRow={(r) => (
        <>
          <div>
            <h2>{personById(r.person)?.name}</h2>
            <p>
              {personById(r.person)?.instrument} · {r.kind}
            </p>
          </div>
          <p>{r.state}</p>
          <PortalLink
            screen="P-06"
            params={{ j: r.person, s: r.id }}
            className="button secondary"
          >
            Consultar orientação
          </PortalLink>
        </>
      )}
    />
  );
}
