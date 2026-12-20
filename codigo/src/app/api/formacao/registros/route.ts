/**
 * ESC-48 · POST /api/formacao/registros/: `{ chaveOperacao, tipo, ofertaId?,
 * professorId?, versaoEsperada, campos, finalidade? }` grava a versão
 * seguinte. Regras por tipo em src/server/servicos/formacao.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { registrarFormacao, type TipoFormacao } from "@/server/servicos/formacao";

export const dynamic = "force-dynamic";

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarFormacao(db, sessao, {
      chaveOperacao: String(c.chaveOperacao ?? ""),
      tipo: String(c.tipo ?? "") as TipoFormacao,
      ofertaId: c.ofertaId ? idValido(String(c.ofertaId)) : null,
      professorId: c.professorId ? idValido(String(c.professorId)) : null,
      versaoEsperada: Number(c.versaoEsperada),
      campos: (c.campos ?? {}) as Record<string, unknown>,
      finalidade: typeof c.finalidade === "string" ? c.finalidade : undefined,
    });
  });
}
