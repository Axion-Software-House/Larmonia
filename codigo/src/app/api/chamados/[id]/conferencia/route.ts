/**
 * POST /api/chamados/{id}/conferencia/ · P-15, S-11 · conferência de quem informou: `{ chaveOperacao, versaoEsperada, acao, texto }`.
 * Regras em src/server/servicos/chamados.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { conferirChamado } from "@/server/servicos/chamados";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return conferirChamado(db, sessao, {
      chamadoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      situacao: typeof c.situacao === "string" ? c.situacao : undefined,
      acao: typeof c.acao === "string" ? c.acao : undefined,
      texto: String(c.texto ?? ""),
    });
  });
}
