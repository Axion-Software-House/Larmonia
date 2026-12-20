/**
 * F1.4 · Política central de autorização no servidor (deny-by-default).
 *
 * Fontes:
 * - E5_MATRIZ_PERMISSOES_V1.6.md (perfis, categorias A..E, vigências)
 * - PS-06, GOV-02, A-01 (impedimento mantém leitura da Direção, bloqueia mérito)
 * - CT-15, CT-21 (designação excepcional restrita à situação e vigência)
 * - RQ-29 e RQ-30 (negativos e anti-inferência)
 *
 * Regras invariáveis:
 * - Identidade e competências vêm exclusivamente de `SessaoPortal` (nunca de parâmetros do cliente).
 * - Datas de vigência são comparadas com `larmonia_hoje()` do servidor PostgreSQL.
 * - Falha de sessão/MFA -> E-AUT; falha de permissão -> E-PERM com mensagem neutra.
 */
import type { Executor } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import { exigeSegundoFator, type Competencia } from "../identidade/competencias.ts";
import type { SessaoPortal } from "../identidade/sessao.ts";
import { jornadaNoEscopoDoCoordenador } from "../servicos/escopo-nucleos.ts";

export type CategoriaInformacao = "A" | "B" | "C1" | "C2" | "C3" | "D" | "E";

export interface AlvoLeitura {
  categoria: CategoriaInformacao;
  jornadaId?: string;
  autorId?: string;
  /** Obrigatória para categoria C3 (LF: leitura com finalidade declarada). */
  finalidade?: string;
  /** Identificador de situação para auditar/verificar escopo pontual. */
  situacaoId?: string;
}

const MSG_NEGADA = "Acesso não autorizado.";

/** Garante sessão ativa e o segundo fator das competências que o exigem. */
export function garantirSessaoApta(sessao: SessaoPortal | null | undefined): asserts sessao is SessaoPortal {
  if (!sessao || !sessao.contaId || !sessao.profissionalId) {
    throw erro("E-AUT", "Entre no Portal para continuar.");
  }
  if (exigeSegundoFator(sessao.competencias) && !sessao.segundoFatorAtivo) {
    throw erro("E-AUT", "Ative o segundo fator de autenticação para continuar.");
  }
}

export function temCompetencia(sessao: SessaoPortal, comp: Competencia): boolean {
  return sessao.competencias.includes(comp);
}

/** Exige ao menos uma das competências listadas; nega por padrão com E-PERM. */
export function exigirCompetencia(
  sessao: SessaoPortal,
  permitidas: readonly Competencia[],
): void {
  garantirSessaoApta(sessao);
  if (!permitidas.some((c) => sessao.competencias.includes(c))) {
    throw erro("E-PERM", MSG_NEGADA);
  }
}

/** Verifica se o profissional é titular ou substituto vigente da Jornada na data do servidor. */
export async function professorVigenteNaJornada(
  db: Executor,
  profissionalId: string,
  jornadaId: string,
): Promise<boolean> {
  const r = await db.query(
    `SELECT 1 FROM periodo_titularidade
      WHERE jornada_id = $1
        AND profissional_id = $2
        AND tipo IN ('titular', 'substituicao')
        AND inicio <= larmonia_hoje()
        AND (fim IS NULL OR fim >= larmonia_hoje())
      LIMIT 1`,
    [jornadaId, profissionalId],
  );
  return (r.rowCount ?? 0) > 0;
}

/** Verifica se existe concessão extraordinária vigente (relógio do servidor). */
export async function possuiConcessaoVigente(
  db: Executor,
  profissionalId: string,
  escopo: string,
): Promise<boolean> {
  const r = await db.query(
    `SELECT 1 FROM concessao_extraordinaria
      WHERE beneficiario_id = $1
        AND escopo = $2
        AND situacao = 'Ativo'
        AND aprovado_por IS NOT NULL
        AND encerrada_em IS NULL
        AND inicio <= larmonia_hoje()
        AND fim >= larmonia_hoje()
      LIMIT 1`,
    [profissionalId, escopo],
  );
  return (r.rowCount ?? 0) > 0;
}

/** Verifica se há impedimento ativo para o profissional na situação informada. */
export async function possuiImpedimentoAtivo(
  db: Executor,
  situacaoId: string,
  profissionalId: string,
): Promise<boolean> {
  const r = await db.query(
    `SELECT 1 FROM impedimento
      WHERE situacao_id = $1
        AND profissional_id = $2
        AND ativo = true
      LIMIT 1`,
    [situacaoId, profissionalId],
  );
  return (r.rowCount ?? 0) > 0;
}

/** Verifica se o profissional foi acionado por designação excepcional vigente para a situação. */
export async function possuiAcionamentoVigente(
  db: Executor,
  situacaoId: string,
  profissionalId: string,
  competenciaExigida?: Competencia,
): Promise<boolean> {
  const r = await db.query<{ competencias_autorizadas: string[] }>(
    `SELECT i.competencias_autorizadas
       FROM acionamento_designacao a
       JOIN instrumento_designacao i ON i.id = a.instrumento_id
       JOIN situacao_institucional s ON s.id = a.situacao_id
      WHERE a.situacao_id = $1
        AND a.atuante_id = $2
        AND a.ativo = true
        AND s.estado = 'acionada'
        AND i.estado = 'vigente'
        AND i.inicio <= larmonia_hoje()
        AND i.fim >= larmonia_hoje()
      LIMIT 1`,
    [situacaoId, profissionalId],
  );
  if (!r.rowCount) return false;
  if (!competenciaExigida) return true;
  return r.rows[0].competencias_autorizadas.includes(competenciaExigida);
}

async function registrarAuditoriaLeitura(
  db: Executor,
  sessao: SessaoPortal,
  operacao: string,
  entidade: string,
  entidadeId: string,
  categoria: CategoriaInformacao,
  referencias: Record<string, unknown>,
): Promise<void> {
  await db.query(
    `SELECT registrar_auditoria($1, $2, $3, $4, NULL, NULL, $5, $6::jsonb)`,
    [
      sessao.profissionalId,
      operacao,
      entidade,
      entidadeId,
      categoria,
      JSON.stringify(referencias),
    ],
  );
}

/**
 * Autoriza leitura conforme a Matriz E5 v1.6.
 * - C1 pela Direção registra leitura técnica (LR).
 * - C3 exige finalidade declarada e registra leitura com finalidade (LF).
 * - E (planejamento privado) é exclusivo do autor; Direção e Coordenação recebem E-PERM.
 * - Mensagens de erro nunca revelam se um registro fora do escopo existe (RQ-30).
 */
export async function autorizarLeituraCategoria(
  db: Executor,
  sessao: SessaoPortal,
  alvo: AlvoLeitura,
): Promise<void> {
  garantirSessaoApta(sessao);

  switch (alvo.categoria) {
    case "E": {
      if (!alvo.autorId || alvo.autorId !== sessao.profissionalId) {
        throw erro("E-PERM", MSG_NEGADA);
      }
      if (!temCompetencia(sessao, "professor")) {
        throw erro("E-PERM", MSG_NEGADA);
      }
      return;
    }

    case "C2": {
      // GOV-02 / A-01 art. 4º: acesso integral e equivalente para as duas diretoras,
      // mantido mesmo em caso de impedimento (impedimento atinge só decisão/mérito).
      if (temCompetencia(sessao, "direcao")) return;
      if (
        alvo.situacaoId &&
        (await possuiAcionamentoVigente(db, alvo.situacaoId, sessao.profissionalId, "direcao"))
      ) {
        return;
      }
      throw erro("E-PERM", MSG_NEGADA);
    }

    case "C1": {
      if (temCompetencia(sessao, "direcao")) {
        if (alvo.jornadaId) {
          await registrarAuditoriaLeitura(
            db,
            sessao,
            "leitura.c1.direcao",
            "jornada",
            alvo.jornadaId,
            "C1",
            { perfil: "direcao" },
          );
        }
        return;
      }
      if (
        temCompetencia(sessao, "coordenacao") &&
        alvo.jornadaId &&
        (await jornadaNoEscopoDoCoordenador(db, sessao.profissionalId, alvo.jornadaId))
      ) {
        return;
      }
      throw erro("E-PERM", MSG_NEGADA);
    }

    case "C3": {
      const finalidade = alvo.finalidade?.trim();
      if (!finalidade) {
        throw erro("E-VAL", "Finalidade declarada obrigatória para leitura de dado C3.");
      }
      const permitido =
        temCompetencia(sessao, "direcao") ||
        (temCompetencia(sessao, "coordenacao") &&
          !!alvo.jornadaId &&
          (await jornadaNoEscopoDoCoordenador(db, sessao.profissionalId, alvo.jornadaId)));
      if (!permitido) {
        throw erro("E-PERM", MSG_NEGADA);
      }
      await registrarAuditoriaLeitura(
        db,
        sessao,
        "leitura.c3.finalidade",
        alvo.jornadaId ? "jornada" : "sistema",
        alvo.jornadaId ?? sessao.profissionalId,
        "C3",
        { finalidade },
      );
      return;
    }

    case "B": {
      if (!alvo.jornadaId) throw erro("E-PERM", MSG_NEGADA);
      if (temCompetencia(sessao, "direcao")) return;
      if (
        temCompetencia(sessao, "coordenacao") &&
        (await jornadaNoEscopoDoCoordenador(db, sessao.profissionalId, alvo.jornadaId))
      ) {
        return;
      }
      if (
        temCompetencia(sessao, "professor") &&
        (await professorVigenteNaJornada(db, sessao.profissionalId, alvo.jornadaId))
      ) {
        return;
      }
      if (await possuiConcessaoVigente(db, sessao.profissionalId, `jornada:${alvo.jornadaId}`)) {
        return;
      }
      throw erro("E-PERM", MSG_NEGADA);
    }

    case "A": {
      if (
        temCompetencia(sessao, "direcao") ||
        temCompetencia(sessao, "coordenacao") ||
        temCompetencia(sessao, "professor")
      ) {
        return;
      }
      throw erro("E-PERM", MSG_NEGADA);
    }

    case "D": {
      if (
        temCompetencia(sessao, "direcao") ||
        temCompetencia(sessao, "coordenacao") ||
        (alvo.autorId && alvo.autorId === sessao.profissionalId)
      ) {
        return;
      }
      throw erro("E-PERM", MSG_NEGADA);
    }
  }
}

/**
 * Autoriza escrita em Jornada:
 * - "gestao" (ex.: ESC-36 troca/substituição): Direção ou Coordenação com o núcleo vigente.
 * - "pedagogica" (ex.: registro de aula): Direção, Coordenação do núcleo ou Professor vigente.
 */
export async function autorizarEscritaJornada(
  db: Executor,
  sessao: SessaoPortal,
  jornadaId: string,
  modo: "pedagogica" | "gestao",
): Promise<void> {
  garantirSessaoApta(sessao);
  if (temCompetencia(sessao, "direcao")) return;
  if (
    temCompetencia(sessao, "coordenacao") &&
    (await jornadaNoEscopoDoCoordenador(db, sessao.profissionalId, jornadaId))
  ) {
    return;
  }
  if (
    modo === "pedagogica" &&
    temCompetencia(sessao, "professor") &&
    (await professorVigenteNaJornada(db, sessao.profissionalId, jornadaId))
  ) {
    return;
  }
  throw erro("E-PERM", MSG_NEGADA);
}

/**
 * Autoriza decisão de mérito em situação institucional (CT-15 / PS-06 / A-01).
 * - Diretora impedida mantém leitura (GOV-02), mas recebe E-PERM ao tentar decidir/aprovar/encerrar mérito.
 * - Situação em `pendente_encaminhamento` (duas diretoras impedidas) bloqueia decisão ordinária até CT-21.
 */
export async function autorizarDecisaoMerito(
  db: Executor,
  sessao: SessaoPortal,
  situacaoId: string,
): Promise<void> {
  garantirSessaoApta(sessao);
  const sit = await db.query<{ estado: string }>(
    `SELECT estado FROM situacao_institucional WHERE id = $1`,
    [situacaoId],
  );
  if (!sit.rowCount) throw erro("E-PERM", MSG_NEGADA);
  const estado = sit.rows[0].estado;
  if (estado === "encerrada_administrativamente") {
    throw erro("E-PERM", MSG_NEGADA);
  }
  if (await possuiImpedimentoAtivo(db, situacaoId, sessao.profissionalId)) {
    throw erro("E-PERM", "Há impedimento registrado para esta decisão.");
  }
  if (estado === "pendente_encaminhamento") {
    throw erro("E-PERM", "Situação pendente de encaminhamento institucional.");
  }
  if (estado === "acionada") {
    const acionada = await possuiAcionamentoVigente(db, situacaoId, sessao.profissionalId);
    if (acionada || temCompetencia(sessao, "direcao")) return;
    throw erro("E-PERM", MSG_NEGADA);
  }
  if (temCompetencia(sessao, "direcao")) return;
  throw erro("E-PERM", MSG_NEGADA);
}

export interface JornadaListada {
  id: string;
  pessoaId: string;
  pessoaNome: string;
  nucleoId: string;
  descricao: string;
  etapa: string | null;
}

/**
 * Listagem/busca de Jornadas filtrada estritamente pelo escopo da sessão no servidor (RQ-30).
 * Busca por homônimo (ex.: nome da pessoa) nunca revela Jornada de outro professor ou outro núcleo.
 */
export async function listarJornadasAutorizadas(
  db: Executor,
  sessao: SessaoPortal,
  filtroPessoaNome?: string,
): Promise<JornadaListada[]> {
  garantirSessaoApta(sessao);
  const termo = filtroPessoaNome?.trim() ? `%${filtroPessoaNome.trim()}%` : null;

  if (temCompetencia(sessao, "direcao")) {
    const r = await db.query<JornadaListada>(
      `SELECT j.id, j.pessoa_id AS "pessoaId", p.nome AS "pessoaNome",
              j.nucleo_id AS "nucleoId", j.descricao, j.etapa
         FROM jornada j
         JOIN pessoa p ON p.id = j.pessoa_id
        WHERE ($1::text IS NULL OR p.nome ILIKE $1)
        ORDER BY p.nome, j.id`,
      [termo],
    );
    return r.rows;
  }

  if (temCompetencia(sessao, "coordenacao")) {
    const r = await db.query<JornadaListada>(
      `SELECT DISTINCT j.id, j.pessoa_id AS "pessoaId", p.nome AS "pessoaNome",
              j.nucleo_id AS "nucleoId", j.descricao, j.etapa
         FROM jornada j
         JOIN pessoa p ON p.id = j.pessoa_id
         JOIN atribuicao_nucleo a ON a.nucleo_id = j.nucleo_id
        WHERE a.profissional_id = $1
          AND a.inicio <= larmonia_hoje()
          AND (a.fim IS NULL OR a.fim >= larmonia_hoje())
          AND ($2::text IS NULL OR p.nome ILIKE $2)
        ORDER BY p.nome, j.id`,
      [sessao.profissionalId, termo],
    );
    return r.rows;
  }

  if (temCompetencia(sessao, "professor")) {
    const r = await db.query<JornadaListada>(
      `SELECT DISTINCT j.id, j.pessoa_id AS "pessoaId", p.nome AS "pessoaNome",
              j.nucleo_id AS "nucleoId", j.descricao, j.etapa
         FROM jornada j
         JOIN pessoa p ON p.id = j.pessoa_id
         JOIN periodo_titularidade pt ON pt.jornada_id = j.id
        WHERE pt.profissional_id = $1
          AND pt.tipo IN ('titular', 'substituicao')
          AND pt.inicio <= larmonia_hoje()
          AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())
          AND ($2::text IS NULL OR p.nome ILIKE $2)
        ORDER BY p.nome, j.id`,
      [sessao.profissionalId, termo],
    );
    return r.rows;
  }

  return [];
}
