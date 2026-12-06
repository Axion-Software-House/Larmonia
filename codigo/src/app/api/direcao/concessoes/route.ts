/** D14 · ESC-42 · POST /nova/api/direcao/concessoes/: registrar concessão extraordinária `{ chaveOperacao, beneficiarioId, escopo, justificativa, inicio, fim }`. Fluxo sensível: recusado até a validação jurídica (C-01). */
import { comSessao, corpoJson } from "@/server/http/rota";
import { exigirValidacaoJuridica } from "@/server/servicos/direcao/ativacao-juridica";
import { registrarConcessaoExtraordinaria, type PedidoConcessaoExtraordinaria } from "@/server/servicos/impedimento";

export const dynamic = "force-dynamic";

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    exigirValidacaoJuridica();
    const c = await corpoJson(r);
    return registrarConcessaoExtraordinaria(db, sessao, { ...(c as unknown as PedidoConcessaoExtraordinaria), chaveOperacao: String(c.chaveOperacao ?? "") });
  });
}
