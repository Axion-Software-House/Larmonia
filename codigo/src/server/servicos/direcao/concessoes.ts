/**
 * D-03 · Governança de Acessos: concessões extraordinárias (D14; DI-06;
 * DI-07, incluindo pendências 2 e 5 liberadas pela Direção em 11/12/2026).
 *
 * - Solicitação (`solicitarConcessao`): Coordenação ou Direção solicitam
 *   nova concessão, que nasce como `Solicitada` (sem efeito autorizador até
 *   aprovação) e com `solicitante_id = sessao.profissionalId`. Vedada
 *   autossolicitação.
 * - Decisão (`decidirConcessao`): somente a Direção aprova (`Ativo`) ou
 *   recusa (`Recusada`) uma solicitação pendente, em nova versão imutável,
 *   com segregação estrita (`solicitante_id !== sessao.profissionalId`),
 *   vedação à autoconcessão e respeito ao impedimento CT-15 (`concessao:<raiz>`).
 * - Lista (`listarConcessoes`, só a Direção): versões a partir da raiz,
 *   beneficiário identificado, solicitante e aprovador, impedimentos e
 *   flags `podeDecidir` e `podeAprovar`.
 * - Nova versão (`novaVersaoConcessao`): alteração de concessão já decidida
 *   (Ativo/Revogado/Encerrado), com versão esperada e segregação caso tente
 *   manter/reativar como `Ativo` pelo próprio solicitante.
 */
import type pg from "pg";
import { autorizarDecisaoMerito, garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro, ErroServico } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { NEGADO, textoObrigatorio } from "../coordenacao/comum.ts";
import { PAPEIS_CONCESSAO, papelESituacao } from "../impedimento.ts";
import { comChaveOperacao } from "../professor/comum.ts";

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const SEGREGACAO_MSG =
  "Segregação de função: quem solicitou a concessão não pode aprová-la nem recusá-la.";

function exigirDirecao(sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
}

/** Situação institucional da concessão (criada no primeiro uso). */
export async function situacaoDaConcessao(tx: Executor, raizId: string): Promise<string> {
  const ref = "concessao:" + raizId;
  await tx.query(
    `INSERT INTO situacao_institucional (referencia, tipo) VALUES ($1, 'esc-42') ON CONFLICT (referencia) DO NOTHING`,
    [ref],
  );
  return (await tx.query<{ id: string }>(`SELECT id FROM situacao_institucional WHERE referencia = $1`, [ref])).rows[0].id;
}

export interface VersaoConcessao {
  versao: number;
  papel: string | null;
  escopo: string;
  justificativa: string;
  inicio: string;
  fim: string;
  situacao: string;
  autorNome: string;
  registradoEm: string;
  encerradaEm: string | null;
}

export interface ConcessaoLida {
  /** Identificador da concessão (raiz do histórico). */
  id: string;
  beneficiario: { id: string; nome: string };
  solicitante: { id: string; nome: string } | null;
  aprovador: { id: string; nome: string } | null;
  versao: number;
  versoes: VersaoConcessao[];
  situacaoInstitucional: string;
  impedimentos: {
    id: string;
    profissionalId: string;
    nome: string;
    motivo: string;
    registradoPorNome: string;
    registradoEm: string;
  }[];
  podeDecidir: boolean;
  motivoSemDecisao: string;
  podeAprovar: boolean;
  motivoSemAprovacao: string;
  /** Versão da situação institucional: enviar no impedimento. */
  versaoSituacao: number;
}

export async function listarConcessoes(db: pg.Pool, sessao: SessaoPortal) {
  exigirDirecao(sessao);
  const r = (
    await db.query<
      VersaoConcessao & {
        raiz: string;
        beneficiarioId: string;
        beneficiarioNome: string;
        solicitanteId: string | null;
        solicitanteNome: string | null;
        aprovadorId: string | null;
        aprovadorNome: string | null;
      }
    >(
      `SELECT c.raiz_id AS raiz, c.beneficiario_id AS "beneficiarioId", b.nome_exibicao AS "beneficiarioNome",
              c.solicitante_id AS "solicitanteId", s.nome_exibicao AS "solicitanteNome",
              c.aprovado_por AS "aprovadorId", a.nome_exibicao AS "aprovadorNome",
              c.versao, c.papel, c.escopo, c.justificativa, c.inicio::text AS inicio, c.fim::text AS fim, c.situacao,
              d.nome_exibicao AS "autorNome",
              to_char(c.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm",
              to_char(c.encerrada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "encerradaEm"
         FROM concessao_extraordinaria c
         JOIN profissional b ON b.id = c.beneficiario_id
         JOIN profissional d ON d.id = c.decidido_por
         LEFT JOIN profissional s ON s.id = c.solicitante_id
         LEFT JOIN profissional a ON a.id = c.aprovado_por
        ORDER BY b.nome_exibicao, c.raiz_id, c.versao DESC`,
    )
  ).rows;
  const out: ConcessaoLida[] = [];
  for (const {
    raiz,
    beneficiarioId,
    beneficiarioNome,
    solicitanteId,
    solicitanteNome,
    aprovadorId,
    aprovadorNome,
    ...v
  } of r) {
    let c = out.find((x) => x.id === raiz);
    if (!c) {
      const sit = (
        await db.query<{ id: string; estado: string; versao: number }>(
          `SELECT id, estado, versao FROM situacao_institucional WHERE referencia = $1`,
          ["concessao:" + raiz],
        )
      ).rows[0];
      const impedimentos = sit
        ? (
            await db.query<ConcessaoLida["impedimentos"][number]>(
              `SELECT i.id, i.profissional_id AS "profissionalId", p.nome_exibicao AS nome, i.motivo,
                      r.nome_exibicao AS "registradoPorNome",
                      to_char(i.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
                 FROM impedimento i JOIN profissional p ON p.id = i.profissional_id
                 JOIN profissional r ON r.id = i.registrado_por
                WHERE i.situacao_id = $1 AND i.ativo ORDER BY i.registrado_em`,
              [sit.id],
            )
          ).rows
        : [];
      let podeDecidir = true;
      let motivoSemDecisao = "";
      if (sit)
        try {
          await autorizarDecisaoMerito(db, sessao, sit.id);
        } catch (e) {
          if (!(e instanceof ErroServico)) throw e;
          podeDecidir = false;
          motivoSemDecisao = e.message;
        }

      let podeAprovar = false;
      let motivoSemAprovacao = "";
      if (v.situacao === "Solicitada") {
        if (!podeDecidir) {
          motivoSemAprovacao = motivoSemDecisao;
        } else if (solicitanteId === sessao.profissionalId) {
          motivoSemAprovacao = SEGREGACAO_MSG + " Outra diretora precisa decidir.";
        } else if (beneficiarioId === sessao.profissionalId) {
          motivoSemAprovacao = "Autoconcessão recusada.";
        } else {
          podeAprovar = true;
        }
      }

      out.push(
        (c = {
          id: raiz,
          beneficiario: { id: beneficiarioId, nome: beneficiarioNome },
          solicitante: solicitanteId ? { id: solicitanteId, nome: solicitanteNome ?? "" } : null,
          aprovador: aprovadorId ? { id: aprovadorId, nome: aprovadorNome ?? "" } : null,
          versao: v.versao,
          versoes: [],
          situacaoInstitucional: sit?.estado ?? "aberta",
          impedimentos,
          podeDecidir,
          motivoSemDecisao,
          podeAprovar,
          motivoSemAprovacao,
          versaoSituacao: sit?.versao ?? 0,
        }),
      );
    }
    c.versoes.push(v);
  }
  // Diretoras com conta ativa e competência vigente (destino do impedimento).
  const diretoras = (
    await db.query<{ id: string; nome: string }>(
      `SELECT DISTINCT p.id, p.nome_exibicao AS nome
         FROM profissional p JOIN conta c ON c.profissional_id = p.id AND c.situacao = 'ativa'
         JOIN competencia_conta k ON k.conta_id = c.id AND k.competencia = 'direcao'
          AND k.inicio <= larmonia_hoje() AND (k.fim IS NULL OR k.fim >= larmonia_hoje())
        ORDER BY p.nome_exibicao`,
    )
  ).rows;
  return { concessoes: out, diretoras, eu: sessao.profissionalId };
}

/** Profissionais com conta ativa (destinatários possíveis, homônimos separados). */
export async function listarProfissionaisDaConcessao(db: pg.Pool, sessao: SessaoPortal) {
  exigirDirecao(sessao);
  return (
    await db.query<{ id: string; nome: string }>(
      `SELECT DISTINCT p.id, p.nome_exibicao AS nome
         FROM profissional p JOIN conta c ON c.profissional_id = p.id AND c.situacao = 'ativa'
        ORDER BY p.nome_exibicao, p.id`,
    )
  ).rows;
}

export interface PedidoSolicitacaoConcessao {
  beneficiarioId: string;
  papel: string;
  escopo: string;
  justificativa: string;
  inicio: string;
  fim: string;
  chaveOperacao: string;
}

/**
 * DI-06 / DI-07 (pendências 2 e 5): Coordenação ou Direção solicitam
 * concessão extraordinária. Nasce como `Solicitada` (sem efeito autorizador)
 * e exige aprovação ou recusa por outra integrante da Direção.
 */
export async function solicitarConcessao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoSolicitacaoConcessao,
): Promise<{ concessaoId: string; situacao: "Solicitada"; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "coordenacao") && !temCompetencia(sessao, "direcao")) {
    throw erro("E-PERM", NEGADO);
  }
  const beneficiarioId = textoObrigatorio(p?.beneficiarioId, "Informe o destinatário da concessão.");
  if (beneficiarioId === sessao.profissionalId) {
    throw erro("E-PERM", "Ninguém pode solicitar concessão para si mesmo.");
  }
  if (!p?.papel || !(PAPEIS_CONCESSAO as readonly string[]).includes(p.papel)) {
    throw erro("E-VAL", "Escolha o papel da concessão.");
  }
  const escopo = textoObrigatorio(p?.escopo, "Escopo da concessão obrigatório.");
  const justificativa = textoObrigatorio(p?.justificativa, "Justificativa obrigatória.");
  if (!DATA.test(String(p?.inicio))) throw erro("E-VAL", "Data de início inválida.");
  if (!DATA.test(String(p?.fim))) throw erro("E-VAL", "Data de término inválida.");
  if (p.fim < p.inicio) throw erro("E-VAL", "O término da concessão não pode ser anterior ao início.");
  const ator = sessao.profissionalId;

  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "concessao.solicitar", ator, async () => {
      const benef = await tx.query(
        `SELECT 1 FROM profissional p JOIN conta c ON c.profissional_id = p.id
          WHERE p.id::text = $1 AND c.situacao = 'ativa' LIMIT 1`,
        [beneficiarioId],
      );
      if (!benef.rowCount) throw erro("E-VAL", "Destinatário sem conta ativa no Portal.");

      const r = await tx.query<{ id: string }>(
        `WITH novo AS (SELECT gen_random_uuid() AS id)
         INSERT INTO concessao_extraordinaria (id, raiz_id, beneficiario_id, decidido_por, solicitante_id, aprovado_por,
                                               escopo, justificativa, inicio, fim, papel, situacao, encerrada_em)
         SELECT id, id, $1, $2, $2, NULL, $3, $4, $5::date, $6::date, $7, 'Solicitada', NULL
           FROM novo RETURNING id`,
        [beneficiarioId, ator, escopo, justificativa, p.inicio, p.fim, p.papel],
      );
      const concessaoId = r.rows[0].id;
      await tx.query(
        `SELECT registrar_auditoria($1, 'concessao.solicitar', 'concessao_extraordinaria', $2, NULL, 1, 'A', $3)`,
        [ator, concessaoId, JSON.stringify({ beneficiarioId, escopo, inicio: p.inicio, fim: p.fim })],
      );
      return { concessaoId, situacao: "Solicitada" as const };
    }),
  );
}

export interface PedidoDecisaoConcessao {
  concessaoId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  decisao: "aprovar" | "recusar";
  justificativa: string;
  papel?: string;
  escopo?: string;
  inicio?: string;
  fim?: string;
}

/**
 * DI-07 (pendências 2 e 5): somente a Direção aprova (`Ativo`) ou recusa
 * (`Recusada`) uma solicitação pendente, vedado ao próprio solicitante.
 */
export async function decidirConcessao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoDecisaoConcessao,
): Promise<{ versao: number; situacao: "Ativo" | "Recusada"; repetida: boolean }> {
  exigirDirecao(sessao);
  if (p?.decisao !== "aprovar" && p?.decisao !== "recusar") {
    throw erro("E-VAL", "Escolha aprovar ou recusar a solicitação.");
  }
  const justificativa = textoObrigatorio(p?.justificativa, "Justificativa obrigatória.");
  const ator = sessao.profissionalId;
  const operacao = p.decisao === "aprovar" ? "concessao.aprovar" : "concessao.recusar";

  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, operacao, ator, async () => {
      const atual = (
        await tx.query<{
          id: string;
          versao: number;
          beneficiario_id: string;
          solicitante_id: string | null;
          situacao: string;
          papel: string | null;
          escopo: string;
          inicio: string;
          fim: string;
          encerrada_em: string | null;
        }>(
          `SELECT id, versao, beneficiario_id, solicitante_id, situacao, papel, escopo,
                  inicio::text AS inicio, fim::text AS fim, encerrada_em
             FROM concessao_extraordinaria
            WHERE raiz_id = $1 ORDER BY versao DESC LIMIT 1 FOR UPDATE`,
          [p.concessaoId],
        )
      ).rows[0];
      if (!atual) throw erro("E-PERM", NEGADO);
      if (atual.versao !== Number(p.versaoEsperada)) {
        throw erro("E-VER", "A concessão mudou depois da leitura. Reabra antes de decidir.");
      }
      if (atual.situacao !== "Solicitada") {
        throw erro("E-VAL", "Somente solicitações pendentes podem ser aprovadas ou recusadas.");
      }
      if (atual.solicitante_id === ator) {
        throw erro("E-PERM", SEGREGACAO_MSG);
      }
      if (atual.beneficiario_id === ator) {
        throw erro("E-PERM", "Autoconcessão recusada.");
      }
      await autorizarDecisaoMerito(tx, sessao, await situacaoDaConcessao(tx, p.concessaoId));

      const papel = p.papel ?? atual.papel;
      if (!papel || !(PAPEIS_CONCESSAO as readonly string[]).includes(papel)) {
        throw erro("E-VAL", "Escolha o papel da concessão.");
      }
      const escopo = p.escopo !== undefined ? textoObrigatorio(p.escopo, "Escopo da concessão obrigatório.") : atual.escopo;
      const inicio = p.inicio ?? atual.inicio;
      const fim = p.fim ?? atual.fim;
      if (!DATA.test(String(inicio))) throw erro("E-VAL", "Data de início inválida.");
      if (!DATA.test(String(fim))) throw erro("E-VAL", "Data de término inválida.");
      if (fim < inicio) throw erro("E-VAL", "O término da concessão não pode ser anterior ao início.");

      const novaSituacao = p.decisao === "aprovar" ? ("Ativo" as const) : ("Recusada" as const);
      if (!atual.encerrada_em) {
        await tx.query(`UPDATE concessao_extraordinaria SET encerrada_em = now() WHERE id = $1`, [atual.id]);
      }
      const versao = atual.versao + 1;
      const nova = (
        await tx.query<{ id: string }>(
          `INSERT INTO concessao_extraordinaria (raiz_id, anterior_id, versao, beneficiario_id, decidido_por,
                                                 solicitante_id, aprovado_por, escopo, justificativa, inicio, fim,
                                                 papel, situacao, encerrada_em)
           VALUES ($1, $2, $3, $4, $5, $6, $5, $7, $8, $9::date, $10::date, $11, $12,
                   CASE WHEN $12 = 'Ativo' THEN NULL ELSE now() END)
           RETURNING id`,
          [
            p.concessaoId,
            atual.id,
            versao,
            atual.beneficiario_id,
            ator,
            atual.solicitante_id,
            escopo,
            justificativa,
            inicio,
            fim,
            papel,
            novaSituacao,
          ],
        )
      ).rows[0];
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'concessao_extraordinaria', $3, $4, $5, 'A', $6)`,
        [ator, operacao, nova.id, atual.versao, versao, JSON.stringify({ concessao: p.concessaoId, situacao: novaSituacao })],
      );
      return { versao, situacao: novaSituacao };
    }),
  );
}

/**
 * Solicitações feitas pelo próprio profissional (Coordenação ou Direção),
 * sem expor justificativa institucional C2 da decisão da Direção.
 */
export async function listarMinhasSolicitacoes(db: pg.Pool, sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "coordenacao") && !temCompetencia(sessao, "direcao")) {
    throw erro("E-PERM", NEGADO);
  }
  return (
    await db.query<{
      id: string;
      beneficiarioId: string;
      beneficiarioNome: string;
      papel: string | null;
      escopo: string;
      inicio: string;
      fim: string;
      situacao: string;
      versao: number;
      aprovadorNome: string | null;
      registradoEm: string;
    }>(
      `SELECT DISTINCT ON (c.raiz_id)
              c.raiz_id AS id, c.beneficiario_id AS "beneficiarioId", b.nome_exibicao AS "beneficiarioNome",
              c.papel, c.escopo, c.inicio::text AS inicio, c.fim::text AS fim, c.situacao, c.versao,
              a.nome_exibicao AS "aprovadorNome",
              to_char(c.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM concessao_extraordinaria c
         JOIN profissional b ON b.id = c.beneficiario_id
         LEFT JOIN profissional a ON a.id = c.aprovado_por
        WHERE c.solicitante_id = $1
        ORDER BY c.raiz_id, c.versao DESC`,
      [sessao.profissionalId],
    )
  ).rows;
}

export interface PedidoNovaVersaoConcessao {
  concessaoId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  papel: string;
  escopo: string;
  justificativa: string;
  inicio: string;
  fim: string;
  situacao: string;
}

export async function novaVersaoConcessao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoNovaVersaoConcessao,
): Promise<{ versao: number; repetida: boolean }> {
  exigirDirecao(sessao);
  if (!p?.papel) throw erro("E-VAL", "Escolha o papel da concessão.");
  const { papel, situacao } = papelESituacao(p);
  const escopo = textoObrigatorio(p.escopo, "Escopo da concessão obrigatório.");
  const justificativa = textoObrigatorio(p.justificativa, "Justificativa obrigatória.");
  if (!DATA.test(String(p.inicio))) throw erro("E-VAL", "Data de início inválida.");
  if (!DATA.test(String(p.fim))) throw erro("E-VAL", "Data de término inválida.");
  if (p.fim < p.inicio) throw erro("E-VAL", "O término da concessão não pode ser anterior ao início.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "concessao.esc-42", ator, async () => {
      const atual = (
        await tx.query<{
          id: string;
          versao: number;
          beneficiario_id: string;
          solicitante_id: string | null;
          aprovado_por: string | null;
          situacao: string;
          encerrada_em: string | null;
        }>(
          `SELECT id, versao, beneficiario_id, solicitante_id, aprovado_por, situacao, encerrada_em
             FROM concessao_extraordinaria
            WHERE raiz_id = $1 ORDER BY versao DESC LIMIT 1 FOR UPDATE`,
          [p.concessaoId],
        )
      ).rows[0];
      if (!atual) throw erro("E-PERM", NEGADO);
      if (atual.versao !== Number(p.versaoEsperada))
        throw erro("E-VER", "A concessão mudou depois da leitura. Reabra antes de registrar.");
      if (atual.situacao === "Solicitada")
        throw erro("E-VAL", "Esta concessão está solicitada e aguarda aprovação ou recusa.");
      if (atual.situacao === "Recusada")
        throw erro("E-VAL", "Concessão recusada não pode ser alterada; registre uma nova solicitação.");
      if (atual.beneficiario_id === ator) throw erro("E-PERM", "Autoconcessão recusada.");
      if (situacao === "Ativo" && atual.solicitante_id === ator)
        throw erro("E-PERM", "Segregação de função: quem solicitou a concessão não pode alterá-la para ativa.");
      // CT-15: nova versão é decisão sobre a concessão; impedida não decide.
      await autorizarDecisaoMerito(tx, sessao, await situacaoDaConcessao(tx, p.concessaoId));
      if (!atual.encerrada_em)
        await tx.query(`UPDATE concessao_extraordinaria SET encerrada_em = now() WHERE id = $1`, [atual.id]);
      const versao = atual.versao + 1;
      const aprovadoPor = atual.aprovado_por ?? ator;
      const nova = (
        await tx.query<{ id: string }>(
          `INSERT INTO concessao_extraordinaria (raiz_id, anterior_id, versao, beneficiario_id, decidido_por,
                                                 solicitante_id, aprovado_por, escopo, justificativa, inicio, fim,
                                                 papel, situacao, encerrada_em)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::date, $11::date, $12, $13,
                   CASE WHEN $13 = 'Ativo' THEN NULL ELSE now() END)
           RETURNING id`,
          [
            p.concessaoId,
            atual.id,
            versao,
            atual.beneficiario_id,
            ator,
            atual.solicitante_id,
            aprovadoPor,
            escopo,
            justificativa,
            p.inicio,
            p.fim,
            papel,
            situacao,
          ],
        )
      ).rows[0];
      await tx.query(
        `SELECT registrar_auditoria($1, 'concessao.esc-42', 'concessao_extraordinaria', $2, $3, $4, 'A', $5)`,
        [ator, nova.id, atual.versao, versao, JSON.stringify({ concessao: p.concessaoId, situacao })],
      );
      return { versao };
    }),
  );
}
