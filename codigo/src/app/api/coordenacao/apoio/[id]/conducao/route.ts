/**
 * ESC-23 · POST /nova/api/coordenacao/apoio/{id}/conducao/: decisão da C-03
 * `{ chaveOperacao, historicoEsperado, acao, texto, justificativa?,
 * responsavel, prioridade, prazo?, finalidade?, motivo?, solicitarResposta?,
 * pertinencia?, atuacao? }`.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { conduzirPedido, type PedidoConducao } from "@/server/servicos/coordenacao/pedidos";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return conduzirPedido(db, sessao, {
      ...(c as unknown as PedidoConducao),
      pedidoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      historicoEsperado: Number(c.historicoEsperado),
    });
  });
}
