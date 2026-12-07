"use client";
import { TriangleAlert } from "lucide-react";
import { PageLoading } from "@/components/molecules/page-loading";
import {
  ToastStack,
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
import type { PortalState } from "@/domain/models";
import { initialState } from "@/data/catalog";
import { SessionRepository } from "./session-repository";
interface PortalContext {
  state: PortalState;
  update: (fn: (s: PortalState) => PortalState) => void;
  /** Toast do Portal. Padrão: confirmação (sucesso). */
  notice: (message: string, tone?: ToastTone) => void;
}
const DURACAO = 6000;
const MAX_TOASTS = 3;
const Context = createContext<PortalContext | null>(null);
export function PortalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PortalState | null>(null);
  const [error, setError] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  // Tempo de cada toast: pausa ao passar o mouse ou focar, retoma depois.
  const timers = useRef(
    new Map<number, { timer?: ReturnType<typeof setTimeout>; restante: number; inicio: number }>(),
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
    timers.current.set(id, { restante: Math.max(800, t.restante - (performance.now() - t.inicio)), inicio: 0 });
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
    (message: string, tone: ToastTone = "success") => {
      if (!message) return;
      const id = proximo.current++;
      setToasts((l) => {
        const lista = [...l, { id, message, tone, duration: DURACAO }];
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
  useEffect(() => {
    const mapa = timers.current;
    return () => mapa.forEach((t) => t.timer && clearTimeout(t.timer));
  }, []);
  if (error)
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
  if (!state)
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
    <Context.Provider value={{ state, update, notice }}>
      {children}
      <ToastStack toasts={toasts} onDismiss={dismiss} onPause={pause} onResume={resume} />
    </Context.Provider>
  );
}
export function usePortal() {
  const value = useContext(Context);
  if (!value) throw new Error("PortalProvider necessário.");
  return value;
}
