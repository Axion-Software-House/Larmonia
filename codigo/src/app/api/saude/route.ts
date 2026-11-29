/**
 * F1.2 · GET /nova/api/saude: prova de execução com servidor. Sem dados
 * institucionais e sem autenticação (nada a proteger). As rotas com dados só
 * existirão com sessão (F1.3) e política de autorização (F1.4).
 */
import { saude } from "@/server/servicos/saude";
import { poolAplicacao } from "@/server/db/conexao";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = process.env.DATABASE_URL ? poolAplicacao() : undefined;
  const r = await saude(db);
  return Response.json(r, {
    status: r.banco === "indisponivel" ? 503 : 200,
    headers: { "Cache-Control": "no-store" },
  });
}
