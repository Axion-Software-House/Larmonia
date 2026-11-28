"use client";
/**
 * B2.4 · Orientação respondida pelo retorno do professor (DEC-02, DV-03).
 * Reutiliza a composição da escolha de finalidade (VIS-03).
 *
 * - Uma orientação pendente: identificada automaticamente, sem escolha.
 * - Duas ou mais: escolha obrigatória, sem pré-seleção; cada opção traz a
 *   origem registrada, a data, a síntese e a situação.
 */
import type { LogEntry } from "@/domain/models";
import { dayLabel, orientationTitle, synopsis } from "@/domain/orientation";
import { isComplementRequest, originName } from "@/domain/support";
import { Icon } from "@/components/atoms/icon";

export const REPLY_CHOICE = "Escolha a orientação que você está respondendo.";

export function ReplyTarget({
  name,
  pending,
  value,
  onChange,
}: {
  name: string;
  /**
   * Solicitações que aguardam resposta, em ordem cronológica: orientações
   * (B2.4) e, desde o B2.5.1 (DB25-01), pedidos de complemento.
   */
  pending: LogEntry[];
  value: string;
  onChange: (id: string) => void;
}) {
  if (!pending.length) return null;
  // DB25-01: com pedido de complemento, a escolha fala em "solicitação".
  const mixed = pending.some(isComplementRequest);
  if (pending.length === 1 && isComplementRequest(pending[0])) {
    const l = pending[0];
    return (
      <div className="op-target-one" role="note">
        <Icon name="add_comment" size={18} />
        <p>
          Você está enviando o complemento solicitado em{" "}
          <strong>{dayLabel(l.at)}</strong>.<small>{synopsis(l.text)}</small>
        </p>
      </div>
    );
  }
  if (pending.length === 1) {
    const l = pending[0];
    return (
      <div className="op-target-one" role="note">
        <Icon name="reply" size={18} />
        <p>
          Você está respondendo à orientação de{" "}
          <strong>{dayLabel(l.at)}</strong>
          {originName(l) ? (
            <>
              , emitida pela <strong>{originName(l)}</strong>
            </>
          ) : null}
          .<small>{synopsis(l.text)}</small>
        </p>
      </div>
    );
  }
  const helpId = name + "-help";
  return (
    <fieldset className="op-purpose op-target" aria-describedby={helpId}>
      <legend className="op-purpose-legend op-target-legend">
        {mixed
          ? "Qual solicitação você deseja atender?"
          : "Qual orientação você deseja responder?"}
      </legend>
      <div className="op-purpose-options">
        {pending.map((l) => (
          <label key={l.id} className="op-purpose-option">
            <input
              type="radio"
              name={name}
              value={l.id}
              required
              checked={value === l.id}
              onChange={() => onChange(l.id as string)}
            />
            <span>
              <strong>
                {isComplementRequest(l)
                  ? "Pedido de complemento"
                  : orientationTitle(l)}{" "}
                · {dayLabel(l.at)}
              </strong>
              <small>{synopsis(l.text)}</small>
              <small className="op-target-state">
                {isComplementRequest(l)
                  ? "Complemento pendente"
                  : "Aguardando sua resposta"}
              </small>
            </span>
          </label>
        ))}
      </div>
      <small className="op-purpose-help" id={helpId}>
        {mixed
          ? "Cada solicitação recebe a sua própria resposta. Atender a uma não encerra as outras."
          : "Cada orientação recebe a sua própria resposta. Responder a uma não encerra as outras."}
      </small>
    </fieldset>
  );
}
