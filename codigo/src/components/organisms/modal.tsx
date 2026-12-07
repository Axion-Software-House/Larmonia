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
  onClose,
  closeLabel = "Fechar",
  children,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  onClose: () => void;
  closeLabel?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    // A página de trás não rola enquanto o modal está aberto.
    document.documentElement.classList.add("has-modal");
    return () => {
      document.documentElement.classList.remove("has-modal");
      previous?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="ds-modal"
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
          <div className="ds-modal-titles">
            {eyebrow && <span className="ds-modal-eyebrow">{eyebrow}</span>}
            <h2 id={titleId}>{title}</h2>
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
