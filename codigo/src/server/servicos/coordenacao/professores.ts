/**
 * F2 · C-04 / C-06 / C-14 · Carteira docente da Coordenação no servidor.
 *
 * - Deriva professores exclusivamente a partir das Jornadas nos núcleos
 *   vigentes da sessão com titularidade vigente (nunca vaza Jornadas de
 *   outros núcleos).
 * - Lista também `todosDocentes` (profissionais com conta ativa e competência
 *   `professor` vigente) para seletores de Mural (C-06) e Transições (C-14).
 */
import type pg from "pg";
import { JORNADA_ATIVA_SQL } from "../jornada-ativa.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { hoje } from "../professor/comum.ts";
import { nucleosDaGestao } from "./comum.ts";

export interface JornadaDocenteItem {
  id: string;
  pessoaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  etapa: string | null;
  desde: string;
  formatosAula: string[];
  proximaAula: { id: string; data: string; horaInicio: string; tipo: string } | null;
}

export interface ProfessorCoordenacaoItem {
  id: string;
  nome: string;
  jornadas: JornadaDocenteItem[];
  acompanhamentos: {
    apoiosAbertos: number;
    relatoriosEmAnalise: number;
    inconsistenciasAbertas: number;
    orientacoesAguardandoRetorno: number;
    singularAtivos: number;
  };
  transicoes: {
    id: string;
    jornadaId: string;
    pessoaNome: string;
    tipo: string;
    inicio: string;
    fim: string | null;
  }[];
}

export async function listarProfessoresCoordenacao(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<{
  dataReferencia: string;
  professores: ProfessorCoordenacaoItem[];
  todosDocentes: { id: string; nome: string }[];
}> {
  const meus = await nucleosDaGestao(db, sessao);
  const dataReferencia = await hoje(db);

  const todosDocentes = (
    await db.query<{ id: string; nome: string }>(
      `SELECT DISTINCT p.id, p.nome_exibicao AS nome
         FROM profissional p
         JOIN conta c ON c.profissional_id = p.id AND c.situacao = 'ativa'
         JOIN competencia_conta k ON k.conta_id = c.id AND k.competencia = 'professor'
          AND k.inicio <= $1::date AND (k.fim IS NULL OR k.fim >= $1::date)
        ORDER BY p.nome_exibicao, p.id`,
      [dataReferencia],
    )
  ).rows;

  if (meus && !meus.length) {
    return { dataReferencia, professores: [], todosDocentes };
  }

  const rows = (
    await db.query<{
      profissionalId: string;
      profissionalNome: string;
      jornadaId: string;
      pessoaId: string;
      pessoaNome: string;
      nucleoId: string;
      nucleoNome: string;
      descricao: string;
      etapa: string | null;
      desde: string;
      formatosAula: string[];
      proximaAulaId: string | null;
      proximaAulaData: string | null;
      proximaAulaHora: string | null;
      proximaAulaTipo: string | null;
      apoiosAbertos: number;
      orientacoesAguardando: number;
      relatorioEmAnalise: boolean;
      inconsistenciasAbertas: number;
      singularAtivo: boolean;
    }>(
      `SELECT pr.id AS "profissionalId", pr.nome_exibicao AS "profissionalNome",
              j.id AS "jornadaId", j.pessoa_id AS "pessoaId", pe.nome AS "pessoaNome",
              j.nucleo_id AS "nucleoId", n.nome AS "nucleoNome", j.descricao, j.etapa,
              pt.inicio::text AS desde,
              COALESCE(fmt.tipos, '{}') AS "formatosAula",
              px.id AS "proximaAulaId", px.data::text AS "proximaAulaData",
              px.hora AS "proximaAulaHora", px.tipo AS "proximaAulaTipo",
              (SELECT count(*)::int FROM pedido_apoio pa
                WHERE pa.jornada_id = j.id AND pa.situacao NOT IN ('Concluído', 'Cancelado')) AS "apoiosAbertos",
              (SELECT count(*)::int FROM pedido_apoio pa
                WHERE pa.jornada_id = j.id AND pa.situacao = 'Aguardando professor') AS "orientacoesAguardando",
              EXISTS (
                SELECT 1 FROM relatorio_semestral r WHERE r.jornada_id = j.id AND r.situacao = 'Em análise'
              ) AS "relatorioEmAnalise",
              (SELECT count(*)::int FROM inconsistencia inc
                WHERE inc.jornada_id = j.id AND inc.situacao NOT IN ('Encerrada', 'Encerrada após conferência')) AS "inconsistenciasAbertas",
              COALESCE(
                (SELECT s.ativo FROM singular_versao s WHERE s.jornada_id = j.id ORDER BY s.versao DESC LIMIT 1),
                false
              ) AS "singularAtivo"
         FROM periodo_titularidade pt
         JOIN profissional pr ON pr.id = pt.profissional_id
         JOIN jornada j ON j.id = pt.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN nucleo_formacao n ON n.id = j.nucleo_id
         LEFT JOIN LATERAL (
           SELECT array_agg(DISTINCT o.tipo ORDER BY o.tipo) AS tipos
             FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
            WHERE op.jornada_id = j.id AND NOT o.cancelada
         ) fmt ON true
         LEFT JOIN LATERAL (
           SELECT o.id, o.data, to_char(o.hora_inicio, 'HH24:MI') AS hora, o.tipo
             FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
            WHERE op.jornada_id = j.id AND NOT o.cancelada AND o.data >= $2::date
            ORDER BY o.data, o.hora_inicio, o.id LIMIT 1
         ) px ON true
        WHERE pt.tipo = 'titular'
          AND pt.inicio <= $2::date AND (pt.fim IS NULL OR pt.fim >= $2::date)
          AND ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
          AND ${JORNADA_ATIVA_SQL("j")}
        ORDER BY pr.nome_exibicao, pe.nome, j.descricao`,
      [meus, dataReferencia],
    )
  ).rows;

  const transicoesRows = (
    await db.query<{
      id: string;
      jornadaId: string;
      pessoaNome: string;
      profissionalId: string;
      tipo: string;
      inicio: string;
      fim: string | null;
    }>(
      `SELECT pt.id, pt.jornada_id AS "jornadaId", pe.nome AS "pessoaNome",
              pt.profissional_id AS "profissionalId",
              CASE WHEN pt.tipo = 'substituicao' THEN 'Substituição pontual' ELSE 'Troca definitiva' END AS tipo,
              pt.inicio::text AS inicio, pt.fim::text AS fim
         FROM periodo_titularidade pt
         JOIN jornada j ON j.id = pt.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
        WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
          AND pt.tipo IN ('titular', 'substituicao')
          AND (
            pt.tipo = 'substituicao'
            OR EXISTS (
              SELECT 1 FROM periodo_titularidade p0
               WHERE p0.jornada_id = pt.jornada_id AND p0.tipo = 'titular' AND p0.inicio < pt.inicio
            )
          )
        ORDER BY pt.inicio DESC`,
      [meus],
    )
  ).rows;

  const mapa = new Map<string, ProfessorCoordenacaoItem>();
  for (const r of rows) {
    let p = mapa.get(r.profissionalId);
    if (!p) {
      p = {
        id: r.profissionalId,
        nome: r.profissionalNome,
        jornadas: [],
        acompanhamentos: {
          apoiosAbertos: 0,
          relatoriosEmAnalise: 0,
          inconsistenciasAbertas: 0,
          orientacoesAguardandoRetorno: 0,
          singularAtivos: 0,
        },
        transicoes: [],
      };
      mapa.set(r.profissionalId, p);
    }
    p.jornadas.push({
      id: r.jornadaId,
      pessoaId: r.pessoaId,
      pessoaNome: r.pessoaNome,
      nucleoId: r.nucleoId,
      nucleoNome: r.nucleoNome,
      descricao: r.descricao,
      etapa: r.etapa,
      desde: r.desde,
      formatosAula: r.formatosAula ?? [],
      proximaAula: r.proximaAulaId
        ? {
            id: r.proximaAulaId,
            data: r.proximaAulaData ?? "",
            horaInicio: r.proximaAulaHora ?? "",
            tipo: r.proximaAulaTipo ?? "",
          }
        : null,
    });
    p.acompanhamentos.apoiosAbertos += r.apoiosAbertos;
    p.acompanhamentos.orientacoesAguardandoRetorno += r.orientacoesAguardando;
    if (r.relatorioEmAnalise) p.acompanhamentos.relatoriosEmAnalise += 1;
    p.acompanhamentos.inconsistenciasAbertas += r.inconsistenciasAbertas;
    if (r.singularAtivo) p.acompanhamentos.singularAtivos += 1;
  }

  for (const t of transicoesRows) {
    const p = mapa.get(t.profissionalId);
    if (p) {
      p.transicoes.push({
        id: t.id,
        jornadaId: t.jornadaId,
        pessoaNome: t.pessoaNome,
        tipo: t.tipo,
        inicio: t.inicio,
        fim: t.fim,
      });
    }
  }

  return {
    dataReferencia,
    professores: [...mapa.values()],
    todosDocentes,
  };
}
