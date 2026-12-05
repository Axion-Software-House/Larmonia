/** C-06 · GET /nova/api/coordenacao/ciclos/{id}/: ciclo com tarefas, situação e histórico. */
import { comSessao, idValido } from "@/server/http/rota";
import { lerCiclo } from "@/server/servicos/coordenacao/ciclos";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerCiclo(db, sessao, idValido(id)));
}
