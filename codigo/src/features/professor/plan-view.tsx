"use client";
/**
 * P-19 · Planejar aula — composição Stitch final.
 * Planejamento OPCIONAL de uma ocorrência futura específica. Privado do
 * professor autor: não vai para Coordenação, Direção nem substituto (a P-10
 * não o exibe). Quatro campos oficiais; Objetivo e Atividades obrigatórios só
 * ao salvar. Salvar não registra aula, não altera Momento Atual nem mapa.
 * Referências da Jornada são consultivas: nada é pré-preenchido no plano.
 *
 * F2 (09/12/2026): aulas planejáveis pela agenda do servidor; plano, versões
 * e "planejável" por GET /api/professor/aulas/{o}/planejamento/ (de hoje em
 * diante, sem registro, só o titular de todos os participantes); gravação
 * por POST na mesma rota, com versão esperada e chave de operação. Momento
 * Atual, continuidade anterior e Singular lidos das rotas da Jornada.
 */
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { dateLabel, dayLabel, moveDay } from "@/domain/selectors";
import { str, versions } from "@/domain/records";
import { hrefFor } from "@/domain/navigation";
import { usePortal } from "@/infrastructure/portal-provider";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import {
  anteriorComoLesson,
  ocorrenciaLidaComoOcorrencia,
  planoComoRegistro,
  type LeituraPlanoServidor,
  type LeituraRegistroServidor,
} from "@/domain/professor-servidor";
import type { Person } from "@/domain/models";
import {
  RecordForm,
  type FormField,
  type FormSection,
  type Values,
} from "@/components/organisms/record-form";
import { Dropdown } from "@/components/molecules/dropdown";
import { PageLoading } from "@/components/molecules/page-loading";
import { LessonStrip, SideCard, TeacherHead } from "./teacher-head";
import { Modal } from "@/components/organisms/modal";
import { useLessonModal } from "./lesson-modal";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { PlanTopics } from "./planning";
import { useAgendaProfessor, useJornadasProfessor } from "./servidor";

/** Momento Atual vigente (GET /api/professor/jornadas/{id}/momento-atual/). */
interface MomentoServidor {
  vigente: {
    objetivo: string;
    focoAtual: string;
    conteudos: string;
    estrategias: string;
    cuidados: string;
    proximaRevisao: string;
    registradoEm: string;
  } | null;
}
const valoresMomento = (m: MomentoServidor["vigente"]) =>
  m ? [m.objetivo, m.focoAtual, m.conteudos, m.estrategias, m.cuidados, m.proximaRevisao] : null;

/** Referências individuais de outro participante (dupla ou turma). */
function MemberRef({ id, name }: { id: string; name: string }) {
  const m = valoresMomento(
    useLeitura<MomentoServidor>(`/api/professor/jornadas/${id}/momento-atual/`).dados?.vigente ?? null,
  );
  return (
    <details className="pz-ref tone-neutral is-member">
      <summary className="pz-ref-head">
        <span className="pz-ref-icon" aria-hidden>
          <Icon name="person" size={18} />
        </span>
        <h3>
          {name}
          <small>Referências individuais</small>
        </h3>
        <Icon name="expand_more" size={18} className="pz-chev" />
      </summary>
      <dl className="pz-ref-dl">
        <div><dt>Foco atual</dt><dd>{m?.[1] || "Não registrado"}</dd></div>
        <div><dt>Estratégias</dt><dd>{m?.[3] || "Não registrado"}</dd></div>
        <div><dt>Cuidados</dt><dd>{m?.[4] || "Não registrado"}</dd></div>
      </dl>
      <PortalLink screen="P-03" params={{ j: id }} className="pz-ref-link">
        Consultar jornada individual
        <Icon name="chevron_right" size={16} />
      </PortalLink>
    </details>
  );
}

export function PlanView({
  personId,
  occurrenceId,
  groupId,
  onClose,
  onSelect,
  onChanged,
}: {
  personId: string;
  occurrenceId?: string;
  groupId?: string;
  /** Abre em modal sobre a tela de origem (Agenda, Jornada). */
  onClose?: () => void;
  /** No modal, trocar de aula troca o conteúdo sem sair da tela. */
  onSelect?: (occurrenceId: string) => void;
  /** Depois de salvar: a tela de origem relê os dados do servidor. */
  onChanged?: () => void;
}) {
  const { notice } = usePortal();
  const router = useRouter();
  const refsBox = useRef<HTMLDetailsElement>(null);
  const lessonModal = useLessonModal({ onChanged });
  // Referências consultivas: abertas no computador, recolhidas no celular/tablet.
  useEffect(() => {
    try {
      if (window.matchMedia("(max-width: 1199px)").matches && refsBox.current)
        refsBox.current.open = false;
    } catch {}
  }, []);
  const hoje = useHojeServidor();
  const jornadas = useJornadasProfessor();
  const ref = hoje?.iso || jornadas.dados?.dataReferencia || "";
  // Aulas planejáveis desta Jornada: de hoje em diante, sem registro, não
  // canceladas e como titular (a regra final é do servidor, por aula).
  const agenda = useAgendaProfessor(ref ? { de: ref, ate: moveDay(ref, 60) } : null);
  const options = agenda.aulas
    .filter(
      (x) =>
        x.members.includes(personId) &&
        x.state !== "Cancelada" &&
        !x.registered &&
        !x.substitute &&
        x.date >= ref,
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const alvo = occurrenceId || options[0]?.id;
  const plano = useLeitura<LeituraPlanoServidor>(alvo ? `/api/professor/aulas/${alvo}/planejamento/` : null);
  const registro = useLeitura<LeituraRegistroServidor>(alvo ? `/api/professor/aulas/${alvo}/registro/` : null);
  const momento = useLeitura<MomentoServidor>(`/api/professor/jornadas/${personId}/momento-atual/`);
  const singular = useLeitura<{ ativo: boolean; estrategias: string[] } | null>(
    `/api/professor/jornadas/${personId}/singular/`,
  );
  const chave = useRef(novaChave());
  const j = jornadas.dados?.jornadas.find((x) => x.id === personId);
  const carregando =
    !jornadas.dados || !agenda.dados || (!!alvo && !plano.dados && !plano.erro);
  if (carregando && !jornadas.erro)
    return onClose ? (
      <Modal icon="edit_calendar" tone="green" title="Planejar aula" closeLabel="Fechar o planejamento" onClose={onClose}>
        <PageLoading label="Abrindo o planejamento…" />
      </Modal>
    ) : (
      <div className="lp-rec ds-scope">
        <h1 id="page-title" tabIndex={-1}>
          Planejar aula
        </h1>
        <PageLoading label="Abrindo o planejamento…" />
      </div>
    );
  if (!j)
    return (
      <div className="lp-rec ds-scope">
        <h1 id="page-title" tabIndex={-1}>
          Planejar aula
        </h1>
        <Empty>Jornada não encontrada. Volte à lista de alunos.</Empty>
      </div>
    );
  const p: Person = {
    id: j.id,
    name: j.pessoaNome,
    instrument: j.descricao,
    nucleus: j.nucleoNome + (j.etapa ? " · " + j.etapa : ""),
    age: 0,
  };
  const lido = plano.dados;
  const o = lido
    ? ocorrenciaLidaComoOcorrencia(lido.ocorrencia, {
        substituicao: false,
        registrada: false,
        dataReferencia: ref,
      })
    : undefined;
  const journey = {
    j: p.id,
    ...(groupId ? { g: groupId, o: occurrenceId } : {}),
  };  if (!o && onClose)
    return (
      <Modal
        icon="edit_calendar"
        tone="green"
        eyebrow={p.name}
        title="Planejar aula"
        closeLabel="Fechar o planejamento"
        onClose={onClose}
      >
        <div className="pz-empty">
          <span className="pz-empty-icon" aria-hidden>
            <Icon name="event_busy" size={28} />
          </span>
          <strong>
            {occurrenceId ? "Esta aula não pode mais ser planejada" : "Nenhuma aula futura para planejar"}
          </strong>
          <p className="pz-muted">
            {occurrenceId
              ? "Ela foi cancelada, já foi realizada ou não pertence a este aluno."
              : "Quando houver aulas futuras na agenda, você poderá planejá-las aqui."}
          </p>
        </div>
      </Modal>
    );
  if (!o)
    return (
      <div className="pz pz-plan ds-scope">
        <TeacherHead
          kicker="Agenda · Planejamento"
          icon="edit_calendar"
          tone="green"
          title="Planejar aula"
          journey={journey}
          person={p}
        />
        <div className="pz-panel">
          <div className="pz-empty tone-green">
            <span className="pz-empty-icon" aria-hidden>
              <Icon name="event_busy" size={28} />
            </span>
            <strong>
              {occurrenceId ? "Esta aula não pode mais ser planejada" : "Nenhuma aula futura para planejar"}
            </strong>
            <p className="pz-muted">
              {occurrenceId
                ? "Ela foi cancelada, já foi realizada ou não pertence a este aluno."
                : "Quando houver aulas futuras na agenda, você poderá planejá-las aqui."}
            </p>
            <PortalLink screen="P-18" className="pz-btn is-primary">
              <Icon name="calendar_month" size={18} />
              Abrir agenda
            </PortalLink>
          </div>
        </div>
      </div>
    );
  const autor = registro.dados?.responsavelNome ?? "";
  const old = lido?.vigente ? planoComoRegistro(lido.vigente, lido.historico, autor) : undefined;
  const editable = !!lido?.planejavel;
  const mv = momento.dados?.vigente ?? null;
  const moment = mv ? { date: mv.registradoEm, values: valoresMomento(mv)! } : undefined;
  const prior = registro.dados?.anterior ? anteriorComoLesson(registro.dados.anterior) : undefined;
  const sing = singular.dados?.ativo ? singular.dados : null;
  const nomeDe = (id: string) => lido?.ocorrencia.participantes.find((x) => x.jornadaId === id)?.pessoaNome ?? "";
  const members = o.members.map(nomeDe).filter(Boolean);
  const collective = o.kind !== "Individual";
  const fields: FormField[] = [
    {
      name: "objective",
      label: "Objetivo da aula",
      group: "intencao",
      placeholder: "O que você quer que o aluno desenvolva nesta aula?",
      type: "text",
      required: true,
      help: "O que você deseja favorecer nesta aula.",
    },
    {
      name: "activities",
      label: "Atividades e sequência",
      group: "intencao",
      placeholder: "Liste as atividades na ordem em que pretende conduzir.",
      required: true,
      help: "Propostas, ordem e estratégias (não é um roteiro engessado).",
    },
    {
      name: "repertoire",
      label: "Repertório e materiais",
      group: "recursos",
      placeholder: "Músicas, exercícios, partituras ou materiais de apoio.",
      help: "Músicas, métodos, partituras ou recursos de apoio.",
    },
    {
      name: "notes",
      label: "Observações do plano",
      group: "recursos",
      placeholder: "Algo a lembrar antes ou durante a aula.",
      help: "Somente deste plano de aula; não é nota da Jornada.",
    },
  ];
  const sections: Record<string, FormSection> = {
    intencao: {
      number: 1,
      title: "Intenção e condução",
      badge: <span className="pz-pill">Obrigatório ao salvar</span>,
    },
    recursos: {
      number: 2,
      title: "Recursos e lembretes",
      badge: <span className="pz-pill">Opcional</span>,
    },
  };
  const initial = old
    ? {
        objective: str(old.objective),
        activities: str(old.activities),
        repertoire: str(old.repertoire),
        notes: str(old.notes),
      }
    : { objective: "", activities: "", repertoire: "", notes: "" };
  const all = old ? versions(old) : [];
  const refs = (
    <>
      <article className="pz-ref tone-orange">
        <header className="pz-ref-head">
          <span className="pz-ref-icon" aria-hidden>
            <Icon name="auto_awesome" size={18} />
          </span>
          <h3>
            Momento Atual{collective ? " · " + p.name : ""}
            <small>{moment ? "Revisado em " + dateLabel(str(moment.date)) : "Ainda não registrado"}</small>
          </h3>
        </header>
        {moment ? (
          <dl className="pz-ref-dl">
            <div><dt>Foco atual</dt><dd>{moment.values[1] || "Não registrado"}</dd></div>
            <div><dt>Conteúdos e repertório</dt><dd>{moment.values[2] || "Não registrado"}</dd></div>
            <div><dt>Estratégias</dt><dd>{moment.values[3] || "Não registrado"}</dd></div>
            <div><dt>Cuidados pedagógicos</dt><dd>{moment.values[4] || "Não registrado"}</dd></div>
          </dl>
        ) : (
          <p className="pz-muted">Registre o Momento Atual para ter a síntese aqui.</p>
        )}
        <PortalLink screen="P-05" params={{ j: p.id }} className="pz-ref-link">
          Consultar Momento Atual
          <Icon name="north_east" size={16} />
        </PortalLink>
      </article>
      <article className="pz-ref tone-blue">
        <header className="pz-ref-head">
          <span className="pz-ref-icon" aria-hidden>
            <Icon name={o.orientation ? "lightbulb" : "redo"} size={18} />
          </span>
          <h3>
            {o.orientation ? "Orientação desta aula" : "Continuidade da aula anterior"}
            {prior && !o.orientation && <small>Aula de {dateLabel(prior.date)}</small>}
          </h3>
        </header>
        <blockquote className="pz-ref-quote">
          {str(o.orientation) || prior?.next || "Sem continuidade anterior registrada."}
        </blockquote>
      </article>
      {sing && (
        <article className="pz-ref tone-yellow">
          <header className="pz-ref-head">
            <span className="pz-ref-icon" aria-hidden>
              <Icon name="psychology" size={18} />
            </span>
            <h3>Orientações do Singular</h3>
          </header>
          <ul className="pz-ref-list">
            {sing.estrategias.map((line, i) => (
              <li key={i}>
                <Icon name="check" size={16} />
                {line}
              </li>
            ))}
          </ul>
        </article>
      )}
      {o.members
        .filter((id) => id !== p.id)
        .map((id) => (
          <MemberRef key={id} id={id} name={nomeDe(id) || id} />
        ))}
    </>
  );
  const when = dateLabel(o.date) + " · " + o.time + (o.end ? "–" + o.end : "");
  const savePlan = async (v: Values) => {
    await enviarApi(`/api/professor/aulas/${o.id}/planejamento/`, {
      versaoEsperada: lido?.vigente?.versao ?? 0,
      chaveOperacao: chave.current,
      objetivo: v.objective,
      atividades: v.activities,
      repertorio: v.repertoire || "",
      observacoes: v.notes || "",
    });
    chave.current = novaChave();
    plano.recarregar();
    onChanged?.();
  };
  const switcher =
    options.length > 1 ? (
      <Dropdown
        label="Aula"
        icon="swap_horiz"
        options={[
          ...(editable ? [] : [{ value: "", label: "Selecione uma aula" }]),
          ...options.slice(0, 12).map((x) => ({
            value: x.id,
            label:
              `${dateLabel(x.date)} · ${x.time}` +
              (x.kind !== "Individual" ? " · " + x.name : "") +
              (x.planned ? " · planejada" : ""),
          })),
        ]}
        value={editable ? o.id : ""}
        onChange={(id) =>
          id &&
          (onSelect
            ? onSelect(id)
            : router.push(hrefFor("P-19", { j: p.id, o: id, g: groupId })))
        }
      />
    ) : undefined;
  if (onClose)
    return (
      <Modal
        className="pz-plan-dialog"
        icon="edit_calendar"
        tone="green"
        eyebrow={(collective ? o.name : p.name) + " · " + dateLabel(o.date).slice(0, 5) + " · " + o.time}
        title={old ? "Planejamento da aula" : "Planejar aula"}
        lead="Apoio intencional para conduzir a aula. O preenchimento é opcional e flexível: planejar não é meta nem avaliação."
        closeLabel="Fechar o planejamento"
        onClose={onClose}
      >
        <div className="pz pz-plan pz-plan-modal">
          <LessonStrip
            person={collective ? undefined : p}
            group={collective ? o.name + " · " + members.join(", ") : undefined}
            facts={[
              { icon: "event", text: when },
              { icon: "history_edu", text: old ? "Versão " + str(old.version) + " salva" : "Ainda não salvo" },
              { icon: "lock", text: "Só você vê" },
            ]}
          />
          {switcher && <div className="pz-plan-switch">{switcher}</div>}
          <details className="pz-lm-context" open ref={refsBox}>
            <summary>
              <Icon name="menu_book" size={18} />
              Referências pedagógicas
              <small>Consultivo · nada é pré-preenchido</small>
              <Icon name="expand_more" size={18} className="pz-chev" />
            </summary>
            <div className="pz-lm-context-list pz-refs-grid">{refs}</div>
          </details>
          {editable ? (
            <RecordForm
              variant="stitch"
              key={o.id + "-" + str(old?.version || 0)}
              id={"plan:" + o.id}
              submit="Salvar planejamento"
              submitIcon="check"
              reviewTitle="Conferir planejamento"
              initial={initial}
              fields={fields}
              sections={sections}
              onSubmit={savePlan}
              onSaved={() => {
                onClose();
                notice("Planejamento salvo.");
              }}
              actions={
                <button type="button" className="lp-form-secondary" onClick={onClose}>
                  Cancelar
                </button>
              }
            />
          ) : (
            <>
              <p className="pz-note">
                <Icon name="lock_clock" size={16} />
                Aula encerrada, passada ou cancelada: o planejamento fica
                preservado somente para consulta.
              </p>
              {old && <PlanTopics plan={old} />}
            </>
          )}
          {all.length > 1 && (
            <details className="pz-lm-context">
              <summary>
                <Icon name="history" size={18} />
                Histórico do planejamento
                <small>{all.length} versões</small>
                <Icon name="expand_more" size={18} className="pz-chev" />
              </summary>
              <ol className="pz-versions pz-lm-context-list">
                {all.map((v, i) => (
                  <li key={i} className={i === 0 ? "is-current" : ""}>
                    <details>
                      <summary>
                        <span className="pz-version-dot" aria-hidden />
                        <span className="pz-version-text">
                          <strong>
                            Versão {str(v.version)}
                            {i === 0 ? " · atual" : ""}
                          </strong>
                          <small>{dateLabel(str(v.at))}</small>
                        </span>
                        <Icon name="expand_more" size={18} className="pz-chev" />
                      </summary>
                      <div className="pz-version-body">
                        <PlanTopics plan={v} />
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>
      </Modal>
    );
  return (
    <div className="pz pz-plan ds-scope">
      <TeacherHead
        kicker="Agenda · Planejamento"
        icon="edit_calendar"
        tone="green"
        title="Planejar aula"
        lead="Apoio intencional para conduzir a aula. O preenchimento é opcional e flexível: planejar não é meta nem avaliação."
        journey={journey}
        person={collective ? undefined : p}
        facts={[
          { icon: "event", label: editable ? "Aula futura" : "Aula", value: when },
          {
            icon: collective ? "groups" : "music_note",
            label: collective ? o.name : "Formato",
            value: collective ? members.join(", ") : p.instrument + " · Individual",
          },
          {
            icon: "history_edu",
            label: "Planejamento",
            value: old ? "Versão " + str(old.version) + " salva" : "Ainda não salvo",
          },
        ]}
        actions={switcher}
      />

      <div className="pz-grid is-refs">
        <aside className="pz-aside pz-refs" aria-labelledby="plan-refs-title">
          <details className="pz-refs-box" open ref={refsBox}>
            <summary className="pz-refs-summary">
              <span className="pz-side-icon" aria-hidden>
                <Icon name="menu_book" size={18} />
              </span>
              <h2 id="plan-refs-title">Referências pedagógicas</h2>
              <span className="pz-pill">Consultivo</span>
              <Icon name="expand_more" size={20} className="pz-chev" />
            </summary>
            <div className="pz-refs-body">{refs}</div>
          </details>
        </aside>

        <div className="pz-main">
          <section className="pz-panel tone-green" aria-labelledby="plan-main-title">
            <div className="pz-panel-head">
              <div>
                <h2 id="plan-main-title">Plano da aula</h2>
                <p className="pz-lock">
                  <Icon name="lock" size={16} />
                  Só você vê este plano. Não é compartilhado com a Coordenação,
                  a Direção ou o substituto
                  {collective && members.length ? "; vale para toda a aula" : ""}.
                </p>
              </div>
              {old && (
                <span className="pz-pill is-on">
                  <Icon name="verified" size={16} />
                  Versão {str(old.version)} salva
                </span>
              )}
            </div>
            {editable ? (
              <div className="pz-form">
                <RecordForm
                  variant="stitch"
                  key={o.id + "-" + str(old?.version || 0)}
                  id={"plan:" + o.id}
                  submit="Salvar planejamento"
                  submitIcon="check"
                  reviewTitle="Conferir planejamento"
                  initial={initial}
                  fields={fields}
                  sections={sections}
                  onSubmit={savePlan}
                />
              </div>
            ) : (
              <>
                <p className="pz-note">
                  <Icon name="lock_clock" size={16} />
                  Aula encerrada, passada ou cancelada: o planejamento fica
                  preservado somente para consulta.
                </p>
                {old && <PlanTopics plan={old} />}
              </>
            )}
          </section>
        </div>

        <aside className="pz-aside pz-plan-side" aria-label="Depois da aula e versões">
          <SideCard icon="event_note" title="Depois do encontro" tone="blue">
            <p className="pz-muted">
              {dayLabel(o.date)}. Planejar é intenção; o que aconteceu é
              registrado depois do encontro.
            </p>
            <button
              type="button"
              className="pz-btn pz-wide"
              aria-haspopup="dialog"
              onClick={() =>
                lessonModal.open({ j: p.id, o: o.id, g: groupId, substitution: !!o.substitute })
              }
            >
              <Icon name="edit_note" size={18} />
              Registrar esta aula
            </button>
          </SideCard>
          {all.length > 0 && (
            <SideCard
              icon="history"
              title="Histórico do planejamento"
              tone="green"
              meta={all.length === 1 ? "1 versão" : all.length + " versões"}
            >
              <ol className="pz-versions">
                {all.map((v, i) => (
                  <li key={i} className={i === 0 ? "is-current" : ""}>
                    <details>
                      <summary>
                        <span className="pz-version-dot" aria-hidden />
                        <span className="pz-version-text">
                          <strong>
                            Versão {str(v.version)}
                            {i === 0 ? " · atual" : ""}
                          </strong>
                          <small>{dateLabel(str(v.at))}</small>
                        </span>
                        <Icon name="expand_more" size={18} className="pz-chev" />
                      </summary>
                      <div className="pz-version-body">
                        <PlanTopics plan={v} />
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            </SideCard>
          )}
        </aside>
      </div>
      {lessonModal.modal}
    </div>
  );
}
