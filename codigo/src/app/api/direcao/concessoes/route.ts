/**
 * D14 · D-03 · /api/direcao/concessoes/. GET: concessões com as versões,
 * impedimentos e se a sessão decide (só a Direção). POST (ESC-42): registrar
 * concessão extraordinária `{ chaveOperacao, beneficiarioId, papel?, escopo,
 * justificativa, inicio, fim, situacao? }`. Fluxo sensível: a gravação é
 * recusada até a validação jurídica (C-01).
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import { exigirValidacaoJuridica } from "@/server/servicos/direcao/ativacao-juridica";
import { registrarConcessaoExtraordinaria, type PedidoConcessaoExtraordinaria } from "@/server/servicos/impedimento";
import { listarConcessoes } from "@/server/servicos/direcao/concessoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarConcessoes(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    exigirValidacaoJuridica();
    const c = await corpoJson(r);
    return registrarConcessaoExtraordinaria(db, sessao, { ...(c as unknown as PedidoConcessaoExtraordinaria), chaveOperacao: String(c.chaveOperacao ?? "") });
  });
}
