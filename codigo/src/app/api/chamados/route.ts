/**
 * Chamados de suporte de funcionamento (T-04; P-15 e S-11).
 * GET /api/chamados/?todos=1 (Técnico ou Direção) ou ?area=<competência>
 * (só os da própria sessão). POST · `{ chaveOperacao, area, assunto, tela,
 * ocorrido, texto }`. Regras em src/server/servicos/chamados.ts.
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import { abrirChamado, listarChamados } from "@/server/servicos/chamados";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  const q = new URL(r.url).searchParams;
  return comSessao(r, (db, sessao) =>
    listarChamados(db, sessao, { todos: q.get("todos") === "1", area: q.get("area") ?? undefined }),
  );
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return abrirChamado(db, sessao, {
      chaveOperacao: String(c.chaveOperacao ?? ""),
      area: String(c.area ?? ""),
      assunto: String(c.assunto ?? ""),
      tela: String(c.tela ?? ""),
      ocorrido: String(c.ocorrido ?? ""),
      texto: String(c.texto ?? ""),
    });
  });
}
