/**
 * F1.3 · LF-01B: gestão de contas por procedimento administrativo auditado
 * (D2; E5 v1.6, linha "Contas (LF-01B)"). Sem tela na V1.0.
 *
 * A Direção decide e registra o pedido; a gestão técnica executa este
 * serviço pelo comando `tools/lf01b.mts`. Ninguém atribui competência a si
 * mesmo, e a gestão técnica não decide nada por iniciativa própria.
 *
 * Toda operação, numa única transação:
 * - chave de operação (repetir devolve o resultado anterior, sem gravar);
 * - decisor com competência vigente de Direção. Exceção única, a carga
 *   inicial: enquanto nenhuma conta tem competência de Direção, a primeira
 *   conta de Direção é criada com decisor identificado e o registro de
 *   auditoria marca `cargaInicial`;
 * - versão esperada da conta nas alterações (E-VER);
 * - revogação imediata das sessões em bloqueio, encerramento e redefinição
 *   do segundo fator;
 * - auditoria referencial (categoria A), sem e-mail, nome ou outro conteúdo;
 *   data e hora do servidor.
 */
import type pg from "pg";
import { transacao, type Executor } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import { ehCompetencia, type Competencia } from "../identidade/competencias.ts";

export interface PedidoLF01B {
  /** Única por pedido; repetir não grava de novo. */
  chaveOperacao: string;
  /** Profissional da Direção que decidiu o pedido. */
  decididoPor: string;
  /** Referência do pedido registrado pela Direção (sem conteúdo pessoal). */
  referencia?: string;
}

export interface ResultadoConta {
  contaId: string;
  versao: number;
  situacao: "ativa" | "bloqueada" | "encerrada";
  repetida: boolean;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Operacao =
  | "conta.lf-01b.criar"
  | "conta.lf-01b.situacao"
  | "conta.lf-01b.competencia-atribuir"
  | "conta.lf-01b.competencia-encerrar"
  | "conta.lf-01b.segundo-fator-redefinir";

async function comChave(
  db: pg.Pool,
  operacao: Operacao,
  p: PedidoLF01B,
  fn: (tx: Executor) => Promise<Omit<ResultadoConta, "repetida">>,
): Promise<ResultadoConta> {
  if (!p?.chaveOperacao?.trim())
    throw erro("E-VAL", "Chave de operação ausente.");
  if (!p.decididoPor) throw erro("E-VAL", "Informe quem decidiu o pedido.");
  return transacao(db, async (tx) => {
    const anterior = await tx.query<{
      operacao: string;
      ator_id: string;
      resultado: ResultadoConta;
    }>(
      `SELECT operacao, ator_id, resultado FROM chave_operacao WHERE chave = $1`,
      [p.chaveOperacao],
    );
    if (anterior.rowCount) {
      const a = anterior.rows[0];
      if (a.operacao !== operacao || a.ator_id !== p.decididoPor)
        throw erro("E-DUP", "Chave de operação já usada em outra operação.");
      return { ...a.resultado, repetida: true };
    }
    const r = await fn(tx);
    const resultado: ResultadoConta = { ...r, repetida: false };
    await tx.query(
      `INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`,
      [p.chaveOperacao, operacao, p.decididoPor, JSON.stringify(resultado)],
    );
    return resultado;
  });
}

/** O decisor precisa ter competência vigente de Direção, salvo carga inicial.
 * Também usada pelas configurações do INT-01 (vínculos e mapeamento). */
export async function conferirDecisor(
  tx: Executor,
  decididoPor: string,
  permiteCargaInicial: boolean,
): Promise<{ cargaInicial: boolean }> {
  const existe = await tx.query(`SELECT 1 FROM profissional WHERE id = $1`, [
    decididoPor,
  ]);
  if (!existe.rowCount) throw erro("E-VAL", "Decisor não encontrado.");
  // Serializa as decisões de Direção (carga inicial concorrente).
  await tx.query(`SELECT pg_advisory_xact_lock(hashtext('lf-01b-direcao'))`);
  const direcao = await tx.query<{ profissional_id: string }>(
    `SELECT c.profissional_id FROM competencia_conta k JOIN conta c ON c.id = k.conta_id
      WHERE k.competencia = 'direcao' AND c.situacao = 'ativa'
        AND k.inicio <= larmonia_hoje() AND (k.fim IS NULL OR k.fim >= larmonia_hoje())`,
  );
  if (direcao.rows.some((r) => r.profissional_id === decididoPor))
    return { cargaInicial: false };
  if (!direcao.rowCount && permiteCargaInicial) return { cargaInicial: true };
  throw erro(
    "E-PERM",
    "O pedido precisa ser decidido por quem tem competência vigente de Direção.",
  );
}

async function lerConta(tx: Executor, contaId: string, versaoEsperada: number) {
  const c = await tx.query<{
    profissional_id: string;
    situacao: ResultadoConta["situacao"];
    versao: number;
  }>(
    `SELECT profissional_id, situacao, versao FROM conta WHERE id = $1 FOR UPDATE`,
    [contaId],
  );
  if (!c.rowCount) throw erro("E-VAL", "Conta não encontrada.");
  const conta = c.rows[0];
  if (conta.versao !== versaoEsperada)
    throw erro(
      "E-VER",
      "A conta mudou depois da leitura. Confira a situação atual antes de repetir o pedido.",
    );
  return conta;
}

const semAutoatribuicao = (decididoPor: string, profissionalId: string) => {
  if (decididoPor === profissionalId)
    throw erro(
      "E-PERM",
      "Ninguém decide pedido sobre a própria conta ou competência.",
    );
};

async function avancarVersao(tx: Executor, contaId: string, versao: number) {
  await tx.query(
    `UPDATE conta SET versao = $2, atualizado_em = now() WHERE id = $1`,
    [contaId, versao + 1],
  );
  return versao + 1;
}

const auditar = (
  tx: Executor,
  p: PedidoLF01B,
  operacao: Operacao,
  contaId: string,
  antes: number | null,
  depois: number,
  referencias: Record<string, unknown>,
) =>
  tx.query(
    `SELECT registrar_auditoria($1, $2, 'conta', $3, $4, $5, 'A', $6)`,
    [
      p.decididoPor,
      operacao,
      contaId,
      antes,
      depois,
      JSON.stringify({
        executor: "gestao-tecnica",
        ...(p.referencia ? { pedido: p.referencia } : {}),
        ...referencias,
      }),
    ],
  );

const revogarSessoes = (tx: Executor, contaId: string) =>
  tx.query(`DELETE FROM sessao WHERE conta_id = $1`, [contaId]);

// ---------------------------------------------------------------------------

export interface NovaConta {
  profissionalId: string;
  /** Nome de exibição na sessão. Fictício em desenvolvimento. */
  nome: string;
  email: string;
  competencias: Competencia[];
}

/** Cria a conta individual, sem senha: o acesso começa pelo convite. */
export async function criarConta(db: pg.Pool, p: PedidoLF01B, n: NovaConta) {
  const email = n?.email?.trim().toLowerCase() ?? "";
  if (!EMAIL.test(email)) throw erro("E-VAL", "Informe um e-mail válido.");
  if (!n.nome?.trim()) throw erro("E-VAL", "Informe o nome de exibição.");
  if (!n.profissionalId) throw erro("E-VAL", "Informe o profissional.");
  const competencias = [...new Set(n.competencias ?? [])];
  if (!competencias.length || !competencias.every(ehCompetencia))
    throw erro("E-VAL", "Informe ao menos uma competência válida.");
  semAutoatribuicao(p.decididoPor, n.profissionalId);
  return comChave(db, "conta.lf-01b.criar", p, async (tx) => {
    const { cargaInicial } = await conferirDecisor(
      tx,
      p.decididoPor,
      competencias.includes("direcao"),
    );
    const prof = await tx.query(`SELECT 1 FROM profissional WHERE id = $1`, [
      n.profissionalId,
    ]);
    if (!prof.rowCount) throw erro("E-VAL", "Profissional não encontrado.");
    const ja = await tx.query(
      `SELECT 1 FROM conta WHERE profissional_id = $1 OR email = $2`,
      [n.profissionalId, email],
    );
    if (ja.rowCount)
      throw erro(
        "E-VAL",
        "Já existe conta para este profissional ou com este e-mail.",
      );
    const c = await tx.query<{ id: string }>(
      `INSERT INTO conta (profissional_id, nome, email) VALUES ($1, $2, $3) RETURNING id`,
      [n.profissionalId, n.nome.trim(), email],
    );
    const contaId = c.rows[0].id;
    for (const k of competencias)
      await tx.query(
        `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio)
         VALUES ($1, $2, $3, larmonia_hoje())`,
        [contaId, k, p.decididoPor],
      );
    await auditar(tx, p, "conta.lf-01b.criar", contaId, null, 1, {
      competencias,
      ...(cargaInicial ? { cargaInicial: true } : {}),
    });
    return { contaId, versao: 1, situacao: "ativa" };
  });
}

export interface MudancaSituacao {
  contaId: string;
  versaoEsperada: number;
  situacao: ResultadoConta["situacao"];
}

/** Bloqueia, reativa (só de bloqueada) ou encerra a conta. */
export async function alterarSituacao(
  db: pg.Pool,
  p: PedidoLF01B,
  m: MudancaSituacao,
) {
  if (!["ativa", "bloqueada", "encerrada"].includes(m?.situacao))
    throw erro("E-VAL", "Situação inválida.");
  return comChave(db, "conta.lf-01b.situacao", p, async (tx) => {
    await conferirDecisor(tx, p.decididoPor, false);
    const conta = await lerConta(tx, m.contaId, m.versaoEsperada);
    semAutoatribuicao(p.decididoPor, conta.profissional_id);
    if (conta.situacao === "encerrada")
      throw erro("E-VAL", "Conta encerrada não muda de situação.");
    if (conta.situacao === m.situacao)
      throw erro("E-VAL", "A conta já está nesta situação.");
    await tx.query(`UPDATE conta SET situacao = $2 WHERE id = $1`, [
      m.contaId,
      m.situacao,
    ]);
    if (m.situacao === "encerrada")
      await tx.query(
        `UPDATE competencia_conta SET fim = larmonia_hoje() - 1
          WHERE conta_id = $1 AND fim IS NULL AND inicio <= larmonia_hoje()`,
        [m.contaId],
      );
    if (m.situacao !== "ativa") await revogarSessoes(tx, m.contaId);
    const versao = await avancarVersao(tx, m.contaId, conta.versao);
    await auditar(tx, p, "conta.lf-01b.situacao", m.contaId, conta.versao, versao, {
      de: conta.situacao,
      para: m.situacao,
    });
    return { contaId: m.contaId, versao, situacao: m.situacao };
  });
}

export interface MudancaCompetencia {
  contaId: string;
  versaoEsperada: number;
  competencia: Competencia;
}

export async function atribuirCompetencia(
  db: pg.Pool,
  p: PedidoLF01B,
  m: MudancaCompetencia,
) {
  if (!ehCompetencia(m?.competencia))
    throw erro("E-VAL", "Competência inválida.");
  return comChave(db, "conta.lf-01b.competencia-atribuir", p, async (tx) => {
    await conferirDecisor(tx, p.decididoPor, false);
    const conta = await lerConta(tx, m.contaId, m.versaoEsperada);
    semAutoatribuicao(p.decididoPor, conta.profissional_id);
    if (conta.situacao !== "ativa")
      throw erro("E-VAL", "Só conta ativa recebe competência.");
    const aberta = await tx.query(
      `SELECT 1 FROM competencia_conta WHERE conta_id = $1 AND competencia = $2 AND fim IS NULL`,
      [m.contaId, m.competencia],
    );
    if (aberta.rowCount)
      throw erro("E-VAL", "A conta já tem esta competência em vigor.");
    await tx.query(
      `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio)
       VALUES ($1, $2, $3, larmonia_hoje())`,
      [m.contaId, m.competencia, p.decididoPor],
    );
    const versao = await avancarVersao(tx, m.contaId, conta.versao);
    await auditar(
      tx,
      p,
      "conta.lf-01b.competencia-atribuir",
      m.contaId,
      conta.versao,
      versao,
      { competencia: m.competencia },
    );
    return { contaId: m.contaId, versao, situacao: conta.situacao };
  });
}

export async function encerrarCompetencia(
  db: pg.Pool,
  p: PedidoLF01B,
  m: MudancaCompetencia,
) {
  if (!ehCompetencia(m?.competencia))
    throw erro("E-VAL", "Competência inválida.");
  return comChave(db, "conta.lf-01b.competencia-encerrar", p, async (tx) => {
    await conferirDecisor(tx, p.decididoPor, false);
    const conta = await lerConta(tx, m.contaId, m.versaoEsperada);
    semAutoatribuicao(p.decididoPor, conta.profissional_id);
    // Fim = ontem: deixa de valer na hora (fim é o último dia de vigência).
    // Concedida hoje, fica com fim = inicio - 1, isto é, anulada.
    const r = await tx.query(
      `UPDATE competencia_conta SET fim = larmonia_hoje() - 1
        WHERE conta_id = $1 AND competencia = $2 AND fim IS NULL AND inicio <= larmonia_hoje()`,
      [m.contaId, m.competencia],
    );
    if (!r.rowCount)
      throw erro("E-VAL", "A conta não tem esta competência em vigor.");
    // Quem perde competência perde as sessões abertas com ela.
    await revogarSessoes(tx, m.contaId);
    const versao = await avancarVersao(tx, m.contaId, conta.versao);
    await auditar(
      tx,
      p,
      "conta.lf-01b.competencia-encerrar",
      m.contaId,
      conta.versao,
      versao,
      { competencia: m.competencia },
    );
    return { contaId: m.contaId, versao, situacao: conta.situacao };
  });
}

/** Troca de aparelho ou perda do autenticador: remove o segundo fator e as
 * sessões. A pessoa configura de novo no próximo acesso. */
export async function redefinirSegundoFator(
  db: pg.Pool,
  p: PedidoLF01B,
  m: { contaId: string; versaoEsperada: number },
) {
  return comChave(db, "conta.lf-01b.segundo-fator-redefinir", p, async (tx) => {
    await conferirDecisor(tx, p.decididoPor, false);
    const conta = await lerConta(tx, m.contaId, m.versaoEsperada);
    semAutoatribuicao(p.decididoPor, conta.profissional_id);
    await tx.query(`DELETE FROM segundo_fator WHERE conta_id = $1`, [m.contaId]);
    await tx.query(
      `UPDATE conta SET segundo_fator_ativo = false WHERE id = $1`,
      [m.contaId],
    );
    await revogarSessoes(tx, m.contaId);
    const versao = await avancarVersao(tx, m.contaId, conta.versao);
    await auditar(
      tx,
      p,
      "conta.lf-01b.segundo-fator-redefinir",
      m.contaId,
      conta.versao,
      versao,
      {},
    );
    return { contaId: m.contaId, versao, situacao: conta.situacao };
  });
}
