/**
 * Regras de exibição da Jornada (CT v1.6, "Regras de exibição incorporadas")
 * usadas pela C-05 · Jornada completa (VT-14, D-PD-07) e pela P-03 (VC-08).
 * Funções puras: só leem o que está gravado; nada é criado ou inferido.
 *
 * - Núcleo de formação com os nomes da D-PD-25 (GOV-03: KIDS, Base Musical,
 *   Formação Musical 7+) e etapa da MIL (IM1 a IM3 no KIDS). Sem mapeamento,
 *   a Jornada não é classificada por idade nem por nome: fica em conferência.
 * - Responsável da matrícula (campo `responsavel` do Emusys): sempre
 *   "responsável financeiro (contratante)" (PDV-03 atualizada; E7A EN-04).
 * - Núcleo Singular: "Responsável pelo acompanhamento" para quem conduz e
 *   "Professor especializado" para a função da MIL (D-PD-04; CF-10). No
 *   Nível 3 há um só titular, depois da troca pela C-14 (SIN-F): titular e
 *   especializado não são exibidos separadamente.
 * - Orientação geral (ESC-37) só para destinos nos núcleos do coordenador
 *   (GOV-03). Nega por padrão.
 */
import { NUCLEI, nucleusOfJourney } from "./encounter-flow.ts";

/** Rótulo único do responsável da matrícula (PDV-03 atualizada). */
export const FINANCIAL_GUARDIAN = "Responsável financeiro (contratante)";

export interface FormationNucleus {
  /** Nome da D-PD-25 ("" quando não há mapeamento institucional). */
  nucleus: string;
  /** Etapa da MIL (IM1, IM2 ou IM3), só no KIDS. */
  stage: string;
  /** Texto de exibição. */
  label: string;
}
/** Núcleo de formação e etapa da Jornada, pelo mapeamento institucional. */
export function formationNucleus(raw: string): FormationNucleus {
  const nucleus = nucleusOfJourney(raw);
  const stage = nucleus === "KIDS" ? raw.match(/IM[123]/)?.[0] || "" : "";
  return {
    nucleus,
    stage,
    label: nucleus
      ? "Núcleo " + nucleus + (stage ? " · etapa " + stage : "")
      : "Núcleo em conferência",
  };
}

export const ROLE_CONDUCTOR = "Responsável pelo acompanhamento";
export const ROLE_SPECIALIZED = "Professor especializado";
export const ROLE_TITULAR = "Professor titular";

export interface Role {
  label: string;
  value: string;
}
interface SingularRoles {
  level?: string;
  specialist?: string;
  responsible?: string;
}
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Nível 3 do Núcleo Singular (MIL 10.3), pelo rótulo registrado na C-11. */
export const isLevel3 = (level: unknown) => /^Nível 3\b/.test(text(level));

/**
 * Função docente exibida no acompanhamento Singular. No Nível 3, só o titular
 * atual da Jornada (a troca é formalizada pela C-14); o especialista
 * registrado no plano não aparece ao lado dele. Nos Níveis 1 e 2, o
 * professor especializado orienta o titular, que continua o mesmo.
 */
export function singularTeacherRole(
  s: SingularRoles | undefined,
  titular: string,
): Role | null {
  if (!s) return null;
  if (isLevel3(s.level))
    return {
      label: ROLE_TITULAR,
      value: text(titular) || "Professor não informado nesta base",
    };
  const specialist = text(s.specialist);
  return specialist ? { label: ROLE_SPECIALIZED, value: specialist } : null;
}

/** Quem conduz o acompanhamento e a função docente, nesta ordem. */
export function singularRoles(
  s: SingularRoles | undefined,
  titular: string,
): Role[] {
  if (!s) return [];
  const teacher = singularTeacherRole(s, titular);
  return [
    { label: ROLE_CONDUCTOR, value: text(s.responsible) || "Não registrado" },
    ...(teacher ? [teacher] : []),
  ];
}

/**
 * Núcleos da coordenação de demonstração. O protótipo não tem sessão (F1.3)
 * nem atribuição registrada: a coordenação de demonstração atua nos três
 * núcleos. No servidor, a fonte é a atribuição vigente
 * (`server/servicos/escopo-nucleos.ts`, `nucleosVigentes`).
 */
export const DEMO_COORDINATION_NUCLEI: readonly string[] = NUCLEI;

/**
 * A Jornada (ou o destino de uma orientação geral, ESC-37) está nos núcleos
 * do coordenador? Aceita o nome do núcleo da Jornada ou do formulário
 * ("Iniciação Musical", "Formação Musical"...). Sem núcleo mapeado ou sem
 * atribuição, nega.
 */
export function inCoordinationScope(
  nuclei: readonly string[],
  nucleus: string,
): boolean {
  const n = nucleusOfJourney(nucleus);
  return !!n && nuclei.includes(n);
}

/** Mensagem da recusa por escopo (E-PERM) na publicação da orientação. */
export const OUT_OF_SCOPE =
  "Sem permissão: o destino desta orientação está fora dos núcleos da coordenação.";
