/**
 * D-03 · GET /api/direcao/profissionais/: profissionais com conta ativa,
 * destinatários possíveis de concessão (identificador e nome; homônimos
 * separados, DI-07). Só a Direção.
 */
import { comSessao } from "@/server/http/rota";
import { listarProfissionaisDaConcessao } from "@/server/servicos/direcao/concessoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarProfissionaisDaConcessao(db, sessao));
}
