/**
 * A-01 · ESC-44 · Fila do Atendimento (V1.0 desde 11/12/2026, com a
 * autorização da Direção informada pelo responsável).
 *
 * Regras do formulário da A-01 (`ops:<id>`), no servidor:
 * - a fila mostra só as inconsistências encaminhadas ao Atendimento pela
 *   Coordenação (ESC-34, "Encaminhar ao Atendimento"; E3: "resolver somente
 *   os encaminhamentos operacionais recebidos");
 * - o Atendimento confere a informação administrativa no Emusys (só
 *   leitura, fora do Portal) e registra o retorno: situação e texto
 *   obrigatórios; o retorno não encerra a inconsistência, que continua com
 *   a Coordenação (C-10 confere e encerra);
 * - cada retorno é uma linha nova (só inclusão) e a inconsistência recebe a
 *   situação do Atendimento com nova versão (versão esperada, chave de
 *   operação, auditoria referencial sem o texto, data do servidor);
 * - inconsistência encerrada não recebe retorno.
 *
 * Quem: competência `atendimento`; a Direção também, pela Conferência
 * administrativa do seu menu (origem `direcao`). Coordenação e Professor:
 * E-PERM. A fila mostra o necessário para conferir no Emusys (pessoa,
 * Jornada, tipo, nome e data informados, relato e o encaminhamento da
 * Coordenação); não mostra devolutivas nem outras informações da Jornada.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { comChaveOperacao, textoObrigatorio } from "../professor/comum.ts";

const NEGADO = "Acesso não autorizado.";

export const SITUACOES_ATENDIMENTO = [
  "Em conferência no Emusys",
  "Aguardando informação",
  "Correção na origem concluída",
] as const;
export type SituacaoAtendimento = (typeof SITUACOES_ATENDIMENTO)[number];

export interface RetornoAtendimento {
  situacao: string;
  texto: string;
  origem: "atendimento" | "direcao";
  autorNome: string;
  registradoEm: string;
}

export interface ItemFilaAtendimento {
  id: string;
  jornadaId: string | null;
  pessoaNome: string | null;
  descricaoJornada: string | null;
  nucleoNome: string | null;
  tipo: string;
  nomeInformado: string | null;
  dataRelacionada: string | null;
  descricao: string;
  /** Situação na Coordenação (C-10). */
  situacao: string;
  situacaoAtendimento: string | null;
  versao: number;
  registradaEm: string;
  encaminhamento: { texto: string; autorNome: string; registradaEm: string } | null;
  retornos: RetornoAtendimento[];
}

const ISO = (col: string) => `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

/** Origem do ato: `atendimento` ou `direcao`. Quem tem as duas atua como Atendimento. */
export function origemAtendimento(sessao: SessaoPortal): "atendimento" | "direcao" {
  garantirSessaoApta(sessao);
  if (temCompetencia(sessao, "atendimento")) return "atendimento";
  if (temCompetencia(sessao, "direcao")) return "direcao";
  throw erro("E-PERM", NEGADO);
}

export async function listarFilaAtendimento(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
): Promise<ItemFilaAtendimento[]> {
  origemAtendimento(sessao);
  const r = await db.query<Omit<ItemFilaAtendimento, "encaminhamento" | "retornos">>(
    `SELECT i.id, i.jornada_id AS "jornadaId", pe.nome AS "pessoaNome",
            j.descricao AS "descricaoJornada", n.nome AS "nucleoNome", i.tipo,
            i.nome_informado AS "nomeInformado", i.data_relacionada::text AS "dataRelacionada",
            i.descricao, i.situacao, i.situacao_atendimento AS "situacaoAtendimento", i.versao,
            ${ISO("i.registrada_em")} AS "registradaEm"
       FROM inconsistencia i
       LEFT JOIN jornada j ON j.id = i.jornada_id
       LEFT JOIN nucleo_formacao n ON n.id = j.nucleo_id
       LEFT JOIN pessoa pe ON pe.id = j.pessoa_id
      WHERE i.destino = 'Atendimento'
      ORDER BY i.atualizada_em DESC, i.id`,
  );
  const ids = r.rows.map((x) => x.id);
  if (!ids.length) return [];
  const enc = await db.query<{ id: string; texto: string; autorNome: string; registradaEm: string }>(
    `SELECT DISTINCT ON (a.inconsistencia_id) a.inconsistencia_id AS id, a.texto,
            p.nome_exibicao AS "autorNome", ${ISO("a.registrada_em")} AS "registradaEm"
       FROM inconsistencia_acao a JOIN profissional p ON p.id = a.autor_id
      WHERE a.inconsistencia_id = ANY($1::uuid[]) AND a.acao = 'Encaminhar ao Atendimento'
      ORDER BY a.inconsistencia_id, a.registrada_em DESC, a.id DESC`,
    [ids],
  );
  const ret = await db.query<RetornoAtendimento & { id: string }>(
    `SELECT r.inconsistencia_id AS id, r.situacao, r.texto, r.origem,
            p.nome_exibicao AS "autorNome", ${ISO("r.registrado_em")} AS "registradoEm"
       FROM inconsistencia_retorno_atendimento r JOIN profissional p ON p.id = r.autor_id
      WHERE r.inconsistencia_id = ANY($1::uuid[])
      ORDER BY r.registrado_em DESC, r.id DESC`,
    [ids],
  );
  const encPor = new Map(enc.rows.map(({ id, ...e }) => [id, e]));
  const retPor = new Map<string, RetornoAtendimento[]>();
  for (const { id, ...x } of ret.rows) retPor.set(id, [...(retPor.get(id) ?? []), x]);
  return r.rows.map((x) => ({
    ...x,
    encaminhamento: encPor.get(x.id) ?? null,
    retornos: retPor.get(x.id) ?? [],
  }));
}

export interface PedidoRetornoAtendimento {
  inconsistenciaId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  situacao: SituacaoAtendimento;
  texto: string;
}

export async function registrarRetornoAtendimento(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoRetornoAtendimento,
): Promise<{ situacaoAtendimento: string; versao: number; repetida: boolean }> {
  const origem = origemAtendimento(sessao);
  if (!SITUACOES_ATENDIMENTO.includes(p?.situacao)) throw erro("E-VAL", "Escolha a situação do retorno.");
  const texto = textoObrigatorio(p.texto, "Descreva o que foi conferido no Emusys.");
  if (!Number.isInteger(p.versaoEsperada)) throw erro("E-VAL", "Versão esperada inválida.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "inconsistencia.esc-44", ator, async () => {
      const i = (
        await tx.query<{ jornada_id: string | null; destino: string | null; situacao: string; versao: number }>(
          `SELECT jornada_id, destino, situacao, versao FROM inconsistencia WHERE id = $1 FOR UPDATE`,
          [p.inconsistenciaId],
        )
      ).rows[0];
      // Fora da fila do Atendimento: mesma resposta que inexistente (RQ-30).
      if (!i || i.destino !== "Atendimento") throw erro("E-PERM", NEGADO);
      if (i.versao !== p.versaoEsperada)
        throw erro("E-VER", "A inconsistência mudou depois da leitura. Confira o histórico.");
      if (i.situacao === "Encerrada") throw erro("E-VAL", "A inconsistência já foi encerrada pela Coordenação.");
      await tx.query(
        `UPDATE inconsistencia SET situacao_atendimento = $2, versao = versao + 1, atualizada_em = now()
          WHERE id = $1`,
        [p.inconsistenciaId, p.situacao],
      );
      await tx.query(
        `INSERT INTO inconsistencia_retorno_atendimento
           (inconsistencia_id, situacao, texto, origem, autor_id, versao_inconsistencia)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [p.inconsistenciaId, p.situacao, texto, origem, ator, i.versao + 1],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'inconsistencia.esc-44', 'inconsistencia', $2, $3, $4, 'B', $5)`,
        [
          ator,
          p.inconsistenciaId,
          i.versao,
          i.versao + 1,
          JSON.stringify({ situacao: p.situacao, origem, ...(i.jornada_id ? { jornada: i.jornada_id } : {}) }),
        ],
      );
      return { situacaoAtendimento: p.situacao, versao: i.versao + 1 };
    }),
  );
}
