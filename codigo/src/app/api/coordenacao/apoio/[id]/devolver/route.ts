/** ESC-65 · POST /nova/api/coordenacao/apoio/{id}/devolver/: devolver a demanda à fila (CT-07) `{ chaveOperacao, historicoEsperado, justificativa }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { devolverDemanda } from "@/server/servicos/coordenacao/pedidos";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return devolverDemanda(db, sessao, {
      pedidoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      historicoEsperado: Number(c.historicoEsperado),
      justificativa: String(c.justificativa ?? ""),
    });
  });
}
