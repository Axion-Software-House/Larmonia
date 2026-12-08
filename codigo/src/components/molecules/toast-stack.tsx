"use client";
/**
 * Toasts do Portal Larmonia: cartão com ícone na cor do tipo, a estrela da
 * logo, barra de tempo nas três cores da marca e botão de fechar. Só
 * apresentação: a fila e o tempo de cada aviso ficam em quem usa (o
 * PortalProvider). Sucesso e informação são anunciados com cortesia
 * (role="status"); erro e "falta preencher", de imediato (role="alert").
 *
 * "warning" (07/12/2026): aviso de campo obrigatório ("Falta preencher"),
 * em laranja, com os campos em pílulas; tocar numa pílula leva ao campo.
 */
import { Icon } from "@/components/atoms/icon";

export type ToastTone = "success" | "info" | "error" | "warning";
export interface ToastField {
  label: string;
  /** Campo a focar ao tocar na pílula. */
  target?: HTMLElement;
}
export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
  /** Título no lugar do padrão do tipo. */
  title?: string;
  fields?: ToastField[];
  /** Duração total em ms (a barra de tempo acompanha). */
  duration: number;
}

const ICON: Record<ToastTone, string> = {
  success: "check_circle",
  info: "info",
  error: "error",
  warning: "edit_note",
};
const TITLE: Record<ToastTone, string> = {
  success: "Tudo certo",
  info: "Para você saber",
  error: "Não foi possível concluir",
  warning: "Falta preencher",
};
const ASSERTIVE: Record<ToastTone, boolean> = {
  success: false,
  info: false,
  error: true,
  warning: true,
};
function goTo(el?: HTMLElement) {
  if (!el?.isConnected) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.focus({ preventScroll: true });
}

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
          role={ASSERTIVE[t.tone] ? "alert" : "status"}
          aria-live={ASSERTIVE[t.tone] ? "assertive" : "polite"}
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
            <strong>{t.title || TITLE[t.tone]}</strong>
            <span>{t.message}</span>
            {t.fields && t.fields.length > 0 && (
              <span className="ds-toast-fields">
                {t.fields.map((f, i) => (
                  <button
                    type="button"
                    key={i}
                    className="ds-toast-field"
                    onClick={() => goTo(f.target)}
                    disabled={!f.target}
                  >
                    {f.label}
                  </button>
                ))}
              </span>
            )}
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
