"use client";
import type { ReactNode } from "react";
import { setReferenceDate } from "@/domain/records";

/**
 * Entrega ao domínio a data de hoje calculada pelo servidor (layout), antes
 * de qualquer filho renderizar, no servidor (SSR) e no navegador (hidratação).
 * Idempotente: mesma data nos dois lados; o relógio do navegador não é usado.
 */
export function ReferenciaTemporal({ iso, children }: { iso: string; children: ReactNode }) {
  setReferenceDate(iso);
  return <>{children}</>;
}
