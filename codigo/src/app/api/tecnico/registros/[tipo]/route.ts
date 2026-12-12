/**
 * ESC-45, ESC-46, ESC-47 · registros técnicos versionados.
 * GET /api/tecnico/registros/{tipo}/ · versões, da mais recente à mais antiga.
 * POST · `{ chaveOperacao, versaoEsperada, campos }` grava a versão seguinte.
 * Tipos: reprocessamento (T-01), conferencia_matriz (T-03),
 * verificacao_recuperacao (T-04). Regras em src/server/servicos/tecnico/registros.ts.
 */
import { erro } from "@/server/erros";
import { comSessao, corpoJson } from "@/server/http/rota";
import {
  ehTipoRegistro,
  lerRegistroTecnico,
  registrarTecnico,
  type TipoRegistroTecnico,
} from "@/server/servicos/tecnico/registros";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ tipo: string }> };

function tipoValido(t: string): TipoRegistroTecnico {
  if (!ehTipoRegistro(t)) throw erro("E-PERM", "Acesso não autorizado.");
  return t;
}

export async function GET(r: Request, ctx: Ctx) {
  const { tipo } = await ctx.params;
  return comSessao(r, (db, sessao) => lerRegistroTecnico(db, sessao, tipoValido(tipo)));
}

export async function POST(r: Request, ctx: Ctx) {
  const { tipo } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarTecnico(db, sessao, tipoValido(tipo), {
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      campos: (c.campos ?? {}) as Record<string, unknown>,
    });
  });
}
