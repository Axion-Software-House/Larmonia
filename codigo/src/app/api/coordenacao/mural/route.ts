/**
 * C-01 · /nova/api/coordenacao/mural/. GET: publicações do mural para a
 * gestão. POST (ESC-38): criar ou editar `{ publicacaoId?, chaveOperacao,
 * versaoEsperada, categoria, titulo, descricao, situacao, inicio?, fim?,
 * publicoProfissionalId?, prioridade?, ordem?, acaoTexto?, acaoDestino?,
 * atuacao? }`. Coordenação ou Direção. Regras em
 * src/server/servicos/direcao/mural-configuracoes.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { listarPublicacoes, salvarPublicacao, type DadosPublicacao } from "@/server/servicos/direcao/mural-configuracoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarPublicacoes(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return salvarPublicacao(db, sessao, {
      ...(c as unknown as DadosPublicacao),
      ...(c.publicacaoId ? { publicacaoId: idValido(String(c.publicacaoId)) } : {}),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada ?? 0),
      ...(typeof c.atuacao === "string" ? { atuacao: c.atuacao } : {}),
    });
  });
}
