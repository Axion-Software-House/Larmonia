"use client";
/**
 * Botão "Ajustes" e painel de filtros em listas (09/12/2026). Os filtros da
 * página ficam atrás de um botão ao lado da busca; aberto, o painel mostra
 * cada filtro como uma lista de opções, com a escolhida marcada. O painel
 * fica no HTML mesmo fechado (`hidden`), com as mesmas opções.
 *
 * `AdjustFilters` recebe os filtros que a página já tinha (`Dropdown` ou o
 * `Pill` da Coordenação) e lê deles rótulo, opções, valor e ação: a página
 * troca só o contêiner. Estilo em `src/styles/ds-adjust-filters.css`.
 */
import {
  Children,
  Fragment,
  isValidElement,
  useState,
  type ReactNode,
} from "react";
import { Icon } from "@/components/atoms/icon";

/** Um filtro do painel: título e a lista das opções. */
export type AdjustGroup = {
  key: string;
  title: string;
  icon: string;
  /** Opção "Todas"/"Todos" no topo da lista (vazia: sem ela). */
  all?: string;
  value: string;
  options: readonly string[];
  pick: (v: string) => void;
};

/** Botão "Ajustes", ao lado da busca: abre e fecha o painel. */
export function AdjustButton({
  open,
  controls,
  onToggle,
}: {
  open: boolean;
  controls: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="ct-adjust"
      aria-expanded={open}
      aria-controls={controls}
      title="Ajustes: filtros e ordem"
      onClick={onToggle}
    >
      <Icon name="tune" size={20} />
      <span className="visually-hidden">Ajustes</span>
    </button>
  );
}

/** Painel: cada filtro com a sua lista de opções. */
export function AdjustPanel({
  id,
  open,
  groups,
}: {
  id: string;
  open: boolean;
  groups: readonly AdjustGroup[];
}) {
  return (
    <div className="ct-adjust-panel" id={id} hidden={!open}>
      {groups.map((g) => (
        <fieldset key={g.key} className="ct-adjust-group">
          <legend>
            <Icon name={g.icon} size={16} />
            {g.title}
          </legend>
          <ul>
            {[...(g.all ? [g.all] : []), ...g.options].map((o) => (
              <li key={o}>
                <button
                  type="button"
                  aria-pressed={g.value === o}
                  onClick={() => g.pick(o)}
                >
                  <span>{o}</span>
                  {g.value === o && <Icon name="check" size={18} />}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
      ))}
    </div>
  );
}

/** Ícone de cada filtro no painel, pelo rótulo (só aparência). */
const ICONS: [RegExp, string][] = [
  [/núcleo|etapa/i, "school"],
  [/modalidade|instrumento/i, "music_note"],
  [/professor/i, "person"],
  [/ordenar/i, "sort_by_alpha"],
  [/situa|estado|status|fase/i, "flag"],
  [/tipo|categoria|formato/i, "category"],
  [/ciclo|período|semestre|data|mês/i, "event"],
  [/prioridade/i, "priority_high"],
  [/papel|perfil/i, "badge"],
  [/nível|nivelamento/i, "stairs"],
];
const iconFor = (label: string, own?: string) =>
  ICONS.find(([re]) => re.test(label))?.[1] || own || "filter_list";

type Choice = string | { value: string; label: string; count?: number };
type FilterProps = {
  label: string;
  icon?: string;
  value: string;
  options: readonly Choice[];
  onChange: (v: string) => void;
};

/** Texto da opção na lista (a contagem, quando houver, entre parênteses). */
const textOf = (o: Choice) =>
  typeof o === "string"
    ? o
    : o.count === undefined
      ? o.label
      : `${o.label} (${o.count})`;

/**
 * Filtros dados como elementos (`Dropdown`, `Pill`, em fragmentos e
 * condicionais), na ordem, como grupos do painel.
 */
export function adjustGroups(children: ReactNode): AdjustGroup[] {
  const out: AdjustGroup[] = [];
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return;
    const p = c.props as Partial<FilterProps> & { children?: ReactNode };
    if (c.type === Fragment) {
      out.push(...adjustGroups(p.children));
      return;
    }
    if (!p.label || !p.options || !p.onChange) return;
    const opts = p.options;
    const onChange = p.onChange;
    const current = opts.find(
      (o) => (typeof o === "string" ? o : o.value) === p.value,
    );
    out.push({
      key: p.label,
      title: p.label,
      icon: iconFor(p.label, p.icon),
      value: current ? textOf(current) : String(p.value ?? ""),
      options: opts.map(textOf),
      pick: (text) => {
        const o = opts.find((x) => textOf(x) === text);
        if (o) onChange(typeof o === "string" ? o : o.value);
      },
    });
  });
  return out;
}

/**
 * Botão e painel juntos, no lugar dos filtros. O contêiner (com a busca)
 * leva `ct-adjust-host`: busca e botão na mesma linha, painel abaixo.
 */
export function AdjustFilters({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <AdjustButton
        open={open}
        controls={id}
        onToggle={() => setOpen((o) => !o)}
      />
      <AdjustPanel id={id} open={open} groups={adjustGroups(children)} />
    </>
  );
}
