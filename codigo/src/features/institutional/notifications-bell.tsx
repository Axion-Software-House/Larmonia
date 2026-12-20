"use client";
/**
 * S-02 no shell: o sino abre um cartão com os avisos não lidos, com acesso
 * direto à ação, em vez de levar a outra página. Mesma fonte e mesmas regras
 * da tela de Notificações (`./notices`): marcar como lido não resolve a
 * pendência, e a autorização é conferida de novo ao abrir o destino. Todos
 * os avisos ficam no próprio cartão, com rolagem: primeiro os não lidos,
 * depois os lidos (histórico), sem levar a outra página.
 */
import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { Profile } from "@/domain/models";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import { useAvisos } from "./notices";

export function NotificationsBell({ profile }: { profile: Profile }) {
  const { notices, reads, markRead, erroMarcacao } = useAvisos(profile);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const path = usePathname();
  const params = useSearchParams();
  const unread = notices.filter((n) => !reads[n.id]);
  const read = notices.filter((n) => reads[n.id]);

  // Fecha ao navegar, com Esc ou clicando fora.
  useEffect(() => setOpen(false), [path, params]);
  useEffect(() => {
    if (!open) return;
    const fora = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        box.current?.querySelector<HTMLElement>(".ds-bell-button")?.focus();
      }
    };
    document.addEventListener("mousedown", fora);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  const label =
    unread.length === 0
      ? "Notificações, nenhum aviso novo"
      : `Notificações, ${unread.length === 1 ? "1 aviso novo" : `${unread.length} avisos novos`}`;

  return (
    <div className="ds-bell ds-topbar-bell" ref={box}>
      <button
        type="button"
        className="ds-icon-button ds-bell-button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
      >
        <Icon name="notifications" size={24} />
        {unread.length > 0 && (
          <span className="ds-bell-badge" aria-hidden>
            {unread.length > 99 ? "99+" : unread.length}
          </span>
        )}
      </button>
      {open && (
        <section id={panelId} className="ds-bell-panel" role="dialog" aria-label="Notificações">
          <header className="ds-bell-head">
            <div>
              <h2>Notificações</h2>
              <p>
                {unread.length === 0
                  ? "Nenhum aviso novo"
                  : unread.length === 1
                    ? "1 aviso novo"
                    : `${unread.length} avisos novos`}
              </p>
            </div>
            {unread.length > 0 && (
              <button
                type="button"
                className="ds-bell-markall"
                onClick={() => markRead(unread.map((n) => n.id))}
              >
                <Icon name="done_all" size={16} />
                Marcar todos como lidos
              </button>
            )}
          </header>
          {erroMarcacao && (
            <p className="ds-bell-meta" role="status">
              {erroMarcacao}
            </p>
          )}
          {notices.length > 0 ? (
            <div className="ds-bell-scroll">
              {unread.length > 0 ? (
                <ul className="ds-bell-list" aria-label="Avisos não lidos">
                  {unread.map((n, i) => (
                    <li key={n.id} className="ds-bell-item" style={{ ["--i" as string]: Math.min(i, 8) }}>
                      <span className={`ds-bell-icon tone-${n.tone}`} aria-hidden>
                        <Icon name={n.icon} size={18} />
                      </span>
                      <span className="ds-bell-text">
                        <span className="ds-bell-kicker">{n.kicker}</span>
                        <strong>{n.name}</strong>
                        {n.meta && <span className="ds-bell-meta">{n.meta}</span>}
                        <span className="ds-bell-actions">
                          <PortalLink screen={n.screen} params={n.params} className="ds-bell-go">
                            {n.action}
                            <Icon name="arrow_forward" size={14} />
                          </PortalLink>
                          <button
                            type="button"
                            className="ds-bell-read"
                            onClick={() => markRead([n.id])}
                          >
                            Marcar como lido
                          </button>
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ds-bell-empty">
                  <Icon name="notifications_off" size={24} />
                  Tudo em dia. Nenhum aviso novo.
                </p>
              )}
              {read.length > 0 && (
                <>
                  <h3 className="ds-bell-section">Lidas</h3>
                  <ul className="ds-bell-list is-read" aria-label="Avisos lidos">
                    {read.map((n) => (
                      <li key={n.id} className="ds-bell-item">
                        <span className={`ds-bell-icon tone-${n.tone}`} aria-hidden>
                          <Icon name={n.icon} size={18} />
                        </span>
                        <span className="ds-bell-text">
                          <span className="ds-bell-kicker">{n.kicker}</span>
                          <strong>{n.name}</strong>
                          <span className="ds-bell-meta">
                            Lido em {new Date(reads[n.id]).toLocaleDateString("pt-BR")}
                          </span>
                          <span className="ds-bell-actions">
                            <PortalLink screen={n.screen} params={n.params} className="ds-bell-go">
                              {n.action}
                              <Icon name="arrow_forward" size={14} />
                            </PortalLink>
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : (
            <p className="ds-bell-empty">
              <Icon name="notifications_off" size={24} />
              Tudo em dia. Nenhum aviso por aqui.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
