/**
 * EN-10 · Agenda a partir das aulas do Emusys (somente leitura).
 *
 * Cada aula minimizada de `GET /aulas` (lida por pessoa, na reconciliação)
 * vira uma ocorrência na agenda do Portal, pela chave `id` da aula:
 * - participante: a Jornada da pessoa na disciplina da aula (`curso_id`),
 *   pelo vínculo de integração. Sem Jornada correspondente, a aula não entra
 *   (nada é criado por inferência);
 * - data, horário, tipo e cancelamento são administrativos: a releitura os
 *   atualiza. Participantes só são acrescentados;
 * - o professor da aula (`professores[0]`) é só indício (C-10), nunca
 *   titularidade nem autorização para registrar;
 * - aula sem `id`, sem disciplina ou com data ilegível é ignorada.
 *
 * Nenhum dado de aluno além do vínculo é gravado. O registro pedagógico da
 * aula é do Portal e nunca é alterado pela releitura.
 */
import type { Executor } from "../../db/conexao.ts";
import type { AulaMinimizada, IdPessoaEmusys } from "./tipos.ts";

const TIPOS = new Set(["individual", "dupla", "turma", "ensaio"]);
const DATA_HORA = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/;

/** Data e hora (AAAA-MM-DD, HH:MM) de `data_hora_*`; `null` se ilegível. */
export function partesDataHora(v: string | null): { data: string; hora: string } | null {
  const m = DATA_HORA.exec(v ?? "");
  return m ? { data: m[1], hora: m[2] } : null;
}

export async function gravarAgenda(
  tx: Executor,
  idPessoa: IdPessoaEmusys,
  aulas: AulaMinimizada[],
): Promise<number> {
  let gravadas = 0;
  for (const a of aulas) {
    const inicio = partesDataHora(a.data);
    if (!a.idAula || !a.disciplinaId || !inicio) continue;
    const j = (
      await tx.query<{ id: string; descricao: string }>(
        `SELECT j.id, j.descricao FROM jornada j
           JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
          WHERE v.id_externo = $1 AND j.disciplina_emusys_id = $2
          ORDER BY j.criado_em LIMIT 1`,
        [idPessoa, a.disciplinaId],
      )
    ).rows[0];
    if (!j) continue;
    const fim = partesDataHora(a.dataFim);
    const tipo = TIPOS.has((a.tipo ?? "").toLowerCase()) ? a.tipo!.toLowerCase() : "individual";
    const o = await tx.query<{ id: string }>(
      `INSERT INTO ocorrencia_aula (origem, id_externo, data, hora_inicio, hora_fim, tipo, descricao,
         cancelada, id_professor_indicio)
       VALUES ('emusys', $1, $2::date, $3::time, $4::time, $5, $6, $7, $8)
       ON CONFLICT (id_externo) WHERE id_externo IS NOT NULL DO UPDATE SET
         data = EXCLUDED.data, hora_inicio = EXCLUDED.hora_inicio, hora_fim = EXCLUDED.hora_fim,
         tipo = EXCLUDED.tipo, cancelada = EXCLUDED.cancelada,
         id_professor_indicio = EXCLUDED.id_professor_indicio, atualizada_em = now()
       RETURNING id`,
      [
        a.idAula,
        inicio.data,
        inicio.hora,
        fim && fim.data === inicio.data ? fim.hora : null,
        tipo,
        a.disciplinaNome?.trim() || j.descricao,
        a.cancelada,
        a.idProfessorDaAula,
      ],
    );
    await tx.query(
      `INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [o.rows[0].id, j.id],
    );
    gravadas++;
  }
  return gravadas;
}
