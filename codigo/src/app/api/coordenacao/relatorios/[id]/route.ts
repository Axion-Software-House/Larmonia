/** C-07 · GET /nova/api/coordenacao/relatorios/{jornadaId}/: relatório da Jornada para análise. */
import { comSessao, idValido } from "@/server/http/rota";
import { lerRelatorio } from "@/server/servicos/relatorio";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerRelatorio(db, sessao, idValido(id)));
}
