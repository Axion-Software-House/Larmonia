"use client";
/**
 * Peças de apresentação compartilhadas por C-04 (Professores) e C-05 (Alunos):
 * filtro em pílula, seção recolhível no mobile e paginação. Só apresentação;
 * escopo de estilo `.lr-*` em `src/styles/c04-c05.css`.
 */
import {
  Children,
  Fragment,
  isValidElement,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";

export function Pill({
  label,
  value,
  options,
  onChange,
  shown = label,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (v: string) => void;
  shown?: string;
}) {
  const todos = /^Tod[oa]s?$/.test(options[0] ?? "") ? options[0] : undefined;
  return (
    <Dropdown
      label={shown}
      options={options.map((o) => ({ value: o, label: o }))}
      value={value}
      onChange={onChange}
      allValue={todos}
    />
  );
}

/** Um filtro do painel de ajustes: título e a lista das opções. */
export type AdjustGroup = {
  key: string;
  title: string;
  icon: string;
  /** Opção "Todas"/"Todos" no topo da lista (vazia: sem ela). */
  all?: string;
  value: string;
  options: readonly string[];
  pick: (v: string) => void;
};

/** Botão "Ajustes", ao lado da busca: abre e fecha o painel de filtros. */
export function AdjustButton({
  open,
  controls,
  onToggle,
}: {
  open: boolean;
  controls: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="ct-adjust"
      aria-expanded={open}
      aria-controls={controls}
      title="Ajustes: filtros e ordem"
      onClick={onToggle}
    >
      <Icon name="tune" size={20} />
      <span className="visually-hidden">Ajustes</span>
    </button>
  );
}

/**
 * Painel de ajustes: cada filtro com a sua lista de opções, a escolhida
 * marcada. Fica no HTML mesmo fechado (`hidden`).
 */
export function AdjustPanel({
  id,
  open,
  groups,
}: {
  id: string;
  open: boolean;
  groups: readonly AdjustGroup[];
}) {
  return (
    <div className="ct-adjust-panel" id={id} hidden={!open}>
      {groups.map((g) => (
        <fieldset key={g.key} className="ct-adjust-group">
          <legend>
            <Icon name={g.icon} size={16} />
            {g.title}
          </legend>
          <ul>
            {[...(g.all ? [g.all] : []), ...g.options].map((o) => (
              <li key={o}>
                <button
                  type="button"
                  aria-pressed={g.value === o}
                  onClick={() => g.pick(o)}
                >
                  <span>{o}</span>
                  {g.value === o && <Icon name="check" size={18} />}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
      ))}
    </div>
  );
}

/** Ícone de cada filtro no painel, pelo rótulo (só aparência). */
const ADJUST_ICONS: [RegExp, string][] = [
  [/núcleo|etapa/i, "school"],
  [/modalidade|instrumento/i, "music_note"],
  [/professor/i, "person"],
  [/ordenar/i, "sort_by_alpha"],
  [/situa|estado|status/i, "flag"],
  [/tipo|categoria|formato/i, "category"],
  [/ciclo|período|semestre|data|mês/i, "event"],
  [/prioridade/i, "priority_high"],
  [/nível/i, "stairs"],
];
const adjustIcon = (label: string) =>
  ADJUST_ICONS.find(([re]) => re.test(label))?.[1] || "filter_list";

type PillProps = Parameters<typeof Pill>[0];
/** Os `<Pill>` dados (inclusive em fragmentos e condicionais), na ordem. */
function pillsOf(children: ReactNode): PillProps[] {
  const out: PillProps[] = [];
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return;
    if (c.type === Fragment)
      out.push(...pillsOf((c.props as { children?: ReactNode }).children));
    else if (c.type === Pill) out.push(c.props as PillProps);
  });
  return out;
}

/**
 * Filtros da página atrás do botão "Ajustes": recebe os mesmos `<Pill>` e
 * mostra cada um como lista no painel. O contêiner (com a busca) leva
 * `ct-adjust-host`, que põe busca e botão na mesma linha e o painel abaixo.
 */
export function AdjustPills({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const groups: AdjustGroup[] = pillsOf(children).map((p) => ({
    key: p.label,
    title: p.label,
    icon: adjustIcon(p.label),
    value: p.value,
    options: p.options,
    pick: p.onChange,
  }));
  return (
    <>
      <AdjustButton
        open={open}
        controls={id}
        onToggle={() => setOpen((o) => !o)}
      />
      <AdjustPanel id={id} open={open} groups={groups} />
    </>
  );
}

/** Seção do painel de detalhe. No mobile pode iniciar recolhida. */
export function Fold({
  id,
  title,
  icon,
  count,
  meta,
  children,
  mobileOpen = false,
  tone = "neutral",
}: {
  id: string;
  title: string;
  icon: string;
  count?: number;
  meta?: ReactNode;
  children: ReactNode;
  mobileOpen?: boolean;
  tone?: string;
}) {
  const [open, setOpen] = useState(mobileOpen);
  return (
    <section
      className={`lr-card lr-fold ${open ? "" : "is-collapsed"}`}
      aria-labelledby={id}
    >
      <div className="lr-fold-head">
        <span className={`lr-fold-icon tone-${tone}`} aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <h2 id={id}>{title}</h2>
        {!!count && <span className="lr-count">{count}</span>}
        {meta && <span className="lr-fold-meta d-only">{meta}</span>}
        <button
          type="button"
          className="lr-fold-toggle m-only"
          aria-expanded={open}
          aria-controls={id + "-body"}
          aria-label={(open ? "Recolher " : "Abrir ") + title}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "expand_less" : "expand_more"} size={22} />
        </button>
      </div>
      <div className="lr-fold-body" id={id + "-body"}>
        {children}
      </div>
    </section>
  );
}

/** Páginas visíveis: a primeira, a última e as vizinhas da atual (0 = reticências). */
function pageList(page: number, pages: number): number[] {
  const want = new Set([1, pages, page - 1, page, page + 1]);
  const out: number[] = [];
  for (let n = 1; n <= pages; n++) {
    if (!want.has(n)) continue;
    if (out.length && n - out[out.length - 1] > 1) out.push(0);
    out.push(n);
  }
  return out;
}

export function Pages({
  page,
  pages,
  start,
  end,
  total,
  label,
  onPage,
}: {
  page: number;
  pages: number;
  start: number;
  end: number;
  total: number;
  label: string;
  onPage: (n: number) => void;
}) {
  return (
    <nav className="lr-pages" aria-label={"Paginação de " + label}>
      <span role="status">
        {start}–{end} de {total} {label} · Página {page} de {pages}
      </span>
      {pages > 1 && (
        <span className="lr-pages-buttons">
          <button
            type="button"
            disabled={page === 1}
            onClick={() => onPage(page - 1)}
          >
            <Icon name="chevron_left" size={18} />
            Anterior
          </button>
          {pageList(page, pages).map((n, i) =>
            n === 0 ? (
              <span key={"gap" + i} className="lr-pages-gap" aria-hidden>
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                className="lr-pages-num"
                aria-current={n === page ? "page" : undefined}
                aria-label={"Página " + n}
                onClick={() => onPage(n)}
              >
                {n}
              </button>
            ),
          )}
          <button
            type="button"
            disabled={page === pages}
            onClick={() => onPage(page + 1)}
          >
            Próxima
            <Icon name="chevron_right" size={18} />
          </button>
        </span>
      )}
    </nav>
  );
}
