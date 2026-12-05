/**
 * ESC-13 · GET /nova/api/professor/jornadas/{id}/orientacoes/: orientações
 * gerais aplicáveis à Jornada (versão vigente), com a leitura de quem
 * consulta. Regras em src/server/servicos/professor/orientacoes.ts.
 */
import { comSessao, idValido } from "@/server/http/rota";
import { listarOrientacoes } from "@/server/servicos/professor/orientacoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => ({ orientacoes: await listarOrientacoes(db, sessao, idValido(id)) }));
}
