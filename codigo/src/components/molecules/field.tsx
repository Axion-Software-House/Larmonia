"use client";
import {
  useEffect,
  useId,
  useState,
  useRef,
  type ChangeEvent,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { searchText } from "@/domain/collections";
import { Button } from "@/components/atoms/button";
type Common = { label: string; help?: string };
/**
 * Textos de apoio padrão (placeholder) quando a tela não informa um próprio:
 * todo campo de registro mostra o que se espera nele. Só orientam a escrita;
 * não criam regra nem valor (o campo continua vazio até ser preenchido).
 */
export const PLACEHOLDER = {
  text: "Digite aqui",
  textarea: "Escreva aqui com suas palavras…",
  select: "Selecione uma opção",
} as const;
export function Field({
  label,
  help,
  ...props
}: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        aria-describedby={help ? id + "-help" : undefined}
        placeholder={
          !props.type || props.type === "text" || props.type === "search"
            ? PLACEHOLDER.text
            : undefined
        }
        {...props}
      />
      {help && <small id={id + "-help"}>{help}</small>}
    </label>
  );
}
export function TextArea({
  label,
  help,
  ...props
}: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <textarea
        id={id}
        rows={4}
        aria-describedby={help ? id + "-help" : undefined}
        placeholder={PLACEHOLDER.textarea}
        {...props}
      />
      {help && <small id={id + "-help"}>{help}</small>}
    </label>
  );
}
export function Select({
  label,
  options,
  help,
  placeholder,
  ...props
}: Common &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: readonly string[];
    /** Texto da opção vazia (sem ele, PLACEHOLDER.select). */
    placeholder?: string;
  }) {
  const id = useId();
  const ref = useRef<HTMLSelectElement>(null);
  // Listas com a opção literal "Selecione": em campo obrigatório ela conta
  // como "ainda não escolhido", para o aviso de preenchimento (toast) sair
  // já na etapa, e não só ao salvar. A regra do domínio não muda.
  useEffect(() => {
    ref.current?.setCustomValidity(
      props.required && props.value === "Selecione"
        ? "Selecione uma opção."
        : "",
    );
  }, [props.required, props.value]);
  if (options.length > 15)
    return (
      <SearchSelect label={label} help={help} options={options} {...props} />
    );
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <select id={id} ref={ref} {...props}>
        {/* Vazio = ainda não escolhido: mostra o texto de apoio. */}
        {!options.includes("") && (
          <option value="" disabled hidden>
            {placeholder || PLACEHOLDER.select}
          </option>
        )}
        {options.map((o) => (
          <option key={o} value={o}>
            {o || placeholder || PLACEHOLDER.select}
          </option>
        ))}
      </select>
      {help && <small>{help}</small>}
    </label>
  );
}

function SearchSelect({
  label,
  help,
  options,
  value,
  onChange,
  disabled,
}: Common &
  SelectHTMLAttributes<HTMLSelectElement> & { options: readonly string[] }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const root = useRef<HTMLDetailsElement>(null);
  const rows = options.filter((o) => searchText(o).includes(searchText(query)));
  const pages = Math.max(1, Math.ceil(rows.length / 15));
  const shown = Math.min(page, pages);
  return (
    <div className="field">
      <span id={id}>{label}</span>
      <details
        ref={root}
        className="search-select"
        onToggle={(e) => {
          if (e.currentTarget.open)
            e.currentTarget.querySelector("input")?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && root.current) {
            root.current.open = false;
            root.current.querySelector("summary")?.focus();
          }
        }}
      >
        <summary
          aria-label={label + ": " + String(value || "Selecionar")}
          aria-disabled={disabled}
          onClick={(e) => {
            if (disabled) e.preventDefault();
          }}
        >
          {String(value || "Selecionar")}
        </summary>
        <input
          type="search"
          aria-label={"Buscar em " + label}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Digite parte do nome"
        />
        <div className="picker-options">
          {rows.slice((shown - 1) * 15, shown * 15).map((o) => (
            <Button
              key={o}
              aria-pressed={value === o}
              onClick={() => {
                onChange?.({
                  target: { value: o },
                  currentTarget: { value: o },
                } as ChangeEvent<HTMLSelectElement>);
                if (root.current) {
                  root.current.open = false;
                  root.current.querySelector("summary")?.focus();
                }
              }}
            >
              {o}
            </Button>
          ))}
        </div>
        <small role="status">
          {rows.length} opções · página {shown} de {pages}
        </small>
        {pages > 1 && (
          <div className="inline-actions">
            <Button disabled={shown === 1} onClick={() => setPage(shown - 1)}>
              Anterior
            </Button>
            <Button
              disabled={shown === pages}
              onClick={() => setPage(shown + 1)}
            >
              Próxima
            </Button>
          </div>
        )}
        {!rows.length && <p>Nenhum resultado.</p>}
      </details>
      {help && <small>{help}</small>}
    </div>
  );
}
