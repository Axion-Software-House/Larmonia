/**
 * C-09 · GET /nova/api/coordenacao/indicacoes/{id}/: indicação com o
 * histórico e a justificativa interna (C1; leitura da Direção registrada).
 */
import { comSessao, idValido } from "@/server/http/rota";
import { lerIndicacao } from "@/server/servicos/coordenacao/indicacoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerIndicacao(db, sessao, idValido(id)));
}
