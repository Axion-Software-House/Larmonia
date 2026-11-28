/** Substituto de next/navigation para o protótipo em arquivo único. */
import { useMemo } from "react";
import { back, navigate, useRoute } from "../router";

export function useRouter() {
  return {
    push: (href: string) => navigate(href),
    replace: (href: string) => navigate(href, true),
    back,
    forward: () => {},
    refresh: () => {},
    prefetch: () => {},
  };
}
export function usePathname() {
  return useRoute().path;
}
export function useSearchParams() {
  const { search } = useRoute();
  return useMemo(() => new URLSearchParams(search), [search]);
}
export function notFound(): never {
  throw new Error("Tela não encontrada no protótipo.");
}
