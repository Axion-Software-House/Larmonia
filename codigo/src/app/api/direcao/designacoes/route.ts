/** CT-21 · ESC-82 · /api/direcao/designacoes/. GET: instrumentos registrados; POST: registrar instrumento de designação excepcional. */
import { comSessao, corpoJson } from "@/server/http/rota";
import { listarInstrumentosDesignacao } from "@/server/servicos/direcao/designacoes";
import { registrarInstrumentoDesignacao, type PedidoInstrumentoDesignacao } from "@/server/servicos/impedimento";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarInstrumentosDesignacao(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarInstrumentoDesignacao(db, sessao, { ...(c as unknown as PedidoInstrumentoDesignacao), chaveOperacao: String(c.chaveOperacao ?? "") });
  });
}
