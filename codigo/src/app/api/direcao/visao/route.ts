/**
 * D-01 · GET /api/direcao/visao/: Visão Institucional (só contagens e
 * referências, na data do servidor). Só a Direção. Regras em
 * src/server/servicos/direcao/visao.ts.
 */
import { comSessao } from "@/server/http/rota";
import { lerVisaoInstitucional } from "@/server/servicos/direcao/visao";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => lerVisaoInstitucional(db, sessao));
}
