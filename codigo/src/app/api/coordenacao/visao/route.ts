/**
 * F2 · C-01 · GET /api/coordenacao/visao/: visão inicial consolidada da
 * Coordenação no servidor (escopo pelos núcleos vigentes da sessão).
 */
import { comSessao } from "@/server/http/rota";
import { lerVisaoCoordenacao } from "@/server/servicos/coordenacao/visao";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => lerVisaoCoordenacao(db, sessao));
}
