/** ESC-12 · POST /nova/api/professor/apoio/{id}/leitura/: marca o pedido como lido. */
import { comSessao, idValido } from "@/server/http/rota";
import { marcarPedidoLido } from "@/server/servicos/professor/apoio";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => marcarPedidoLido(db, sessao, idValido(id)));
}
