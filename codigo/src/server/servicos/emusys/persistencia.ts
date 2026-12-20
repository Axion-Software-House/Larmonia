/**
 * INT-01 · Persistência do conector no PostgreSQL.
 *
 * - `registroEventosPostgres`: registro técnico dos webhooks (chave,
 *   situação, efeito minimizado), sem payload e sem credencial;
 * - `aplicarEfeitoWebhook`: o webhook é gatilho, não verdade. Marca a
 *   matrícula (pelo id do Emusys) para releitura; o único dado gravado direto
 *   é a data efetiva de encerramento, que só existe no webhook de
 *   finalização. O webhook não traz o id da pessoa: a ligação com o vínculo
 *   vem da releitura. Titularidade nunca muda aqui;
 * - `registrarDivergencia`: indício para a C-10, idempotente pela chave;
 * - `leituraPortalPostgres`: o que a conciliação lê do Portal (só leitura).
 */
import { createHash } from "node:crypto";
import type pg from "pg";
import { transacao, type Executor } from "../../db/conexao.ts";
import type {
  AlertaClassificacao,
  Modalidade,
  MotivoPendencia,
} from "../../../domain/classificacao-curricular.ts";
import type { Divergencia, LeituraPortal } from "./reconciliacao.ts";
import type { IdPessoaEmusys } from "./tipos.ts";
import type {
  EfeitoWebhook,
  RegistroEvento,
  RegistroEventos,
} from "./webhooks.ts";

export function registroEventosPostgres(db: pg.Pool): RegistroEventos {
  return {
    async obter(chave) {
      const r = await db.query<{
        chave: string;
        tipo: RegistroEvento["tipo"];
        situacao: RegistroEvento["situacao"];
        recebido_em: Date;
        tentativas: number;
        efeito: EfeitoWebhook | null;
        codigo_falha: string | null;
      }>(
        `SELECT chave, tipo, situacao, recebido_em, tentativas, efeito, codigo_falha
           FROM evento_integracao WHERE chave = $1`,
        [chave],
      );
      const e = r.rows[0];
      return (
        e && {
          chave: e.chave,
          tipo: e.tipo,
          situacao: e.situacao,
          recebidoEm: e.recebido_em.toISOString(),
          tentativas: e.tentativas,
          efeito: e.efeito,
          codigoFalha: e.codigo_falha,
        }
      );
    },
    async salvar(r) {
      await db.query(
        `INSERT INTO evento_integracao (chave, tipo, situacao, recebido_em, tentativas, efeito, codigo_falha)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (chave) DO UPDATE SET situacao = EXCLUDED.situacao,
           tentativas = EXCLUDED.tentativas, efeito = EXCLUDED.efeito,
           codigo_falha = EXCLUDED.codigo_falha`,
        [
          r.chave,
          r.tipo,
          r.situacao,
          r.recebidoEm,
          r.tentativas,
          r.efeito ? JSON.stringify(r.efeito) : null,
          r.codigoFalha,
        ],
      );
    },
  };
}

export type DivergenciaRegistro =
  | Divergencia
  | {
      tipo: "evento_sem_vinculo";
      idPessoa: IdPessoaEmusys;
      idMatricula: string;
    }
  | {
      /** D-PD-25: matrícula não classificada na carga; análise da Coordenação. */
      tipo: "classificacao_curricular_pendente";
      idPessoa: IdPessoaEmusys;
      disciplinaId: string;
      motivo: MotivoPendencia;
    }
  | {
      /** D-PD-25: classificada pela etapa IM explícita, com idade a conferir. */
      tipo: "classificacao_curricular_alerta";
      idPessoa: IdPessoaEmusys;
      disciplinaId: string;
      jornadaId: string;
      alerta: AlertaClassificacao;
    };

/** Referências só por identificador; o rótulo da C-10 não é guardado. */
const referenciasDe = (d: DivergenciaRegistro) => {
  const { tipo: _tipo, ...resto } = d as Record<string, unknown>;
  delete resto.tipoC10;
  return resto;
};

const chaveDivergencia = (d: DivergenciaRegistro) => {
  const refs = referenciasDe(d);
  const canon = JSON.stringify(
    Object.keys(refs)
      .sort()
      .map((k) => [k, refs[k]]),
  );
  return createHash("sha256")
    .update(d.tipo + "\n" + canon)
    .digest("hex");
};

/** Registra (ou volta a detectar) a divergência. Não reabre a conferida. */
export async function registrarDivergencia(
  tx: Executor,
  d: DivergenciaRegistro,
) {
  await tx.query(
    `INSERT INTO divergencia_integracao (chave, tipo, referencias)
     VALUES ($1, $2, $3)
     ON CONFLICT (chave) DO UPDATE SET ultima_deteccao_em = now()`,
    [chaveDivergencia(d), d.tipo, JSON.stringify(referenciasDe(d))],
  );
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;

/** Aplica o efeito minimizado de um webhook, numa transação. Idempotente. */
export function aplicarEfeitoWebhook(db: pg.Pool) {
  return (efeito: EfeitoWebhook) =>
    transacao(db, async (tx) => {
      // `aula_cancelada` não marca matrícula: a releitura da agenda é feita depois da resposta.
      if (efeito.tipo === "conferir_aula") return;
      const dataEfetiva =
        efeito.tipo === "encerramento_administrativo" &&
        efeito.dataEfetivaUltimaAula &&
        DATA.test(efeito.dataEfetivaUltimaAula)
          ? efeito.dataEfetivaUltimaAula
          : null;
      await tx.query(
        `INSERT INTO matricula_emusys (id_matricula_emusys, data_efetiva_encerramento, releitura_pendente)
         VALUES ($1, $2::date, true)
         ON CONFLICT (id_matricula_emusys) DO UPDATE SET releitura_pendente = true,
           data_efetiva_encerramento = COALESCE($2::date, matricula_emusys.data_efetiva_encerramento),
           atualizado_em = now()`,
        [efeito.idMatricula, dataEfetiva],
      );
    });
}

/** Releitura pedida por webhook e nenhuma execução nos últimos 10 minutos
 * (nem uma em andamento há menos de 15). */
export async function releituraDevida(db: Executor): Promise<boolean> {
  const r = await db.query(
    `SELECT 1 WHERE EXISTS (SELECT 1 FROM matricula_emusys WHERE releitura_pendente)
       AND NOT EXISTS (
         SELECT 1 FROM execucao_conector
          WHERE (situacao = 'em_reconciliacao' AND iniciada_em > now() - interval '15 minutes')
             OR (situacao = 'em_dia' AND concluida_em > now() - interval '10 minutes'))`,
  );
  return r.rows.length === 1;
}

/** Leituras do Portal para a conciliação. Data de referência: a do banco. */
export function leituraPortalPostgres(db: Executor): LeituraPortal {
  return {
    async vinculosPessoa() {
      const r = await db.query<{ id_externo: string }>(
        `SELECT id_externo FROM vinculo_integracao WHERE tipo = 'pessoa' AND situacao = 'ativo'`,
      );
      return r.rows.map((x) => x.id_externo);
    },
    async titularRegistrado(idPessoa, disciplinaId) {
      const j = await db.query<{ id: string }>(
        `SELECT j.id FROM jornada j
           JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
          WHERE v.id_externo = $1 AND j.disciplina_emusys_id = $2
          LIMIT 1`,
        [idPessoa, disciplinaId],
      );
      if (!j.rowCount) return undefined;
      const t = await db.query<{ id_externo: string | null }>(
        `SELECT vp.id_externo FROM periodo_titularidade p
           LEFT JOIN vinculo_integracao vp ON vp.profissional_id = p.profissional_id
          WHERE p.jornada_id = $1 AND p.tipo = 'titular' AND p.inicio <= larmonia_hoje()
            AND (p.fim IS NULL OR p.fim >= larmonia_hoje())
          LIMIT 1`,
        [j.rows[0].id],
      );
      return t.rows[0]?.id_externo ?? null;
    },
    async mapeamentoDisciplina(disciplinaId, tipo) {
      const r = await db.query<{ modalidade: Modalidade }>(
        `SELECT modalidade FROM mapeamento_disciplina
          WHERE disciplina_id = $1 AND (tipo = $2 OR tipo IS NULL) AND modalidade IS NOT NULL
            AND inicio <= larmonia_hoje() AND (fim IS NULL OR fim >= larmonia_hoje())
          ORDER BY tipo NULLS LAST LIMIT 1`,
        [disciplinaId, tipo],
      );
      return r.rows[0]?.modalidade ?? null;
    },
    async jornadaCurricular(idPessoa, disciplinaId) {
      const r = await db.query<{
        id: string;
        nucleo_id: string;
        etapa: string | null;
        decidida: boolean;
      }>(
        `SELECT j.id, j.nucleo_id, j.etapa,
                EXISTS (SELECT 1 FROM vigencia_curricular c
                         WHERE c.jornada_id = j.id AND c.tipo IN ('permanencia', 'transicao')
                           AND c.nucleo_origem = j.nucleo_id
                           AND c.etapa_origem IS NOT DISTINCT FROM j.etapa) AS decidida
           FROM jornada j
           JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
          WHERE v.id_externo = $1 AND j.disciplina_emusys_id = $2
          LIMIT 1`,
        [idPessoa, disciplinaId],
      );
      const j = r.rows[0];
      return j
        ? { jornadaId: j.id, nucleoId: j.nucleo_id, etapa: j.etapa, decisaoRegistrada: j.decidida }
        : undefined;
    },
  };
}
