/**
 * T-04 · funcionamento do servidor, do banco, do conector e dos chamados.
 * GET /api/tecnico/funcionamento/ · Técnico ou Direção. Regras em
 * src/server/servicos/tecnico/paineis.ts.
 */
import { comSessao } from "@/server/http/rota";
import { painelFuncionamento } from "@/server/servicos/tecnico/paineis";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => painelFuncionamento(db, sessao));
}
