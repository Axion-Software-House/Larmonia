// PROC-01: comando administrativo auditado de atribuição de núcleo (D7, GOV-03).
//
// A Direção autoriza; a gestão técnica executa este comando com os dados do
// pedido. O comando não decide nada: toda regra (decisor com Direção vigente,
// sem autoatribuição, chave de operação, auditoria e, no encerramento, a
// devolução das demandas na mesma transação, CT-18) está em
// src/server/servicos/atribuicoes.ts.
//
// Somente dados fictícios em desenvolvimento. Uso (em codigo/):
//   node --env-file=.env --experimental-strip-types tools/proc01.mts <ação> [opções]
//
// Ações:
//   atribuir  --chave K --decisor PROF --profissional PROF --nucleo kids|base-musical|formacao-musical-7 [--pedido REF]
//   encerrar  --chave K --decisor PROF --atribuicao ID [--pedido REF]
import { parseArgs } from "node:util";
import { encerrarPool, poolAplicacao } from "../src/server/db/conexao.ts";
import { ErroServico } from "../src/server/erros.ts";
import { atribuirNucleo, encerrarAtribuicaoNucleo } from "../src/server/servicos/atribuicoes.ts";

const { positionals, values: o } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(
    ["chave", "decisor", "pedido", "profissional", "nucleo", "atribuicao"].map((k) => [
      k,
      { type: "string" as const },
    ]),
  ),
});

const pedido = () => ({
  chaveOperacao: o.chave ?? "",
  decididoPor: o.decisor ?? "",
  referencia: o.pedido,
});

async function executar(): Promise<unknown> {
  const db = poolAplicacao();
  switch (positionals[0]) {
    case "atribuir":
      return atribuirNucleo(db, pedido(), { profissionalId: o.profissional ?? "", nucleoId: o.nucleo ?? "" });
    case "encerrar":
      return encerrarAtribuicaoNucleo(db, pedido(), { atribuicaoId: o.atribuicao ?? "" });
    default:
      throw new ErroServico("E-VAL", "Ação desconhecida. Veja o cabeçalho de tools/proc01.mts.");
  }
}

try {
  console.log(JSON.stringify(await executar(), null, 2));
  process.exitCode = 0;
} catch (e) {
  if (e instanceof ErroServico) console.error(`${e.codigo}: ${e.message}`);
  else console.error("Falha inesperada:", (e as Error).message);
  process.exitCode = 1;
} finally {
  await encerrarPool();
}
