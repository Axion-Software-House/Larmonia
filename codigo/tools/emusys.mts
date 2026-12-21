// INT-01 · Comando técnico do conector Emusys (sem tela).
//
// Configuração controlada (vínculos, mapeamento, ligação de Jornada): a
// Direção decide, a gestão técnica executa; uso real depende do ato G-03.
// Conciliação: só com o conector ATIVADO (produção, referência de
// autorização da Direção e credencial no cofre; ver
// src/server/servicos/emusys/ativacao.ts). Fora disso, é recusada.
//
// Uso (em codigo/):
//   node --env-file=.env --experimental-strip-types tools/emusys.mts <ação> [opções]
//
// Ações:
//   situacao
//   vincular       --chave K --decisor PROF --tipo pessoa|profissional --alvo ID --id-externo X [--pedido REF]
//   mapear         --chave K --decisor PROF --disciplina D [--tipo T] --modalidade im1|im2|im3|regular|nao_contemplada [--pedido REF]
//   mapear-planilha --chave K --decisor PROF --arquivo CSV [--pedido REF]
//                  (planilha do G-03 preenchida; uma operação por linha com
//                  modalidade, chave K:<disciplina>:<tipo>)
//   ligar-jornada  --chave K --decisor PROF --jornada ID --disciplina D [--pedido REF]
//   conferir-sem-mapeamento --arquivo CSV [--chave K --decisor PROF] [--pedido REF] [--simular]
//                  (CSV = planilha ATUAL do G-03, lista das disciplinas com
//                  matrícula ativa; confere as divergências "disciplina sem
//                  mapeamento" de matrícula inativa ou disciplina já mapeada.
//                  --simular só conta, sem gravar)
//   reconciliar    [--aulas]
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { encerrarPool, poolAplicacao } from "../src/server/db/conexao.ts";
import { ErroServico } from "../src/server/erros.ts";
import {
  criarConectorAutorizado,
  situacaoAtivacao,
} from "../src/server/servicos/emusys/ativacao.ts";
import {
  conferirDivergenciasSemMapeamento,
  contarDivergenciasSemMapeamento,
  ligarJornadaDisciplina,
  mapearDisciplina,
  vincular,
} from "../src/server/servicos/emusys/configuracao.ts";
import { executarReconciliacao } from "../src/server/servicos/emusys/sincronizacao.ts";
import { lerModalidade, lerPlanilhaPreenchida } from "../src/server/servicos/emusys/carga.ts";
import type { Modalidade } from "../src/domain/classificacao-curricular.ts";

const texto = { type: "string" } as const;
const { positionals, values: o } = parseArgs({
  allowPositionals: true,
  options: {
    chave: texto,
    decisor: texto,
    pedido: texto,
    tipo: texto,
    alvo: texto,
    "id-externo": texto,
    arquivo: texto,
    disciplina: texto,
    modalidade: texto,
    jornada: texto,
    aulas: { type: "boolean" },
    simular: { type: "boolean" },
  },
});

const acao = positionals[0];

/** Coluna disciplina_id da planilha do G-03 (separador ;). */
const disciplinasDaPlanilha = (csv: string) => {
  const [cabecalho, ...linhas] = csv.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  const i = (cabecalho ?? "").split(";").indexOf("disciplina_id");
  if (i < 0) throw new ErroServico("E-VAL", "Planilha sem a coluna disciplina_id.");
  return linhas.map((l) => l.split(";")[i]?.trim()).filter(Boolean) as string[];
};
const pedido = () => ({
  chaveOperacao: String(o.chave ?? ""),
  decididoPor: String(o.decisor ?? ""),
  referencia: o.pedido as string | undefined,
});

async function executar(): Promise<unknown> {
  switch (acao) {
    case "situacao": {
      const s = situacaoAtivacao();
      return s.ativo ? { ativo: true, autorizacao: s.autorizacao } : s;
    }
    case "vincular":
      return vincular(poolAplicacao(), pedido(), {
        tipo: o.tipo as "pessoa" | "profissional",
        alvoId: String(o.alvo ?? ""),
        idExterno: String(o["id-externo"] ?? ""),
      });
    case "mapear":
      return mapearDisciplina(poolAplicacao(), pedido(), {
        disciplinaId: String(o.disciplina ?? ""),
        tipo: (o.tipo as string | undefined) ?? null,
        modalidade: (lerModalidade(String(o.modalidade ?? "")) ?? "") as Modalidade,
      });
    case "mapear-planilha": {
      const linhas = lerPlanilhaPreenchida(readFileSync(String(o.arquivo ?? ""), "utf8"));
      const base = pedido();
      const feitos = [];
      for (const l of linhas)
        feitos.push({
          disciplina: l.disciplinaId,
          tipo: l.tipo,
          modalidade: l.modalidade,
          ...(await mapearDisciplina(
            poolAplicacao(),
            { ...base, chaveOperacao: `${base.chaveOperacao}:${l.disciplinaId}:${l.tipo ?? ""}` },
            l,
          )),
        });
      return { mapeadas: feitos.length, linhas: feitos };
    }
    case "ligar-jornada":
      return ligarJornadaDisciplina(poolAplicacao(), pedido(), {
        jornadaId: String(o.jornada ?? ""),
        disciplinaId: String(o.disciplina ?? ""),
      });
    case "conferir-sem-mapeamento": {
      const disciplinasAtivas = disciplinasDaPlanilha(readFileSync(String(o.arquivo ?? ""), "utf8"));
      if (o.simular) return contarDivergenciasSemMapeamento(poolAplicacao(), disciplinasAtivas);
      return conferirDivergenciasSemMapeamento(poolAplicacao(), pedido(), { disciplinasAtivas });
    }
    case "reconciliar":
      // Recusa (E-PERM) se o conector não estiver ativado.
      return executarReconciliacao(poolAplicacao(), criarConectorAutorizado(), {
        incluirAulas: Boolean(o.aulas),
      });
    default:
      throw new ErroServico("E-VAL", "Ação desconhecida. Veja o cabeçalho de tools/emusys.mts.");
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
