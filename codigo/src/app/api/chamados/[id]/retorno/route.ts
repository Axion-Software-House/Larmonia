/**
 * POST /api/chamados/{id}/retorno/ · T-04 · retorno técnico: `{ chaveOperacao, versaoEsperada, situacao, texto }` (Técnico ou Direção).
 * Regras em src/server/servicos/chamados.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { responderChamado } from "@/server/servicos/chamados";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return responderChamado(db, sessao, {
      chamadoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      situacao: typeof c.situacao === "string" ? c.situacao : undefined,
      acao: typeof c.acao === "string" ? c.acao : undefined,
      texto: String(c.texto ?? ""),
    });
  });
}
