/**
 * ESC-10 · /nova/api/professor/apoio/ (P-06). GET: pedidos das Jornadas do
 * professor (`?jornada=` opcional), sem entradas internas. POST: novo pedido
 * `{ jornadaId, chaveOperacao, assunto, contexto, estrategias, prioridade }`.
 * Regras em src/server/servicos/professor/apoio.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { criarPedido, listarPedidos, type PedidoNovoApoio } from "@/server/servicos/professor/apoio";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  const j = new URL(r.url).searchParams.get("jornada");
  return comSessao(r, (db, sessao) => listarPedidos(db, sessao, j ? idValido(j) : undefined));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return criarPedido(db, sessao, {
      ...(c as unknown as PedidoNovoApoio),
      jornadaId: idValido(String(c.jornadaId ?? "")),
      chaveOperacao: String(c.chaveOperacao ?? ""),
    });
  });
}
