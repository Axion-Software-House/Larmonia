/**
 * Módulo do professor · GET /nova/api/professor/jornadas/{id}/: dados da
 * Jornada, titular vigente e versão (P-03). Escopo no servidor (E5 v1.6).
 */
import { comSessao, idValido } from "@/server/http/rota";
import { detalharJornada } from "@/server/servicos/professor/jornadas";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => detalharJornada(db, sessao, idValido(id)));
}
