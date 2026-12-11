/**
 * F2 · C-08 · GET /api/coordenacao/nivelamento/: fila consolidada das trilhas
 * Instrumental e MISA nos núcleos vigentes da sessão.
 */
import { comSessao } from "@/server/http/rota";
import { listarNivelamentos } from "@/server/servicos/nivelamento";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarNivelamentos(db, sessao));
}
