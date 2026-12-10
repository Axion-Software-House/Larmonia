import type { ReactNode } from "react";
/**
 * Gráficos simples do Design System, em HTML e CSS (sem biblioteca).
 *
 * Seguem a skill de visualização: uma série por gráfico e uma cor só
 * (`tone`), barras de até 24 px com ponta arredondada e base reta, valor na
 * ponta, dica no foco e no hover (`title`) e uma tabela equivalente para
 * leitores de tela. Mostram agenda e tarefas; não servem para meta nem para
 * indicador de desempenho docente (P-01: "Não há meta de registros ou
 * indicador de desempenho docente").
 */
export interface ChartDatum {
  label: string;
  value: number;
  /** Texto da dica (hover e foco). Padrão: "rótulo: valor". */
  hint?: string;
  /** Destaque (ênfase): a barra de hoje, por exemplo. */
  emphasis?: boolean;
}

/**
 * Tabela equivalente para leitores de tela. Fica dentro de um bloco
 * escondido: tabelas ignoram o tamanho de 1 px da classe `visually-hidden`
 * e, sozinhas, ocupavam altura invisível no fim da página.
 */
function TableView({ caption, rows }: { caption: string; rows: ChartDatum[] }) {
  return (
    <div className="visually-hidden">
      <table>
        <caption>{caption}</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Colunas verticais (uma série). A coluna em ênfase usa a cor cheia. */
export function ColumnChart({
  caption,
  data,
  tone = "blue",
}: {
  caption: string;
  data: ChartDatum[];
  tone?: "blue" | "coral";
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure className={`ds-columns tone-${tone}`}>
      <div className="ds-columns-plot" aria-hidden>
        {data.map((d, i) => (
          <div
            key={d.label}
            className={`ds-column ${d.emphasis ? "is-emphasis" : ""}`}
            title={d.hint || `${d.label}: ${d.value}`}
            style={{
              ["--h" as string]: `${(d.value / max) * 100}%`,
              ["--i" as string]: i,
            }}
          >
            <span className="ds-column-value">{d.value}</span>
            <span className="ds-column-bar" />
          </div>
        ))}
      </div>
      <div className="ds-columns-axis" aria-hidden>
        {data.map((d) => (
          <span key={d.label} className={d.emphasis ? "is-emphasis" : ""}>
            {d.label}
          </span>
        ))}
      </div>
      <TableView caption={caption} rows={data} />
    </figure>
  );
}

/** Barras horizontais ordenadas da maior para a menor (uma série). */
export function RankedBars({
  caption,
  data,
  tone = "coral",
}: {
  caption: string;
  data: ChartDatum[];
  tone?: "blue" | "coral";
}) {
  const rows = [...data].sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...rows.map((d) => d.value));
  return (
    <figure className={`ds-ranked tone-${tone}`}>
      <div className="ds-ranked-rows" aria-hidden>
        {rows.map((d, i) => (
          <div
            key={d.label}
            className="ds-ranked-row"
            title={d.hint || `${d.label}: ${d.value}`}
            style={{ ["--f" as string]: d.value / max, ["--i" as string]: i }}
          >
            <span className="ds-ranked-label">{d.label}</span>
            <span className="ds-ranked-track">
              <span className="ds-ranked-bar" />
              <span className="ds-ranked-value">{d.value}</span>
            </span>
          </div>
        ))}
      </div>
      <TableView caption={caption} rows={rows} />
    </figure>
  );
}

export interface SegmentDatum {
  key: string;
  label: string;
  value: number;
}

/**
 * Barra segmentada alta: um todo dividido em até 6 partes, lido de relance
 * (skill de visualização). Cada parte mostra a fração quando cabe; a legenda
 * dá os nomes e os valores; a tabela atende leitores de tela. As cores vêm de
 * `.ds-seg-<key>` no CSS de quem usa (ex.: situação das aulas).
 */
export function SegmentedBar({
  caption,
  data,
  percent = true,
}: {
  caption: string;
  data: SegmentDatum[];
  /** Mostrar a fração em % (padrão) ou só o número de cada parte. */
  percent?: boolean;
}) {
  const parts = data.filter((d) => d.value > 0);
  const total = parts.reduce((n, d) => n + d.value, 0);
  if (!total) return null;
  const pct = (v: number) => Math.round((v / total) * 100);
  return (
    <figure className="ds-segbar">
      <div className="ds-segbar-track" aria-hidden>
        {parts.map((d, i) => (
          <span
            key={d.key}
            className={`ds-segbar-part ds-seg-${d.key}`}
            style={{ ["--grow" as string]: d.value, ["--i" as string]: i }}
            title={
              percent
                ? `${d.label}: ${d.value} (${pct(d.value)}%)`
                : `${d.label}: ${d.value}`
            }
          >
            {pct(d.value) >= 12 && (
              <span className="ds-segbar-pct">
                {percent ? `${pct(d.value)}%` : d.value}
              </span>
            )}
          </span>
        ))}
      </div>
      <ul className="ds-segbar-legend" aria-hidden>
        {parts.map((d) => (
          <li key={d.key}>
            <span className={`ds-segbar-swatch ds-seg-${d.key}`} />
            <span>{d.label}</span>
            <strong>{d.value}</strong>
          </li>
        ))}
      </ul>
      <TableView
        caption={caption}
        rows={parts.map((d) => ({ label: d.label, value: d.value }))}
      />
    </figure>
  );
}

/** Tons dos gráficos de várias cores (paleta da marca). */
export type ChartTone = "blue" | "coral" | "yellow" | "green" | "neutral";

export interface ToneDatum {
  key: string;
  label: string;
  value: number;
  tone: ChartTone;
}

/* Geometria comum das roscas e anéis (SVG de 100 × 100). */
const R = 40;
const C = 2 * Math.PI * R;

/**
 * Rosca: um todo dividido por categoria, com o total no centro e a legenda
 * ao lado. Uma cor por categoria (`tone`), pequena folga entre as partes,
 * dica no hover (`title`) e tabela equivalente para leitores de tela.
 */
export function DonutChart({
  caption,
  data,
  centerLabel,
}: {
  caption: string;
  data: ToneDatum[];
  /** Nome do que é contado, abaixo do total (ex.: "situações"). */
  centerLabel: string;
}) {
  const parts = data.filter((d) => d.value > 0);
  const total = parts.reduce((n, d) => n + d.value, 0);
  if (!total) return null;
  const gap = parts.length > 1 ? 1.6 : 0;
  let start = 0;
  return (
    <figure className="ds-donut">
      <div className="ds-donut-plot">
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle
            className="ds-donut-track"
            cx="50"
            cy="50"
            r={R}
            strokeWidth="12"
          />
          {parts.map((d, i) => {
            const len = (d.value / total) * C;
            const seg = (
              <circle
                key={d.key}
                className="ds-donut-seg"
                data-tone={d.tone}
                cx="50"
                cy="50"
                r={R}
                strokeWidth="12"
                strokeDasharray={`${Math.max(len - gap, 0.1)} ${C}`}
                strokeDashoffset={-start}
                style={{ ["--i" as string]: i }}
              >
                <title>{`${d.label}: ${d.value}`}</title>
              </circle>
            );
            start += len;
            return seg;
          })}
        </svg>
        <p className="ds-donut-center" aria-hidden>
          <strong>{total}</strong>
          <span>{centerLabel}</span>
        </p>
      </div>
      <ul className="ds-donut-legend" aria-hidden>
        {parts.map((d) => (
          <li key={d.key} data-tone={d.tone}>
            <span className="ds-donut-swatch" />
            <span>{d.label}</span>
            <strong>{d.value}</strong>
          </li>
        ))}
      </ul>
      <TableView caption={caption} rows={parts} />
    </figure>
  );
}

/**
 * Anel de andamento: quantos de um total já chegaram a um estado registrado
 * (ex.: relatórios aprovados). Mostra a fração "n/total", nunca meta.
 */
export function RingGauge({
  value,
  total,
  label,
  sub,
  tone,
  detail,
}: {
  value: number;
  total: number;
  label: string;
  sub: string;
  tone: ChartTone;
  /** Linha curta de apoio abaixo do rótulo (ex.: "2 em análise"). */
  detail?: ReactNode;
}) {
  const f = total ? Math.min(value / total, 1) : 0;
  return (
    <figure
      className="ds-ring"
      data-tone={tone}
      data-empty={!total || undefined}
    >
      <div className="ds-ring-plot" title={`${label}: ${value} de ${total}`}>
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle
            className="ds-ring-track"
            cx="50"
            cy="50"
            r={R}
            strokeWidth="10"
          />
          {f > 0 && (
            <circle
              className="ds-ring-bar"
              cx="50"
              cy="50"
              r={R}
              strokeWidth="10"
              strokeDasharray={`${f * C} ${C}`}
            />
          )}
        </svg>
        <p className="ds-ring-center" aria-hidden>
          {total ? (
            <>
              <strong>{value}</strong>
              <span>de {total}</span>
            </>
          ) : (
            <strong>—</strong>
          )}
        </p>
      </div>
      <figcaption>
        <strong>{label}</strong>
        <span>{sub}</span>
        <span className="visually-hidden">
          {total ? `${value} de ${total}` : "Sem registros"}
        </span>
        {detail && <small className="ds-ring-detail">{detail}</small>}
      </figcaption>
    </figure>
  );
}

export interface FlowStep {
  key: string;
  label: string;
  value: number;
  tone: ChartTone;
  icon: string;
}

/**
 * Fluxo em etapas (ex.: onde estão os pedidos de apoio): uma caixa por
 * etapa, na ordem do processo, com o número, o nome e uma barra fina com a
 * fração do total. No celular vira uma grade 2 × 2.
 */
export function FlowSteps({
  caption,
  steps,
  renderIcon,
}: {
  caption: string;
  steps: FlowStep[];
  /** Ícone de cada etapa (o átomo Icon vem de quem usa). */
  renderIcon: (name: string) => ReactNode;
}) {
  const total = steps.reduce((n, s) => n + s.value, 0);
  return (
    <figure className="ds-flow">
      <ol className="ds-flow-steps" aria-hidden>
        {steps.map((s, i) => (
          <li
            key={s.key}
            data-tone={s.tone}
            data-empty={s.value === 0 || undefined}
            style={{
              ["--f" as string]: total ? s.value / total : 0,
              ["--i" as string]: i,
            }}
          >
            <span className="ds-flow-icon">{renderIcon(s.icon)}</span>
            <strong className="ds-flow-value">{s.value}</strong>
            <span className="ds-flow-label">{s.label}</span>
            <span className="ds-flow-track">
              <span className="ds-flow-bar" />
            </span>
          </li>
        ))}
      </ol>
      <TableView caption={caption} rows={steps} />
    </figure>
  );
}

export interface CalendarMark {
  tone: ChartTone;
  label: string;
}

const MONTHS_LONG = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const WEEK_HEAD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** Soma meses a "AAAA-MM" (sem data do navegador). */
export const shiftMonth = (month: string, n: number) => {
  const total =
    Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
};

/**
 * Calendário do mês: cabeçalho com o mês e setas, linha dos dias da semana e
 * as semanas em grade. Hoje fica destacado; os dias com marcos mostram pontos
 * coloridos por tipo (até 3 e "+n"). Cada dia é um botão; quem usa mostra o
 * que há no dia escolhido. A data de hoje vem de quem usa (referência do
 * Portal), nunca do navegador.
 */
export function MonthCalendar({
  month,
  today,
  marks,
  selected,
  onSelect,
  onMonth,
}: {
  /** Mês exibido, "AAAA-MM". */
  month: string;
  today: string;
  marks: Record<string, CalendarMark[]>;
  selected?: string;
  onSelect: (date: string) => void;
  onMonth: (month: string) => void;
}) {
  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7));
  const first = new Date(Date.UTC(y, m - 1, 1, 12)).getUTCDay();
  const length = new Date(Date.UTC(y, m, 0, 12)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length }, (_, i) => iso(y, m, i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const title = `${MONTHS_LONG[m - 1]} ${y}`;
  return (
    <div className="ds-cal">
      <div className="ds-cal-head">
        <button
          type="button"
          className="ds-cal-nav"
          aria-label="Mês anterior"
          onClick={() => onMonth(shiftMonth(month, -1))}
        >
          <span aria-hidden>‹</span>
        </button>
        <p className="ds-cal-title" aria-live="polite">
          {title}
        </p>
        <button
          type="button"
          className="ds-cal-nav"
          aria-label="Próximo mês"
          onClick={() => onMonth(shiftMonth(month, 1))}
        >
          <span aria-hidden>›</span>
        </button>
      </div>
      <div className="ds-cal-grid" role="grid" aria-label={title}>
        <div className="ds-cal-week ds-cal-wd" role="row">
          {WEEK_HEAD.map((w) => (
            <span key={w} role="columnheader">
              {w}
            </span>
          ))}
        </div>
        {Array.from({ length: cells.length / 7 }, (_, r) => (
          <div className="ds-cal-week" role="row" key={r}>
            {cells.slice(r * 7, r * 7 + 7).map((date, c) => {
              if (!date)
                return <span key={c} className="ds-cal-pad" role="gridcell" />;
              const list = marks[date] || [];
              const day = Number(date.slice(8, 10));
              return (
                <span key={date} role="gridcell">
                  <button
                    type="button"
                    className="ds-cal-day"
                    data-today={date === today || undefined}
                    data-past={date < today || undefined}
                    data-busy={list.length > 0 || undefined}
                    aria-pressed={selected === date}
                    aria-label={`${day} de ${MONTHS_LONG[m - 1]}${
                      date === today ? ", hoje" : ""
                    }: ${
                      list.length
                        ? list.length +
                          (list.length === 1 ? " marco" : " marcos")
                        : "nada marcado"
                    }`}
                    title={list.map((x) => x.label).join(" · ") || undefined}
                    onClick={() => onSelect(date)}
                  >
                    <span className="ds-cal-n">{day}</span>
                    <span className="ds-cal-dots" aria-hidden>
                      {list.slice(0, 3).map((x, i) => (
                        <span
                          key={i}
                          className="ds-cal-dot"
                          data-tone={x.tone}
                        />
                      ))}
                      {list.length > 3 && (
                        <span className="ds-cal-more">+{list.length - 3}</span>
                      )}
                    </span>
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Etapa de um fluxo em lista, com uma frase curta de apoio. */
export interface StageStep extends FlowStep {
  hint?: string;
}

/**
 * Etapas em lista, uma por linha e na ordem do fluxo: ícone na cor da etapa,
 * nome, dica, número e barra proporcional à maior etapa. Alternativa ao
 * `FlowSteps` quando os nomes são longos ou a área é estreita.
 */
export function StageBars({
  caption,
  steps,
  renderIcon,
}: {
  caption: string;
  steps: StageStep[];
  /** Ícone de cada etapa (o átomo Icon vem de quem usa). */
  renderIcon: (name: string) => ReactNode;
}) {
  const max = Math.max(1, ...steps.map((s) => s.value));
  return (
    <ol className="ds-stages" aria-label={caption}>
      {steps.map((s, i) => (
        <li
          key={s.key}
          className="ds-stage"
          data-tone={s.tone}
          data-empty={s.value === 0 || undefined}
          style={{ ["--f" as string]: s.value / max, ["--i" as string]: i }}
        >
          <span className="ds-stage-icon" aria-hidden>
            {renderIcon(s.icon)}
          </span>
          <span className="ds-stage-text">
            <strong>{s.label}</strong>
            {s.hint && <small>{s.hint}</small>}
          </span>
          <span className="ds-stage-value">{s.value}</span>
          <span className="ds-stage-track" aria-hidden>
            <span />
          </span>
        </li>
      ))}
    </ol>
  );
}
