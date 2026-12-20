/**
 * F1.2 · Operação de referência da camada de serviços: ESC-36, troca e
 * substituição de professor (C-14), sobre a persistência.
 *
 * Demonstra, numa única transação:
 * - versão esperada da Jornada, com bloqueio da linha (DV-03: E-VER);
 * - chave de operação (E-DUP: devolve o resultado anterior, sem gravar);
 * - validações da regra atual do protótipo (`saveTransition`), no servidor;
 * - período anterior encerrado e nunca sobrescrito (histórico protegido);
 * - auditoria referencial, sem conteúdo, com data e hora do servidor.
 *
 * O ator vem da sessão autenticada (F1.3) e a permissão por competência e
 * núcleo, da política central (F1.4). A vigência precisa ter aulas previstas
 * da Jornada na agenda persistida (EN-10), não canceladas: na substituição,
 * entre o início e o fim; na troca definitiva, a partir do início. A rota é
 * `POST /api/coordenacao/jornadas/{id}/transicao/` (C-14). No Nível 3 do
 * Singular, a troca efetiva é este ato (CT-10): o registro do nível na C-11
 * não troca o titular.
 */
import type pg from "pg";
import { autorizarEscritaJornada } from "../autorizacao/politica.ts";
import { transacao, type Executor } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import { atorDaSessao, type SessaoPortal } from "../identidade/sessao.ts";

export const SUBSTITUICAO = "Substituição pontual";
export const TROCA_DEFINITIVA = "Troca definitiva";

export interface Ator {
  /** Identificador interno do profissional. Na F1.3, vem da sessão. */
  profissionalId: string;
}

export interface PedidoTransicao {
  jornadaId: string;
  /** Versão da Jornada exibida na tela quando o formulário foi aberto. */
  versaoEsperada: number;
  /** Gerada pela tela ao abrir o formulário; repetir a mesma chave não grava de novo. */
  chaveOperacao: string;
  tipo: typeof SUBSTITUICAO | typeof TROCA_DEFINITIVA;
  profissionalId: string;
  inicio: string; // AAAA-MM-DD
  fim?: string; // obrigatório na substituição
  motivo?: string; // não vai para a auditoria (texto livre)
  /** Origem externa (ex.: "emusys"): a troca já aconteceu na fonte, então a
   * exigência de aulas previstas na agenda do Portal não se aplica. */
  origemExterna?: string;
  /** Referência na origem externa (ex.: id da aula no Emusys). */
  origemRef?: string;
}

export interface ResultadoTransicao {
  jornadaId: string;
  periodoId: string;
  versao: number;
  repetida: boolean;
}

const OPERACAO = "titularidade.esc-36";
const DATA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * F1.4 · Porta autenticada e autorizada da ESC-36:
 * exige sessão apta (MFA), verifica escopo de gestão (Direção ou Coordenação
 * com o núcleo da Jornada) e deriva o ator exclusivamente da sessão (DV-06/07/11).
 */
export async function registrarTransicaoAutorizada(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoTransicao,
): Promise<ResultadoTransicao> {
  await autorizarEscritaJornada(db, sessao, p.jornadaId, "gestao");
  // `origemExterna` e `origemRef` são só da sincronização do Emusys; pela via autorizada são descartadas.
  const { origemExterna: _descartada, origemRef: _ref, ...pedido } = p;
  return registrarTransicao(db, atorDaSessao(sessao), pedido);
}

export async function registrarTransicao(
  db: pg.Pool,
  ator: Ator,
  p: PedidoTransicao,
): Promise<ResultadoTransicao> {
  if (!p.chaveOperacao?.trim())
    throw erro("E-VAL", "Chave de operação ausente.");
  return transacao(db, async (tx) => {
    // 1. Idempotência: a mesma chave devolve o resultado já gravado.
    const anterior = await tx.query<{
      operacao: string;
      ator_id: string;
      resultado: ResultadoTransicao;
    }>(
      `SELECT operacao, ator_id, resultado FROM chave_operacao WHERE chave = $1`,
      [p.chaveOperacao],
    );
    if (anterior.rowCount) {
      const a = anterior.rows[0];
      if (a.operacao !== OPERACAO || a.ator_id !== ator.profissionalId)
        throw erro("E-DUP", "Chave de operação já usada em outra operação.");
      return { ...a.resultado, repetida: true };
    }
    // 2. Versão esperada, com a Jornada bloqueada até o fim da transação.
    const j = await tx.query<{ versao: number }>(
      `SELECT versao FROM jornada WHERE id = $1 FOR UPDATE`,
      [p.jornadaId],
    );
    if (!j.rowCount) throw erro("E-VAL", "Jornada não encontrada.");
    const versao = j.rows[0].versao;
    if (versao !== p.versaoEsperada)
      throw erro(
        "E-VER",
        "A Jornada mudou depois da leitura. Reabra a tela para conferir a situação atual.",
      );
    // 3. Validações (mesmas da regra atual, agora no servidor).
    await validar(tx, p);
    const def = p.tipo === TROCA_DEFINITIVA;
    if (def) {
      const fechou = await tx.query(
        `UPDATE periodo_titularidade SET fim = ($2::date - 1)
          WHERE jornada_id = $1 AND tipo = 'titular' AND fim IS NULL AND inicio < $2::date`,
        [p.jornadaId, p.inicio],
      );
      const aberto = await tx.query(
        `SELECT 1 FROM periodo_titularidade WHERE jornada_id = $1 AND tipo = 'titular' AND fim IS NULL`,
        [p.jornadaId],
      );
      if (aberto.rowCount && !fechou.rowCount)
        throw erro(
          "E-VAL",
          "A troca definitiva precisa começar depois do início do titular atual.",
        );
    }
    const novo = await tx.query<{ id: string }>(
      `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, motivo, registrado_por, origem, origem_ref)
       VALUES ($1, $2, $3, $4::date, $5::date, $6, $7, $8, $9) RETURNING id`,
      [
        p.jornadaId,
        p.profissionalId,
        def ? "titular" : "substituicao",
        p.inicio,
        def ? null : p.fim,
        p.motivo?.trim() || null,
        ator.profissionalId,
        p.origemExterna ?? null,
        p.origemRef ?? null,
      ],
    );
    const nova = versao + 1;
    await tx.query(
      `UPDATE jornada SET versao = $2, atualizado_em = now() WHERE id = $1`,
      [p.jornadaId, nova],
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
          periodo: novo.rows[0].id,
          tipo: def ? "troca-definitiva" : "substituicao",
          ...(p.origemExterna ? { origem: p.origemExterna } : {}),
        }),
      ],
    );
    const resultado: ResultadoTransicao = {
      jornadaId: p.jornadaId,
      periodoId: novo.rows[0].id,
      versao: nova,
      repetida: false,
    };
    await tx.query(
      `INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`,
      [
        p.chaveOperacao,
        OPERACAO,
        ator.profissionalId,
        JSON.stringify(resultado),
      ],
    );
    return resultado;
  });
}

async function validar(tx: Executor, p: PedidoTransicao) {
  const def = p.tipo === TROCA_DEFINITIVA;
  if (p.tipo !== SUBSTITUICAO && !def)
    throw erro("E-VAL", "Informe o tipo da transição.");
  if (!p.profissionalId)
    throw erro("E-VAL", "Informe o professor que receberá.");
  if (
    !DATA.test(p.inicio) ||
    (!def && (!p.fim || !DATA.test(p.fim) || p.fim < p.inicio))
  )
    throw erro("E-VAL", "Informe vigência válida.");
  const existe = await tx.query(`SELECT 1 FROM profissional WHERE id = $1`, [
    p.profissionalId,
  ]);
  if (!existe.rowCount) throw erro("E-VAL", "Professor não encontrado.");
  const titular = await tx.query<{ profissional_id: string }>(
    `SELECT profissional_id FROM periodo_titularidade
      WHERE jornada_id = $1 AND tipo = 'titular' AND inicio <= $2::date AND (fim IS NULL OR fim >= $2::date)`,
    [p.jornadaId, p.inicio],
  );
  if (titular.rows[0]?.profissional_id === p.profissionalId)
    throw erro("E-VAL", "O professor escolhido já é o titular desta Jornada.");
  if (!def) {
    const sobreposta = await tx.query(
      `SELECT 1 FROM periodo_titularidade WHERE jornada_id = $1 AND tipo = 'substituicao'
        AND inicio <= $3::date AND fim >= $2::date`,
      [p.jornadaId, p.inicio, p.fim],
    );
    if (sobreposta.rowCount)
      throw erro(
        "E-VAL",
        "Já existe substituição desta Jornada nesse período.",
      );
  } else {
    const posterior = await tx.query(
      `SELECT 1 FROM periodo_titularidade WHERE jornada_id = $1 AND tipo = 'titular' AND inicio > $2::date`,
      [p.jornadaId, p.inicio],
    );
    if (posterior.rowCount)
      throw erro(
        "E-VAL",
        "Há troca definitiva posterior a esta data. Uma nova troca não reescreve a linha do tempo.",
      );
  }
  if (p.origemExterna) return;
  const aulas = await tx.query(
    `SELECT 1 FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
      WHERE op.jornada_id = $1 AND NOT o.cancelada
        AND o.data >= $2::date AND ($3::date IS NULL OR o.data <= $3::date)
      LIMIT 1`,
    [p.jornadaId, p.inicio, def ? null : p.fim],
  );
  if (!aulas.rowCount)
    throw erro("E-VAL", "Informe vigência válida com aulas previstas.");
}

// ---------------------------------------------------------------------------
// BC-C-05 · Desfazer substituição de origem Emusys (sem apagar histórico)
// ---------------------------------------------------------------------------

const OPERACAO_CANCELAR = "titularidade.cancelar-substituicao";

export interface PedidoCancelarSubstituicao {
  periodoId: string;
  /** Versão da Jornada exibida na tela (a sincronização não informa). */
  versaoEsperada?: number;
  chaveOperacao?: string;
  /** Código curto do motivo, sem texto livre: vai para a auditoria. */
  motivo: "coordenacao" | "aula_cancelada" | "professor_da_aula_mudou";
}

export interface ResultadoCancelamento {
  periodoId: string;
  jornadaId: string;
  versao: number;
  repetida: boolean;
}

/**
 * Porta da Coordenação (C-14): Direção ou Coordenação com o núcleo da Jornada.
 * Só desfaz substituição que veio do Emusys; a registrada à mão não é desfeita
 * por esta operação.
 */
export async function cancelarSubstituicaoAutorizada(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: Omit<PedidoCancelarSubstituicao, "motivo">,
): Promise<ResultadoCancelamento> {
  const r = await db.query<{ jornada_id: string }>(
    `SELECT jornada_id FROM periodo_titularidade WHERE id::text = $1`,
    [p.periodoId],
  );
  if (!r.rowCount) throw erro("E-VAL", "Substituição não encontrada.");
  await autorizarEscritaJornada(db, sessao, r.rows[0].jornada_id, "gestao");
  return cancelarSubstituicaoEmusys(db, atorDaSessao(sessao), {
    ...p,
    motivo: "coordenacao",
  });
}

/**
 * Cancela uma substituição de origem Emusys: o período fica no histórico com
 * o tipo `substituicao_cancelada` (data, hora e autor), a versão da Jornada
 * sobe e a auditoria registra a origem. Período já cancelado: devolve
 * `repetida`. Substituição sem origem Emusys (registrada à mão): E-VAL.
 */
export async function cancelarSubstituicaoEmusys(
  db: pg.Pool,
  ator: Ator,
  p: PedidoCancelarSubstituicao,
): Promise<ResultadoCancelamento> {
  return transacao(db, async (tx) => {
    if (p.chaveOperacao?.trim()) {
      const anterior = await tx.query<{ operacao: string; ator_id: string; resultado: ResultadoCancelamento }>(
        `SELECT operacao, ator_id, resultado FROM chave_operacao WHERE chave = $1`,
        [p.chaveOperacao],
      );
      if (anterior.rowCount) {
        const a = anterior.rows[0];
        if (a.operacao !== OPERACAO_CANCELAR || a.ator_id !== ator.profissionalId)
          throw erro("E-DUP", "Chave de operação já usada em outra operação.");
        return { ...a.resultado, repetida: true };
      }
    }
    const achado = await tx.query<{ jornada_id: string }>(
      `SELECT jornada_id FROM periodo_titularidade WHERE id::text = $1`,
      [p.periodoId],
    );
    if (!achado.rowCount) throw erro("E-VAL", "Substituição não encontrada.");
    const jornadaId = achado.rows[0].jornada_id;
    const j = await tx.query<{ versao: number }>(`SELECT versao FROM jornada WHERE id = $1 FOR UPDATE`, [jornadaId]);
    const versao = j.rows[0].versao;
    const per = (
      await tx.query<{ tipo: string; origem: string | null }>(
        `SELECT tipo, origem FROM periodo_titularidade WHERE id::text = $1 FOR UPDATE`,
        [p.periodoId],
      )
    ).rows[0];
    if (per.tipo === "substituicao_cancelada")
      return { periodoId: p.periodoId, jornadaId, versao, repetida: true };
    if (per.tipo !== "substituicao" || per.origem !== "emusys")
      throw erro("E-VAL", "Só a substituição vinda do Emusys pode ser desfeita aqui.");
    if (p.versaoEsperada !== undefined && versao !== p.versaoEsperada)
      throw erro("E-VER", "A Jornada mudou depois da leitura. Reabra a tela para conferir a situação atual.");
    await tx.query(
      `UPDATE periodo_titularidade SET tipo = 'substituicao_cancelada', cancelada_em = now(), cancelada_por = $2,
            cancelada_motivo = $3
        WHERE id::text = $1`,
      [p.periodoId, ator.profissionalId, p.motivo],
    );
    const nova = versao + 1;
    await tx.query(`UPDATE jornada SET versao = $2, atualizado_em = now() WHERE id = $1`, [jornadaId, nova]);
    await tx.query(`SELECT registrar_auditoria($1, $2, 'jornada', $3, $4, $5, 'B', $6)`, [
      ator.profissionalId,
      OPERACAO_CANCELAR,
      jornadaId,
      versao,
      nova,
      JSON.stringify({ periodo: p.periodoId, tipo: "substituicao-cancelada", origem: per.origem, motivo: p.motivo }),
    ]);
    const resultado: ResultadoCancelamento = { periodoId: p.periodoId, jornadaId, versao: nova, repetida: false };
    if (p.chaveOperacao?.trim())
      await tx.query(`INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`, [
        p.chaveOperacao,
        OPERACAO_CANCELAR,
        ator.profissionalId,
        JSON.stringify(resultado),
      ]);
    return resultado;
  });
}
