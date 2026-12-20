"use client";
/**
 * BC-D-01 · Sincronização com o Emusys (Direção e Coordenação).
 * Uso: `import { EmusysSync } from "./emusys-sync";` (sem props).
 * Ao montar, sincroniza sozinha se a última passou de 15 min; o botão força.
 * O Emusys é só leitura; o servidor decide intervalo e simultaneidade.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/atoms/button";
import { Icon } from "@/components/atoms/icon";
import { enviarApi, lerApi } from "@/infrastructure/api-portal";

const CAMINHO = "/api/integracao/emusys/sincronizar/";
const INTERVALO_MS = 15 * 60_000;

interface Ultima {
  iniciadaEm: string;
  concluidaEm: string | null;
}
interface Estado {
  ativa: boolean;
  emAndamento: boolean;
  ultima: Ultima | null;
}
interface Resposta {
  estado: "inativa" | "em_andamento" | "recente" | "concluida";
  ultima?: Ultima | null;
}
type Fase = "lendo" | "pronto" | "carregando" | "sucesso" | "erro" | "inativa";

const quando = (u: Ultima | null) =>
  u
    ? new Date(u.concluidaEm ?? u.iniciadaEm).toLocaleString("pt-BR", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : "ainda não houve";

export function EmusysSync() {
  const [fase, setFase] = useState<Fase>("lendo");
  const [ultima, setUltima] = useState<Ultima | null>(null);
  const [aviso, setAviso] = useState("");
  const emCurso = useRef(false);

  const sincronizar = useCallback(async (origem: "manual" | "automatica") => {
    if (emCurso.current) return;
    emCurso.current = true;
    setFase("carregando");
    setAviso("");
    try {
      const r = await enviarApi<Resposta>(CAMINHO, { origem });
      if (r.ultima !== undefined) setUltima(r.ultima);
      if (r.estado === "inativa") setFase("inativa");
      else if (r.estado === "em_andamento") {
        setAviso("Já há uma sincronização em andamento.");
        setFase("pronto");
      } else setFase(r.estado === "concluida" ? "sucesso" : "pronto");
    } catch {
      setFase("erro");
    } finally {
      emCurso.current = false;
    }
  }, []);

  useEffect(() => {
    const parar = new AbortController();
    lerApi<Estado>(CAMINHO, parar.signal)
      .then((e) => {
        setUltima(e.ultima);
        if (!e.ativa) return setFase("inativa");
        const velha =
          !e.ultima ||
          Date.now() - new Date(e.ultima.iniciadaEm).getTime() > INTERVALO_MS;
        if (velha && !e.emAndamento) void sincronizar("automatica");
        else setFase("pronto");
      })
      .catch(() => {
        if (!parar.signal.aborted) setFase("erro");
      });
    return () => parar.abort();
  }, [sincronizar]);

  const ocupado = fase === "lendo" || fase === "carregando";
  return (
    <div className="emusys-sync" role="status" aria-live="polite">
      <span className="emusys-sync-texto">
        <Icon name="sync" size={16} />
        <span>
          {fase === "inativa"
            ? "Sincronização com o Emusys inativa neste ambiente."
            : `Última sincronização: ${quando(ultima)}`}
        </span>
      </span>
      {fase === "carregando" && <span>Sincronizando…</span>}
      {fase === "sucesso" && <span>Dados atualizados.</span>}
      {fase === "erro" && <span>Não foi possível sincronizar agora.</span>}
      {aviso && <span>{aviso}</span>}
      {fase !== "inativa" && (
        <Button
          variant="quiet"
          disabled={ocupado}
          onClick={() => void sincronizar("manual")}
        >
          Sincronizar agora
        </Button>
      )}
    </div>
  );
}
