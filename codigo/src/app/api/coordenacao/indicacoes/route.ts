/** C-09 · GET /nova/api/coordenacao/indicacoes/: indicações dos núcleos da sessão (Direção: todas), com a situação. */
import { comSessao } from "@/server/http/rota";
import { listarIndicacoes } from "@/server/servicos/coordenacao/indicacoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarIndicacoes(db, sessao));
}
