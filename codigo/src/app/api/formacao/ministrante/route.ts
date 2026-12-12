/**
 * F-12 · GET /api/formacao/ministrante/: ofertas em que a sessão é
 * ministrante vigente, com participantes e registros delas.
 * F-11 · POST: `{ chaveOperacao, ofertaId, profissionalId | null }` designa
 * ou encerra o ministrante (Coordenação ou Direção).
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { designarMinistrante, lerAreaMinistrante } from "@/server/servicos/formacao";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => lerAreaMinistrante(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return designarMinistrante(db, sessao, {
      chaveOperacao: String(c.chaveOperacao ?? ""),
      ofertaId: idValido(String(c.ofertaId ?? "")),
      profissionalId: c.profissionalId ? idValido(String(c.profissionalId)) : null,
    });
  });
}
