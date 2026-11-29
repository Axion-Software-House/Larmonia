"use client";
import { usePathname, useSearchParams } from "next/navigation";
/** Demonstration context only. Production identity must come from the authenticated server session. */
export function useActingAuthor() {
  const path = usePathname();
  const params = useSearchParams();
  const direction = path.includes("/direcao/") || params.get("acting") === "direcao";
  return { direction, author: direction ? "Priscilla · Direção (demonstração)" : "Coordenação" };
}
