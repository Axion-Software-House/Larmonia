/**
 * C-11 · GET /nova/api/coordenacao/singular/: acompanhamentos Singular dos
 * núcleos da sessão (Direção: todos), sem campos restritos. Regras em
 * src/server/servicos/coordenacao/singular.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarSingular } from "@/server/servicos/coordenacao/singular";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarSingular(db, sessao));
}
