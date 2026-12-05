/** C-12 · GET /nova/api/coordenacao/recital/edicoes/{id}/: edição com o histórico e as retificações. */
import { comSessao, idValido } from "@/server/http/rota";
import { lerEdicao } from "@/server/servicos/coordenacao/recital-edicoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerEdicao(db, sessao, idValido(id)));
}
