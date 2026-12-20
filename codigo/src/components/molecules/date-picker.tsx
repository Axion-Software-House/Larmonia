"use client";
/**
 * Calendário do Design System (substitui o seletor de data nativo nas telas
 * do novo padrão). Botão com a data por extenso; ao abrir, um cartão com o
 * mês, os dias da semana e a grade de dias:
 * - o dia escolhido em azul da marca e o dia de referência com anel amarelo;
 * - um ponto nos dias que têm aulas (`marks`), com a quantidade na dica;
 * - dias indisponíveis (`isDisabled`, ex.: domingo na Agenda) apagados.
 *
 * Datas como texto AAAA-MM-DD e contas em UTC ao meio-dia: nada depende do
 * relógio do navegador (AUD-04/05). Teclado: setas mudam o dia, PageUp e
 * PageDown mudam o mês, Enter escolhe, Esc fecha e o foco volta ao botão.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/atoms/icon";
import { today } from "@/domain/records";

const WEEK = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const at = (d: string) => new Date(d + "T12:00:00Z");
const iso = (x: Date) => x.toISOString().slice(0, 10);
const addDays = (d: string, n: number) => {
  const x = at(d);
  x.setUTCDate(x.getUTCDate() + n);
  return iso(x);
};
const addMonths = (d: string, n: number) => {
  const x = at(d.slice(0, 8) + "01");
  x.setUTCMonth(x.getUTCMonth() + n);
  return iso(x);
};
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const monthTitle = (d: string) =>
  cap(at(d).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }));
const longDate = (d: string) =>
  cap(at(d).toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }));
const fullDate = (d: string) =>
  at(d).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** Dias da grade do mês (segunda a domingo, com dias vizinhos). */
function grid(month: string) {
  const first = month.slice(0, 8) + "01";
  const offset = (at(first).getUTCDay() + 6) % 7;
  const start = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function DatePicker({
  label,
  value,
  onChange,
  placeholder = "Selecionar data",
  clearable = false,
  reference,
  referenceLabel = "Dia da agenda",
  marks,
  isDisabled,
}: {
  label: string;
  value: string;
  onChange: (date: string) => void;
  /** Texto exibido quando `value` está vazio. */
  placeholder?: string;
  /** Exibe botão "Limpar" no rodapé do calendário quando há data escolhida. */
  clearable?: boolean;
  /** Dia de referência do Portal (anel amarelo e atalho no rodapé). */
  reference?: string;
  referenceLabel?: string;
  /** Quantidade de itens no dia (ponto na grade). */
  marks?: (date: string) => number;
  isDisabled?: (date: string) => boolean;
}) {
  const temData = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const inicial = temData
    ? value
    : reference && /^\d{4}-\d{2}-\d{2}$/.test(reference)
      ? reference
      : today;
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(inicial);
  const [focus, setFocus] = useState(inicial);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const fora = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [open]);
  useEffect(() => {
    if (open) box.current?.querySelector<HTMLElement>(`[data-date="${focus}"]`)?.focus({ preventScroll: true });
  }, [open, focus, month]);

  const abrir = () => {
    setMonth(inicial);
    setFocus(inicial);
    setOpen(true);
  };
  const fechar = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };
  const escolher = (d: string) => {
    if (isDisabled?.(d)) return;
    onChange(d);
    fechar();
  };
  const mover = (d: string) => {
    setFocus(d);
    if (d.slice(0, 7) !== month.slice(0, 7)) setMonth(d);
  };
  const teclado = (e: KeyboardEvent) => {
    const passos: Record<string, () => string> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      PageUp: () => addMonths(focus, -1).slice(0, 8) + focus.slice(8),
      PageDown: () => addMonths(focus, 1).slice(0, 8) + focus.slice(8),
    };
    if (passos[e.key]) {
      e.preventDefault();
      const next = passos[e.key]();
      // Dia 31 num mês de 30: o navegador ajusta; mantém um dia válido.
      mover(iso(at(next)));
    } else if (e.key === "Escape") {
      e.preventDefault();
      fechar();
    }
  };
  const days = grid(month);
  const current = month.slice(0, 7);

  return (
    <div className="ds-date" ref={box}>
      <button
        ref={button}
        type="button"
        className="ds-date-button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : abrir())}
      >
        <Icon name="calendar_month" size={18} />
        <span className="visually-hidden">{label}: </span>
        <span className="ds-date-value">{temData ? longDate(value) : placeholder}</span>
        <Icon name="expand_more" size={18} className="ds-date-caret" />
      </button>
      {open && (
        <div className="ds-date-panel" role="dialog" aria-modal="false" aria-labelledby={titleId} onKeyDown={teclado}>
          <div className="ds-date-head">
            <button type="button" aria-label="Mês anterior" onClick={() => setMonth(addMonths(month, -1))}>
              <Icon name="chevron_left" size={20} />
            </button>
            <strong id={titleId} aria-live="polite">
              {monthTitle(month)}
            </strong>
            <button type="button" aria-label="Próximo mês" onClick={() => setMonth(addMonths(month, 1))}>
              <Icon name="chevron_right" size={20} />
            </button>
          </div>
          <div className="ds-date-grid" role="grid" aria-labelledby={titleId}>
            {WEEK.map((w) => (
              <span key={w} className="ds-date-wd" role="columnheader" aria-label={w}>
                {w}
              </span>
            ))}
            {days.map((d) => {
              const disabled = !!isDisabled?.(d);
              const n = marks?.(d) ?? 0;
              const classes = [
                "ds-date-day",
                d.slice(0, 7) !== current ? "is-outside" : "",
                d === value ? "is-selected" : "",
                d === reference ? "is-reference" : "",
              ].join(" ");
              return (
                <button
                  key={d}
                  type="button"
                  role="gridcell"
                  data-date={d}
                  className={classes}
                  disabled={disabled}
                  tabIndex={d === focus ? 0 : -1}
                  aria-selected={d === value}
                  aria-label={`${fullDate(d)}${n ? `, ${n === 1 ? "1 aula" : `${n} aulas`}` : ""}${d === reference ? `, ${referenceLabel}` : ""}`}
                  title={n ? (n === 1 ? "1 aula" : `${n} aulas`) : undefined}
                  onClick={() => escolher(d)}
                  onFocus={() => setFocus(d)}
                >
                  {Number(d.slice(8))}
                  {n > 0 && <span className="ds-date-mark" aria-hidden />}
                </button>
              );
            })}
          </div>
          {(reference || (clearable && temData)) && (
            <div className="ds-date-foot">
              {reference && (
                <button type="button" className="ds-date-ref" onClick={() => escolher(reference)}>
                  <Icon name="today" size={16} />
                  Ir para o {referenceLabel.toLowerCase()}
                </button>
              )}
              {clearable && temData && (
                <button
                  type="button"
                  className="ds-date-ref"
                  onClick={() => {
                    onChange("");
                    fechar();
                  }}
                >
                  <Icon name="close" size={16} />
                  Limpar
                </button>
              )}
              {marks && (
                <span className="ds-date-legend">
                  <span className="ds-date-mark" aria-hidden /> Dias com aulas
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
