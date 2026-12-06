/** P-01 · GET /nova/api/professor/mural/: publicações vigentes para o professor (todos ou ele), destaques primeiro. */
import { comSessao } from "@/server/http/rota";
import { muralDoProfessor } from "@/server/servicos/direcao/mural-configuracoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => muralDoProfessor(db, sessao));
}
