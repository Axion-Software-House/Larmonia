/**
 * F1.3 · Instância única da autenticação para as rotas do Portal.
 *
 * Variáveis (ver .env.example): `LARMONIA_AUTH_SEGREDO` (obrigatória) e
 * `LARMONIA_URL_BASE` (origem pública). Em produção não há correio
 * configurado: convites e recuperação são recusados com E-TMP até a
 * contratação autorizada de um provedor.
 */
import { poolAplicacao } from "../db/conexao.ts";
import { prismaAplicacao } from "../db/prisma-cliente.ts";
import { criarAutenticacao, type Autenticacao } from "./auth.ts";
import { caixaLocal, correioIndisponivel } from "./correio.ts";

/** Caixa local de desenvolvimento (nenhum envio real). */
export const caixaDesenvolvimento = caixaLocal();

let instancia: Autenticacao | undefined;

export function autenticacao(): Autenticacao {
  if (!instancia)
    instancia = criarAutenticacao({
      prisma: prismaAplicacao(),
      pool: poolAplicacao(),
      segredo: process.env.LARMONIA_AUTH_SEGREDO ?? "",
      urlBase: process.env.LARMONIA_URL_BASE ?? "http://localhost:4173",
      correio:
        process.env.NODE_ENV === "production"
          ? correioIndisponivel
          : caixaDesenvolvimento,
    });
  return instancia;
}
