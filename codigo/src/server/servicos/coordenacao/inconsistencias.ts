/**
 * C-10 · ESC-34 · Conferência das inconsistências cadastrais pela
 * Coordenação (EN-29; relato do professor pela ESC-18, P-14).
 *
 * Regras do formulário existente da C-10 (`issue-response:`), no servidor:
 * - ações: registrar devolutiva ao professor, encaminhar ao Atendimento,
 *   registrar conferência no Portal ("Confirmar sincronização"), encerrar
 *   após conferência e reabrir; texto obrigatório (encaminhamento ou
 *   devolutiva), que passa a ser a devolutiva exibida ao professor;
 * - conferir e encerrar exigem a correção informada na origem pelo
 *   Atendimento e a confirmação de que a informação corrigida foi conferida
 *   no Portal; encerrar exige a conferência registrada antes;
 * - reabrir desfaz a conferência registrada;
 * - versão esperada, chave de operação, histórico só inclusão com situação
 *   anterior e posterior, auditoria referencial (sem texto).
 *
 * A C-10 não corrige cadastro, matrícula, agenda nem vínculo, e não escreve
 * no Emusys. O retorno do Atendimento (A-01, ESC-44) entrou na V1.0 em
 * 11/12/2026 (`servicos/atendimento/fila.ts`): conferir e encerrar exigem
 * "Correção na origem concluída" informada por ele; a leitura traz os
 * retornos, do mais recente ao mais antigo.
 *
 * Escopo: Coordenação nos núcleos vigentes da Jornada; Direção em todas.
 * "Aluno não aparece" não tem Jornada nem núcleo: por ora só a Direção vê.
 */
import type pg from "pg";
import { transacao } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { comChaveOperacao } from "../professor/comum.ts";
import { atuacaoNoNucleo, NEGADO, nucleosDaGestao, textoObrigatorio } from "./comum.ts";

export const ACOES_INCONSISTENCIA = [
  "Registrar devolutiva",
  "Encaminhar ao Atendimento",
  "Confirmar sincronização",
  "Encerrar após conferência",
  "Reabrir",
] as const;
export type AcaoInconsistencia = (typeof ACOES_INCONSISTENCIA)[number];

const SITUACAO_DEPOIS: Record<AcaoInconsistencia, string> = {
  "Registrar devolutiva": "Devolutiva disponível",
  "Encaminhar ao Atendimento": "Aguardando Atendimento",
  "Confirmar sincronização": "Sincronização conferida",
  "Encerrar após conferência": "Encerrada",
  Reabrir: "Reaberta",
};

export const CORRECAO_EXIGIDA =
  "É necessário o retorno da correção na origem e a conferência no portal.";
export const CONFERENCIA_EXIGIDA = "Registre primeiro a conferência da sincronização.";

export interface AcaoRegistrada {
  acao: string;
  texto: string;
  situacaoAntes: string;
  situacaoDepois: string;
  origem: "coordenacao" | "direcao";
  autorNome: string;
  registradaEm: string;
}

export interface InconsistenciaGestao {
  id: string;
  jornadaId: string | null;
  pessoaNome: string | null;
  nucleoId: string | null;
  nucleoNome: string | null;
  descricaoJornada: string | null;
  tipo: string;
  nomeInformado: string | null;
  dataRelacionada: string | null;
  descricao: string;
  situacao: string;
  destino: string | null;
  devolutiva: string | null;
  conferidaEm: string | null;
  situacaoAtendimento: string | null;
  autorNome: string;
  versao: number;
  registradaEm: string;
  historico: AcaoRegistrada[];
  /** ESC-44 · retornos do Atendimento (A-01), do mais recente ao mais antigo. */
  retornosAtendimento: {
    situacao: string;
    texto: string;
    origem: "atendimento" | "direcao";
    autorNome: string;
    registradoEm: string;
  }[];
}

const CAMPOS = `
  i.id, i.jornada_id AS "jornadaId", pe.nome AS "pessoaNome", j.nucleo_id AS "nucleoId",
  n.nome AS "nucleoNome", j.descricao AS "descricaoJornada", i.tipo,
  i.nome_informado AS "nomeInformado", i.data_relacionada::text AS "dataRelacionada", i.descricao,
  i.situacao, i.destino, i.devolutiva,
  to_char(i.conferida_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "conferidaEm",
  i.situacao_atendimento AS "situacaoAtendimento", pr.nome_exibicao AS "autorNome", i.versao,
  to_char(i.registrada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradaEm"`;
const ORIGEM = `
  FROM inconsistencia i
  JOIN profissional pr ON pr.id = i.autor_id
  LEFT JOIN jornada j ON j.id = i.jornada_id
  LEFT JOIN nucleo_formacao n ON n.id = j.nucleo_id
  LEFT JOIN pessoa pe ON pe.id = j.pessoa_id`;

async function historicos(db: pg.Pool | pg.PoolClient, ids: string[]) {
  const r = await db.query<AcaoRegistrada & { inconsistenciaId: string }>(
    `SELECT a.inconsistencia_id AS "inconsistenciaId", a.acao, a.texto,
            a.situacao_antes AS "situacaoAntes", a.situacao_depois AS "situacaoDepois", a.origem,
            p.nome_exibicao AS "autorNome",
            to_char(a.registrada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradaEm"
       FROM inconsistencia_acao a JOIN profissional p ON p.id = a.autor_id
      WHERE a.inconsistencia_id = ANY($1::uuid[])
      ORDER BY a.registrada_em, a.id`,
    [ids],
  );
  const por = new Map<string, AcaoRegistrada[]>();
  for (const { inconsistenciaId, ...a } of r.rows)
    por.set(inconsistenciaId, [...(por.get(inconsistenciaId) ?? []), a]);
  return por;
}

export async function listarInconsistencias(
  db: pg.Pool,
  sessao: SessaoPortal,
  filtro: { abertas?: boolean } = {},
): Promise<InconsistenciaGestao[]> {
  const nucleos = await nucleosDaGestao(db, sessao);
  const r = await db.query<Omit<InconsistenciaGestao, "historico" | "retornosAtendimento">>(
    `SELECT ${CAMPOS} ${ORIGEM}
      WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
        AND (NOT $2 OR i.situacao <> 'Encerrada')
      ORDER BY i.registrada_em DESC, i.id`,
    [nucleos, !!filtro.abertas],
  );
  const ids = r.rows.map((x) => x.id);
  const h = await historicos(db, ids);
  const ret = await db.query<InconsistenciaGestao["retornosAtendimento"][number] & { id: string }>(
    `SELECT r.inconsistencia_id AS id, r.situacao, r.texto, r.origem, p.nome_exibicao AS "autorNome",
            to_char(r.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
       FROM inconsistencia_retorno_atendimento r JOIN profissional p ON p.id = r.autor_id
      WHERE r.inconsistencia_id = ANY($1::uuid[])
      ORDER BY r.registrado_em DESC, r.id DESC`,
    [ids],
  );
  const retPor = new Map<string, InconsistenciaGestao["retornosAtendimento"]>();
  for (const { id, ...x } of ret.rows) retPor.set(id, [...(retPor.get(id) ?? []), x]);
  return r.rows.map((x) => ({ ...x, historico: h.get(x.id) ?? [], retornosAtendimento: retPor.get(x.id) ?? [] }));
}

export interface PedidoAcaoInconsistencia {
  inconsistenciaId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  acao: AcaoInconsistencia;
  /** Encaminhamento ou devolutiva (obrigatório). */
  texto: string;
  /** "Informação corrigida conferida no portal?" */
  conferidaNoPortal?: boolean;
  atuacao?: string;
}

export async function registrarAcaoInconsistencia(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoAcaoInconsistencia,
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  if (!ACOES_INCONSISTENCIA.includes(p?.acao)) throw erro("E-VAL", "Escolha a ação na inconsistência.");
  const texto = textoObrigatorio(p.texto, "Escreva o encaminhamento ou a devolutiva.");
  if (!Number.isInteger(p.versaoEsperada)) throw erro("E-VAL", "Versão esperada inválida.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "inconsistencia.esc-34", ator, async () => {
      const i = (
        await tx.query<{
          jornada_id: string | null;
          nucleo_id: string | null;
          situacao: string;
          situacao_atendimento: string | null;
          conferida: boolean;
          versao: number;
        }>(
          `SELECT i.jornada_id, j.nucleo_id, i.situacao, i.situacao_atendimento,
                  i.conferida_em IS NOT NULL AS conferida, i.versao
             FROM inconsistencia i LEFT JOIN jornada j ON j.id = i.jornada_id
            WHERE i.id = $1 FOR UPDATE OF i`,
          [p.inconsistenciaId],
        )
      ).rows[0];
      if (!i) throw erro("E-PERM", NEGADO);
      const origem = await atuacaoNoNucleo(tx, sessao, i.nucleo_id, p.atuacao);
      if (i.versao !== p.versaoEsperada)
        throw erro("E-VER", "A inconsistência mudou depois da leitura. Confira o histórico.");
      if (
        (p.acao === "Confirmar sincronização" || p.acao === "Encerrar após conferência") &&
        (i.situacao_atendimento !== "Correção na origem concluída" || p.conferidaNoPortal !== true)
      )
        throw erro("E-VAL", CORRECAO_EXIGIDA);
      if (p.acao === "Encerrar após conferência" && !i.conferida) throw erro("E-VAL", CONFERENCIA_EXIGIDA);
      const depois = SITUACAO_DEPOIS[p.acao];
      await tx.query(
        `UPDATE inconsistencia
            SET situacao = $2, devolutiva = $3,
                destino = CASE WHEN $4 = 'Encaminhar ao Atendimento' THEN 'Atendimento' ELSE destino END,
                conferida_em = CASE WHEN $4 = 'Reabrir' THEN NULL
                                    WHEN $4 = 'Confirmar sincronização' THEN now() ELSE conferida_em END,
                versao = versao + 1, atualizada_em = now()
          WHERE id = $1`,
        [p.inconsistenciaId, depois, texto, p.acao],
      );
      await tx.query(
        `INSERT INTO inconsistencia_acao (inconsistencia_id, acao, texto, situacao_antes, situacao_depois, origem, autor_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [p.inconsistenciaId, p.acao, texto, i.situacao, depois, origem, ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'inconsistencia.esc-34', 'inconsistencia', $2, $3, $4, 'B', $5)`,
        [
          ator,
          p.inconsistenciaId,
          i.versao,
          i.versao + 1,
          JSON.stringify({ acao: p.acao, origem, ...(i.jornada_id ? { jornada: i.jornada_id } : {}) }),
        ],
      );
      return { situacao: depois, versao: i.versao + 1 };
    }),
  );
}
