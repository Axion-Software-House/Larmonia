/**
 * C-12 e P-07 · Apresentações do Recital (EN-26; ESC-16, ESC-17; CT-11).
 *
 * Regras dos formulários existentes (`PresentationForm`, `PerformanceForm`),
 * no servidor:
 * - ESC-16 · preparar ou alterar: toda apresentação tem edição; edição
 *   encerrada não aceita alteração comum; participantes só com confirmação
 *   na mesma edição; duração de 1 a 180 segundos; a quantidade de
 *   participantes corresponde à formação (Solo, Dupla, Trio); alteração com
 *   motivo e versão esperada; cada gravação é uma versão (nada some em
 *   silêncio).
 * - ESC-17 · realização: uma por apresentação, com o registro geral e a
 *   presença de cada participante; entra na linha do tempo das Jornadas.
 *
 * Quem grava (inventário D-PD-20; CT-11, item 9):
 * - o professor titular vigente de ao menos uma Jornada participante (P-07);
 * - a Coordenação com o núcleo de todas as Jornadas participantes (C-12):
 *   a participação de vários núcleos não abre Jornadas de outro núcleo.
 * A realização é registrada pela Coordenação. A Direção acompanha.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";
import { comChaveOperacao, registrarEvento, textoObrigatorio, titularVigente } from "../professor/comum.ts";
import { NEGADO } from "./comum.ts";

export const FORMACOES = ["Solo", "Dupla", "Trio", "Grupo", "Banda"] as const;
export const PREPARACOES = ["Em preparação", "Repertório definido", "Em ensaio", "Pronto para apresentação"] as const;
const QUANTIDADE: Record<string, number> = { Solo: 1, Dupla: 2, Trio: 3 };
const ENCERRADA = "Edição encerrada: alterações só por retificação na C-12.";

interface Linha {
  id: string;
  edicao_id: string;
  preparacao: string;
  participantes: string[];
  versao: number;
}

/** Núcleo de cada Jornada (desconhecida: nenhuma permissão). */
async function nucleosDasJornadas(db: Executor, jornadas: string[]) {
  const r = await db.query<{ id: string; nucleo_id: string }>(
    `SELECT id, nucleo_id FROM jornada WHERE id = ANY($1::uuid[])`,
    [jornadas],
  );
  return new Map(r.rows.map((x) => [x.id, x.nucleo_id]));
}

async function coordenacaoComTodos(db: Executor, sessao: SessaoPortal, jornadas: string[]) {
  if (!temCompetencia(sessao, "coordenacao")) return false;
  const meus = await nucleosVigentes(db, sessao.profissionalId);
  const nucleos = await nucleosDasJornadas(db, jornadas);
  return jornadas.length > 0 && jornadas.every((j) => nucleos.has(j) && meus.includes(nucleos.get(j)!));
}

async function professorDeAlguma(db: Executor, sessao: SessaoPortal, jornadas: string[]) {
  if (!temCompetencia(sessao, "professor")) return false;
  for (const j of jornadas) if (await titularVigente(db, sessao.profissionalId, j)) return true;
  return false;
}

async function edicaoAberta(db: Executor, edicaoId: string) {
  const e = (
    await db.query<{ situacao: string }>(`SELECT situacao FROM recital_edicao WHERE id::text = $1 FOR SHARE`, [edicaoId])
  ).rows[0];
  if (!e) throw erro("E-VAL", "Informe a edição do Recital.");
  if (e.situacao === "Encerrada") throw erro("E-VAL", ENCERRADA);
}

// ---------------------------------------------------------------------------
// ESC-16 · Preparar ou alterar
// ---------------------------------------------------------------------------

export interface PedidoApresentacao {
  /** Ausente: nova apresentação. */
  apresentacaoId?: string;
  chaveOperacao: string;
  /** 0 para nova. */
  versaoEsperada: number;
  edicaoId: string;
  musica: string;
  autoria: string;
  arranjo?: string;
  duracao: number;
  formacao: string;
  /** AAAA-MM-DD ou ausente ("A definir"). */
  dataApresentacao?: string | null;
  preparacao: string;
  acompanhamento?: string;
  cuidados?: string;
  participantes: { jornadaId: string; funcao?: string }[];
  /** Obrigatório na alteração. */
  motivo?: string;
  /** "professor" ou "coordenacao", quando a pessoa tem as duas. */
  atuacao?: string;
}

const opcional = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function salvarApresentacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoApresentacao,
): Promise<{ apresentacaoId: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  const musica = textoObrigatorio(p?.musica, "Informe a música.");
  const autoria = textoObrigatorio(p.autoria, "Informe a autoria ou o compositor.");
  const participantes = (Array.isArray(p.participantes) ? p.participantes : []).filter((x) => UUID.test(String(x?.jornadaId)));
  const jornadas = [...new Set(participantes.map((x) => String(x.jornadaId)))];
  const duracao = Number(p.duracao);
  if (!Number.isInteger(duracao) || duracao < 1 || duracao > 180 || !jornadas.length)
    throw erro("E-VAL", "Informe participantes e duração de 1 a 180 segundos.");
  if (!FORMACOES.includes(p.formacao as (typeof FORMACOES)[number])) throw erro("E-VAL", "Escolha a formação.");
  if (QUANTIDADE[p.formacao] && jornadas.length !== QUANTIDADE[p.formacao])
    throw erro("E-VAL", "A quantidade de participantes deve corresponder à formação.");
  if (!PREPARACOES.includes(p.preparacao as (typeof PREPARACOES)[number]))
    throw erro("E-VAL", "Escolha o estágio de preparação.");
  const data = opcional(p.dataApresentacao);
  if (data && !/^\d{4}-\d{2}-\d{2}$/.test(data)) throw erro("E-VAL", "Data da apresentação inválida.");
  const nova = !p.apresentacaoId;
  const motivo = nova ? null : textoObrigatorio(p.motivo, "Informe o motivo da alteração.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "recital.esc-16", ator, async () => {
      const coordenacao = await coordenacaoComTodos(tx, sessao, jornadas);
      const professor = await professorDeAlguma(tx, sessao, jornadas);
      const origem =
        p.atuacao === "coordenacao" && coordenacao
          ? "coordenacao"
          : p.atuacao === "professor" && professor
            ? "professor"
            : !p.atuacao && (professor || coordenacao)
              ? professor
                ? "professor"
                : "coordenacao"
              : null;
      if (!origem) throw erro("E-PERM", NEGADO);
      let atual: Linha | undefined;
      if (!nova) {
        atual = (
          await tx.query<Linha>(
            `SELECT id, edicao_id, preparacao, participantes, versao FROM apresentacao_recital WHERE id::text = $1 FOR UPDATE`,
            [p.apresentacaoId],
          )
        ).rows[0];
        if (!atual) throw erro("E-PERM", NEGADO);
        if (atual.versao !== p.versaoEsperada)
          throw erro("E-VER", "A apresentação mudou depois da leitura. Reabra antes de salvar.");
        if (atual.preparacao === "Realizada") throw erro("E-VAL", "A realização já está registrada.");
        if (atual.edicao_id !== p.edicaoId) throw erro("E-VAL", "A edição da apresentação não muda.");
      } else if (p.versaoEsperada !== 0) throw erro("E-VER", "A apresentação mudou depois da leitura. Reabra antes de salvar.");
      await edicaoAberta(tx, String(p.edicaoId));
      // Confirmação só vale na própria edição.
      const confirmadas = (
        await tx.query<{ jornada_id: string }>(
          `SELECT DISTINCT jornada_id FROM indicacao_experiencia
            WHERE tipo = 'Recital / apresentação' AND edicao_id = $1 AND participacao = 'Confirmada'
              AND jornada_id = ANY($2::uuid[])`,
          [p.edicaoId, jornadas],
        )
      ).rows.map((x) => x.jornada_id);
      if (jornadas.some((j) => !confirmadas.includes(j)))
        throw erro("E-VAL", "Todos os participantes precisam estar confirmados nesta edição.");
      const funcoes = Object.fromEntries(participantes.map((x) => [x.jornadaId, opcional(x.funcao) ?? ""]));
      const dados = {
        musica,
        autoria,
        arranjo: opcional(p.arranjo),
        duracao,
        formacao: p.formacao,
        dataApresentacao: data,
        preparacao: p.preparacao,
        acompanhamento: opcional(p.acompanhamento),
        cuidados: opcional(p.cuidados),
        participantes: jornadas,
        funcoes,
      };
      let id: string;
      if (nova)
        id = (
          await tx.query<{ id: string }>(
            `INSERT INTO apresentacao_recital (edicao_id, musica, autoria, arranjo, duracao, formacao, data_apresentacao,
               preparacao, acompanhamento, cuidados, participantes, funcoes, criada_por)
             VALUES ($1, $2, $3, $4, $5, $6, $7::date, $8, $9, $10, $11::uuid[], $12, $13) RETURNING id`,
            [p.edicaoId, musica, autoria, dados.arranjo, duracao, p.formacao, data, p.preparacao, dados.acompanhamento, dados.cuidados, jornadas, JSON.stringify(funcoes), ator],
          )
        ).rows[0].id;
      else {
        id = atual!.id;
        await tx.query(
          `UPDATE apresentacao_recital SET musica = $2, autoria = $3, arranjo = $4, duracao = $5, formacao = $6,
                  data_apresentacao = $7::date, preparacao = $8, acompanhamento = $9, cuidados = $10,
                  participantes = $11::uuid[], funcoes = $12, versao = versao + 1, atualizada_em = now()
            WHERE id = $1`,
          [id, musica, autoria, dados.arranjo, duracao, p.formacao, data, p.preparacao, dados.acompanhamento, dados.cuidados, jornadas, JSON.stringify(funcoes)],
        );
      }
      const versao = (atual?.versao ?? 0) + 1;
      await tx.query(
        `INSERT INTO apresentacao_recital_versao (apresentacao_id, versao, dados, motivo, origem, autor_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, versao, JSON.stringify(dados), motivo, origem, ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'recital.esc-16', 'apresentacao_recital', $2, $3, $4, 'B', $5)`,
        [ator, id, atual?.versao ?? null, versao, JSON.stringify({ edicao: p.edicaoId, jornadas, origem })],
      );
      await registrarEvento(tx, {
        titulo: "Apresentação preparada",
        texto: musica,
        autorId: ator,
        operacao: "recital.esc-16",
        referenciaId: id,
        jornadas,
      });
      return { apresentacaoId: id, versao };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-17 · Realização
// ---------------------------------------------------------------------------

export async function registrarRealizacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: {
    apresentacaoId: string;
    chaveOperacao: string;
    versaoEsperada: number;
    texto: string;
    participantes: { jornadaId: string; presenca: string; observacao?: string }[];
  },
): Promise<{ versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  const texto = textoObrigatorio(p?.texto, "Escreva o registro geral da experiência.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "recital.esc-17", ator, async () => {
      const a = (
        await tx.query<Linha & { musica: string }>(
          `SELECT id, edicao_id, preparacao, participantes, versao, musica FROM apresentacao_recital
            WHERE id = $1 FOR UPDATE`,
          [p.apresentacaoId],
        )
      ).rows[0];
      if (!a || !(await coordenacaoComTodos(tx, sessao, a.participantes))) throw erro("E-PERM", NEGADO);
      if (a.versao !== p.versaoEsperada)
        throw erro("E-VER", "A apresentação mudou depois da leitura. Reabra antes de salvar.");
      if (a.preparacao === "Realizada") throw erro("E-VAL", "A realização já está registrada.");
      await edicaoAberta(tx, a.edicao_id);
      const presencas = new Map((Array.isArray(p.participantes) ? p.participantes : []).map((x) => [String(x.jornadaId), x]));
      if (presencas.size !== a.participantes.length || a.participantes.some((j) => !presencas.has(j)))
        throw erro("E-VAL", "Informe a participação de cada participante.");
      for (const j of a.participantes)
        if (!["Presente", "Ausente"].includes(String(presencas.get(j)!.presenca)))
          throw erro("E-VAL", "Informe a participação de cada participante.");
      await tx.query(`INSERT INTO apresentacao_realizacao (apresentacao_id, texto, autor_id) VALUES ($1, $2, $3)`, [
        a.id,
        texto,
        ator,
      ]);
      for (const j of a.participantes) {
        const x = presencas.get(j)!;
        await tx.query(
          `INSERT INTO apresentacao_realizacao_participante (apresentacao_id, jornada_id, presenca, observacao)
           VALUES ($1, $2, $3, $4)`,
          [a.id, j, x.presenca, opcional(x.observacao)],
        );
      }
      await tx.query(
        `UPDATE apresentacao_recital SET preparacao = 'Realizada', versao = versao + 1, atualizada_em = now() WHERE id = $1`,
        [a.id],
      );
      await tx.query(
        `INSERT INTO apresentacao_recital_versao (apresentacao_id, versao, dados, motivo, origem, autor_id)
         VALUES ($1, $2, '{"preparacao": "Realizada"}', 'Realização registrada', 'coordenacao', $3)`,
        [a.id, a.versao + 1, ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'recital.esc-17', 'apresentacao_recital', $2, $3, $4, 'B', $5)`,
        [ator, a.id, a.versao, a.versao + 1, JSON.stringify({ edicao: a.edicao_id })],
      );
      await registrarEvento(tx, {
        titulo: "Experiência realizada",
        texto,
        autorId: ator,
        operacao: "recital.esc-17",
        referenciaId: a.id,
        jornadas: a.participantes,
      });
      return { versao: a.versao + 1 };
    }),
  );
}

// ---------------------------------------------------------------------------
// Leitura
// ---------------------------------------------------------------------------

export interface Apresentacao {
  id: string;
  edicaoId: string;
  edicaoNome: string;
  musica: string;
  autoria: string;
  arranjo: string | null;
  duracao: number;
  formacao: string;
  dataApresentacao: string | null;
  preparacao: string;
  acompanhamento: string | null;
  cuidados: string | null;
  participantes: { jornadaId: string; pessoaNome: string; funcao: string; presenca: string | null; observacao?: string | null }[];
  versao: number;
  realizacao: {
    texto: string;
    data: string;
    autorNome: string;
    registradoEm: string;
  } | null;
  versoes: { versao: number; motivo: string | null; origem: string; autorNome: string; registradoEm: string }[];
}

/**
 * Coordenação: apresentações com alguma Jornada dos seus núcleos; Direção:
 * todas; professor: as que incluem Jornada em que é titular vigente.
 */
export async function listarApresentacoes(db: pg.Pool, sessao: SessaoPortal, edicaoId?: string): Promise<Apresentacao[]> {
  garantirSessaoApta(sessao);
  const direcao = temCompetencia(sessao, "direcao");
  const nucleos = temCompetencia(sessao, "coordenacao") ? await nucleosVigentes(db, sessao.profissionalId) : [];
  const professor = temCompetencia(sessao, "professor");
  if (!direcao && !nucleos.length && !professor) throw erro("E-PERM", NEGADO);
  const r = await db.query<Omit<Apresentacao, "participantes"> & { jornadas: string[]; funcoes: Record<string, string> }>(
    `SELECT a.id, a.edicao_id AS "edicaoId", e.nome AS "edicaoNome", a.musica, a.autoria, a.arranjo, a.duracao,
            a.formacao, a.data_apresentacao::text AS "dataApresentacao", a.preparacao, a.acompanhamento, a.cuidados,
            a.participantes AS jornadas, a.funcoes, a.versao
       FROM apresentacao_recital a JOIN recital_edicao e ON e.id = a.edicao_id
      WHERE ($1::uuid IS NULL OR a.edicao_id = $1)
        AND ($2 OR EXISTS (SELECT 1 FROM jornada j WHERE j.id = ANY(a.participantes) AND j.nucleo_id = ANY($3))
             OR ($4 AND EXISTS (SELECT 1 FROM periodo_titularidade pt WHERE pt.jornada_id = ANY(a.participantes)
                     AND pt.profissional_id = $5 AND pt.tipo = 'titular'
                     AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje()))))
      ORDER BY e.nome DESC, a.criada_em, a.id`,
    [edicaoId ?? null, direcao, nucleos, professor, sessao.profissionalId],
  );
  const out: Apresentacao[] = [];
  for (const { jornadas, funcoes, ...a } of r.rows) {
    const ps = (
      await db.query<{ jornadaId: string; pessoaNome: string; presenca: string | null; observacao: string | null }>(
        `SELECT j.id AS "jornadaId", pe.nome AS "pessoaNome", rp.presenca, rp.observacao
           FROM jornada j JOIN pessoa pe ON pe.id = j.pessoa_id
           LEFT JOIN apresentacao_realizacao_participante rp ON rp.apresentacao_id = $1 AND rp.jornada_id = j.id
          WHERE j.id = ANY($2::uuid[])`,
        [a.id, jornadas],
      )
    ).rows;
    const real = (
      await db.query<{ texto: string; data: string; autorNome: string; registradoEm: string }>(
        `SELECT r.texto, r.data::text AS data, p.nome_exibicao AS "autorNome",
                to_char(r.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
           FROM apresentacao_realizacao r JOIN profissional p ON p.id = r.autor_id
          WHERE r.apresentacao_id = $1`,
        [a.id],
      )
    ).rows[0] ?? null;
    const versoes = (
      await db.query<{ versao: number; motivo: string | null; origem: string; autorNome: string; registradoEm: string }>(
        `SELECT v.versao, v.motivo, v.origem, p.nome_exibicao AS "autorNome",
                to_char(v.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
           FROM apresentacao_recital_versao v JOIN profissional p ON p.id = v.autor_id
          WHERE v.apresentacao_id = $1
          ORDER BY v.versao DESC`,
        [a.id],
      )
    ).rows;
    out.push({
      ...a,
      participantes: jornadas.map((j) => {
        const x = ps.find((y) => y.jornadaId === j)!;
        return { ...x, funcao: funcoes[j] ?? "" };
      }),
      realizacao: real,
      versoes,
    });
  }
  return out;
}
