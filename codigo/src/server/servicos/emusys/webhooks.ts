/**
 * INT-01 · Recebimento de webhooks do Emusys (PROTÓTIPO).
 *
 * Regras (adendo técnico v1.6, seções 2 e 4; CT INT-01 §4, §6, §11, §12):
 * - webhook é **gatilho**; a consulta é a verdade de reconciliação;
 * - autenticidade: o fornecedor não informou assinatura (E-01). Não se presume
 *   mecanismo inexistente: usa-se URL secreta, comparada em tempo constante;
 * - idempotência pela chave do evento; repetição não tem efeito;
 * - fora de ordem: nenhum estado administrativo é sobrescrito pelo webhook,
 *   só sinalizado para releitura (exceto a data efetiva de encerramento, que
 *   só existe no webhook de finalização);
 * - `matricula_alterada` nunca muda titularidade nem dado pedagógico;
 * - o registro técnico guarda chave, tipo, situação e o efeito minimizado,
 *   **sem payload completo** e sem texto livre (observações são descartadas);
 * - falha no efeito: situação "falha_reprocessavel", reprocessável sem perda.
 *
 * Nomes de campos do corpo: CONFERIR na documentação de cada evento.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import { erro } from "../../erros.ts";
import type {
  Bruto,
  IdPessoaEmusys,
  MotivoInativa,
  SituacaoEvento,
  TipoWebhook,
} from "./tipos.ts";

export const TIPOS_WEBHOOK: readonly TipoWebhook[] = Object.freeze([
  "matricula_alterada",
  "matricula_finalizacao",
  "matricula_renovacao",
]);

/** O que o Portal faz com o evento. Nenhum efeito carrega titularidade. */
export type EfeitoWebhook =
  | { tipo: "conferir_matricula"; idPessoa: IdPessoaEmusys }
  | {
      tipo: "encerramento_administrativo";
      idPessoa: IdPessoaEmusys;
      /** Data efetiva: só deste webhook (nunca data_original_ultima_aula). */
      dataEfetivaUltimaAula: string | null;
      motivo: MotivoInativa | null;
    }
  | { tipo: "atualizar_contagem_contratos"; idPessoa: IdPessoaEmusys };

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

/** Porta de persistência do registro técnico (memória no protótipo). */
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

/** Chave de idempotência: hash do tipo e do corpo canônico. O corpo não é
 * guardado; só o hash. */
export const chaveEvento = (tipo: TipoWebhook, corpo: unknown) =>
  createHash("sha256")
    .update(tipo + "\n" + canonico(corpo))
    .digest("hex");

const obj = (v: unknown): Bruto =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Bruto) : {};
const idDe = (v: unknown) =>
  typeof v === "string" && v.trim()
    ? v.trim()
    : typeof v === "number" && Number.isFinite(v)
      ? String(v)
      : null;
const textoDe = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim() : null;

/** Extrai o efeito minimizado. CONFERIR os nomes dos campos. */
export function efeitoDe(tipo: TipoWebhook, corpo: unknown): EfeitoWebhook {
  const b = obj(corpo);
  const idPessoa =
    idDe(obj(b.aluno).id) ?? idDe(b.id_aluno) ?? idDe(b.pessoa_id);
  if (!idPessoa) throw erro("E-VAL", "Evento sem identificador da pessoa.");
  switch (tipo) {
    case "matricula_alterada":
      // A descrição textual é ignorada: não altera titularidade (INT-01 §11).
      return { tipo: "conferir_matricula", idPessoa };
    case "matricula_finalizacao": {
      const m = textoDe(b.motivo)
        ?.normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase();
      return {
        tipo: "encerramento_administrativo",
        idPessoa,
        dataEfetivaUltimaAula: textoDe(b.data_ultima_aula),
        motivo: m?.startsWith("interromp")
          ? "interrompida"
          : m?.startsWith("conclu")
            ? "concluida"
            : null,
      };
    }
    case "matricula_renovacao":
      return { tipo: "atualizar_contagem_contratos", idPessoa };
    default:
      throw erro("E-VAL", "Tipo de webhook não suportado.");
  }
}

export interface OpcoesWebhooks {
  registro: RegistroEventos;
  /** Aplica o efeito no Portal (marca para conferência, agenda releitura…). */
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
      if (!TIPOS_WEBHOOK.includes(tipo))
        throw erro("E-VAL", "Tipo de webhook não suportado.");
      const chave = chaveEvento(tipo, corpo);
      const existente = await op.registro.obter(chave);
      if (existente) return { ...existente, situacao: "duplicado" };
      const r: RegistroEvento = {
        chave,
        tipo,
        situacao: "recebido",
        recebidoEm: agora().toISOString(),
        tentativas: 0,
        efeito: efeitoDe(tipo, corpo),
        codigoFalha: null,
      };
      await op.registro.salvar(r);
      return executar(r);
    },
    /** Reprocessa um evento com falha, a partir do efeito minimizado. */
    async reprocessar(chave: string): Promise<RegistroEvento> {
      const r = await op.registro.obter(chave);
      if (!r) throw erro("E-VAL", "Evento não encontrado.");
      if (r.situacao !== "falha_reprocessavel") return r;
      return executar(r);
    },
  });
}
