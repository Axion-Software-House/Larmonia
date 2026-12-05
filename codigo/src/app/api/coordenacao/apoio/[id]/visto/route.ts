/** ESC-24 · POST /nova/api/coordenacao/apoio/{id}/visto/: marca o pedido como visto pela Coordenação. */
import { comSessao, idValido } from "@/server/http/rota";
import { marcarPedidoVisto } from "@/server/servicos/coordenacao/pedidos";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => marcarPedidoVisto(db, sessao, idValido(id)));
}
