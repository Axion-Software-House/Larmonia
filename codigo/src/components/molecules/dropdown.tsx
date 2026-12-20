"use client";
/**
 * Menu suspenso do Design System (substitui o select nativo nas telas do
 * novo padrão). Botão com o rótulo e o valor escolhido; ao abrir, um cartão
 * com as opções (contagem opcional) e a marcada com ✓.
 *
 * Acessibilidade: botão com `aria-haspopup="listbox"` e `aria-expanded`;
 * lista com `role="listbox"` e opções `role="option"`/`aria-selected`.
 * Teclado: setas para navegar, Enter ou Espaço para escolher, Esc para
 * fechar (o foco volta ao botão), Home/End para a primeira e a última.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "@/components/atoms/icon";

export interface DropdownOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function Dropdown<T extends string>({
  label,
  icon,
  options,
  value,
  onChange,
  allValue,
  keepMounted = false,
}: {
  label: string;
  icon?: string;
  options: DropdownOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Valor que significa "sem filtro" (o botão fica neutro). */
  allValue?: T;
  /**
   * Mantém a lista na página, escondida (`hidden`) enquanto fechada: as
   * opções com contagem continuam no HTML (ex.: recortes da D-02 e D-03).
   */
  keepMounted?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value) ?? options[0];
  const active = allValue !== undefined && value !== allValue;

  useEffect(() => {
    if (!open) return;
    const fora = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [open]);
  useEffect(() => {
    if (open)
      box.current
        ?.querySelectorAll<HTMLElement>("[role=option]")
        [focus]?.focus({ preventScroll: true });
  }, [open, focus]);

  const abrir = () => {
    setFocus(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const escolher = (v: T) => {
    onChange(v);
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };
  const teclado = (e: KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        abrir();
      }
      return;
    }
    const ultimo = options.length - 1;
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      button.current?.focus({ preventScroll: true });
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setFocus((f) => Math.min(ultimo, f + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setFocus((f) => Math.max(0, f - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setFocus(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setFocus(ultimo);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div className={`ds-dropdown ${active ? "is-active" : ""}`} ref={box} onKeyDown={teclado}>
      <button
        ref={button}
        type="button"
        className="ds-dropdown-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : abrir())}
      >
        {icon && <Icon name={icon} size={18} />}
        <span className="ds-dropdown-label">{label}:</span>
        <span className="ds-dropdown-value">{current?.label}</span>
        <Icon name="expand_more" size={18} className="ds-dropdown-caret" />
      </button>
      {(open || keepMounted) && (
        <ul
          id={listId}
          className="ds-dropdown-list"
          role="listbox"
          aria-label={label}
          hidden={!open}
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                role="option"
                aria-selected={selected}
                tabIndex={i === focus ? 0 : -1}
                className="ds-dropdown-option"
                onClick={() => escolher(o.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    escolher(o.value);
                  }
                }}
              >
                <Icon name="check" size={18} className="ds-dropdown-check" />
                <span>{o.label}</span>
                {o.count !== undefined && <span className="ds-dropdown-count">{o.count}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
