"use client";
/**
 * B2.6.1 · DB26-01 · Avaliação das solicitações anteriores na reabertura
 * (C-03), conforme a proposta visual aprovada (DB26-01-b).
 *
 * - Um grupo (`fieldset` + `legend`) por solicitação sem resposta: tipo,
 *   origem registrada, data original e síntese do conteúdo.
 * - Escolha "Mantida" ou "Sem efeito", sem pré-seleção.
 * - Linha do próximo passo calculada ao vivo pelas escolhas.
 * Reutiliza a composição da escolha de finalidade (VIS-03).
 */
import type { LogEntry } from "@/domain/models";
import { dayLabel, orientationTitle, synopsis } from "@/domain/orientation";
import {
  isComplementRequest,
  originName,
  type PertinenceResult,
} from "@/domain/support";
import { Icon } from "@/components/atoms/icon";

export const pertinenceTitle = (l: LogEntry) =>
  isComplementRequest(l) ? "Pedido de complemento" : orientationTitle(l);

/** Tipo, data original, origem registrada e autoria (sem presumir nada). */
export const pertinenceLegend = (l: LogEntry) => {
  const origin = originName(l);
  const parts = [pertinenceTitle(l), dayLabel(l.at)];
  if (isComplementRequest(l) && origin) parts.push("Origem: " + origin);
  if (l.author && l.author !== origin) parts.push(l.author);
  return parts.join(" · ");
};
/** Próximo passo pelas escolhas; "" enquanto houver solicitação sem escolha. */
export function pertinenceNext(
  pending: LogEntry[],
  value: Record<string, string>,
): string {
  if (!pending.every((l) => value[l.id as string])) return "";
  const kept = pending.filter(
    (l) => value[l.id as string] === "mantida",
  ).length;
  return kept
    ? `com o professor (${kept} ${kept === 1 ? "solicitação mantida" : "solicitações mantidas"})`
    : "com a Coordenação (nenhuma solicitação mantida)";
}

export function PertinenceChoice({
  name,
  pending,
  value,
  onChange,
  error,
  onInvalid,
}: {
  name: string;
  /** Solicitações candidatas (`reopenCandidates`), na ordem do histórico. */
  pending: LogEntry[];
  value: Record<string, string>;
  onChange: (id: string, result: PertinenceResult) => void;
  /** Mensagem de validação, quando a avaliação está incompleta. */
  error?: string;
  /** Validação nativa do formulário: escolha ausente (sem pré-seleção). */
  onInvalid?: () => void;
}) {
  if (!pending.length) return null;
  const n = pending.length;
  const helpId = name + "-help";
  const next = pertinenceNext(pending, value);
  return (
    <div
      className="ls-field op-pertinence"
      role="group"
      aria-labelledby={name + "-title"}
    >
      <p className="ls-field-label" id={name + "-title"}>
        Solicitações anteriores sem resposta
      </p>
      <small id={helpId}>
        Este pedido foi encerrado com{" "}
        {n === 1 ? "1 solicitação" : n + " solicitações"} sem resposta. Para
        cada uma, indique se continua valendo depois da reabertura. Nenhuma
        opção vem marcada.
      </small>
      {pending.map((l) => {
        const c = isComplementRequest(l);
        const id = l.id as string;
        return (
          <fieldset
            key={id}
            className="op-purpose op-pertinence-item"
            aria-describedby={helpId}
          >
            <legend className="op-purpose-legend op-pertinence-legend">
              {pertinenceLegend(l)}
            </legend>
            <p className="op-pertinence-syn">{synopsis(l.text)}</p>
            <div className="op-purpose-options">
              {(
                [
                  [
                    "mantida",
                    "Mantida",
                    c
                      ? "Continua aguardando o envio do professor."
                      : "Continua aguardando a resposta do professor.",
                  ],
                  [
                    "sem-efeito",
                    "Sem efeito",
                    c
                      ? "Fica no histórico e não exige mais envio."
                      : "Fica no histórico e não exige mais resposta.",
                  ],
                ] as const
              ).map(([v, label, desc]) => (
                <label key={v} className="op-purpose-option">
                  <input
                    type="radio"
                    name={name + "-" + id}
                    value={v}
                    required
                    checked={value[id] === v}
                    onChange={() => onChange(id, v)}
                    onInvalid={onInvalid}
                  />
                  <span>
                    <strong>{label}</strong>
                    <small>{desc}</small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      })}
      {error && (
        <p className="error op-pertinence-error" role="alert">
          {error}
        </p>
      )}
      <p className="op-pertinence-next" aria-live="polite">
        <Icon name="flag" size={18} />
        <span>
          {next ? (
            <>
              <strong>
                Próximo passo após a reabertura: {next.split(" (")[0]}
              </strong>{" "}
              ({next.split(" (")[1]}.
            </>
          ) : (
            "Defina cada solicitação para ver o próximo passo."
          )}
        </span>
      </p>
    </div>
  );
}
