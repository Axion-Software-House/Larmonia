/** C-01 e D-04 · GET /nova/api/coordenacao/encaminhamentos/: encaminhamentos com a situação calculada pelos eventos. */
import { comSessao } from "@/server/http/rota";
import { listarEncaminhamentos } from "@/server/servicos/direcao/decisoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarEncaminhamentos(db, sessao));
}
