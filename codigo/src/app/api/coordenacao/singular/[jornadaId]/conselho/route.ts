/** CT-20 · ESC-79 · POST /nova/api/coordenacao/singular/{jornadaId}/conselho/: abrir a discussão `{ chaveOperacao, finalidade, recorte: [chaves compartilháveis] }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { abrirConselho } from "@/server/servicos/coordenacao/conselho";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ jornadaId: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { jornadaId } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return abrirConselho(db, sessao, {
      jornadaId: idValido(jornadaId),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      finalidade: String(c.finalidade ?? ""),
      recorte: Array.isArray(c.recorte) ? (c.recorte as string[]) : [],
    });
  });
}
