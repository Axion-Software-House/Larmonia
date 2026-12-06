/** CT-15 · ESC-74 · POST /nova/api/direcao/situacoes/{pedidoId}/impedimento/: `{ chaveOperacao, versaoEsperada, profissionalId, motivo }`. Fluxo sensível: recusado até a validação jurídica (C-01). */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { poolAplicacao, transacao } from "@/server/db/conexao";
import { exigirValidacaoJuridica } from "@/server/servicos/direcao/ativacao-juridica";
import { situacaoDoPedido } from "@/server/servicos/direcao/decisoes";
import { registrarImpedimento, type PedidoImpedimento } from "@/server/servicos/impedimento";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    exigirValidacaoJuridica();
    const c = await corpoJson(r);
    const situacaoId = await transacao(poolAplicacao(), (tx) => situacaoDoPedido(tx, idValido(id)));
    return registrarImpedimento(db, sessao, { ...(c as unknown as PedidoImpedimento), situacaoId, chaveOperacao: String(c.chaveOperacao ?? "") });
  });
}
