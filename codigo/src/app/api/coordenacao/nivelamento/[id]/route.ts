/** C-08 · GET /nova/api/coordenacao/nivelamento/{jornadaId}/: mapa, matriz e exceções com a situação da validação. */
import { comSessao, idValido } from "@/server/http/rota";
import { lerMapa } from "@/server/servicos/nivelamento";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerMapa(db, sessao, idValido(id)));
}
