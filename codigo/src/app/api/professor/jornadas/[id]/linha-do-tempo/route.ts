/**
 * ESC-60 · GET /nova/api/professor/jornadas/{id}/linha-do-tempo/: eventos de
 * atividade da Jornada (P-13), do mais recente para o mais antigo.
 */
import { comSessao, idValido } from "@/server/http/rota";
import { listarLinhaDoTempo } from "@/server/servicos/professor/jornadas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => ({
    eventos: await listarLinhaDoTempo(db, sessao, idValido(id)),
  }));
}
