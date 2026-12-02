/**
 * INT-01 · GET /nova/api/integracao/divergencias/: divergências abertas para
 * a C-10. Exige sessão (conta ativa e segundo fator, D5); Direção vê todas,
 * Coordenação só as dos seus núcleos. Sem dado pessoal: só identificadores.
 */
import { poolAplicacao } from "@/server/db/conexao";
import { ErroServico } from "@/server/erros";
import { autenticacao } from "@/server/identidade/instancia";
import { exigirSessao } from "@/server/identidade/sessao";
import { listarDivergencias } from "@/server/servicos/emusys/divergencias";

export const dynamic = "force-dynamic";

const STATUS: Record<string, number> = { "E-AUT": 401, "E-PERM": 403 };

export async function GET(r: Request) {
  const db = poolAplicacao();
  try {
    const sessao = await exigirSessao(autenticacao(), db, r.headers);
    return Response.json(
      { divergencias: await listarDivergencias(db, sessao) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    if (e instanceof ErroServico && STATUS[e.codigo])
      return Response.json(
        { codigo: e.codigo, mensagem: e.message },
        { status: STATUS[e.codigo], headers: { "Cache-Control": "no-store" } },
      );
    throw e;
  }
}
