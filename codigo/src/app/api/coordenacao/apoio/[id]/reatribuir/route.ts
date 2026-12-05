/** ESC-66 · POST /nova/api/coordenacao/apoio/{id}/reatribuir/: reatribuição pela Direção (CT-07) `{ chaveOperacao, historicoEsperado, destinoId, justificativa }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { reatribuirDemanda } from "@/server/servicos/coordenacao/pedidos";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return reatribuirDemanda(db, sessao, {
      pedidoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      historicoEsperado: Number(c.historicoEsperado),
      destinoId: String(c.destinoId ?? ""),
      justificativa: String(c.justificativa ?? ""),
    });
  });
}
