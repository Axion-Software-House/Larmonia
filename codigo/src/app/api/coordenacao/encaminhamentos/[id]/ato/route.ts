/**
 * ESC-39 (Coordenação) e ESC-40 (Direção) · POST
 * /nova/api/coordenacao/encaminhamentos/{id}/ato/: `{ chaveOperacao,
 * eventosEsperados, acao: recebimento | providencia | conclusao | devolucao |
 * reenvio | encerramento, texto?, atuacao? }`.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { atuarNoEncaminhamento } from "@/server/servicos/direcao/decisoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return atuarNoEncaminhamento(db, sessao, {
      encaminhamentoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      eventosEsperados: Number(c.eventosEsperados),
      acao: String(c.acao ?? ""),
      ...(typeof c.texto === "string" ? { texto: c.texto } : {}),
      ...(typeof c.atuacao === "string" ? { atuacao: c.atuacao } : {}),
    });
  });
}
