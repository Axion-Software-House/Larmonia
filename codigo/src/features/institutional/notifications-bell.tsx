"use client";
/**
 * S-02 no shell: o sino abre um cartão com os avisos não lidos, com acesso
 * direto à ação, em vez de levar a outra página. Mesma fonte e mesmas regras
 * da tela de Notificações (`./notices`): marcar como lido não resolve a
 * pendência, e a autorização é conferida de novo ao abrir o destino. A tela
 * completa (histórico) continua em "Ver todas".
 */
import { useEffect, useId, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { Profile } from "@/domain/models";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import { useNotices, useNoticeReads } from "./notices";

const MAX = 5;

export function NotificationsBell({ profile }: { profile: Profile }) {
  const notices = useNotices(profile);
  const { reads, markRead } = useNoticeReads();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const path = usePathname();
  const params = useSearchParams();
  const unread = notices.filter((n) => !reads[n.id]);
  const shown = unread.slice(0, MAX);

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
          {shown.length > 0 ? (
            <ul className="ds-bell-list" aria-label="Avisos não lidos">
              {shown.map((n, i) => (
                <li key={n.id} className="ds-bell-item" style={{ ["--i" as string]: i }}>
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
          <footer className="ds-bell-foot">
            <PortalLink screen="S-02" params={{ requester: profile }} className="ds-bell-all">
              {unread.length > MAX ? `Ver todas (${unread.length})` : "Ver todas e o histórico"}
              <Icon name="chevron_right" size={16} />
            </PortalLink>
          </footer>
        </section>
      )}
    </div>
  );
}
