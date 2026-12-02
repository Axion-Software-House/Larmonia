"use client";
/**
 * C-02 · Central de Acompanhamento (composição Stitch final, desktop e mobile).
 *
 * Fonte funcional: os pedidos de apoio (`state.supports`), os mesmos que a
 * C-03 detalha. Nada é copiado: a C-03 abre o mesmo registro pelo `s`.
 * - VC-06 (CT-06): cada pedido aberto mostra o responsável principal na fila
 *   compartilhada ("Disponível na fila" ou "Em condução · conta") e, quando a
 *   conta em uso tem o núcleo, "Assumir". A coluna "Responsável" continua
 *   sendo o responsável pelo próximo passo registrado na decisão da C-03.
 * - Filas = `actor()` do domínio: "Ação da coordenação" (exibida como "Com a
 *   Coordenação"), "Aguardando professor" e "Encerrados".
 * - Situação = estado real do pedido; prioridade = prioridade da coordenação
 *   (e a urgência sinalizada pelo professor, quando ainda não há prioridade).
 * - Panorama: "Aguardando triagem" (com a Coordenação e sem prioridade
 *   definida, a mesma definição da C-01), "Em acompanhamento", "Aguardando
 *   complemento" (estado "Precisa de complemento") e "Prazo vencido" (o mesmo
 *   critério do filtro "Vencidos"). "Próximos do prazo" do Stitch não tem
 *   regra no domínio e não foi criado.
 * - Referência temporal: a Central compara prazos com a data atual, como já
 *   fazia antes da incorporação (filtro "Vencidos"). Ver docs.
 * Os filtros ficam no rascunho "coordination-queue" (preservados ao voltar da
 * C-03). Desktop pagina de 10 em 10; o mobile carrega mais na mesma lista.
 */
import { useState } from "react";
import { searchText } from "@/domain/collections";
import { personById } from "@/data/catalog";
import { actor, priorities, novelty, closed } from "@/domain/support";
import { forwardingStatus, openForwardingOf } from "@/domain/forwarding";
import type { Support } from "@/domain/models";
import { referenceDate, today } from "@/domain/records";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { teacherOf } from "@/features/coordenacao/directory";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { AssumeButton, QueueChip } from "@/features/coordenacao/queue-card";

const initial = {
  tab: "Ação da coordenação",
  search: "",
  priority: "Todas",
  owner: "Todos",
  sort: "Prioridade",
  page: 1,
  kind: "Todos",
  deadline: "Todos",
  situation: "Todas",
};
const TABS = [
  ["Ação da coordenação", "Com a Coordenação", "assignment_ind"],
  ["Aguardando professor", "Aguardando professor", "person_raised_hand"],
  ["Encerrados", "Encerrados", "check_circle"],
] as const;
export const queueLabel = (a: string) =>
  a === "Ação da coordenação" ? "Com a Coordenação" : a;
const months = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
export const shortDate = (d: string) =>
  d.slice(8, 10) + " " + months[Number(d.slice(5, 7)) - 1];
/** Data de referência do Portal para "Vencidos", "Hoje" e "Amanhã" (AUD-05). */
export const currentDate = referenceDate;
const nextDay = (d: string) => {
  const x = new Date(d + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() + 1);
  return x.toISOString().slice(0, 10);
};
export const isLate = (r: Support, now = currentDate()) =>
  !!r.deadline && r.deadline < now && !closed(r);
/** Professor que fez o pedido (autor do relato original). */
export const requester = (
  // Assinatura preservada para os chamadores; o estado não é mais lido.
  _state: Parameters<typeof teacherOf>[0],
  r: Support,
) => {
  // AUD-22: sem autor registrado no pedido, não presumir o titular atual.
  return (
    r.log.find((l) => l.kind === "request")?.author || "Autoria não informada"
  );
};
export const stateTone = (s: string) =>
  s === "Aguardando orientação" || s === "Reaberto"
    ? "secondary"
    : s === "Precisa de complemento"
      ? "tertiary"
      : s === "Concluído" || s === "Cancelado"
        ? "outline"
        : "primary";
export function PriorityChip({ r }: { r: Support }) {
  if (r.coordPriority === "Urgente" || r.coordPriority === "Alta")
    return (
      <span className="lq-chip lq-chip--priority">
        <Icon name="priority_high" size={13} />
        {r.coordPriority === "Urgente" ? "Urgente" : "Prioridade alta"}
      </span>
    );
  if (!r.coordPriority && r.priority === "É urgente")
    return (
      <span className="lq-chip lq-chip--priority">
        <Icon name="priority_high" size={13} />
        Urgência sinalizada pelo professor
      </span>
    );
  return null;
}
export function Deadline({ r }: { r: Support }) {
  const now = currentDate();
  if (!r.deadline)
    return <span className="lq-deadline is-empty">Sem prazo definido</span>;
  const late = isLate(r, now);
  const rel =
    r.deadline === now
      ? " (Hoje)"
      : r.deadline === nextDay(now)
        ? " (Amanhã)"
        : "";
  return (
    <span className={`lq-deadline ${late ? "is-late" : ""}`}>
      <Icon name={late ? "event_busy" : "event"} size={15} />
      {late ? "Vencido · " : ""}
      {shortDate(r.deadline)}
      {rel}
    </span>
  );
}

export function SupportQueue() {
  const { state } = usePortal();
  const { value, save, error } = useDraft("coordination-queue", initial);
  const v = { ...initial, ...value };
  const [filtersOpen, setFiltersOpen] = useState(false);
  const now = currentDate();
  const owners = [
    "Todos",
    "Sem responsável",
    ...new Set(
      state.supports.map((s) => s.responsible).filter((s): s is string => !!s),
    ),
  ];
  const inTab = state.supports.filter((r) => actor(r) === v.tab);
  const situations = ["Todas", ...new Set(inTab.map((r) => r.state))];
  const query = searchText(v.search);
  const rows = inTab
    .filter(
      (r) =>
        (v.situation === "Todas" || r.state === v.situation) &&
        (v.kind === "Todos" || r.kind === v.kind) &&
        (v.deadline === "Todos" ||
          (v.deadline === "Sem prazo" ? !r.deadline : isLate(r, now))) &&
        (v.priority === "Todas" ||
          (r.coordPriority || "A definir") === v.priority) &&
        (v.owner === "Todos" ||
          (r.responsible || "Sem responsável") === v.owner) &&
        searchText(
          [
            personById(r.person)?.name,
            personById(r.person)?.instrument,
            r.kind,
            r.log[0]?.author,
            requester(state, r),
            r.id,
          ].join(" "),
        ).includes(query),
    )
    .sort((a, b) => {
      if (v.sort === "Prazo")
        return (a.deadline || "9999").localeCompare(b.deadline || "9999");
      if (v.sort === "Mais antigos")
        return (a.log[0]?.at || "").localeCompare(b.log[0]?.at || "");
      const rank: Record<string, number> = {
        Urgente: 0,
        Alta: 1,
        Regular: 2,
        "A definir": 3,
      };
      return (
        (rank[a.coordPriority || "A definir"] ?? 3) -
          (rank[b.coordPriority || "A definir"] ?? 3) ||
        (a.deadline || "9999").localeCompare(b.deadline || "9999")
      );
    });
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const page = Math.min(v.page, pages);
  const set = (patch: Partial<typeof initial>) =>
    save({ ...v, page: 1, ...patch });
  const coord = state.supports.filter(
    (s) => actor(s) === "Ação da coordenação",
  );
  const panorama = [
    {
      label: "Aguardando triagem",
      tone: "secondary",
      count: coord.filter((s) => !s.coordPriority).length,
      apply: () =>
        set({ ...initial, tab: "Ação da coordenação", priority: "A definir" }),
    },
    {
      label: "Em acompanhamento",
      tone: "primary",
      count: state.supports.filter((s) => s.state === "Em acompanhamento")
        .length,
      apply: () =>
        set({
          ...initial,
          tab: "Ação da coordenação",
          situation: "Em acompanhamento",
        }),
    },
    {
      label: "Aguardando complemento",
      tone: "tertiary",
      count: state.supports.filter((s) => s.state === "Precisa de complemento")
        .length,
      apply: () =>
        set({
          ...initial,
          tab: "Aguardando professor",
          situation: "Precisa de complemento",
        }),
    },
    {
      label: "Prazo vencido",
      tone: "error",
      count: state.supports.filter((s) => isLate(s, now)).length,
      apply: () => set({ ...v, deadline: "Vencidos" }),
    },
  ];
  const activeFilters = [
    v.situation !== "Todas",
    v.kind !== "Todos",
    v.priority !== "Todas",
    v.owner !== "Todos",
    v.deadline !== "Todos",
  ].filter(Boolean).length;
  const closedCount = state.supports.filter(
    (s) => actor(s) === "Encerrados",
  ).length;
  const shown = rows.slice(0, page * 10);
  const period = `${Number(today.slice(5, 7)) > 6 ? 2 : 1}º semestre · ${today.slice(0, 4)}`;
  const pill = (
    label: string,
    val: string,
    options: readonly string[],
    key: keyof typeof initial,
    shownLabel = label,
  ) => (
    <label className="lq-pill">
      <span>{shownLabel}:</span>
      <select
        aria-label={label}
        value={val}
        onChange={(e) => set({ [key]: e.target.value })}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Icon name="arrow_drop_down" size={16} />
    </label>
  );
  return (
    <div className="lq-page">
      <header className="lq-hero">
        <div>
          <p className="lq-eyebrow d-only">
            <strong>Coordenação Pedagógica</strong>
            <span aria-hidden>·</span>
            <span>Central de Acompanhamento</span>
          </p>
          <p className="lq-eyebrow-m m-only">Coordenação · {period}</p>
          <h1 id="page-title" tabIndex={-1}>
            Central de Acompanhamento
          </h1>
          <p className="lq-lead">
            Organize situações que precisam de leitura, decisão ou continuidade.
          </p>
        </div>
        <span className="lq-period d-only">
          <Icon name="calendar_today" size={18} />
          {period}
        </span>
      </header>

      <section className="lq-panorama" aria-label="Resumo dos pedidos">
        <span className="lq-panorama-label d-only">
          <Icon name="tune" size={18} />
          Panorama
        </span>
        <div className="lq-panorama-list">
          {panorama.map((p) => (
            <button
              type="button"
              key={p.label}
              className={`lq-stat tone-${p.tone}`}
              onClick={p.apply}
            >
              <span className="lq-dot" aria-hidden />
              <span>{p.label}</span>
              <strong>{p.count}</strong>
            </button>
          ))}
        </div>
      </section>

      <div className="lq-tabs" role="group" aria-label="Quem precisa agir">
        {TABS.map(([t, label, icon]) => {
          const count = state.supports.filter((s) => actor(s) === t).length;
          return (
            <button
              key={t}
              type="button"
              aria-pressed={v.tab === t}
              onClick={() => set({ ...initial, search: v.search, tab: t })}
            >
              <Icon name={icon} size={18} className="d-only" />
              <span>{label}</span>
              <span className="tab-count">{count}</span>
            </button>
          );
        })}
      </div>

      <section className="lq-filters" aria-label="Filtros dos pedidos">
        <label className="lq-search">
          <Icon name="search" size={20} />
          <input
            type="search"
            aria-label="Aluno, professor, assunto ou protocolo"
            placeholder="Buscar por aluno, professor, assunto ou protocolo..."
            value={v.search}
            onChange={(e) => set({ search: e.target.value })}
          />
        </label>
        <div className="lq-filter-bar m-only">
          <button
            type="button"
            className="lq-filter-toggle"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <Icon name="tune" size={18} />
            Filtros
            {activeFilters > 0 && (
              <span className="lq-badge">{activeFilters}</span>
            )}
          </button>
          {pill(
            "Ordenar por",
            v.sort,
            ["Prioridade", "Prazo", "Mais antigos"],
            "sort",
            "Ordenar",
          )}
        </div>
        <div className={`lq-pills ${filtersOpen ? "is-open" : ""}`}>
          {pill("Situação", v.situation, situations, "situation")}
          {pill(
            "Assunto",
            v.kind,
            ["Todos", ...new Set(state.supports.map((s) => s.kind))],
            "kind",
          )}
          {pill(
            "Prioridade da coordenação",
            v.priority,
            ["Todas", ...priorities],
            "priority",
            "Prioridade",
          )}
          {pill("Responsável", v.owner, owners, "owner")}
          {pill(
            "Prazo",
            v.deadline,
            ["Todos", "Vencidos", "Sem prazo"],
            "deadline",
          )}
          <span className="d-only lq-pill-sep" aria-hidden />
          <span className="d-only">
            {pill(
              "Ordenar por",
              v.sort,
              ["Prioridade", "Prazo", "Mais antigos"],
              "sort",
              "Ordenar",
            )}
          </span>
          {activeFilters > 0 && (
            <button
              type="button"
              className="lq-clear"
              onClick={() => save({ ...initial, tab: v.tab })}
            >
              Limpar filtros
            </button>
          )}
        </div>
      </section>
      {error && <p role="alert">{error}</p>}

      <section className="lq-list" aria-label={queueLabel(v.tab)}>
        {shown.map((r, i) => {
          const p = personById(r.person);
          const nov = novelty(state, r);
          // Marca do encaminhamento institucional (B2.2): não substitui
          // "Novo pedido" nem "Novo retorno" nem a situação do pedido.
          const fw = openForwardingOf(state, r.id);
          return (
            <article
              key={r.id}
              className={i < (page - 1) * 10 ? "lq-row lq-prev" : "lq-row"}
              data-priority={r.coordPriority || undefined}
              data-support={r.id}
            >
              <span className="lq-row-icon" aria-hidden>
                <Icon name="help_center" size={20} />
              </span>
              <div className="lq-row-main">
                <p className="lq-row-tags">
                  <span className="lq-chip lq-chip--type">Pedido de apoio</span>
                  <span className="lq-chip lq-chip--state m-only">
                    {r.state}
                  </span>
                  <PriorityChip r={r} />
                  {nov && <span className="lq-chip lq-chip--new">{nov}</span>}
                  {fw && (
                    <span className="lq-chip lq-chip--forwarding">
                      Encaminhamento da Direção · {forwardingStatus(fw)}
                    </span>
                  )}
                  {/* VC-06 · CT-06: responsável identificado na fila compartilhada. */}
                  {!closed(r) && <QueueChip r={r} />}
                </p>
                <h2>
                  {p?.name || "Jornada"}
                  {p && <span> · {p.instrument}</span>}
                </h2>
                <p className="lq-row-teacher">
                  <Icon name="school" size={16} className="m-only" />
                  <span className="d-only">Docente: </span>
                  {requester(state, r)}
                </p>
                <p className="lq-row-text">{r.kind}</p>
                <AssumeButton r={r} />
              </div>
              <div className="lq-row-meta">
                <span className="d-only">
                  <small>Situação</small>
                  <span className={`lq-state tone-${stateTone(r.state)}`}>
                    <span className="lq-dot" aria-hidden />
                    {r.state}
                  </span>
                </span>
                <span className="lq-meta-owner">
                  <small className="d-only">Responsável</small>
                  <span className={r.responsible ? "" : "is-empty"}>
                    <span className="m-only">Resp: </span>
                    {r.responsible || "Sem responsável definido"}
                  </span>
                </span>
                <span className="lq-meta-deadline">
                  <small className="lq-meta-label">Prazo</small>
                  <Deadline r={r} />
                </span>
              </div>
              <PortalLink
                screen="C-03"
                params={{ j: r.person, s: r.id }}
                className="lq-open"
              >
                Ver situação
                <Icon name="arrow_forward" size={18} />
              </PortalLink>
            </article>
          );
        })}
        {!rows.length && (
          <p className="lq-empty">
            Nenhum pedido nesta seleção. Confira as outras filas ou limpe os
            filtros.
          </p>
        )}
      </section>

      <nav className="lq-foot d-only" aria-label="Paginação de pedidos">
        <span className="lq-foot-text">
          <span role="status">
            Mostrando{" "}
            <strong>
              {rows.length ? (page - 1) * 10 + 1 : 0}–
              {Math.min(page * 10, rows.length)}
            </strong>{" "}
            de <strong>{rows.length}</strong> pedidos
          </span>
          {v.tab !== "Encerrados" && (
            <button
              type="button"
              className="lq-link"
              onClick={() => set({ ...initial, tab: "Encerrados" })}
            >
              Ver pedidos encerrados ({closedCount})
              <Icon name="arrow_forward" size={16} />
            </button>
          )}
        </span>
        <span className="lq-pages">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => save({ ...v, page: page - 1 })}
          >
            <Icon name="chevron_left" size={18} />
            Anterior
          </button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              type="button"
              key={n}
              aria-current={n === page ? "page" : undefined}
              className="lq-page-n"
              onClick={() => save({ ...v, page: n })}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            disabled={page === pages}
            onClick={() => save({ ...v, page: page + 1 })}
          >
            Próxima
            <Icon name="chevron_right" size={18} />
          </button>
        </span>
      </nav>
      <div className="lq-more m-only">
        {shown.length < rows.length && (
          <button
            type="button"
            className="lq-load"
            onClick={() => save({ ...v, page: page + 1 })}
          >
            <Icon name="expand_circle_down" size={20} />
            Carregar mais pedidos ({rows.length - shown.length} restantes)
          </button>
        )}
        <p>
          Exibindo {shown.length} de {rows.length} pedidos
        </p>
        {v.tab !== "Encerrados" && (
          <button
            type="button"
            className="lq-link"
            onClick={() => set({ ...initial, tab: "Encerrados" })}
          >
            Ver pedidos encerrados ({closedCount})
          </button>
        )}
      </div>
    </div>
  );
}
