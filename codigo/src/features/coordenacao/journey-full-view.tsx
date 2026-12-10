"use client";
/**
 * C-05 · Jornada completa (VT-14, D-PD-07). Composição sobre a lista e o
 * detalhe aprovados da C-05 (`students-view.tsx`, classes `.lr-*`), sem
 * referência Stitch própria: reconstrução pelos padrões aprovados.
 *
 * Conteúdo e regras da vista anterior, sem ampliar escopo:
 * - Jornada: titular atual (`currentTeacher`, fonte única), histórico de
 *   trocas definitivas, próxima aula e formatos de aula;
 * - núcleo de formação com os nomes da D-PD-25 e a etapa da MIL;
 * - Momento Atual registrado (sem registro, ausência);
 * - Núcleo Singular com "Responsável pelo acompanhamento" e, no Nível 3, um
 *   só titular (SIN-F; CT v1.6, regras de exibição);
 * - orientações pedagógicas aplicáveis à Jornada; publicar (ESC-37) só para
 *   destinos nos núcleos do coordenador (GOV-03);
 * - responsável da matrícula como "responsável financeiro (contratante)"
 *   (PDV-03), só no escopo do coordenador; o contato vem do Emusys;
 * - Evolução MISA (Iniciação Musical) e registros da Jornada, pelos mesmos
 *   componentes da C-08 e da vista anterior.
 * Situação institucional sem conteúdo restrito (DI-02). Nada é gravado aqui.
 */
import { useRouter, useSearchParams } from "next/navigation";
import {
  people,
  personById,
  momentLabels,
  journeyLabel,
  occurrences,
} from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { hrefFor } from "@/domain/navigation";
import { dateLabel } from "@/domain/selectors";
import { str, versions } from "@/domain/records";
import { applicableGuidance, guidanceLabel } from "@/domain/guidance";
import {
  currentTeacher,
  followUps,
  isTestRecord,
  lessonKinds,
  nextLesson,
  personKey,
  registeredMoment,
  shortDay,
  teacherHistory,
} from "@/domain/people";
import { NUCLEI } from "@/domain/encounter-flow";
import {
  COORDINATION_ACCOUNTS,
  DEMO_COORDINATION_ACCOUNT,
} from "@/data/coordination-accounts";
import {
  FINANCIAL_GUARDIAN,
  ROLE_TITULAR,
  formationNucleus,
  inCoordinationScope,
  singularRoles,
} from "@/domain/journey-view";
import type { Person } from "@/domain/models";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { JourneyHistory } from "@/components/organisms/journey-history";
import { institutionalReference } from "@/features/professor/journey";
import { MisaJourneySummary } from "./misa-reading";
import { Fold, Pill } from "./registry-ui";

const modalityIcon = (p: Person) =>
  /IM[123]/.test(p.nucleus)
    ? "child_care"
    : p.instrument === "Canto"
      ? "mic"
      : p.instrument === "Bateria"
        ? "graphic_eq"
        : /Piano|Teclado/.test(p.instrument)
          ? "piano"
          : "music_note";

/** Destinos de acompanhamento desta Jornada (os mesmos da vista anterior). */
const actions = [
  ["C-06", "Ciclos e orientações", "autorenew", "blue"],
  ["C-07", "Relatório", "description", "green"],
  ["C-08", "Mapa ou evolução", "insights", "yellow"],
  ["C-11", "Núcleo Singular", "diversity_3", "coral"],
  ["C-14", "Substituição ou transição", "swap_horiz", "blue"],
] as const;

/**
 * Núcleos de quem atua (demonstração, sem sessão): a Direção tem visão
 * consolidada (GOV-03); a Coordenação, os núcleos da conta de demonstração
 * em uso (`data/coordination-accounts.ts`, a mesma da fila da C-02). No
 * servidor, a atribuição vigente registrada (`nucleosVigentes`).
 */
export function useActingNuclei(): readonly string[] {
  const { direction } = useActingAuthor();
  if (direction) return NUCLEI;
  return (
    COORDINATION_ACCOUNTS.find((a) => a.id === DEMO_COORDINATION_ACCOUNT)
      ?.nuclei || []
  );
}

export function JourneyFullView({ personId }: { personId: string }) {
  const { state } = usePortal();
  const { direction } = useActingAuthor();
  const router = useRouter();
  const q = useSearchParams();
  const p = personById(personId) || people[0];
  const teacher = currentTeacher(state, p);
  const nucleus = formationNucleus(p.nucleus);
  const inScope = inCoordinationScope(useActingNuclei(), p.nucleus);
  const moment = registeredMoment(state, p.id);
  const history = teacherHistory(state, p);
  const open = followUps(state, p);
  const singular = state.professor.singular[p.id];
  const roles = singular?.active ? singularRoles(singular, teacher) : [];
  const guidance = applicableGuidance(state, p, occurrences);
  const reference = institutionalReference(p);
  const n = nextLesson(p.id);
  const kinds = lessonKinds(p.id);
  const test = isTestRecord(p);
  // Mesmo recorte da lista: registros de teste só com `?registros=teste`.
  const tests = q.get("registros") === "teste";
  const options = people.filter(
    (x) => x.id === p.id || (!x.other && (tests || test || !isTestRecord(x))),
  );
  const tone = journeyTone(p);
  const empty = "Sem aula prevista";
  const kpis = [
    {
      label: "Próxima aula",
      value: n ? `${shortDay(n.date)}, ${n.time}` : empty,
      note: kinds.length
        ? "Aula " + kinds.join(", ").toLowerCase()
        : "Agenda do Emusys",
      icon: "event",
      tone: "green",
      none: !n,
    },
    {
      label: "Momento Atual",
      value: moment ? "Registrado" : "Não registrado",
      note: "Registro do professor",
      icon: "music_note",
      tone: "blue",
      none: !moment,
    },
    {
      label: "Acompanhamentos",
      value: open.length ? `${open.length} em aberto` : "Nenhum em aberto",
      note: open.length
        ? open.map((x) => x.kind).join(" · ")
        : "Jornada em dia",
      icon: "flag",
      tone: open.length ? "coral" : "green",
      none: false,
    },
    {
      label: "Orientações",
      value: guidance.length
        ? `${guidance.length} ${guidance.length === 1 ? "aplicável" : "aplicáveis"}`
        : "Nenhuma específica",
      note: "Orientações pedagógicas",
      icon: "menu_book",
      tone: "yellow",
      none: !guidance.length,
    },
  ];
  return (
    <div className="lr-page lr-page--students lj-page ct-page ca-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero cd-hero lj-hero"
        title="Jornada completa"
        lead={`${p.name} · ${p.instrument} · ${nucleus.label}`}
      >
        <p className="cd-hero-tags">
          <span className={`ca-chip tone-${tone}`}>
            <Icon name={modalityIcon(p)} size={14} />
            {p.instrument}
          </span>
          <span className="ca-chip">
            {nucleus.nucleus ? "Núcleo " + nucleus.nucleus : nucleus.label}
          </span>
          {nucleus.stage && (
            <span className="ca-chip tone-yellow">Etapa {nucleus.stage}</span>
          )}
          <span className="ca-chip tone-green">{p.age} anos</span>
          {test && <span className="lr-tag lr-test">Registro de teste</span>}
        </p>
        <div className="tv-welcome-actions dv-hero-actions lj-hero-actions">
          <PortalLink
            screen="C-05"
            params={{ a: personKey(p), registros: tests ? "teste" : undefined }}
            className="tv-btn tv-btn-ghost"
          >
            <Icon name="arrow_back" size={18} />
            <span className="d-only">Voltar à lista de alunos</span>
            <span className="m-only">Alunos</span>
          </PortalLink>
          <div className="lj-select">
            <Pill
              label="Selecionar jornada"
              shown="Jornada"
              value={journeyLabel(p)}
              options={options.map((x) => journeyLabel(x))}
              onChange={(v) => {
                const target = options.find((x) => journeyLabel(x) === v);
                if (target)
                  router.push(
                    hrefFor("C-05", {
                      j: target.id,
                      acting: direction ? "direcao" : undefined,
                      registros: tests ? "teste" : undefined,
                    }),
                  );
              }}
            />
          </div>
        </div>
      </ScreenHero>

      <section
        className="dv-kpis ch-kpis lj-kpis"
        aria-label="Resumo da Jornada"
      >
        {kpis.map((k) => (
          <div key={k.label} className={`dv-kpi cd-kpi tone-${k.tone}`}>
            <span className="dv-kpi-icon" aria-hidden>
              <Icon name={k.icon} size={22} />
            </span>
            <span className={"dv-kpi-value" + (k.none ? " is-empty" : "")}>
              {k.value}
            </span>
            <span className="dv-kpi-label">{k.label}</span>
            <span className="dv-kpi-note">{k.note}</span>
          </div>
        ))}
      </section>

      <div className="lj-layout">
        <div className="lr-detail lj-main">
          <article
            className={`lr-card lr-journey ca-journey tone-${tone}`}
            data-journey={p.id}
          >
            <header className="ca-journey-top">
              <span className="lr-journey-icon" aria-hidden>
                <Icon name={modalityIcon(p)} size={24} />
              </span>
              <div className="ca-journey-title">
                <h2 className="lj-journey-title">{p.instrument}</h2>
                <p>{nucleus.label}</p>
              </div>
            </header>
            <div className="lj-facts">
              <p>
                <span className="lj-fact-icon" aria-hidden>
                  <Icon name="person" size={18} />
                </span>
                <span>
                  <small>{ROLE_TITULAR}:</small>{" "}
                  <strong>
                    {teacher || "Professor não informado nesta base"}
                  </strong>
                </span>
              </p>
              <p>
                <span className="lj-fact-icon" aria-hidden>
                  <Icon name="event" size={18} />
                </span>
                <span>
                  <small>Próxima aula:</small>{" "}
                  <strong>
                    {n ? `${shortDay(n.date)}, ${n.time}` : empty}
                  </strong>
                </span>
              </p>
              <p>
                <span className="lj-fact-icon" aria-hidden>
                  <Icon name="groups" size={18} />
                </span>
                <span>
                  <small>Formato:</small>{" "}
                  <strong>
                    {kinds.length
                      ? "Aula " + kinds.join(", ").toLowerCase()
                      : "Sem aulas previstas"}
                  </strong>
                </span>
              </p>
            </div>
            {history.map((t) => (
              <p className="lr-journey-history ca-history" key={t.id}>
                <Icon name="swap_horiz" size={15} />
                Professor anterior: {t.from || "não informado"} · troca
                definitiva em {dateLabel(t.start)}
              </p>
            ))}
            <div className="ca-journey-grid">
              <section className="ca-panel" aria-label="Momento Atual">
                <p className="ca-label">
                  <Icon name="music_note" size={16} />
                  Momento Atual
                </p>
                {moment ? (
                  <dl className="lr-moment">
                    {moment.values.map((v, i) => (
                      <div key={i}>
                        <dt>{momentLabels[i]}</dt>
                        <dd>
                          {!v
                            ? "Não registrado"
                            : /^\d{4}-\d{2}-\d{2}$/.test(v)
                              ? dateLabel(v)
                              : v}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="ca-empty">
                    <Icon name="hourglass_empty" size={20} />
                    <span>
                      <strong>Ainda não registrado</strong>O professor registra
                      o Momento Atual desta Jornada.
                    </span>
                  </p>
                )}
              </section>
              <section className="ca-panel" aria-label="Situação da Jornada">
                <p className="ca-label">
                  <Icon name="monitoring" size={16} />
                  Situação
                </p>
                {open.length ? (
                  <p className="lr-flag tone-secondary">
                    <Icon name="error" size={18} />
                    <span>
                      <strong>
                        {open.length}{" "}
                        {open.length === 1
                          ? "acompanhamento em aberto"
                          : "acompanhamentos em aberto"}{" "}
                        nesta Jornada
                      </strong>
                      <small>{open.map((x) => x.kind).join(" · ")}</small>
                    </span>
                  </p>
                ) : (
                  <p className="lr-flag tone-ok">
                    <Icon name="check_circle" size={18} />
                    Sem acompanhamentos em aberto nesta Jornada.
                  </p>
                )}
                {singular?.active && (
                  <p className="lr-flag tone-primary" data-singular={p.id}>
                    <Icon name="diversity_3" size={18} />
                    <span>
                      <strong>
                        Núcleo Singular: acompanhamento ativo nesta Jornada
                      </strong>
                      {singular.level && <small>{singular.level}</small>}
                      {roles.map((r) => (
                        <small key={r.label}>
                          {r.label}: {r.value}
                        </small>
                      ))}
                      {singular.review && (
                        <small>
                          Próxima revisão: {dateLabel(singular.review)}
                        </small>
                      )}
                    </span>
                  </p>
                )}
              </section>
            </div>
          </article>

          <Fold
            id="lj-guidance"
            title="Orientações pedagógicas"
            icon="menu_book"
            tone="tertiary"
            count={guidance.length}
            mobileOpen
          >
            {guidance.length ? (
              <ul className="lr-items">
                {guidance.map(([key, g]) => (
                  <li key={key}>
                    <div>
                      <small className="lr-kicker">{guidanceLabel(g)}</small>
                      <strong>{g.title || guidanceLabel(g)}</strong>
                      <p className="lj-text">{g.text}</p>
                      <small>
                        {g.author || "Autoria não informada"} · {g.date} ·
                        versão {g.version}
                      </small>
                      {versions(g.previous).length > 0 && (
                        <div className="lk-versions">
                          <details>
                            <summary>Histórico desta orientação</summary>
                            {versions(g.previous).map((v, i) => (
                              <p key={i} className="lj-text">
                                Versão {str(v.version)} · {str(v.author)} ·{" "}
                                {str(v.date)} — {str(v.text)}
                              </p>
                            ))}
                          </details>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ca-empty">
                <Icon name="menu_book" size={20} />
                <span>
                  <strong>Sem orientação específica</strong>
                  Nenhuma orientação pedagógica aplicada a esta Jornada.
                </span>
              </p>
            )}
            <p className="lj-reference">
              <Icon name="info" size={18} />
              <span>
                <strong>
                  Referência institucional ·{" "}
                  {reference.im ? "MISA" : reference.nucleus}
                </strong>{" "}
                {reference.text}
              </span>
            </p>
            {inScope && (
              <PortalLink
                screen="C-06"
                params={{ j: p.id }}
                className="lr-link lj-publish"
              >
                <Icon name="edit_note" size={18} />
                Publicar orientação (Ciclos e orientações)
              </PortalLink>
            )}
          </Fold>

          {nucleus.stage && (
            <div className="lj-embed tone-yellow">
              <MisaJourneySummary personId={p.id} />
            </div>
          )}
          <div className="lj-embed tone-blue">
            <JourneyHistory personId={p.id} coordination />
          </div>
        </div>

        <aside className="lj-side" aria-label="Contexto da Jornada">
          <section
            className="lr-card lr-profile lr-person lj-person"
            aria-label={"Aluno: " + p.name}
          >
            <div className="lj-person-id">
              <span className={`lr-avatar lj-avatar tone-${tone}`} aria-hidden>
                {initials(p.name)}
              </span>
              <div>
                <h2 className="lr-profile-name">{p.name}</h2>
                <p>
                  {p.age} anos ·{" "}
                  {nucleus.nucleus
                    ? "Núcleo " + nucleus.nucleus
                    : nucleus.label}
                </p>
              </div>
            </div>
            <p className="lj-admin">
              <Icon name="sync_alt" size={18} />
              <span>
                <strong>Dados administrativos</strong>
                Cadastro, matrícula, modalidade e agenda vêm do Emusys. Nesta
                demonstração, a integração não está conectada; o Portal não
                altera esses dados.
              </span>
            </p>
          </section>

          <section className="lr-card lj-follow" aria-labelledby="lj-actions">
            <div className="lr-fold-head">
              <span className="lr-fold-icon tone-primary" aria-hidden>
                <Icon name="route" size={20} />
              </span>
              <h2 id="lj-actions">Acompanhar esta Jornada</h2>
            </div>
            <nav
              className="lj-actions"
              aria-label="Acompanhamento desta jornada"
            >
              {actions.map(([s, label, icon, t]) => (
                <PortalLink
                  key={s}
                  screen={s}
                  params={{ j: p.id }}
                  className={`lj-action tone-${t}`}
                >
                  <span className="lj-action-icon" aria-hidden>
                    <Icon name={icon} size={18} />
                  </span>
                  <span>{label}</span>
                  <Icon name="chevron_right" size={18} />
                </PortalLink>
              ))}
            </nav>
          </section>

          {open.length > 0 && (
            <section className="lr-card lr-fold" aria-labelledby="lj-open">
              <div className="lr-fold-head">
                <span className="lr-fold-icon tone-secondary" aria-hidden>
                  <Icon name="assignment_turned_in" size={20} />
                </span>
                <h2 id="lj-open">Acompanhamentos em aberto</h2>
                <span className="lr-count">{open.length}</span>
              </div>
              <ul className="lr-items">
                {open.map((x) => (
                  <li key={x.id}>
                    <div>
                      <small className="lr-kicker">{x.kind}</small>
                      <strong>{x.status}</strong>
                      {x.when && <small>Prazo: {dateLabel(x.when)}</small>}
                    </div>
                    <PortalLink
                      screen={x.screen}
                      params={x.params}
                      className="lr-link"
                    >
                      {x.action}
                    </PortalLink>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {inScope && (
            <section
              className="lr-card lr-fold"
              aria-labelledby="lj-guardian"
              data-guardian={p.id}
            >
              <div className="lr-fold-head">
                <span className="lr-fold-icon tone-green" aria-hidden>
                  <Icon name="contact_phone" size={20} />
                </span>
                <h2 id="lj-guardian">{FINANCIAL_GUARDIAN}</h2>
              </div>
              <p className="lj-reference">
                <Icon name="cloud_sync" size={18} />
                <span>
                  Contato do responsável da matrícula no Emusys. Nesta
                  demonstração, a integração não está conectada e nenhum contato
                  é exibido.
                </span>
              </p>
            </section>
          )}

          <div className="lr-emusys ca-note lj-note">
            <span className="ca-note-icon" aria-hidden>
              <Icon name="verified_user" size={18} />
            </span>
            <p>
              <strong>Divergência de turma ou cadastro?</strong>
              Os dados administrativos vêm do Emusys; a divergência segue o
              fluxo de inconsistências.
            </p>
            <PortalLink screen="C-10" className="lr-link">
              Consultar inconsistências
              <Icon name="chevron_right" size={16} />
            </PortalLink>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** Cor da Jornada pelo núcleo (só aparência; a mesma da lista de alunos). */
const journeyTone = (p: Person) =>
  /IM[123]/.test(p.nucleus)
    ? "yellow"
    : /Base/.test(p.nucleus)
      ? "green"
      : /Kids/i.test(p.nucleus)
        ? "coral"
        : "blue";
