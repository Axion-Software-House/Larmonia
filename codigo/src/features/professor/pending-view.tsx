"use client";
/**
 * P-11 · Pendências (composição Stitch).
 * Lista derivada de attention(): a mesma fonte de estado da P-01 e dos fluxos
 * de origem. Não há "marcar como resolvido": a pendência some quando o fluxo
 * original é concluído (registro salvo, relatório reenviado, etc.).
 * As duas referências mobile do Stitch são estados da mesma tela (lista
 * completa e lista filtrada), não rotas separadas.
 */
import { useState } from "react";
import { people, personById, occurrences } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { dateLabel, schedule } from "@/domain/selectors";
import { author } from "@/domain/records";
import { teacherAttention } from "@/domain/responsibility";
import { pageSlice, searchText } from "@/domain/collections";
import type { Attention, Occurrence } from "@/domain/models";
import { Pagination } from "@/components/molecules/pagination";
import { RecordTitle, SoftChip } from "@/components/molecules/record-layout";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";

/** Categorias por fluxo de origem (derivadas da tela de destino). */
const categories: Record<
  string,
  { label: string; icon: string; tone: string; action: string }
> = {
  aula: {
    label: "Registros de aula",
    icon: "edit_note",
    tone: "orange",
    action: "Registrar aula",
  },
  apoio: {
    label: "Orientações e pedidos",
    icon: "forum",
    tone: "blue",
    action: "Responder",
  },
  relatorio: {
    label: "Relatórios",
    icon: "description",
    tone: "orange",
    action: "Abrir relatório",
  },
  mapa: {
    label: "Nivelamento",
    icon: "tune",
    tone: "yellow",
    action: "Revisar mapa",
  },
  momento: {
    label: "Momento Atual",
    icon: "psychology",
    tone: "blue",
    action: "Revisar Momento Atual",
  },
  experiencia: {
    label: "Experiências",
    icon: "celebration",
    tone: "yellow",
    action: "Informar repertório",
  },
  orientacao: {
    label: "Orientações para leitura",
    icon: "lightbulb",
    tone: "blue",
    action: "Ler orientação",
  },
};
const categoryOf = (a: Attention) =>
  a.screen === "P-04" || a.screen === "P-10"
    ? "aula"
    : a.screen === "P-06"
      ? a.pending
        ? "apoio"
        : "orientacao"
      : a.screen === "P-09"
        ? "relatorio"
        : a.screen === "P-08"
          ? "mapa"
          : a.screen === "P-05"
            ? "momento"
            : a.screen === "P-07"
              ? "experiencia"
              : "orientacao";
const actionLabel = (a: Attention) =>
  a.title === "Complementar pedido"
    ? "Complementar pedido"
    : a.title === "Responder à orientação"
      ? "Responder orientação"
      : a.title === "Ajustar relatório"
        ? "Ajustar relatório"
        : categories[categoryOf(a)].action;

function PendingCard({ a, o }: { a: Attention; o?: Occurrence }) {
  const cat = categories[categoryOf(a)];
  const person = a.person ? personById(a.person) : undefined;
  const [name, ...rest] = a.note.split(" · ");
  const meta = o
    ? [
        person?.instrument,
        o.members.length > 1 ? o.name : "",
        dateLabel(o.date) + " · " + o.time,
        o.substitute ? "Substituição" : "",
      ]
        .filter(Boolean)
        .join(" · ")
    : [person?.instrument, ...rest.filter((r) => r !== person?.instrument)]
        .filter(Boolean)
        .join(" · ");
  return (
    <article className="lp-rec-card lp-pend-card">
      <span className={`lp-pend-icon tone-${cat.tone}`} aria-hidden>
        <Icon name={cat.icon} size={22} />
      </span>
      <div className="lp-pend-body">
        <span className="lp-pend-kicker">{a.title}</span>
        <strong className="lp-pend-name">{name}</strong>
        {meta && <span className="lp-pend-meta">{meta}</span>}
      </div>
      <div className="lp-pend-actions">
        {a.person && a.screen !== "P-03" && (
          <PortalLink
            screen="P-03"
            params={{ j: a.person }}
            className="lp-rec-soft-button d-only"
          >
            Abrir jornada
          </PortalLink>
        )}
        <PortalLink
          screen={a.screen}
          params={{ j: a.person, o: a.occurrence, s: a.support }}
          className="lp-rec-primary lp-pend-go"
        >
          {actionLabel(a)}
          <Icon name="arrow_forward" size={18} />
        </PortalLink>
      </div>
    </article>
  );
}

export function PendingView() {
  const { state } = usePortal();
  const rows = schedule(state, occurrences);
  // Pendências do professor: aula pela aula, demais pela titularidade atual.
  const all = teacherAttention(state, people, rows, author);
  const items = all.filter((a) => a.pending);
  const allNews = all.filter((a) => !a.pending);
  // Mesma chave de filtros da lista anterior (rascunho de filtros preservado).
  const view = useDraft("collection:teacher-pending", {
    query: "",
    filters: {} as Record<string, string>,
    page: 1,
  });
  const { query, filters, page: requested } = view.value;
  const cat = filters.category || "";
  const matches = (a: Attention) =>
    searchText(a.title + " " + a.note).includes(searchText(query));
  const found = items.filter(matches);
  const news = allNews.filter(matches);
  const shown = found.filter((a) => !cat || categoryOf(a) === cat);
  const page = pageSlice(shown, requested);
  const counts = Object.keys(categories)
    .map((k) => [k, found.filter((a) => categoryOf(a) === k).length] as const)
    .filter(([, n]) => n > 0);
  const occ = (a: Attention) => rows.find((o) => o.id === a.occurrence);
  const groups = Object.keys(categories)
    .map((k) => [k, page.rows.filter((a) => categoryOf(a) === k)] as const)
    .filter(([, list]) => list.length);
  const set = (patch: Partial<typeof view.value>) =>
    view.save({ ...view.value, page: 1, ...patch });
  return (
    <div className="lp-rec lp-rec-pend ds-scope">
      <RecordTitle
        title="Pendências"
        lead="Ações reais que precisam da sua atenção para a continuidade pedagógica. Cada pendência se resolve no próprio fluxo de origem."
        side={
          <a className="lp-rec-soft-button" href="#pend-drafts">
            <Icon name="edit_document" size={18} />
            Rascunhos
          </a>
        }
      />
      <div className="lp-rec-card lp-pend-controls">
        <SoftChip tone="blue" dot>
          {items.length === 1 ? "1 pendência" : items.length + " pendências"}
        </SoftChip>
        <label className="ds-search lp-pend-search">
          <Icon name="search" size={20} />
          <span className="visually-hidden">Buscar aluno ou pendência</span>
          <input
            type="search"
            placeholder="Buscar aluno ou pendência"
            value={query}
            onChange={(e) => set({ query: e.target.value })}
          />
        </label>
        <div
          className="lp-pend-filters"
          role="group"
          aria-label="Filtrar por tipo de pendência"
        >
          <button
            type="button"
            aria-pressed={!cat}
            onClick={() => set({ filters: {} })}
          >
            Todas ({found.length})
          </button>
          {counts.map(([k, n]) => (
            <button
              type="button"
              key={k}
              aria-pressed={cat === k}
              onClick={() => set({ filters: { category: k } })}
            >
              {categories[k].label} ({n})
            </button>
          ))}
        </div>
      </div>

      {groups.map(([k, list]) => (
        <section
          className="lp-pend-group"
          key={k}
          aria-labelledby={"pend-" + k}
        >
          <div className="lp-pend-group-head">
            <h2 id={"pend-" + k}>
              <span
                className={`lp-dot tone-${categories[k].tone}`}
                aria-hidden
              />
              {categories[k].label}
            </h2>
            <span className="lp-rec-muted">
              {list.length === 1 ? "1 pendência" : list.length + " pendências"}
            </span>
          </div>
          <div className="lp-pend-list">
            {(cat ? list : list.slice(0, 3)).map((a) => (
              <PendingCard key={a.id} a={a} o={occ(a)} />
            ))}
          </div>
          {!cat && list.length > 3 && (
            <details className="lp-pend-more">
              <summary>
                Mostrar mais {list.length - 3}{" "}
                {list.length - 3 === 1 ? "pendência" : "pendências"} de{" "}
                {categories[k].label}
                <Icon name="expand_more" size={18} />
              </summary>
              <div className="lp-pend-list">
                {list.slice(3).map((a) => (
                  <PendingCard key={a.id} a={a} o={occ(a)} />
                ))}
              </div>
            </details>
          )}
        </section>
      ))}
      {!shown.length && (
        <div className="lp-rec-card lp-pend-empty">
          <Icon name="task_alt" size={28} />
          <p>
            {items.length
              ? "Nenhuma pendência com esta busca ou filtro."
              : "Nenhuma pendência no momento."}
          </p>
          {(query || cat) && (
            <button
              type="button"
              className="lp-rec-soft-button"
              onClick={() => set({ query: "", filters: {} })}
            >
              Limpar busca e filtro
            </button>
          )}
        </div>
      )}
      {page.pages > 1 && (
        <Pagination
          {...page}
          label="pendências"
          onPage={(p) => view.save({ ...view.value, page: p })}
        />
      )}

      {news.length > 0 && (
        <details className="lp-rec-card lp-pend-news">
          <summary>
            <span className="lp-pend-icon tone-blue" aria-hidden>
              <Icon name="lightbulb" size={20} />
            </span>
            <span className="lp-pend-news-title">
              <strong>Novas orientações para leitura ({news.length})</strong>
              <small>
                Não são pendências: ficam aqui até a leitura, como no Início.
              </small>
            </span>
            <Icon name="expand_more" size={20} className="lp-ctx-caret" />
          </summary>
          <div className="lp-pend-list">
            {news.map((a) => (
              <PendingCard key={a.id} a={a} />
            ))}
          </div>
        </details>
      )}

      <section
        className="lp-rec-card lp-pend-drafts"
        id="pend-drafts"
        aria-labelledby="pend-drafts-title"
      >
        <h2 id="pend-drafts-title">
          <Icon name="edit_document" size={20} />
          Rascunhos em andamento
        </h2>
        <p className="lp-rec-muted">
          Os formulários preservam o que você preencheu ao trocar de tela.
          Retomar abre exatamente o mesmo registro.
        </p>
        <DraftRows />
      </section>
    </div>
  );
}

const draftRoutes: Record<string, [string, string]> = {
  lesson: ["P-04", "Registro de aula"],
  moment: ["P-05", "Momento Atual"],
  report: ["P-09", "Relatório"],
  map: ["P-08", "Mapa"],
  evolution: ["P-16", "Evolução"],
  issue: ["P-14", "Inconsistência"],
  experience: ["P-07", "Experiência"],
};
/** Mesma regra da lista anterior de rascunhos (chaves da sessão). */
function DraftRows() {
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
  if (!keys.length)
    return <p className="lp-rec-muted">Nenhum rascunho nesta sessão.</p>;
  return (
    <ul className="lp-pend-drafts-list">
      {keys.map((k) => {
        const parts = k.replace("larmonia-next-draft:", "").split(":");
        const [route, label] = draftRoutes[parts[0]] || ["P-03", "Registro"];
        const o = occurrences.find((o) => o.id === parts[1]);
        return (
          <li key={k}>
            <span>
              <strong>{label}</strong> ·{" "}
              {personById(o?.members[0] || parts[1])?.name}
            </span>
            <PortalLink
              screen={o?.substitute ? "P-10" : route}
              params={{ j: o?.members[0] || parts[1], o: o?.id }}
              className="lp-link"
            >
              Retomar rascunho
              <Icon name="arrow_forward" size={16} />
            </PortalLink>
          </li>
        );
      })}
    </ul>
  );
}
