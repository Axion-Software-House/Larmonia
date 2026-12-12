"use client";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { ReportDelivery } from "@/features/coordenacao/closure";
import { Collection } from "@/components/organisms/collection";
import { useRef, useState, type ReactNode } from "react";
import { Modal } from "@/components/organisms/modal";
import { PageLoading } from "@/components/molecules/page-loading";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import {
  anteriorComoLesson,
  ocorrenciaLidaComoOcorrencia,
  planoComoRegistro,
  registroComoLesson,
  aulaDaJornadaComoLesson,
  CAMPOS_MOMENTO,
  momentoComoMoment,
  type AulaDaJornadaServidor,
  relatorioComoReport,
  type DetalheJornadaServidor,
  type LeituraMomentoServidor,
  type RelatorioServidor,
  type LeituraPlanoServidor,
  type LeituraRegistroServidor,
  type PedidoApoioServidor,
} from "@/domain/professor-servidor";
import { EsperaServidor, useJornadasProfessor } from "./servidor";
import { useJornadaServidor } from "./jornada-servidor";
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
  list,
  str,
  strings,
  versions,
  author,
  today,
} from "@/domain/records";
import { schedule, attention } from "@/domain/selectors";
import { decideReport, submitReport } from "@/domain/shared-rules";
import {
  isFrozenReport,
  rectificationStage,
} from "@/domain/report-rectification";
import type { Person, PortalState } from "@/domain/models";
import pedagogy from "@/data/pedagogy.json";
/**
 * P-04 (Registrar aula) e P-10 (Aula de substituição) ligadas ao servidor
 * (F2, 09/12/2026). Leitura: GET /api/professor/aulas/{o}/registro/ (aula,
 * papel na data, registro e versões, continuidade anterior, Singular ativo).
 * Gravação: POST na mesma rota, com versão esperada e chave de operação; o
 * servidor confere responsável na data, aula futura ou cancelada, realização,
 * participação de todos e motivo da correção. `personId` é a Jornada e
 * `occurrenceId` a ocorrência, ambos ids do servidor.
 */
export function LessonRecord({
  personId,
  occurrenceId,
  groupId,
  substitution = false,
  onClose,
  onChanged,
}: {
  personId: string;
  occurrenceId?: string;
  groupId?: string;
  substitution?: boolean;
  /** Abre em modal sobre a tela de origem (Agenda, Jornada). */
  onClose?: () => void;
  /** Depois de salvar: a tela de origem relê os dados do servidor. */
  onChanged?: () => void;
}) {
  const hoje = useHojeServidor();
  const reg = useLeitura<LeituraRegistroServidor>(
    occurrenceId ? `/api/professor/aulas/${occurrenceId}/registro/` : null,
  );
  const r = reg.dados;
  const sub = substitution || r?.meuPapel === "substituicao";
  const titularDaAula = r?.meuPapel === "titular";
  const plano = useLeitura<LeituraPlanoServidor>(
    r && titularDaAula && !sub ? `/api/professor/aulas/${r.ocorrencia.id}/planejamento/` : null,
  );
  const apoios = useLeitura<PedidoApoioServidor[]>(
    r?.meuPapel && !sub ? `/api/professor/apoio/?jornada=${personId}` : null,
  );
  const jornadas = useJornadasProfessor();
  const detalhe = useLeitura<DetalheJornadaServidor>(
    r && sub ? `/api/professor/jornadas/${personId}/` : null,
  );
  const momento = useLeitura<{ vigente: Record<string, string> | null }>(
    r && sub ? `/api/professor/jornadas/${personId}/momento-atual/` : null,
  );
  const chave = useRef(novaChave());
  // P-04 desenha o próprio cabeçalho (padrão Stitch); P-10 mantém o anterior.
  const frame = (content: ReactNode) =>
    onClose ? (
      <Modal
        className="pz-lesson-modal"
        icon={sub ? "swap_horiz" : "edit_note"}
        tone="blue"
        title={sub ? "Aula de substituição" : "Registrar aula"}
        closeLabel="Fechar o registro de aula"
        onClose={onClose}
      >
        {content}
      </Modal>
    ) : (
      <div className="lp-rec ds-scope">
        <ScreenHero
          title={sub ? "Aula de substituição" : "Registrar aula"}
          lead={
            sub
              ? "Registro da aula dada no lugar do professor titular, aberto pela Agenda."
              : "Registro da aula, aberto pela Agenda a partir da aula escolhida."
          }
        />
        {content}
      </div>
    );
  const semAula = (
    <Empty>
      Selecione uma aula na Agenda.{" "}
      <PortalLink screen="P-18" className="tv-btn tv-btn-primary">
        Abrir agenda
      </PortalLink>
    </Empty>
  );
  if (!occurrenceId) return frame(semAula);
  if (reg.erro && !r)
    return frame(
      reg.codigo === "E-PERM" ? (
        semAula
      ) : (
        <Empty>
          {reg.erro}{" "}
          <button type="button" className="tv-btn tv-btn-primary" onClick={reg.recarregar}>
            Tentar novamente
          </button>
        </Empty>
      ),
    );
  // Leituras de apoio (plano, apoios, titular, Momento) não bloqueiam o
  // registro: sem elas, os painéis de consulta ficam vazios.
  if (!r) return frame(<PageLoading label="Abrindo o registro da aula…" />);
  const dataReferencia = hoje?.iso || r.ocorrencia.data;
  const o = ocorrenciaLidaComoOcorrencia(r.ocorrencia, {
    substituicao: r.meuPapel === "substituicao",
    registrada: !!r.registro,
    dataReferencia,
  });
  const participante = (id: string) => r.ocorrencia.participantes.find((x) => x.jornadaId === id);
  const nameOf = (id: string) => participante(id)?.pessoaNome;
  const doServidor = jornadas.dados?.jornadas.find((j) => j.id === personId);
  const p = participante(personId) ?? r.ocorrencia.participantes[0];
  const person: Person = {
    id: p.jornadaId,
    name: p.pessoaNome,
    instrument: p.descricao,
    nucleus: doServidor ? doServidor.nucleoNome + (doServidor.etapa ? " · " + doServidor.etapa : "") : "",
    age: 0,
  };
  if (o.state === "Cancelada")
    return frame(
      <Empty>
        Aula cancelada. Não há registro a preencher.{" "}
        <PortalLink screen="P-18" className="tv-btn tv-btn-ghost">
          Voltar à agenda
        </PortalLink>
      </Empty>,
    );
  if (!r.meuPapel || (substitution && r.meuPapel !== "substituicao"))
    return frame(
      <Empty>
        {substitution
          ? "Abra a aula de substituição autorizada pela Agenda."
          : "Esta aula não está sob a sua responsabilidade na data."}{" "}
        <PortalLink screen="P-18" className="tv-btn tv-btn-primary">
          Abrir agenda
        </PortalLink>
      </Empty>,
    );
  const old = r.registro ? registroComoLesson(r.registro, r.ocorrencia) : undefined;
  const prior = r.anterior ? anteriorComoLesson(r.anterior) : undefined;
  // CT-09 (VT-15): Jornada com acompanhamento Singular ativo → o registro traz
  // a natureza "Atendimento Singular" e o nível de suporte registrado pela
  // Coordenação na C-11 (ESC-35), lidos no servidor. O professor não escolhe.
  const nivelDe = (id: string) => r.singular.find((x) => x.jornadaId === id)?.rotulo;
  const singularMembers = sub ? [] : o.members.filter((id) => nivelDe(id));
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
        group: "2. " + nameOf(id),
      },
      {
        name: "note-" + id,
        label: "Observação individual",
        placeholder: "Algo específico deste aluno que vale registrar.",
        group: "2. " + nameOf(id),
      },
      ...(singularMembers.includes(id)
        ? [
            {
              name: "singular-" + id,
              label: "Natureza do registro",
              options: ["Atendimento Singular"],
              required: true,
              group: "2. " + nameOf(id),
            },
            {
              name: "level-" + id,
              label: "Nível de suporte",
              options: [nivelDe(id)!],
              required: true,
              group: "2. " + nameOf(id),
            },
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
    focus: str(old?.focus) || (sub ? "Aula de substituição" : ""),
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
                ["level-" + id, nivelDe(id)!],
              ]
            : []),
        ];
      }),
    ),
  };
  const onSubmit = async (v: Values) => {
    if (o.members.some((id) => !["Presente", "Ausente"].includes(v["presence-" + id])))
      throw Error("Informe a participação de todos os alunos.");
    await enviarApi(`/api/professor/aulas/${o.id}/registro/`, {
      versaoEsperada: r.registro?.versao ?? 0,
      chaveOperacao: chave.current,
      realizada: o.state === "Realizada" || v.realized === "Sim",
      foco: v.focus,
      trabalho: v.work,
      apoios: v.support,
      retomar: v.next,
      participacoes: o.members.map((id) => ({
        jornadaId: id,
        presenca: v["presence-" + id],
        observacao: v["note-" + id] || "",
      })),
      ...(old ? { motivoCorrecao: v.correction } : {}),
    });
    chave.current = novaChave();
    reg.recarregar();
    onChanged?.();
  };
  const journeyParams = { j: person.id, ...(groupId ? { g: groupId, o: groupId } : {}) };
  if (sub)
    return (
      <SubstitutionView
        person={person}
        occurrence={o}
        old={old}
        prior={prior}
        fields={fields}
        initial={initial}
        onSubmit={onSubmit}
        journeyParams={journeyParams}
        grouped={!!groupId}
        onClose={onClose}
        titular={detalhe.dados?.titular?.nome ?? "—"}
        substitute={r.responsavelNome ?? ""}
        transition={
          r.substituicao
            ? { start: r.substituicao.inicio, end: r.substituicao.fim ?? "", note: r.substituicao.motivo ?? "" }
            : undefined
        }
        moment={
          momento.dados?.vigente
            ? {
                values: [
                  momento.dados.vigente.objetivo,
                  momento.dados.vigente.focoAtual,
                  momento.dados.vigente.conteudos,
                  momento.dados.vigente.estrategias,
                  momento.dados.vigente.cuidados,
                  momento.dados.vigente.proximaRevisao,
                ],
              }
            : undefined
        }
        nameOf={nameOf}
      />
    );
  return (
    <LessonRecordView
      person={person}
      occurrence={o}
      old={old}
      prior={prior}
      fields={fields}
      initial={initial}
      onSubmit={onSubmit}
      journeyParams={journeyParams}
      grouped={!!groupId}
      onClose={onClose}
      plan={
        plano.dados?.vigente
          ? planoComoRegistro(plano.dados.vigente, plano.dados.historico, r.responsavelNome ?? "")
          : undefined
      }
      supports={(apoios.dados ?? [])
        .filter((x) => x.ator !== "Encerrados")
        .map((x) => ({ id: x.id, kind: x.assunto, state: x.situacao }))}
      docente={r.responsavelNome ?? ""}
      nameOf={nameOf}
    />
  );
}
/**
 * Campos, valores iniciais e gravação da revisão do Momento Atual. Mesma
 * regra na P-05 e no modal aberto pela Jornada (P-03): cada conclusão gera
 * uma nova versão e a anterior vai para o histórico.
 */
/**
 * Momento Atual (P-05 e modal da P-03) ligado ao servidor (F2, 09/12/2026):
 * GET /api/professor/jornadas/{j}/momento-atual/ (vigente, histórico e
 * revisão pendente) e POST na mesma rota, só pelo titular vigente, com versão
 * esperada e chave de operação. Cada conclusão gera uma nova versão e a
 * anterior vai para o histórico (regra do servidor).
 */
function useMomentReview(personId: string) {
  const detalhe = useLeitura<DetalheJornadaServidor>(`/api/professor/jornadas/${personId}/`);
  const leitura = useLeitura<LeituraMomentoServidor>(`/api/professor/jornadas/${personId}/momento-atual/`);
  const chave = useRef(novaChave());
  const d = detalhe.dados;
  const l = leitura.dados;
  const person: Person | undefined = d
    ? {
        id: d.id,
        name: d.pessoaNome,
        instrument: d.descricao,
        nucleus: d.nucleoNome + (d.etapa ? " · " + d.etapa : ""),
        age: 0,
      }
    : undefined;
  const old = l?.vigente ? momentoComoMoment(l.vigente) : undefined;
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
  const onSubmit = async (v: Values) => {
    await enviarApi(`/api/professor/jornadas/${personId}/momento-atual/`, {
      versaoEsperada: l?.vigente?.versao ?? 0,
      chaveOperacao: chave.current,
      campos: Object.fromEntries(CAMPOS_MOMENTO.map((k, i) => [k, v["m" + i] ?? ""])),
    });
    chave.current = novaChave();
    leitura.recarregar();
  };
  const initial = Object.fromEntries(
    momentLabels.map((_, i) => ["m" + i, m.values[i] || ""]),
  );
  const history = (l?.historico ?? []).map(momentoComoMoment);
  return { detalhe, leitura, person, old, m, fields, onSubmit, initial, history, pending: !!l?.revisaoPendente };
}

export function MomentRecord({ personId }: { personId: string }) {
  const r = useMomentReview(personId);
  const desde = r.old?.date;
  const aulas = useLeitura<AulaDaJornadaServidor[]>(
    r.leitura.dados
      ? `/api/professor/jornadas/${personId}/aulas/` + (desde ? `?desde=${desde}` : "")
      : null,
  );
  if (r.detalhe.erro && !r.detalhe.dados)
    return (
      <div className="lp-rec ds-scope">
        <ScreenHero title="Momento Atual da Jornada" />
        <Empty>{r.detalhe.codigo === "E-PERM" ? "Jornada não encontrada." : r.detalhe.erro}</Empty>
      </div>
    );
  if (!r.person || !r.leitura.dados)
    return (
      <div className="lp-rec ds-scope">
        <ScreenHero title="Momento Atual da Jornada" />
        <PageLoading label="Abrindo o Momento Atual…" />
      </div>
    );
  return (
    <MomentRecordView
      person={r.person}
      old={r.old}
      moment={r.m}
      pending={r.pending}
      fields={r.fields}
      initial={r.initial}
      onSubmit={r.onSubmit}
      history={r.history}
      recent={(aulas.dados ?? []).map((a) => aulaDaJornadaComoLesson(a, personId))}
    />
  );
}

/** Revisão do Momento Atual em modal, aberta direto da Jornada (P-03). */
export function MomentReview({
  personId,
  onClose,
  onChanged,
}: {
  personId: string;
  onClose: () => void;
  /** Depois de salvar: a tela de origem relê os dados do servidor. */
  onChanged?: () => void;
}) {
  const r = useMomentReview(personId);
  if (!r.person || !r.leitura.dados)
    return (
      <Modal icon="auto_awesome" tone="orange" title="Momento Atual" closeLabel="Fechar" onClose={onClose}>
        {r.detalhe.erro || r.leitura.erro ? (
          <Empty>{r.detalhe.erro || r.leitura.erro}</Empty>
        ) : (
          <PageLoading label="Abrindo o Momento Atual…" />
        )}
      </Modal>
    );
  return (
    <MomentReviewModal
      person={r.person}
      first={!r.old}
      version={r.m.version}
      fields={r.fields}
      initial={r.initial}
      onSubmit={async (v) => {
        await r.onSubmit(v);
        onChanged?.();
      }}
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
/**
 * P-09 (professor) ligada ao servidor (F2, 09/12/2026): GET
 * /api/professor/jornadas/{j}/relatorio/ (versões, decisões, ajuste,
 * retificação e entregas) e POST na mesma rota (ESC-04, também durante a
 * retificação autorizada) ou em /retificacao/ (ESC-77), com versão esperada
 * e chave de operação. A C-07 (Coordenação) continua no estado de
 * demonstração até a Coordenação ser ligada.
 */
export function ReportRecord({
  personId,
  coordination = false,
}: {
  personId: string;
  coordination?: boolean;
}) {
  if (!coordination) return <TeacherReport personId={personId} />;
  return <CoordinationReport personId={personId} />;
}

function TeacherReport({ personId }: { personId: string }) {
  const j = useJornadaServidor(personId);
  const leitura = useLeitura<RelatorioServidor>(`/api/professor/jornadas/${personId}/relatorio/`);
  const chave = useRef(novaChave());
  if (j.detalhe.codigo === "E-PERM" || !personId)
    return (
      <div className="lp-rec ds-scope">
        <ScreenHero title="Relatório Semestral" />
        <Empty>Jornada não encontrada.</Empty>
      </div>
    );
  const espera = EsperaServidor({
    leituras: [j.detalhe, leitura],
    title: "Relatório Semestral",
    label: "Abrindo o relatório…",
  });
  if (espera || !j.person || !leitura.dados) return espera;
  const p = j.person;
  const r = leitura.dados;
  const old = relatorioComoReport(r) as PortalState["professor"]["reports"][string] | undefined;
  const values = strings(old?.values);
  const currentVersion = old?.version || 0;
  const reler = () => {
    chave.current = novaChave();
    leitura.recarregar();
  };
  return (
    <ReportView
      person={p}
      report={old}
      values={values}
      currentVersion={currentVersion}
      steps={<ReportSteps report={old} />}
      onSubmit={async (v) => {
        // ESC-04 no servidor: nova versão em análise; na retificação autorizada,
        // nova versão sem sobrescrever a aprovada (CT-19).
        await enviarApi(`/api/professor/jornadas/${personId}/relatorio/`, {
          chaveOperacao: chave.current,
          versaoEsperada: r.versao,
          blocos: pedagogy.reportLabels.map((_, i) => v["r" + i] ?? ""),
        });
        reler();
      }}
      onRequestRectification={async (v) => {
        await enviarApi(`/api/professor/jornadas/${personId}/relatorio/retificacao/`, {
          chaveOperacao: chave.current,
          versaoEsperada: r.versao,
          justificativa: v.justification ?? "",
        });
        reler();
      }}
      apoio={{
        lessons: j.lessons,
        moment: j.moment,
        map: j.mapa && j.mapa.versao > 0 ? { date: j.mapa.data ?? undefined, contents: j.mapa.conteudos } : undefined,
        evolution: [...j.observacoes].sort((a, b) => a.data.localeCompare(b.data)).map((o) => ({ date: o.data })),
        indications: j.indicacoes.map((i) => ({ id: i.id, type: i.tipo, state: i.situacao, participation: i.participacao })),
      }}
      docente={j.detalhe.dados?.titular?.nome ?? ""}
    />
  );
}

function CoordinationReport({ personId }: { personId: string }) {
  const coordination = true;
  const { state } = usePortal();
  const { author: actingAuthor } = useActingAuthor();
  const p = personById(personId);
  if (!p) return <Empty>Jornada não encontrada.</Empty>;
  const old = state.professor.reports[p.id];
  const values = strings(old?.values);
  const currentVersion = old?.version || 0;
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
