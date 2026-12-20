/**
 * P-03, P-05, P-13 · GET /api/professor/jornadas/{id}/aulas/?desde=AAAA-MM-DD:
 * aulas registradas da Jornada (versão vigente), só com a participação e a
 * observação desta Jornada. Regras em src/server/servicos/professor/jornadas.ts.
 */
import { comSessao, idValido } from "@/server/http/rota";
import { listarAulasDaJornada } from "@/server/servicos/professor/jornadas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const desde = new URL(r.url).searchParams.get("desde") ?? undefined;
  return comSessao(r, (db, sessao) => listarAulasDaJornada(db, sessao, idValido(id), desde));
}
