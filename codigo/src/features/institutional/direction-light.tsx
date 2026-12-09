"use client";
/**
 * Peças do padrão leve das telas da Direção (09/12/2026): cabeçalho de seção,
 * número de relance e cartão de gráfico.
 * Só apresentação; estilos em `dv-direcao-visao.css` (escopo `.dv`).
 */
import type { ReactNode } from "react";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import catalog from "@/data/screen-catalog.json";

export type Tone = "blue" | "coral" | "yellow" | "green" | "neutral";

/** Cabeçalho de seção no padrão leve (ícone em tom suave, título e apoio). */
export function SectionHead({
  id,
  icon,
  tone,
  title,
  count,
  countLabel = "situações",
  lead,
  aside,
}: {
  id: string;
  icon: string;
  tone: Tone;
  title: string;
  count?: number;
  /** Nome do que é contado, para leitores de tela (padrão: situações). */
  countLabel?: string;
  lead?: string;
  aside?: ReactNode;
}) {
  return (
    <div className={`di-head tone-${tone}`}>
      <span className="di-head-icon" aria-hidden>
        <Icon name={icon} size={20} />
      </span>
      <div className="di-head-text">
        <h2 id={id}>
          {title}
          {count !== undefined && (
            <span className="di-count" aria-label={`${count} ${countLabel}`}>
              {count}
            </span>
          )}
        </h2>
        {lead && <p className="d-only">{lead}</p>}
      </div>
      {aside && <span className="di-head-aside">{aside}</span>}
    </div>
  );
}

/** Cartão de resumo leve: ícone, número grande, rótulo e uma nota. */
export function Kpi({
  icon,
  tone,
  value,
  label,
  note,
}: {
  icon: string;
  tone: Tone;
  value: ReactNode;
  label: string;
  note: ReactNode;
}) {
  return (
    <article className={`dv-kpi tone-${tone}`}>
      <span className="dv-kpi-icon" aria-hidden>
        <Icon name={icon} size={22} />
      </span>
      <p className="dv-kpi-value">{value}</p>
      <h3 className="dv-kpi-label">{label}</h3>
      <p className="dv-kpi-note">{note}</p>
    </article>
  );
}

/** Cartão de gráfico: título, subtítulo curto, atalho opcional e o gráfico. */
export function ChartCard({
  id,
  tone,
  title,
  sub,
  link,
  children,
}: {
  id: string;
  tone: Tone;
  title: string;
  sub: ReactNode;
  link?: { screen: string; label: string };
  children: ReactNode;
}) {
  return (
    <article className={`dv-chart tone-${tone}`} aria-labelledby={id}>
      <div className="dv-chart-head">
        <div>
          <h3 id={id}>{title}</h3>
          <p>{sub}</p>
        </div>
        {link && (
          <PortalLink screen={link.screen} className="dv-chart-link">
            <span>{link.label}</span>
            <Icon name="chevron_right" size={16} />
          </PortalLink>
        )}
      </div>
      {children}
    </article>
  );
}


/* Datas dos carimbos reais (horário de Fortaleza), para agrupar por dia. */
const TZ = "America/Fortaleza";
const asDate = (at: string) => {
  const d = new Date(at);
  return at && !Number.isNaN(d.getTime()) ? d : null;
};
export const dayLabel = (at: string) => {
  const d = asDate(at);
  return d
    ? d.toLocaleDateString("pt-BR", {
        timeZone: TZ,
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Data não informada";
};
export const timeLabel = (at: string) => {
  const d = asDate(at);
  if (!d) return "";
  // Só a data (sem hora registrada): nada a mostrar ao lado.
  if (at.length <= 10) return "";
  return d.toLocaleTimeString("pt-BR", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  });
};
/** Agrupa linhas já ordenadas (mais recente primeiro) pelo dia do carimbo. */
export function byDay<T>(rows: T[], at: (r: T) => string) {
  const groups: { day: string; rows: T[] }[] = [];
  for (const r of rows) {
    const day = dayLabel(at(r));
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.rows.push(r);
    else groups.push({ day, rows: [r] });
  }
  return groups;
}

/** Nome da página (catálogo de telas) no lugar do código, ex.: C-11 → Núcleo Singular. */
export const screenName = (code: string) =>
  catalog.find((s) => s.id === code)?.title || code;
/** Tira os códigos de tela de um rótulo, ex.: "Direção · Configurações (D-05)". */
export const withoutCodes = (label: string) =>
  label.replace(/\s*\((?:[A-Z]-\d{2}\/?)+\)/g, "").trim();

/** Cor de cada tipo de registro (a mesma no gráfico, na lista e no detalhe). */
export type KindColor = "coral" | "yellow" | "green" | "blue" | "orange" | "olive";
const KIND_FIXED: Record<string, KindColor> = {
  "Publicação do mural": "coral",
  "Decisão institucional": "blue",
  "Concessão extraordinária": "green",
  "Ocorrência institucional": "orange",
  "Configuração institucional": "olive",
  "Encaminhamento institucional": "yellow",
  // Papéis das concessões (D-03).
  Professor: "blue",
  "Professor substituto": "orange",
  "Apoio autorizado": "green",
  Atendimento: "yellow",
  Técnico: "olive",
  Coordenação: "coral",
  Direção: "blue",
  // Categorias do mural: cada publicação na cor da sua categoria.
  Recital: "coral",
  "Encontros Musicais": "green",
  Evento: "orange",
  "Formação MIL": "blue",
  Comunicado: "yellow",
};
const KIND_CYCLE: KindColor[] = ["yellow", "olive", "orange", "green", "blue", "coral"];
export function kindColor(kind: string): KindColor {
  if (KIND_FIXED[kind]) return KIND_FIXED[kind];
  let h = 0;
  for (const c of kind) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return KIND_CYCLE[h % KIND_CYCLE.length];
}

/** Mini-cartão de propriedade: ícone em cor própria, rótulo e valor. */
export function Fact({
  icon,
  tone = "blue",
  label,
  children,
}: {
  icon: string;
  tone?: KindColor;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="au-fact" data-kc={tone}>
      <span className="au-fact-icon" aria-hidden>
        <Icon name={icon} size={18} />
      </span>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Título de seção do detalhe, com ícone em selo colorido. */
export function SheetTitle({
  icon,
  tone,
  children,
}: {
  icon: string;
  tone: KindColor;
  children: ReactNode;
}) {
  return (
    <h3 className="au-sec" data-kc={tone}>
      <span className="au-sec-icon" aria-hidden>
        <Icon name={icon} size={16} />
      </span>
      {children}
    </h3>
  );
}
