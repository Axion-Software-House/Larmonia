"use client";
import Link from "next/link";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useState, type ReactNode } from "react";
import { hrefFor, screenRoutes, type RouteParams } from "@/domain/navigation";
import { usePortal } from "@/infrastructure/portal-provider";
export function PortalLink({
  screen,
  params = {},
  children,
  className = "text-link",
  current = false,
  legacy = false,
  role,
  title,
}: {
  screen: string;
  params?: RouteParams;
  children: ReactNode;
  className?: string;
  current?: boolean;
  legacy?: boolean;
  /** Papel ARIA quando o link é item de menu (ex.: menu do perfil). */
  role?: string;
  /** Dica ao passar o mouse (ex.: menu lateral recolhido, só com ícones). */
  title?: string;
}) {
  const { update } = usePortal();
  const { direction } = useActingAuthor();
  // Links de menu (sem registro no endereço) trazem a tela inteira antes do
  // clique; os de registro, só quando a pessoa aponta, foca ou toca. A tela
  // não leva dado institucional: os dados vêm da API, com sessão conferida.
  const [intencao, setIntencao] = useState(false);
  const semRegistro = Object.entries(params).every(([k, v]) => !v || k === "acting");
  const aoIndicar = () => setIntencao(true);
  params = { ...params, ...(direction && /^[ACDFTS]-/.test(screen) && params.acting === undefined ? { acting: "direcao" } : {}) };
  const query = new URLSearchParams(
    Object.entries(params).filter(([, v]) => !!v) as [string, string][],
  ).toString();
  const href = legacy
    ? "/#" + screen + (query ? "?" + query : "")
    : hrefFor(screen, params);
  if (screenRoutes[screen] && !legacy)
    return (
      <Link
        href={href}
        prefetch={semRegistro || intencao ? true : null}
        onMouseEnter={aoIndicar}
        onFocus={aoIndicar}
        onTouchStart={aoIndicar}
        className={className}
        role={role}
        title={title}
        aria-current={current ? "page" : undefined}
      >
        {children}
      </Link>
    );
  return (
    <a
      className={className}
      href={href}
      role={role}
      title={title}
      aria-current={current ? "page" : undefined}
      onClick={(e) => {
        try {
          update((s) => ({
            ...s,
            person: params.j || s.person,
            occurrence: params.o || s.occurrence,
            professor: { ...s.professor, group: params.g || null },
          }));
          sessionStorage.setItem(
            "larmonia-next-return",
            window.location.pathname + window.location.search,
          );
        } catch {
          e.preventDefault();
        }
      }}
    >
      {children}
    </a>
  );
}
