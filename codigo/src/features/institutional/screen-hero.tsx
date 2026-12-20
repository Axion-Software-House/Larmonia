"use client";
/**
 * Cabeçalho do novo padrão visual (07/12/2026), comum a todas as telas
 * renovadas: data do servidor (`useHojeServidor`), título (h1 #page-title),
 * linha de apoio, ferramentas no topo (ex.: Voltar) e conteúdo livre embaixo
 * (identidade, etiquetas, ações), com o símbolo da logo em camadas à direita.
 * Estilos `tv-welcome` (tv-home.css) e `tj-head-tools` (tj-journey.css).
 */
import type { ReactNode } from "react";
import { demoDate } from "@/data/catalog";
import { dayLabel } from "@/domain/selectors";
import { useHojeServidor } from "@/infrastructure/hora-servidor";

export function ScreenHero({
  title,
  lead,
  tools,
  children,
  className = "",
}: {
  title: ReactNode;
  lead?: ReactNode;
  /** Botões do topo (ex.: Voltar, Informar inconsistência). */
  tools?: ReactNode;
  /** Conteúdo abaixo da linha de apoio (identidade, etiquetas, ações). */
  children?: ReactNode;
  className?: string;
}) {
  const hoje = useHojeServidor();
  return (
    <header className={`tv-welcome ds-hero ${className}`}>
      <div className="tv-welcome-text">
        {tools && <div className="tj-head-tools">{tools}</div>}
        <p className="tv-eyebrow">
          <span className="tv-eyebrow-dot" aria-hidden />
          {hoje === undefined ? " " : (hoje?.rotulo ?? dayLabel(demoDate))}
        </p>
        <h1 id="page-title" tabIndex={-1}>
          {title}
        </h1>
        {lead && <p className="tv-lead">{lead}</p>}
        {children}
      </div>
      <div className="tv-welcome-art" aria-hidden>
        <span className="tv-welcome-halo" />
        <img className="tv-art-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
        <img className="tv-art-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
        <img className="tv-art-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
      </div>
    </header>
  );
}
