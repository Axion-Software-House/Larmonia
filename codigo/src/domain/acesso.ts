/**
 * F1.3 · Área inicial depois da entrada (S-01). A área vem das competências
 * vigentes da conta, informadas pelo servidor: ninguém escolhe perfil nem
 * privilégios ao entrar (catálogo S-01). Sem competência vigente, a S-03
 * (sem acesso). A autorização de cada tela continua no servidor (F1.4).
 */
export type CompetenciaPortal =
  | "direcao"
  | "coordenacao"
  | "professor"
  | "atendimento"
  | "tecnico";

const ORDEM: readonly [CompetenciaPortal, string][] = [
  ["direcao", "D-01"],
  ["coordenacao", "C-01"],
  ["professor", "P-01"],
  // A-01 e T-01 a T-04 na V1.0 desde 11/12/2026.
  ["atendimento", "A-01"],
  ["tecnico", "T-01"],
];

export function telaInicial(competencias: readonly string[]): string {
  return ORDEM.find(([c]) => competencias.includes(c))?.[1] ?? "S-03";
}

/**
 * Endereço pedido antes da entrada (`voltar`, posto pelo proxy). Só vale
 * caminho interno do próprio Portal: começa com uma barra, sem `//`, sem
 * barra invertida e fora do próprio acesso. Qualquer outro valor é ignorado.
 */
export function destinoAposEntrada(voltar?: string): string | null {
  if (!voltar || !voltar.startsWith("/") || voltar.startsWith("//")) return null;
  if (/[\\\s]/.test(voltar) || voltar.startsWith("/login")) return null;
  return voltar;
}

/** Regra da senha (S-01 primeiro acesso e S-04), repetida no servidor. */
export const regrasSenha = (v: string) => [
  { ok: v.length >= 8, text: "Pelo menos 8 caracteres" },
  { ok: /[A-Za-zÀ-ÿ]/.test(v) && /\d/.test(v), text: "Letras e números" },
];

/** Chave do autenticador em grupos de quatro, para digitação manual. */
export const chaveLegivel = (chave: string) =>
  chave.replace(/\s+/g, "").replace(/(.{4})(?=.)/g, "$1 ");
