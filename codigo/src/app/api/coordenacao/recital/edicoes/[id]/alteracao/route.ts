/** C-12 · POST /nova/api/coordenacao/recital/edicoes/{id}/alteracao/: alterar, registrar realização ou encerrar (ESC-71) `{ chaveOperacao, versaoEsperada, acao, periodo?, local?, observacao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { alterarEdicao } from "@/server/servicos/coordenacao/recital-edicoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return alterarEdicao(db, sessao, {
      ...(c as unknown as Parameters<typeof alterarEdicao>[2]),
      edicaoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
