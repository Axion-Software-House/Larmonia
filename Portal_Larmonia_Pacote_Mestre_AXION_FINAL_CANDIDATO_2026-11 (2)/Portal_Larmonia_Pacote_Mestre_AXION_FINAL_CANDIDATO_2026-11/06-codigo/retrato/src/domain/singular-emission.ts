/**
 * B2.3 · DN-03 (alternativa B ampliada): atualização do plano do Núcleo
 * Singular e emissão de orientação ao professor são atos distintos.
 *
 * Toda decisão continua criando uma nova versão do plano (regra existente).
 * A orientação só é emitida na ativação, na reabertura ou quando muda um dos
 * campos compartilháveis relevantes: foco, estratégias, nível ou especialista.
 * Responsável, data de revisão e campos restritos atualizam o plano sem
 * orientação. O encerramento não emite orientação (comportamento anterior).
 *
 * A orientação emitida começa por uma síntese do que mudou, só com campos
 * compartilháveis e valores reais, seguida das estratégias vigentes.
 */

/** Versão vigente do plano, como gravada em `professor.singular[jornada]`. */
export interface SingularPlanLike {
  active?: boolean;
  focus?: string;
  plan?: string[] | string;
  level?: string;
  specialist?: string;
}
/** Valores da decisão, como o formulário da C-11 os entrega. */
export interface SingularDecisionValues {
  action: string;
  focus?: string;
  plan?: string;
  level?: string;
  specialist?: string;
}
export type EmissionReason = "ativacao" | "reabertura" | "mudanca" | "";
export interface SingularEmission {
  emit: boolean;
  reason: EmissionReason;
  /** Campos relevantes que efetivamente mudaram (vazio na ativação e na reabertura). */
  changed: ("focus" | "plan" | "level" | "specialist")[];
}

const planText = (p: unknown) =>
  Array.isArray(p) ? p.join("\n") : typeof p === "string" ? p : "";
const text = (s: unknown) => (typeof s === "string" ? s : "");

export const ENCERRAR = "Encerrar acompanhamento";

export function singularEmission(
  old: SingularPlanLike | null | undefined,
  v: SingularDecisionValues,
): SingularEmission {
  if (v.action === ENCERRAR) return { emit: false, reason: "", changed: [] };
  if (!old) return { emit: true, reason: "ativacao", changed: [] };
  if (!old.active) return { emit: true, reason: "reabertura", changed: [] };
  const changed: SingularEmission["changed"] = [];
  if (text(v.focus) !== text(old.focus)) changed.push("focus");
  if (text(v.plan) !== planText(old.plan)) changed.push("plan");
  if (text(v.level) !== text(old.level)) changed.push("level");
  if (text(v.specialist) !== text(old.specialist)) changed.push("specialist");
  return changed.length
    ? { emit: true, reason: "mudanca", changed }
    : { emit: false, reason: "", changed };
}

/** Texto da orientação emitida (definição técnica 1 da DN-03). */
export function singularOrientationText(
  old: SingularPlanLike | null | undefined,
  v: SingularDecisionValues,
  e: SingularEmission,
): string {
  const strategies = "Estratégias para a aula:\n" + text(v.plan).trim();
  if (e.reason === "ativacao")
    return "Acompanhamento Singular ativado.\n\n" + strategies;
  if (e.reason === "reabertura")
    return "Acompanhamento Singular reaberto.\n\n" + strategies;
  const clean = (x: string) => x.trim().replace(/[.]+$/, "");
  const from = (a: string, b: string) =>
    clean(a) ? `${clean(a)} → ${clean(b)}` : clean(b);
  const lines = e.changed.map((c) =>
    c === "level"
      ? `Nível de suporte: ${from(text(old?.level), text(v.level))}.`
      : c === "specialist"
        ? `Especialista: ${from(text(old?.specialist), text(v.specialist))}.`
        : c === "focus"
          ? `Foco do acompanhamento: ${clean(text(v.focus))}.`
          : "Estratégias para a aula atualizadas.",
  );
  return "Mudanças no acompanhamento:\n" + lines.join("\n") + "\n\n" + strategies;
}

/** Mensagem da C-11 quando a decisão não emite orientação (definição técnica 3). */
export const NO_EMISSION_NOTE =
  "Esta atualização será registrada no acompanhamento, sem enviar uma nova orientação ao professor.";
