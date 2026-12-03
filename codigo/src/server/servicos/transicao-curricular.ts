/**
 * D-PD-25 (adendo da Direção de 03/12/2026) · Permanência e transição
 * curricular da Jornada, decididas pela Coordenação.
 *
 * Regras:
 * - a idade é referência curricular, não gatilho: o Portal só sinaliza
 *   (`idade_referencia_atingida`, na reconciliação); a mudança exige esta
 *   decisão registrada;
 * - quem decide é a Coordenação com o núcleo da Jornada atribuído (atribuição
 *   vigente). Sem prazo automático e sem exigir conclusão mecânica de níveis;
 * - toda decisão registra Jornada, núcleo e etapa de origem e destino,
 *   fundamentação pedagógica, autoridade (decisor), data da decisão e início
 *   da vigência. A permanência pode registrar a continuidade esperada;
 * - a transição só passa a valer na data autorizada: com início futuro, fica
 *   registrada e é aplicada por `aplicarVigenciasDevidas` (execução agendada);
 * - nada cria outra Jornada, muda o professor titular, apaga registros ou
 *   altera níveis instrumentais: só o núcleo e a etapa da Jornada mudam, com a
 *   versão incrementada e o histórico em `vigencia_curricular`;
 * - a sincronização do Emusys nunca reescreve núcleo ou etapa.
 *
 * Transação com versão esperada, chave de operação e auditoria referencial
 * (sem a fundamentação, que é conteúdo), com data e hora do servidor.
 */
import type pg from "pg";
import {
  NUCLEO_KIDS,
} from "../../domain/classificacao-curricular.ts";
import {
  garantirSessaoApta,
  temCompetencia,
} from "../autorizacao/politica.ts";
import { transacao, type Executor } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import type { SessaoPortal } from "../identidade/sessao.ts";
import { jornadaNoEscopoDoCoordenador } from "./escopo-nucleos.ts";

const OPERACAO = "jornada.d-pd-25.decisao-curricular";
const OPERACAO_APLICACAO = "jornada.d-pd-25.vigencia-aplicada";
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const ETAPAS_KIDS = ["IM1", "IM2", "IM3"];

export interface PedidoDecisaoCurricular {
  jornadaId: string;
  /** Versão da Jornada exibida quando o formulário foi aberto. */
  versaoEsperada: number;
  chaveOperacao: string;
  decisao: "permanencia" | "transicao";
  /** Transição: núcleo e etapa de destino. */
  destino?: { nucleoId: string; etapa?: string | null };
  /** Fundamentação pedagógica (obrigatória). Não vai para a auditoria. */
  fundamentacao: string;
  /** Permanência: continuidade esperada (opcional). */
  continuidadeEsperada?: string;
  /** Transição: início da vigência (AAAA-MM-DD), hoje ou depois. */
  inicio?: string;
}

export interface ResultadoDecisaoCurricular {
  jornadaId: string;
  vigenciaId: string;
  versao: number;
  /** A decisão já vale na Jornada (permanência ou transição com início hoje). */
  aplicada: boolean;
  repetida: boolean;
}

/**
 * Porta autenticada: sessão apta (segundo fator) e Coordenação com o núcleo
 * da Jornada atribuído. O ator vem só da sessão.
 */
export async function registrarDecisaoCurricularAutorizada(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoDecisaoCurricular,
): Promise<ResultadoDecisaoCurricular> {
  garantirSessaoApta(sessao);
  if (
    !temCompetencia(sessao, "coordenacao") ||
    !(await jornadaNoEscopoDoCoordenador(db, sessao.profissionalId, p?.jornadaId))
  )
    throw erro("E-PERM", "Acesso não autorizado.");
  return registrarDecisaoCurricular(db, { profissionalId: sessao.profissionalId }, p);
}

export async function registrarDecisaoCurricular(
  db: pg.Pool,
  ator: { profissionalId: string },
  p: PedidoDecisaoCurricular,
): Promise<ResultadoDecisaoCurricular> {
  if (!p?.chaveOperacao?.trim()) throw erro("E-VAL", "Chave de operação ausente.");
  if (p.decisao !== "permanencia" && p.decisao !== "transicao")
    throw erro("E-VAL", "Informe se a decisão é permanência ou transição.");
  const fundamentacao = p.fundamentacao?.trim();
  if (!fundamentacao) throw erro("E-VAL", "Informe a fundamentação pedagógica.");
  return transacao(db, async (tx) => {
    const anterior = await tx.query<{
      operacao: string;
      ator_id: string;
      resultado: ResultadoDecisaoCurricular;
    }>(`SELECT operacao, ator_id, resultado FROM chave_operacao WHERE chave = $1`, [
      p.chaveOperacao,
    ]);
    if (anterior.rowCount) {
      const a = anterior.rows[0];
      if (a.operacao !== OPERACAO || a.ator_id !== ator.profissionalId)
        throw erro("E-DUP", "Chave de operação já usada em outra operação.");
      return { ...a.resultado, repetida: true };
    }
    const j = await tx.query<{ versao: number; nucleo_id: string; etapa: string | null }>(
      `SELECT versao, nucleo_id, etapa FROM jornada WHERE id = $1 FOR UPDATE`,
      [p.jornadaId],
    );
    if (!j.rowCount) throw erro("E-VAL", "Jornada não encontrada.");
    const { versao, nucleo_id: origem, etapa: etapaOrigem } = j.rows[0];
    if (versao !== p.versaoEsperada)
      throw erro(
        "E-VER",
        "A Jornada mudou depois da leitura. Reabra a tela para conferir a situação atual.",
      );
    const pendente = await tx.query(
      `SELECT 1 FROM vigencia_curricular
        WHERE jornada_id = $1 AND tipo = 'transicao' AND aplicada_em IS NULL`,
      [p.jornadaId],
    );
    if (pendente.rowCount)
      throw erro("E-VAL", "Já há uma transição autorizada aguardando o início da vigência.");
    const hoje = (await tx.query<{ d: string }>(`SELECT current_date::text AS d`)).rows[0].d;

    let destino = origem;
    let etapaDestino = etapaOrigem;
    let inicio = hoje;
    if (p.decisao === "transicao") {
      destino = p.destino?.nucleoId ?? "";
      etapaDestino = p.destino?.etapa?.trim() || null;
      const n = await tx.query(`SELECT 1 FROM nucleo_formacao WHERE id = $1`, [destino]);
      if (!n.rowCount) throw erro("E-VAL", "Núcleo de destino não encontrado.");
      if (destino === NUCLEO_KIDS && !ETAPAS_KIDS.includes(etapaDestino ?? ""))
        throw erro("E-VAL", "No KIDS, informe a etapa de destino (IM1, IM2 ou IM3).");
      if (destino === origem && etapaDestino === etapaOrigem)
        throw erro("E-VAL", "O destino é igual ao núcleo e à etapa atuais.");
      inicio = p.inicio ?? hoje;
      if (!DATA.test(inicio) || inicio < hoje)
        throw erro("E-VAL", "Informe o início da vigência (hoje ou data futura).");
    }
    const aplicarAgora = inicio <= hoje;
    const v = await tx.query<{ id: string }>(
      `INSERT INTO vigencia_curricular (jornada_id, tipo, nucleo_origem, etapa_origem, nucleo_id,
         etapa, fundamentacao, continuidade_esperada, decidido_por, decidido_em, inicio, aplicada_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::date, $11::date,
               CASE WHEN $12::boolean THEN now() END)
       RETURNING id`,
      [
        p.jornadaId,
        p.decisao,
        origem,
        etapaOrigem,
        destino,
        etapaDestino,
        fundamentacao,
        p.decisao === "permanencia" ? p.continuidadeEsperada?.trim() || null : null,
        ator.profissionalId,
        hoje,
        inicio,
        aplicarAgora,
      ],
    );
    const nova = versao + 1;
    await tx.query(
      `UPDATE jornada SET versao = $2, atualizado_em = now(),
              nucleo_id = $3, etapa = $4
        WHERE id = $1`,
      [
        p.jornadaId,
        nova,
        aplicarAgora ? destino : origem,
        aplicarAgora ? etapaDestino : etapaOrigem,
      ],
    );
    // O sinal de idade de referência foi tratado pela decisão.
    await tx.query(
      `UPDATE divergencia_integracao SET situacao = 'conferida'
        WHERE tipo = 'idade_referencia_atingida' AND situacao = 'aberta'
          AND referencias->>'jornadaId' = $1`,
      [p.jornadaId],
    );
    await tx.query(
      `SELECT registrar_auditoria($1, $2, 'jornada', $3, $4, $5, 'B', $6)`,
      [
        ator.profissionalId,
        OPERACAO,
        p.jornadaId,
        versao,
        nova,
        JSON.stringify({
          vigencia: v.rows[0].id,
          decisao: p.decisao,
          origem: { nucleo: origem, etapa: etapaOrigem },
          destino: { nucleo: destino, etapa: etapaDestino },
          inicio,
        }),
      ],
    );
    const resultado: ResultadoDecisaoCurricular = {
      jornadaId: p.jornadaId,
      vigenciaId: v.rows[0].id,
      versao: nova,
      aplicada: aplicarAgora,
      repetida: false,
    };
    await tx.query(
      `INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`,
      [p.chaveOperacao, OPERACAO, ator.profissionalId, JSON.stringify(resultado)],
    );
    return resultado;
  });
}

/**
 * Aplica as transições autorizadas cuja vigência começou. Idempotente. Se a
 * Jornada não estiver mais na origem registrada, a transição não é aplicada
 * (fica pendente para conferência). Devolve quantas foram aplicadas.
 */
export async function aplicarVigenciasDevidas(db: pg.Pool): Promise<number> {
  return transacao(db, async (tx: Executor) => {
    const devidas = await tx.query<{
      id: string;
      jornada_id: string;
      nucleo_origem: string;
      etapa_origem: string | null;
      nucleo_id: string;
      etapa: string | null;
      decidido_por: string;
    }>(
      `SELECT id, jornada_id, nucleo_origem, etapa_origem, nucleo_id, etapa, decidido_por
         FROM vigencia_curricular
        WHERE tipo = 'transicao' AND aplicada_em IS NULL AND inicio <= current_date
        ORDER BY inicio, registrado_em
        FOR UPDATE`,
    );
    let n = 0;
    for (const t of devidas.rows) {
      const j = await tx.query<{ versao: number }>(
        `SELECT versao FROM jornada
          WHERE id = $1 AND nucleo_id = $2 AND etapa IS NOT DISTINCT FROM $3 FOR UPDATE`,
        [t.jornada_id, t.nucleo_origem, t.etapa_origem],
      );
      if (!j.rowCount) continue;
      const versao = j.rows[0].versao;
      await tx.query(
        `UPDATE jornada SET nucleo_id = $2, etapa = $3, versao = $4, atualizado_em = now()
          WHERE id = $1`,
        [t.jornada_id, t.nucleo_id, t.etapa, versao + 1],
      );
      await tx.query(`UPDATE vigencia_curricular SET aplicada_em = now() WHERE id = $1`, [t.id]);
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'jornada', $3, $4, $5, 'B', $6)`,
        [
          t.decidido_por,
          OPERACAO_APLICACAO,
          t.jornada_id,
          versao,
          versao + 1,
          JSON.stringify({ vigencia: t.id, executor: "execucao-agendada" }),
        ],
      );
      n++;
    }
    return n;
  });
}
