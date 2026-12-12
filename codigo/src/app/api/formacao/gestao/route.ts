/**
 * F-11 · GET /api/formacao/gestao/: catálogo, professores acompanhados,
 * encaminhamentos e formações externas (Coordenação ou Direção).
 */
import { comSessao } from "@/server/http/rota";
import { lerGestaoFormacao } from "@/server/servicos/formacao";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => lerGestaoFormacao(db, sessao));
}
