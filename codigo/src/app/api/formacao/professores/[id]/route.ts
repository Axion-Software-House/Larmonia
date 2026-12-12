/**
 * F-10 · GET /api/formacao/professores/{id}/?finalidade=…: síntese e
 * evidências do professor (categoria D; a Direção declara a finalidade).
 */
import { comSessao, idValido } from "@/server/http/rota";
import { lerDesenvolvimentoProfessor } from "@/server/servicos/formacao";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const finalidade = new URL(r.url).searchParams.get("finalidade") ?? undefined;
  return comSessao(r, (db, sessao) => lerDesenvolvimentoProfessor(db, sessao, idValido(id), finalidade));
}
