/**
 * ESC-49 · GET /api/formacao/anexos/{id}/?finalidade=…: devolve o arquivo,
 * com a mesma permissão de leitura do registro (categoria D: a Direção
 * declara a finalidade). Sempre como download, sem cache e sem que o
 * navegador adivinhe o tipo.
 */
import { poolAplicacao } from "@/server/db/conexao";
import { ErroServico } from "@/server/erros";
import { idValido } from "@/server/http/rota";
import { autenticacao } from "@/server/identidade/instancia";
import { exigirSessao } from "@/server/identidade/sessao";
import { baixarAnexo } from "@/server/servicos/formacao";

export const dynamic = "force-dynamic";

const STATUS: Record<string, number> = { "E-AUT": 401, "E-PERM": 403, "E-VAL": 422, "E-TMP": 503 };

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const db = poolAplicacao();
  try {
    const sessao = await exigirSessao(autenticacao(), db, r.headers);
    const finalidade = new URL(r.url).searchParams.get("finalidade") ?? undefined;
    const a = await baixarAnexo(db, sessao, idValido(id), finalidade);
    const nome = encodeURIComponent(a.nome).replace(/['()]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
    return new Response(new Uint8Array(a.conteudo), {
      headers: {
        "Content-Type": a.mime,
        "Content-Disposition": `attachment; filename*=UTF-8''${nome}`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    if (e instanceof ErroServico && STATUS[e.codigo])
      return Response.json(
        { codigo: e.codigo, mensagem: e.message },
        { status: STATUS[e.codigo], headers: { "Cache-Control": "no-store" } },
      );
    throw e;
  }
}
