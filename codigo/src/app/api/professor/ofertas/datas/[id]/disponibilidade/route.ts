/** ESC-15 · POST /nova/api/professor/ofertas/datas/{id}/disponibilidade/: `{ chaveOperacao, versaoEsperada, resposta: "Posso participar" | "Não posso" }` (CT-03). */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { informarDisponibilidade } from "@/server/servicos/professor/ofertas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return informarDisponibilidade(db, sessao, {
      ...(c as unknown as Parameters<typeof informarDisponibilidade>[2]),
      ofertaDataId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
