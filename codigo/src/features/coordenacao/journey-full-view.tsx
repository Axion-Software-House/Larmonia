"use client";
/**
 * C-05 · Jornada completa (VT-14, D-PD-07), ligada ao servidor
 * (`GET /api/coordenacao/jornadas/{id}/`, `/momento-atual/`, `/singular/`,
 * `/orientacoes/`, `/apoio/`).
 *
 * Situação institucional sem conteúdo restrito (DI-02). Nada é gravado aqui.
 */
import { useRouter } from "next/navigation";
import { momentLabels } from "@/data/catalog";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { hrefFor } from "@/domain/navigation";
import { dateLabel } from "@/domain/selectors";
import { guidanceLabel } from "@/domain/guidance";
import { shortDay } from "@/domain/people";
import {
  FINANCIAL_GUARDIAN,
  ROLE_TITULAR,
  formationNucleus,
  inCoordinationScope,
  singularRoles,
} from "@/domain/journey-view";
import type { Person } from "@/domain/models";
import {
  useAtuacao,
  useFilaCoordenacao,
  useJornadaDetalheCoordenacao,
  useJornadasCoordenacao,
  useMomentoDaJornada,
  useOrientacoesCoordenacao,
  useSingularDetalheCoordenacao,
} from "./servidor";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { JourneyHistory } from "@/components/organisms/journey-history";
import { institutionalReference } from "@/features/professor/journey";
import { MisaJourneySummary } from "./misa-reading";
import { Fold, Pill } from "./registry-ui";

const modalityIcon = (nucleoNome: string, instrumento: string) =>
  /IM[123]|KIDS/i.test(nucleoNome)
    ? "child_care"
    : instrumento === "Canto"
      ? "mic"
      : instrumento === "Bateria"
        ? "graphic_eq"
        : /Piano|Teclado/.test(instrumento)
          ? "piano"
          : "music_note";

const journeyTone = (nucleoNome: string) =>
  /IM[123]/i.test(nucleoNome)
    ? "yellow"
    : /Base/i.test(nucleoNome)
      ? "green"
      : /Kids/i.test(nucleoNome)
        ? "coral"
        : "blue";

const actions = [
  ["C-06", "Ciclos e orientações", "autorenew", "blue"],
  ["C-07", "Relatório", "description", "green"],
  ["C-08", "Mapa ou evolução", "insights", "yellow"],
  ["C-11", "Núcleo Singular", "diversity_3", "coral"],
  ["C-14", "Substituição ou transição", "swap_horiz", "blue"],
] as const;

export function JourneyFullView({ personId }: { personId: string }) {
  const detalheLeitura = useJornadaDetalheCoordenacao(personId);
  const jornadasLista = useJornadasCoordenacao();
  const momentoLeitura = useMomentoDaJornada(personId);
  const singularLeitura = useSingularDetalheCoordenacao(personId);
  const orientLeitura = useOrientacoesCoordenacao();
  const apoioLeitura = useFilaCoordenacao();
  const { direction } = useActingAuthor();
  const { direcao, nucleosVigentes } = useAtuacao();
  const router = useRouter();

  const detalhe = detalheLeitura.dados;
  if (!detalhe || detalheLeitura.erro) {
    return (
      <div className="lr-page lr-page--students lj-page ct-page ca-page dv ch">
        <p className="lr-empty">Jornada não encontrada.</p>
      </div>
    );
  }

  const j = detalhe.jornada;
  const teacher = detalhe.titular?.nome || "";
  const nucleusInput =
    j.etapa && !j.nucleoNome.includes(j.etapa)
      ? `${j.nucleoNome} · ${j.etapa}`
      : j.nucleoNome;
  const nucleus = formationNucleus(nucleusInput);
  const inScope =
    direcao ||
    nucleosVigentes.includes(j.nucleoId) ||
    inCoordinationScope(nucleosVigentes, nucleusInput);
  const moment = momentoLeitura.momento;
  const singular = singularLeitura.dados;
  const verAtiva = singular?.historico[0];
  const roles =
    singular?.situacao === "Em acompanhamento" && verAtiva
      ? singularRoles(
          {
            level: verAtiva.nivel,
            responsible: verAtiva.responsavel,
            specialist: verAtiva.especialista,
          },
          teacher,
        )
      : [];

  const titulares = detalhe.historicoTitularidade.filter(
    (pt) => pt.tipo === "titular",
  );
  const swapHistory = titulares.slice(1).map((pt, idx) => ({
    id: pt.id,
    from: titulares[idx]?.profissionalNome || "não informado",
    start: pt.inicio,
  }));

  const apoiosAbertos = (apoioLeitura.dados ?? []).filter(
    (a) =>
      a.jornadaId === j.id &&
      !["Concluído", "Cancelado"].includes(a.situacao),
  );
  const openItems: {
    id: string;
    kind: string;
    status: string;
    when?: string;
    screen: string;
    params: Record<string, string>;
    action: string;
  }[] = apoiosAbertos.map((a) => ({
    id: a.id,
    kind: a.assunto,
    status: a.situacao,
    when: a.prazo || undefined,
    screen: "C-03",
    params: { j: j.id, s: a.id },
    action: "Abrir apoio",
  }));
  if (
    ["Enviado", "Em análise", "Devolvido para ajuste"].includes(
      detalhe.acompanhamentos.relatorioSituacao,
    )
  ) {
    openItems.push({
      id: "rel-" + j.id,
      kind: "Relatório semestral",
      status: detalhe.acompanhamentos.relatorioSituacao,
      screen: "C-07",
      params: { j: j.id },
      action: "Revisar relatório",
    });
  }

  const guidance = (orientLeitura.dados ?? []).filter(
    (g) =>
      (!g.nucleoNome || g.nucleoNome === j.nucleoNome) &&
      (!g.etapa || g.etapa === j.etapa) &&
      (!g.jornadaId || g.jornadaId === j.id),
  );

  const reference = institutionalReference({
    id: j.id,
    name: j.pessoaNome,
    instrument: j.descricao,
    nucleus: nucleusInput,
    age: 0,
    teacher,
  } as Person);

  const n = detalhe.proximasAulas[0];
  const kinds = detalhe.formatosAula;
  const options = jornadasLista.dados?.jornadas ?? [];
  const labelOf = (x: { id: string; pessoaNome: string; descricao: string }) =>
    `${x.pessoaNome} · ${x.descricao}`;
  const tone = journeyTone(nucleusInput);
  const empty = "Sem aula prevista";

  const kpis = [
    {
      label: "Próxima aula",
      value: n ? `${shortDay(n.data)}, ${n.horaInicio}` : empty,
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
      value: openItems.length
        ? `${openItems.length} em aberto`
        : "Nenhum em aberto",
      note: openItems.length
        ? openItems.map((x) => x.kind).join(" · ")
        : "Jornada em dia",
      icon: "flag",
      tone: openItems.length ? "coral" : "green",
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
        lead={`${j.pessoaNome} · ${j.descricao} · ${nucleus.label}`}
      >
        <p className="cd-hero-tags">
          <span className={`ca-chip tone-${tone}`}>
            <Icon name={modalityIcon(j.nucleoNome, j.descricao)} size={14} />
            {j.descricao}
          </span>
          <span className="ca-chip">
            {nucleus.nucleus ? "Núcleo " + nucleus.nucleus : nucleus.label}
          </span>
          {(nucleus.stage || j.etapa) && (
            <span className="ca-chip tone-yellow">
              Etapa {nucleus.stage || j.etapa}
            </span>
          )}
        </p>
        <div className="tv-welcome-actions dv-hero-actions lj-hero-actions">
          <PortalLink
            screen="C-05"
            params={{ a: j.pessoaId }}
            className="tv-btn tv-btn-ghost"
          >
            <Icon name="arrow_back" size={18} />
            <span className="d-only">Voltar à lista de alunos</span>
            <span className="m-only">Alunos</span>
          </PortalLink>
          {options.length > 0 && (
            <div className="lj-select">
              <Pill
                label="Selecionar jornada"
                shown="Jornada"
                value={labelOf(j)}
                options={options.map(labelOf)}
                onChange={(val) => {
                  const target = options.find((x) => labelOf(x) === val);
                  if (target)
                    router.push(
                      hrefFor("C-05", {
                        j: target.id,
                        acting: direction ? "direcao" : undefined,
                      }),
                    );
                }}
              />
            </div>
          )}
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
            data-journey={j.id}
          >
            <header className="ca-journey-top">
              <span className="lr-journey-icon" aria-hidden>
                <Icon name={modalityIcon(j.nucleoNome, j.descricao)} size={24} />
              </span>
              <div className="ca-journey-title">
                <h2 className="lj-journey-title">{j.descricao}</h2>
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
                    {n ? `${shortDay(n.data)}, ${n.horaInicio}` : empty}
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
            {swapHistory.map((t) => (
              <p className="lr-journey-history ca-history" key={t.id}>
                <Icon name="swap_horiz" size={15} />
                Professor anterior: {t.from} · troca definitiva em{" "}
                {dateLabel(t.start)}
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
                    {moment.values.map((v: string, i: number) => (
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
                {openItems.length ? (
                  <p className="lr-flag tone-secondary">
                    <Icon name="error" size={18} />
                    <span>
                      <strong>
                        {openItems.length}{" "}
                        {openItems.length === 1
                          ? "acompanhamento em aberto"
                          : "acompanhamentos em aberto"}{" "}
                        nesta Jornada
                      </strong>
                      <small>{openItems.map((x) => x.kind).join(" · ")}</small>
                    </span>
                  </p>
                ) : (
                  <p className="lr-flag tone-ok">
                    <Icon name="check_circle" size={18} />
                    Sem acompanhamentos em aberto nesta Jornada.
                  </p>
                )}
                {singular?.situacao === "Em acompanhamento" && (
                  <p className="lr-flag tone-primary" data-singular={j.id}>
                    <Icon name="diversity_3" size={18} />
                    <span>
                      <strong>
                        Núcleo Singular: acompanhamento ativo nesta Jornada
                      </strong>
                      {verAtiva?.nivel && <small>{verAtiva.nivel}</small>}
                      {roles.map((r) => (
                        <small key={r.label}>
                          {r.label}: {r.value}
                        </small>
                      ))}
                      {verAtiva?.revisao && (
                        <small>
                          Próxima revisão: {dateLabel(verAtiva.revisao)}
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
                {guidance.map((g) => (
                  <li key={g.id}>
                    <div>
                      <small className="lr-kicker">
                        {guidanceLabel({
                          nucleus: g.nucleoNome,
                          stage: g.etapa,
                          person: g.jornadaId,
                        })}
                      </small>
                      <strong>{g.titulo || "Orientação pedagógica"}</strong>
                      <p className="lj-text">{g.texto}</p>
                      <small>
                        {g.autorNome || "Autoria não informada"} ·{" "}
                        {dateLabel(g.registradoEm.slice(0, 10))}
                      </small>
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
                params={{ j: j.id }}
                className="lr-link lj-publish"
              >
                <Icon name="edit_note" size={18} />
                Publicar orientação (Ciclos e orientações)
              </PortalLink>
            )}
          </Fold>

          {(nucleus.stage || j.etapa) && (
            <div className="lj-embed tone-yellow">
              <MisaJourneySummary personId={j.id} />
            </div>
          )}
          <div className="lj-embed tone-blue">
            <JourneyHistory personId={j.id} coordination />
          </div>
        </div>

        <aside className="lj-side" aria-label="Contexto da Jornada">
          <section
            className="lr-card lr-profile lr-person lj-person"
            aria-label={"Aluno: " + j.pessoaNome}
          >
            <div className="lj-person-id">
              <span className={`lr-avatar lj-avatar tone-${tone}`} aria-hidden>
                {initials(j.pessoaNome)}
              </span>
              <div>
                <h2 className="lr-profile-name">{j.pessoaNome}</h2>
                <p>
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
                Cadastro, matrícula, modalidade e agenda vêm do Emusys; o Portal
                não altera esses dados.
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
                  params={{ j: j.id }}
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

          {openItems.length > 0 && (
            <section className="lr-card lr-fold" aria-labelledby="lj-open">
              <div className="lr-fold-head">
                <span className="lr-fold-icon tone-secondary" aria-hidden>
                  <Icon name="assignment_turned_in" size={20} />
                </span>
                <h2 id="lj-open">Acompanhamentos em aberto</h2>
                <span className="lr-count">{openItems.length}</span>
              </div>
              <ul className="lr-items">
                {openItems.map((x) => (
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
              data-guardian={j.id}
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
                  Contato do responsável da matrícula no Emusys; exibido quando a
                  integração estiver conectada.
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
