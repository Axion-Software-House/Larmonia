"use client";
/**
 * Registrar aula (P-04) e Aula de substituição (P-10) em modal sobre a tela
 * de origem (08/12/2026). Mesmo componente, regras e gravação das rotas
 * /professor/registro e /professor/substituicao, que continuam existindo
 * para links de pendências e avisos. Fechar volta à tela de origem.
 */
import { useState, type ReactNode } from "react";
import { LessonRecord } from "./records";
import { PlanView } from "./plan-view";

export type LessonTarget = {
  /** Jornada (aluno) da aula. */
  j: string;
  /** Ocorrência da agenda. */
  o: string;
  /** Grupo, quando aberto pela jornada de dupla ou turma. */
  g?: string;
  substitution?: boolean;
};

export function useLessonModal(opts: { onChanged?: () => void } = {}): {
  open: (target: LessonTarget) => void;
  modal: ReactNode;
} {
  const [target, setTarget] = useState<LessonTarget | null>(null);
  return {
    open: setTarget,
    modal: target ? (
      <LessonRecord
        key={target.o + (target.substitution ? ":sub" : "")}
        personId={target.j}
        occurrenceId={target.o}
        groupId={target.g}
        substitution={!!target.substitution}
        onClose={() => setTarget(null)}
        onChanged={opts.onChanged}
      />
    ) : null,
  };
}

/** Planejar aula (P-19) em modal; trocar de aula troca o conteúdo no lugar. */
export function usePlanModal(opts: { onChanged?: () => void } = {}): {
  open: (target: { j: string; o?: string; g?: string }) => void;
  modal: ReactNode;
} {
  const [target, setTarget] = useState<{ j: string; o?: string; g?: string } | null>(null);
  return {
    open: setTarget,
    modal: target ? (
      <PlanView
        key={target.j + ":" + (target.o || "")}
        personId={target.j}
        occurrenceId={target.o}
        groupId={target.g}
        onClose={() => setTarget(null)}
        onChanged={opts.onChanged}
        onSelect={(o) => setTarget({ ...target, o })}
      />
    ) : null,
  };
}
