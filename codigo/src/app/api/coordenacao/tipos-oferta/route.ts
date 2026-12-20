/**
 * C-13 · /api/coordenacao/tipos-oferta/. GET: tipos de oferta que a sessão
 * pode usar (ativos; a Direção vê também os inativos). POST: cadastrar tipo
 * `{ nome, finalidade }`, só com competência de Direção (Coordenação: 403).
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import { criarTipoOferta, listarTiposOferta } from "@/server/servicos/coordenacao/ofertas";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarTiposOferta(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return criarTipoOferta(db, sessao, { nome: String(c.nome ?? ""), finalidade: String(c.finalidade ?? "") });
  });
}
