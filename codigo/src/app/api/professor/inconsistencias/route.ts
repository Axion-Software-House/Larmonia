/**
 * ESC-18 · /nova/api/professor/inconsistencias/ (P-14). GET: as que o
 * professor informou. POST: `{ chaveOperacao, tipo, jornadaId?, nomeInformado?,
 * dataRelacionada?, descricao }`. Regras em
 * src/server/servicos/professor/inconsistencias.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  informarInconsistencia,
  listarMinhasInconsistencias,
  type PedidoInconsistencia,
} from "@/server/servicos/professor/inconsistencias";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, async (db, sessao) => ({ inconsistencias: await listarMinhasInconsistencias(db, sessao) }));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return informarInconsistencia(db, sessao, {
      ...(c as unknown as PedidoInconsistencia),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      jornadaId: c.jornadaId ? idValido(String(c.jornadaId)) : null,
    });
  });
}
