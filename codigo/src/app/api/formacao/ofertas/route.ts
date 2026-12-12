/**
 * F-11 · POST /api/formacao/ofertas/: `{ chaveOperacao, campos }` cria a
 * oferta (Coordenação ou Direção).
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import { criarOferta } from "@/server/servicos/formacao";

export const dynamic = "force-dynamic";

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return criarOferta(db, sessao, {
      chaveOperacao: String(c.chaveOperacao ?? ""),
      campos: (c.campos ?? {}) as Record<string, unknown>,
    });
  });
}
