"use client";
/**
 * P-11 · Pendências — no padrão visual do novo Início do Professor
 * (06/12/2026, aprovado pela Direção): cartão de cabeçalho, números por tipo,
 * gráfico de pendências por tipo e cartões padronizados com as ações lado a
 * lado. Composição anterior: Stitch. Desde 07/12/2026 abre em lista por
 * padrão, com opção de cartões (mesmo seletor da P-02).
 * F2 (09/12/2026): lista de GET /api/professor/pendencias/, a mesma fonte da
 * P-01, P-02 e P-18, com as regras de attention() no servidor; aulas da
 * agenda do servidor para data, horário e participantes. A mesma fonte dos fluxos
 * de origem. Não há "marcar como resolvido": a pendência some quando o fluxo
 * original é concluído (registro salvo, relatório reenviado, etc.).
 * As duas referências mobile do Stitch são estados da mesma tela (lista
 * completa e lista filtrada), não rotas separadas.
 */
import { createContext, useContext, useState } from "react";
import { useDraft } from "@/infrastructure/use-draft";
import { dateLabel, moveDay } from "@/domain/selectors";
import { pessoasDasJornadas, type PessoaDaJornada } from "@/domain/professor-servidor";
import {
  EsperaServidor,
  useAgendaProfessor,
  useJornadasProfessor,
  usePendenciasProfessor,
} from "./servidor";
import { pageSlice, searchText } from "@/domain/collections";
import type { Attention, Occurrence } from "@/domain/models";
import { Pagination } from "@/components/molecules/pagination";
import { Empty } from "@/components/molecules/section";
import { Dropdown } from "@/components/molecules/dropdown";
import { AdjustButton, AdjustPanel, adjustGroups } from "@/components/molecules/adjust-filters";
import { RankedBars } from "@/components/organisms/charts";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { dayLabel } from "@/domain/selectors";
import { PortalLink } from "@/components/atoms/portal-link";
import { useLessonModal, type LessonTarget } from "./lesson-modal";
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

const TONE: Record<string, string> = { orange: "coral", blue: "blue", yellow: "yellow" };
/** Visualização no painel de Ajustes (só aparência). */
const LAYOUTS = { list: "Lista", cards: "Cartões" } as const;

/** P-04/P-10 abrem em modal sobre Pendências; as demais telas seguem como link. */
type OpenLesson = (t: LessonTarget) => void;
function PendingAction({
  a,
  o,
  openLesson,
}: {
  a: Attention;
  o?: Occurrence;
  openLesson: OpenLesson;
}) {
  if ((a.screen === "P-04" || a.screen === "P-10") && a.occurrence && a.person)
    return (
      <button
        type="button"
        className="tv-btn tv-btn-primary"
        aria-haspopup="dialog"
        onClick={() =>
          openLesson({
            j: a.person as string,
            o: a.occurrence as string,
            g: o?.group,
            substitution: a.screen === "P-10" || !!o?.substitute,
          })
        }
      >
        {actionLabel(a)}
        <Icon name="arrow_forward" size={18} />
      </button>
    );
  return (
    <PortalLink
      screen={a.screen}
      params={{ j: a.person, o: a.occurrence, s: a.support }}
      className="tv-btn tv-btn-primary"
    >
      {actionLabel(a)}
      <Icon name="arrow_forward" size={18} />
    </PortalLink>
  );
}

/** Nome, instrumento e núcleo por Jornada (servidor). */
const Pessoas = createContext<Map<string, PessoaDaJornada>>(new Map());

/** Informações comuns a cartão e linha. */
function describe(a: Attention, o: Occurrence | undefined, pessoas: Map<string, PessoaDaJornada>) {
  const cat = categories[categoryOf(a)];
  const person = a.person ? pessoas.get(a.person) : undefined;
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
  const journey = !!a.person && a.screen !== "P-03";
  return { cat, name, meta, journey };
}

function PendingCard({
  a,
  o,
  index = 0,
  openLesson,
}: {
  a: Attention;
  o?: Occurrence;
  index?: number;
  openLesson: OpenLesson;
}) {
  const { cat, name, meta, journey } = describe(a, o, useContext(Pessoas));
  return (
    <article
      className={`tp-card tone-${TONE[cat.tone] || "blue"}`}
      style={{ ["--i" as string]: Math.min(index, 8) }}
    >
      <header className="tp-card-head">
        <span className="tp-card-icon" aria-hidden>
          <Icon name={cat.icon} size={22} />
        </span>
        <div className="tp-card-id">
          <span className="tp-card-kicker">{a.title}</span>
          <h3>{name}</h3>
        </div>
      </header>
      {meta && (
        <p className="tp-card-meta">
          <Icon name={o ? "schedule" : "info"} size={16} />
          {meta}
        </p>
      )}
      {/* Ações lado a lado e do mesmo tamanho (padrão da P-02 e da P-18). */}
      <footer className={`tp-actions ${journey ? "" : "is-single"}`}>
        {journey && (
          <PortalLink screen="P-03" params={{ j: a.person }} className="tv-btn tv-btn-ghost">
            <Icon name="auto_stories" size={18} />
            Abrir jornada
          </PortalLink>
        )}
        <PendingAction a={a} o={o} openLesson={openLesson} />
      </footer>
    </article>
  );
}

/** Linha da lista: mesma informação e mesmas ações do cartão, em faixa compacta. */
function PendingRow({
  a,
  o,
  index = 0,
  openLesson,
}: {
  a: Attention;
  o?: Occurrence;
  index?: number;
  openLesson: OpenLesson;
}) {
  const { cat, name, meta, journey } = describe(a, o, useContext(Pessoas));
  return (
    <li
      className={`tp-row tone-${TONE[cat.tone] || "blue"}`}
      style={{ ["--i" as string]: Math.min(index, 8) }}
    >
      <span className="tp-card-icon" aria-hidden>
        <Icon name={cat.icon} size={20} />
      </span>
      <div className="tp-row-main">
        <span className="tp-card-kicker">{a.title}</span>
        <strong className="tp-row-title">{name}</strong>
        {meta && <span className="tp-row-meta">{meta}</span>}
      </div>
      <div className="tp-row-actions">
        {journey && (
          <PortalLink
            screen="P-03"
            params={{ j: a.person }}
            className="tv-btn tv-btn-ghost"
            title="Abrir jornada"
          >
            <Icon name="auto_stories" size={18} />
            <span className="tp-row-text">Abrir jornada</span>
          </PortalLink>
        )}
        <PendingAction a={a} o={o} openLesson={openLesson} />
      </div>
    </li>
  );
}

/** Pendências em lista (padrão) ou em cartões. */
function PendingItems({
  list,
  layout,
  occ,
  openLesson,
}: {
  list: Attention[];
  layout: "list" | "cards";
  occ: (a: Attention) => Occurrence | undefined;
  openLesson: OpenLesson;
}) {
  return layout === "cards" ? (
    <div className="tp-cards">
      {list.map((a, i) => (
        <PendingCard key={a.id} a={a} o={occ(a)} index={i} openLesson={openLesson} />
      ))}
    </div>
  ) : (
    <ul className="tp-rows">
      {list.map((a, i) => (
        <PendingRow key={a.id} a={a} o={occ(a)} index={i} openLesson={openLesson} />
      ))}
    </ul>
  );
}

export function PendingView() {
  const hoje = useHojeServidor();
  const pend = usePendenciasProfessor();
  const jornadas = useJornadasProfessor();
  const ref = hoje?.iso || pend.dados?.dataReferencia || "";
  // Aulas recentes (até 8 semanas) para data, horário e participantes.
  const agenda = useAgendaProfessor(ref ? { de: moveDay(ref, -55), ate: moveDay(ref, 6) } : null);
  const reler = () => {
    pend.recarregar();
    agenda.recarregar();
  };
  const lessonModal = useLessonModal({ onChanged: reler });
  const rows = agenda.aulas;
  const pessoas = pessoasDasJornadas(jornadas.dados?.jornadas ?? [], agenda.dados?.aulas ?? []);
  // Pendências do professor: aula pela aula, demais pela titularidade atual
  // (regra do servidor).
  const all = pend.itens;
  const items = all.filter((a) => a.pending);
  const allNews = all.filter((a) => !a.pending);
  // Mesma chave de filtros da lista anterior (rascunho de filtros preservado).
  const view = useDraft("collection:teacher-pending", {
    query: "",
    filters: {} as Record<string, string>,
    page: 1,
    layout: "list",
  });
  const { query, filters, page: requested } = view.value;
  // Lista por padrão (pedido do responsável pelo projeto, 07/12/2026);
  // rascunhos antigos, sem a escolha, também abrem em lista.
  const layout = view.value.layout === "cards" ? "cards" : "list";
  const [adjust, setAdjust] = useState(false);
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
  const byType = counts.map(([k, n]) => ({ label: categories[k].label, value: n }));
  const countOf = (k: string) => items.filter((a) => categoryOf(a) === k).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const espera = EsperaServidor({
    leituras: [pend, jornadas, agenda],
    title: "Pendências",
    label: "Abrindo suas pendências…",
  });
  if (espera) return espera;
  return (
    <Pessoas.Provider value={pessoas}>
    <div className="tp-pending ds-scope">
      <header className="tv-welcome tp-head">
        <div className="tv-welcome-text">
          <p className="tv-eyebrow">
            <span className="tv-eyebrow-dot" aria-hidden />
            {hoje === undefined ? "\u00a0" : (hoje?.rotulo ?? dayLabel(ref))}
          </p>
          <h1 id="page-title" tabIndex={-1}>
            Pendências
          </h1>
          <p className="tv-lead">
            Você tem <strong>{plural(items.length, "pendência", "pendências")}</strong> para a continuidade
            pedagógica. Cada uma se resolve no próprio fluxo de origem.
          </p>
          <div className="tv-welcome-actions">
            <PortalLink screen="P-18" className="tv-btn tv-btn-ghost">
              <Icon name="calendar_month" size={18} />
              Abrir agenda
            </PortalLink>
          </div>
        </div>
        <div className="tv-welcome-art" aria-hidden>
          <span className="tv-welcome-halo" />
          <img className="tv-art-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
          <img className="tv-art-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
          <img className="tv-art-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
        </div>
      </header>

      <section className="tv-kpis" aria-label="Resumo das pendências">
        <div className="tv-kpi tone-coral">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="assignment_late" size={22} />
          </span>
          <span className="tv-kpi-value">{items.length}</span>
          <span className="tv-kpi-label">{items.length === 1 ? "Pendência" : "Pendências"}</span>
          <span className="tv-kpi-note">Em todos os fluxos</span>
        </div>
        <div className="tv-kpi tone-blue">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="edit_note" size={22} />
          </span>
          <span className="tv-kpi-value">{countOf("aula")}</span>
          <span className="tv-kpi-label">{countOf("aula") === 1 ? "Registro de aula" : "Registros de aula"}</span>
          <span className="tv-kpi-note">Aulas aguardando registro</span>
        </div>
        <div className="tv-kpi tone-yellow">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="tune" size={22} />
          </span>
          <span className="tv-kpi-value">{countOf("mapa")}</span>
          <span className="tv-kpi-label">Nivelamento</span>
          <span className="tv-kpi-note">Mapas para avaliar ou revisar</span>
        </div>
        <div className="tv-kpi tone-soft">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="lightbulb" size={22} />
          </span>
          <span className="tv-kpi-value">{allNews.length}</span>
          <span className="tv-kpi-label">{allNews.length === 1 ? "Orientação nova" : "Orientações novas"}</span>
          <span className="tv-kpi-note">Para leitura (não é pendência)</span>
        </div>
      </section>

      <div className="tp-grid">
        <div className="tp-main">
          <section className="tv-card tp-controls ct-adjust-host" aria-label="Busca, filtro e visualização">
            <label className="ts-search">
              <Icon name="search" size={20} />
              <span className="visually-hidden">Buscar aluno ou pendência</span>
              <input
                type="search"
                placeholder="Buscar aluno ou pendência…"
                value={query}
                onChange={(e) => set({ query: e.target.value })}
              />
            </label>
            {(query || cat) && (
              <button type="button" className="ts-clear" onClick={() => set({ query: "", filters: {} })}>
                <Icon name="close" size={16} />
                Limpar
              </button>
            )}
            <AdjustButton open={adjust} controls="tp-adjust" onToggle={() => setAdjust((o) => !o)} />
            <AdjustPanel
              id="tp-adjust"
              open={adjust}
              groups={[
                ...adjustGroups(
                  <Dropdown
                    label="Tipo"
                    icon="category"
                    options={[
                      { value: "", label: "Todas", count: found.length },
                      ...counts.map(([k, n]) => ({ value: k, label: categories[k].label, count: n })),
                    ]}
                    value={cat}
                    allValue=""
                    onChange={(k) => set({ filters: k ? { category: k } : {} })}
                  />,
                ),
                {
                  key: "layout",
                  title: "Visualização",
                  icon: "grid_view",
                  value: LAYOUTS[layout],
                  options: Object.values(LAYOUTS),
                  pick: (x: string) =>
                    view.save({ ...view.value, layout: x === LAYOUTS.cards ? "cards" : "list" }),
                },
              ]}
            />
          </section>

          {groups.map(([k, list]) => (
            <section className="tp-group" key={k} aria-labelledby={"pend-" + k}>
              <h2 id={"pend-" + k} className={`tp-group-title tone-${TONE[categories[k].tone] || "blue"}`}>
                <span className="tp-group-dot" aria-hidden />
                {categories[k].label}
                <span className="tp-group-count">{list.length}</span>
              </h2>
              <PendingItems list={cat ? list : list.slice(0, 4)} layout={layout} occ={occ} openLesson={lessonModal.open} />
              {!cat && list.length > 4 && (
                <details className="tp-more">
                  <summary>
                    Mostrar mais {list.length - 4} {list.length - 4 === 1 ? "pendência" : "pendências"} de{" "}
                    {categories[k].label}
                    <Icon name="expand_more" size={18} />
                  </summary>
                  <PendingItems list={list.slice(4)} layout={layout} occ={occ} openLesson={lessonModal.open} />
                </details>
              )}
            </section>
          ))}
          {!shown.length && (
            <div className="tv-card tp-empty">
              <Icon name="task_alt" size={32} />
              <p>{items.length ? "Nenhuma pendência com esta busca ou filtro." : "Nenhuma pendência no momento."}</p>
              {(query || cat) && (
                <button type="button" className="tv-btn tv-btn-ghost" onClick={() => set({ query: "", filters: {} })}>
                  Limpar busca e filtro
                </button>
              )}
            </div>
          )}
          {page.pages > 1 && (
            <Pagination {...page} label="pendências" onPage={(p) => view.save({ ...view.value, page: p })} />
          )}
        </div>

        <aside className="tp-side" aria-label="Visão das pendências">
          <section className="tv-card tp-chart" aria-labelledby="tp-types">
            <div className="tv-card-head">
              <div>
                <h2 id="tp-types">Pendências por tipo</h2>
                <p className="tv-card-sub">{plural(found.length, "item", "itens")} na busca atual</p>
              </div>
            </div>
            {byType.length ? (
              <RankedBars caption="Pendências por tipo" data={byType} tone="coral" />
            ) : (
              <Empty>Nenhuma pendência.</Empty>
            )}
          </section>

          {news.length > 0 && (
            <section className="tv-card tp-news" aria-labelledby="tp-news-title">
              <div className="tv-card-head">
                <div>
                  <h2 id="tp-news-title">Orientações para leitura</h2>
                  <p className="tv-card-sub">Não são pendências: ficam aqui até a leitura.</p>
                </div>
                <span className="tv-count">{news.length}</span>
              </div>
              <ul className="tp-news-list">
                {news.map((a) => (
                  <li key={a.id}>
                    <span className="tp-news-icon" aria-hidden>
                      <Icon name="lightbulb" size={18} />
                    </span>
                    <span className="tp-news-text">
                      <strong>{a.title}</strong>
                      <small>{a.note}</small>
                    </span>
                    <PortalLink
                      screen={a.screen}
                      params={{ j: a.person, o: a.occurrence, s: a.support }}
                      className="tv-link"
                    >
                      Ler
                      <Icon name="arrow_forward" size={14} />
                    </PortalLink>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="tv-card tp-drafts" id="pend-drafts" aria-labelledby="pend-drafts-title">
            <div className="tv-card-head">
              <div>
                <h2 id="pend-drafts-title">Rascunhos em andamento</h2>
                <p className="tv-card-sub">Retomar abre exatamente o mesmo registro.</p>
              </div>
            </div>
            <DraftRows openLesson={lessonModal.open} rows={rows} />
          </section>
        </aside>
      </div>
      {lessonModal.modal}
    </div>
    </Pessoas.Provider>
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
function DraftRows({ openLesson, rows }: { openLesson: OpenLesson; rows: Occurrence[] }) {
  const pessoas = useContext(Pessoas);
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
    return <p className="tv-card-sub">Nenhum rascunho nesta sessão.</p>;
  return (
    <ul className="tp-drafts-list">
      {keys.map((k) => {
        const parts = k.replace("larmonia-next-draft:", "").split(":");
        const [route, label] = draftRoutes[parts[0]] || ["P-03", "Registro"];
        const o = rows.find((o) => o.id === parts[1]);
        return (
          <li key={k}>
            <span>
              <strong>{label}</strong> ·{" "}
              {pessoas.get(o?.members[0] || parts[1])?.name}
            </span>
            {route === "P-04" && o ? (
              <button
                type="button"
                className="tv-link"
                aria-haspopup="dialog"
                onClick={() =>
                  openLesson({
                    j: o.members[0],
                    o: o.id,
                    g: o.group,
                    substitution: !!o.substitute,
                  })
                }
              >
                Retomar rascunho
                <Icon name="arrow_forward" size={16} />
              </button>
            ) : (
              <PortalLink
                screen={o?.substitute ? "P-10" : route}
                params={{ j: o?.members[0] || parts[1], o: o?.id }}
                className="tv-link"
              >
                Retomar rascunho
                <Icon name="arrow_forward" size={16} />
              </PortalLink>
            )}
          </li>
        );
      })}
    </ul>
  );
}
