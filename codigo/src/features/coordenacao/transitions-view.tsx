"use client";
/**
 * C-14 · Trocas e Substituições no padrão leve (10/12/2026), irmã da C-07 à
 * C-13: painel com a logo, quatro números, gráficos, transições em linhas de
 * passagem (quem entrega → quem recebe), a transição aberta em modo de
 * leitura e o registro de nova transição num modal sempre montado, aberto
 * pela URL. Estilos em `sw-coordenacao-trocas.css`. Organiza as mudanças de responsabilidade das Jornadas: substituição
 * temporária (não transfere a titularidade e expira no término) e troca
 * definitiva (transfere a titularidade a partir da data efetiva). O acesso
 * extraordinário é competência da Direção (D-03): a C-14 só consulta.
 *
 * Fonte e formulário: `coordination.transitions`, gravados pelo formulário
 * `transition:<jornada>` (mesma estrutura, campos aditivos `reason`, `author`
 * e `pending`). A titularidade é lida da regra única `currentTeacher`.
 */
import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { people, personById, journeyLabel, occurrences } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import {
  list,
  obj,
  str,
  strings,
  stamp,
  today,
  uid,
  type RecordData,
} from "@/domain/records";
import {
  currentTeacher,
  isTestRecord,
  registeredMoment,
  teacherHistory,
} from "@/domain/people";
import {
  DEFINITIVE,
  KINDS,
  STATUSES,
  SUBSTITUTION,
  allTransitions,
  kindLabel,
  knownTeachers,
  otherJourneys,
  overlapping,
  pendingFor,
  statusOf,
  transitionsOfJourney,
  type PendingItem,
} from "@/domain/transitions";
import { data } from "@/features/institutional/shared";
import { concessionPhase } from "@/domain/institutional-overview";
import { RecordForm, type Values } from "@/components/organisms/record-form";
import type { Person, PortalState } from "@/domain/models";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { Modal } from "@/components/organisms/modal";
import { initials } from "@/components/atoms/initials";
import {
  DonutChart,
  StageBars,
  type StageStep,
} from "@/components/organisms/charts";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { hrefFor } from "@/domain/navigation";
import { momentLabels } from "@/data/catalog";
import { AdjustPills, Pages, Pill } from "./registry-ui";

const OTHER = "Outro professor (informar o nome)";
const initial = {
  query: "",
  kind: "Todos",
  status: "Todas",
  teacher: "Todos",
  page: 1,
};
/** Cor, ícone e explicação de cada situação da transição. */
const STATUS_LOOK: Record<string, { tone: Tone; icon: string; hint: string }> =
  {
    "Em vigor": {
      tone: "blue",
      icon: "sync",
      hint: "Substituto conduzindo as aulas do período",
    },
    Programada: {
      tone: "yellow",
      icon: "event_upcoming",
      hint: "Começa numa data futura",
    },
    Efetivada: {
      tone: "green",
      icon: "task_alt",
      hint: "Titularidade transferida",
    },
    Encerrada: {
      tone: "neutral",
      icon: "event_busy",
      hint: "Período de substituição concluído",
    },
  };
const look = (s: string) =>
  STATUS_LOOK[s] || { tone: "neutral" as Tone, icon: "help", hint: "" };
const kindTag = (k: string) =>
  k === DEFINITIVE ? "is-definitive" : "is-temporary";
const d = (x: string) => (x ? dateLabel(x) : "");
const period = (t: RecordData) =>
  str(t.type) === DEFINITIVE
    ? "A partir de " + d(str(t.start))
    : d(str(t.start)) + " a " + d(str(t.end));
const pl = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export function TransitionsView() {
  const { state } = usePortal();
  const q = useSearchParams();
  const router = useRouter();
  const { direction } = useActingAuthor();
  const draft = useDraft("c14-transitions", initial);
  const v = { ...initial, ...draft.value };
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const tests = q.get("registros") === "teste";
  const visible = (p?: Person) => !!p && (tests || !isTestRecord(p));
  const all = allTransitions(state).filter((t) =>
    visible(personById(str(t.pid))),
  );
  const picked = all.find((t) => str(t.id) === (q.get("t") || ""));
  const journey = personById(q.get("j") || "");
  const composing = !picked && (!!journey || q.get("novo") === "1");
  const query = searchText(v.query);
  const teachers = [
    ...new Set(
      all.flatMap((t) => [str(t.teacher), str(t.previous)]).filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const filtered = all.filter((t) => {
    const p = personById(str(t.pid))!;
    return (
      searchText(
        [
          p.name,
          p.instrument,
          str(t.teacher),
          str(t.previous),
          str(t.note),
        ].join(" "),
      ).includes(query) &&
      (v.teacher === "Todos" ||
        str(t.teacher) === v.teacher ||
        str(t.previous) === v.teacher) &&
      (v.status === "Todas" || statusOf(t) === v.status)
    );
  });
  const rows = filtered
    .filter((t) => v.kind === "Todos" || str(t.type) === v.kind)
    .sort(
      (a, b) =>
        ["Em vigor", "Programada", "Efetivada", "Encerrada"].indexOf(
          statusOf(a),
        ) -
          ["Em vigor", "Programada", "Efetivada", "Encerrada"].indexOf(
            statusOf(b),
          ) || str(b.start).localeCompare(str(a.start)),
    );
  const slice = pageSlice(rows, v.page, 20);
  const count = (f: (t: RecordData) => boolean) => all.filter(f).length;
  const idx = picked ? rows.findIndex((x) => x.id === picked.id) : -1;
  const back = () =>
    router.push(
      hrefFor("C-14", {
        ...(tests ? { registros: "teste" } : {}),
        acting: direction ? "direcao" : undefined,
      }),
    );
  const kpis: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Registradas",
      value: all.length,
      note: "Trocas e substituições da Coordenação",
      icon: "swap_horiz",
      tone: "blue",
    },
    {
      label: "Substituições em vigor",
      value: count((t) => statusOf(t) === "Em vigor"),
      note: "Titular mantido, substituto nas aulas",
      icon: "sync",
      tone: "coral",
    },
    {
      label: "Trocas definitivas",
      value: count((t) => str(t.type) === DEFINITIVE),
      note: "Titularidade transferida ou a transferir",
      icon: "sync_alt",
      tone: "green",
    },
    {
      label: "Programadas",
      value: count((t) => statusOf(t) === "Programada"),
      note: "Começam numa data futura",
      icon: "event_upcoming",
      tone: "yellow",
    },
  ];
  const steps: StageStep[] = STATUSES.map((st) => ({
    key: st,
    label: st,
    hint: look(st).hint,
    value: count((t) => statusOf(t) === st),
    tone: look(st).tone,
    icon: look(st).icon,
  }));
  const kindData = KINDS.map((k, n) => ({
    key: k,
    label: kindLabel(k),
    value: count((t) => str(t.type) === k),
    tone: (n === 0 ? "blue" : "green") as Tone,
  })).filter((x) => x.value > 0);
  return (
    <div className="lr-page lk-page ct-page ca-page cr-page lw-page sw-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Trocas e Substituições"
        lead="Organize transições entre professores e preserve a integridade pedagógica e o histórico das Jornadas Musicais."
      >
        <p className="dv-hero-period">
          <Icon name="swap_horiz" size={16} />
          <span>
            {pl(all.length, "transição registrada", "transições registradas")}
          </span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <PortalLink
            screen="C-14"
            params={{ ...(journey ? { j: journey.id } : {}), novo: "1" }}
            className="tv-btn tv-btn-primary"
          >
            <Icon name="add_circle" size={18} />
            <span>Nova transição</span>
          </PortalLink>
        </div>
      </ScreenHero>

      <Modal
        open={composing}
        onClose={back}
        icon="swap_horiz"
        eyebrow="Trocas e Substituições"
        title={
          journey
            ? "Nova transição · " + journeyLabel(journey)
            : "Nova transição"
        }
        lead="A operação atinge só a Jornada escolhida. Outras modalidades da mesma pessoa continuam com seus próprios professores."
        closeLabel="Fechar nova transição"
        className="sw-modal"
      >
        <label className="field sw-pick">
          <span>Jornada da nova transição</span>
          <select
            aria-label="Selecionar Jornada"
            value={journey?.id || ""}
            onChange={(e) =>
              e.target.value &&
              router.push(
                hrefFor("C-14", {
                  j: e.target.value,
                  novo: "1",
                  acting: direction ? "direcao" : undefined,
                }),
              )
            }
          >
            <option value="">Escolha a Jornada (pessoa · modalidade)</option>
            {people
              .filter((p) => visible(p))
              .sort(
                (a, b) =>
                  a.name.localeCompare(b.name, "pt-BR") ||
                  a.instrument.localeCompare(b.instrument, "pt-BR"),
              )
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {journeyLabel(p)} · {p.nucleus} · titular:{" "}
                  {currentTeacher(state, p)}
                </option>
              ))}
          </select>
        </label>
        {journey && !picked && <Composer key={journey.id} p={journey} />}
      </Modal>

      {picked ? (
        <TransitionDetail
          key={str(picked.id)}
          t={picked}
          nav={
            <ReaderNav
              tests={tests}
              prev={idx > 0 ? rows[idx - 1] : undefined}
              next={idx >= 0 ? rows[idx + 1] : undefined}
            />
          }
        />
      ) : (
        <>
          <section
            className="dv-kpis ch-kpis ct-kpis sw-kpis"
            aria-label="Resumo das transições"
          >
            {kpis.map((k) => (
              <div key={k.label} className={`dv-kpi tone-${k.tone}`}>
                <span className="dv-kpi-icon" aria-hidden>
                  <Icon name={k.icon} size={22} />
                </span>
                <span className="dv-kpi-value">{k.value}</span>
                <span className="dv-kpi-label">{k.label}</span>
                <span className="dv-kpi-note">{k.note}</span>
              </div>
            ))}
          </section>

          <p className="cr-note sw-principle">
            <span className="cr-note-icon" aria-hidden>
              <Icon name="info" size={18} />
            </span>
            <span>
              <strong>Três operações diferentes:</strong> a substituição
              temporária dá acesso às aulas do período e não transfere a
              titularidade; a troca definitiva transfere a titularidade a partir
              da data efetiva; o acesso extraordinário é concedido pela Direção
              e não transfere nada. Nenhuma operação apaga registros ou altera a
              autoria.
            </span>
          </p>

          {all.length > 0 && (
            <section className="dv-section" aria-labelledby="sw-charts">
              <SectionHead
                id="sw-charts"
                icon="insights"
                tone="blue"
                title="Como estão as transições"
              />
              <div className="ch-panels sw-panels">
                <ChartCard
                  id="sw-ch-status"
                  tone="blue"
                  title="Transições por situação"
                  sub={pl(all.length, "transição", "transições")}
                >
                  <StageBars
                    caption="Transições por situação"
                    steps={steps}
                    renderIcon={(name) => <Icon name={name} size={18} />}
                  />
                </ChartCard>
                <ChartCard
                  id="sw-ch-kinds"
                  tone="green"
                  title="Transições por tipo"
                  sub="Substituições temporárias e trocas definitivas"
                >
                  <DonutChart
                    caption="Transições por tipo"
                    data={kindData}
                    centerLabel={all.length === 1 ? "transição" : "transições"}
                  />
                </ChartCard>
              </div>
            </section>
          )}

          <section
            className="dv-section sw-queue"
            aria-labelledby="lw-queue-title"
          >
            <SectionHead
              id="lw-queue-title"
              icon="swap_horiz"
              tone="coral"
              title="Transições registradas"
              count={slice.total}
            />
            <div
              className="lr-filters ct-adjust-host cr-toolbar"
              role="search"
              aria-label="Filtros das transições"
            >
              <label className="lq-search lr-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Buscar professor, aluno ou orientação"
                  placeholder="Buscar professor, aluno ou orientação..."
                  value={v.query}
                  onChange={(e) => set({ query: e.target.value })}
                />
              </label>
              <AdjustPills id="lw-adjust">
                <Pill
                  label="Tipo"
                  value={v.kind}
                  options={["Todos", ...KINDS]}
                  onChange={(x) => set({ kind: x })}
                />
                <Pill
                  label="Situação"
                  value={v.status}
                  options={["Todas", ...STATUSES]}
                  onChange={(x) => set({ status: x })}
                />
                <Pill
                  label="Docente"
                  value={v.teacher}
                  options={["Todos", ...teachers]}
                  onChange={(x) => set({ teacher: x })}
                />
              </AdjustPills>
            </div>

            {slice.total ? (
              <div className="sw-list">
                {slice.rows.map((t) => {
                  const p = personById(str(t.pid))!;
                  const st = statusOf(t);
                  const lk = look(st);
                  const from = str(t.previous) || "Titular não registrado";
                  return (
                    <article
                      key={str(t.id)}
                      className={`lr-row lw-row sw-row tone-${lk.tone} ${kindTag(str(t.type))}`}
                      data-transition={str(t.id)}
                      data-journey={p.id}
                      data-kind={str(t.type)}
                    >
                      <div className="sw-handoff" aria-hidden>
                        <span className="sw-face is-from">
                          {initials(from)}
                        </span>
                        <span className="sw-arrow">
                          <Icon
                            name={
                              str(t.type) === DEFINITIVE
                                ? "arrow_forward"
                                : "sync"
                            }
                            size={18}
                          />
                        </span>
                        <span className="sw-face is-to">
                          {initials(str(t.teacher))}
                        </span>
                      </div>
                      <div className="sw-row-main">
                        <p className={`sw-kind ${kindTag(str(t.type))}`}>
                          {kindLabel(str(t.type))}
                        </p>
                        <h3>
                          {from} <span aria-hidden>→</span>
                          <span className="visually-hidden"> para </span>{" "}
                          {str(t.teacher)}
                        </h3>
                        <p className="sw-row-sub">
                          {journeyLabel(p)} · {p.nucleus}
                        </p>
                      </div>
                      <div className="sw-row-side">
                        <span className={`sw-pill tone-${lk.tone}`}>
                          <Icon name={lk.icon} size={14} />
                          <span>{st}</span>
                        </span>
                        <p className="sw-row-when">
                          <Icon name="calendar_today" size={14} />
                          {period(t)}
                        </p>
                        <p className="sw-row-when">
                          <Icon name="event_note" size={14} />
                          {pl(
                            strings(t.occurrences).length,
                            "aula vinculada",
                            "aulas vinculadas",
                          )}
                        </p>
                      </div>
                      <PortalLink
                        screen="C-14"
                        params={{
                          t: str(t.id),
                          ...(tests ? { registros: "teste" } : {}),
                        }}
                        className="sw-open"
                      >
                        <span className="visually-hidden">
                          Abrir transição de {p.name}
                        </span>
                        <Icon name="chevron_right" size={22} />
                      </PortalLink>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="lr-card cr-empty">
                <span className="cr-placeholder-icon" aria-hidden>
                  <Icon name="swap_horiz" size={26} />
                </span>
                <h3>Nenhuma transição nesta seleção</h3>
                <p>
                  Registre uma substituição ou troca pelo botão “Nova
                  transição”.
                </p>
              </div>
            )}
            <Pages
              {...slice}
              label="transições"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </section>
        </>
      )}
    </div>
  );
}

function ReaderNav({
  prev,
  next,
  tests,
}: {
  prev?: RecordData;
  next?: RecordData;
  tests: boolean;
}) {
  const extra = tests ? { registros: "teste" } : {};
  return (
    <nav className="cr-reader-nav" aria-label="Navegação entre transições">
      <PortalLink screen="C-14" params={extra} className="cr-nav-back">
        <Icon name="arrow_back" size={18} />
        Voltar às transições
      </PortalLink>
      <span className="cr-nav-steps">
        {prev && (
          <PortalLink
            screen="C-14"
            params={{ t: str(prev.id), ...extra }}
            className="cr-nav-step"
            title="Transição anterior"
          >
            <Icon name="chevron_left" size={20} />
            <span className="cr-nav-text">Anterior</span>
          </PortalLink>
        )}
        {next && (
          <PortalLink
            screen="C-14"
            params={{ t: str(next.id), ...extra }}
            className="cr-nav-step"
            title="Próxima transição"
          >
            <span className="cr-nav-text">Próxima</span>
            <Icon name="chevron_right" size={20} />
          </PortalLink>
        )}
      </span>
    </nav>
  );
}

function Section({
  id,
  n,
  title,
  icon,
  meta,
  collapsed = false,
  children,
}: {
  id: string;
  n?: number;
  title: string;
  icon: string;
  meta?: ReactNode;
  collapsed?: boolean;
  children: ReactNode;
}) {
  const [closed, setClosed] = useState(collapsed);
  return (
    <section
      className={`lr-card lw-fold sw-fold ${closed ? "is-collapsed" : ""}`}
      data-section={id}
      aria-labelledby={"lw-" + id}
    >
      <div className="lw-section-head cr-card-head sw-fold-head">
        {n ? (
          <span className="sw-num" aria-hidden>
            {n}
          </span>
        ) : null}
        <span className="cr-card-icon" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <h3 id={"lw-" + id}>{title}</h3>
        {meta}
        <button
          type="button"
          className="lr-fold-toggle m-only"
          aria-expanded={!closed}
          aria-controls={"lw-" + id + "-body"}
          aria-label={(closed ? "Abrir " : "Recolher ") + title}
          onClick={() => setClosed(!closed)}
        >
          <Icon name={closed ? "expand_more" : "expand_less"} size={22} />
        </button>
      </div>
      <div className="lw-fold-body" id={"lw-" + id + "-body"}>
        {children}
      </div>
    </section>
  );
}

function Pending({
  items,
  recorded,
}: {
  items: PendingItem[];
  recorded?: boolean;
}) {
  const shown = items.filter((x) => x.count);
  return (
    <>
      {shown.length ? (
        <ul className="lw-pending">
          {shown.map((x) => (
            <li key={x.kind}>
              <span className="lw-pending-n">{x.count}</span>
              <span>
                <strong>{x.kind}</strong>
                {x.detail && <span className="lx-meta"> · {x.detail}</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lr-empty-inline">
          {recorded
            ? "Nenhuma pendência registrada na operação."
            : "Nenhuma pendência em aberto nesta Jornada."}
        </p>
      )}
      <p className="lx-meta">
        As pendências continuam nos registros de origem, com o autor e a data
        originais. A operação não copia, não apaga e não cria tarefas.
      </p>
    </>
  );
}

/** Concessões da Direção (D-03) para os professores envolvidos, só consulta. */
function Concessions({ names }: { names: string[] }) {
  const { state } = usePortal();
  const rows = Object.entries(data(state)).filter(
    ([k]) => k.startsWith("access:") && names.includes(k.slice(7)),
  );
  return rows.length ? (
    <ul className="lw-concessions">
      {rows.map(([k, r]) => {
        const x = obj(r);
        return (
          <li key={k}>
            <strong>{k.slice(7)}</strong> ·{" "}
            {str(x.Papel) || "papel não informado"} ·{" "}
            {str(x.Escopo) || "escopo não informado"} · {d(str(x["Início"]))}
            {str(x["Expiração"]) ? " a " + d(str(x["Expiração"])) : ""} ·{" "}
            {/* Mesma regra temporal da D-03; a situação registrada continua visível. */}
            {concessionPhase(x)} na data de referência · Registrada:{" "}
            {str(x["Situação"]) || "situação não informada"}
          </li>
        );
      })}
    </ul>
  ) : (
    <p className="lr-empty-inline">
      Nenhuma concessão extraordinária registrada pela Direção para estes
      professores.
    </p>
  );
}

function TransitionDetail({ t, nav }: { t: RecordData; nav: ReactNode }) {
  const { state } = usePortal();
  const p = personById(str(t.pid))!;
  const isDef = str(t.type) === DEFINITIVE;
  const s = statusOf(t);
  const others = otherJourneys(p);
  const moment = registeredMoment(state, p.id);
  const linked = strings(t.occurrences)
    .map((id) => occurrences.find((o) => o.id === id))
    .filter((o): o is NonNullable<typeof o> => !!o);
  const history = transitionsOfJourney(state, p.id);
  // Pendências conferidas na operação (gravadas a partir desta etapa);
  // registros anteriores mostram a situação atual da Jornada.
  const hasRecord = Array.isArray(t.pending);
  const recorded = list(t.pending) as unknown as PendingItem[];
  const lk = look(s);
  const from = str(t.previous) || "Titular não registrado";
  const pendingCount = (hasRecord ? recorded : pendingFor(state, p)).reduce(
    (n, x) => n + (x.count || 0),
    0,
  );
  return (
    <div className="cr-reader sw-reader" aria-label="Transição aberta">
      {nav}
      <section
        className={`lr-card ca-sheet cr-sheet sw-sheet tone-${lk.tone}`}
        aria-labelledby="lw-title"
      >
        <div className="ca-sheet-head">
          <span
            className="lr-avatar lr-avatar--lg ca-sheet-avatar cr-avatar"
            aria-hidden
          >
            {initials(p.name)}
          </span>
          <div className="ca-sheet-id">
            <p className="cr-kicker">{kindLabel(str(t.type))}</p>
            <h2 id="lw-title" className="lr-profile-name">
              {journeyLabel(p)}
            </h2>
            <p className="ca-sheet-sub">
              {p.nucleus} · registrada em{" "}
              {d(str(t.at).slice(0, 10)) || "data não registrada"}
              {str(t.author) ? " por " + str(t.author) : ""}
            </p>
            <p className="ca-row-chips">
              <span className={`sw-pill tone-${lk.tone}`}>
                <Icon name={lk.icon} size={14} />
                <span>{s}</span>
              </span>
            </p>
          </div>
          <div
            className="sw-handoff is-large"
            aria-label={`${isDef ? "Troca" : "Substituição"}: ${from} para ${str(t.teacher)}`}
          >
            <span className="sw-person">
              <span className="sw-face is-from">{initials(from)}</span>
              <small>{isDef ? "Titular anterior" : "Titular"}</small>
              <strong>{from}</strong>
            </span>
            <span className="sw-arrow" aria-hidden>
              <Icon name={isDef ? "arrow_forward" : "sync"} size={22} />
            </span>
            <span className="sw-person">
              <span className="sw-face is-to">{initials(str(t.teacher))}</span>
              <small>{isDef ? "Novo titular" : "Substituto"}</small>
              <strong>{str(t.teacher)}</strong>
            </span>
          </div>
        </div>
        <dl className="ca-quick cr-quick">
          <div className="tone-blue">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="date_range" size={18} />
            </span>
            <dt>{isDef ? "Data efetiva" : "Período"}</dt>
            <dd>{period(t)}</dd>
          </div>
          <div className="tone-yellow">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="event_note" size={18} />
            </span>
            <dt>Aulas vinculadas</dt>
            <dd>{linked.length}</dd>
          </div>
          <div className="tone-green">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="person" size={18} />
            </span>
            <dt>Titular atual</dt>
            <dd>{currentTeacher(state, p)}</dd>
          </div>
          <div className="tone-coral">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="checklist" size={18} />
            </span>
            <dt>Pendências</dt>
            <dd>{pendingCount}</dd>
          </div>
        </dl>
      </section>
      <div className="cr-reader-grid sw-grid">
        <div className="cr-reader-main sw-main">
          <Section
            id="professores"
            n={1}
            title="Professores envolvidos"
            icon="group"
          >
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">
                  {isDef ? "Titular anterior" : "Titular da Jornada"}
                </p>
                <p className="lw-big">{str(t.previous) || "Não registrado"}</p>
                <p className="lx-meta">
                  {isDef
                    ? "Deixa a Jornada na carteira ativa a partir da data efetiva; o vínculo anterior continua no histórico."
                    : "Mantém a titularidade e a autoria de todos os seus registros."}
                </p>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">
                  {isDef ? "Novo titular" : "Professor substituto"}
                </p>
                <p className="lw-big">{str(t.teacher)}</p>
                <p className="lx-meta">
                  {isDef
                    ? "Recebe a Jornada na carteira ativa a partir da data efetiva."
                    : "Acessa só as aulas vinculadas do período; assina apenas os próprios registros."}
                </p>
              </div>
            </div>
          </Section>

          <Section id="escopo" n={2} title="Escopo da transição" icon="target">
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">Jornada</p>
                <p className="lw-big">{journeyLabel(p)}</p>
                <p className="lx-meta">{p.nucleus}</p>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">Outras Jornadas da mesma pessoa</p>
                {others.length ? (
                  others.map((o) => (
                    <p key={o.id}>
                      {journeyLabel(o)} · titular: {currentTeacher(state, o)} ·
                      não incluída
                    </p>
                  ))
                ) : (
                  <p>Nenhuma outra Jornada vinculada a esta pessoa.</p>
                )}
              </div>
            </div>
          </Section>

          <Section
            id="periodo"
            n={3}
            title={isDef ? "Data efetiva" : "Período e expiração do acesso"}
            icon="date_range"
            meta={
              <span className="lw-chip">
                {pl(linked.length, "aula vinculada", "aulas vinculadas")}
              </span>
            }
          >
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">
                  {isDef ? "Data efetiva" : "Início"}
                </p>
                <p className="lw-big">{d(str(t.start))}</p>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">
                  {isDef ? "Término" : "Término do acesso"}
                </p>
                <p className="lw-big">
                  {isDef ? "Sem término (titularidade)" : d(str(t.end))}
                </p>
              </div>
            </div>
            <p className="lx-meta">
              {isDef
                ? "A titularidade passa a valer na data efetiva; datas anteriores não são alteradas."
                : "O acesso termina na data de término, sem renovação automática e sem virar troca definitiva."}
            </p>
            <ul className="lw-lessons">
              {linked.map((o) => {
                const lesson = state.lessons.find((l) => l.occurrence === o.id);
                return (
                  <li key={o.id}>
                    {d(o.date)} · {o.time} ·{" "}
                    {lesson
                      ? `Registro recebido · versão ${lesson.version}`
                      : o.date < today
                        ? "Sem registro"
                        : "Aula prevista"}
                  </li>
                );
              })}
            </ul>
          </Section>

          <Section
            id="continuidade"
            n={4}
            title="Continuidade pedagógica"
            icon="psychology"
            collapsed
          >
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">Orientação de continuidade</p>
                <p>{str(t.note) || "Não registrada."}</p>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">Momento Atual da Jornada</p>
                <p>
                  {moment
                    ? moment.values[1] || moment.values[0]
                    : "Momento Atual não registrado."}
                </p>
                {moment && (
                  <p className="lx-meta">
                    {momentLabels[1]} · versão {String(moment.version || 1)}
                  </p>
                )}
              </div>
            </div>
            {str(t.reason) && (
              <p className="lx-meta">Motivo: {str(t.reason)}</p>
            )}
          </Section>

          <Section
            id="pendencias"
            n={5}
            title="Pendências da Jornada"
            icon="checklist"
          >
            {hasRecord ? (
              <>
                <p className="ln-box-label">Registradas na operação</p>
                <Pending items={recorded} recorded />
              </>
            ) : (
              <>
                <p className="ln-box-label">
                  Situação atual (operação sem registro de pendências)
                </p>
                <Pending items={pendingFor(state, p)} />
              </>
            )}
          </Section>
        </div>
        <aside className="cr-reader-side sw-side">
          <Section
            id="acesso"
            n={6}
            title="Acesso e acesso extraordinário"
            icon="shield"
            collapsed
          >
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">Permitido nesta operação</p>
                <ul>
                  {isDef ? (
                    <>
                      <li>Jornada na carteira ativa do novo titular</li>
                      <li>
                        Continuidade dos relatórios e orientações pelo titular
                        atual
                      </li>
                    </>
                  ) : (
                    <>
                      <li>Aulas vinculadas do período</li>
                      <li>Registro próprio de cada aula conduzida</li>
                    </>
                  )}
                </ul>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">Não muda</p>
                <ul>
                  <li>Autoria e versões dos registros anteriores</li>
                  <li>Outras Jornadas da mesma pessoa</li>
                  {!isDef && <li>Titularidade e carteira ativa do titular</li>}
                </ul>
              </div>
            </div>
            <p className="ln-box-label">
              Concessões extraordinárias da Direção
            </p>
            <Concessions
              names={[str(t.teacher), str(t.previous)].filter(Boolean)}
            />
            <p className="lx-meta">
              Acesso extraordinário é concedido pela Direção e não transfere
              titularidade. Esta tela não concede acesso.
            </p>
          </Section>

          <Section
            id="historico"
            n={7}
            title="Histórico da Jornada"
            icon="history"
            collapsed
          >
            <ol className="ls-history lk-history lw-history">
              {[...history].reverse().map((h) => (
                <li
                  key={str(h.id)}
                  className={str(h.id) === str(t.id) ? "is-current" : ""}
                  data-history={str(h.id)}
                >
                  <p className="ls-history-meta">
                    <time>{d(str(h.start))}</time>
                    <span>
                      {kindLabel(str(h.type))} · {statusOf(h)}
                    </span>
                  </p>
                  <p className="ls-history-author">
                    {str(h.author) || "Autoria não registrada"} · registrada em{" "}
                    {d(str(h.at).slice(0, 10)) || "data não registrada"}
                  </p>
                  <p className="lk-decision-line">
                    {str(h.previous) || "Titular não registrado"} →{" "}
                    {str(h.teacher)} · {period(h)}
                  </p>
                </li>
              ))}
            </ol>
            <p className="lx-meta">
              Titulares:{" "}
              {[
                ...teacherHistory(state, p).map((x) => x.from),
                currentTeacher(state, p),
              ].join(" → ")}
            </p>
          </Section>
          <p className="sw-links">
            <PortalLink screen="C-05" params={{ j: p.id }} className="lr-link">
              Ver a Jornada completa <Icon name="north_east" size={16} />
            </PortalLink>
          </p>
        </aside>
      </div>
    </div>
  );
}

/**
 * Registro de nova transição (`transition:<jornada>`). Mesmas regras de
 * antes (vigência com aulas previstas; troca definitiva grava a titularidade
 * quando em vigor), mais validações de coerência: professor diferente do
 * titular, sem sobreposição de substituições e sem reescrever a linha do
 * tempo das trocas.
 */
function Composer({ p }: { p: Person }) {
  const { state } = usePortal();
  const { author } = useActingAuthor();
  const titular = currentTeacher(state, p);
  const options = [...knownTeachers(state).filter((x) => x !== titular), OTHER];
  const nameOf = (v: Values) =>
    (v.teacher === OTHER ? str(v.other) : str(v.teacher)).trim();
  const effects = (v: Values) => {
    const def = v.type === DEFINITIVE;
    return def
      ? [
          `A titularidade passa de ${titular} para ${nameOf(v) || "o novo titular"} a partir de ${d(v.start) || "data efetiva"}.`,
          `${titular} deixa de ter a Jornada na carteira ativa; o vínculo anterior fica no histórico.`,
          "Registros, relatórios, decisões e orientações anteriores mantêm a autoria.",
        ]
      : [
          `${titular} continua titular; a carteira ativa não muda.`,
          `${nameOf(v) || "O substituto"} acessa só as aulas de ${d(v.start) || "início"} a ${d(v.end) || "término"}.`,
          "O acesso termina no término, sem renovação automática e sem troca definitiva.",
        ];
  };
  return (
    <section
      className="lw-composer sw-composer"
      aria-label={"Nova transição · " + journeyLabel(p)}
    >
      <p className="sw-titular">
        <Icon name="person" size={18} />
        <span>
          Titular atual: <strong>{titular}</strong>. Antes de confirmar, confira
          o resumo da operação e as pendências.
        </span>
      </p>
      <RecordForm
        id={"transition:" + p.id}
        initial={{ type: SUBSTITUTION, teacher: options[0] }}
        submit="Revisar e registrar"
        reviewTitle="Conferir transição"
        fields={[
          {
            name: "type",
            label: "Tipo",
            options: [SUBSTITUTION, DEFINITIVE],
          },
          {
            name: "teacher",
            label: "Professor que receberá",
            options,
            required: true,
          },
          {
            name: "other",
            label: "Nome do professor",
            type: "text",
            required: true,
            when: (v) => v.teacher === OTHER,
          },
          { name: "start", label: "Início", type: "date", required: true },
          {
            name: "end",
            label: "Fim do acesso temporário",
            type: "date",
            required: true,
            when: (v) => v.type !== DEFINITIVE,
          },
          { name: "reason", label: "Motivo", required: true },
          {
            name: "note",
            label: "Orientação de continuidade",
            required: true,
          },
        ]}
        preview={(v) => (
          <div className="lw-preview" data-preview>
            <p className="ln-box-label">Resumo da operação</p>
            <p>
              <strong>
                {v.type === DEFINITIVE
                  ? "Troca definitiva"
                  : "Substituição temporária"}
              </strong>{" "}
              · {journeyLabel(p)} · somente esta Jornada
            </p>
            <ul>
              {effects(v).map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="ln-box-label">Pendências conferidas</p>
            <Pending items={pendingFor(state, p)} />
            <p className="lx-meta">
              Responsável pelo registro: {author}. Operação de competência da
              Coordenação; acesso extraordinário segue a Direção.
            </p>
          </div>
        )}
        onSave={(s, raw) => saveTransition(s, p, raw, author)}
      />
    </section>
  );
}

export function saveTransition(
  s: PortalState,
  p: Person,
  raw: Values,
  author: string,
): PortalState {
  const v: Values = {
    ...raw,
    teacher: (raw.teacher === OTHER ? str(raw.other) : str(raw.teacher)).trim(),
  };
  const def = v.type === DEFINITIVE;
  const titular = currentTeacher(s, p);
  if (!v.teacher) throw Error("Informe o professor que receberá.");
  if (v.teacher === titular)
    throw Error("O professor escolhido já é o titular desta Jornada.");
  const matches = occurrences.filter(
    (o) =>
      o.members.includes(p.id) &&
      o.state !== "Cancelada" &&
      o.date >= v.start &&
      (def || o.date <= v.end),
  );
  if ((!def && (!v.end || v.end < v.start)) || !matches.length)
    throw Error("Informe vigência válida com aulas previstas.");
  if (!def && overlapping(s, p.id, v.start, v.end).length)
    throw Error("Já existe substituição desta Jornada nesse período.");
  if (
    def &&
    transitionsOfJourney(s, p.id).some(
      (t) => str(t.type) === DEFINITIVE && str(t.start) > v.start,
    )
  )
    throw Error(
      "Há troca definitiva posterior a esta data. Uma nova troca não reescreve a linha do tempo.",
    );
  return {
    ...s,
    coordination: {
      ...obj(s.coordination),
      transitions: [
        ...list(obj(s.coordination).transitions),
        {
          type: v.type,
          teacher: v.teacher,
          start: v.start,
          end: def ? "" : v.end,
          note: v.note,
          reason: v.reason || "",
          // Titular antes da transição: preserva o professor anterior.
          previous: titular,
          pid: p.id,
          id: uid(),
          at: stamp(),
          author,
          occurrences: matches.map((o) => o.id),
          pending: pendingFor(s, p),
        },
      ],
      teachers:
        def && v.start <= today
          ? {
              ...obj(obj(s.coordination).teachers),
              [p.id]: v.teacher,
            }
          : obj(obj(s.coordination).teachers),
    },
  };
}
