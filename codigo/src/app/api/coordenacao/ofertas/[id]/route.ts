/**
 * C-13 · GET /nova/api/coordenacao/ofertas/{id}/: oferta com núcleos,
 * datas, histórico e as respostas dos professores por data (CT-04).
 */
import { comSessao, idValido } from "@/server/http/rota";
import { lerOferta } from "@/server/servicos/coordenacao/ofertas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerOferta(db, sessao, idValido(id)));
}
