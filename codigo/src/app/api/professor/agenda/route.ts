/**
 * EN-10 · GET /nova/api/professor/agenda/?de=AAAA-MM-DD&ate=AAAA-MM-DD:
 * aulas do professor da sessão no período (P-18), com a situação do
 * registro e do planejamento. Regras em
 * src/server/servicos/professor/registro-aula.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarAgenda } from "@/server/servicos/professor/registro-aula";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  const u = new URL(r.url);
  return comSessao(r, (db, sessao) =>
    listarAgenda(db, sessao, { de: u.searchParams.get("de") ?? "", ate: u.searchParams.get("ate") ?? "" }),
  );
}
