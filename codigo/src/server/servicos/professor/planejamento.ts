/**
 * ESC-09 · Planejamento privado da aula (EN-24, P-19). Categoria E.
 *
 * - Só o professor autor lê e grava. Coordenação, Direção e substituto não
 *   leem: E-PERM, sem revelar se existe (E5 v1.6, coluna E).
 * - Aula planejável: hoje ou depois, não cancelada, ainda sem registro, e o
 *   professor da sessão é o titular vigente na data de todas as Jornadas
 *   participantes.
 * - Planejamento de outro autor não é editado (E-PERM).
 * - Campos 1 e 2 obrigatórios (objetivo; atividades e sequência); 3 e 4
 *   opcionais (repertório e materiais; observações). Versionado, com versão
 *   esperada e chave de operação.
 * - A auditoria e o evento da linha do tempo não levam o conteúdo: "Conteúdo
 *   visível somente ao professor."
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import {
  comChaveOperacao,
  hoje,
  lerOcorrencia,
  papelNaOcorrencia,
  registrarEvento,
  textoObrigatorio,
  type OcorrenciaLida,
} from "./comum.ts";

const NEGADO = "Acesso não autorizado.";
const OPERACAO = "planejamento.esc-09";

export interface VersaoPlano {
  versao: number;
  objetivo: string;
  atividades: string;
  repertorio: string;
  observacoes: string;
  registradoEm: string;
}

export interface LeituraPlano {
  ocorrencia: OcorrenciaLida;
  /** Aula ainda planejável (editável). */
  planejavel: boolean;
  vigente: VersaoPlano | null;
  historico: VersaoPlano[];
}

async function situacao(db: Executor, sessao: SessaoPortal, ocorrenciaId: string) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  const o = await lerOcorrencia(db, ocorrenciaId);
  if (!o) throw erro("E-PERM", NEGADO);
  const autores = (
    await db.query<{ autor_id: string }>(
      `SELECT DISTINCT autor_id FROM plano_aula WHERE ocorrencia_id = $1`,
      [ocorrenciaId],
    )
  ).rows.map((x) => x.autor_id);
  const meu = autores.includes(sessao.profissionalId);
  const titular = (await papelNaOcorrencia(db, sessao.profissionalId, o)) === "titular";
  // Sem plano meu e sem ser titular na data: nada a ver aqui.
  if (!meu && !titular) throw erro("E-PERM", NEGADO);
  const registrada = (
    await db.query(`SELECT 1 FROM registro_aula WHERE ocorrencia_id = $1`, [ocorrenciaId])
  ).rowCount;
  const planejavel = titular && !o.cancelada && !registrada && o.data >= (await hoje(db));
  return { o, outroAutor: autores.some((a) => a !== sessao.profissionalId), planejavel };
}

export async function lerPlanejamento(
  db: pg.Pool,
  sessao: SessaoPortal,
  ocorrenciaId: string,
): Promise<LeituraPlano> {
  const { o, planejavel } = await situacao(db, sessao, ocorrenciaId);
  const r = await db.query<VersaoPlano>(
    `SELECT versao, objetivo, atividades, repertorio, observacoes,
            to_char(registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
       FROM plano_aula WHERE ocorrencia_id = $1 AND autor_id = $2 ORDER BY versao DESC`,
    [ocorrenciaId, sessao.profissionalId],
  );
  const [vigente = null, ...historico] = r.rows;
  return { ocorrencia: o, planejavel, vigente, historico };
}

export interface PedidoPlano {
  ocorrenciaId: string;
  versaoEsperada: number;
  chaveOperacao: string;
  objetivo: string;
  atividades: string;
  repertorio?: string;
  observacoes?: string;
}

export async function registrarPlanejamento(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoPlano,
): Promise<{ versao: number; repetida: boolean }> {
  const objetivo = textoObrigatorio(p?.objetivo, "Informe o objetivo da aula.");
  const atividades = textoObrigatorio(p?.atividades, "Informe as atividades e a sequência.");
  if (!Number.isInteger(p.versaoEsperada) || p.versaoEsperada < 0)
    throw erro("E-VAL", "Versão esperada inválida.");
  const ator = sessao?.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, OPERACAO, ator, async () => {
      await tx.query(`SELECT 1 FROM ocorrencia_aula WHERE id = $1 FOR UPDATE`, [p.ocorrenciaId]);
      const s = await situacao(tx, sessao, p.ocorrenciaId);
      if (s.outroAutor)
        throw erro("E-PERM", "Planejamento de outro autor: solicite a conferência do vínculo docente.");
      if (!s.planejavel)
        throw erro(
          "E-VAL",
          "Aula encerrada, passada ou cancelada: o planejamento fica só para consulta.",
        );
      const atual =
        (
          await tx.query<{ v: number | null }>(
            `SELECT max(versao) AS v FROM plano_aula WHERE ocorrencia_id = $1`,
            [p.ocorrenciaId],
          )
        ).rows[0].v ?? 0;
      if (atual !== p.versaoEsperada)
        throw erro("E-VER", "O planejamento mudou depois da leitura. Reabra antes de salvar.");
      const versao = atual + 1;
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO plano_aula (ocorrencia_id, autor_id, versao, objetivo, atividades, repertorio, observacoes)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          [
            p.ocorrenciaId,
            ator,
            versao,
            objetivo,
            atividades,
            String(p.repertorio ?? "").trim(),
            String(p.observacoes ?? "").trim(),
          ],
        )
      ).rows[0].id;
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'plano_aula', $3, $4, $5, 'E', $6)`,
        [ator, OPERACAO, id, atual || null, versao, JSON.stringify({ ocorrencia: p.ocorrenciaId })],
      );
      await registrarEvento(tx, {
        titulo: "Planejamento de aula salvo",
        texto: "Conteúdo visível somente ao professor.",
        autorId: ator,
        operacao: OPERACAO,
        referenciaId: id,
        jornadas: s.o.participantes.map((x) => x.jornadaId),
      });
      return { versao };
    }),
  );
}
