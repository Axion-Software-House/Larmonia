/**
 * F2 · C-05 · GET /api/coordenacao/jornadas/{id}/: detalhe completo da
 * Jornada para a Coordenação (escopado ao núcleo vigente; Direção: todas).
 */
import { comSessao, idValido } from "@/server/http/rota";
import { detalharJornadaCoordenacao } from "@/server/servicos/coordenacao/jornadas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => detalharJornadaCoordenacao(db, sessao, idValido(id)));
}
