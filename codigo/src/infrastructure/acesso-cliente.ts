/**
 * F1.3 · Cliente das rotas de acesso (/nova/api/auth/* e /nova/api/sessao/).
 *
 * Só transporte: toda regra (senha, limite de tentativas, segundo fator,
 * sessão) é do servidor. Nenhuma senha ou código é guardado no navegador; a
 * sessão fica no cookie HttpOnly. As mensagens não revelam se uma conta
 * existe.
 */
const AUTH = "/nova/api/auth";

export class ErroAcesso extends Error {}

interface Resposta {
  status: number;
  json: { code?: string; message?: string; [k: string]: unknown } | null;
}

async function postar(rota: string, corpo: unknown): Promise<Resposta> {
  let r: Response;
  try {
    r = await fetch(`${AUTH}${rota}/`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
  } catch {
    throw new ErroAcesso(
      "Sem conexão com o Portal. Confira a internet e tente de novo.",
    );
  }
  let json: Resposta["json"] = null;
  try {
    json = await r.json();
  } catch {}
  return { status: r.status, json };
}

const GENERICA = "Não foi possível concluir agora. Tente de novo em instantes.";

function falhar(r: Resposta, contexto: "entrada" | "codigo" | "senha"): never {
  if (r.status === 429)
    throw new ErroAcesso("Muitas tentativas. Aguarde um minuto e tente de novo.");
  if (contexto === "entrada" && r.status === 401)
    throw new ErroAcesso("E-mail ou senha incorretos.");
  if (contexto === "codigo" && (r.status === 401 || r.status === 400))
    throw new ErroAcesso("Código incorreto. Confira o aplicativo e tente de novo.");
  if (contexto === "senha" && r.json?.code === "INVALID_TOKEN")
    throw new ErroAcesso("O link expirou ou já foi usado. Peça um novo.");
  // Mensagens do próprio Portal (regra da senha) já vêm em português.
  if (r.status === 400 && r.json?.message && /senha/i.test(r.json.message))
    throw new ErroAcesso(r.json.message);
  throw new ErroAcesso(GENERICA);
}

/** Entrada com e-mail e senha. "codigo": a conta pede o segundo fator. */
export async function entrar(email: string, senha: string) {
  const r = await postar("/sign-in/email", { email, password: senha });
  if (r.status !== 200) falhar(r, "entrada");
  return r.json?.twoFactorRedirect ? ("codigo" as const) : ("ok" as const);
}

export async function verificarCodigo(codigo: string) {
  const r = await postar("/two-factor/verify-totp", { code: codigo.trim() });
  if (r.status !== 200) falhar(r, "codigo");
}

export async function usarCodigoReserva(codigo: string) {
  const r = await postar("/two-factor/verify-backup-code", {
    code: codigo.trim(),
  });
  if (r.status !== 200) falhar(r, "codigo");
}

export interface NovoSegundoFator {
  chave: string;
  uri: string;
  codigosReserva: string[];
}

/** Gera a chave do autenticador. Só vale depois de `confirmarSegundoFator`. */
export async function iniciarSegundoFator(senha: string): Promise<NovoSegundoFator> {
  const r = await postar("/two-factor/enable", { password: senha });
  if (r.status !== 200) falhar(r, "entrada");
  const uri = String(r.json?.totpURI ?? "");
  const chave = new URL(uri).searchParams.get("secret") ?? "";
  const codigos = r.json?.backupCodes;
  return {
    chave,
    uri,
    codigosReserva: Array.isArray(codigos) ? codigos.map(String) : [],
  };
}

export const confirmarSegundoFator = verificarCodigo;

/** Resposta igual, exista ou não a conta (D1). */
export async function pedirRecuperacao(email: string, destino: string) {
  const r = await postar("/request-password-reset", {
    email,
    redirectTo: destino,
  });
  if (r.status !== 200) falhar(r, "senha");
}

/** Cria (convite) ou redefine (recuperação) a senha pelo link recebido. */
export async function definirSenha(token: string, senha: string) {
  const r = await postar("/reset-password", { token, newPassword: senha });
  if (r.status !== 200) falhar(r, "senha");
}

export async function sair() {
  await postar("/sign-out", {});
}

export interface SituacaoSessao {
  autenticado: boolean;
  competencias?: string[];
  segundoFatorExigido?: boolean;
  segundoFatorAtivo?: boolean;
}

export async function situacaoSessao(): Promise<SituacaoSessao> {
  try {
    const r = await fetch("/nova/api/sessao/", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (!r.ok) throw new Error();
    return (await r.json()) as SituacaoSessao;
  } catch {
    throw new ErroAcesso(GENERICA);
  }
}
