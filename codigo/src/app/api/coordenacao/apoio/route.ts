/**
 * C-02 · GET /nova/api/coordenacao/apoio/?fila=&minhas=1: fila de pedidos
 * de apoio dos núcleos da sessão (Direção: todos), com o estado na fila, o
 * responsável principal e a novidade. Regras em
 * src/server/servicos/coordenacao/pedidos.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarFila, type FiltroFila } from "@/server/servicos/coordenacao/pedidos";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  const q = new URL(r.url).searchParams;
  return comSessao(r, (db, sessao) =>
    listarFila(db, sessao, {
      ...(q.get("fila") ? { fila: q.get("fila") as FiltroFila["fila"] } : {}),
      minhas: q.get("minhas") === "1",
    }),
  );
}
