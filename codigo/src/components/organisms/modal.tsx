"use client";
/**
 * Modal do novo padrão visual (07/12/2026): `<dialog>` nativo em modo modal,
 * com foco preso pelo navegador, Esc e clique fora para fechar, título
 * ligado por `aria-labelledby` e devolução do foco ao fechar. Só
 * apresentação: quem abre decide o que fechar significa (ex.: voltar à lista).
 */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "@/components/atoms/icon";

export function Modal({
  title,
  eyebrow,
  icon,
  tone = "blue",
  lead,
  className = "",
  onClose,
  closeLabel = "Fechar",
  open,
  children,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  /** Ícone Material Symbols do cabeçalho (layout novo, 08/12/2026). */
  icon?: string;
  /** Cor do ícone e do topo: azul, coral, amarelo, laranja ou verde. */
  tone?: "blue" | "coral" | "yellow" | "orange" | "green";
  /** Texto de apoio curto, logo abaixo do título. */
  lead?: ReactNode;
  className?: string;
  onClose: () => void;
  closeLabel?: string;
  /**
   * Controle externo (opcional): o modal fica montado e só abre quando
   * `open` é verdadeiro, mantendo o conteúdo na página (formulários
   * registrados). Sem `open`, abre ao montar, como antes.
   */
  open?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const shown = open ?? true;
  useEffect(() => {
    const dialog = ref.current;
    if (!shown) {
      if (dialog?.open) dialog.close();
      return;
    }
    const previous = document.activeElement as HTMLElement | null;
    if (dialog && !dialog.open) dialog.showModal();
    // A página de trás não rola enquanto o modal está aberto.
    document.documentElement.classList.add("has-modal");
    return () => {
      document.documentElement.classList.remove("has-modal");
      previous?.focus?.({ preventScroll: true });
    };
  }, [shown]);
  return (
    <dialog
      ref={ref}
      className={`ds-modal tone-${tone} ${className}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="ds-modal-panel">
        <header className="ds-modal-head">
          {icon && (
            <span className="ds-modal-icon" aria-hidden>
              <Icon name={icon} size={24} />
            </span>
          )}
          <div className="ds-modal-titles">
            {eyebrow && <span className="ds-modal-eyebrow">{eyebrow}</span>}
            <h2 id={titleId}>{title}</h2>
            {lead && <p className="ds-modal-lead">{lead}</p>}
          </div>
          <button
            type="button"
            className="ds-modal-close"
            onClick={onClose}
            aria-label={closeLabel}
            title={closeLabel}
          >
            <Icon name="close" size={22} />
          </button>
        </header>
        <div className="ds-modal-body">{children}</div>
      </div>
    </dialog>
  );
}
