/**
 * ESC-50 · POST /api/avisos/leitura/: marca avisos como lidos pelo usuário
 * autenticado no servidor, sem resolver a pendência subjacente.
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import { marcarAvisosLidos } from "@/server/servicos/avisos";

export const dynamic = "force-dynamic";

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const corpo = await corpoJson(r);
    return marcarAvisosLidos(db, sessao, corpo.ids);
  });
}
