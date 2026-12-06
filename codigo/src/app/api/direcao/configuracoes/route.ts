/**
 * D-05 · /nova/api/direcao/configuracoes/. GET: configurações vigentes e
 * histórico. POST (ESC-43; PDV-06): nova versão `{ chaveOperacao,
 * versaoEsperada, valores, vigencia, motivo }`. Só a Direção.
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import {
  alterarConfiguracoes,
  lerConfiguracoes,
  type ValoresConfiguracao,
} from "@/server/servicos/direcao/mural-configuracoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => lerConfiguracoes(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return alterarConfiguracoes(db, sessao, {
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      valores: c.valores as ValoresConfiguracao,
      vigencia: String(c.vigencia ?? ""),
      motivo: String(c.motivo ?? ""),
    });
  });
}
