/** C-07 · GET /api/coordenacao/relatorios/: fila de relatórios dos núcleos da sessão (Direção: todos). */
import { comSessao } from "@/server/http/rota";
import { listarRelatorios } from "@/server/servicos/relatorio";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  const q = new URL(r.url).searchParams;
  return comSessao(r, (db, sessao) =>
    listarRelatorios(db, sessao, { incluirSemEnvio: q.get("todos") !== "0" }),
  );
}
