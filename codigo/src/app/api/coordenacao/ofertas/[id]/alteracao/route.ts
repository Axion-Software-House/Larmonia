/** ESC-32 · POST /nova/api/coordenacao/ofertas/{id}/alteracao/: `{ chaveOperacao, versaoEsperada, situacao, vagas, grupo, datas?, sintese, atuacao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { alterarOferta } from "@/server/servicos/coordenacao/ofertas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return alterarOferta(db, sessao, {
      ...(c as unknown as Parameters<typeof alterarOferta>[2]),
      ofertaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
