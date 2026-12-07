/**
 * Cartão tingido do novo padrão visual (ds-tiles.css): fundo e borda no tom
 * da seção, ícone em bloco de cor sólida, caixas internas brancas
 * (`.ds-box`) e botão principal (`tv-btn-primary`) na cor do cartão.
 * Criado na P-15 (07/12/2026) e reaproveitado nas demais telas.
 */
import type { ReactNode } from "react";
import { Icon } from "@/components/atoms/icon";

export type TileTone = "blue" | "coral" | "yellow" | "green" | "soft";

export function Tile({
  id,
  tone = "blue",
  icon,
  title,
  lead,
  side,
  as: Tag = "section",
  className = "",
  children,
}: {
  /** id do título (aria-labelledby). */
  id: string;
  tone?: TileTone;
  icon: string;
  title: ReactNode;
  lead?: ReactNode;
  /** Conteúdo à direita do título (etiqueta, link curto). */
  side?: ReactNode;
  as?: "section" | "article" | "div";
  className?: string;
  children?: ReactNode;
}) {
  return (
    <Tag className={`ds-tile tone-${tone} ${className}`} aria-labelledby={id}>
      <div className="ds-tile-head">
        <span className="ds-tile-icon" aria-hidden>
          <Icon name={icon} size={22} />
        </span>
        <div className="ds-tile-titles">
          <h2 id={id}>{title}</h2>
          {lead && <p>{lead}</p>}
        </div>
        {side && <div className="ds-tile-side">{side}</div>}
      </div>
      {children}
    </Tag>
  );
}
