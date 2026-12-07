"use client";
/**
 * Cabeçalho comum das telas de registro do professor no novo padrão visual
 * (07/12/2026): ScreenHero com Voltar pela trilha real, identificação do
 * aluno/jornada e etiquetas. Só apresentação.
 */
import type { ReactNode } from "react";
import { Icon } from "@/components/atoms/icon";
import { Avatar } from "@/components/molecules/ds";
import { useRecordBack } from "@/components/molecules/record-layout";
import type { Person } from "@/domain/models";
import type { RouteParams } from "@/domain/navigation";
import { ScreenHero } from "@/features/institutional/screen-hero";

export function RecordHero({
  title,
  lead,
  journey,
  fallbackScreen,
  person,
  tags,
  meta,
  tools,
  children,
}: {
  title: ReactNode;
  lead?: ReactNode;
  journey: RouteParams;
  fallbackScreen?: string;
  person?: Person;
  /** Etiquetas `tj-tag` (conteúdo já com ícone). */
  tags?: ReactNode;
  /** Linha de apoio `tj-meta`. */
  meta?: ReactNode;
  /** Botões extras no topo, ao lado do Voltar. */
  tools?: ReactNode;
  children?: ReactNode;
}) {
  const back = useRecordBack(journey, fallbackScreen);
  return (
    <ScreenHero
      className="tpx-head"
      title={title}
      lead={lead}
      tools={
        <>
          <button type="button" className="tv-btn tv-btn-ghost tj-tool" onClick={back.go}>
            <Icon name="arrow_back" size={18} />
            <span className="d-only">{back.desktop}</span>
            <span className="m-only">{back.mobile}</span>
          </button>
          {tools}
        </>
      }
    >
      {person && (
        <div className="tj-name tpx-student">
          <Avatar name={person.name} tone="strong" size="md" />
          <div className="tj-name-text">
            <strong className="tpx-student-name">{person.name}</strong>
            <span className="tj-tag">
              <Icon name="music_note" size={16} />
              {person.instrument} · {person.nucleus}
            </span>
          </div>
        </div>
      )}
      {tags && <div className="tpx-tags">{tags}</div>}
      {meta && <p className="tj-meta">{meta}</p>}
      {children}
    </ScreenHero>
  );
}
