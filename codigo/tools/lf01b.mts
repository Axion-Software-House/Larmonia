// F1.3 · LF-01B: comando administrativo auditado de gestão de contas (D2).
//
// A Direção decide e registra o pedido; a gestão técnica executa este comando
// com os dados do pedido. O comando não decide nada: toda regra (decisor com
// Direção vigente, sem autoatribuição, versão esperada, chave de operação,
// auditoria) está em src/server/servicos/contas.ts.
//
// Somente dados fictícios em desenvolvimento. Uso (em codigo/):
//   node --env-file=.env --experimental-strip-types tools/lf01b.mts <ação> [opções]
//
// Ações:
//   profissional         --chave K [--decisor PROF] --nome N [--pedido REF]
//                        (sem Direção vigente: carga inicial, decisor opcional)
//   criar                --chave K --decisor PROF --profissional PROF --nome N --email E --competencias direcao,coordenacao,professor [--pedido REF]
//   situacao             --chave K --decisor PROF --conta ID --versao V --situacao ativa|bloqueada|encerrada [--pedido REF]
//   competencia-atribuir --chave K --decisor PROF --conta ID --versao V --competencia C [--pedido REF]
//   competencia-encerrar --chave K --decisor PROF --conta ID --versao V --competencia C [--pedido REF]
//   redefinir-2fa        --chave K --decisor PROF --conta ID --versao V [--pedido REF]
//   convite              --email E   (envia o link de criação de senha; em
//                                     desenvolvimento, mostra o link da caixa local)
import { parseArgs } from "node:util";
import { encerrarPool, poolAplicacao } from "../src/server/db/conexao.ts";
import { prismaAplicacao } from "../src/server/db/prisma-cliente.ts";
import { ErroServico } from "../src/server/erros.ts";
import { autenticacao, caixaDesenvolvimento } from "../src/server/identidade/instancia.ts";
import {
  alterarSituacao,
  atribuirCompetencia,
  criarConta,
  encerrarCompetencia,
  redefinirSegundoFator,
  type ResultadoConta,
} from "../src/server/servicos/contas.ts";
import { registrarProfissional } from "../src/server/servicos/profissionais.ts";
import type { Competencia } from "../src/server/identidade/competencias.ts";

const { positionals, values: o } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(
    [
      "chave",
      "decisor",
      "pedido",
      "profissional",
      "nome",
      "email",
      "competencias",
      "competencia",
      "conta",
      "versao",
      "situacao",
    ].map((k) => [k, { type: "string" as const }]),
  ),
});

const acao = positionals[0];
const pedido = () => ({
  chaveOperacao: o.chave ?? "",
  decididoPor: o.decisor ?? "",
  referencia: o.pedido,
});
const versao = () => Number(o.versao);

async function executar(): Promise<unknown> {
  const db = poolAplicacao();
  switch (acao) {
    case "profissional":
      return registrarProfissional(
        db,
        { chaveOperacao: o.chave ?? "", decididoPor: o.decisor, referencia: o.pedido },
        { nome: o.nome ?? "" },
      );
    case "criar":
      return criarConta(db, pedido(), {
        profissionalId: o.profissional ?? "",
        nome: o.nome ?? "",
        email: o.email ?? "",
        competencias: (o.competencias ?? "").split(",").filter(Boolean) as Competencia[],
      });
    case "situacao":
      return alterarSituacao(db, pedido(), {
        contaId: o.conta ?? "",
        versaoEsperada: versao(),
        situacao: o.situacao as ResultadoConta["situacao"],
      });
    case "competencia-atribuir":
    case "competencia-encerrar":
      return (acao === "competencia-atribuir" ? atribuirCompetencia : encerrarCompetencia)(
        db,
        pedido(),
        {
          contaId: o.conta ?? "",
          versaoEsperada: versao(),
          competencia: o.competencia as Competencia,
        },
      );
    case "redefinir-2fa":
      return redefinirSegundoFator(db, pedido(), {
        contaId: o.conta ?? "",
        versaoEsperada: versao(),
      });
    case "convite": {
      const email = (o.email ?? "").trim().toLowerCase();
      await autenticacao().api.requestPasswordReset({
        // Mesmo destino de DESTINO_CONVITE (src/features/access/access.tsx).
        body: { email, redirectTo: "/nova/login/?modo=primeiro-acesso" },
      });
      // Desenvolvimento: sem envio real, o link fica na caixa local.
      const m = caixaDesenvolvimento.ultimaPara(email);
      return m
        ? { convite: "gerado (somente desenvolvimento)", link: m.link }
        : { convite: "nenhuma conta ativa com este e-mail" };
    }
    default:
      throw new ErroServico("E-VAL", "Ação desconhecida. Veja o cabeçalho de tools/lf01b.mts.");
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
  await prismaAplicacao().$disconnect().catch(() => undefined);
  await encerrarPool();
}
