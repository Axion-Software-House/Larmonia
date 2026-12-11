"use client";
/**
 * Controles das decisões recentes nas telas D (VIS v1.6: VT-16 e VT-19):
 *
 * - VT-19 · D-04: eventos do Singular e da C-03 vindos da auditoria central
 *   (`CentralAuditBlock`; D-PD-06; EN-32), só referências, sem conteúdo;
 * - VC-15 · D-02: "Identificar a diretora responsável: Sim / Não"
 *   (`IdentifyChoice`; GOV-06).
 *
 * Os antigos blocos demonstrativos de impedimento e ocorrências foram
 * substituídos pelas versões ligadas ao servidor em `direcao-servidor.tsx`.
 */
import { useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";
import {
  byDay,
  screenName,
  SectionHead,
  timeLabel,
} from "./direction-light";
import {
  centralAuditEvents,
  type CentralAuditArea,
  type CentralAuditEvent,
} from "@/domain/central-audit";
import {
  DIRECTION_SIGNATURE,
  IDENTIFY_DEFAULT,
  IDENTIFY_LABEL,
  IDENTIFY_OPTIONS,
  signatureFor,
} from "@/domain/direction-signature";

const NO_AUTHOR = "Autoria não informada";

/* ------------------------------------------------------------------ */
/* VT-19 · D-04                                                         */
/* ------------------------------------------------------------------ */

const AREAS: ["" | CentralAuditArea, string][] = [
  ["", "Todas as origens"],
  ["singular", screenName("C-11")],
  ["pedido", screenName("C-03")],
];

export function CentralAuditBlock({ events }: { events?: CentralAuditEvent[] } = {}) {
  const { state } = usePortal();
  // F2: a D-04 passa os eventos da auditoria central do servidor.
  const all = events ?? centralAuditEvents(state);
  const [area, setArea] = useState<"" | CentralAuditArea>("");
  const rows = all.filter((e) => !area || e.area === area);
  return (
    <section
      className="dv-board au-board tone-yellow dc-central"
      aria-labelledby="dc-central-title"
      data-block="auditoria-central"
    >
      <div className="dv-board-head au-head">
        <div className="au-head-row">
          <SectionHead
            id="dc-central-title"
            icon="hub"
            tone="yellow"
            title={`Eventos do ${screenName("C-11")} e do ${screenName("C-03")}`}
            count={all.length}
            countLabel={all.length === 1 ? "evento" : "eventos"}
          />
          <Dropdown
            label="Origem"
            icon="filter_list"
            value={area}
            allValue=""
            onChange={(k) => setArea(k as "" | CentralAuditArea)}
            options={AREAS.map(([k, label]) => ({
              value: k,
              label: `${label} (${all.filter((e) => !k || e.area === k).length})`,
            }))}
          />
        </div>
        {/* EN-32: só a referência; o conteúdo fica na tela de origem. */}
        <p className="au-count">
          Referências da auditoria central: ato, data, autoria e origem, sem o
          conteúdo.
        </p>
      </div>
      {rows.length ? (
        <div className="au-list au-list--flat">
          {byDay(rows, (e) => e.at).map((g) => (
            <div className="au-day" key={g.day}>
              <h3 className="au-day-title">{g.day}</h3>
              <ul className="au-rows">
                {g.rows.map((e) => (
                  <li
                    key={e.id}
                    className="au-row au-event"
                    data-kind={e.area}
                    data-central={e.id}
                  >
                    <span className="au-dot" aria-hidden />
                    <span className="au-row-main">
                      <strong>
                        {e.operation}
                        {e.restricted && (
                          <span className="au-restricted">
                            <Icon name="lock" size={12} />
                            <span aria-hidden>Só referência</span>
                            <span className="visually-hidden">
                              Restrito à Coordenação: só a referência aparece
                              aqui.
                            </span>
                          </span>
                        )}
                      </strong>
                      <span className="au-row-sub">
                        {e.entity}
                        {e.version ? " · versão " + e.version : ""} ·{" "}
                        {e.reference} · {e.author || NO_AUTHOR}
                      </span>
                    </span>
                    <span className="au-row-time">{timeLabel(e.at)}</span>
                    <PortalLink
                      screen={e.screen}
                      params={e.params}
                      className="au-open"
                    >
                      <span className="visually-hidden">
                        Consultar na tela de origem ({e.screen})
                      </span>
                      <span aria-hidden>{screenName(e.screen)}</span>
                      <Icon name="chevron_right" size={16} />
                    </PortalLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <div className="dg-empty au-empty" role="status">
          <strong>Nenhum evento do Singular ou da C-03 nesta seleção</strong>
          <p>Os eventos aparecem quando a C-11 ou a C-03 registram atos.</p>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* VC-15 · D-02 (GOV-06)                                                */
/* ------------------------------------------------------------------ */

export const IDENTIFY = "__identificar";

/** "Identificar a diretora responsável: Sim / Não" (padrão Não). */
export function IdentifyChoice({
  name,
  value,
  author,
  onChange,
}: {
  name: string;
  value: string;
  author: string;
  onChange: (v: string) => void;
}) {
  const current = value || IDENTIFY_DEFAULT;
  return (
    <fieldset className="op-purpose dc-identify">
      <legend className="op-purpose-legend">{IDENTIFY_LABEL}</legend>
      <div className="op-purpose-options">
        {IDENTIFY_OPTIONS.map((o) => (
          <label key={o} className="op-purpose-option">
            <input
              type="radio"
              name={name}
              value={o}
              checked={current === o}
              onChange={() => onChange(o)}
            />
            <span>
              <strong>{o}</strong>
              <small>
                {o === "Não"
                  ? "Assinatura: " + DIRECTION_SIGNATURE + " (padrão)."
                  : "Assinatura com o nome: " + author + "."}
              </small>
            </span>
          </label>
        ))}
      </div>
      <p className="op-after">
        Assinatura exibida ao professor e à Coordenação:{" "}
        <strong>{signatureFor(current, author)}</strong>. A autoria interna
        continua registrada para a Direção.
      </p>
    </fieldset>
  );
}
