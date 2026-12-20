/**
 * INT-01 · Recebimento de webhooks do Emusys.
 *
 * Formato conferido na documentação pública 1.8.3 (02/12/2026): cada evento
 * chega por `POST` JSON com o envelope `{ evento, id, data_hora_criacao,
 * escola_id, escola_nome }` e blocos próprios (`matricula`, `finalizacao`,
 * `renovacao`, `trancamento`, `alteracao`, `exclusao`, `aviso_previo`). O
 * objeto `matricula` traz `matricula_id`, mas **não** traz o id da pessoa: a
 * ligação com a pessoa vem só da releitura (`GET /matriculas`, `aluno.id`).
 *
 * Regras (adendo técnico v1.6, seções 2 e 4; CT INT-01 §4, §6, §11, §12):
 * - webhook é **gatilho**; a consulta é a verdade de reconciliação;
 * - autenticidade: a documentação não oferece assinatura nem cabeçalho (E-01).
 *   Não se presume mecanismo inexistente: URL secreta comparada em tempo
 *   constante e, se configurado, conferência do `escola_id` (webhook-http.ts);
 * - idempotência pelo `id` do evento (único, segundo a documentação); sem
 *   ele, pelo hash do corpo canônico. Repetição não tem efeito;
 * - fora de ordem: nenhum estado administrativo é sobrescrito pelo webhook,
 *   só sinalizado para releitura (exceto a data efetiva de encerramento, que
 *   só existe no webhook de finalização);
 * - `matricula_alterada` nunca muda titularidade nem dado pedagógico: a
 *   descrição textual é descartada;
 * - o registro técnico guarda chave, tipo, situação e o efeito minimizado,
 *   **sem payload** e sem texto livre (observações, motivos e descrições);
 * - falha no efeito: situação "falha_reprocessavel", reprocessável sem perda.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { erro } from "../../erros.ts";
import { id, motivo, obj } from "./minimizacao.ts";
import type {
  Bruto,
  MotivoInativa,
  SituacaoEvento,
  TipoWebhook,
} from "./tipos.ts";

export const TIPOS_WEBHOOK: readonly TipoWebhook[] = Object.freeze([
  "matricula_nova",
  "matricula_alterada",
  "matricula_finalizacao",
  "matricula_renovacao",
  "matricula_trancamento",
  "matricula_excluida",
  "matricula_aviso_previo_adicionado",
  "matricula_aviso_previo_editado",
  "matricula_aviso_previo_removido",
]);

/** BC-D-04: evento de aula (não traz matrícula nem pessoa; só o id da aula). */
export const TIPOS_WEBHOOK_AULA: readonly TipoWebhook[] = Object.freeze(["aula_cancelada"]);

export const ehTipoWebhook = (t: unknown): t is TipoWebhook =>
  typeof t === "string" &&
  ((TIPOS_WEBHOOK as readonly string[]).includes(t) ||
    (TIPOS_WEBHOOK_AULA as readonly string[]).includes(t));

/** O que o Portal faz com o evento. Nenhum efeito carrega titularidade. */
export type EfeitoWebhook =
  | {
      tipo: "conferir_matricula";
      idMatricula: string;
      /** Evento que pediu a conferência. */
      sinal: TipoWebhook;
    }
  | {
      tipo: "encerramento_administrativo";
      idMatricula: string;
      /** Data efetiva: só deste webhook (nunca data_original_ultima_aula). */
      dataEfetivaUltimaAula: string | null;
      motivo: MotivoInativa | null;
    }
  | { tipo: "atualizar_contagem_contratos"; idMatricula: string }
  /** `aula_cancelada`: o Portal só relê a agenda da pessoa dessa aula. */
  | { tipo: "conferir_aula"; idAula: string };

export interface RegistroEvento {
  chave: string;
  tipo: TipoWebhook;
  situacao: SituacaoEvento;
  /** Data e hora do servidor (ISO). */
  recebidoEm: string;
  tentativas: number;
  efeito: EfeitoWebhook | null;
  /** Código técnico, sem conteúdo do evento nem mensagem do fornecedor. */
  codigoFalha: string | null;
}

/** Porta de persistência do registro técnico. */
export interface RegistroEventos {
  obter(chave: string): Promise<RegistroEvento | undefined>;
  salvar(r: RegistroEvento): Promise<void>;
}

export function registroEventosEmMemoria(): RegistroEventos & {
  todos(): RegistroEvento[];
} {
  const m = new Map<string, RegistroEvento>();
  return {
    async obter(chave) {
      const r = m.get(chave);
      return r && structuredClone(r);
    },
    async salvar(r) {
      m.set(r.chave, structuredClone(r));
    },
    todos: () => [...m.values()].map((r) => structuredClone(r)),
  };
}

const digest = (s: string) => createHash("sha256").update(s, "utf8").digest();

/** Compara a URL secreta recebida com a configurada, em tempo constante. */
export function origemAutentica(
  segredoRecebido: string | null | undefined,
  segredoConfigurado: string | null | undefined,
): boolean {
  if (!segredoConfigurado || !segredoRecebido) return false;
  return timingSafeEqual(digest(segredoRecebido), digest(segredoConfigurado));
}

/** JSON com chaves ordenadas, para a chave não depender da ordem dos campos. */
function canonico(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(canonico).join(",") + "]";
  if (v && typeof v === "object")
    return (
      "{" +
      Object.keys(v as Bruto)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canonico((v as Bruto)[k]))
        .join(",") +
      "}"
    );
  return JSON.stringify(v ?? null);
}

export interface Envelope {
  evento: string | null;
  idEvento: string | null;
  escolaId: string | null;
}

export function lerEnvelope(corpo: unknown): Envelope {
  const b = obj(corpo);
  return {
    evento: typeof b.evento === "string" ? b.evento.trim() : null,
    idEvento: id(b.id),
    escolaId: id(b.escola_id),
  };
}

/** Chave de idempotência: `id` do evento (com escola e tipo) ou, sem ele, o
 * hash do tipo e do corpo canônico. O corpo nunca é guardado. */
export function chaveEvento(tipo: TipoWebhook, corpo: unknown): string {
  const e = lerEnvelope(corpo);
  if (e.idEvento) return `emusys:${e.escolaId ?? "-"}:${tipo}:${e.idEvento}`;
  return (
    "emusys:hash:" +
    createHash("sha256")
      .update(tipo + "\n" + canonico(corpo))
      .digest("hex")
  );
}

/** Data da última aula do webhook de finalização: `AAAA-MM-DD` ou instante
 * Unix em segundos (a documentação mostra os dois formatos). */
export function dataDoWebhook(v: unknown): string | null {
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v.trim()))
    return v.trim().slice(0, 10);
  const n =
    typeof v === "number" ? v : typeof v === "string" ? Number(v.trim()) : NaN;
  if (Number.isInteger(n) && n > 0 && n < 1e11) {
    const d = new Date(n * 1000);
    return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
  }
  return null;
}

/** Extrai o efeito minimizado. Textos livres e dados pessoais ficam fora. */
export function efeitoDe(tipo: TipoWebhook, corpo: unknown): EfeitoWebhook {
  if (!ehTipoWebhook(tipo))
    throw erro("E-VAL", "Tipo de webhook não suportado.");
  const b = obj(corpo);
  const { evento } = lerEnvelope(corpo);
  // A URL é por evento; se o corpo disser outro, o evento é recusado.
  if (evento && evento !== tipo)
    throw erro("E-VAL", "Evento do corpo diferente do da URL.");
  if (tipo === "aula_cancelada") {
    const idAula = id(obj(b.aula).id);
    if (!idAula) throw erro("E-VAL", "Evento sem identificador da aula.");
    return { tipo: "conferir_aula", idAula };
  }
  const idMatricula = id(obj(b.matricula).matricula_id);
  if (!idMatricula)
    throw erro("E-VAL", "Evento sem identificador da matrícula.");
  switch (tipo) {
    case "matricula_finalizacao": {
      const f = obj(b.finalizacao);
      return {
        tipo: "encerramento_administrativo",
        idMatricula,
        dataEfetivaUltimaAula: dataDoWebhook(f.data_ultima_aula),
        motivo: motivo(f.motivo),
      };
    }
    case "matricula_renovacao":
      return { tipo: "atualizar_contagem_contratos", idMatricula };
    default:
      // matricula_alterada: a descrição textual é ignorada (INT-01 §11).
      return { tipo: "conferir_matricula", idMatricula, sinal: tipo };
  }
}

export interface OpcoesWebhooks {
  registro: RegistroEventos;
  /** Aplica o efeito no Portal (marca para conferência, pede releitura…).
   * Deve ser idempotente: um reprocessamento pode repetir o efeito. */
  aplicar: (efeito: EfeitoWebhook) => Promise<void>;
  /**
   * Data e hora do servidor, obrigatória e fornecida por quem chama (por
   * exemplo, `now()` do banco na transação). Sem relógio implícito no módulo
   * (verify_temporal, C1).
   */
  agora: () => Date;
}

export function criarReceptorWebhooks(op: OpcoesWebhooks) {
  if (typeof op?.agora !== "function")
    throw erro("E-TMP", "Receptor de webhooks sem relógio do servidor.");
  const agora = op.agora;

  async function executar(r: RegistroEvento): Promise<RegistroEvento> {
    r.tentativas += 1;
    try {
      await op.aplicar(structuredClone(r.efeito!));
      r.situacao = "processado";
      r.codigoFalha = null;
    } catch {
      r.situacao = "falha_reprocessavel";
      r.codigoFalha = "E-TMP";
    }
    await op.registro.salvar(r);
    return r;
  }

  return Object.freeze({
    /** Recebe um evento já autenticado (ver `origemAutentica`). */
    async receber(tipo: TipoWebhook, corpo: unknown): Promise<RegistroEvento> {
      const efeito = efeitoDe(tipo, corpo);
      const chave = chaveEvento(tipo, corpo);
      const existente = await op.registro.obter(chave);
      if (existente) return { ...existente, situacao: "duplicado" };
      const r: RegistroEvento = {
        chave,
        tipo,
        situacao: "recebido",
        recebidoEm: agora().toISOString(),
        tentativas: 0,
        efeito,
        codigoFalha: null,
      };
      await op.registro.salvar(r);
      return executar(r);
    },
    /** Reprocessa um evento com falha, a partir do efeito minimizado. */
    async reprocessar(chave: string): Promise<RegistroEvento> {
      const r = await op.registro.obter(chave);
      if (!r) throw erro("E-VAL", "Evento não encontrado.");
      if (r.situacao === "processado") return r;
      return executar(r);
    },
  });
}
