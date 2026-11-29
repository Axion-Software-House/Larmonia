"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { hrefFor, screenRoutes, type RouteParams } from "@/domain/navigation";

/**
 * Retorno contextual para telas que desenham o próprio cabeçalho (padrão Stitch).
 * Mesma trilha de navegação do shell ("larmonia-next-trail"): volta ao ponto
 * de origem com filtros e posição; sem trilha, vai para a tela indicada.
 */
export function useBack(fallbackScreen: string, fallbackParams?: RouteParams) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const current = path + "?" + params.toString();
  const [previous, setPrevious] = useState<string | null>(null);
  useEffect(() => {
    try {
      const trail: string[] = JSON.parse(
        sessionStorage.getItem("larmonia-next-trail") || "[]",
      );
      const withoutCurrent =
        trail.at(-1) === current ? trail.slice(0, -1) : trail;
      setPrevious(withoutCurrent.at(-1) || null);
    } catch {
      setPrevious(null);
    }
  }, [current]);
  const previousScreen = previous
    ? Object.entries(screenRoutes).find(
        ([, route]) => route === previous.split("?")[0],
      )?.[0]
    : undefined;
  return {
    /** Código da tela de origem, quando conhecido (ex.: "P-02"). */
    previousScreen,
    /** Endereço de origem na trilha, quando houver. */
    previousUrl: previous,
    back: () =>
      router.push(previous || hrefFor(fallbackScreen, fallbackParams)),
  };
}
