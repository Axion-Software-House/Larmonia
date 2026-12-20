/**
 * F1.4 · Impedimento (CT-15 / ESC-74), Designação Excepcional (CT-21 / ESC-82..84)
 * e Concessão Extraordinária (E5 / D14).
 *
 * Todas as operações executam em transação no servidor com:
 * - sessão autenticada e MFA validado (D5);
 * - autorização deny-by-default (E5 / A-01);
 * - versão esperada com bloqueio pessimista (E-VER);
 * - chave de operação idempotente (E-DUP);
 * - auditoria referencial sem conteúdo sensível (C1/C2/C3).
 */
import type pg from "pg";
import { transacao, type Executor } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import { type Competencia } from "../identidade/competencias.ts";

/**
 * Competências que um instrumento de designação (CT-21) pode autorizar: as
 * da decisão institucional. Atendimento e Técnico (11/12/2026) não entram.
 */
const COMPETENCIAS_DESIGNACAO: readonly Competencia[] = ["direcao", "coordenacao", "professor"];
const ehCompetenciaDesignacao = (c: unknown): c is Competencia =>
  typeof c === "string" && (COMPETENCIAS_DESIGNACAO as readonly string[]).includes(c);
import type { SessaoPortal } from "../identidade/sessao.ts";
import {
  garantirSessaoApta,
  possuiImpedimentoAtivo,
  temCompetencia,
} from "../autorizacao/politica.ts";

export type TipoSituacao = "esc-40" | "esc-41" | "esc-42" | "geral";

const TIPOS_SITUACAO: readonly TipoSituacao[] = [
  "esc-40",
  "esc-41",
  "esc-42",
  "geral",
];
const DATA = /^\d{4}-\d{2}-\d{2}$/;

function exigirChave(chave: string | undefined): string {
  const c = chave?.trim();
  if (!c) throw erro("E-VAL", "Chave de operação ausente.");
  return c;
}

function exigirTexto(valor: string | undefined, mensagem: string): string {
  const v = valor?.trim();
  if (!v) throw erro("E-VAL", mensagem);
  return v;
}

function exigirData(valor: string | undefined, mensagem: string): string {
  if (!valor || !DATA.test(valor)) throw erro("E-VAL", mensagem);
  return valor;
}

async function lerChaveOperacao<T>(
  tx: Executor,
  chave: string,
  operacao: string,
  atorId: string,
): Promise<(T & { repetida: true }) | null> {
  const r = await tx.query<{
    operacao: string;
    ator_id: string;
    resultado: T;
  }>(`SELECT operacao, ator_id, resultado FROM chave_operacao WHERE chave = $1`, [
    chave,
  ]);
  if (!r.rowCount) return null;
  const a = r.rows[0];
  if (a.operacao !== operacao || a.ator_id !== atorId) {
    throw erro("E-DUP", "Chave de operação já usada em outra operação.");
  }
  return { ...a.resultado, repetida: true };
}

async function gravarChaveEAuditoria(
  tx: Executor,
  chave: string,
  operacao: string,
  atorId: string,
  resultado: unknown,
  auditoria: {
    entidade: string;
    entidadeId: string;
    versaoAntes: number | null;
    versaoDepois: number | null;
    categoria: "A" | "C2";
    referencias: Record<string, unknown>;
  },
): Promise<void> {
  await tx.query(
    `INSERT INTO chave_operacao (chave, operacao, ator_id, resultado)
     VALUES ($1, $2, $3, $4::jsonb)`,
    [chave, operacao, atorId, JSON.stringify(resultado)],
  );
  await tx.query(
    `SELECT registrar_auditoria($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
    [
      atorId,
      operacao,
      auditoria.entidade,
      auditoria.entidadeId,
      auditoria.versaoAntes,
      auditoria.versaoDepois,
      auditoria.categoria,
      JSON.stringify(auditoria.referencias),
    ],
  );
}

// ---------------------------------------------------------------------------
// Situação institucional (base para CT-15 e CT-21)
// ---------------------------------------------------------------------------

export interface PedidoCriarSituacao {
  referencia: string;
  tipo: TipoSituacao;
  chaveOperacao: string;
}

export interface ResultadoSituacao {
  situacaoId: string;
  estado: string;
  versao: number;
  repetida: boolean;
}

export async function criarSituacaoInstitucional(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoCriarSituacao,
): Promise<ResultadoSituacao> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) {
    throw erro("E-PERM", "Acesso não autorizado.");
  }
  const chave = exigirChave(p.chaveOperacao);
  const referencia = exigirTexto(p.referencia, "Referência da situação obrigatória.");
  if (!TIPOS_SITUACAO.includes(p.tipo)) {
    throw erro("E-VAL", "Tipo de situação inválido.");
  }

  const operacao = "situacao.criar";
  return transacao(db, async (tx) => {
    const prev = await lerChaveOperacao<ResultadoSituacao>(
      tx,
      chave,
      operacao,
      sessao.profissionalId,
    );
    if (prev) return prev;

    const dup = await tx.query(
      `SELECT 1 FROM situacao_institucional WHERE referencia = $1`,
      [referencia],
    );
    if (dup.rowCount) {
      throw erro("E-VAL", "Já existe situação com esta referência.");
    }

    const r = await tx.query<{ id: string; estado: string; versao: number }>(
      `INSERT INTO situacao_institucional (referencia, tipo)
       VALUES ($1, $2) RETURNING id, estado, versao`,
      [referencia, p.tipo],
    );
    const res: ResultadoSituacao = {
      situacaoId: r.rows[0].id,
      estado: r.rows[0].estado,
      versao: r.rows[0].versao,
      repetida: false,
    };
    await gravarChaveEAuditoria(tx, chave, operacao, sessao.profissionalId, res, {
      entidade: "situacao_institucional",
      entidadeId: res.situacaoId,
      versaoAntes: null,
      versaoDepois: res.versao,
      categoria: "C2",
      referencias: { tipo: p.tipo },
    });
    return res;
  });
}

// ---------------------------------------------------------------------------
// CT-15 · ESC-74 · Registrar impedimento e impedimento simultâneo
// ---------------------------------------------------------------------------

export interface PedidoImpedimento {
  situacaoId: string;
  profissionalId: string;
  motivo: string;
  versaoEsperada: number;
  chaveOperacao: string;
}

export interface ResultadoImpedimento {
  impedimentoId: string;
  situacaoId: string;
  estadoSituacao: string;
  versaoSituacao: number;
  repetida: boolean;
}

export async function registrarImpedimento(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoImpedimento,
): Promise<ResultadoImpedimento> {
  garantirSessaoApta(sessao);
  const chave = exigirChave(p.chaveOperacao);
  const motivo = exigirTexto(p.motivo, "Motivo do impedimento obrigatório.");

  // CT-15: integrante da Direção ou a própria pessoa por autodeclaração.
  const podeRegistrar =
    temCompetencia(sessao, "direcao") || p.profissionalId === sessao.profissionalId;
  if (!podeRegistrar) {
    throw erro("E-PERM", "Acesso não autorizado.");
  }

  const operacao = "impedimento.esc-74";
  return transacao(db, async (tx) => {
    const prev = await lerChaveOperacao<ResultadoImpedimento>(
      tx,
      chave,
      operacao,
      sessao.profissionalId,
    );
    if (prev) return prev;

    const sit = await tx.query<{ versao: number; estado: string }>(
      `SELECT versao, estado FROM situacao_institucional WHERE id = $1 FOR UPDATE`,
      [p.situacaoId],
    );
    if (!sit.rowCount) throw erro("E-VAL", "Situação não encontrada.");
    if (sit.rows[0].versao !== p.versaoEsperada) {
      throw erro("E-VER", "A situação mudou depois da leitura.");
    }
    if (sit.rows[0].estado === "encerrada_administrativamente") {
      throw erro("E-VAL", "Situação já encerrada administrativamente.");
    }

    const jaImpedido = await possuiImpedimentoAtivo(tx, p.situacaoId, p.profissionalId);
    if (jaImpedido) {
      throw erro("E-VAL", "Já existe impedimento ativo para esta pessoa nesta situação.");
    }

    const imp = await tx.query<{ id: string }>(
      `INSERT INTO impedimento (situacao_id, profissional_id, registrado_por, motivo)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [p.situacaoId, p.profissionalId, sessao.profissionalId, motivo],
    );

    // Verifica se todas as diretoras com competência vigente estão impedidas (A-01, art. 6º).
    const diretoras = await tx.query<{ profissional_id: string }>(
      `SELECT DISTINCT c.profissional_id
         FROM conta c
         JOIN competencia_conta cc ON cc.conta_id = c.id
        WHERE c.situacao = 'ativa'
          AND cc.competencia = 'direcao'
          AND cc.inicio <= larmonia_hoje()
          AND (cc.fim IS NULL OR cc.fim >= larmonia_hoje())`,
    );
    const impedidas = await tx.query<{ profissional_id: string }>(
      `SELECT profissional_id FROM impedimento
        WHERE situacao_id = $1 AND ativo = true`,
      [p.situacaoId],
    );
    const setImpedidas = new Set(impedidas.rows.map((r) => r.profissional_id));
    const todasDiretorasImpedidas =
      diretoras.rowCount !== null &&
      diretoras.rowCount > 0 &&
      diretoras.rows.every((d) => setImpedidas.has(d.profissional_id));

    const novoEstado = todasDiretorasImpedidas
      ? "pendente_encaminhamento"
      : sit.rows[0].estado;
    const novaVersao = sit.rows[0].versao + 1;

    await tx.query(
      `UPDATE situacao_institucional
          SET estado = $2, versao = $3, atualizado_em = now()
        WHERE id = $1`,
      [p.situacaoId, novoEstado, novaVersao],
    );

    const res: ResultadoImpedimento = {
      impedimentoId: imp.rows[0].id,
      situacaoId: p.situacaoId,
      estadoSituacao: novoEstado,
      versaoSituacao: novaVersao,
      repetida: false,
    };

    await gravarChaveEAuditoria(tx, chave, operacao, sessao.profissionalId, res, {
      entidade: "situacao_institucional",
      entidadeId: p.situacaoId,
      versaoAntes: sit.rows[0].versao,
      versaoDepois: novaVersao,
      categoria: "C2",
      referencias: {
        impedimentoId: res.impedimentoId,
        impedidoId: p.profissionalId,
        impedimentoSimultaneo: todasDiretorasImpedidas,
      },
    });
    return res;
  });
}

// ---------------------------------------------------------------------------
// CT-21 · ESC-82 · Registrar instrumento de designação excepcional (A-01)
// ---------------------------------------------------------------------------

export interface PedidoInstrumentoDesignacao {
  referenciaAto: string;
  designadoId: string;
  suplenteId?: string;
  competenciasAutorizadas: Competencia[];
  tiposSituacao: TipoSituacao[];
  limites: string;
  fundamento: string;
  inicio: string;
  fim: string;
  chaveOperacao: string;
  /** Situação opcional para validar aptidão da diretora registradora (ESC-82). */
  situacaoContextoId?: string;
}

export interface ResultadoInstrumentoDesignacao {
  instrumentoId: string;
  estado: string;
  versao: number;
  repetida: boolean;
}

export async function registrarInstrumentoDesignacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoInstrumentoDesignacao,
): Promise<ResultadoInstrumentoDesignacao> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) {
    throw erro("E-PERM", "Acesso não autorizado.");
  }
  const chave = exigirChave(p.chaveOperacao);
  const referenciaAto = exigirTexto(p.referenciaAto, "Referência ao ato obrigatória.");
  const limites = exigirTexto(p.limites, "Limites da designação obrigatórios.");
  const fundamento = exigirTexto(p.fundamento, "Fundamento da designação obrigatório.");
  const inicio = exigirData(p.inicio, "Data de início inválida.");
  const fim = exigirData(p.fim, "Data de término inválida.");
  if (fim < inicio) {
    throw erro("E-VAL", "O término da vigência não pode ser anterior ao início.");
  }
  if (p.designadoId === sessao.profissionalId) {
    throw erro("E-PERM", "Autodesignação recusada.");
  }
  if (p.suplenteId && (p.suplenteId === p.designadoId || p.suplenteId === sessao.profissionalId)) {
    throw erro("E-VAL", "O suplente deve ser distinto do designado e do autor.");
  }
  if (
    !p.competenciasAutorizadas.length ||
    !p.competenciasAutorizadas.every((c) => ehCompetenciaDesignacao(c))
  ) {
    throw erro("E-VAL", `Competências autorizadas devem estar em: ${COMPETENCIAS_DESIGNACAO.join(", ")}.`);
  }
  if (
    !p.tiposSituacao.length ||
    !p.tiposSituacao.every((t) => TIPOS_SITUACAO.includes(t))
  ) {
    throw erro("E-VAL", "Tipos de situação inválidos.");
  }

  const operacao = "designacao.esc-82";
  return transacao(db, async (tx) => {
    const prev = await lerChaveOperacao<ResultadoInstrumentoDesignacao>(
      tx,
      chave,
      operacao,
      sessao.profissionalId,
    );
    if (prev) return prev;

    if (
      p.situacaoContextoId &&
      (await possuiImpedimentoAtivo(tx, p.situacaoContextoId, sessao.profissionalId))
    ) {
      throw erro("E-PERM", "Integrante da Direção impedida não registra instrumento para a situação.");
    }

    const ins = await tx.query<{ id: string; estado: string; versao: number }>(
      `INSERT INTO instrumento_designacao (
         referencia_ato, designado_id, suplente_id, competencias_autorizadas,
         tipos_situacao, limites, fundamento, inicio, fim, autor_id
       ) VALUES ($1, $2, $3, $4::text[], $5::text[], $6, $7, $8::date, $9::date, $10)
       RETURNING id, estado, versao`,
      [
        referenciaAto,
        p.designadoId,
        p.suplenteId ?? null,
        p.competenciasAutorizadas,
        p.tiposSituacao,
        limites,
        fundamento,
        inicio,
        fim,
        sessao.profissionalId,
      ],
    );

    const res: ResultadoInstrumentoDesignacao = {
      instrumentoId: ins.rows[0].id,
      estado: ins.rows[0].estado,
      versao: ins.rows[0].versao,
      repetida: false,
    };

    await gravarChaveEAuditoria(tx, chave, operacao, sessao.profissionalId, res, {
      entidade: "instrumento_designacao",
      entidadeId: res.instrumentoId,
      versaoAntes: null,
      versaoDepois: res.versao,
      categoria: "A",
      referencias: {
        designadoId: p.designadoId,
        suplenteId: p.suplenteId ?? null,
        competencias: p.competenciasAutorizadas,
      },
    });
    return res;
  });
}

// ---------------------------------------------------------------------------
// CT-21 · ESC-83 · Acionar designação excepcional
// ---------------------------------------------------------------------------

export interface PedidoAcionarDesignacao {
  situacaoId: string;
  instrumentoId: string;
  fundamento: string;
  versaoEsperada: number;
  chaveOperacao: string;
}

export interface ResultadoAcionarDesignacao {
  acionamentoId: string;
  situacaoId: string;
  atuanteId: string;
  estadoSituacao: string;
  versaoSituacao: number;
  repetida: boolean;
}

export async function acionarDesignacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoAcionarDesignacao,
): Promise<ResultadoAcionarDesignacao> {
  garantirSessaoApta(sessao);
  const chave = exigirChave(p.chaveOperacao);
  const fundamento = exigirTexto(p.fundamento, "Fundamento do acionamento obrigatório.");

  const operacao = "designacao.esc-83";
  return transacao(db, async (tx) => {
    const prev = await lerChaveOperacao<ResultadoAcionarDesignacao>(
      tx,
      chave,
      operacao,
      sessao.profissionalId,
    );
    if (prev) return prev;

    const sit = await tx.query<{ versao: number; estado: string; tipo: TipoSituacao }>(
      `SELECT versao, estado, tipo FROM situacao_institucional WHERE id = $1 FOR UPDATE`,
      [p.situacaoId],
    );
    if (!sit.rowCount) throw erro("E-VAL", "Situação não encontrada.");
    if (sit.rows[0].versao !== p.versaoEsperada) {
      throw erro("E-VER", "A situação mudou depois da leitura.");
    }
    if (sit.rows[0].estado === "encerrada_administrativamente") {
      throw erro("E-VAL", "Situação já encerrada administrativamente.");
    }

    const inst = await tx.query<{
      designado_id: string;
      suplente_id: string | null;
      tipos_situacao: string[];
      estado: string;
      vigente_hoje: boolean;
    }>(
      `SELECT designado_id, suplente_id, tipos_situacao, estado,
              (inicio <= larmonia_hoje() AND fim >= larmonia_hoje()) AS vigente_hoje
         FROM instrumento_designacao
        WHERE id = $1`,
      [p.instrumentoId],
    );
    if (!inst.rowCount) throw erro("E-VAL", "Instrumento de designação inexistente.");
    const i = inst.rows[0];

    const podeAcionar =
      temCompetencia(sessao, "direcao") ||
      sessao.profissionalId === i.designado_id ||
      sessao.profissionalId === i.suplente_id;
    if (!podeAcionar) {
      throw erro("E-PERM", "Acesso não autorizado.");
    }

    if (i.estado !== "vigente" || !i.vigente_hoje) {
      throw erro("E-VAL", "Instrumento de designação fora da vigência ou encerrado.");
    }
    if (!i.tipos_situacao.includes(sit.rows[0].tipo)) {
      throw erro("E-VAL", "Instrumento não aplicável a este tipo de situação.");
    }

    // A-01, art. 12: pessoa designada impedida passa ao suplente apto ou é recusado.
    let atuanteId = i.designado_id;
    if (await possuiImpedimentoAtivo(tx, p.situacaoId, i.designado_id)) {
      if (!i.suplente_id || (await possuiImpedimentoAtivo(tx, p.situacaoId, i.suplente_id))) {
        throw erro("E-PERM", "Pessoa designada impedida e sem suplente apto.");
      }
      atuanteId = i.suplente_id;
    }

    const ac = await tx.query<{ id: string }>(
      `INSERT INTO acionamento_designacao (situacao_id, instrumento_id, atuante_id, acionado_por, fundamento)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [p.situacaoId, p.instrumentoId, atuanteId, sessao.profissionalId, fundamento],
    );

    const novaVersao = sit.rows[0].versao + 1;
    await tx.query(
      `UPDATE situacao_institucional
          SET estado = 'acionada', versao = $2, atualizado_em = now()
        WHERE id = $1`,
      [p.situacaoId, novaVersao],
    );

    const res: ResultadoAcionarDesignacao = {
      acionamentoId: ac.rows[0].id,
      situacaoId: p.situacaoId,
      atuanteId,
      estadoSituacao: "acionada",
      versaoSituacao: novaVersao,
      repetida: false,
    };

    await gravarChaveEAuditoria(tx, chave, operacao, sessao.profissionalId, res, {
      entidade: "situacao_institucional",
      entidadeId: p.situacaoId,
      versaoAntes: sit.rows[0].versao,
      versaoDepois: novaVersao,
      categoria: "C2",
      referencias: {
        acionamentoId: res.acionamentoId,
        instrumentoId: p.instrumentoId,
        atuanteId,
      },
    });
    return res;
  });
}

// ---------------------------------------------------------------------------
// CT-21 · ESC-84 · Registrar desfecho (encerramento administrativo)
// ---------------------------------------------------------------------------

export interface PedidoDesfechoDesignacao {
  situacaoId: string;
  encaminhamentoRef: string;
  fundamento: string;
  versaoEsperada: number;
  chaveOperacao: string;
}

export interface ResultadoDesfechoDesignacao {
  situacaoId: string;
  estadoSituacao: string;
  versaoSituacao: number;
  repetida: boolean;
}

export async function registrarDesfechoDesignacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoDesfechoDesignacao,
): Promise<ResultadoDesfechoDesignacao> {
  garantirSessaoApta(sessao);
  const chave = exigirChave(p.chaveOperacao);
  const encaminhamentoRef = exigirTexto(
    p.encaminhamentoRef,
    "Referência ao encaminhamento institucional obrigatória.",
  );
  exigirTexto(p.fundamento, "Fundamento do desfecho obrigatório.");

  const operacao = "designacao.esc-84";
  return transacao(db, async (tx) => {
    const prev = await lerChaveOperacao<ResultadoDesfechoDesignacao>(
      tx,
      chave,
      operacao,
      sessao.profissionalId,
    );
    if (prev) return prev;

    const sit = await tx.query<{ versao: number; estado: string }>(
      `SELECT versao, estado FROM situacao_institucional WHERE id = $1 FOR UPDATE`,
      [p.situacaoId],
    );
    if (!sit.rowCount) throw erro("E-VAL", "Situação não encontrada.");
    if (sit.rows[0].versao !== p.versaoEsperada) {
      throw erro("E-VER", "A situação mudou depois da leitura.");
    }
    if (sit.rows[0].estado === "encerrada_administrativamente") {
      throw erro("E-VAL", "Situação já encerrada administrativamente.");
    }

    const acAtivo = await tx.query<{ atuante_id: string }>(
      `SELECT atuante_id FROM acionamento_designacao WHERE situacao_id = $1 AND ativo = true`,
      [p.situacaoId],
    );
    const atuantes = new Set(acAtivo.rows.map((r) => r.atuante_id));
    const podeEncerrar =
      temCompetencia(sessao, "direcao") || atuantes.has(sessao.profissionalId);
    if (!podeEncerrar) {
      throw erro("E-PERM", "Acesso não autorizado.");
    }

    await tx.query(
      `UPDATE acionamento_designacao
          SET ativo = false, encerrado_em = now()
        WHERE situacao_id = $1 AND ativo = true`,
      [p.situacaoId],
    );

    const novaVersao = sit.rows[0].versao + 1;
    await tx.query(
      `UPDATE situacao_institucional
          SET estado = 'encerrada_administrativamente',
              encaminhamento_ref = $2,
              encerrada_em = now(),
              encerrada_por = $3,
              versao = $4,
              atualizado_em = now()
        WHERE id = $1`,
      [p.situacaoId, encaminhamentoRef, sessao.profissionalId, novaVersao],
    );

    const res: ResultadoDesfechoDesignacao = {
      situacaoId: p.situacaoId,
      estadoSituacao: "encerrada_administrativamente",
      versaoSituacao: novaVersao,
      repetida: false,
    };

    await gravarChaveEAuditoria(tx, chave, operacao, sessao.profissionalId, res, {
      entidade: "situacao_institucional",
      entidadeId: p.situacaoId,
      versaoAntes: sit.rows[0].versao,
      versaoDepois: novaVersao,
      categoria: "C2",
      referencias: { encaminhamentoRef },
    });
    return res;
  });
}

// ---------------------------------------------------------------------------
// D14 / E5 · Concessão extraordinária com vigência limitada
// ---------------------------------------------------------------------------

export interface PedidoConcessaoExtraordinaria {
  beneficiarioId: string;
  escopo: string;
  justificativa: string;
  inicio: string;
  fim: string;
  chaveOperacao: string;
  /** D-03: papel da concessão (opcional na chamada técnica). */
  papel?: string;
  /** D-03: situação registrada; Revogado ou Encerrado já nasce encerrada. */
  situacao?: string;
  /** D-03 (DI-07, pendência 2): solicitante distinto do aprovador, quando houver. */
  solicitanteId?: string;
}

export const SITUACOES_CONCESSAO = ["Ativo", "Revogado", "Encerrado"] as const;
export const PAPEIS_CONCESSAO = [
  "Professor",
  "Professor substituto",
  "Apoio autorizado",
  "Atendimento",
  "Técnico",
  "Coordenação",
  "Direção",
] as const;

/** Papel e situação da D-03 (validação comum à primeira versão e às seguintes). */
export function papelESituacao(p: { papel?: string; situacao?: string }) {
  const situacao = p.situacao ?? "Ativo";
  if (!(SITUACOES_CONCESSAO as readonly string[]).includes(situacao))
    throw erro("E-VAL", "Escolha a situação registrada.");
  if (p.papel !== undefined && !(PAPEIS_CONCESSAO as readonly string[]).includes(p.papel))
    throw erro("E-VAL", "Escolha o papel da concessão.");
  return { papel: p.papel ?? null, situacao };
}

export interface ResultadoConcessaoExtraordinaria {
  concessaoId: string;
  repetida: boolean;
}

export async function registrarConcessaoExtraordinaria(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoConcessaoExtraordinaria,
): Promise<ResultadoConcessaoExtraordinaria> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) {
    throw erro("E-PERM", "Acesso não autorizado.");
  }
  const chave = exigirChave(p.chaveOperacao);
  const escopo = exigirTexto(p.escopo, "Escopo da concessão obrigatório.");
  const justificativa = exigirTexto(p.justificativa, "Justificativa obrigatória.");
  const inicio = exigirData(p.inicio, "Data de início inválida.");
  const fim = exigirData(p.fim, "Data de término inválida.");
  if (fim < inicio) {
    throw erro("E-VAL", "O término da concessão não pode ser anterior ao início.");
  }
  if (p.beneficiarioId === sessao.profissionalId) {
    throw erro("E-PERM", "Autoconcessão recusada.");
  }
  const solicitanteId = p.solicitanteId?.trim() || null;
  if (solicitanteId === sessao.profissionalId) {
    throw erro("E-PERM", "Segregação de função: quem solicitou a concessão não pode aprová-la nem recusá-la.");
  }
  if (solicitanteId && solicitanteId === p.beneficiarioId) {
    throw erro("E-PERM", "Ninguém pode solicitar concessão para si mesmo.");
  }
  const { papel, situacao } = papelESituacao(p);

  const operacao = "concessao.extraordinaria";
  return transacao(db, async (tx) => {
    const prev = await lerChaveOperacao<ResultadoConcessaoExtraordinaria>(
      tx,
      chave,
      operacao,
      sessao.profissionalId,
    );
    if (prev) return prev;

    // Primeira versão: é a própria raiz do histórico (D-03).
    const r = await tx.query<{ id: string }>(
      `WITH novo AS (SELECT gen_random_uuid() AS id)
       INSERT INTO concessao_extraordinaria (id, raiz_id, beneficiario_id, decidido_por, solicitante_id, aprovado_por,
                                             escopo, justificativa, inicio, fim, papel, situacao, encerrada_em)
       SELECT id, id, $1, $2, $3, $2, $4, $5, $6::date, $7::date, $8, $9,
              CASE WHEN $9 = 'Ativo' THEN NULL ELSE now() END
         FROM novo RETURNING id`,
      [p.beneficiarioId, sessao.profissionalId, solicitanteId, escopo, justificativa, inicio, fim, papel, situacao],
    );

    const res: ResultadoConcessaoExtraordinaria = {
      concessaoId: r.rows[0].id,
      repetida: false,
    };
    await gravarChaveEAuditoria(tx, chave, operacao, sessao.profissionalId, res, {
      entidade: "concessao_extraordinaria",
      entidadeId: res.concessaoId,
      versaoAntes: null,
      versaoDepois: 1,
      categoria: "A",
      referencias: {
        beneficiarioId: p.beneficiarioId,
        escopo,
        inicio,
        fim,
      },
    });
    return res;
  });
}
