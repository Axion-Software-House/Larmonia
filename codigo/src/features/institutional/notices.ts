"use client";
/**
 * S-02 · Avisos do portal (fonte única no servidor para a tela de
 * Notificações e para o painel do sino no shell; EN-30 / ESC-50).
 * Marcar como lido grava no servidor para a própria conta e não resolve a
 * pendência subjacente; a autorização é conferida de novo ao abrir o destino.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { enviarApi, useLeitura } from "@/infrastructure/api-portal";
import {
  avisoComoNotice,
  type AreaAviso,
  type Notice,
  type RespostaAvisosServidor,
} from "@/domain/avisos-servidor";
import type { Profile } from "@/domain/models";

export type { Notice };

const AREAS_SERVIDOR = new Set<string>(["professor", "coordenacao", "direcao"]);
const EVENTO_LEITURA = "larmonia:avisos-lidos";

export function useAvisos(profile: Profile) {
  const area = AREAS_SERVIDOR.has(profile) ? (profile as AreaAviso) : null;
  const { dados, erro, codigo, carregando, recarregar } = useLeitura<RespostaAvisosServidor>(
    area ? `/api/avisos/?area=${area}` : null,
  );
  const [locais, setLocais] = useState<Record<string, string>>({});
  const [erroMarcacao, setErroMarcacao] = useState("");

  useEffect(() => {
    const aoMarcar = (ev: Event) => {
      const novas = (ev as CustomEvent<Record<string, string>>).detail;
      if (novas && typeof novas === "object") {
        setLocais((prev) => ({ ...prev, ...novas }));
      }
    };
    window.addEventListener(EVENTO_LEITURA, aoMarcar);
    return () => window.removeEventListener(EVENTO_LEITURA, aoMarcar);
  }, []);

  const notices = useMemo(() => (dados?.itens ?? []).map(avisoComoNotice), [dados?.itens]);
  const reads = useMemo(
    () => ({ ...(dados?.leituras ?? {}), ...locais }),
    [dados?.leituras, locais],
  );

  const markRead = useCallback(async (ids: string[]) => {
    if (!ids.length) return;
    setErroMarcacao("");
    try {
      const res = await enviarApi<{ leituras: Record<string, string> }>("/api/avisos/leitura/", {
        ids,
      });
      setLocais((prev) => ({ ...prev, ...res.leituras }));
      window.dispatchEvent(new CustomEvent(EVENTO_LEITURA, { detail: res.leituras }));
    } catch (e) {
      setErroMarcacao(
        e instanceof Error
          ? e.message
          : "Não foi possível marcar como lido agora. Tente de novo em instantes.",
      );
    }
  }, []);

  return { notices, reads, markRead, carregando, erro, codigo, erroMarcacao, recarregar };
}
