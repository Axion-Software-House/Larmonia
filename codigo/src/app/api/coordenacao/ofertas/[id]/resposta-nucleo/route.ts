/** ESC-75 · POST /nova/api/coordenacao/ofertas/{id}/resposta-nucleo/: `{ chaveOperacao, versaoEsperada, nucleoId, resposta: "Confirmado" | "Recusou", observacao? }` (CT-16). */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { responderPeloNucleo } from "@/server/servicos/coordenacao/ofertas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return responderPeloNucleo(db, sessao, {
      ...(c as unknown as Parameters<typeof responderPeloNucleo>[2]),
      ofertaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
