/** ESC-72 · POST /nova/api/coordenacao/recital/edicoes/{id}/retificacao/: retificação posterior ao encerramento `{ chaveOperacao, versaoEsperada, periodo?, local?, justificativa }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { retificarEdicao } from "@/server/servicos/coordenacao/recital-edicoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return retificarEdicao(db, sessao, {
      ...(c as unknown as Parameters<typeof retificarEdicao>[2]),
      edicaoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
