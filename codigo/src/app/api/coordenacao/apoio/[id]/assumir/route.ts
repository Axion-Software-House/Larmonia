/** ESC-64 · POST /nova/api/coordenacao/apoio/{id}/assumir/: assumir a demanda (CT-06) `{ chaveOperacao, historicoEsperado }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { assumirDemanda } from "@/server/servicos/coordenacao/pedidos";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return assumirDemanda(db, sessao, {
      pedidoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      historicoEsperado: Number(c.historicoEsperado),
    });
  });
}
