/**
 * C-03 · GET /nova/api/coordenacao/apoio/{id}/: pedido completo, com as
 * entradas internas (C1). Leitura da Direção registrada (LR).
 */
import { comSessao, idValido } from "@/server/http/rota";
import { lerPedidoCoordenacao } from "@/server/servicos/coordenacao/pedidos";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerPedidoCoordenacao(db, sessao, idValido(id)));
}
