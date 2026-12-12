/**
 * F-01 a F-09 · GET /api/formacao/: catálogo e registros do próprio
 * professor. Regras em src/server/servicos/formacao.ts.
 */
import { comSessao } from "@/server/http/rota";
import { lerFormacaoProfessor } from "@/server/servicos/formacao";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => lerFormacaoProfessor(db, sessao));
}
