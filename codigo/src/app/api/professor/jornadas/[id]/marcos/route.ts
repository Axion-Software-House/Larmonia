/** P-13 · GET /nova/api/professor/jornadas/{id}/marcos/: marcos consolidados de evolução musical (CT-12). */
import { comSessao, idValido } from "@/server/http/rota";
import { listarMarcos } from "@/server/servicos/nivelamento";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => listarMarcos(db, sessao, idValido(id)));
}
