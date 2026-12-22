"use client";
/**
 * BC-D-01 · Sincronização com o Emusys pelo menu lateral (Direção e
 * Coordenação). O Emusys é só leitura; o servidor decide intervalo,
 * simultaneidade e permissão.
 *
 * O menu aparece em toda tela, então o estado é um só por aba (não pisca nem
 * relê a cada troca de página): a conferência com o servidor acontece no
 * máximo uma vez por minuto e, se a última sincronização passou do intervalo
 * mínimo, sincroniza sozinha. O botão força.
 */
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { enviarApi, lerApi, limparCacheLeituras } from "./api-portal";

const CAMINHO = "/api/integracao/emusys/sincronizar/";
const CONFERENCIA_MINIMA_MS = 60_000;

export type FaseSincronizacao =
  | "lendo"
  | "pronto"
  | "carregando"
  | "sucesso"
  | "erro"
  | "inativa";

interface Ultima {
  rotulo: string;
}
interface EstadoServidor {
  ativa: boolean;
  emAndamento: boolean;
  deveSincronizar: boolean;
  ultima: Ultima | null;
}
interface RespostaServidor {
  estado: "inativa" | "em_andamento" | "recente" | "concluida";
  ultima?: Ultima | null;
}

export interface SincronizacaoEmusys {
  fase: FaseSincronizacao;
  /** Data e hora da última, já formatadas pelo servidor; nula se nunca houve. */
  ultima: string | null;
  aviso: string;
}

let estado: SincronizacaoEmusys = { fase: "lendo", ultima: null, aviso: "" };
const ouvintes = new Set<() => void>();
let emCurso = false;
let conferidoEm = Number.NEGATIVE_INFINITY;

function definir(parte: Partial<SincronizacaoEmusys>) {
  estado = { ...estado, ...parte };
  ouvintes.forEach((f) => f());
}
function assinar(f: () => void) {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
}
const rotulo = (u: Ultima | null | undefined) => (u ? u.rotulo : null);

async function sincronizar(origem: "manual" | "automatica") {
  if (emCurso) return;
  emCurso = true;
  definir({ fase: "carregando", aviso: "" });
  try {
    const r = await enviarApi<RespostaServidor>(CAMINHO, { origem }, { manterCache: true });
    // Só uma sincronização concluída muda dados; as demais respostas não
    // apagam o que as telas já leram.
    if (r.estado === "concluida") limparCacheLeituras();
    const ultima = r.ultima !== undefined ? rotulo(r.ultima) : estado.ultima;
    if (r.estado === "inativa") definir({ fase: "inativa", ultima });
    else if (r.estado === "em_andamento")
      definir({
        fase: "pronto",
        ultima,
        aviso: "Já há uma sincronização em andamento.",
      });
    else
      definir({
        fase: r.estado === "concluida" ? "sucesso" : "pronto",
        ultima,
      });
  } catch {
    // Pode ter gravado uma parte antes de falhar.
    limparCacheLeituras();
    definir({ fase: "erro" });
  } finally {
    emCurso = false;
  }
}

async function conferir() {
  const agora = performance.now();
  if (emCurso || agora - conferidoEm < CONFERENCIA_MINIMA_MS) return;
  conferidoEm = agora;
  try {
    const e = await lerApi<EstadoServidor>(CAMINHO);
    if (!e.ativa) return definir({ fase: "inativa", ultima: rotulo(e.ultima) });
    definir({
      ultima: rotulo(e.ultima),
      fase: estado.fase === "lendo" ? "pronto" : estado.fase,
      aviso: e.emAndamento
        ? "Já há uma sincronização em andamento."
        : estado.aviso,
    });
    if (e.deveSincronizar) void sincronizar("automatica");
  } catch {
    conferidoEm = Number.NEGATIVE_INFINITY;
    if (estado.fase === "lendo") definir({ fase: "erro" });
  }
}

/** `ativo` falso (perfis sem sincronização) não consulta o servidor. */
export function useSincronizacaoEmusys(ativo: boolean) {
  const atual = useSyncExternalStore(
    assinar,
    () => estado,
    () => estado,
  );
  useEffect(() => {
    if (ativo) void conferir();
  }, [ativo]);
  const forcar = useCallback(() => void sincronizar("manual"), []);
  return { ...atual, sincronizar: forcar };
}
