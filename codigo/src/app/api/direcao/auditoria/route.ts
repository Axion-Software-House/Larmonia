/**
 * D-04 · GET /api/direcao/auditoria/: registros versionados da Direção
 * (decisões e configurações) e eventos referenciais da auditoria central.
 * Só a Direção; nada é gravado. Regras em
 * src/server/servicos/direcao/auditoria.ts.
 */
import { comSessao } from "@/server/http/rota";
import { lerAuditoria } from "@/server/servicos/direcao/auditoria";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => lerAuditoria(db, sessao));
}
