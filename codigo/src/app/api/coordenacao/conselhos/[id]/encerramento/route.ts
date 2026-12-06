/** CT-20 · ESC-81 · POST /nova/api/coordenacao/conselhos/{id}/encerramento/: `{ chaveOperacao, versaoEsperada, sintese, encaminhamentos? }` (só o responsável). */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { encerrarConselho } from "@/server/servicos/coordenacao/conselho";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return encerrarConselho(db, sessao, {
      conselhoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      sintese: String(c.sintese ?? ""),
      encaminhamentos: Array.isArray(c.encaminhamentos) ? (c.encaminhamentos as string[]) : [],
    });
  });
}
