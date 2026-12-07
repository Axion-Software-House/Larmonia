/**
 * Grupo de escolha em botões (substitui o filtro em menu suspenso nas telas
 * do novo padrão): todas as opções à vista, a escolhida marcada por cor,
 * ícone e `aria-pressed` (o estado não depende só da cor).
 */
import { Icon } from "@/components/atoms/icon";

export interface Choice<T extends string> {
  value: T;
  label: string;
  icon?: string;
  count?: number;
}

export function ChoiceChips<T extends string>({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="ds-choices" role="group" aria-label={label}>
      <span className="ds-choices-label">{label}</span>
      <div className="ds-choices-list">
        {choices.map((c) => {
          const on = c.value === value;
          return (
            <button
              key={c.value}
              type="button"
              className="ds-choice"
              aria-pressed={on}
              onClick={() => onChange(c.value)}
            >
              <Icon name={on ? "check" : c.icon || "radio_button_unchecked"} size={16} />
              <span>{c.label}</span>
              {c.count !== undefined && <span className="ds-choice-count">{c.count}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
