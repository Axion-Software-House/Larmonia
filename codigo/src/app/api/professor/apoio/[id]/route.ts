/** ESC-10 · GET /nova/api/professor/apoio/{id}/: pedido sem entradas internas. */
import { comSessao, idValido } from "@/server/http/rota";
import { lerPedido } from "@/server/servicos/professor/apoio";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerPedido(db, sessao, idValido(id)));
}
