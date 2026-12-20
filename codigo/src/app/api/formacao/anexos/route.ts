/**
 * ESC-49 · POST /api/formacao/anexos/: `{ chaveOperacao, tipo, ofertaId?,
 * nome, mime, conteudo (base64) }` anexa um arquivo (PDF, PNG, JPG ou TXT de
 * até 2 MB) à versão vigente do registro. VJ-15 liberada para a Formação
 * (docs/DECISAO-FORMACAO-MIL-ANEXOS-MINISTRANTE.md).
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { enviarAnexo, type TipoFormacao } from "@/server/servicos/formacao";

export const dynamic = "force-dynamic";

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return enviarAnexo(db, sessao, {
      chaveOperacao: String(c.chaveOperacao ?? ""),
      tipo: String(c.tipo ?? "") as TipoFormacao,
      ofertaId: c.ofertaId ? idValido(String(c.ofertaId)) : null,
      nome: String(c.nome ?? ""),
      mime: String(c.mime ?? ""),
      conteudo: String(c.conteudo ?? ""),
    });
  });
}
