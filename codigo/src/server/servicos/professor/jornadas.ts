/**
 * Módulo do professor · leituras da Jornada (P-01, P-02, P-03, P-13).
 *
 * Tudo filtrado no servidor pelo escopo da sessão (RQ-30): o professor vê só
 * as Jornadas em que é titular ou substituto vigente; Coordenação, as dos
 * seus núcleos; Direção, todas. Jornada fora do escopo devolve E-PERM com a
 * mesma mensagem de Jornada inexistente.
 *
 * - `listarMinhasJornadas`: lista do professor com papel (titular ou
 *   substituto) e a pendência "Revisar Momento Atual";
 * - `detalharJornada`: dados da Jornada, titular vigente e versão;
 * - `listarLinhaDoTempo`: eventos de atividade da Jornada (ESC-60), do mais
 *   recente para o mais antigo.
 */
import type pg from "pg";
import {
  autorizarLeituraCategoria,
  garantirSessaoApta,
  temCompetencia,
} from "../../autorizacao/politica.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { hoje } from "./comum.ts";

export interface JornadaDoProfessor {
  id: string;
  versao: number;
  pessoaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  etapa: string | null;
  papel: "titular" | "substituicao";
  momentoVersao: number;
  proximaRevisao: string | null;
  /** Sem Momento Atual ou com a próxima revisão vencida. */
  revisaoPendente: boolean;
}

export async function listarMinhasJornadas(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<{ dataReferencia: string; jornadas: JornadaDoProfessor[] }> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) return { dataReferencia: await hoje(db), jornadas: [] };
  const r = await db.query<JornadaDoProfessor>(
    `SELECT j.id, j.versao, j.pessoa_id AS "pessoaId", p.nome AS "pessoaNome",
            j.nucleo_id AS "nucleoId", n.nome AS "nucleoNome", j.descricao, j.etapa,
            CASE WHEN bool_or(pt.tipo = 'titular') THEN 'titular' ELSE 'substituicao' END AS papel,
            COALESCE(m.versao, 0) AS "momentoVersao",
            m.proxima_revisao::text AS "proximaRevisao",
            (m.versao IS NULL OR m.proxima_revisao <= larmonia_hoje()) AS "revisaoPendente"
       FROM jornada j
       JOIN pessoa p ON p.id = j.pessoa_id
       JOIN nucleo_formacao n ON n.id = j.nucleo_id
       JOIN periodo_titularidade pt ON pt.jornada_id = j.id
       LEFT JOIN LATERAL (
         SELECT versao, proxima_revisao FROM momento_atual
          WHERE jornada_id = j.id ORDER BY versao DESC LIMIT 1) m ON true
      WHERE pt.profissional_id = $1
        AND pt.tipo IN ('titular', 'substituicao')
        AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())
      GROUP BY j.id, p.id, n.id, m.versao, m.proxima_revisao
      ORDER BY p.nome, j.descricao, j.id`,
    [sessao.profissionalId],
  );
  return { dataReferencia: await hoje(db), jornadas: r.rows };
}

export interface DetalheJornada {
  id: string;
  versao: number;
  pessoaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  etapa: string | null;
  titular: { profissionalId: string; nome: string; desde: string } | null;
  /** Papel de quem consulta nesta Jornada. */
  meuPapel: "titular" | "substituicao" | "coordenacao" | "direcao" | "concessao";
}

export async function detalharJornada(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId: string,
): Promise<DetalheJornada> {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const j = (
    await db.query<Omit<DetalheJornada, "titular" | "meuPapel">>(
      `SELECT j.id, j.versao, j.pessoa_id AS "pessoaId", p.nome AS "pessoaNome",
              j.nucleo_id AS "nucleoId", n.nome AS "nucleoNome", j.descricao, j.etapa
         FROM jornada j
         JOIN pessoa p ON p.id = j.pessoa_id
         JOIN nucleo_formacao n ON n.id = j.nucleo_id
        WHERE j.id = $1`,
      [jornadaId],
    )
  ).rows[0];
  const t = (
    await db.query<{ profissionalId: string; nome: string; desde: string }>(
      `SELECT pt.profissional_id AS "profissionalId", pr.nome_exibicao AS nome, pt.inicio::text AS desde
         FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
        WHERE pt.jornada_id = $1 AND pt.tipo = 'titular'
          AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())
        LIMIT 1`,
      [jornadaId],
    )
  ).rows[0];
  const papel = (
    await db.query<{ tipo: "titular" | "substituicao" }>(
      `SELECT tipo FROM periodo_titularidade
        WHERE jornada_id = $1 AND profissional_id = $2 AND tipo IN ('titular', 'substituicao')
          AND inicio <= larmonia_hoje() AND (fim IS NULL OR fim >= larmonia_hoje())
        ORDER BY tipo = 'titular' DESC LIMIT 1`,
      [jornadaId, sessao.profissionalId],
    )
  ).rows[0]?.tipo;
  const meuPapel: DetalheJornada["meuPapel"] = temCompetencia(sessao, "direcao")
    ? "direcao"
    : temCompetencia(sessao, "coordenacao") && !papel
      ? "coordenacao"
      : (papel ?? "concessao");
  return { ...j, titular: t ?? null, meuPapel };
}

export interface EventoLinhaDoTempo {
  id: string;
  titulo: string;
  texto: string;
  autorNome: string;
  operacao: string;
  referenciaId: string | null;
  registradoEm: string;
}

export async function listarLinhaDoTempo(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId: string,
): Promise<EventoLinhaDoTempo[]> {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const r = await db.query<EventoLinhaDoTempo>(
    `SELECT e.id, e.titulo, e.texto, p.nome_exibicao AS "autorNome", e.operacao,
            e.referencia_id AS "referenciaId",
            to_char(e.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
       FROM evento_atividade e
       JOIN evento_atividade_jornada ej ON ej.evento_id = e.id
       JOIN profissional p ON p.id = e.autor_id
      WHERE ej.jornada_id = $1
      ORDER BY e.registrado_em DESC, e.id`,
    [jornadaId],
  );
  return r.rows;
}

export interface AulaDaJornada {
  ocorrenciaId: string;
  data: string;
  horaInicio: string;
  tipo: string;
  descricao: string;
  registroId: string;
  versao: number;
  autorNome: string;
  substituicao: boolean;
  foco: string;
  trabalho: string;
  apoios: string;
  retomar: string;
  /** Participação e observação só desta Jornada (nunca as dos colegas). */
  presenca: "presente" | "ausente";
  observacao: string;
  natureza: "aula" | "atendimento_singular";
  registradoEm: string;
}

/**
 * Aulas registradas da Jornada (P-03, P-05, P-13): versão vigente de cada
 * registro, da mais recente para a mais antiga, opcionalmente a partir de uma
 * data. Leitura da categoria B, como a linha do tempo.
 */
export async function listarAulasDaJornada(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId: string,
  desde?: string,
): Promise<AulaDaJornada[]> {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const r = await db.query<AulaDaJornada>(
    `SELECT o.id AS "ocorrenciaId", o.data::text AS data, to_char(o.hora_inicio, 'HH24:MI') AS "horaInicio",
            o.tipo, o.descricao, ra.id AS "registroId", ra.versao, p.nome_exibicao AS "autorNome",
            ra.substituicao, v.foco, v.trabalho, v.apoios, v.retomar, rp.presenca, rp.observacao, rp.natureza,
            to_char(v.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
       FROM registro_aula ra
       JOIN ocorrencia_aula o ON o.id = ra.ocorrencia_id
       JOIN profissional p ON p.id = ra.autor_id
       JOIN registro_aula_versao v ON v.registro_id = ra.id AND v.versao = ra.versao
       JOIN registro_aula_participacao rp ON rp.versao_id = v.id AND rp.jornada_id = $1
      WHERE ($2::date IS NULL OR o.data > $2::date)
      ORDER BY o.data DESC, o.hora_inicio DESC, o.id`,
    [jornadaId, desde && /^\d{4}-\d{2}-\d{2}$/.test(desde) ? desde : null],
  );
  return r.rows;
}
