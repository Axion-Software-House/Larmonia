/**
 * F2 · C-05 / C-06 / C-11 / C-14 · Leituras de Jornadas para a Coordenação.
 *
 * - `listarJornadasCoordenacao`: apenas Jornadas nos núcleos vigentes da
 *   sessão (Direção vê todas). Sem núcleo vigente: lista vazia.
 * - `detalharJornadaCoordenacao`: exige `autorizarLeituraCategoria(B)`,
 *   trazendo histórico de titularidade, próximas aulas previstas, formatos de
 *   aula, outras Jornadas da mesma pessoa (só dentro dos núcleos da sessão),
 *   vigências curriculares (D-PD-25) e contagens de acompanhamento (sem C1).
 */
import type pg from "pg";
import { JORNADA_ATIVA_SQL } from "../jornada-ativa.ts";
import { autorizarLeituraCategoria } from "../../autorizacao/politica.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { hoje } from "../professor/comum.ts";
import { NEGADO, nucleosDaGestao } from "./comum.ts";

export interface JornadaCoordenacaoItem {
  id: string;
  versao: number;
  pessoaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  etapa: string | null;
  disciplinaEmusysId: string | null;
  titular: { id: string; nome: string; desde: string } | null;
  substitutoAtual: { id: string; nome: string; inicio: string; fim: string } | null;
  momentoAtual: { versao: number; data: string; proximaRevisao: string; revisaoPendente: boolean } | null;
  proximaAula: { id: string; data: string; horaInicio: string; tipo: string } | null;
  formatosAula: string[];
  acompanhamentos: {
    apoiosAbertos: number;
    singularAtivo: boolean;
    singularNivel: number | null;
    relatorioSituacao: string;
    inconsistenciasAbertas: number;
  };
}

export async function listarJornadasCoordenacao(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<{ dataReferencia: string; jornadas: JornadaCoordenacaoItem[] }> {
  const meus = await nucleosDaGestao(db, sessao);
  const dataReferencia = await hoje(db);
  if (meus && !meus.length) return { dataReferencia, jornadas: [] };

  const r = await db.query<{
    id: string;
    versao: number;
    pessoaId: string;
    pessoaNome: string;
    nucleoId: string;
    nucleoNome: string;
    descricao: string;
    etapa: string | null;
    disciplinaEmusysId: string | null;
    titularId: string | null;
    titularNome: string | null;
    titularDesde: string | null;
    substitutoId: string | null;
    substitutoNome: string | null;
    substitutoInicio: string | null;
    substitutoFim: string | null;
    momentoVersao: number | null;
    momentoData: string | null;
    momentoProximaRevisao: string | null;
    proximaAulaId: string | null;
    proximaAulaData: string | null;
    proximaAulaHora: string | null;
    proximaAulaTipo: string | null;
    formatosAula: string[];
    apoiosAbertos: number;
    singularAtivo: boolean | null;
    singularNivel: number | null;
    relatorioSituacao: string | null;
    inconsistenciasAbertas: number;
  }>(
    `SELECT j.id, j.versao, j.pessoa_id AS "pessoaId", pe.nome AS "pessoaNome",
            j.nucleo_id AS "nucleoId", n.nome AS "nucleoNome",
            j.descricao, j.etapa, j.disciplina_emusys_id AS "disciplinaEmusysId",
            tit.profissional_id AS "titularId", tit.nome_exibicao AS "titularNome", tit.inicio::text AS "titularDesde",
            sub.profissional_id AS "substitutoId", sub.nome_exibicao AS "substitutoNome",
            sub.inicio::text AS "substitutoInicio", sub.fim::text AS "substitutoFim",
            mom.versao AS "momentoVersao", mom.data_referencia::text AS "momentoData",
            mom.proxima_revisao::text AS "momentoProximaRevisao",
            px.id AS "proximaAulaId", px.data::text AS "proximaAulaData",
            px.hora AS "proximaAulaHora", px.tipo AS "proximaAulaTipo",
            COALESCE(fmt.tipos, '{}') AS "formatosAula",
            (SELECT count(*)::int FROM pedido_apoio pa
              WHERE pa.jornada_id = j.id AND pa.situacao NOT IN ('Concluído', 'Cancelado')) AS "apoiosAbertos",
            sg.ativo AS "singularAtivo", sg.nivel AS "singularNivel",
            rel.situacao AS "relatorioSituacao",
            (SELECT count(*)::int FROM inconsistencia inc
              WHERE inc.jornada_id = j.id AND inc.situacao NOT IN ('Encerrada', 'Encerrada após conferência')) AS "inconsistenciasAbertas"
       FROM jornada j
       JOIN pessoa pe ON pe.id = j.pessoa_id
       JOIN nucleo_formacao n ON n.id = j.nucleo_id
       LEFT JOIN LATERAL (
         SELECT pt.profissional_id, pr.nome_exibicao, pt.inicio
           FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
          WHERE pt.jornada_id = j.id AND pt.tipo = 'titular'
            AND pt.inicio <= $2::date AND (pt.fim IS NULL OR pt.fim >= $2::date)
          ORDER BY pt.inicio DESC LIMIT 1
       ) tit ON true
       LEFT JOIN LATERAL (
         SELECT pt.profissional_id, pr.nome_exibicao, pt.inicio, pt.fim
           FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
          WHERE pt.jornada_id = j.id AND pt.tipo = 'substituicao'
            AND pt.inicio <= $2::date AND (pt.fim IS NULL OR pt.fim >= $2::date)
          ORDER BY pt.inicio DESC LIMIT 1
       ) sub ON true
       LEFT JOIN LATERAL (
         SELECT m.versao, m.data_referencia, m.proxima_revisao
           FROM momento_atual m WHERE m.jornada_id = j.id ORDER BY m.versao DESC LIMIT 1
       ) mom ON true
       LEFT JOIN LATERAL (
         SELECT o.id, o.data, to_char(o.hora_inicio, 'HH24:MI') AS hora, o.tipo
           FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
          WHERE op.jornada_id = j.id AND NOT o.cancelada AND o.data >= $2::date
          ORDER BY o.data, o.hora_inicio, o.id LIMIT 1
       ) px ON true
       LEFT JOIN LATERAL (
         SELECT array_agg(DISTINCT o.tipo ORDER BY o.tipo) AS tipos
           FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
          WHERE op.jornada_id = j.id AND NOT o.cancelada
       ) fmt ON true
       LEFT JOIN LATERAL (
         SELECT s.ativo, s.nivel FROM singular_versao s WHERE s.jornada_id = j.id ORDER BY s.versao DESC LIMIT 1
       ) sg ON true
       LEFT JOIN relatorio_semestral rel ON rel.jornada_id = j.id
      WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
        AND ${JORNADA_ATIVA_SQL("j")}
      ORDER BY pe.nome, j.descricao, j.id`,
    [meus, dataReferencia],
  );

  return {
    dataReferencia,
    jornadas: r.rows.map((x) => ({
      id: x.id,
      versao: x.versao,
      pessoaId: x.pessoaId,
      pessoaNome: x.pessoaNome,
      nucleoId: x.nucleoId,
      nucleoNome: x.nucleoNome,
      descricao: x.descricao,
      etapa: x.etapa,
      disciplinaEmusysId: x.disciplinaEmusysId,
      titular: x.titularId
        ? { id: x.titularId, nome: x.titularNome ?? "", desde: x.titularDesde ?? "" }
        : null,
      substitutoAtual: x.substitutoId
        ? {
            id: x.substitutoId,
            nome: x.substitutoNome ?? "",
            inicio: x.substitutoInicio ?? "",
            fim: x.substitutoFim ?? "",
          }
        : null,
      momentoAtual:
        x.momentoVersao !== null
          ? {
              versao: x.momentoVersao,
              data: x.momentoData ?? "",
              proximaRevisao: x.momentoProximaRevisao ?? "",
              revisaoPendente: (x.momentoProximaRevisao ?? "") <= dataReferencia,
            }
          : null,
      proximaAula: x.proximaAulaId
        ? {
            id: x.proximaAulaId,
            data: x.proximaAulaData ?? "",
            horaInicio: x.proximaAulaHora ?? "",
            tipo: x.proximaAulaTipo ?? "",
          }
        : null,
      formatosAula: x.formatosAula ?? [],
      acompanhamentos: {
        apoiosAbertos: x.apoiosAbertos,
        singularAtivo: x.singularAtivo === true,
        singularNivel: x.singularAtivo ? x.singularNivel : null,
        relatorioSituacao: x.relatorioSituacao ?? "Não iniciado",
        inconsistenciasAbertas: x.inconsistenciasAbertas,
      },
    })),
  };
}

export async function detalharJornadaCoordenacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId: string,
) {
  const meus = await nucleosDaGestao(db, sessao);
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const dataReferencia = await hoje(db);

  const j = (
    await db.query<{
      id: string;
      versao: number;
      pessoaId: string;
      pessoaNome: string;
      nucleoId: string;
      nucleoNome: string;
      descricao: string;
      etapa: string | null;
      disciplinaEmusysId: string | null;
    }>(
      `SELECT j.id, j.versao, j.pessoa_id AS "pessoaId", pe.nome AS "pessoaNome",
              j.nucleo_id AS "nucleoId", n.nome AS "nucleoNome",
              j.descricao, j.etapa, j.disciplina_emusys_id AS "disciplinaEmusysId"
         FROM jornada j
         JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN nucleo_formacao n ON n.id = j.nucleo_id
        WHERE j.id = $1`,
      [jornadaId],
    )
  ).rows[0];
  if (!j) throw erro("E-PERM", NEGADO);

  const historicoTitularidade = (
    await db.query<{
      id: string;
      tipo: string;
      profissionalId: string;
      profissionalNome: string;
      inicio: string;
      fim: string | null;
      motivo: string | null;
      registradoPorNome: string;
      registradoEm: string;
    }>(
      `SELECT pt.id, pt.tipo, pt.profissional_id AS "profissionalId", pr.nome_exibicao AS "profissionalNome",
              pt.inicio::text AS inicio, pt.fim::text AS fim, pt.motivo,
              reg.nome_exibicao AS "registradoPorNome",
              to_char(pt.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM periodo_titularidade pt
         JOIN profissional pr ON pr.id = pt.profissional_id
         JOIN profissional reg ON reg.id = pt.registrado_por
        WHERE pt.jornada_id = $1 AND pt.tipo IN ('titular', 'substituicao')
        ORDER BY pt.inicio ASC, pt.registrado_em ASC`,
      [jornadaId],
    )
  ).rows;

  const titular =
    historicoTitularidade
      .filter((p) => p.tipo === "titular" && p.inicio <= dataReferencia && (!p.fim || p.fim >= dataReferencia))
      .at(-1) ?? null;
  const substitutoAtual =
    historicoTitularidade
      .filter((p) => p.tipo === "substituicao" && p.inicio <= dataReferencia && (!p.fim || p.fim >= dataReferencia))
      .at(-1) ?? null;

  const proximasAulas = (
    await db.query<{ id: string; data: string; horaInicio: string; tipo: string; descricao: string }>(
      `SELECT o.id, o.data::text AS data, to_char(o.hora_inicio, 'HH24:MI') AS "horaInicio", o.tipo, o.descricao
         FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
        WHERE op.jornada_id = $1 AND NOT o.cancelada AND o.data >= $2::date
        ORDER BY o.data, o.hora_inicio, o.id LIMIT 10`,
      [jornadaId, dataReferencia],
    )
  ).rows;

  const formatosAula = (
    await db.query<{ tipo: string }>(
      `SELECT DISTINCT o.tipo
         FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
        WHERE op.jornada_id = $1 AND NOT o.cancelada
        ORDER BY o.tipo`,
      [jornadaId],
    )
  ).rows.map((x) => x.tipo);

  // Outras Jornadas da mesma pessoa: apenas dentro dos núcleos vigentes da sessão!
  const outrasJornadasDaPessoa = (
    await db.query<{
      id: string;
      nucleoId: string;
      nucleoNome: string;
      descricao: string;
      etapa: string | null;
    }>(
      `SELECT j.id, j.nucleo_id AS "nucleoId", n.nome AS "nucleoNome", j.descricao, j.etapa
         FROM jornada j JOIN nucleo_formacao n ON n.id = j.nucleo_id
        WHERE j.pessoa_id = $1 AND j.id <> $2
          AND ($3::text[] IS NULL OR j.nucleo_id = ANY($3))
          AND ${JORNADA_ATIVA_SQL("j")}
        ORDER BY j.descricao, j.id`,
      [j.pessoaId, jornadaId, meus],
    )
  ).rows;

  const vigenciasCurriculares = (
    await db.query<{
      id: string;
      tipo: string;
      nucleoOrigem: string | null;
      etapaOrigem: string | null;
      nucleoId: string;
      etapa: string | null;
      inicio: string;
      aplicadaEm: string | null;
      decididoPorNome: string;
      decididoEm: string;
    }>(
      `SELECT v.id, v.tipo, v.nucleo_origem AS "nucleoOrigem", v.etapa_origem AS "etapaOrigem",
              v.nucleo_id AS "nucleoId", v.etapa, v.inicio::text AS inicio,
              to_char(v.aplicada_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "aplicadaEm",
              p.nome_exibicao AS "decididoPorNome", v.decidido_em::text AS "decididoEm"
         FROM vigencia_curricular v JOIN profissional p ON p.id = v.decidido_por
        WHERE v.jornada_id = $1
        ORDER BY v.inicio DESC, v.registrado_em DESC`,
      [jornadaId],
    )
  ).rows;

  const acomp = (
    await db.query<{
      apoiosAbertos: number;
      inconsistenciasAbertas: number;
      relatorioSituacao: string | null;
      singularAtivo: boolean | null;
      singularNivel: number | null;
    }>(
      `SELECT
        (SELECT count(*)::int FROM pedido_apoio pa WHERE pa.jornada_id = $1 AND pa.situacao NOT IN ('Concluído', 'Cancelado')) AS "apoiosAbertos",
        (SELECT count(*)::int FROM inconsistencia inc WHERE inc.jornada_id = $1 AND inc.situacao NOT IN ('Encerrada', 'Encerrada após conferência')) AS "inconsistenciasAbertas",
        (SELECT situacao FROM relatorio_semestral WHERE jornada_id = $1) AS "relatorioSituacao",
        (SELECT ativo FROM singular_versao WHERE jornada_id = $1 ORDER BY versao DESC LIMIT 1) AS "singularAtivo",
        (SELECT nivel FROM singular_versao WHERE jornada_id = $1 ORDER BY versao DESC LIMIT 1) AS "singularNivel"`,
      [jornadaId],
    )
  ).rows[0];

  return {
    dataReferencia,
    jornada: j,
    titular: titular
      ? { id: titular.profissionalId, nome: titular.profissionalNome, desde: titular.inicio }
      : null,
    substitutoAtual: substitutoAtual
      ? {
          id: substitutoAtual.profissionalId,
          nome: substitutoAtual.profissionalNome,
          inicio: substitutoAtual.inicio,
          fim: substitutoAtual.fim ?? "",
        }
      : null,
    historicoTitularidade,
    proximasAulas,
    formatosAula,
    outrasJornadasDaPessoa,
    vigenciasCurriculares,
    acompanhamentos: {
      apoiosAbertos: acomp?.apoiosAbertos ?? 0,
      inconsistenciasAbertas: acomp?.inconsistenciasAbertas ?? 0,
      relatorioSituacao: acomp?.relatorioSituacao ?? "Não iniciado",
      singularAtivo: acomp?.singularAtivo === true,
      singularNivel: acomp?.singularAtivo ? acomp.singularNivel : null,
    },
  };
}
