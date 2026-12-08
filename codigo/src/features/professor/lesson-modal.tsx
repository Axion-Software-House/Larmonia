"use client";
/**
 * Registrar aula (P-04) e Aula de substituição (P-10) em modal sobre a tela
 * de origem (08/12/2026). Mesmo componente, regras e gravação das rotas
 * /professor/registro e /professor/substituicao, que continuam existindo
 * para links de pendências e avisos. Fechar volta à tela de origem.
 */
import { useState, type ReactNode } from "react";
import { LessonRecord } from "./records";

export type LessonTarget = {
  /** Jornada (aluno) da aula. */
  j: string;
  /** Ocorrência da agenda. */
  o: string;
  /** Grupo, quando aberto pela jornada de dupla ou turma. */
  g?: string;
  substitution?: boolean;
};

export function useLessonModal(): {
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
      />
    ) : null,
  };
}
