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
  ["C-06", "Ciclos e orientações", "autorenew"],
  ["C-07", "Relatório", "description"],
  ["C-08", "Mapa ou evolução", "insights"],
  ["C-11", "Núcleo Singular", "diversity_3"],
  ["C-14", "Substituição ou transição", "swap_horiz"],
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
  return (
    <div className="lr-page lr-page--students lj-page">
      <header className="lr-hero">
        <div>
          <PortalLink
            screen="C-05"
            params={{
              a: personKey(p),
              registros: tests ? "teste" : undefined,
            }}
            className="lr-link lj-back"
          >
            <Icon name="arrow_back" size={18} />
            Voltar à lista de alunos
          </PortalLink>
          <p className="lr-eyebrow d-only">Rotina pedagógica · Alunos</p>
          <h1 id="page-title" tabIndex={-1}>
            Jornada completa
          </h1>
          <p className="lr-lead">
            {p.name} · {p.instrument} · {nucleus.label}
          </p>
        </div>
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
      </header>

      <div className="lj-layout">
        <div className="lr-detail">
          <section
            className="lr-card lr-profile lr-person"
            aria-label={"Aluno: " + p.name}
          >
            <div className="lr-profile-id">
              <span className="lr-avatar lr-avatar--lg" aria-hidden>
                {initials(p.name)}
              </span>
              <div>
                <h2 className="lr-profile-name">
                  {p.name}
                  {test && (
                    <span className="lr-tag lr-test">Registro de teste</span>
                  )}
                </h2>
                <p className="lr-chips">
                  <span className="lr-tag tone-primary">
                    <Icon name={modalityIcon(p)} size={14} />
                    {p.instrument}
                  </span>
                  <span className="lr-tag">
                    {nucleus.nucleus
                      ? "Núcleo " + nucleus.nucleus
                      : nucleus.label}
                  </span>
                  {nucleus.stage && (
                    <span className="lr-tag">Etapa {nucleus.stage}</span>
                  )}
                  <span className="lr-tag tone-neutral">{p.age} anos</span>
                </p>
              </div>
            </div>
            <div className="lr-admin">
              <Icon name="sync_alt" size={18} />
              <p>
                <strong>Dados administrativos</strong>
                Cadastro, matrícula, modalidade e agenda vêm do Emusys. Nesta
                demonstração, a integração não está conectada; o Portal não
                altera esses dados.
              </p>
            </div>
          </section>

          <article className="lr-card lr-journey" data-journey={p.id}>
            <header className="lr-journey-head">
              <span className="lr-journey-icon" aria-hidden>
                <Icon name={modalityIcon(p)} size={22} />
              </span>
              <div>
                <h2 className="lj-journey-title">
                  {p.instrument}
                  {kinds.length > 0 && (
                    <span className="d-only">
                      {" "}
                      · Aula {kinds.join(", ").toLowerCase()}
                    </span>
                  )}
                </h2>
                <p>{nucleus.label}</p>
              </div>
              <p className="lr-journey-meta">
                <span>
                  <Icon name="person" size={16} />
                  {ROLE_TITULAR}:{" "}
                  {teacher || "Professor não informado nesta base"}
                </span>
                {n && (
                  <span>
                    <Icon name="schedule" size={16} />
                    {shortDay(n.date)}, {n.time}
                  </span>
                )}
              </p>
              {history.map((t) => (
                <p className="lr-journey-history" key={t.id}>
                  <Icon name="swap_horiz" size={15} />
                  Professor anterior: {t.from || "não informado"} · troca
                  definitiva em {dateLabel(t.start)}
                </p>
              ))}
            </header>
            <div className="lr-journey-body">
              <h3 className="lr-detail-label">Momento Atual</h3>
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
                <p className="lr-moment-empty">
                  Momento Atual ainda não registrado nesta Jornada.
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
                <p className="lr-flag tone-neutral">
                  <Icon name="check_circle" size={18} />
                  Sem acompanhamentos em aberto nesta Jornada.
                </p>
              )}
            </div>
          </article>

          <Fold
            id="lj-guidance"
            title="Orientações pedagógicas"
            icon="menu_book"
            tone="primary"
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
              <p className="lr-moment-empty">
                Sem orientação específica para esta Jornada.
              </p>
            )}
            <p className="lr-note">
              <Icon name="info" size={16} />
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
                className="lr-btn-soft lj-publish"
              >
                <Icon name="edit_note" size={18} />
                Publicar orientação (Ciclos e orientações)
              </PortalLink>
            )}
          </Fold>

          {nucleus.stage && (
            <div className="lj-embed">
              <MisaJourneySummary personId={p.id} />
            </div>
          )}
          <div className="lj-embed">
            <JourneyHistory personId={p.id} coordination />
          </div>
        </div>

        <aside className="lj-side" aria-label="Contexto da Jornada">
          <section className="lr-card" aria-labelledby="lj-actions">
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
              {actions.map(([s, label, icon]) => (
                <PortalLink
                  key={s}
                  screen={s}
                  params={{ j: p.id }}
                  className="lr-btn-soft"
                >
                  <Icon name={icon} size={18} />
                  {label}
                </PortalLink>
              ))}
            </nav>
          </section>

          {open.length > 0 && (
            <section className="lr-card" aria-labelledby="lj-open">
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
              className="lr-card"
              aria-labelledby="lj-guardian"
              data-guardian={p.id}
            >
              <div className="lr-fold-head">
                <span className="lr-fold-icon" aria-hidden>
                  <Icon name="contact_phone" size={20} />
                </span>
                <h2 id="lj-guardian">{FINANCIAL_GUARDIAN}</h2>
              </div>
              <p className="lr-note">
                <Icon name="cloud_sync" size={16} />
                <span>
                  Contato do responsável da matrícula no Emusys. Nesta
                  demonstração, a integração não está conectada e nenhum contato
                  é exibido.
                </span>
              </p>
            </section>
          )}

          <p className="lr-emusys">
            <Icon name="verified_user" size={18} />
            <span>
              Identificou divergência de turma ou cadastro? Os dados
              administrativos vêm do Emusys; a divergência segue o fluxo de
              inconsistências.
            </span>
            <PortalLink screen="C-10" className="lr-link">
              Consultar inconsistências
              <Icon name="chevron_right" size={16} />
            </PortalLink>
          </p>
        </aside>
      </div>
    </div>
  );
}
