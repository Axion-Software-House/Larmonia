/**
 * ESC-37 · /nova/api/coordenacao/orientacoes/. GET: orientações publicadas
 * nos núcleos da sessão (Direção: todas), com a versão vigente. POST:
 * publicar `{ chaveOperacao, nucleoId, etapa?, disciplinaEmusysId?,
 * jornadaId?, titulo?, texto, versaoEsperada, atuacao? }`.
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import {
  listarOrientacoesPublicadas,
  publicarOrientacao,
  type PedidoOrientacao,
} from "@/server/servicos/coordenacao/orientacoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarOrientacoesPublicadas(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return publicarOrientacao(db, sessao, {
      ...(c as unknown as PedidoOrientacao),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
