/**
 * P-02 · GET /api/professor/vinculos-encerrados/: vínculos do próprio
 * professor encerrados por troca definitiva (C-14).
 */
import { comSessao } from "@/server/http/rota";
import { listarVinculosEncerrados } from "@/server/servicos/professor/vinculos-encerrados";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarVinculosEncerrados(db, sessao));
}
