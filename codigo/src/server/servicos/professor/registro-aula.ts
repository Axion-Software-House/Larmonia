/**
 * ESC-01 e ESC-02 · Registro de aula (EN-11, P-04 e P-10) e agenda (EN-10,
 * P-18).
 *
 * Regras (inventário D-PD-20, CT-09 e protótipo):
 * - quem registra é quem deu a aula na data: o titular vigente nessa data
 *   (ESC-01) ou, havendo substituição vigente nessa data, o substituto
 *   (ESC-02, sem transferir titularidade). Numa turma, precisa responder por
 *   todas as Jornadas participantes;
 * - aula cancelada ou futura não é registrada; a realização precisa ser
 *   confirmada no primeiro registro;
 * - um registro por ocorrência (sem duplicar a aula); cada gravação é uma
 *   versão; só o autor edita, e a correção exige motivo;
 * - participação pedagógica (Presente ou Ausente) de todas as Jornadas,
 *   separada da frequência administrativa (PDV-10);
 * - versão esperada, chave de operação, auditoria referencial (categoria B,
 *   sem texto) e evento "Registro de aula salvo" (ESC-60).
 *
 * - no primeiro registro, guarda o retrato das orientações vigentes de cada
 *   Jornada participante (ESC-01); as correções mantêm o retrato original.
 *
 * - CT-09: com acompanhamento Singular ativo na Jornada (ESC-35), a
 *   participação traz a natureza "Atendimento Singular" e o nível de suporte,
 *   lidos no servidor no momento do registro (nunca do cliente). Na
 *   substituição, não (como na P-04).
 */
import type pg from "pg";
import {
  autorizarLeituraCategoria,
  garantirSessaoApta,
  temCompetencia,
} from "../../autorizacao/politica.ts";
import { transacao } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { NIVEIS_SUPORTE, singularAtivo } from "../coordenacao/singular.ts";

const rotuloNivel = (n: number | null) => (n ? (NIVEIS_SUPORTE[n - 1] ?? "") : "");
import {
  comChaveOperacao,
  dataValida,
  hoje,
  lerOcorrencia,
  papelNaOcorrencia,
  registrarEvento,
  responsavelNaData,
  textoObrigatorio,
  type OcorrenciaLida,
} from "./comum.ts";
import { orientacoesVigentes } from "./orientacoes.ts";

const NEGADO = "Acesso não autorizado.";
const MAX_DIAS_AGENDA = 62;

// ---------------------------------------------------------------------------
// Agenda (P-18)
// ---------------------------------------------------------------------------

export interface ItemAgenda {
  id: string;
  data: string;
  horaInicio: string;
  horaFim: string | null;
  tipo: string;
  descricao: string;
  cancelada: boolean;
  participantes: { jornadaId: string; pessoaNome: string }[];
  meuPapel: "titular" | "substituicao";
  registro: { versao: number; meu: boolean } | null;
  /** Há planejamento meu para a aula (o conteúdo é só do autor). */
  planejada: boolean;
}

/** Aulas do professor da sessão no período (até 62 dias). */
export async function listarAgenda(
  db: pg.Pool,
  sessao: SessaoPortal,
  periodo: { de: string; ate: string },
): Promise<{ dataReferencia: string; aulas: ItemAgenda[] }> {
  garantirSessaoApta(sessao);
  const de = dataValida(periodo?.de, "Informe o início do período.");
  const ate = dataValida(periodo?.ate, "Informe o fim do período.");
  if (ate < de) throw erro("E-VAL", "O fim do período é anterior ao início.");
  const dias = (Date.parse(ate) - Date.parse(de)) / 86_400_000;
  if (dias > MAX_DIAS_AGENDA) throw erro("E-VAL", "Consulte no máximo 62 dias por vez.");
  if (!temCompetencia(sessao, "professor")) return { dataReferencia: await hoje(db), aulas: [] };
  // Participante cujo responsável na data (substituto antes do titular) sou eu.
  const r = await db.query<ItemAgenda & { papeis: string[]; total: number; meus: number }>(
    `WITH resp AS (
       SELECT o.id AS ocorrencia_id, op.jornada_id,
              (SELECT pt.profissional_id FROM periodo_titularidade pt
                WHERE pt.jornada_id = op.jornada_id AND pt.tipo IN ('titular', 'substituicao')
                  AND pt.inicio <= o.data AND (pt.fim IS NULL OR pt.fim >= o.data)
                ORDER BY pt.tipo = 'substituicao' DESC, pt.inicio DESC LIMIT 1) AS prof,
              (SELECT pt.tipo FROM periodo_titularidade pt
                WHERE pt.jornada_id = op.jornada_id AND pt.tipo IN ('titular', 'substituicao')
                  AND pt.inicio <= o.data AND (pt.fim IS NULL OR pt.fim >= o.data)
                ORDER BY pt.tipo = 'substituicao' DESC, pt.inicio DESC LIMIT 1) AS tipo
         FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
        WHERE o.data BETWEEN $2::date AND $3::date)
     SELECT o.id, o.data::text AS data, to_char(o.hora_inicio, 'HH24:MI') AS "horaInicio",
            to_char(o.hora_fim, 'HH24:MI') AS "horaFim", o.tipo, o.descricao, o.cancelada,
            json_agg(json_build_object('jornadaId', r.jornada_id, 'pessoaNome', pe.nome)
                     ORDER BY pe.nome) AS participantes,
            array_agg(DISTINCT r.tipo) FILTER (WHERE r.prof = $1) AS papeis,
            ra.versao AS registro_versao, ra.autor_id = $1 AS registro_meu,
            EXISTS (SELECT 1 FROM plano_aula pa WHERE pa.ocorrencia_id = o.id AND pa.autor_id = $1) AS planejada
       FROM ocorrencia_aula o
       JOIN resp r ON r.ocorrencia_id = o.id
       JOIN jornada j ON j.id = r.jornada_id JOIN pessoa pe ON pe.id = j.pessoa_id
       LEFT JOIN registro_aula ra ON ra.ocorrencia_id = o.id
      GROUP BY o.id, ra.versao, ra.autor_id
     HAVING bool_or(r.prof = $1)
      ORDER BY o.data, o.hora_inicio, o.id`,
    [sessao.profissionalId, de, ate],
  );
  return {
    dataReferencia: await hoje(db),
    aulas: r.rows.map((x) => {
      const y = x as unknown as Record<string, unknown>;
      return {
        id: x.id,
        data: x.data,
        horaInicio: x.horaInicio,
        horaFim: x.horaFim,
        tipo: x.tipo,
        descricao: x.descricao,
        cancelada: x.cancelada,
        participantes: x.participantes,
        meuPapel: x.papeis?.includes("substituicao") ? "substituicao" : "titular",
        registro:
          y.registro_versao == null
            ? null
            : { versao: Number(y.registro_versao), meu: Boolean(y.registro_meu) },
        planejada: x.planejada,
      };
    }),
  };
}

// ---------------------------------------------------------------------------
// Leitura do registro (P-04, P-10)
// ---------------------------------------------------------------------------

export interface ParticipacaoAula {
  jornadaId: string;
  presenca: "presente" | "ausente";
  observacao: string;
  natureza: "aula" | "atendimento_singular";
  nivelSuporte: number | null;
  /** Rótulo oficial do nível (`NIVEIS_SUPORTE`), vazio sem Singular. */
  nivelSuporteRotulo: string;
}

export interface VersaoRegistroAula {
  versao: number;
  foco: string;
  trabalho: string;
  apoios: string;
  retomar: string;
  motivoCorrecao: string | null;
  registradoEm: string;
  participacoes: ParticipacaoAula[];
}

export interface LeituraRegistroAula {
  ocorrencia: OcorrenciaLida;
  /** Papel de quem consulta como responsável pela aula na data. */
  meuPapel: "titular" | "substituicao" | null;
  /** Docente responsável pela aula na data (titular ou substituto). */
  responsavelNome: string | null;
  /**
   * Continuidade (P-04, P-10): vigente do registro mais recente de outra aula
   * anterior ou do mesmo dia com algum participante em comum. Só para quem é
   * responsável pela aula.
   */
  anterior: { data: string; foco: string; trabalho: string; retomar: string } | null;
  /**
   * CT-09: participantes com acompanhamento Singular ativo e o nível, lidos
   * no servidor (só para o titular; a substituição não leva a natureza).
   */
  singular: { jornadaId: string; nivel: number; rotulo: string }[];
  /** P-10: período e observação da substituição (C-14), só para o substituto. */
  substituicao?: { inicio: string; fim: string | null; motivo: string | null } | null;
  registro: {
    id: string;
    autorId: string;
    autorNome: string;
    substituicao: boolean;
    versao: number;
    vigente: VersaoRegistroAula;
    historico: VersaoRegistroAula[];
  } | null;
}

async function exigirLeituraOcorrencia(
  db: pg.Pool,
  sessao: SessaoPortal,
  id: string,
): Promise<{ o: OcorrenciaLida; papel: "titular" | "substituicao" | null }> {
  garantirSessaoApta(sessao);
  const o = await lerOcorrencia(db, id);
  if (!o || !o.participantes.length) throw erro("E-PERM", NEGADO);
  const papel = temCompetencia(sessao, "professor")
    ? await papelNaOcorrencia(db, sessao.profissionalId, o)
    : null;
  if (!papel)
    // Gestão (Direção ou Coordenação do núcleo) lê, por Jornada participante.
    for (const p of o.participantes)
      await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId: p.jornadaId });
  return { o, papel };
}

async function versoes(db: pg.Pool, registroId: string): Promise<VersaoRegistroAula[]> {
  const v = await db.query<Omit<VersaoRegistroAula, "participacoes"> & { id: string }>(
    `SELECT id, versao, foco, trabalho, apoios, retomar, motivo_correcao AS "motivoCorrecao",
            to_char(registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
       FROM registro_aula_versao WHERE registro_id = $1 ORDER BY versao DESC`,
    [registroId],
  );
  const out: VersaoRegistroAula[] = [];
  for (const { id, ...x } of v.rows) {
    const p = await db.query<Omit<ParticipacaoAula, "nivelSuporteRotulo">>(
      `SELECT jornada_id AS "jornadaId", presenca, observacao, natureza, nivel_suporte AS "nivelSuporte"
         FROM registro_aula_participacao WHERE versao_id = $1 ORDER BY jornada_id`,
      [id],
    );
    out.push({
      ...x,
      participacoes: p.rows.map((y) => ({ ...y, nivelSuporteRotulo: rotuloNivel(y.nivelSuporte) })),
    });
  }
  return out;
}

export async function lerRegistroAula(
  db: pg.Pool,
  sessao: SessaoPortal,
  ocorrenciaId: string,
): Promise<LeituraRegistroAula> {
  const { o, papel } = await exigirLeituraOcorrencia(db, sessao, ocorrenciaId);
  const r = (
    await db.query<{ id: string; autorId: string; autorNome: string; substituicao: boolean; versao: number }>(
      `SELECT ra.id, ra.autor_id AS "autorId", p.nome_exibicao AS "autorNome", ra.substituicao, ra.versao
         FROM registro_aula ra JOIN profissional p ON p.id = ra.autor_id WHERE ra.ocorrencia_id = $1`,
      [ocorrenciaId],
    )
  ).rows[0];
  const resp = await responsavelNaData(db, o.participantes[0].jornadaId, o.data);
  const responsavelNome = resp
    ? ((
        await db.query<{ nome: string }>(`SELECT nome_exibicao AS nome FROM profissional WHERE id = $1`, [
          resp.profissionalId,
        ])
      ).rows[0]?.nome ?? null)
    : null;
  const anterior = papel
    ? ((
        await db.query<{ data: string; foco: string; trabalho: string; retomar: string }>(
          `SELECT o.data::text AS data, v.foco, v.trabalho, v.retomar
             FROM registro_aula ra
             JOIN ocorrencia_aula o ON o.id = ra.ocorrencia_id
             JOIN registro_aula_versao v ON v.registro_id = ra.id AND v.versao = ra.versao
            WHERE ra.ocorrencia_id <> $1 AND o.data <= $2::date
              AND EXISTS (SELECT 1 FROM ocorrencia_participante op
                           WHERE op.ocorrencia_id = o.id AND op.jornada_id = ANY($3::uuid[]))
            ORDER BY o.data DESC, o.hora_inicio DESC, o.id LIMIT 1`,
          [o.id, o.data, o.participantes.map((x) => x.jornadaId)],
        )
      ).rows[0] ?? null)
    : null;
  const singular: { jornadaId: string; nivel: number; rotulo: string }[] = [];
  if (papel === "titular")
    for (const x of o.participantes) {
      const sg = await singularAtivo(db, x.jornadaId);
      if (sg) singular.push({ jornadaId: x.jornadaId, nivel: sg.nivel, rotulo: rotuloNivel(sg.nivel) });
    }
  // P-10: período e observação da C-14 da substituição de quem consulta (só o substituto).
  const substituicao =
    papel === "substituicao"
      ? ((
          await db.query<{ inicio: string; fim: string | null; motivo: string | null }>(
            `SELECT inicio::text AS inicio, fim::text AS fim, motivo FROM periodo_titularidade
              WHERE profissional_id = $1 AND tipo = 'substituicao' AND jornada_id = ANY($2::uuid[])
                AND inicio <= $3::date AND (fim IS NULL OR fim >= $3::date)
              ORDER BY inicio DESC LIMIT 1`,
            [sessao.profissionalId, o.participantes.map((x) => x.jornadaId), o.data],
          )
        ).rows[0] ?? null)
      : null;
  const base = { ocorrencia: o, meuPapel: papel, responsavelNome, anterior, singular, substituicao };
  if (!r) return { ...base, registro: null };
  const [vigente, ...historico] = await versoes(db, r.id);
  return { ...base, registro: { ...r, vigente, historico } };
}

// ---------------------------------------------------------------------------
// Gravação (ESC-01, ESC-02)
// ---------------------------------------------------------------------------

export interface PedidoRegistroAula {
  ocorrenciaId: string;
  /** Versão do registro exibida (0 quando ainda não havia). */
  versaoEsperada: number;
  chaveOperacao: string;
  /** Confirmação de que a aula foi realizada (obrigatória no primeiro registro). */
  realizada?: boolean;
  foco: string;
  trabalho: string;
  apoios?: string;
  retomar?: string;
  participacoes: { jornadaId: string; presenca: string; observacao?: string }[];
  /** Obrigatório ao corrigir (versão 2 em diante). */
  motivoCorrecao?: string;
}

export interface ResultadoRegistroAula {
  registroId: string;
  versao: number;
  substituicao: boolean;
}

export async function registrarAula(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoRegistroAula,
): Promise<ResultadoRegistroAula & { repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  const foco = textoObrigatorio(p?.foco, "Informe o foco da aula.");
  const trabalho = textoObrigatorio(p?.trabalho, "Informe o que foi trabalhado.");
  if (!Number.isInteger(p.versaoEsperada) || p.versaoEsperada < 0)
    throw erro("E-VAL", "Versão esperada inválida.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "registro-aula", ator, async () => {
      const lock = await tx.query(`SELECT 1 FROM ocorrencia_aula WHERE id = $1 FOR UPDATE`, [
        p.ocorrenciaId,
      ]);
      if (!lock.rowCount) throw erro("E-PERM", NEGADO);
      const o = (await lerOcorrencia(tx, p.ocorrenciaId))!;
      const papel = await papelNaOcorrencia(tx, ator, o);
      if (!papel) throw erro("E-PERM", NEGADO);
      const dataRef = await hoje(tx);
      if (o.cancelada) throw erro("E-VAL", "Aula cancelada não é registrada.");
      if (o.data > dataRef) throw erro("E-VAL", "Aula futura ainda não pode ser registrada.");

      const atual = (
        await tx.query<{ id: string; autor_id: string; versao: number }>(
          `SELECT id, autor_id, versao FROM registro_aula WHERE ocorrencia_id = $1 FOR UPDATE`,
          [p.ocorrenciaId],
        )
      ).rows[0];
      if (atual && atual.autor_id !== ator)
        throw erro("E-PERM", "Você pode editar apenas os próprios registros.");
      if ((atual?.versao ?? 0) !== p.versaoEsperada)
        throw erro(
          "E-VER",
          "O registro mudou depois da leitura. Reabra a tela para conferir a versão mais recente.",
        );
      if (!atual && p.realizada !== true) throw erro("E-VAL", "Confirme a realização da aula.");
      const motivo = atual
        ? textoObrigatorio(p.motivoCorrecao, "Informe o motivo da correção.")
        : null;

      const ids = new Set(o.participantes.map((x) => x.jornadaId));
      const recebidas = new Map((p.participacoes ?? []).map((x) => [x.jornadaId, x]));
      if (recebidas.size !== ids.size || [...recebidas.keys()].some((j) => !ids.has(j)))
        throw erro("E-VAL", "Informe a participação de todos os alunos.");
      const presencas = [...ids].map((j) => {
        const x = recebidas.get(j)!;
        const presenca = String(x.presenca ?? "").toLowerCase();
        if (presenca !== "presente" && presenca !== "ausente")
          throw erro("E-VAL", "Informe a participação de todos os alunos.");
        return { jornadaId: j, presenca, observacao: String(x.observacao ?? "").trim() };
      });

      const versao = (atual?.versao ?? 0) + 1;
      let registroId = atual?.id;
      if (!registroId)
        registroId = (
          await tx.query<{ id: string }>(
            `INSERT INTO registro_aula (ocorrencia_id, autor_id, substituicao) VALUES ($1, $2, $3) RETURNING id`,
            [p.ocorrenciaId, ator, papel === "substituicao"],
          )
        ).rows[0].id;
      else
        await tx.query(
          `UPDATE registro_aula SET versao = $2, atualizado_em = now() WHERE id = $1`,
          [registroId, versao],
        );
      // Retrato das orientações vigentes: tirado no primeiro registro e
      // mantido nas correções.
      const retrato = atual
        ? (
            await tx.query<{ r: unknown }>(
              `SELECT retrato_orientacoes AS r FROM registro_aula_versao WHERE registro_id = $1 AND versao = 1`,
              [registroId],
            )
          ).rows[0].r
        : await Promise.all(
            [...ids].map(async (j) => ({
              jornadaId: j,
              orientacoes: (await orientacoesVigentes(tx, j)).map((o) => ({
                orientacaoId: o.orientacaoId,
                versao: o.versao,
              })),
            })),
          );
      const versaoId = (
        await tx.query<{ id: string }>(
          `INSERT INTO registro_aula_versao (registro_id, versao, foco, trabalho, apoios, retomar,
             motivo_correcao, retrato_orientacoes, data_referencia)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, larmonia_hoje()) RETURNING id`,
          [
            registroId,
            versao,
            foco,
            trabalho,
            String(p.apoios ?? "").trim(),
            String(p.retomar ?? "").trim(),
            motivo,
            JSON.stringify(retrato),
          ],
        )
      ).rows[0].id;
      for (const x of presencas) {
        const sg = papel === "substituicao" ? null : await singularAtivo(tx, x.jornadaId);
        await tx.query(
          `INSERT INTO registro_aula_participacao (versao_id, jornada_id, presenca, observacao, natureza, nivel_suporte)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [versaoId, x.jornadaId, x.presenca, x.observacao, sg ? "atendimento_singular" : "aula", sg?.nivel ?? null],
        );
      }
      const operacao = papel === "substituicao" ? "registro-aula.esc-02" : "registro-aula.esc-01";
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'registro_aula', $3, $4, $5, 'B', $6)`,
        [
          ator,
          operacao,
          registroId,
          atual?.versao ?? null,
          versao,
          JSON.stringify({ ocorrencia: p.ocorrenciaId, jornadas: [...ids] }),
        ],
      );
      await registrarEvento(tx, {
        titulo: "Registro de aula salvo",
        texto: foco,
        autorId: ator,
        operacao,
        referenciaId: registroId,
        jornadas: [...ids],
      });
      return { registroId, versao, substituicao: papel === "substituicao" };
    }),
  );
}
