/** C-07 · GET /nova/api/coordenacao/relatorios/: fila de relatórios dos núcleos da sessão (Direção: todos). */
import { comSessao } from "@/server/http/rota";
import { listarRelatorios } from "@/server/servicos/relatorio";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarRelatorios(db, sessao));
}
