"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/atoms/button";
export function ConfirmDialog({
  title,
  children,
  onClose,
  onConfirm,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.showModal();
    return () => {
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="confirm-title"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog-head">
        <h2 id="confirm-title">{title}</h2>
        <Button
          variant="quiet"
          aria-label="Fechar conferência"
          onClick={onClose}
        >
          <X size={20} />
        </Button>
      </div>
      <div className="dialog-body">
        {children}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="dialog-actions">
        <Button onClick={onClose}>Voltar à edição</Button>
        <Button
          variant="primary"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            try {
              onConfirm();
              onClose();
            } catch (e) {
              setError(
                e instanceof Error ? e.message : "Não foi possível salvar.",
              );
              setBusy(false);
            }
          }}
        >
          Confirmar registro
        </Button>
      </div>
    </dialog>
  );
}
