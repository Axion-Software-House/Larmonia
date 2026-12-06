/** D-02 · GET /nova/api/direcao/situacoes/{pedidoId}/: pedido, decisões (com a fundamentação, C2) e encaminhamentos. */
import { comSessao, idValido } from "@/server/http/rota";
import { lerSituacaoDoPedido } from "@/server/servicos/direcao/decisoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerSituacaoDoPedido(db, sessao, idValido(id)));
}
