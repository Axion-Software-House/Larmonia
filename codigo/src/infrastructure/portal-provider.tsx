"use client";
import { TriangleAlert } from "lucide-react";
import { PageLoading } from "@/components/molecules/page-loading";
import {
  ToastStack,
  type ToastField,
  type ToastItem,
  type ToastTone,
} from "@/components/molecules/toast-stack";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { PortalState } from "@/domain/models";
import { initialState } from "@/data/catalog";
import { SessionRepository } from "./session-repository";
interface PortalContext {
  state: PortalState;
  update: (fn: (s: PortalState) => PortalState) => void;
  /** Toast do Portal. Padrão: confirmação (sucesso). */
  notice: (message: string, tone?: ToastTone, extra?: NoticeExtra) => void;
}
interface NoticeExtra {
  title?: string;
  fields?: ToastField[];
}
const DURACAO = 6000;
const MAX_TOASTS = 3;

/* ---------------------------------------------------------------------
 * Avisos de preenchimento como toast (07/12/2026, pedido do responsável:
 * "toast para qualquer aviso quando for obrigatório cadastrar algo").
 * Só apresentação; quem decide o que é obrigatório continua sendo cada
 * formulário (atributo required, validate do RecordForm, regras da tela).
 * 1. Campo inválido em qualquer formulário (evento `invalid`): no lugar
 *    do balão do navegador, um toast "Falta preencher" com os campos,
 *    foco e destaque (`data-missing`) no primeiro, até ser preenchido.
 * 2. Mensagens `role="alert"` das telas ("Informe o código", "Preencha os
 *    campos obrigatórios"…): também viram toast; o texto continua no
 *    formulário para leitores de tela e para quem rolar até ele.
 * ------------------------------------------------------------------- */
const REQUIRED_TEXT =
  /^(Preencha|Informe|Selecione|Escreva|Escolha|Indique|Descreva|Marque|Complete|Registre)/i;
type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const isControl = (el: unknown): el is Control =>
  el instanceof HTMLInputElement ||
  el instanceof HTMLTextAreaElement ||
  el instanceof HTMLSelectElement;
const isChoice = (el: Control) =>
  el instanceof HTMLInputElement &&
  (el.type === "radio" || el.type === "checkbox");
function cleanLabel(text?: string | null) {
  return (text || "")
    .replace(/\*/g, "")
    .replace(/\s*[·–-]\s*(opcional|obrigatóri[oa]).*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}
function labelOf(el: Control): string {
  if (isChoice(el)) {
    const legend = el.closest("fieldset")?.querySelector(":scope > legend");
    if (cleanLabel(legend?.textContent)) return cleanLabel(legend?.textContent);
  }
  const label = el.labels?.[0] || el.closest("label");
  return (
    cleanLabel(label?.querySelector(":scope > span")?.textContent) ||
    cleanLabel(el.getAttribute("aria-label")) ||
    cleanLabel(label?.textContent) ||
    "Campo obrigatório"
  );
}
function markMissing(el: Control) {
  const holder: HTMLElement = isChoice(el)
    ? (el.closest("fieldset") ?? el)
    : el;
  holder.setAttribute("data-missing", "");
  const clear = () => {
    holder.removeAttribute("data-missing");
    holder.removeEventListener("input", clear);
    holder.removeEventListener("change", clear);
  };
  holder.addEventListener("input", clear);
  holder.addEventListener("change", clear);
}
const Context = createContext<PortalContext | null>(null);
/**
 * Telas de acesso (login): não usam os registros do navegador. Não esperam a
 * abertura deles, para o formulário aparecer já na primeira pintura.
 */
const ACCESS_ROUTES = ["/login"];
export function PortalProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const access = ACCESS_ROUTES.some((r) => pathname.startsWith(r));
  const [state, setState] = useState<PortalState | null>(null);
  const [error, setError] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  // Tempo de cada toast: pausa ao passar o mouse ou focar, retoma depois.
  const timers = useRef(
    new Map<
      number,
      {
        timer?: ReturnType<typeof setTimeout>;
        restante: number;
        inicio: number;
      }
    >(),
  );
  const proximo = useRef(1);
  const dismiss = useCallback((id: number) => {
    const t = timers.current.get(id);
    if (t?.timer) clearTimeout(t.timer);
    timers.current.delete(id);
    setToasts((l) => l.filter((x) => x.id !== id));
  }, []);
  const agendar = useCallback(
    (id: number, ms: number) => {
      timers.current.set(id, {
        timer: setTimeout(() => dismiss(id), ms),
        restante: ms,
        inicio: performance.now(),
      });
    },
    [dismiss],
  );
  const pause = useCallback((id: number) => {
    const t = timers.current.get(id);
    if (!t?.timer) return;
    clearTimeout(t.timer);
    timers.current.set(id, {
      restante: Math.max(800, t.restante - (performance.now() - t.inicio)),
      inicio: 0,
    });
  }, []);
  const resume = useCallback(
    (id: number) => {
      const t = timers.current.get(id);
      if (!t || t.timer) return;
      agendar(id, t.restante);
    },
    [agendar],
  );
  const notice = useCallback(
    (message: string, tone: ToastTone = "success", extra?: NoticeExtra) => {
      if (!message) return;
      const id = proximo.current++;
      setToasts((l) => {
        const lista = [
          ...l,
          { id, message, tone, duration: DURACAO, ...extra },
        ];
        // Mantém só os mais recentes.
        lista.slice(0, Math.max(0, lista.length - MAX_TOASTS)).forEach((x) => {
          const t = timers.current.get(x.id);
          if (t?.timer) clearTimeout(t.timer);
          timers.current.delete(x.id);
        });
        return lista.slice(-MAX_TOASTS);
      });
      agendar(id, DURACAO);
    },
    [agendar],
  );
  const repo = useRef<SessionRepository | null>(null);
  useEffect(() => {
    function load() {
      try {
        repo.current = new SessionRepository(sessionStorage, initialState);
        setState(repo.current.read());
        setError("");
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : "Não foi possível acessar seus registros.",
        );
      }
    }
    load();
    window.addEventListener("pageshow", load);
    return () => window.removeEventListener("pageshow", load);
  }, []);
  // 1. Campos inválidos → toast "Falta preencher" (um por tentativa).
  useEffect(() => {
    let batch: Control[] = [];
    let pending: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      pending = undefined;
      const els = batch;
      batch = [];
      const seen = new Set<string>();
      const fields: ToastField[] = [];
      for (const el of els) {
        const label = labelOf(el);
        const key = (isChoice(el) && el.name) || label;
        if (seen.has(key)) continue;
        seen.add(key);
        markMissing(el);
        fields.push({ label, target: el });
      }
      const first = els[0];
      if (!first || !fields.length) return;
      if (document.activeElement !== first) {
        first.scrollIntoView({ behavior: "smooth", block: "center" });
        first.focus({ preventScroll: true });
      }
      const missing =
        first.validity.valueMissing ||
        (first.validity.customError &&
          REQUIRED_TEXT.test(first.validationMessage));
      if (fields.length > 1)
        notice(
          `Preencha os ${fields.length} campos abaixo para continuar.`,
          "warning",
          { fields },
        );
      else if (missing)
        notice(`Preencha “${fields[0].label}” para continuar.`, "warning");
      else
        notice(`${fields[0].label}: ${first.validationMessage}`, "warning", {
          title: "Confira este campo",
        });
    };
    const onInvalid = (e: Event) => {
      if (!isControl(e.target)) return;
      // Sem o balão do navegador: o aviso é o toast da Larmonia.
      e.preventDefault();
      batch.push(e.target);
      if (pending === undefined) pending = setTimeout(flush, 0);
    };
    document.addEventListener("invalid", onInvalid, true);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      if (pending) clearTimeout(pending);
    };
  }, [notice]);
  // 2. Mensagens role="alert" das telas → toast (sem repetir a mesma).
  useEffect(() => {
    const last = new WeakMap<Element, string>();
    const recent = new Map<string, number>();
    let frame = 0;
    const scan = () => {
      frame = 0;
      document.querySelectorAll('[role="alert"]').forEach((el) => {
        if (el.closest(".ds-toasts, .startup")) return;
        const text = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (last.get(el) === text) return;
        last.set(el, text);
        if (!text) return;
        const now = performance.now();
        if (now - (recent.get(text) ?? -Infinity) < 2500) return;
        recent.set(text, now);
        notice(text, "warning", {
          title: REQUIRED_TEXT.test(text) ? undefined : "Atenção",
        });
      });
    };
    const observer = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(scan);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [notice]);
  useEffect(() => {
    const mapa = timers.current;
    return () => mapa.forEach((t) => t.timer && clearTimeout(t.timer));
  }, []);
  if (error && !access)
    return (
      <main className="startup startup-error">
        <span className="startup-icon" aria-hidden>
          <TriangleAlert size={28} />
        </span>
        <h1>Vamos preservar seus registros</h1>
        <p role="alert">{error}</p>
        <a href="/referencia.html" className="button primary">
          Voltar ao portal de referência
        </a>
      </main>
    );
  if (!state && !access)
    return (
      <main className="startup" aria-busy="true">
        <PageLoading label="Abrindo sua jornada…" />
      </main>
    );
  const update = (fn: (s: PortalState) => PortalState) => {
    if (!repo.current) throw new Error("Aguarde a abertura dos registros.");
    try {
      setState(repo.current.update(fn));
    } catch (e) {
      notice(
        e instanceof Error
          ? e.message
          : "Não foi possível salvar. Seus dados anteriores permanecem guardados.",
        "error",
      );
      throw e;
    }
  };
  return (
    // Sem registros abertos (só nas rotas de acesso), o contexto fica nulo:
    // essas telas não leem nem gravam registros do navegador.
    <Context.Provider value={state ? { state, update, notice } : null}>
      {children}
      <ToastStack
        toasts={toasts}
        onDismiss={dismiss}
        onPause={pause}
        onResume={resume}
      />
    </Context.Provider>
  );
}
export function usePortal() {
  const value = useContext(Context);
  if (!value) throw new Error("PortalProvider necessário.");
  return value;
}
