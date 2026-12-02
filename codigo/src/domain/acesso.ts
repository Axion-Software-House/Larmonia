/**
 * F1.3 · Área inicial depois da entrada (S-01). A área vem das competências
 * vigentes da conta, informadas pelo servidor: ninguém escolhe perfil nem
 * privilégios ao entrar (catálogo S-01). Sem competência vigente, a S-03
 * (sem acesso). A autorização de cada tela continua no servidor (F1.4).
 */
export type CompetenciaPortal = "direcao" | "coordenacao" | "professor";

const ORDEM: readonly [CompetenciaPortal, string][] = [
  ["direcao", "D-01"],
  ["coordenacao", "C-01"],
  ["professor", "P-01"],
];

export function telaInicial(competencias: readonly string[]): string {
  return ORDEM.find(([c]) => competencias.includes(c))?.[1] ?? "S-03";
}

/** Regra da senha (S-01 primeiro acesso e S-04), repetida no servidor. */
export const regrasSenha = (v: string) => [
  { ok: v.length >= 8, text: "Pelo menos 8 caracteres" },
  { ok: /[A-Za-zÀ-ÿ]/.test(v) && /\d/.test(v), text: "Letras e números" },
];

/** Chave do autenticador em grupos de quatro, para digitação manual. */
export const chaveLegivel = (chave: string) =>
  chave.replace(/\s+/g, "").replace(/(.{4})(?=.)/g, "$1 ");
