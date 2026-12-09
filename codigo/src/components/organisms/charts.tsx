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
            style={{ ["--h" as string]: `${(d.value / max) * 100}%`, ["--i" as string]: i }}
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
            title={percent ? `${d.label}: ${d.value} (${pct(d.value)}%)` : `${d.label}: ${d.value}`}
          >
            {pct(d.value) >= 12 && (
              <span className="ds-segbar-pct">{percent ? `${pct(d.value)}%` : d.value}</span>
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
      <TableView caption={caption} rows={parts.map((d) => ({ label: d.label, value: d.value }))} />
    </figure>
  );
}
