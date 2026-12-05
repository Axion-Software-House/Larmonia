/**
 * P-07 · GET /nova/api/professor/ofertas/: ofertas publicadas para os
 * núcleos do professor, com a própria disponibilidade e participação por
 * data. Regras em src/server/servicos/professor/ofertas.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarOfertasDoProfessor } from "@/server/servicos/professor/ofertas";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarOfertasDoProfessor(db, sessao));
}
