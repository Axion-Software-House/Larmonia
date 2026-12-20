/**
 * P-15 · GET /api/professor/perfil/: nome e e-mail da própria conta.
 * Regras em src/server/servicos/professor/perfil.ts.
 */
import { comSessao } from "@/server/http/rota";
import { lerMeuPerfil } from "@/server/servicos/professor/perfil";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => lerMeuPerfil(db, sessao));
}
