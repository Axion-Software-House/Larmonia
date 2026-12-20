"use client";
/**
 * Registro em passo a passo (P-04, 07/12/2026, pedido da Direção: a tela
 * de registro estava pesada). Só apresentação: o formulário continua sendo
 * o RecordForm, com os mesmos campos, validação, rascunho e conferência.
 * Aqui só se escolhe qual etapa (`[data-section]`) aparece de cada vez.
 *
 * - `useRecordWizard`: etapa atual, ir/voltar, e ao tentar concluir com
 *   campo obrigatório vazio em outra etapa, abre essa etapa na hora.
 * - `RecordSteps`: trilha das etapas (feita, falta, opcional), clicável.
 * - `StepNav`: "Etapa anterior" / "Próxima etapa" na barra de ações.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Icon } from "@/components/atoms/icon";

export interface RecordStep {
  key: string;
  number: number;
  title: string;
  /** Rótulo curto para a trilha no celular. */
  short: string;
  tone: "blue" | "coral" | "yellow" | "green";
}

type StepState = "done" | "pending" | "optional";
type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const CONTROLS = "input, textarea, select";

const sectionOf = (root: HTMLElement | null, key: string) =>
  root?.querySelector<HTMLElement>(`form.lp-form [data-section="${key}"]`) ??
  null;

export function useRecordWizard(steps: RecordStep[]) {
  const ref = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const go = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(steps.length - 1, i));
      setCurrent(next);
      requestAnimationFrame(() =>
        ref.current
          ?.querySelector(".trw-steps")
          ?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
      );
    },
    [steps.length],
  );
  const next = useCallback(() => {
    const box = sectionOf(ref.current, steps[current].key);
    const bad = [...(box?.querySelectorAll<Control>(CONTROLS) ?? [])].filter(
      (el) => !el.validity.valid,
    );
    if (bad.length) {
      // Dispara `invalid` em todos: o PortalProvider junta num só toast
      // "Falta preencher" e leva o foco ao primeiro.
      bad.forEach((el) => el.checkValidity());
      return;
    }
    go(current + 1);
  }, [current, go, steps]);
  // Concluir com obrigatório vazio numa etapa escondida: mostra a etapa
  // antes de o navegador tentar focar o campo.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    // Um envio dispara `invalid` em todos os campos: vale só o primeiro.
    let busy = false;
    const onInvalid = (e: Event) => {
      if (busy) return;
      busy = true;
      setTimeout(() => (busy = false), 0);
      const box = (e.target as HTMLElement).closest?.<HTMLElement>(
        "[data-section]",
      );
      const i = steps.findIndex((s) => s.key === box?.dataset.section);
      if (i < 0 || root.dataset.step === steps[i].key) return;
      root.dataset.step = steps[i].key;
      setCurrent(i);
    };
    root.addEventListener("invalid", onInvalid, true);
    return () => root.removeEventListener("invalid", onInvalid, true);
  }, [steps]);
  return {
    ref,
    current,
    step: steps[current],
    isLast: current === steps.length - 1,
    go,
    next,
    prev: () => go(current - 1),
  };
}

function useStepStates(
  root: RefObject<HTMLDivElement | null>,
  steps: RecordStep[],
) {
  const [states, setStates] = useState<Record<string, StepState>>({});
  useEffect(() => {
    const form = root.current?.querySelector("form.lp-form");
    if (!form) return;
    const read = () => {
      const next: Record<string, StepState> = {};
      for (const s of steps) {
        const box = form.querySelector(`[data-section="${s.key}"]`);
        if (!box) continue;
        const required = [
          ...box.querySelectorAll<Control>(
            "input[required], textarea[required], select[required]",
          ),
        ];
        next[s.key] = !required.length
          ? "optional"
          : required.every((el) => el.validity.valid && el.value.trim() !== "")
            ? "done"
            : "pending";
      }
      setStates(next);
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(form, { childList: true, subtree: true });
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    return () => {
      observer.disconnect();
      form.removeEventListener("input", read);
      form.removeEventListener("change", read);
    };
  }, [root, steps]);
  return states;
}

export function RecordSteps({
  steps,
  current,
  root,
  onGo,
}: {
  steps: RecordStep[];
  current: number;
  root: RefObject<HTMLDivElement | null>;
  onGo: (i: number) => void;
}) {
  const states = useStepStates(root, steps);
  const step = steps[current];
  return (
    <nav className="trw-steps" aria-label="Etapas do registro">
      <p className="trw-steps-head" aria-live="polite">
        <span className="trw-steps-count">
          Etapa {current + 1} de {steps.length}
        </span>
        <strong>{step.title}</strong>
      </p>
      <ol>
        {steps.map((s, i) => {
          const st = states[s.key] || "pending";
          const here = i === current;
          return (
            <li
              key={s.key}
              className={`tone-${s.tone} is-${st} ${here ? "is-current" : ""}`}
            >
              <button
                type="button"
                onClick={() => onGo(i)}
                aria-current={here ? "step" : undefined}
                aria-label={`Etapa ${s.number}: ${s.title} · ${
                  st === "done"
                    ? "preenchida"
                    : st === "optional"
                      ? "opcional"
                      : "falta preencher"
                }`}
              >
                <span className="trw-step-num" aria-hidden>
                  {st === "done" && !here ? (
                    <Icon name="check" size={18} />
                  ) : (
                    s.number
                  )}
                </span>
                <span className="trw-step-title" aria-hidden>
                  <span className="d-only">{s.title}</span>
                  <span className="m-only">{s.short}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Botões de etapa para a barra de ações do formulário. */
export function StepNav({
  first,
  isFirst,
  isLast,
  onPrev,
  onNext,
}: {
  /** O que aparece no lugar de "Etapa anterior" na primeira etapa. */
  first: ReactNode;
  isFirst: boolean;
  isLast: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <>
      {isFirst ? (
        first
      ) : (
        <button type="button" className="lp-form-secondary" onClick={onPrev}>
          <Icon name="arrow_back" size={18} />
          Etapa anterior
        </button>
      )}
      {!isLast && (
        <button
          type="button"
          className="button primary trw-next"
          onClick={onNext}
        >
          Próxima etapa
          <Icon name="arrow_forward" size={20} />
        </button>
      )}
    </>
  );
}
