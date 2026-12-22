/**
 * INT-01 · Configuração controlada do conector (procedimentos, sem tela):
 *
 * - vínculo de integração (EN-34): liga o id do Emusys a uma Pessoa ou a um
 *   Profissional do Portal. Nunca é id de matrícula, contrato ou Jornada;
 * - mapeamento disciplina → modalidade (EN-37, PDV-06; D-PD-25, adendo de
 *   03/12/2026): IM1, IM2, IM3, regular ou não contemplada. Versionado; a
 *   Direção autoriza e a gestão técnica executa. O núcleo é classificado por
 *   matrícula na carga inicial (`domain/classificacao-curricular.ts`);
 * - ligação da Jornada à disciplina do Emusys, para a conferência do indício
 *   de professor (C-10);
 * - conferência das divergências "disciplina sem mapeamento" que não dizem
 *   mais respeito a matrícula ativa sem mapeamento (pedido da Direção de
 *   12/12/2026), mantendo abertas só as de disciplina ativa ainda sem
 *   modalidade.
 *
 * Uso real depende do ato G-03 (E8 v1.6: autorizar a configuração inicial
 * do mapeamento e a carga inicial). Toda operação, numa transação: chave de
 * operação, decisor com Direção vigente, auditoria referencial (categoria A).
 */
import type pg from "pg";
import { transacao, type Executor } from "../../db/conexao.ts";
import {
  ehModalidade,
  MODALIDADES,
  type Modalidade,
} from "../../../domain/classificacao-curricular.ts";
import { erro } from "../../erros.ts";
import { conferirDecisor, type PedidoLF01B } from "../contas.ts";

export interface ResultadoConfiguracao {
  id: string;
  repetida: boolean;
}

type Operacao =
  | "emusys.vinculo"
  | "emusys.mapeamento"
  | "emusys.jornada-disciplina"
  | "emusys.divergencias-sem-mapeamento";

async function executar(
  db: pg.Pool,
  operacao: Operacao,
  p: PedidoLF01B,
  fn: (tx: Executor) => Promise<{
    id: string;
    entidade: string;
    referencias: Record<string, unknown>;
    versoes?: [number, number];
    contagens?: Record<string, number>;
  }>,
): Promise<ResultadoConfiguracao & Record<string, unknown>> {
  if (!p?.chaveOperacao?.trim()) throw erro("E-VAL", "Chave de operação ausente.");
  if (!p.decididoPor) throw erro("E-VAL", "Informe quem decidiu o pedido.");
  return transacao(db, async (tx) => {
    const anterior = await tx.query<{
      operacao: string;
      ator_id: string;
      resultado: ResultadoConfiguracao;
    }>(`SELECT operacao, ator_id, resultado FROM chave_operacao WHERE chave = $1`, [
      p.chaveOperacao,
    ]);
    if (anterior.rowCount) {
      const a = anterior.rows[0];
      if (a.operacao !== operacao || a.ator_id !== p.decididoPor)
        throw erro("E-DUP", "Chave de operação já usada em outra operação.");
      return { ...a.resultado, repetida: true };
    }
    await conferirDecisor(tx, p.decididoPor, false);
    const r = await fn(tx);
    await tx.query(
      `SELECT registrar_auditoria($1, $2, $3, $4, $5, $6, 'A', $7)`,
      [
        p.decididoPor,
        operacao,
        r.entidade,
        r.id,
        r.versoes?.[0] ?? null,
        r.versoes?.[1] ?? 1,
        JSON.stringify({
          executor: "gestao-tecnica",
          ...(p.referencia ? { pedido: p.referencia } : {}),
          ...r.referencias,
        }),
      ],
    );
    const resultado = { id: r.id, repetida: false, ...r.contagens };
    await tx.query(
      `INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`,
      [p.chaveOperacao, operacao, p.decididoPor, JSON.stringify(resultado)],
    );
    return resultado;
  });
}

const textoObrigatorio = (v: unknown, msg: string) => {
  const t = typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
  if (!t) throw erro("E-VAL", msg);
  return t;
};

export interface NovoVinculo {
  tipo: "pessoa" | "profissional";
  /** Pessoa ou Profissional do Portal. */
  alvoId: string;
  /** Id do Emusys (aluno.id = id_aluno = pessoa_id; ou id do professor). */
  idExterno: string | number;
}

/** Cria o vínculo de integração (EN-34). Um por alvo e por id externo. */
export async function vincular(db: pg.Pool, p: PedidoLF01B, v: NovoVinculo) {
  if (v?.tipo !== "pessoa" && v?.tipo !== "profissional")
    throw erro("E-VAL", "Tipo de vínculo inválido.");
  const idExterno = textoObrigatorio(v.idExterno, "Informe o id do Emusys.");
  if (!v.alvoId) throw erro("E-VAL", "Informe a pessoa ou o profissional do Portal.");
  return executar(db, "emusys.vinculo", p, async (tx) => {
    const tabela = v.tipo === "pessoa" ? "pessoa" : "profissional";
    const existe = await tx.query(`SELECT 1 FROM ${tabela} WHERE id = $1`, [v.alvoId]);
    if (!existe.rowCount) throw erro("E-VAL", "Cadastro do Portal não encontrado.");
    const ja = await tx.query(
      `SELECT 1 FROM vinculo_integracao
        WHERE (tipo = $1 AND id_externo = $2) OR pessoa_id = $3 OR profissional_id = $3`,
      [v.tipo, idExterno, v.alvoId],
    );
    if (ja.rowCount)
      throw erro("E-VAL", "Já existe vínculo para este cadastro ou para este id do Emusys.");
    const r = await tx.query<{ id: string }>(
      `INSERT INTO vinculo_integracao (tipo, id_externo, pessoa_id, profissional_id)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [
        v.tipo,
        idExterno,
        v.tipo === "pessoa" ? v.alvoId : null,
        v.tipo === "profissional" ? v.alvoId : null,
      ],
    );
    return {
      id: r.rows[0].id,
      entidade: "vinculo_integracao",
      referencias: { tipo: v.tipo, alvo: v.alvoId },
    };
  });
}

export interface NovoMapeamento {
  disciplinaId: string | number;
  /** Modalidade do Emusys (individual, turma); nulo vale para qualquer tipo. */
  tipo?: string | null;
  /**
   * D-PD-25 (adendo de 03/12/2026): IM1, IM2, IM3, regular compatível com a
   * MIL ou não contemplada. O núcleo é classificado por matrícula (etapa IM
   * explícita ou idade), nunca fixado para a disciplina inteira.
   */
  modalidade: Modalidade;
}

/**
 * Registra o mapeamento vigente da disciplina (e tipo). Se já houver um, ele
 * é encerrado (fim = ontem) e o novo começa hoje: versões preservadas.
 */
export async function mapearDisciplina(db: pg.Pool, p: PedidoLF01B, m: NovoMapeamento) {
  const disciplinaId = textoObrigatorio(m?.disciplinaId, "Informe a disciplina do Emusys.");
  const tipo = m.tipo?.trim() || null;
  if (!ehModalidade(m.modalidade))
    throw erro("E-VAL", `Modalidade inválida. Use: ${MODALIDADES.join(", ")}.`);
  return executar(db, "emusys.mapeamento", p, async (tx) => {
    const anterior = await tx.query<{ id: string }>(
      `UPDATE mapeamento_disciplina SET fim = larmonia_hoje() - 1
        WHERE disciplina_id = $1 AND COALESCE(tipo, '') = COALESCE($2, '') AND fim IS NULL
        RETURNING id`,
      [disciplinaId, tipo],
    );
    const r = await tx.query<{ id: string }>(
      `INSERT INTO mapeamento_disciplina (disciplina_id, tipo, modalidade, decidido_por, inicio)
       VALUES ($1, $2, $3, $4, larmonia_hoje()) RETURNING id`,
      [disciplinaId, tipo, m.modalidade, p.decididoPor],
    );
    return {
      id: r.rows[0].id,
      entidade: "mapeamento_disciplina",
      referencias: {
        disciplinaId,
        tipo,
        modalidade: m.modalidade,
        ...(anterior.rowCount ? { substitui: anterior.rows[0].id } : {}),
      },
    };
  });
}

/** Liga uma Jornada à disciplina do Emusys correspondente. */
export async function ligarJornadaDisciplina(
  db: pg.Pool,
  p: PedidoLF01B,
  l: { jornadaId: string; disciplinaId: string | number },
) {
  const disciplinaId = textoObrigatorio(l?.disciplinaId, "Informe a disciplina do Emusys.");
  return executar(db, "emusys.jornada-disciplina", p, async (tx) => {
    const j = await tx.query<{ disciplina_emusys_id: string | null; versao: number }>(
      `SELECT disciplina_emusys_id, versao FROM jornada WHERE id = $1 FOR UPDATE`,
      [l.jornadaId],
    );
    if (!j.rowCount) throw erro("E-VAL", "Jornada não encontrada.");
    if (j.rows[0].disciplina_emusys_id)
      throw erro("E-VAL", "A Jornada já está ligada a uma disciplina do Emusys.");
    const versao = j.rows[0].versao;
    await tx.query(
      `UPDATE jornada SET disciplina_emusys_id = $2, versao = $3, atualizado_em = now() WHERE id = $1`,
      [l.jornadaId, disciplinaId, versao + 1],
    );
    return {
      id: l.jornadaId,
      entidade: "jornada",
      referencias: { disciplinaId },
      versoes: [versao, versao + 1],
    };
  });
}

/**
 * Divergências "disciplina sem mapeamento" abertas que continuam valendo: a
 * disciplina tem matrícula ativa (lista da planilha atual do G-03) e ainda não
 * tem modalidade vigente. As demais vieram de matrícula inativa ou de
 * disciplina já mapeada.
 */
const SEM_MAPEAMENTO_SUPERADA = `
  d.situacao = 'aberta' AND d.tipo = 'disciplina_sem_mapeamento_institucional'
  AND (
    NOT (d.referencias->>'disciplinaId' = ANY($1::text[]))
    OR EXISTS (
      SELECT 1 FROM mapeamento_disciplina m
       WHERE m.disciplina_id = d.referencias->>'disciplinaId'
         AND m.inicio <= current_date AND (m.fim IS NULL OR m.fim >= current_date)))`;

const disciplinasAtivasObrigatorias = (lista: (string | number)[]) => {
  const ativas = [...new Set((lista ?? []).map((d) => String(d).trim()).filter(Boolean))];
  if (!ativas.length)
    throw erro("E-VAL", "Informe as disciplinas com matrícula ativa (planilha atual do G-03).");
  return ativas;
};

/** Prévia, sem gravar: quantas seriam conferidas e quantas ficam abertas. */
export async function contarDivergenciasSemMapeamento(
  db: Executor,
  disciplinasAtivas: (string | number)[],
): Promise<{ conferiveis: number; mantidas: number }> {
  const ativas = disciplinasAtivasObrigatorias(disciplinasAtivas);
  const r = await db.query<{ conferiveis: number; total: number }>(
    `SELECT count(*) FILTER (WHERE ${SEM_MAPEAMENTO_SUPERADA})::int AS conferiveis,
            count(*) FILTER (WHERE d.situacao = 'aberta'
              AND d.tipo = 'disciplina_sem_mapeamento_institucional')::int AS total
       FROM divergencia_integracao d`,
    [ativas],
  );
  return { conferiveis: r.rows[0].conferiveis, mantidas: r.rows[0].total - r.rows[0].conferiveis };
}

/**
 * Marca como conferidas as divergências "disciplina sem mapeamento" que não
 * dizem respeito a matrícula ativa sem mapeamento. Decisão da Direção,
 * executada pela gestão técnica; auditoria só com contagens. Os outros tipos
 * de divergência não são tocados.
 */
export async function conferirDivergenciasSemMapeamento(
  db: pg.Pool,
  p: PedidoLF01B,
  a: { disciplinasAtivas: (string | number)[] },
) {
  const ativas = disciplinasAtivasObrigatorias(a?.disciplinasAtivas);
  return executar(db, "emusys.divergencias-sem-mapeamento", p, async (tx) => {
    const r = await tx.query(
      `UPDATE divergencia_integracao d SET situacao = 'conferida'
        WHERE ${SEM_MAPEAMENTO_SUPERADA}`,
      [ativas],
    );
    const mantidas = (
      await tx.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM divergencia_integracao
          WHERE situacao = 'aberta' AND tipo = 'disciplina_sem_mapeamento_institucional'`,
      )
    ).rows[0].n;
    const contagens = { conferidas: r.rowCount ?? 0, mantidas };
    return {
      id: p.chaveOperacao,
      entidade: "divergencia_integracao",
      referencias: { ...contagens, disciplinasAtivas: ativas.length },
      contagens,
    };
  });
}
