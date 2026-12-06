/** CT-20 · ESC-80 · POST /nova/api/coordenacao/conselhos/{id}/contribuicao/: `{ chaveOperacao, texto, contribuicaoId?, versaoContribuicao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { contribuirNoConselho } from "@/server/servicos/coordenacao/conselho";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return contribuirNoConselho(db, sessao, {
      conselhoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      texto: String(c.texto ?? ""),
      ...(c.contribuicaoId ? { contribuicaoId: idValido(String(c.contribuicaoId)), versaoContribuicao: Number(c.versaoContribuicao) } : {}),
    });
  });
}
