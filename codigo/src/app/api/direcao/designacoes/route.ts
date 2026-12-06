/** CT-21 · ESC-82 · POST /nova/api/direcao/designacoes/: registrar o instrumento de designação excepcional. Fluxo sensível: recusado até a validação jurídica (C-01). */
import { comSessao, corpoJson } from "@/server/http/rota";
import { exigirValidacaoJuridica } from "@/server/servicos/direcao/ativacao-juridica";
import { registrarInstrumentoDesignacao, type PedidoInstrumentoDesignacao } from "@/server/servicos/impedimento";

export const dynamic = "force-dynamic";

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    exigirValidacaoJuridica();
    const c = await corpoJson(r);
    return registrarInstrumentoDesignacao(db, sessao, { ...(c as unknown as PedidoInstrumentoDesignacao), chaveOperacao: String(c.chaveOperacao ?? "") });
  });
}
