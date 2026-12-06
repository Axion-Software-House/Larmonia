/**
 * ESC-41 · POST /nova/api/direcao/situacoes/{pedidoId}/decisao/:
 * `{ chaveOperacao, versaoEsperada, fundamentacao, responsavel,
 * proximaRevisao, providencia?, compartilhamento, orientacao?, finalidade?,
 * identificar?, historicoEsperado? }`. Regras em
 * src/server/servicos/direcao/decisoes.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { registrarDecisaoInstitucional, type PedidoDecisaoInstitucional } from "@/server/servicos/direcao/decisoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarDecisaoInstitucional(db, sessao, {
      ...(c as unknown as PedidoDecisaoInstitucional),
      pedidoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      ...(c.historicoEsperado !== undefined ? { historicoEsperado: Number(c.historicoEsperado) } : {}),
    });
  });
}
