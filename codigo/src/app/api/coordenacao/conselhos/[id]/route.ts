/** CT-20 · GET /nova/api/coordenacao/conselhos/{id}/: recorte, contribuições e síntese (Coordenação participante; Direção acompanha). */
import { comSessao, idValido } from "@/server/http/rota";
import { lerConselho } from "@/server/servicos/coordenacao/conselho";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerConselho(db, sessao, idValido(id)));
}
