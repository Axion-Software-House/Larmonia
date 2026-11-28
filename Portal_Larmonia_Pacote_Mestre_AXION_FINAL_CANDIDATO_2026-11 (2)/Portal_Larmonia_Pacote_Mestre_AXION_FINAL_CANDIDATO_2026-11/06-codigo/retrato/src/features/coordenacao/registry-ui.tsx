"use client";
/**
 * Peças de apresentação compartilhadas por C-04 (Professores) e C-05 (Alunos):
 * filtro em pílula, seção recolhível no mobile e paginação. Só apresentação;
 * escopo de estilo `.lr-*` em `src/styles/c04-c05.css`.
 */
import { useState, type ReactNode } from "react";
import { Icon } from "@/components/atoms/icon";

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
  return (
    <label className="lq-pill lr-pill">
      <span>{shown}:</span>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Icon name="arrow_drop_down" size={16} />
    </label>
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
