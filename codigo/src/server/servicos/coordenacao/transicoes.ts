/**
 * F2 · C-14 (ESC-36) · Leitura das substituições e trocas definitivas de
 * titularidade nos núcleos vigentes da sessão (Direção: todas).
 */
import type pg from "pg";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { hoje } from "../professor/comum.ts";
import { nucleosDaGestao } from "./comum.ts";

export interface TransicaoCoordenacaoItem {
  id: string;
  jornadaId: string;
  jornadaVersao: number;
  pessoaId: string;
  pessoaNome: string;
  descricao: string;
  nucleoId: string;
  nucleoNome: string;
  tipo: "Substituição pontual" | "Troca definitiva";
  situacao: "Programada" | "Em vigor" | "Efetivada" | "Encerrada";
  professorAnterior: { id: string; nome: string } | null;
  professorNovo: { id: string; nome: string };
  inicio: string;
  fim: string | null;
  motivo: string | null;
  registradoPorNome: string;
  registradoEm: string;
  /** "emusys" quando a sincronização registrou (BC-C-05); nulo se foi no Portal. */
  origem: "emusys" | null;
  aulasNoPeriodo: {
    id: string;
    data: string;
    horaInicio: string;
    tipo: string;
    registrada: boolean;
  }[];
}

export async function listarTransicoesCoordenacao(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<{ dataReferencia: string; transicoes: TransicaoCoordenacaoItem[] }> {
  const meus = await nucleosDaGestao(db, sessao);
  const dataReferencia = await hoje(db);
  if (meus && !meus.length) return { dataReferencia, transicoes: [] };

  const rows = (
    await db.query<{
      id: string;
      jornadaId: string;
      jornadaVersao: number;
      pessoaId: string;
      pessoaNome: string;
      descricao: string;
      nucleoId: string;
      nucleoNome: string;
      tipoRaw: string;
      professorAnteriorId: string | null;
      professorAnteriorNome: string | null;
      professorNovoId: string;
      professorNovoNome: string;
      inicio: string;
      fim: string | null;
      motivo: string | null;
      registradoPorNome: string;
      registradoEm: string;
      origem: string | null;
    }>(
      `SELECT pt.id, pt.jornada_id AS "jornadaId", j.versao AS "jornadaVersao",
              j.pessoa_id AS "pessoaId", pe.nome AS "pessoaNome",
              j.descricao, j.nucleo_id AS "nucleoId", n.nome AS "nucleoNome",
              pt.tipo AS "tipoRaw",
              ant.profissional_id AS "professorAnteriorId", ant.nome_exibicao AS "professorAnteriorNome",
              pt.profissional_id AS "professorNovoId", novo.nome_exibicao AS "professorNovoNome",
              pt.inicio::text AS inicio, pt.fim::text AS fim, pt.motivo, pt.origem,
              reg.nome_exibicao AS "registradoPorNome",
              to_char(pt.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
         FROM periodo_titularidade pt
         JOIN jornada j ON j.id = pt.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN nucleo_formacao n ON n.id = j.nucleo_id
         JOIN profissional novo ON novo.id = pt.profissional_id
         JOIN profissional reg ON reg.id = pt.registrado_por
         LEFT JOIN LATERAL (
           SELECT p2.profissional_id, pr2.nome_exibicao
             FROM periodo_titularidade p2 JOIN profissional pr2 ON pr2.id = p2.profissional_id
            WHERE p2.jornada_id = pt.jornada_id AND p2.tipo = 'titular'
              AND (p2.inicio < pt.inicio OR (p2.inicio = pt.inicio AND p2.registrado_em < pt.registrado_em))
            ORDER BY p2.inicio DESC, p2.registrado_em DESC LIMIT 1
         ) ant ON true
        WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
          AND pt.tipo IN ('titular', 'substituicao')
          AND (
            pt.tipo = 'substituicao'
            OR EXISTS (
              SELECT 1 FROM periodo_titularidade p0
               WHERE p0.jornada_id = pt.jornada_id AND p0.tipo = 'titular' AND p0.inicio < pt.inicio
            )
          )
        ORDER BY pt.inicio DESC, pt.registrado_em DESC`,
      [meus],
    )
  ).rows;

  // Aulas de todos os períodos numa só consulta (até 30 por período).
  type Aula = TransicaoCoordenacaoItem["aulasNoPeriodo"][number];
  const aulas = new Map<string, Aula[]>();
  if (rows.length)
    for (const { periodoId, ...aula } of (
      await db.query<Aula & { periodoId: string }>(
        `SELECT pt.id AS "periodoId", x.id, x.data::text AS data,
                to_char(x.hora_inicio, 'HH24:MI') AS "horaInicio", x.tipo,
                EXISTS (SELECT 1 FROM registro_aula ra WHERE ra.ocorrencia_id = x.id) AS registrada
           FROM periodo_titularidade pt
          CROSS JOIN LATERAL (
            SELECT o.id, o.data, o.hora_inicio, o.tipo
              FROM ocorrencia_aula o
              JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
             WHERE op.jornada_id = pt.jornada_id AND NOT o.cancelada
               AND o.data >= pt.inicio
               AND (pt.tipo <> 'substituicao' OR pt.fim IS NULL OR o.data <= pt.fim)
             ORDER BY o.data, o.hora_inicio, o.id
             LIMIT 30
          ) x
          WHERE pt.id = ANY($1::uuid[])
          ORDER BY pt.id, x.data, x.hora_inicio, x.id`,
        [rows.map((r) => r.id)],
      )
    ).rows)
      aulas.set(periodoId, [...(aulas.get(periodoId) ?? []), aula]);

  const transicoes: TransicaoCoordenacaoItem[] = [];
  for (const r of rows) {
    const tipo = r.tipoRaw === "substituicao" ? "Substituição pontual" : "Troca definitiva";
    let situacao: TransicaoCoordenacaoItem["situacao"];
    if (r.inicio > dataReferencia) {
      situacao = "Programada";
    } else if (tipo === "Substituição pontual") {
      situacao = r.fim && r.fim < dataReferencia ? "Encerrada" : "Em vigor";
    } else {
      situacao = "Efetivada";
    }

    transicoes.push({
      id: r.id,
      jornadaId: r.jornadaId,
      jornadaVersao: r.jornadaVersao,
      pessoaId: r.pessoaId,
      pessoaNome: r.pessoaNome,
      descricao: r.descricao,
      nucleoId: r.nucleoId,
      nucleoNome: r.nucleoNome,
      tipo,
      situacao,
      professorAnterior: r.professorAnteriorId
        ? { id: r.professorAnteriorId, nome: r.professorAnteriorNome ?? "" }
        : null,
      professorNovo: { id: r.professorNovoId, nome: r.professorNovoNome },
      inicio: r.inicio,
      fim: r.fim,
      motivo: r.motivo,
      registradoPorNome: r.registradoPorNome,
      registradoEm: r.registradoEm,
      origem: r.origem === "emusys" ? "emusys" : null,
      aulasNoPeriodo: aulas.get(r.id) ?? [],
    });
  }

  return { dataReferencia, transicoes };
}
