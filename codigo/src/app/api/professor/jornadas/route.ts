/**
 * Módulo do professor · GET /nova/api/professor/jornadas/: Jornadas em que o
 * professor da sessão é titular ou substituto vigente (P-01, P-02), com a
 * pendência "Revisar Momento Atual". Regras em
 * src/server/servicos/professor/jornadas.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarMinhasJornadas } from "@/server/servicos/professor/jornadas";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarMinhasJornadas(db, sessao));
}
