"use client";
/**
 * Barra de etapas do registro (novo layout da P-04, 07/12/2026).
 * Só apresentação: lê do próprio formulário quais seções existem
 * (`[data-section]`) e se os campos obrigatórios delas já estão válidos.
 * Não grava, não valida por conta própria e não bloqueia nada: quem decide
 * é o RecordForm, como antes. Clicar numa etapa leva até ela.
 */
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/atoms/icon";

export interface RecordStep {
  key: string;
  number: number;
  title: string;
  /** Tom da etapa (mesma ordem das cores das seções). */
  tone: "blue" | "coral" | "yellow" | "green";
}

type StepState = "done" | "pending" | "optional";

export function RecordSteps({ steps }: { steps: RecordStep[] }) {
  const ref = useRef<HTMLElement>(null);
  const [states, setStates] = useState<Record<string, StepState>>({});
  const [present, setPresent] = useState<string[]>([]);
  useEffect(() => {
    const form = ref.current?.parentElement?.querySelector("form.lp-form");
    if (!form) return;
    const read = () => {
      const next: Record<string, StepState> = {};
      const found: string[] = [];
      for (const s of steps) {
        const box = form.querySelector(`[data-section="${s.key}"]`);
        if (!box) continue;
        found.push(s.key);
        const required = [
          ...box.querySelectorAll<
            HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
          >("input[required], textarea[required], select[required]"),
        ];
        next[s.key] = !required.length
          ? "optional"
          : required.every((el) => el.checkValidity() && el.value.trim() !== "")
            ? "done"
            : "pending";
      }
      setStates(next);
      setPresent(found);
    };
    read();
    // Rascunho restaurado e campos que aparecem por condição.
    const observer = new MutationObserver(read);
    observer.observe(form, { childList: true, subtree: true });
    form.addEventListener("input", read);
    form.addEventListener("change", read);
    return () => {
      observer.disconnect();
      form.removeEventListener("input", read);
      form.removeEventListener("change", read);
    };
  }, [steps]);
  const shown = steps.filter((s) => present.includes(s.key));
  if (!shown.length)
    return <nav ref={ref} className="trn-steps is-empty" aria-hidden />;
  const done = shown.filter((s) => states[s.key] === "done").length;
  const required = shown.filter((s) => states[s.key] !== "optional").length;
  const go = (key: string) => {
    const box = ref.current?.parentElement?.querySelector<HTMLElement>(
      `form.lp-form [data-section="${key}"]`,
    );
    if (!box) return;
    box.scrollIntoView({ behavior: "smooth", block: "start" });
    box
      .querySelector<HTMLElement>("input, textarea, select")
      ?.focus({ preventScroll: true });
  };
  return (
    <nav ref={ref} className="trn-steps" aria-label="Etapas do registro">
      <p className="trn-steps-head">
        <strong>Etapas do registro</strong>
        <span>
          {done} de {required} obrigatórias preenchidas
        </span>
      </p>
      <ol>
        {shown.map((s) => {
          const st = states[s.key] || "pending";
          return (
            <li key={s.key} className={`tone-${s.tone} is-${st}`}>
              <button type="button" onClick={() => go(s.key)}>
                <span className="trn-step-num" aria-hidden>
                  {st === "done" ? <Icon name="check" size={18} /> : s.number}
                </span>
                <span className="trn-step-text">
                  <span className="trn-step-title">{s.title}</span>
                  <span className="trn-step-state">
                    {st === "done"
                      ? "Preenchida"
                      : st === "optional"
                        ? "Opcional"
                        : "Falta preencher"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
