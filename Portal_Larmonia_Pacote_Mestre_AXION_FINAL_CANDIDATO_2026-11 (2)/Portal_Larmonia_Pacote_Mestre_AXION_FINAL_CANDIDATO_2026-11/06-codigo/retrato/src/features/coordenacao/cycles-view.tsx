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
import { useState, type ReactNode } from "react";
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
import { CycleActions, TaskReviewForm } from "./closure";
import { Fold, Pill } from "./registry-ui";

const initial = { query: "", kind: "Todos", situation: "Todas" };
const uniq = (xs: string[]) => [...new Set(xs)];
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
  const chosen = q.get("c");
  const selected = cycles.find((c) => str(c.id) === chosen) || rows[0];
  return (
    <div className="lr-page lk-page lk-page--cycles">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow d-only">Rotina pedagógica · Ciclos</p>
          <h1 id="page-title" tabIndex={-1}>
            Ciclos Pedagógicos
          </h1>
          <p className="lr-lead">
            Organize nivelamentos, relatórios semestrais e revisões da Jornada.
            Abrir um ciclo gera as tarefas de cada Jornada elegível.
          </p>
        </div>
        <div className="lk-hero-side">
          <button
            type="button"
            className="lk-new"
            aria-expanded={creating}
            onClick={() => setCreating(!creating)}
          >
            <Icon name={creating ? "close" : "add_circle"} size={20} />
            {creating ? "Fechar novo ciclo" : "Novo ciclo"}
          </button>
        </div>
      </header>
      <p className="lk-summary">
        <span className="lr-tag tone-primary">
          {open} {open === 1 ? "ciclo aberto" : "ciclos abertos"}
        </span>
        <span className="lr-tag">
          {cycles.length - open}{" "}
          {cycles.length - open === 1 ? "ciclo encerrado" : "ciclos encerrados"}
        </span>
      </p>

      {creating && <CycleCreate personId={personId} />}

      <div className="lr-layout">
        <section className="lr-list" aria-labelledby="lk-list-title">
          <div className="lr-card lk-filters">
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
            <div className="lr-pills">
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
            </div>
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
            return (
              <article
                key={str(c.id)}
                className={`lr-row lk-cycle ${isSel ? "is-selected" : ""}`}
                data-cycle={str(c.id)}
              >
                <div className="lr-row-main">
                  <p className="lr-row-tags lk-tags">
                    <StateChip c={c} />
                    <span className="lr-tag">{kindName(str(c.kind))}</span>
                  </p>
                  <h2>{str(c.name)}</h2>
                  <p className="lr-row-sub">
                    <Icon name="event" size={15} />
                    Prazo: {dateLabel(str(c.deadline))}
                    {late(c) && <strong className="lk-late"> · vencido</strong>}
                  </p>
                  <p className="lk-mini">
                    {n.total} tarefas · {n.review} em revisão · {n.returned}{" "}
                    devolvidas · {n.done} concluídas
                  </p>
                </div>
                {isSel ? (
                  <span className="lr-selected" aria-current="true">
                    <Icon name="check_circle" size={16} />
                    Selecionado
                  </span>
                ) : (
                  <PortalLink
                    screen="C-06"
                    params={{ c: str(c.id) }}
                    className="lr-open"
                  >
                    Ver ciclo
                    <Icon name="chevron_right" size={18} />
                  </PortalLink>
                )}
              </article>
            );
          })}
          {!cycles.length && (
            <p className="lr-empty">
              Nenhum ciclo aberto ainda. Use “Novo ciclo” para configurar e
              abrir o primeiro.
            </p>
          )}
          {cycles.length > 0 && !rows.length && (
            <p className="lr-empty">Nenhum ciclo nesta seleção.</p>
          )}
        </section>
        {selected ? (
          <CycleDetail key={str(selected.id)} cycle={selected} />
        ) : (
          <div className="lr-detail" />
        )}
      </div>

      {extra && (
        <section className="lk-extra" aria-labelledby="lk-extra-title">
          <h2 id="lk-extra-title" className="lr-list-head">
            Seções complementares da Coordenação
          </h2>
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
    <section className="lr-card lk-create" aria-labelledby="lk-create-title">
      <div className="lr-fold-head">
        <span className="lr-fold-icon tone-primary" aria-hidden>
          <Icon name="add_task" size={20} />
        </span>
        <h2 id="lk-create-title">Configurar e abrir ciclo</h2>
      </div>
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
              <li key={k}>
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
    </section>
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
      "neutral",
    ],
    [
      "review",
      "Enviados · em revisão",
      report
        ? "Consultar na Revisão de Relatórios"
        : "Aguardando análise da Coordenação",
      "rate_review",
      "primary",
    ],
    ["returned", "Devolvidos", "Com orientação de ajuste", "undo", "secondary"],
    [
      "done",
      report ? "Aprovados" : "Concluídos",
      report ? `${n.delivered} entregues à família` : "Análise concluída",
      "task_alt",
      "neutral",
    ],
  ] as const;
  return (
    <div
      className="lr-detail"
      aria-label={"Ciclo selecionado: " + str(cycle.name)}
    >
      <section className="lr-card lk-head">
        <p className="lr-row-tags lk-tags">
          <StateChip c={cycle} />
          <span className="lr-tag">Tipo: {kindName(kind)}</span>
        </p>
        <h2 className="lr-profile-name">{str(cycle.name)}</h2>
        <dl className="lk-facts">
          <div>
            <dt>Tarefa gerada</dt>
            <dd>{kindTask(kind)}</dd>
          </div>
          <div className={late(cycle) ? "is-late" : ""}>
            <dt>Prazo</dt>
            <dd>
              {dateLabel(str(cycle.deadline))}
              {late(cycle) ? " · vencido" : ""}
            </dd>
          </div>
          <div>
            <dt>Abertura</dt>
            <dd>
              {str(cycle.at) ? dateLabel(str(cycle.at)) : "Não registrada"}
              {str(cycle.author) ? " · " + str(cycle.author) : ""}
            </dd>
          </div>
          <div>
            <dt>Público</dt>
            <dd>
              {n.total} {n.total === 1 ? "Jornada" : "Jornadas"} elegíveis
            </dd>
          </div>
        </dl>
      </section>

      <section className="lr-card" aria-labelledby="lk-board">
        <div className="lr-fold-head">
          <h2 id="lk-board">Quadro de tarefas geradas</h2>
          <span className="lr-tag">{n.total} tarefas vinculadas</span>
        </div>
        <p className="lr-note">
          Acompanhamento do envio e da revisão, a partir dos registros. Não mede
          produtividade docente.
        </p>
        <dl className="lk-board">
          {boxes.map(([key, label, help, icon, tone]) => (
            <div key={key} className={`tone-${tone}`} data-bucket={key}>
              <dt>
                {label}
                <Icon name={icon} size={18} />
              </dt>
              <dd>{n[key]}</dd>
              {/* A4: texto de apoio dentro de dd, para a lista de definição ser válida. */}
              <dd className="lk-board-help">{help}</dd>
            </div>
          ))}
        </dl>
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

      <Fold id="lk-actions" title="Prazo e encerramento" icon="tune">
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
