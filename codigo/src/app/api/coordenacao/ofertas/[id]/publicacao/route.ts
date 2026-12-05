/** CT-02 · POST /nova/api/coordenacao/ofertas/{id}/publicacao/: publica (ou atualiza a publicação) para os núcleos confirmados `{ chaveOperacao, versaoEsperada, atuacao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { publicarOferta } from "@/server/servicos/coordenacao/ofertas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return publicarOferta(db, sessao, {
      ...(c as unknown as Parameters<typeof publicarOferta>[2]),
      ofertaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
