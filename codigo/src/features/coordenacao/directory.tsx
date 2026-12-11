"use client";
import { currentTeacher } from "@/domain/people";
import type { Person, PortalState } from "@/domain/models";

/**
 * Professor titular atual da Jornada. Fonte única em `domain/people.ts`.
 */
export const teacherOf = (s: PortalState, p: Person) =>
  currentTeacher(s, p) || "Professor não informado nesta base";

/** Cor por situação (padrão Stitch): só aparência. */
export function statusTone(status: string) {
  if (/^(Sem|Não) /i.test(status)) return "neutral";
  if (/Devolvido|Ajuste|atraso|vencid/i.test(status)) return "red";
  if (/Em análise|Enviado|Aguardando|pendente/i.test(status)) return "amber";
  if (
    /Aprovado|Entregue|Acompanhamento ativo|Mapa registrado|Conclu/i.test(
      status,
    )
  )
    return "green";
  return status ? "blue" : undefined;
}
