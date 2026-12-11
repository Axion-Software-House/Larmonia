/** CT-21 · ESC-82 · POST /api/direcao/designacoes/: registrar o instrumento de designação excepcional. */
import { comSessao, corpoJson } from "@/server/http/rota";
import { registrarInstrumentoDesignacao, type PedidoInstrumentoDesignacao } from "@/server/servicos/impedimento";

export const dynamic = "force-dynamic";

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarInstrumentoDesignacao(db, sessao, { ...(c as unknown as PedidoInstrumentoDesignacao), chaveOperacao: String(c.chaveOperacao ?? "") });
  });
}
