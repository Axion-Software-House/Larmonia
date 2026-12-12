/**
 * T-01 · estado do conector Emusys em números (sem credencial).
 * GET /api/tecnico/integracao/ · Técnico ou Direção. Regras em
 * src/server/servicos/tecnico/paineis.ts.
 */
import { comSessao } from "@/server/http/rota";
import { painelIntegracao } from "@/server/servicos/tecnico/paineis";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => painelIntegracao(db, sessao));
}
