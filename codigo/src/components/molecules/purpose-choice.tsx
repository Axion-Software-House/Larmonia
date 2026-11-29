"use client";
/**
 * B2.3 · Escolha da finalidade da orientação (VIS-03, DV-01, DV-02, DV-07).
 * Duas opções visíveis, sem pré-seleção. Em pedido encerrado, "Requer
 * resposta" fica indisponível, com os caminhos da DI-04.
 */
import type { Purpose } from "@/domain/support";
import { Icon } from "@/components/atoms/icon";

export const PURPOSE_REQUIRED = "Escolha a finalidade da orientação.";

const OPTIONS: [Purpose, string, string][] = [
  ["reply", "Requer resposta", "O professor envia uma devolutiva a esta orientação."],
  ["info", "Informativa", "Para conhecimento. Sem resposta e sem mudar a situação do pedido."],
];

export function PurposeChoice({
  name,
  value,
  onChange,
  closedRequest = false,
  legendClassName = "",
  help,
  after,
}: {
  name: string;
  value: string;
  onChange: (p: Purpose) => void;
  /** Pedido encerrado: só a informativa (DV-07). */
  closedRequest?: boolean;
  legendClassName?: string;
  help?: string;
  /** Linha "Situação após registro" (DV-08), calculada pela tela. */
  after?: React.ReactNode;
}) {
  const helpId = name + "-help";
  return (
    <fieldset
      className="op-purpose"
      aria-describedby={help || closedRequest ? helpId : undefined}
    >
      <legend className={"op-purpose-legend " + legendClassName}>
        Finalidade da orientação
      </legend>
      <div className="op-purpose-options">
        {OPTIONS.map(([v, label, desc]) => {
          const disabled = closedRequest && v === "reply";
          return (
            <label
              key={v}
              className={"op-purpose-option" + (disabled ? " is-disabled" : "")}
            >
              <input
                type="radio"
                name={name}
                value={v}
                required
                disabled={disabled}
                checked={value === v}
                onChange={() => onChange(v)}
              />
              <span>
                <strong>{label}</strong>
                <small>{desc}</small>
              </span>
            </label>
          );
        })}
      </div>
      {closedRequest ? (
        <div className="op-purpose-note" role="note" id={helpId}>
          <Icon name="info" size={20} />
          <p>
            <strong>Pedido encerrado</strong>
            Uma orientação informativa pode ser registrada: o pedido continua
            encerrado e a orientação fica para consulta do professor. Uma
            orientação que requer resposta não é registrada em pedido
            encerrado. Caminhos previstos: reabrir o pedido na C-03 ou solicitar
            uma providência à Coordenação, que gera novo encaminhamento
            institucional.
          </p>
        </div>
      ) : (
        help && (
          <small className="op-purpose-help" id={helpId}>
            {help}
          </small>
        )
      )}
      {after}
    </fieldset>
  );
}
