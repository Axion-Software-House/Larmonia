/**
 * DI-06 / DI-07 (pendências 2 e 5) · /api/concessoes/solicitar/.
 * GET: solicitações feitas pelo próprio usuário (sem justificativa C2 da decisão).
 * POST: Coordenação ou Direção solicitam nova concessão (`Solicitada`).
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import {
  listarMinhasSolicitacoes,
  solicitarConcessao,
  type PedidoSolicitacaoConcessao,
} from "@/server/servicos/direcao/concessoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarMinhasSolicitacoes(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return solicitarConcessao(db, sessao, {
      ...(c as unknown as PedidoSolicitacaoConcessao),
      chaveOperacao: String(c.chaveOperacao ?? ""),
    });
  });
}
