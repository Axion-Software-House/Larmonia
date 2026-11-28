"use client";
import { TriangleAlert } from "lucide-react";
import { PageLoading } from "@/components/molecules/page-loading";
import {
  createContext,
  useContext,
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
  notice: (message: string) => void;
}
const Context = createContext<PortalContext | null>(null);
export function PortalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PortalState | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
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
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message]);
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
      setMessage(
        e instanceof Error
          ? e.message
          : "Não foi possível salvar. Seus dados anteriores permanecem guardados.",
      );
      throw e;
    }
  };
  return (
    <Context.Provider value={{ state, update, notice: setMessage }}>
      {children}
      <div className="toast" role="status" aria-live="polite">
        {message}
      </div>
    </Context.Provider>
  );
}
export function usePortal() {
  const value = useContext(Context);
  if (!value) throw new Error("PortalProvider necessário.");
  return value;
}
