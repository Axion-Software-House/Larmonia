/** ESC-27 · POST /nova/api/coordenacao/ciclos/{id}/alteracao/: `{ chaveOperacao, versaoEsperada, acao, prazo, motivo }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { alterarCiclo } from "@/server/servicos/coordenacao/ciclos";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return alterarCiclo(db, sessao, {
      ...(c as unknown as Parameters<typeof alterarCiclo>[2]),
      cicloId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
