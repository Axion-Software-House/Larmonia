/**
 * D-02 · CT-14 · /nova/api/direcao/ocorrencias/. GET: Histórico de
 * Ocorrências Institucionais (C2). POST (ESC-73): `{ ocorrenciaId?, pedidoId?,
 * chaveOperacao, versaoEsperada, data, categoria, descricao, providencias,
 * responsavel, situacao }`. Fluxo sensível: recusado até a validação
 * jurídica (C-01).
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import { listarOcorrencias, registrarOcorrencia, type PedidoOcorrencia } from "@/server/servicos/direcao/ocorrencias";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarOcorrencias(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarOcorrencia(db, sessao, {
      ...(c as unknown as PedidoOcorrencia),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada ?? 0),
    });
  });
}
