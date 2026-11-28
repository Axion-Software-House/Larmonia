"use client";
/**
 * Moléculas do Design System Stitch reutilizadas a partir da P-02/P-03.
 * Só apresentação: nenhuma regra de negócio mora aqui.
 */
import type { ReactNode, SelectHTMLAttributes } from "react";
import { useId } from "react";
import { Icon } from "@/components/atoms/icon";
import { initials } from "@/components/atoms/initials";

/** Caminho "Professor › Meus alunos" (o último item é a página atual). */
export function Crumbs({
  items,
  separator = "chevron",
}: {
  items: ReactNode[];
  separator?: "chevron" | "slash";
}) {
  return (
    <nav className="ds-crumbs" aria-label="Caminho">
      {items.map((item, i) => (
        <span key={i} className="ds-crumbs-item">
          {i > 0 &&
            (separator === "chevron" ? (
              <Icon name="chevron_right" size={16} className="ds-crumbs-sep" />
            ) : (
              <span className="ds-crumbs-sep" aria-hidden>
                /
              </span>
            ))}
          <span aria-current={i === items.length - 1 ? "page" : undefined}>
            {item}
          </span>
        </span>
      ))}
    </nav>
  );
}

/** Alternância segmentada (Hoje/Todos, Histórico/Linha do tempo). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className = "",
}: {
  label: string;
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      className={`ds-segmented ${className}`}
      role="group"
      aria-label={label}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          <span>{o.label}</span>
          {o.count !== undefined && (
            <span className="ds-segmented-count">{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Filtro em formato de chip ("Formato: Todos ▾") sobre um select nativo. */
export function FilterChip({
  label,
  options,
  active = false,
  ...props
}: {
  label: string;
  options: readonly string[];
  active?: boolean;
} & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <span className={`ds-filter-chip ${active ? "is-active" : ""}`}>
      <label htmlFor={id}>{label}:</label>
      <select id={id} {...props}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <Icon name="expand_more" size={16} className="ds-filter-chip-caret" />
    </span>
  );
}

/** Avatar com iniciais ou ícone (sem fotos: a base não tem imagem do aluno). */
export function Avatar({
  name,
  icon,
  tone = "blue",
  size = "md",
}: {
  name?: string;
  icon?: string;
  tone?: "blue" | "orange" | "yellow" | "neutral" | "strong";
  size?: "sm" | "md" | "lg";
}) {
  return (
    <span className={`ds-avatar-box tone-${tone} size-${size}`} aria-hidden>
      {icon ? (
        <Icon name={icon} size={size === "sm" ? 18 : 24} />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/** Etiqueta de contexto (Pendência, Nova orientação, Substituição…). */
export function ContextTag({
  icon,
  tone = "neutral",
  children,
}: {
  icon?: string;
  tone?: "amber" | "blue" | "yellow" | "neutral";
  children: ReactNode;
}) {
  return (
    <span className={`ds-ctag tone-${tone}`}>
      {icon && <Icon name={icon} size={15} />}
      {children}
    </span>
  );
}
