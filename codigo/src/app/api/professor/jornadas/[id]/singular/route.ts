/**
 * P-03 · GET /nova/api/professor/jornadas/{id}/singular/: plano Singular
 * compartilhado vigente (foco, nível, especialista, estratégias, responsável
 * e próxima revisão), ou `null`. Nunca os campos restritos.
 */
import { comSessao, idValido } from "@/server/http/rota";
import { lerSingularCompartilhado } from "@/server/servicos/coordenacao/singular";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerSingularCompartilhado(db, sessao, idValido(id)));
}
