/**
 * D-03 · ESC-42 · POST /api/direcao/concessoes/{id}/versao/: nova versão da
 * concessão `{ chaveOperacao, versaoEsperada, papel, escopo, justificativa,
 * inicio, fim, situacao }`. Diretora impedida não decide (CT-15). Fluxo
 * sensível: recusado até a validação jurídica (C-01). Regras em
 * src/server/servicos/direcao/concessoes.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { exigirValidacaoJuridica } from "@/server/servicos/direcao/ativacao-juridica";
import { novaVersaoConcessao, type PedidoNovaVersaoConcessao } from "@/server/servicos/direcao/concessoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    exigirValidacaoJuridica();
    const c = await corpoJson(r);
    return novaVersaoConcessao(db, sessao, {
      ...(c as unknown as PedidoNovaVersaoConcessao),
      concessaoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
