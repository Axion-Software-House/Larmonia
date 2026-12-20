/** D-02 · GET /api/direcao/situacoes/{pedidoId}/: pedido, decisões (com a fundamentação, C2), encaminhamentos, Jornada, impedimentos e se a sessão pode decidir. */
import { comSessao, idValido } from "@/server/http/rota";
import { lerSituacaoCompleta } from "@/server/servicos/direcao/situacoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerSituacaoCompleta(db, sessao, idValido(id)));
}
