// ESC-46 (serviço): publicação das matrizes MIL conferidas (M4).
//
// A Direção decide a publicação; a gestão técnica executa este comando com os
// dados do pedido. O comando não decide nada: as regras (decisor com Direção
// vigente, estrutura conferida, versão nova sem alterar a anterior, chave de
// operação e auditoria) estão em src/server/servicos/matrizes.ts.
//
// Fonte: as matrizes conferidas em src/data/pedagogy.json (chave "matrices"),
// ou outro arquivo com a mesma estrutura. Uso (em codigo/):
//   node --env-file=.env --experimental-strip-types tools/matrizes.mts <ação> [opções]
//
// Ações:
//   publicar        --chave K --decisor PROF --instrumento I [--arquivo F] [--pedido REF]
//   publicar-todas  --chave K --decisor PROF [--arquivo F] [--pedido REF]
//                   (uma chave por instrumento: "K:<instrumento>"; repetir não duplica)
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { encerrarPool, poolAplicacao } from "../src/server/db/conexao.ts";
import { ErroServico } from "../src/server/erros.ts";
import { publicarMatriz } from "../src/server/servicos/matrizes.ts";

const { positionals, values: o } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(
    ["chave", "decisor", "pedido", "instrumento", "arquivo"].map((k) => [k, { type: "string" as const }]),
  ),
});

function matrizes(): Record<string, unknown> {
  const dados = JSON.parse(readFileSync(o.arquivo ?? "src/data/pedagogy.json", "utf8"));
  const m = dados?.matrices;
  if (!m || typeof m !== "object") throw new ErroServico("E-VAL", "Arquivo sem a chave \"matrices\".");
  return m as Record<string, unknown>;
}

async function executar(): Promise<unknown> {
  const db = poolAplicacao();
  const pedido = (chave: string) => ({ chaveOperacao: chave, decididoPor: o.decisor ?? "", referencia: o.pedido });
  switch (positionals[0]) {
    case "publicar": {
      const m = matrizes();
      const instrumento = o.instrumento ?? "";
      if (!(instrumento in m)) throw new ErroServico("E-VAL", "Instrumento sem matriz no arquivo.");
      return publicarMatriz(db, pedido(o.chave ?? ""), { instrumento, niveis: m[instrumento] });
    }
    case "publicar-todas": {
      if (!o.chave?.trim()) throw new ErroServico("E-VAL", "Chave de operação ausente.");
      const out = [];
      for (const [instrumento, niveis] of Object.entries(matrizes())) {
        try {
          out.push(await publicarMatriz(db, pedido(`${o.chave ?? ""}:${instrumento}`), { instrumento, niveis }));
        } catch (e) {
          if (!(e instanceof ErroServico)) throw e;
          out.push({ instrumento, erro: `${e.codigo}: ${e.message}` });
        }
      }
      return out;
    }
    default:
      throw new ErroServico("E-VAL", "Ação desconhecida. Veja o cabeçalho de tools/matrizes.mts.");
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
