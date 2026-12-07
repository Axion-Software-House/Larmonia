"use client";
/**
 * Toasts do Portal Larmonia: cartão com ícone na cor do tipo, a estrela da
 * logo, barra de tempo nas três cores da marca e botão de fechar. Só
 * apresentação: a fila e o tempo de cada aviso ficam em quem usa (o
 * PortalProvider). Sucesso e informação são anunciados com cortesia
 * (role="status"); erro, de imediato (role="alert").
 */
import { Icon } from "@/components/atoms/icon";

export type ToastTone = "success" | "info" | "error";
export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  /** Duração total em ms (a barra de tempo acompanha). */
  duration: number;
}

const ICON: Record<ToastTone, string> = {
  success: "check_circle",
  info: "info",
  error: "error",
};
const TITLE: Record<ToastTone, string> = {
  success: "Tudo certo",
  info: "Para você saber",
  error: "Não foi possível concluir",
};

export function ToastStack({
  toasts,
  onDismiss,
  onPause,
  onResume,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
  onPause: (id: number) => void;
  onResume: (id: number) => void;
}) {
  return (
    <div className="ds-toasts" aria-label="Avisos do Portal">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`ds-toast tone-${t.tone}`}
          role={t.tone === "error" ? "alert" : "status"}
          aria-live={t.tone === "error" ? "assertive" : "polite"}
          style={{ ["--toast-duration" as string]: `${t.duration}ms` }}
          onMouseEnter={() => onPause(t.id)}
          onMouseLeave={() => onResume(t.id)}
          onFocus={() => onPause(t.id)}
          onBlur={() => onResume(t.id)}
        >
          <span className="ds-toast-icon" aria-hidden>
            <Icon name={ICON[t.tone]} size={22} />
            <span className="ds-toast-spark" />
          </span>
          <span className="ds-toast-text">
            <strong>{TITLE[t.tone]}</strong>
            <span>{t.message}</span>
          </span>
          <button
            type="button"
            className="ds-toast-close"
            aria-label="Fechar aviso"
            onClick={() => onDismiss(t.id)}
          >
            <Icon name="close" size={18} />
          </button>
          <span className="ds-toast-timer" aria-hidden />
        </div>
      ))}
    </div>
  );
}
