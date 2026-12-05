/**
 * ESC-11 · POST /nova/api/professor/apoio/{id}/retorno/: resposta à
 * orientação, complemento ou atualização espontânea
 * `{ chaveOperacao, historicoEsperado, texto, resultado?, emRespostaA?, tipoRetorno? }`.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { responderPedido, type PedidoRetorno } from "@/server/servicos/professor/apoio";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return responderPedido(db, sessao, {
      ...(c as unknown as PedidoRetorno),
      pedidoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      historicoEsperado: Number(c.historicoEsperado),
    });
  });
}
