/**
 * Roteador em memória do protótipo clicável (arquivo único).
 * Substitui o roteamento do Next.js só para a versão navegável publicada:
 * mesmas rotas de src/domain/navigation.ts, sem servidor.
 */
import { useSyncExternalStore } from "react";

export interface Route {
  path: string;
  search: string;
}

/** Prefixo antigo do Portal (até 06/12/2026): links com /nova continuam aceitos. */
const BASE = "/nova";
let current: Route = { path: "/professor/inicio/", search: "" };
const stack: Route[] = [current];
const listeners = new Set<() => void>();

export function parseHref(href: string): Route | null {
  if (!href || /^(https?:|mailto:|tel:)/i.test(href)) return null;
  let h = href.replace(/#.*$/, "");
  if (h.startsWith(BASE)) h = h.slice(BASE.length);
  if (!h.startsWith("/")) return null;
  const [path, search = ""] = h.split("?");
  const normalized = path === "/" || path === "" ? "/professor/inicio/" : path.endsWith("/") ? path : path + "/";
  return { path: normalized, search };
}

function emit(scroll: boolean) {
  listeners.forEach((l) => l());
  if (scroll) window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
}

export function navigate(href: string, replace = false) {
  const next = parseHref(href);
  if (!next) return false;
  current = next;
  if (replace) stack[stack.length - 1] = next;
  else stack.push(next);
  emit(true);
  return true;
}

export function back() {
  if (stack.length > 1) {
    stack.pop();
    current = stack[stack.length - 1];
    emit(true);
  }
}

export function useRoute(): Route {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => current,
  );
}
