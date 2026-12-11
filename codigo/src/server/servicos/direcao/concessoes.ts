/**
 * D-03 · Governança de Acessos: concessões extraordinárias (D14; DI-07,
 * aprovada) com os campos e as versões da tela aprovada.
 *
 * - Lista (só a Direção): cada concessão é o histórico de versões a partir
 *   da raiz, com beneficiário identificado (homônimos separados), papel,
 *   escopo, vigência, situação registrada, justificativa (restrita à
 *   Direção), autoria e data; impedimentos e se a sessão pode decidir.
 * - Nova versão (ESC-42): só a Direção, sem autoconcessão, com a versão
 *   esperada; diretora impedida não decide (CT-15) pela situação
 *   institucional da concessão (`concessao:<raiz>`, tipo esc-42). A versão
 *   anterior só recebe o encerramento; a nova nasce encerrada quando a
 *   situação é Revogado ou Encerrado. Fluxo sensível: as rotas de gravação
 *   exigem a validação jurídica (C-01).
 * - Pendentes na DI-07 e não implementados: solicitação, aprovação e recusa
 *   (pendência 5) e segregação entre solicitante e aprovador (pendência 2).
 *
 * O registro da primeira versão continua em `registrarConcessaoExtraordinaria`
 * (src/server/servicos/impedimento.ts).
 */
import type pg from "pg";
import { autorizarDecisaoMerito, garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro, ErroServico } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { NEGADO, textoObrigatorio } from "../coordenacao/comum.ts";
import { papelESituacao } from "../impedimento.ts";
import { comChaveOperacao } from "../professor/comum.ts";

const DATA = /^\d{4}-\d{2}-\d{2}$/;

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
  /** Versão da situação institucional: enviar no impedimento. */
  versaoSituacao: number;
}

export async function listarConcessoes(db: pg.Pool, sessao: SessaoPortal) {
  exigirDirecao(sessao);
  const r = (
    await db.query<VersaoConcessao & { raiz: string; beneficiarioId: string; beneficiarioNome: string }>(
      `SELECT c.raiz_id AS raiz, c.beneficiario_id AS "beneficiarioId", b.nome_exibicao AS "beneficiarioNome",
              c.versao, c.papel, c.escopo, c.justificativa, c.inicio::text AS inicio, c.fim::text AS fim, c.situacao,
              d.nome_exibicao AS "autorNome",
              to_char(c.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm",
              to_char(c.encerrada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "encerradaEm"
         FROM concessao_extraordinaria c
         JOIN profissional b ON b.id = c.beneficiario_id
         JOIN profissional d ON d.id = c.decidido_por
        ORDER BY b.nome_exibicao, c.raiz_id, c.versao DESC`,
    )
  ).rows;
  const out: ConcessaoLida[] = [];
  for (const { raiz, beneficiarioId, beneficiarioNome, ...v } of r) {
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
      out.push(
        (c = {
          id: raiz,
          beneficiario: { id: beneficiarioId, nome: beneficiarioNome },
          versao: v.versao,
          versoes: [],
          situacaoInstitucional: sit?.estado ?? "aberta",
          impedimentos,
          podeDecidir,
          motivoSemDecisao,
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
          AND k.inicio <= current_date AND (k.fim IS NULL OR k.fim >= current_date)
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
        await tx.query<{ id: string; versao: number; beneficiario_id: string; encerrada_em: string | null }>(
          `SELECT id, versao, beneficiario_id, encerrada_em FROM concessao_extraordinaria
            WHERE raiz_id = $1 ORDER BY versao DESC LIMIT 1 FOR UPDATE`,
          [p.concessaoId],
        )
      ).rows[0];
      if (!atual) throw erro("E-PERM", NEGADO);
      if (atual.versao !== Number(p.versaoEsperada))
        throw erro("E-VER", "A concessão mudou depois da leitura. Reabra antes de registrar.");
      if (atual.beneficiario_id === ator) throw erro("E-PERM", "Autoconcessão recusada.");
      // CT-15: nova versão é decisão sobre a concessão; impedida não decide.
      await autorizarDecisaoMerito(tx, sessao, await situacaoDaConcessao(tx, p.concessaoId));
      if (!atual.encerrada_em)
        await tx.query(`UPDATE concessao_extraordinaria SET encerrada_em = now() WHERE id = $1`, [atual.id]);
      const versao = atual.versao + 1;
      const nova = (
        await tx.query<{ id: string }>(
          `INSERT INTO concessao_extraordinaria (raiz_id, anterior_id, versao, beneficiario_id, decidido_por, escopo,
                                                 justificativa, inicio, fim, papel, situacao, encerrada_em)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::date, $9::date, $10, $11,
                   CASE WHEN $11 = 'Ativo' THEN NULL ELSE now() END)
           RETURNING id`,
          [p.concessaoId, atual.id, versao, atual.beneficiario_id, ator, escopo, justificativa, p.inicio, p.fim, papel, situacao],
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
