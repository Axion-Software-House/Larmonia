/**
 * Estado de um envio que não foi concluído (09/12/2026). Traduz o erro
 * recebido na conferência de um registro para o modal correspondente,
 * seguindo os erros padronizados do servidor (src/server/erros.ts e
 * src/server/http/rota.ts, que responde `{ codigo, mensagem }`):
 *   E-PERM → S-03 · E-TMP → S-07 · sem conexão → S-08 · E-VER → S-09 ·
 *   E-DUP → S-10 (ação já registrada).
 * Erros sem código (validação de regra da própria tela, E-VAL) não viram
 * modal: continuam como mensagem no formulário, como antes.
 * Puro: sem React, sem rede.
 */
export type EstadoEnvio = "E-PERM" | "E-TMP" | "E-VER" | "E-DUP" | "offline";

const CODIGOS: readonly EstadoEnvio[] = ["E-PERM", "E-TMP", "E-VER", "E-DUP"];
const STATUS: Record<number, EstadoEnvio> = {
  403: "E-PERM",
  409: "E-VER",
};

/** Erro com código padronizado, para quem chama a API no cliente. */
export class ErroEnvio extends Error {
  readonly codigo: string;
  constructor(codigo: string, mensagem = "") {
    super(mensagem);
    this.codigo = codigo;
    this.name = "ErroEnvio";
  }
}

export function classificarErro(e: unknown): EstadoEnvio | null {
  if (!e || typeof e !== "object") return null;
  const codigo = (e as { codigo?: unknown }).codigo;
  if (typeof codigo === "string" && CODIGOS.includes(codigo as EstadoEnvio))
    return codigo as EstadoEnvio;
  const status = (e as { status?: unknown }).status;
  if (typeof status === "number") {
    if (STATUS[status]) return STATUS[status];
    if (status >= 500) return "E-TMP";
  }
  // Falha de rede do fetch (o navegador não chegou ao servidor).
  if (e instanceof TypeError && /fetch|network|rede|conex/i.test(e.message))
    return "offline";
  return null;
}
