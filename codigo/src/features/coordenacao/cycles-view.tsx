"use client";
/**
 * C-06 · Ciclos Pedagógicos (composição Stitch final, desktop e mobile).
 *
 * Fonte funcional: `coordination.cycles` (ciclos existentes) e as regras já
 * implementadas:
 * - abertura: o formulário `cycle-create` gera uma tarefa por Jornada
 *   elegível (`eligibleJourneys`), com a versão de partida (`baseline`), no
 *   próprio ciclo; não há abertura nem encerramento automáticos;
 * - acompanhamento: `taskStatus` (via `cycleCounts`), sem índice de
 *   produtividade;
 * - ações: `CycleActions` (prazo, encerrar, reabrir) e `TaskReviewForm`
 *   (análise de mapa e Momento Atual); o relatório é revisado na C-07.
 * Referência temporal: a data de referência do portal (`today`), a mesma da
 * C-01, para "prazo vencido". Datas gravadas são exibidas como estão.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { people, personById, journeyLabel } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import {
  list,
  obj,
  str,
  stamp,
  taskVersion,
  today,
  uid,
} from "@/domain/records";
import type { RecordData } from "@/domain/records";
import {
  CYCLE_KINDS,
  bucketLabel,
  bucketOf,
  cycleCounts,
  cycleState,
  eligibleJourneys,
  kindName,
  kindTask,
  structureFor,
} from "@/domain/cycles";
import { teacherOf } from "./directory";
import { isTestRecord } from "@/domain/people";
import { RecordForm } from "@/components/organisms/record-form";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import {
  DonutChart,
  FlowSteps,
  type FlowStep,
} from "@/components/organisms/charts";
import { Modal } from "@/components/organisms/modal";
import { CycleActions, TaskReviewForm } from "./closure";
import { AdjustPills, Fold, Pill } from "./registry-ui";

const initial = { query: "", kind: "Todos", situation: "Todas" };
const uniq = (xs: string[]) => [...new Set(xs)];
/** Cor e ícone de cada tipo de ciclo (só aparência). */
const KIND_LOOK: Record<string, { tone: Tone; icon: string }> = {
  "Relatório semestral": { tone: "blue", icon: "description" },
  "Revisão do mapa": { tone: "yellow", icon: "insights" },
  "Revisão do Momento Atual": { tone: "green", icon: "music_note" },
};
const lookOf = (c: RecordData) =>
  KIND_LOOK[str(c.kind)] || { tone: "blue" as Tone, icon: "autorenew" };
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const late = (c: RecordData) =>
  cycleState(c) !== "Encerrado" && !!str(c.deadline) && str(c.deadline) < today;

export function CyclesView({
  personId,
  extra,
}: {
  personId: string;
  extra?: ReactNode;
}) {
  const { state } = usePortal();
  const q = useSearchParams();
  const draft = useDraft("c06-cycles", initial);
  const v = { ...initial, ...draft.value };
  const [creating, setCreating] = useState(q.get("novo") === "1");
  const cycles = [...list(obj(state.coordination).cycles)].sort((a, b) =>
    str(b.at).localeCompare(str(a.at)),
  );
  const open = cycles.filter((c) => cycleState(c) !== "Encerrado").length;
  const rows = cycles.filter(
    (c) =>
      searchText(str(c.name) + " " + kindName(str(c.kind))).includes(
        searchText(v.query),
      ) &&
      (v.kind === "Todos" || kindName(str(c.kind)) === v.kind) &&
      (v.situation === "Todas" || cycleState(c) === v.situation),
  );
  // Troca de ciclo sem navegar: só o painel da direita muda; o endereço
  // ganha `?c=` por replaceState, para o link continuar valendo.
  const [picked, setPicked] = useState<string | null>(q.get("c"));
  const detailRef = useRef<HTMLDivElement>(null);
  const pick = (id: string) => {
    setPicked(id);
    const url = new URL(window.location.href);
    url.searchParams.set("c", id);
    window.history.replaceState(window.history.state, "", url);
    requestAnimationFrame(() => {
      const box = detailRef.current;
      if (!box) return;
      const top = box.getBoundingClientRect().top;
      if (top < 80 || top > window.innerHeight * 0.6)
        box.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  // Ciclo aberto pelo modal: fecha o modal e mostra o novo ciclo.
  const count = useRef(cycles.length);
  useEffect(() => {
    if (cycles.length > count.current) {
      setCreating(false);
      if (str(cycles[0]?.id)) pick(str(cycles[0].id));
    }
    count.current = cycles.length;
  }, [cycles]);
  const selected = cycles.find((c) => str(c.id) === picked) || rows[0];

  // Números de relance: tarefas dos ciclos ainda abertos.
  const openCycles = cycles.filter((c) => cycleState(c) !== "Encerrado");
  const sum = { waiting: 0, review: 0, returned: 0, done: 0, total: 0 };
  for (const c of openCycles) {
    const n = cycleCounts(state, c);
    sum.waiting += n.waiting;
    sum.review += n.review;
    sum.returned += n.returned;
    sum.done += n.done;
    sum.total += n.total;
  }
  const lateCount = cycles.filter(late).length;
  const kpis = [
    {
      label: "Ciclos abertos",
      value: open,
      note: lateCount
        ? plural(lateCount, "com prazo vencido", "com prazo vencido")
        : plural(cycles.length - open, "encerrado", "encerrados"),
      icon: "autorenew",
      tone: "blue",
    },
    {
      label: "Aguardando envio",
      value: sum.waiting,
      note: "Tarefas sem nova versão",
      icon: "hourglass_top",
      tone: "yellow",
    },
    {
      label: "Em revisão",
      value: sum.review + sum.returned,
      note: plural(
        sum.returned,
        "devolvida para ajuste",
        "devolvidas para ajuste",
      ),
      icon: "rate_review",
      tone: "coral",
    },
    {
      label: "Concluídas",
      value: sum.done,
      note: `de ${plural(sum.total, "tarefa", "tarefas")} nos ciclos abertos`,
      icon: "task_alt",
      tone: "green",
    },
  ];
  const flow: FlowStep[] = [
    {
      key: "waiting",
      label: "Aguardando envio",
      value: sum.waiting,
      tone: "yellow",
      icon: "hourglass_top",
    },
    {
      key: "review",
      label: "Em revisão",
      value: sum.review,
      tone: "blue",
      icon: "rate_review",
    },
    {
      key: "returned",
      label: "Devolvidas",
      value: sum.returned,
      tone: "coral",
      icon: "undo",
    },
    {
      key: "done",
      label: "Concluídas",
      value: sum.done,
      tone: "green",
      icon: "task_alt",
    },
  ];
  const byKind = CYCLE_KINDS.map((k) => ({
    key: k,
    label: kindName(k),
    value: cycles.filter((c) => str(c.kind) === k).length,
    tone: KIND_LOOK[k].tone,
  }));

  return (
    <div className="lr-page lk-page lk-page--cycles ct-page ck-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero cd-hero"
        title="Ciclos Pedagógicos"
        lead="Nivelamentos, relatórios semestrais e revisões da Jornada. Abrir um ciclo gera as tarefas de cada Jornada elegível."
      >
        <p className="dv-hero-period">
          <Icon name="autorenew" size={16} />
          <span>
            {plural(open, "ciclo aberto", "ciclos abertos")} ·{" "}
            {plural(cycles.length - open, "encerrado", "encerrados")}
          </span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <button
            type="button"
            className="tv-btn tv-btn-primary"
            aria-expanded={creating}
            onClick={() => setCreating(true)}
          >
            <Icon name="add_circle" size={20} />
            Novo ciclo
          </button>
        </div>
      </ScreenHero>

      <section
        className="dv-kpis ch-kpis ck-kpis"
        aria-label="Resumo dos ciclos"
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

      {cycles.length > 0 && (
        <section className="dv-section" aria-labelledby="ck-charts">
          <SectionHead
            id="ck-charts"
            icon="insights"
            tone="blue"
            title="Como estão os ciclos"
          />
          <div className="ch-panels ck-panels">
            <ChartCard
              id="ck-ch-flow"
              tone="blue"
              title="Tarefas dos ciclos abertos"
              sub={plural(sum.total, "tarefa", "tarefas")}
            >
              {sum.total ? (
                <FlowSteps
                  caption="Tarefas dos ciclos abertos por etapa"
                  steps={flow}
                  renderIcon={(name) => <Icon name={name} size={18} />}
                />
              ) : (
                <p className="ca-empty">
                  <Icon name="task_alt" size={20} />
                  <span>
                    <strong>Nenhum ciclo aberto</strong>
                    Abra um ciclo para acompanhar as tarefas.
                  </span>
                </p>
              )}
            </ChartCard>
            <ChartCard
              id="ck-ch-kind"
              tone="yellow"
              title="Ciclos por tipo"
              sub={plural(cycles.length, "ciclo", "ciclos")}
            >
              <DonutChart
                caption="Ciclos por tipo de atividade"
                data={byKind}
                centerLabel={cycles.length === 1 ? "ciclo" : "ciclos"}
              />
            </ChartCard>
          </div>
        </section>
      )}

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        icon="add_task"
        eyebrow="Novo ciclo"
        title="Configurar e abrir ciclo"
        lead="Escolha o tipo de atividade, o prazo e quem recebe as tarefas."
        closeLabel="Fechar novo ciclo"
        className="ck-create-modal"
      >
        <CycleCreate personId={personId} />
      </Modal>

      {!cycles.length ? (
        <section
          className="lr-card ck-empty-all"
          aria-labelledby="ck-empty-title"
        >
          <span className="ck-empty-icon" aria-hidden>
            <Icon name="autorenew" size={32} />
          </span>
          <h2 id="ck-empty-title">Nenhum ciclo aberto ainda</h2>
          <p>
            Abra um ciclo de Relatório Semestral, Nivelamento ou Revisão da
            Jornada. Cada Jornada elegível recebe uma tarefa, e o andamento
            aparece aqui.
          </p>
          <button
            type="button"
            className="tv-btn tv-btn-primary"
            onClick={() => setCreating(true)}
          >
            <Icon name="add_circle" size={20} />
            Abrir o primeiro ciclo
          </button>
        </section>
      ) : (
        <div className="lr-layout">
          <section
            className="lr-list ct-board ck-board"
            aria-labelledby="lk-list-title"
          >
            <div className="lr-filters ct-filters lk-filters ct-adjust-host">
              <label className="lq-search lr-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Buscar ciclo"
                  placeholder="Buscar ciclo..."
                  value={v.query}
                  onChange={(e) => draft.save({ ...v, query: e.target.value })}
                />
              </label>
              <AdjustPills id="lk-adjust">
                <Pill
                  label="Tipo"
                  value={v.kind}
                  options={["Todos", ...CYCLE_KINDS.map(kindName)]}
                  onChange={(x) => draft.save({ ...v, kind: x })}
                />
                <Pill
                  label="Situação"
                  value={v.situation}
                  options={["Todas", "Aberto", "Encerrado"]}
                  onChange={(x) => draft.save({ ...v, situation: x })}
                />
              </AdjustPills>
            </div>
            <p className="lr-list-head">
              <span id="lk-list-title" className="d-only">
                Ciclos
              </span>
              <span className="m-only lr-list-title-m">Outros ciclos</span>
              <span>
                {rows.length} de {cycles.length}
              </span>
            </p>
            {rows.map((c) => {
              const n = cycleCounts(state, c);
              const isSel = str(c.id) === str(selected?.id);
              const look = lookOf(c);
              const pct = n.total ? Math.round((n.done / n.total) * 100) : 0;
              return (
                <article
                  key={str(c.id)}
                  className={`lr-row lk-cycle ck-row ${isSel ? "is-selected" : ""}`}
                  data-cycle={str(c.id)}
                >
                  <span
                    className={`ck-kind-icon tone-${look.tone}`}
                    aria-hidden
                  >
                    <Icon name={look.icon} size={20} />
                  </span>
                  <div className="lr-row-main">
                    <h2>{str(c.name)}</h2>
                    <p className="lr-row-tags lk-tags">
                      <StateChip c={c} />
                      <span className={`ca-chip tone-${look.tone}`}>
                        {kindName(str(c.kind))}
                      </span>
                    </p>
                    <p className="lr-row-sub">
                      <Icon name="event" size={15} />
                      Prazo: {dateLabel(str(c.deadline))}
                      {late(c) && (
                        <strong className="lk-late"> · vencido</strong>
                      )}
                    </p>
                    <p className="ck-progress" aria-hidden>
                      <span style={{ width: pct + "%" }} />
                    </p>
                    <p className="lk-mini">
                      {n.total} tarefas · {n.review} em revisão · {n.returned}{" "}
                      devolvidas · {n.done} concluídas
                    </p>
                  </div>
                  {isSel ? (
                    <span
                      className="lr-selected ca-selected"
                      aria-current="true"
                    >
                      <Icon name="check" size={18} />
                      <span className="visually-hidden">Selecionado</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="lr-open ca-row-link"
                      onClick={() => pick(str(c.id))}
                    >
                      <span className="visually-hidden">
                        Ver ciclo {str(c.name)}
                      </span>
                      <Icon name="chevron_right" size={20} />
                    </button>
                  )}
                </article>
              );
            })}
            {cycles.length > 0 && !rows.length && (
              <p className="lr-empty">Nenhum ciclo nesta seleção.</p>
            )}
          </section>
          <div className="ca-detail-wrap" ref={detailRef}>
            {selected ? (
              <CycleDetail key={str(selected.id)} cycle={selected} />
            ) : (
              <div className="lr-detail ck-none">
                <p className="ca-empty">
                  <Icon name="touch_app" size={20} />
                  <span>
                    <strong>Nenhum ciclo selecionado</strong>
                    Abra um ciclo para ver as tarefas, o prazo e o histórico.
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {extra && (
        <section
          className="dv-section lk-extra"
          aria-labelledby="lk-extra-title"
        >
          <SectionHead
            id="lk-extra-title"
            icon="campaign"
            tone="yellow"
            title="Orientações e mural"
          />
          {extra}
        </section>
      )}
    </div>
  );
}

function StateChip({ c }: { c: RecordData }) {
  const s = cycleState(c);
  return (
    <span
      className={`lr-tag ${s === "Encerrado" ? "tone-neutral" : late(c) ? "tone-secondary" : "tone-primary"}`}
    >
      {s === "Encerrado"
        ? "Encerrado"
        : late(c)
          ? "Aberto · prazo vencido"
          : "Aberto"}
    </span>
  );
}

/** Configuração e abertura. Regras e gravação iguais às anteriores. */
function CycleCreate({ personId }: { personId: string }) {
  const { author } = useActingAuthor();
  const base = people.filter((p) => !p.other && !isTestRecord(p));
  const counts = CYCLE_KINDS.map((k) => [
    k,
    eligibleJourneys(k, "Todas as jornadas").length,
  ]);
  return (
    <div className="lk-create ck-create">
      <div className="lk-create-grid">
        <RecordForm
          id="cycle-create"
          submit="Conferir abertura do ciclo"
          reviewTitle="Conferir abertura do ciclo"
          fields={[
            {
              name: "kind",
              label: "Tipo de atividade",
              options: [...CYCLE_KINDS],
            },
            {
              name: "name",
              label: "Nome do ciclo",
              type: "text",
              required: true,
            },
            { name: "deadline", label: "Prazo", type: "date", required: true },
            {
              name: "audience",
              label: "Destinatários",
              options: ["Todas as jornadas", "Jornada selecionada"],
            },
            {
              name: "person",
              label: "Jornada",
              options: base.map((p) => journeyLabel(p)),
            },
          ]}
          initial={{
            kind: "Relatório semestral",
            audience: "Todas as jornadas",
            person: journeyLabel(personById(personId) || people[0]),
          }}
          onSave={(s, v) => {
            const eligible = eligibleJourneys(v.kind, v.audience, v.person);
            if (!eligible.length)
              throw Error("Selecione jornadas compatíveis com a atividade.");
            const id = uid();
            return {
              ...s,
              coordination: {
                ...obj(s.coordination),
                cycles: [
                  ...list(obj(s.coordination).cycles),
                  {
                    id,
                    state: "Aberto",
                    name: v.name,
                    kind: v.kind,
                    deadline: v.deadline,
                    at: stamp(),
                    author,
                    tasks: eligible.map((p) => ({
                      id: id + "-" + p.id,
                      pid: p.id,
                      kind: v.kind,
                      baseline: taskVersion(s, p.id, v.kind),
                    })),
                  },
                ],
              },
            };
          }}
        >
          <p className="lk-note">
            Ao confirmar, o ciclo é aberto e cada Jornada elegível recebe uma
            tarefa vinculada a ele. O ciclo não abre nem encerra sozinho por
            data.
          </p>
        </RecordForm>
        <aside className="lk-rules" aria-label="Público e estrutura por tipo">
          <h3>Público elegível por tipo</h3>
          <ul className="lr-items">
            {counts.map(([k, n]) => (
              <li
                key={k}
                className={`tone-${KIND_LOOK[String(k)]?.tone || "blue"}`}
              >
                <span className="ck-kind-icon" aria-hidden>
                  <Icon
                    name={KIND_LOOK[String(k)]?.icon || "autorenew"}
                    size={18}
                  />
                </span>
                <div>
                  <strong>
                    {kindName(String(k))} · {n} Jornadas
                  </strong>
                  <small>
                    Tarefa: {kindTask(String(k))}
                    {k === "Revisão do mapa"
                      ? " · Iniciação Musical fora (observação MISA)"
                      : ""}
                  </small>
                </div>
              </li>
            ))}
          </ul>
          <p className="lr-note">
            <Icon name="info" size={16} />
            Elegíveis: Jornadas da base, sem as de outra carteira. Nenhuma
            matrícula é criada; Jornadas da mesma pessoa continuam separadas.
          </p>
        </aside>
      </div>
    </div>
  );
}

function CycleDetail({ cycle }: { cycle: RecordData }) {
  const { state } = usePortal();
  const q = useSearchParams();
  const [teacher, setTeacher] = useState("Todos");
  const n = cycleCounts(state, cycle);
  const kind = str(cycle.kind);
  const report = kind === "Relatório semestral";
  const closedCycle = cycleState(cycle) === "Encerrado";
  const tasks = list(cycle.tasks);
  const openTask = q.get("item-cycle-review:" + str(cycle.id));
  const teachers = uniq(
    tasks.map((t) => {
      const p = personById(str(t.pid));
      return p ? teacherOf(state, p) : "";
    }),
  ).filter(Boolean);
  const shown = tasks.filter((t) => {
    const p = personById(str(t.pid));
    return teacher === "Todos" || (p && teacherOf(state, p) === teacher);
  });
  const boxes = [
    [
      "waiting",
      "Aguardando envio",
      "Tarefas ainda sem nova versão do professor",
      "hourglass_top",
      "yellow",
    ],
    [
      "review",
      "Enviados · em revisão",
      report
        ? "Consultar na Revisão de Relatórios"
        : "Aguardando análise da Coordenação",
      "rate_review",
      "blue",
    ],
    ["returned", "Devolvidos", "Com orientação de ajuste", "undo", "coral"],
    [
      "done",
      report ? "Aprovados" : "Concluídos",
      report ? `${n.delivered} entregues à família` : "Análise concluída",
      "task_alt",
      "green",
    ],
  ] as const;
  return (
    <div
      className="lr-detail"
      aria-label={"Ciclo selecionado: " + str(cycle.name)}
    >
      <section className={`lr-card lk-head ck-head tone-${lookOf(cycle).tone}`}>
        <div className="ck-head-top">
          <span className="ck-kind-icon ck-kind-icon--lg" aria-hidden>
            <Icon name={lookOf(cycle).icon} size={26} />
          </span>
          <div className="ck-head-id">
            <p className="lr-row-tags lk-tags">
              <StateChip c={cycle} />
              <span className={`ca-chip tone-${lookOf(cycle).tone}`}>
                Tipo: {kindName(kind)}
              </span>
            </p>
            <h2 className="lr-profile-name">{str(cycle.name)}</h2>
          </div>
        </div>
        <dl className="lk-facts ca-quick ck-facts">
          <div className="tone-blue">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="assignment" size={18} />
            </span>
            <dt>Tarefa gerada</dt>
            <dd>{kindTask(kind)}</dd>
          </div>
          <div className={late(cycle) ? "is-late tone-coral" : "tone-yellow"}>
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="event" size={18} />
            </span>
            <dt>Prazo</dt>
            <dd>
              {dateLabel(str(cycle.deadline))}
              {late(cycle) ? " · vencido" : ""}
            </dd>
          </div>
          <div className="tone-green">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="flag" size={18} />
            </span>
            <dt>Abertura</dt>
            <dd>
              {str(cycle.at) ? dateLabel(str(cycle.at)) : "Não registrada"}
              {str(cycle.author) ? " · " + str(cycle.author) : ""}
            </dd>
          </div>
          <div className="tone-blue">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="groups" size={18} />
            </span>
            <dt>Público</dt>
            <dd>
              {n.total} {n.total === 1 ? "Jornada" : "Jornadas"} elegíveis
            </dd>
          </div>
        </dl>
      </section>

      <section className="lr-card ck-board-card" aria-labelledby="lk-board">
        <div className="lr-fold-head">
          <span className="lr-fold-icon tone-primary" aria-hidden>
            <Icon name="view_kanban" size={20} />
          </span>
          <h2 id="lk-board">Quadro de tarefas geradas</h2>
          <span className="lr-count">{n.total}</span>
        </div>
        <p className="ck-progress ck-progress--lg" aria-hidden>
          <span
            style={{
              width: (n.total ? Math.round((n.done / n.total) * 100) : 0) + "%",
            }}
          />
        </p>
        <dl className="lk-board">
          {boxes.map(([key, label, help, icon, tone]) => (
            <div key={key} className={`tone-${tone}`} data-bucket={key}>
              <dt>
                <span className="ck-box-icon" aria-hidden>
                  <Icon name={icon} size={18} />
                </span>
                {label}
              </dt>
              <dd>{n[key]}</dd>
              {/* A4: texto de apoio dentro de dd, para a lista de definição ser válida. */}
              <dd className="lk-board-help">{help}</dd>
            </div>
          ))}
        </dl>
        <p className="lj-reference">
          <Icon name="info" size={18} />
          <span>
            Acompanhamento do envio e da revisão, a partir dos registros. Não
            mede produtividade docente.
          </span>
        </p>
      </section>

      <Fold
        id="lk-tasks"
        title="Jornadas e docentes vinculados"
        icon="groups"
        tone="primary"
        count={tasks.length}
      >
        {teachers.length > 1 && (
          <Pill
            label="Filtrar por professor"
            shown="Professor"
            value={teacher}
            options={["Todos", ...teachers]}
            onChange={setTeacher}
          />
        )}
        <ul className="lr-items lk-tasks">
          {shown.map((t) => {
            const p = personById(str(t.pid));
            if (!p) return null;
            const b = bucketOf(state, t);
            const version = taskVersion(state, p.id, kind);
            return (
              <li key={str(t.id)} data-task={str(t.id)} data-bucket={b}>
                <div>
                  <strong>
                    {p.instrument} · {p.name}
                    <span className="lk-teacher"> · {teacherOf(state, p)}</span>
                  </strong>
                  <small className={`lk-status is-${b}`}>
                    <span className="lq-dot" aria-hidden />
                    {report && b === "done" ? "Aprovado" : bucketLabel[b]}
                    {version > Number(t.baseline) ? ` · versão ${version}` : ""}
                    {" · "}
                    {structureFor(p, kind)}
                  </small>
                  {!report &&
                    !closedCycle &&
                    openTask === str(t.id) &&
                    b !== "waiting" && (
                      <div className="lk-task-review">
                        <TaskReviewForm cycle={cycle} t={t} />
                      </div>
                    )}
                </div>
                {kind === "Revisão do mapa" && (
                  <PortalLink
                    screen="C-08"
                    params={{ j: p.id, c: str(cycle.id) }}
                    className="lr-link"
                  >
                    {b === "waiting"
                      ? "Ver contexto"
                      : "Abrir no acompanhamento"}
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                )}
                {report ? (
                  <PortalLink
                    screen="C-07"
                    params={{ j: p.id, c: str(cycle.id) }}
                    className="lr-link"
                  >
                    {b === "waiting" ? "Ver contexto" : "Abrir na revisão"}
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                ) : (
                  !closedCycle &&
                  b !== "waiting" &&
                  openTask !== str(t.id) && (
                    <PortalLink
                      screen="C-06"
                      params={{
                        c: str(cycle.id),
                        ["item-cycle-review:" + str(cycle.id)]: str(t.id),
                      }}
                      className="lr-link"
                    >
                      Analisar
                      <Icon name="rate_review" size={16} />
                    </PortalLink>
                  )
                )}
              </li>
            );
          })}
        </ul>
      </Fold>

      <Fold
        id="lk-actions"
        title="Prazo e encerramento"
        icon="event_available"
        tone="tertiary"
      >
        <p className="lr-note">
          <Icon name="info" size={16} />
          Encerrar exige todas as tarefas concluídas. O prazo vencido não
          encerra o ciclo.
        </p>
        <CycleActions cycle={cycle} />
      </Fold>

      <Fold
        id="lk-history"
        title="Histórico do ciclo"
        icon="history"
        tone="green"
        count={list(cycle.history).length + 1}
      >
        <ol className="ls-history lk-history">
          <li>
            <p className="ls-history-meta">
              <time>
                {str(cycle.at) ? dateLabel(str(cycle.at)) : "Sem data"}
              </time>
              <span>Abertura do ciclo</span>
            </p>
            {str(cycle.author) && (
              <p className="ls-history-author">{str(cycle.author)}</p>
            )}
            <p>
              {n.total} tarefas geradas para as Jornadas elegíveis ·{" "}
              {kindTask(kind)}.
            </p>
          </li>
          {list(cycle.history).map((h, i) => (
            <li
              key={i}
              className={
                i === list(cycle.history).length - 1 ? "is-current" : ""
              }
            >
              <p className="ls-history-meta">
                <time>{dateLabel(str(h.at))}</time>
                <span>{str(h.action)}</span>
              </p>
              {str(h.author) && (
                <p className="ls-history-author">{str(h.author)}</p>
              )}
              <p>
                {str(h.reason)}
                {str(h.deadline)
                  ? " · Prazo: " + dateLabel(str(h.deadline))
                  : ""}
              </p>
            </li>
          ))}
        </ol>
      </Fold>
    </div>
  );
}

/**
 * Seção complementar recolhível (desktop e mobile). Usa `<details>`: o
 * conteúdo continua no documento (formulários, buscas e históricos), só a
 * apresentação fica recolhida. Abre sozinha quando a rota traz um item da
 * seção (`open` é o prefixo do parâmetro, por exemplo `item-mural`).
 */
export function Complement({
  id,
  title,
  icon,
  count,
  summary,
  open,
  children,
}: {
  id: string;
  title: string;
  icon: string;
  count?: number;
  summary: string;
  open?: string;
  children: ReactNode;
}) {
  const q = useSearchParams();
  const deep = !!open && [...q.keys()].some((k) => k.startsWith(open));
  return (
    <details className="lr-card lk-complement" id={id} open={deep || undefined}>
      <summary>
        <span className="lr-fold-icon tone-neutral" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <span className="lk-complement-text">
          <strong>{title}</strong>
          <small>{summary}</small>
        </span>
        {count !== undefined && <span className="lr-count">{count}</span>}
        <Icon name="expand_more" size={22} className="lk-complement-chevron" />
      </summary>
      <div className="lk-complement-body">{children}</div>
    </details>
  );
}
