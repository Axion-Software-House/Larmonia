"use client";
/**
 * Apresentação Stitch da P-04 (Registrar aula) e da P-05 (Momento Atual).
 * Regras, campos, validações, versões e salvamento continuam em records.tsx;
 * aqui só se organiza a leitura da tela.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { momentLabels } from "@/data/catalog";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { Avatar } from "@/components/molecules/ds";
import { usePortal } from "@/infrastructure/portal-provider";
import type {
  Lesson,
  Moment,
  Occurrence,
  Person,
} from "@/domain/models";
import type { RouteParams } from "@/domain/navigation";
import { dateLabel, dayLabel } from "@/domain/selectors";
import { str, versions } from "@/domain/records";
import {
  RecordForm,
  type FormField,
  type FormSection,
  type Values,
} from "@/components/organisms/record-form";
import {
  ContextPanel,
  SoftChip,
  useRecordBack,
} from "@/components/molecules/record-layout";
import {
  JourneyHistoryList,
  LessonVersionTopics,
} from "@/components/organisms/journey-history";
import { registrosDaJornada, useJornadaServidor } from "./jornada-servidor";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Modal } from "@/components/organisms/modal";
import { StudentPills } from "./record-hero";
import { LessonStrip, SideCard, TeacherHead } from "./teacher-head";
import {
  RecordSteps,
  StepNav,
  useRecordWizard,
  type RecordStep,
} from "./record-steps";
import { PlanTopics } from "@/features/professor/planning";
import type { RecordData } from "@/domain/records";

function Note({
  children,
  icon = "info",
}: {
  children: ReactNode;
  icon?: string;
}) {
  return (
    <p className="lp-rec-note">
      <Icon name={icon} size={18} />
      <span>{children}</span>
    </p>
  );
}

/* ------------------------------------------------------------------ P-04 */

const lessonOrder = ["trabalho", "leitura", "estrategias", "continuidade"];

export function LessonRecordView({
  person: p,
  occurrence: o,
  old,
  prior,
  fields,
  initial,
  onSubmit,
  journeyParams,
  grouped,
  onClose,
  plan,
  supports,
  docente,
  nameOf,
}: {
  person: Person;
  occurrence: Occurrence;
  old?: Lesson;
  prior?: Lesson;
  fields: FormField[];
  initial: Values;
  /** F2: gravação no servidor (POST /api/professor/aulas/{id}/registro/). */
  onSubmit: (v: Values) => Promise<void>;
  journeyParams: RouteParams;
  grouped: boolean;
  /** Abre o registro em modal (Agenda, Jornada); fechar volta à tela de origem. */
  onClose?: () => void;
  /** Planejamento do próprio professor para a aula (P-19), só consulta. */
  plan?: Record<string, unknown>;
  /** Pedidos de apoio em acompanhamento da Jornada (P-06). */
  supports: { id: string; kind: string; state: string }[];
  /** Docente responsável pela aula na data (servidor). */
  docente: string;
  nameOf: (id: string) => string | undefined;
}) {
  const { notice } = usePortal();
  const collective = o.members.length > 1;
  // Mesmos campos e nomes; muda só o agrupamento visual e as ajudas.
  const shown: FormField[] = fields
    .map((f): FormField => {
      const member = f.name.replace(/^(presence|note|singular|level)-/, "");
      const memberName = collective ? nameOf(member) : undefined;
      if (f.name === "realized")
        return {
          ...f,
          group: "trabalho",
          help: "A Agenda ainda não marca esta aula como realizada. Registre apenas o que já aconteceu.",
        };
      if (f.name === "focus")
        return {
          ...f,
          group: "trabalho",
          help: "O principal foco pedagógico ou musical do encontro, como de fato aconteceu.",
        };
      if (f.name === "work")
        return {
          ...f,
          group: "trabalho",
          help: "Peças, estudos, jogos ou dinâmicas realizados. O planejamento é consulta; não substitui o registro.",
        };
      if (f.name === "support")
        return {
          ...f,
          label: "Estratégias e apoios utilizados",
          placeholder: "Como você conduziu e que apoios ofereceu?",
          group: "estrategias",
          help: "Recursos e mediações que ajudaram no encontro.",
        };
      if (f.name.startsWith("presence-"))
        return {
          ...f,
          group: "leitura",
          subgroup: memberName,
          display: "choices",
        };
      if (f.name.startsWith("singular-"))
        return {
          ...f,
          group: "leitura",
          subgroup: memberName,
          display: "choices",
          help: "Jornada com acompanhamento Singular ativo (C-11). O registro fica identificado como Atendimento Singular.",
        };
      if (f.name.startsWith("level-"))
        return {
          ...f,
          group: "leitura",
          subgroup: memberName,
          display: "choices",
          help: "Nível registrado pela Coordenação na C-11. Para mudar o nível, fale com a Coordenação.",
        };
      if (f.name.startsWith("note-"))
        return {
          ...f,
          label: collective
            ? "Observação individual · só quando necessário"
            : "Observação do encontro",
          group: "leitura",
          subgroup: memberName,
          help: "Descreva o que foi observado. Ex.: “Retomou o trecho após demonstração e redução do andamento.”",
        };
      if (f.name === "next")
        return {
          ...f,
          group: "continuidade",
          help: "Aparece como continuidade anterior no próximo registro desta jornada.",
        };
      if (f.name === "correction")
        return {
          ...f,
          group: "continuidade",
          help: "A versão anterior não é sobrescrita: ela fica no histórico de versões.",
        };
      return f;
    })
    .sort(
      (a, b) =>
        lessonOrder.indexOf(a.group || "") - lessonOrder.indexOf(b.group || ""),
    );
  const sections: Record<string, FormSection> = {
    trabalho: {
      number: 1,
      title: "Trabalho realizado",
      badge: <span className="lp-form-required">* Campos obrigatórios</span>,
    },
    leitura: {
      number: 2,
      title: collective ? "Participação e leitura da aula" : "Leitura da aula",
      badge: (
        <span className="lp-form-hint">
          <Icon name="verified_user" size={16} />
          Leitura qualitativa
        </span>
      ),
      note: (
        <Note>
          <strong>Nota orientadora:</strong> registre observações qualitativas e
          observáveis do processo, sem notas, escores ou nível.
          {collective &&
            " O registro é comum ao grupo; a observação individual é opcional."}
        </Note>
      ),
    },
    estrategias: {
      number: 3,
      title: "Estratégias e apoios",
      badge: <span className="lp-form-optional">Opcional</span>,
    },
    continuidade: {
      number: 4,
      title: "Continuidade pedagógica",
      badge: (
        <span className="lp-form-hint">
          <Icon name="update" size={16} />
          Aparece na próxima aula
        </span>
      ),
    },
  };
  // Registro em passo a passo (só apresentação; mesmas seções).
  const steps = useMemo<RecordStep[]>(
    () => [
      {
        key: "trabalho",
        number: 1,
        title: "Trabalho realizado",
        short: "Trabalho",
        tone: "blue",
      },
      {
        key: "leitura",
        number: 2,
        title: collective
          ? "Participação e leitura da aula"
          : "Leitura da aula",
        short: collective ? "Participação" : "Leitura",
        tone: "coral",
      },
      {
        key: "estrategias",
        number: 3,
        title: "Estratégias e apoios",
        short: "Estratégias",
        tone: "yellow",
      },
      {
        key: "continuidade",
        number: 4,
        title: "Continuidade pedagógica",
        short: "Continuidade",
        tone: "green",
      },
    ],
    [collective],
  );
  const wizard = useRecordWizard(steps);
  const backTo = useRecordBack(journeyParams);
  const hoje = useHojeServidor();
  const hojeRotulo =
    hoje === undefined ? "\u00a0" : (hoje?.rotulo ?? dayLabel(o.date));
  const continuity =
    str(o.orientation) ||
    prior?.next ||
    "Sem continuidade anterior registrada.";
  const contextList = (
    <>
            <ContextPanel
              collapsed
              icon="history_edu"
              title="Continuidade anterior"
              className="tr-tone-blue"
              meta={
                prior ? "Aula de " + dateLabel(prior.date) : "Sem aula anterior"
              }
            >
              {prior && str(prior.focus) && (
                <div className="lp-rec-field">
                  <span className="ds-label">Foco anterior</span>
                  <p>{str(prior.focus)}</p>
                </div>
              )}
              <div className="lp-rec-quote">
                <span className="lp-rec-quote-label">
                  <Icon name="subdirectory_arrow_right" size={16} />
                  Orientação deixada para hoje
                </span>
                <p>{continuity}</p>
              </div>
              {prior?.work && (
                <details className="lp-rec-more">
                  <summary>
                    Ver o que foi trabalhado
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <p>{prior.work}</p>
                </details>
              )}
            </ContextPanel>
            {plan && (
              <ContextPanel
                collapsed
                icon="bookmark"
                title="Planejamento prévio"
                className="tr-tone-yellow"
                meta="Consulta · versão do plano da aula"
                tag={
                  <SoftChip tone="amber">
                    Planejado · v{str(plan.version)}
                  </SoftChip>
                }
              >
                {str(plan.objective) && (
                  <div className="lp-rec-field">
                    <span className="ds-label">Objetivo planejado</span>
                    <p>{str(plan.objective)}</p>
                  </div>
                )}
                <details className="lp-rec-more">
                  <summary>
                    Ver planejamento completo
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <div className="lp-rec-topics">
                    <PlanTopics plan={plan as RecordData} />
                  </div>
                </details>
                <Note>
                  Consulta de apoio. O registro reflete o que realmente
                  aconteceu no encontro.
                </Note>
              </ContextPanel>
            )}
            <ContextPanel
              collapsed
              icon="support_agent"
              title="Apoio pedagógico"
              className="tr-tone-coral"
              meta={
                supports.length
                  ? supports.length === 1
                    ? "1 pedido em acompanhamento"
                    : supports.length + " pedidos em acompanhamento"
                  : "Nenhum pedido em acompanhamento"
              }
            >
              {supports.map((r) => (
                <div className="lp-rec-support" key={r.id}>
                  <span className="ds-label">Coordenação pedagógica</span>
                  <strong>{r.kind}</strong>
                  <small>{r.state}</small>
                  <PortalLink
                    screen="P-06"
                    params={{ j: p.id, s: r.id }}
                    className="lp-link"
                  >
                    Abrir acompanhamento
                    <Icon name="arrow_forward" size={16} />
                  </PortalLink>
                </div>
              ))}
              <PortalLink
                screen="P-06"
                params={{ j: p.id }}
                className="lp-rec-soft-button"
              >
                <Icon name="help" size={20} />
                Pedir apoio à Coordenação
              </PortalLink>
            </ContextPanel>
            {old && (
              <ContextPanel
                collapsed
                icon="history"
                title="Versões deste registro"
                className="tr-tone-soft"
                meta={`Versão ${old.version} · ${dateLabel(old.date)} · ${old.author}`}
              >
                <details className="lp-rec-more">
                  <summary>
                    Ver registro salvo
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <p>{old.work}</p>
                  <p>{old.next}</p>
                </details>
                <details className="lp-rec-more">
                  <summary>
                    Histórico de versões
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <div className="lp-rec-topics">
                    {versions(old).map((v, i) => (
                      <div className="topic" key={i}>
                        <h3>Versão {str(v.version)}</h3>
                        <LessonVersionTopics record={v} nameOf={nameOf} />
                      </div>
                    ))}
                  </div>
                </details>
              </ContextPanel>
            )}
    </>
  );
  const main = (first: ReactNode, onSaved?: () => void) => (
        <div
          ref={wizard.ref}
          className={`trw-main ${wizard.isLast ? "is-last" : ""}`}
          data-step={wizard.step.key}
        >
          <RecordSteps
            steps={steps}
            current={wizard.current}
            root={wizard.ref}
            onGo={wizard.go}
          />
          <RecordForm
            key={o.id + "-" + (old?.version || 0)}
            id={"lesson:" + o.id}
            initial={initial}
            fields={shown}
            onSubmit={onSubmit}
            onSaved={onSaved}
            variant="stitch"
            sections={sections}
            submit="Conferir e concluir registro"
            reviewTitle="Conferir registro de aula"
            actions={
              <StepNav
                isFirst={wizard.current === 0}
                isLast={wizard.isLast}
                onPrev={wizard.prev}
                onNext={wizard.next}
                first={first}
              />
            }
          />
        </div>
  );
  if (onClose)
    return (
      <Modal
        className="pz-lesson-modal"
        icon="edit_note"
        tone="blue"
        eyebrow={(collective ? o.name : p.name) + " · " + dateLabel(o.date).slice(0, 5) + (o.time ? " · " + o.time : "")}
        title={old ? "Corrigir registro de aula" : "Registrar aula"}
        lead="Registre o que aconteceu no encontro, uma etapa por vez. O rascunho fica salvo enquanto você preenche."
        closeLabel="Fechar o registro de aula"
        onClose={onClose}
      >
        <div className="pz-lm tr-record trn-lesson trw">
          <LessonStrip
            person={collective ? undefined : p}
            group={collective ? o.name + " · " + o.members.length + " participantes" : undefined}
            facts={[
              { icon: "event", text: dateLabel(o.date) + (o.time ? " · " + o.time + (o.end ? "–" + o.end : "") : "") },
              { icon: o.kind === "Individual" ? "person" : "groups", text: o.kind },
              { icon: old ? "history" : "edit_note", text: old ? "Correção · versão " + (old.version + 1) : "Novo registro" },
            ]}
          />
          <details className="pz-lm-context">
            <summary>
              <Icon name="menu_book" size={18} />
              Para consultar, se precisar
              <small>Continuidade, planejamento e apoio</small>
              <Icon name="expand_more" size={18} className="pz-chev" />
            </summary>
            <div className="pz-lm-context-list">{contextList}</div>
          </details>
          {main(
            <button type="button" className="lp-form-secondary" onClick={onClose}>
              Cancelar
            </button>,
            () => {
              onClose();
              notice(old ? "Correção do registro salva." : "Registro de aula salvo.");
            },
          )}
        </div>
      </Modal>
    );
  return (
    <div className="lp-rec lp-rec-lesson tr-record trn-lesson trw ds-scope">
      <header className="tv-welcome tr-head trw-head">
        <div className="tv-welcome-text">
          <div className="tj-head-tools">
            <button
              type="button"
              className="tv-btn tv-btn-ghost tj-tool"
              onClick={backTo.go}
            >
              <Icon name="arrow_back" size={18} />
              <span className="d-only">{backTo.desktop}</span>
              <span className="m-only">{backTo.mobile}</span>
            </button>
            <span className="tj-tool tr-draft">
              <span className="tr-draft-dot" aria-hidden />
              Rascunho preservado nesta sessão
            </span>
          </div>
          <p className="tv-eyebrow">
            <span className="tv-eyebrow-dot" aria-hidden />
            {hojeRotulo}
          </p>
          <h1 id="page-title" tabIndex={-1}>
            Registrar aula
          </h1>
          <div className="trw-id">
            <Avatar name={p.name} tone="strong" size="md" />
            <div className="trw-id-text">
              <strong className="trw-id-name">{p.name}</strong>
              <StudentPills person={p} />
            </div>
          </div>
          <ul className="trw-facts" aria-label="Sobre a aula">
            <li>
              <Icon name="event" size={18} />
              <span>
                Aula de <strong>{dateLabel(o.date).slice(0, 5)}</strong>
                {o.time && (
                  <>
                    {" "}
                    · {o.time}
                    {o.end ? "–" + o.end : ""}
                  </>
                )}
              </span>
            </li>
            <li>
              <Icon
                name={o.kind === "Individual" ? "person" : "groups"}
                size={18}
              />
              <span>
                <strong>{o.kind}</strong>
                {o.kind !== "Individual" &&
                  ` · ${o.members.length} participantes`}
              </span>
            </li>
            <li>
              <Icon name={old ? "history" : "edit_note"} size={18} />
              <span>
                {old ? (
                  <>
                    <strong>Correção · v{old.version + 1}</strong> · a versão{" "}
                    {old.version} fica no histórico
                  </>
                ) : (
                  <strong>Novo registro</strong>
                )}
              </span>
            </li>
            <li>
              <Icon name="person" size={18} />
              <span>Docente responsável: {docente}</span>
            </li>
          </ul>
        </div>
        <div className="tv-welcome-art" aria-hidden>
          <span className="tv-welcome-halo" />
          <img
            className="tv-art-s"
            src="/marca/marca-s.png"
            alt=""
            width="640"
            height="640"
          />
          <img
            className="tv-art-dots"
            src="/marca/marca-pontos.png"
            alt=""
            width="640"
            height="640"
          />
          <img
            className="tv-art-star"
            src="/marca/marca-estrela.png"
            alt=""
            width="640"
            height="640"
          />
        </div>
      </header>

      <div className="trw-body">
        <aside className="trw-context" aria-label="Contexto da aula">
          <p className="trw-context-title">
            <Icon name="menu_book" size={18} />
            Para consultar, se precisar
          </p>
          <div className="trw-context-list">
            {contextList}
          </div>
        </aside>
        {main(
                  <PortalLink
                    screen="P-03"
                    params={journeyParams}
                    className="lp-form-secondary"
                  >
                    {grouped ? "Voltar à jornada do grupo" : "Voltar à jornada"}
                  </PortalLink>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ P-05 */

const momentGroups = [
  { title: "Direção da jornada", icon: "explore" },
  { title: "Trabalho em desenvolvimento", icon: "music_note" },
  { title: "Continuidade", icon: "trending_up" },
];
const momentValue = (v: string | undefined) =>
  v
    ? /^\d{4}-\d{2}-\d{2}$/.test(v)
      ? dateLabel(v)
      : v
    : "Ainda não registrado";

/** Síntese em leitura: seis campos oficiais em três tópicos numerados. */
function MomentSynthesis({ values }: { values: string[] }) {
  return (
    <ol className="pz-movements">
      {momentGroups.map((g, gi) => (
        <li className="pz-movement" key={g.title}>
          <span className="pz-movement-n" aria-hidden>
            {gi + 1}
          </span>
          <section aria-label={g.title}>
            <h3>
              <Icon name={g.icon} size={18} />
              {g.title}
            </h3>
            <dl>
              {[gi * 2, gi * 2 + 1].map((i) => (
                <div key={i} className={values[i] ? "" : "is-empty"}>
                  <dt>{momentLabels[i]}</dt>
                  <dd>{momentValue(values[i])}</dd>
                </div>
              ))}
            </dl>
          </section>
        </li>
      ))}
    </ol>
  );
}

/**
 * Revisão do Momento Atual em modal (07/12/2026): os seis campos oficiais em
 * três tópicos, conferência antes de gravar e nova versão a cada conclusão.
 * Usado pela P-05 e pela Jornada (P-03); a regra de gravação vem de quem abre.
 */
export function MomentReviewModal({
  person: p,
  first,
  version,
  fields,
  initial,
  onSubmit,
  onClose,
}: {
  person: Person;
  first: boolean;
  version: number;
  fields: FormField[];
  initial: Values;
  /** F2: POST /api/professor/jornadas/{id}/momento-atual/. */
  onSubmit: (v: Values) => Promise<void>;
  onClose: () => void;
}) {
  const { notice } = usePortal();
  const sections: Record<string, FormSection> = Object.fromEntries(
    momentGroups.map((g, i) => [g.title, { number: i + 1, title: g.title }]),
  );
  return (
    <Modal
      eyebrow={"Momento Atual · " + p.name}
      title={first ? "Registrar Momento Atual" : "Revisar Momento Atual"}
      icon="auto_awesome"
      tone="orange"
      className="pz-moment-modal"
      lead={
        first
          ? "Síntese qualitativa que orienta os próximos passos formativos, sem nota, nível ou escore. A primeira gravação é a versão 1."
          : "Esta síntese ainda representa a jornada? Revise os campos e confira: a conclusão gera a versão " +
            (version + 1) +
            " e a anterior fica no histórico."
      }
      onClose={onClose}
    >
      <RecordForm
        key={version}
        id={"moment:" + p.id}
        initial={initial}
        fields={fields}
        onSubmit={onSubmit}
        onSaved={() => {
          onClose();
          notice("Momento Atual salvo como nova versão.");
        }}
        variant="stitch"
        sections={sections}
        submit="Conferir e salvar nova versão"
        reviewTitle="Conferir Momento Atual"
        actions={
          <button type="button" className="lp-form-secondary" onClick={onClose}>
            Cancelar
          </button>
        }
      />
    </Modal>
  );
}

/** P-05 · histórico da própria Jornada, lido do servidor (mesma fonte da P-03/P-13). */
function HistoricoDaJornadaServidor({ personId }: { personId: string }) {
  const j = useJornadaServidor(personId);
  if (j.detalhe.erro && !j.detalhe.dados)
    return <p className="pz-muted">Não foi possível carregar os registros desta jornada.</p>;
  if (!j.person) return <p className="pz-muted">Carregando registros…</p>;
  return <JourneyHistoryList personId={personId} rows={registrosDaJornada(j, personId)} />;
}
export function MomentRecordView({
  person: p,
  old,
  moment: m,
  pending,
  fields,
  initial,
  onSubmit,
  history,
  recent,
}: {
  person: Person;
  old?: Moment;
  moment: { version: number; values: string[]; date?: string; author?: string };
  pending: boolean;
  fields: FormField[];
  initial: Values;
  /** F2: POST /api/professor/jornadas/{id}/momento-atual/. */
  onSubmit: (v: Values) => Promise<void>;
  /** Versões anteriores (servidor), da mais recente para a mais antiga. */
  history: Moment[];
  /** Aulas registradas desde a última revisão (servidor), mais recentes primeiro. */
  recent: Lesson[];
}) {
  const draftKey = "larmonia-next-draft:moment:" + p.id;
  const [revising, setRevising] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState(false);
  useEffect(() => {
    // Um rascunho em andamento reabre a revisão.
    try {
      if (sessionStorage.getItem(draftKey)) setRevising(true);
    } catch {}
  }, [draftKey]);
  const hasValues = m.values.some(Boolean);
  const nextReview = m.values[5];
  const action = old || hasValues ? "Revisar Momento Atual" : "Registrar Momento Atual";
  return (
    <div className="pz pz-moment ds-scope">
      <TeacherHead
        kicker="Jornada · Síntese pedagógica"
        icon="auto_awesome"
        tone="orange"
        title="Momento Atual da Jornada"
        lead="Síntese qualitativa que orienta os próximos passos formativos, sem nota, nível ou escore."
        journey={{ j: p.id }}
        person={p}
        facts={[
          {
            icon: "auto_awesome",
            label: "Síntese",
            value: m.version > 0 ? "Versão " + m.version + (pending ? " · revisar" : " · vigente") : "Ainda sem registro",
          },
          {
            icon: "event",
            label: "Última revisão",
            value: m.date ? dateLabel(m.date) : "—",
          },
          {
            icon: "event_note",
            label: "Aulas desde então",
            value: recent.length === 1 ? "1 aula" : recent.length + " aulas",
          },
        ]}
        actions={
          hasValues ? (
            <button
              type="button"
              className="pz-btn is-tone tone-orange d-only"
              aria-haspopup="dialog"
              onClick={() => setRevising(true)}
            >
              <Icon name="edit_note" size={20} />
              {action}
            </button>
          ) : undefined
        }
      />
      <div className="pz-grid">
        <div className="pz-main">
          <section className="pz-panel tone-orange" aria-labelledby="moment-current">
            <div className="pz-panel-head">
              <div>
                <h2 id="moment-current">Síntese vigente</h2>
                <p className="pz-muted">
                  Leitura atual da jornada, versionada. Registrar uma aula não
                  altera esta síntese.
                </p>
              </div>
              {m.version > 0 && (
                <span className={`pz-pill is-on ${pending ? "tone-coral" : ""}`}>
                  <Icon name={pending ? "schedule" : "verified"} size={16} />
                  {pending ? "Revisão pendente" : "Versão " + m.version}
                </span>
              )}
            </div>
            {hasValues ? (
              <MomentSynthesis values={m.values} />
            ) : (
              <div className="pz-empty">
                <span className="pz-empty-icon" aria-hidden>
                  <Icon name="auto_awesome" size={28} />
                </span>
                <strong>Ainda não há Momento Atual nesta jornada</strong>
                <p className="pz-muted">
                  Registre a direção da jornada, o trabalho em desenvolvimento e
                  a continuidade. A primeira gravação é a versão 1.
                </p>
                <button
                  type="button"
                  className="pz-btn is-tone tone-orange"
                  aria-haspopup="dialog"
                  onClick={() => setRevising(true)}
                >
                  <Icon name="edit_note" size={20} />
                  Registrar Momento Atual
                </button>
              </div>
            )}
            {hasValues && (
              <p className="pz-note">
                <Icon name="info" size={16} />
                Revise quando houver marco significativo ou quando a data de
                revisão chegar
                {nextReview && /^\d{4}-\d{2}-\d{2}$/.test(nextReview)
                  ? " (" + dateLabel(nextReview) + ")"
                  : ""}
                . Cada conclusão gera uma nova versão e a anterior fica no
                histórico.
              </p>
            )}
          </section>
          {hasValues && (
            <button
              type="button"
              className="pz-btn is-tone tone-orange m-only pz-wide"
              aria-haspopup="dialog"
              onClick={() => setRevising(true)}
            >
              <Icon name="edit_note" size={20} />
              {action}
            </button>
          )}
        </div>

        <aside className="pz-aside" aria-label="Registros e versões">
          <SideCard
            icon="event_note"
            title="Aulas desde a última revisão"
            tone="blue"
            meta={recent.length === 1 ? "1 aula" : recent.length + " aulas"}
          >
            {recent.length ? (
              <ol className="pz-items">
                {recent.slice(0, 4).map((l) => {
                  const note = l.members.find((x) => x.id === p.id)?.note;
                  return (
                    <li key={l.id} className="pz-item">
                      <details className="pz-more">
                        <summary>
                          <span className="pz-item-title">
                            <strong>Aula {dateLabel(l.date)}</strong>
                            <small>{l.author}</small>
                          </span>
                          <Icon name="expand_more" size={18} className="pz-chev" />
                        </summary>
                        <dl className="pz-more-body">
                          {str(l.focus) && (
                            <div><dt>Foco</dt><dd>{str(l.focus)}</dd></div>
                          )}
                          <div><dt>Trabalho</dt><dd>{l.work}</dd></div>
                          {note && <div><dt>Observação</dt><dd>{note}</dd></div>}
                          {l.next && <div><dt>Continuidade</dt><dd>{l.next}</dd></div>}
                        </dl>
                      </details>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="pz-muted">Nenhuma aula registrada desde a última revisão.</p>
            )}
            <details
              className="pz-more"
              onToggle={(e) => setHistoricoAberto((e.currentTarget as HTMLDetailsElement).open)}
            >
              <summary>
                Todos os registros da jornada
                <Icon name="expand_more" size={18} className="pz-chev" />
              </summary>
              <div className="lp-rec-topics pz-version-body">
                {historicoAberto && <HistoricoDaJornadaServidor personId={p.id} />}
              </div>
            </details>
            <PortalLink screen="P-13" params={{ j: p.id }} className="pz-btn pz-wide">
              <Icon name="timeline" size={18} />
              Ver Linha do tempo
            </PortalLink>
          </SideCard>

          <SideCard
            icon="manage_history"
            title="Histórico de sínteses"
            tone="orange"
            meta={
              m.version > 0
                ? history.length + 1 === 1
                  ? "1 versão"
                  : history.length + 1 + " versões"
                : "Nenhuma"
            }
          >
            {m.version > 0 || history.length ? (
              <ol className="pz-versions">
                {m.version > 0 && (
                  <li className="is-current">
                    <div className="pz-version-row">
                      <span className="pz-version-dot" aria-hidden />
                      <span className="pz-version-text">
                        <strong>Versão {m.version} · vigente</strong>
                        <small>
                          {dateLabel(m.date)}
                          {m.author ? " · " + m.author : ""}
                        </small>
                      </span>
                    </div>
                  </li>
                )}
                {history.map((h) => (
                  <li key={h.version}>
                    <details>
                      <summary>
                        <span className="pz-version-dot" aria-hidden />
                        <span className="pz-version-text">
                          <strong>Versão {h.version}</strong>
                          <small>
                            {dateLabel(h.date)}
                            {h.author ? " · " + h.author : ""}
                          </small>
                        </span>
                        <Icon name="expand_more" size={18} className="pz-chev" />
                      </summary>
                      <div className="pz-version-body">
                        <MomentSynthesis values={h.values || []} />
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="pz-muted">A primeira gravação cria a versão 1.</p>
            )}
          </SideCard>
        </aside>
      </div>
      {revising && (
        <MomentReviewModal
          person={p}
          first={!old && !hasValues}
          version={m.version}
          fields={fields}
          initial={initial}
          onSubmit={onSubmit}
          onClose={() => setRevising(false)}
        />
      )}
    </div>
  );
}
