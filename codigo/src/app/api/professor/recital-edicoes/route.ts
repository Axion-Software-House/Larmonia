/** P-07 · GET /nova/api/professor/recital-edicoes/: edições do Recital, para indicar (ESC-14). */
import { comSessao } from "@/server/http/rota";
import { listarEdicoes } from "@/server/servicos/coordenacao/recital-edicoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarEdicoes(db, sessao));
}
