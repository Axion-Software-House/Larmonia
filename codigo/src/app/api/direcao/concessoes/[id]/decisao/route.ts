/**
 * D-03 · DI-07 (pendências 2 e 5) · POST /api/direcao/concessoes/{id}/decisao/:
 * aprovar (`Ativo`) ou recusar (`Recusada`) uma solicitação pendente.
 * Somente a Direção decide, vedado ao próprio solicitante e à diretora impedida (CT-15).
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { decidirConcessao, type PedidoDecisaoConcessao } from "@/server/servicos/direcao/concessoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return decidirConcessao(db, sessao, {
      ...(c as unknown as PedidoDecisaoConcessao),
      concessaoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
