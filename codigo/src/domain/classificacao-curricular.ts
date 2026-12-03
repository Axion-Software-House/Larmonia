/**
 * D-PD-25 (adendo da Direção de 03/12/2026) · Classificação inicial e
 * referência de transição curricular. Funções puras, sem banco e sem data
 * implícita: quem chama informa a data de referência (relógio do servidor).
 *
 * Classificação inicial, **por matrícula** (nunca a disciplina inteira num
 * núcleo):
 * - etapa IM explícita (IM1, IM2, IM3) → KIDS, na etapa correspondente;
 *   prevalece sobre a idade. Idade fora da referência da etapa ou ausente
 *   vira alerta para a Coordenação, sem mudar a classificação;
 * - disciplina regular compatível com a MIL: 5–6 anos → Base Musical;
 *   7 anos ou mais → Formação Musical 7+;
 * - sem data de nascimento válida, menos de 5 anos em disciplina regular,
 *   disciplina não contemplada ou sem modalidade registrada: **não
 *   classifica**; a matrícula é sinalizada para análise.
 *
 * Transição: a idade é referência curricular, não gatilho. `referenciaAtingida`
 * só diz que a idade de referência da etapa seguinte foi atingida, para
 * sinalizar à Coordenação; a mudança depende de decisão registrada.
 *
 * O Núcleo Singular é transversal e não participa desta classificação.
 */

export const NUCLEO_KIDS = "kids";
export const NUCLEO_BASE = "base-musical";
export const NUCLEO_FM7 = "formacao-musical-7";

/** Modalidade da disciplina do Emusys, decidida no mapeamento institucional. */
export const MODALIDADES = ["im1", "im2", "im3", "regular", "nao_contemplada"] as const;
export type Modalidade = (typeof MODALIDADES)[number];

export const ehModalidade = (v: unknown): v is Modalidade =>
  typeof v === "string" && (MODALIDADES as readonly string[]).includes(v);

const ETAPA_IM: Record<"im1" | "im2" | "im3", string> = {
  im1: "IM1",
  im2: "IM2",
  im3: "IM3",
};

/** Faixa de referência em meses completos [mínimo, máximo] por etapa IM. */
const FAIXA_IM: Record<string, [number, number]> = {
  IM1: [6, 35], // 6 meses a 2 anos e 11 meses
  IM2: [36, 47], // 3 anos
  IM3: [48, 59], // 4 anos
};

const BASE_MIN_MESES = 5 * 12;
const FM7_MIN_MESES = 7 * 12;

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function partes(iso: string): [number, number, number] | null {
  const m = ISO.exec(iso);
  if (!m) return null;
  const [a, me, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(a, me - 1, d));
  if (t.getUTCFullYear() !== a || t.getUTCMonth() !== me - 1 || t.getUTCDate() !== d)
    return null;
  return [a, me, d];
}

/**
 * Normaliza uma data do fornecedor para AAAA-MM-DD. Aceita AAAA-MM-DD (com ou
 * sem hora) e DD/MM/AAAA. Devolve `null` para data ausente ou inválida.
 */
export function normalizarData(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  let iso: string | null = null;
  const a = /^(\d{4}-\d{2}-\d{2})(?:[T ].*)?$/.exec(t);
  if (a) iso = a[1];
  const b = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (b) iso = `${b[3]}-${b[2]}-${b[1]}`;
  return iso && partes(iso) ? iso : null;
}

/** Meses completos entre o nascimento e a referência; `null` se inválido ou futuro. */
export function idadeEmMeses(nascimento: string | null, referencia: string): number | null {
  if (!nascimento) return null;
  const n = partes(nascimento);
  const r = partes(referencia);
  if (!n || !r) return null;
  let meses = (r[0] - n[0]) * 12 + (r[1] - n[1]);
  if (r[2] < n[2]) meses--;
  return meses < 0 ? null : meses;
}

export type MotivoPendencia =
  | "sem_modalidade"
  | "modalidade_nao_contemplada"
  | "sem_data_nascimento"
  | "idade_abaixo_da_base_musical";

export type AlertaClassificacao = "idade_fora_da_referencia_im" | "sem_data_nascimento";

export type Classificacao =
  | {
      classificada: true;
      nucleoId: string;
      etapa: string | null;
      alertas: AlertaClassificacao[];
    }
  | { classificada: false; motivo: MotivoPendencia };

export function classificarMatricula(e: {
  modalidade: Modalidade | null;
  /** AAAA-MM-DD, já normalizada. */
  nascimento: string | null;
  /** Data de referência (AAAA-MM-DD), do relógio do servidor. */
  referencia: string;
}): Classificacao {
  if (!e.modalidade) return { classificada: false, motivo: "sem_modalidade" };
  if (e.modalidade === "nao_contemplada")
    return { classificada: false, motivo: "modalidade_nao_contemplada" };
  const meses = idadeEmMeses(e.nascimento, e.referencia);
  if (e.modalidade !== "regular") {
    const etapa = ETAPA_IM[e.modalidade];
    const [min, max] = FAIXA_IM[etapa];
    const alertas: AlertaClassificacao[] =
      meses === null
        ? ["sem_data_nascimento"]
        : meses < min || meses > max
          ? ["idade_fora_da_referencia_im"]
          : [];
    return { classificada: true, nucleoId: NUCLEO_KIDS, etapa, alertas };
  }
  if (meses === null) return { classificada: false, motivo: "sem_data_nascimento" };
  if (meses < BASE_MIN_MESES)
    return { classificada: false, motivo: "idade_abaixo_da_base_musical" };
  return {
    classificada: true,
    nucleoId: meses < FM7_MIN_MESES ? NUCLEO_BASE : NUCLEO_FM7,
    etapa: null,
    alertas: [],
  };
}

export interface ReferenciaSeguinte {
  /** Idade de referência da etapa seguinte, em meses completos. */
  idadeMeses: number;
  nucleoId: string;
  etapa: string | null;
}

/** Etapa seguinte e sua idade de referência; `null` quando não há (7+). */
export function referenciaSeguinte(
  nucleoId: string,
  etapa: string | null,
): ReferenciaSeguinte | null {
  if (nucleoId === NUCLEO_KIDS) {
    if (etapa === "IM1") return { idadeMeses: 36, nucleoId: NUCLEO_KIDS, etapa: "IM2" };
    if (etapa === "IM2") return { idadeMeses: 48, nucleoId: NUCLEO_KIDS, etapa: "IM3" };
    if (etapa === "IM3") return { idadeMeses: BASE_MIN_MESES, nucleoId: NUCLEO_BASE, etapa: null };
    return null;
  }
  if (nucleoId === NUCLEO_BASE)
    return { idadeMeses: FM7_MIN_MESES, nucleoId: NUCLEO_FM7, etapa: null };
  return null;
}

/**
 * A idade de referência da etapa seguinte foi atingida na data? Só sinaliza:
 * nunca muda núcleo ou etapa (D-PD-25, item 3).
 */
export function referenciaAtingida(
  nucleoId: string,
  etapa: string | null,
  nascimento: string | null,
  data: string,
): ReferenciaSeguinte | null {
  const seguinte = referenciaSeguinte(nucleoId, etapa);
  const meses = idadeEmMeses(nascimento, data);
  if (!seguinte || meses === null) return null;
  return meses >= seguinte.idadeMeses ? seguinte : null;
}
