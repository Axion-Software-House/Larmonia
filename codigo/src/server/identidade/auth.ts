/**
 * F1.3 · Autenticação AU-1 com Better Auth 1.7 (biblioteca madura, sem
 * criptografia própria). Requisitos atendidos aqui:
 *
 * - sem cadastro aberto: contas só pelo procedimento LF-01B (D2);
 * - senha com derivação lenta (scrypt da biblioteca), 8 a 128 caracteres,
 *   com letras e números (regra da S-01/S-04 também no servidor);
 * - sessões no banco, em cookie HttpOnly e SameSite, `Secure` sob HTTPS;
 *   sem cache de sessão em cookie, então a revogação vale na hora;
 * - limite de tentativas por endereço e rota, gravado no banco
 *   (bloqueio temporário com HTTP 429); o TOTP tem bloqueio próprio;
 * - segundo fator TOTP com códigos de reserva, opcional desde 08/12/2026
 *   (revogação da D5); quem tem competência listada em
 *   `EXIGEM_SEGUNDO_FATOR` não o desativa, e a exigência para operar fica
 *   em `sessao.ts`;
 * - recuperação de acesso com resposta genérica, sem registro institucional
 *   (D1, ESC-51); a redefinição revoga as sessões abertas;
 * - conta bloqueada ou encerrada não abre sessão;
 * - telemetria da biblioteca desativada.
 *
 * Somente servidor.
 */
import type pg from "pg";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { twoFactor } from "better-auth/plugins";
import type { PrismaClient } from "../db/prisma/client.ts";
import { erro } from "../erros.ts";
import { competenciasVigentes, exigeSegundoFator } from "./competencias.ts";
import type { Correio } from "./correio.ts";

export const SESSAO_DURACAO_S = 8 * 60 * 60;
export const SESSAO_RENOVACAO_S = 60 * 60;
export const VALIDADE_LINK_ACESSO_S = 60 * 60;

/** Regra de senha exibida na S-01 e na S-04, repetida no servidor. */
export const senhaAtendeRegras = (s: unknown) =>
  typeof s === "string" &&
  s.length >= 8 &&
  /[A-Za-zÀ-ÿ]/.test(s) &&
  /\d/.test(s);

export interface OpcoesAutenticacao {
  prisma: PrismaClient;
  /** Pool da aplicação, para consultas com a data do servidor. */
  pool: pg.Pool;
  /** Segredo de assinatura (32+ caracteres), só do ambiente. */
  segredo: string;
  /** Origem pública do Portal, por exemplo http://localhost:4173. */
  urlBase: string;
  /** Caminho público das rotas de autenticação. */
  caminho?: string;
  correio: Correio;
}

export function criarAutenticacao(op: OpcoesAutenticacao) {
  if (!op.segredo || op.segredo.length < 32)
    throw erro("E-TMP", "Segredo de autenticação ausente ou curto.");
  const caminho = op.caminho ?? "/api/auth";
  const contaAtiva = async (contaId: string) =>
    (
      await op.pool.query<{ situacao: string }>(
        `SELECT situacao FROM conta WHERE id = $1`,
        [contaId],
      )
    ).rows[0]?.situacao === "ativa";

  return betterAuth({
    appName: "Portal Larmonia",
    baseURL: op.urlBase,
    basePath: caminho,
    secret: op.segredo,
    telemetry: { enabled: false },
    database: prismaAdapter(op.prisma, { provider: "postgresql" }),

    user: {
      modelName: "conta",
      fields: {
        name: "nome",
        email: "email",
        emailVerified: "emailVerificado",
        image: "imagem",
        createdAt: "criadoEm",
        updatedAt: "atualizadoEm",
      },
      changeEmail: { enabled: false },
      deleteUser: { enabled: false },
    },
    session: {
      modelName: "sessao",
      fields: {
        userId: "contaId",
        token: "token",
        expiresAt: "expiraEm",
        ipAddress: "enderecoIp",
        userAgent: "agenteUsuario",
        createdAt: "criadoEm",
        updatedAt: "atualizadoEm",
      },
      expiresIn: SESSAO_DURACAO_S,
      updateAge: SESSAO_RENOVACAO_S,
      cookieCache: { enabled: false },
    },
    account: {
      modelName: "credencial",
      fields: {
        userId: "contaId",
        accountId: "idExterno",
        providerId: "provedor",
        password: "senhaHash",
        accessToken: "tokenAcesso",
        refreshToken: "tokenRenovacao",
        idToken: "tokenIdentidade",
        accessTokenExpiresAt: "tokenAcessoExpiraEm",
        refreshTokenExpiresAt: "tokenRenovacaoExpiraEm",
        scope: "escopo",
        createdAt: "criadoEm",
        updatedAt: "atualizadoEm",
      },
      accountLinking: { enabled: false },
    },
    verification: {
      modelName: "verificacao",
      fields: {
        identifier: "identificador",
        value: "valor",
        expiresAt: "expiraEm",
        createdAt: "criadoEm",
        updatedAt: "atualizadoEm",
      },
    },

    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: VALIDADE_LINK_ACESSO_S,
      async sendResetPassword({ user, url }) {
        await op.correio.enviar({ tipo: "acesso", para: user.email, link: url });
      },
    },

    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "limiteTentativa",
      fields: {
        key: "chave",
        count: "contagem",
        lastRequest: "ultimaRequisicao",
      },
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
        "/reset-password": { window: 60, max: 5 },
        "/two-factor/*": { window: 60, max: 5 },
      },
    },

    advanced: {
      cookiePrefix: "larmonia",
      useSecureCookies: op.urlBase.startsWith("https://"),
      database: { generateId: "uuid" },
    },

    plugins: [
      twoFactor({
        issuer: "Portal Larmonia",
        skipVerificationOnEnable: false,
        schema: {
          user: { fields: { twoFactorEnabled: "segundoFatorAtivo" } },
          twoFactor: {
            modelName: "segundoFator",
            fields: {
              userId: "contaId",
              secret: "segredo",
              backupCodes: "codigosReserva",
              verified: "verificado",
              failedVerificationCount: "falhasVerificacao",
              lockedUntil: "bloqueadoAte",
            },
          },
        },
      }),
    ],

    databaseHooks: {
      session: {
        create: {
          // Conta bloqueada ou encerrada não abre sessão (LF-01B).
          async before(sessao) {
            if (!(await contaAtiva(sessao.userId))) return false;
          },
        },
      },
    },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // O token da sessão só circula no cookie HttpOnly: estas rotas o
        // devolveriam no corpo, legível por script. Por HTTP, a tela usa
        // /api/sessao/; o servidor continua chamando `api.getSession`.
        if (
          ctx.request &&
          (ctx.path === "/get-session" || ctx.path === "/list-sessions")
        )
          throw new APIError("NOT_FOUND");
        // Identidade e e-mail só mudam por LF-01B.
        if (ctx.path === "/update-user")
          throw new APIError("FORBIDDEN", {
            message: "Dados da conta só mudam pelo procedimento da escola.",
          });
        if (
          (ctx.path === "/reset-password" || ctx.path === "/change-password") &&
          !senhaAtendeRegras(ctx.body?.newPassword)
        )
          throw new APIError("BAD_REQUEST", {
            message: "A senha precisa ter pelo menos 8 caracteres, com letras e números.",
          });
        // Quem tem competência que exige segundo fator não o desativa.
        // Troca de aparelho: redefinição por LF-01B.
        if (ctx.path === "/two-factor/disable") {
          const s = await getSessionFromCtx(ctx);
          if (
            s &&
            exigeSegundoFator(await competenciasVigentes(op.pool, s.user.id))
          )
            throw new APIError("FORBIDDEN", {
              message: "O segundo fator é obrigatório para esta conta.",
            });
        }
      }),
    },
  });
}

export type Autenticacao = ReturnType<typeof criarAutenticacao>;
