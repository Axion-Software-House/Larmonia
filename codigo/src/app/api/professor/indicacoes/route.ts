/**
 * P-07 · /nova/api/professor/indicacoes/. GET: indicações das Jornadas do
 * titular, com a devolutiva (nunca a justificativa interna). POST (ESC-14):
 * `{ jornadaId, chaveOperacao, tipo, edicaoId?, referencia?, leitura?, outra?,
 * contribuicao, evidencias, cuidados?, funcaoBanda? }`.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  indicarExperiencia,
  listarMinhasIndicacoes,
  type PedidoIndicacao,
} from "@/server/servicos/professor/indicacoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarMinhasIndicacoes(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return indicarExperiencia(db, sessao, {
      ...(c as unknown as PedidoIndicacao),
      jornadaId: idValido(String(c.jornadaId ?? "")),
      chaveOperacao: String(c.chaveOperacao ?? ""),
    });
  });
}
