/**
 * C-13 · /nova/api/coordenacao/ofertas/. GET: ofertas que a sessão
 * acompanha. POST (ESC-31): propor `{ chaveOperacao, tipo, titulo,
 * objetivo, publico, nucleos, condicao, detalheCondicao, datas: [{ data,
 * hora }], vagas, grupo, atuacao? }`. Regras em
 * src/server/servicos/coordenacao/ofertas.ts.
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import { listarOfertas, proporOferta, type PedidoOferta } from "@/server/servicos/coordenacao/ofertas";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarOfertas(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return proporOferta(db, sessao, { ...(c as unknown as PedidoOferta), chaveOperacao: String(c.chaveOperacao ?? "") });
  });
}
