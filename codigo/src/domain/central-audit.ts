/**
 * VT-19 · D-04: eventos do Núcleo Singular (C-11) e dos pedidos da C-03 vindos
 * da auditoria central (D-PD-06; EN-32), apresentados dentro da D-04.
 *
 * A auditoria central é REFERENCIAL (CT v1.6, regras gerais; RFD-01.1): cada
 * evento guarda o ato, a entidade, a referência, a versão, a data e a autoria,
 * nunca o conteúdo C1, C2 ou C3. Por isso esta leitura não devolve texto,
 * foco, plano, barreira, decisão conjunta, comunicação à família nem o texto
 * das entradas do pedido: o conteúdo continua nas telas de origem (C-11 e
 * C-03), conforme a competência.
 *
 * No protótipo não há servidor: os eventos são projetados, só para leitura,
 * dos registros já gravados na sessão (versões de `professor.singular` e
 * entradas de `supports[].log`), no mesmo formato referencial da tabela
 * `auditoria` do servidor (operação, entidade, referência, versões, data e
 * autor). Nada aqui grava, corrige ou apaga. Autoria ausente fica vazia (a
 * tela mostra "Autoria não informada"; AUD-22): nada é presumido.
 */
import { personById } from "../data/catalog.ts";
import { actOf } from "./act-nature.ts";
import type { PortalState } from "./models.ts";
import { obj, str, versions, type RecordData } from "./records.ts";

export type CentralAuditArea = "singular" | "pedido";
export interface CentralAuditEvent {
  id: string;
  area: CentralAuditArea;
  /** Ato registrado (rótulo de apresentação, sem conteúdo). */
  operation: string;
  /** Entidade auditada (EN-21 acompanhamento Singular; EN-16 pedido). */
  entity: string;
  /** Identificador da entidade (Jornada no Singular; pedido na C-03). */
  entityId: string;
  /** Jornada de referência (identificador explícito). */
  person: string;
  /** Referência legível: Jornada e, no pedido, o assunto registrado. */
  reference: string;
  at: string;
  author: string;
  /** Versão do acompanhamento Singular; 0 nas entradas do pedido. */
  version: number;
  /** Entrada restrita à Coordenação (C1): só a existência é referida. */
  restricted: boolean;
  screen: "C-11" | "C-03";
  params: Record<string, string>;
}

const journey = (pid: string) => {
  const p = personById(pid);
  return p ? p.name + " · " + p.instrument : "Jornada " + pid;
};

/** Ato de uma versão do acompanhamento Singular, pela cadeia gravada. */
function singularOperation(v: RecordData, previous: RecordData): string {
  if (str(v.decision)) return "Singular · " + str(v.decision);
  if (v.active === false) return "Singular · encerramento do acompanhamento";
  if (!Object.keys(previous).length)
    return "Singular · abertura do acompanhamento";
  return previous.active === false
    ? "Singular · reabertura do acompanhamento"
    : "Singular · atualização do plano";
}

/** Eventos referenciais do Singular e da C-03, do mais recente ao mais antigo. */
export function centralAuditEvents(state: PortalState): CentralAuditEvent[] {
  const out: CentralAuditEvent[] = [];
  for (const [pid, value] of Object.entries(state.professor.singular || {})) {
    const chain = versions(value);
    chain.forEach((v, i) => {
      const version = Number(v.version || chain.length - i);
      out.push({
        id: "singular:" + pid + ":" + version,
        area: "singular",
        operation: singularOperation(v, obj(chain[i + 1])),
        entity: "Acompanhamento Singular",
        entityId: pid,
        person: pid,
        reference: journey(pid),
        at: str(v.at) || str(v.date),
        author: str(v.author),
        version,
        restricted: false,
        screen: "C-11",
        params: { j: pid },
      });
    });
  }
  for (const s of state.supports || []) {
    (s.log || []).forEach((l, i) => {
      out.push({
        id: "pedido:" + s.id + ":" + (l.id || i),
        area: "pedido",
        operation: l.internal
          ? "Registro interno da Coordenação"
          : actOf(s, l).act,
        entity: "Pedido de apoio",
        entityId: s.id,
        person: s.person,
        reference: journey(s.person) + " · " + s.kind,
        at: str(l.at),
        author: str(l.author),
        version: 0,
        restricted: !!l.internal,
        screen: "C-03",
        params: { j: s.person, s: s.id },
      });
    });
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
