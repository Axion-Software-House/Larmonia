/**
 * Quatro blocos de números do novo padrão visual (`tv-kpis`, tv-home.css):
 * azul, coral, amarelo e suave, nessa ordem por padrão. Só números
 * informativos: nunca meta, ranking ou desempenho docente.
 */
import type { ReactNode } from "react";
import { Icon } from "@/components/atoms/icon";

export interface KpiItem {
  icon: string;
  value: ReactNode;
  label: ReactNode;
  note?: ReactNode;
  /** Sem tom = azul. */
  tone?: "blue" | "coral" | "yellow" | "soft";
  /** Valor em palavra (ex.: modalidade): fonte menor. */
  text?: boolean;
}

const ORDER = ["blue", "coral", "yellow", "soft"] as const;

export function Kpis({ items, label }: { items: KpiItem[]; label: string }) {
  return (
    <section className="tv-kpis" aria-label={label}>
      {items.map((k, i) => {
        const tone = k.tone ?? ORDER[i % ORDER.length];
        return (
          <div key={i} className={`tv-kpi ${tone === "blue" ? "" : "tone-" + tone}`}>
            <span className="tv-kpi-icon" aria-hidden>
              <Icon name={k.icon} size={22} />
            </span>
            <span className={`tv-kpi-value ${k.text ? "is-text" : ""}`}>{k.value}</span>
            <span className="tv-kpi-label">{k.label}</span>
            {k.note && <span className="tv-kpi-note">{k.note}</span>}
          </div>
        );
      })}
    </section>
  );
}
