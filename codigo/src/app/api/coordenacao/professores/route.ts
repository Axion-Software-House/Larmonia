/**
 * F2 · C-04 / C-06 / C-14 · GET /api/coordenacao/professores/: carteira
 * docente nos núcleos vigentes da sessão e lista de docentes ativos.
 */
import { comSessao } from "@/server/http/rota";
import { listarProfessoresCoordenacao } from "@/server/servicos/coordenacao/professores";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarProfessoresCoordenacao(db, sessao));
}
