"use client";
/**
 * Data de hoje segundo o servidor (`GET /api/saude/`, campo `horaServidor`),
 * no fuso institucional. Só para exibição (cabeçalho da P-01): a referência
 * operacional continua em `domain/records.ts` (`referenceDate`, AUD-04/05) e
 * o relógio do navegador não é usado. Sem resposta do servidor, `null`.
 */
import { useEffect, useState } from "react";

const FUSO = "America/Fortaleza";

export interface HojeServidor {
  /** AAAA-MM-DD no fuso institucional. */
  iso: string;
  /** Ex.: "Domingo, 6 de dezembro". */
  rotulo: string;
}

export async function hojeNoServidor(): Promise<HojeServidor | null> {
  try {
    const r = await fetch("/api/saude/", { cache: "no-store" });
    if (!r.ok) return null;
    const hora = (await r.json())?.horaServidor;
    if (typeof hora !== "string") return null;
    const instante = new Date(hora);
    if (Number.isNaN(instante.getTime())) return null;
    const iso = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(instante);
    const rotulo = new Intl.DateTimeFormat("pt-BR", {
      timeZone: FUSO,
      weekday: "long",
      day: "numeric",
      month: "long",
    }).format(instante);
    return { iso, rotulo: rotulo.charAt(0).toUpperCase() + rotulo.slice(1) };
  } catch {
    return null;
  }
}

/**
 * Data de hoje do servidor para cabeçalhos. undefined: carregando;
 * null: servidor sem resposta (quem usa mostra o dia da demonstração).
 */
export function useHojeServidor() {
  const [hoje, setHoje] = useState<HojeServidor | null | undefined>(undefined);
  useEffect(() => {
    let ativo = true;
    void hojeNoServidor().then((h) => {
      if (ativo) setHoje(h);
    });
    return () => {
      ativo = false;
    };
  }, []);
  return hoje;
}
