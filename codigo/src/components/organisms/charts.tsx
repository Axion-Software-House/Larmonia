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

function TableView({ caption, rows }: { caption: string; rows: ChartDatum[] }) {
  return (
    <table className="visually-hidden">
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
            style={{ ["--w" as string]: `${(d.value / max) * 100}%`, ["--i" as string]: i }}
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
