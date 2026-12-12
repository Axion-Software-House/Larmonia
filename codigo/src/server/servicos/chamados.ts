/**
 * Chamados de suporte de funcionamento (T-04; P-15 e S-11). V1.0 desde
 * 11/12/2026, junto com a Área Técnica.
 *
 * Mesmas regras da `TechnicalSupport` do protótipo, no servidor:
 * - qualquer conta com competência vigente informa um problema técnico, em
 *   nome da área em que está (a área precisa ser uma competência da sessão):
 *   assunto, tela ou percurso, quando ocorreu e o relato, todos
 *   obrigatórios; nasce "Aguardando análise técnica";
 * - quem informou vê só os próprios chamados; o Técnico vê todos e registra
 *   o retorno técnico com a situação; a Direção acompanha todos e, pela
 *   Área Técnica, também registra o retorno técnico;
 * - o solicitante acrescenta informação ou diz que o problema continua (o
 *   chamado volta a "Aguardando análise técnica") ou confirma a solução,
 *   só depois de "Correção disponibilizada" ou "Resolvido";
 * - o relato não muda; cada ato é um evento (só inclusão) e muda a
 *   situação com nova versão (versão esperada, chave de operação, auditoria
 *   referencial sem o texto, data do servidor).
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../autorizacao/politica.ts";
import { transacao } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import { ehCompetencia, type Competencia } from "../identidade/competencias.ts";
import type { SessaoPortal } from "../identidade/sessao.ts";
import { comChaveOperacao, textoObrigatorio } from "./professor/comum.ts";

const NEGADO = "Acesso não autorizado.";
const ISO = (col: string) => `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

export const ASSUNTOS_CHAMADO = [
  "Navegação ou botão",
  "Registro ou rascunho não salvo",
  "Pedido ou resposta não chegou",
  "Acesso ou permissão",
  "Integração com Emusys",
  "Relatório ou exportação",
  "Formação MIL",
  "Outro problema",
] as const;
export const SITUACOES_TECNICAS = [
  "Em análise técnica",
  "Aguardando informação",
  "Correção disponibilizada",
  "Resolvido",
] as const;
export const ACOES_SOLICITANTE = ["Acrescentar informação", "O problema continua", "Confirmar solução"] as const;
const AGUARDANDO = "Aguardando análise técnica";
export const SOLUCAO_ANTES = "Aguarde o retorno técnico antes de confirmar a solução.";

export interface EventoChamado {
  acao: string;
  texto: string;
  situacaoDepois: string;
  origem: "tecnico" | "solicitante";
  autorNome: string;
  registradoEm: string;
}

export interface ChamadoLido {
  id: string;
  area: Competencia;
  solicitanteNome: string;
  /** O chamado é da própria sessão (pode registrar a conferência). */
  proprio: boolean;
  assunto: string;
  tela: string;
  ocorrido: string;
  texto: string;
  situacao: string;
  versao: number;
  registradoEm: string;
  atualizadoEm: string;
  eventos: EventoChamado[];
}

export interface RespostaChamados {
  /** A sessão registra o retorno técnico (Técnico ou Direção). */
  podeResponder: boolean;
  chamados: ChamadoLido[];
}

const podeVerTodos = (s: SessaoPortal) => temCompetencia(s, "tecnico") || temCompetencia(s, "direcao");

/**
 * Lista os chamados. `todos` (T-04, acompanhamento) exige Técnico ou
 * Direção; sem ele, só os da própria sessão (P-15, S-11), opcionalmente
 * filtrados pela área.
 */
export async function listarChamados(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
  filtro: { todos?: boolean; area?: string } = {},
): Promise<RespostaChamados> {
  garantirSessaoApta(sessao);
  if (!sessao.competencias.length) throw erro("E-PERM", NEGADO);
  if (filtro.todos && !podeVerTodos(sessao)) throw erro("E-PERM", NEGADO);
  const area = filtro.area && ehCompetencia(filtro.area) ? filtro.area : null;
  const r = await db.query<Omit<ChamadoLido, "eventos">>(
    `SELECT c.id, c.area, p.nome_exibicao AS "solicitanteNome", c.solicitante_id = $1 AS proprio,
            c.assunto, c.tela, c.ocorrido, c.texto, c.situacao, c.versao,
            ${ISO("c.registrado_em")} AS "registradoEm", ${ISO("c.atualizado_em")} AS "atualizadoEm"
       FROM chamado_suporte c JOIN profissional p ON p.id = c.solicitante_id
      WHERE ($2 OR c.solicitante_id = $1) AND ($3::text IS NULL OR c.area = $3)
      ORDER BY c.registrado_em DESC, c.id`,
    [sessao.profissionalId, !!filtro.todos, area],
  );
  const ids = r.rows.map((c) => c.id);
  const ev = ids.length
    ? (
        await db.query<EventoChamado & { chamadoId: string }>(
          `SELECT e.chamado_id AS "chamadoId", e.acao, e.texto, e.situacao_depois AS "situacaoDepois", e.origem,
                  p.nome_exibicao AS "autorNome", ${ISO("e.registrado_em")} AS "registradoEm"
             FROM chamado_suporte_evento e JOIN profissional p ON p.id = e.autor_id
            WHERE e.chamado_id = ANY($1::uuid[]) ORDER BY e.registrado_em, e.id`,
          [ids],
        )
      ).rows
    : [];
  return {
    podeResponder: podeVerTodos(sessao),
    chamados: r.rows.map((c) => ({
      ...c,
      eventos: ev.filter((e) => e.chamadoId === c.id).map(({ chamadoId: _, ...e }) => e),
    })),
  };
}

export interface NovoChamado {
  chaveOperacao: string;
  area: string;
  assunto: string;
  tela: string;
  ocorrido: string;
  texto: string;
}

export async function abrirChamado(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: NovoChamado,
): Promise<{ id: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  // A área é uma competência da própria sessão; nunca concede nada.
  if (!ehCompetencia(p?.area) || !temCompetencia(sessao, p.area)) throw erro("E-PERM", NEGADO);
  if (!ASSUNTOS_CHAMADO.includes(p.assunto as (typeof ASSUNTOS_CHAMADO)[number]))
    throw erro("E-VAL", "Escolha o assunto do chamado.");
  const tela = textoObrigatorio(p.tela, "Informe a tela ou o percurso afetado.");
  const ocorrido = textoObrigatorio(p.ocorrido, "Informe quando ocorreu.");
  const texto = textoObrigatorio(p.texto, "Descreva o que aconteceu e o que você esperava.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "chamado.abrir", ator, async () => {
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO chamado_suporte (solicitante_id, area, assunto, tela, ocorrido, texto)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
          [ator, p.area, p.assunto, tela, ocorrido, texto],
        )
      ).rows[0].id;
      await tx.query(
        `SELECT registrar_auditoria($1, 'chamado.abrir', 'chamado_suporte', $2, NULL, 1, 'A', $3)`,
        [ator, id, JSON.stringify({ area: p.area, assunto: p.assunto })],
      );
      return { id, versao: 1 };
    }),
  );
}

export interface AtoChamado {
  chamadoId: string;
  chaveOperacao: string;
  versaoEsperada: number;
  /** Retorno técnico: uma das SITUACOES_TECNICAS. */
  situacao?: string;
  /** Conferência do solicitante: uma das ACOES_SOLICITANTE. */
  acao?: string;
  texto: string;
}

async function atuar(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: AtoChamado,
  operacao: string,
  decidir: (c: { solicitante_id: string; situacao: string }) => {
    acao: string;
    situacao: string;
    origem: "tecnico" | "solicitante";
  },
) {
  const texto = textoObrigatorio(p.texto, "Descreva o retorno.");
  if (!Number.isInteger(p?.versaoEsperada)) throw erro("E-VAL", "Versão esperada inválida.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, operacao, ator, async () => {
      const c = (
        await tx.query<{ solicitante_id: string; situacao: string; versao: number }>(
          `SELECT solicitante_id, situacao, versao FROM chamado_suporte WHERE id = $1 FOR UPDATE`,
          [p.chamadoId],
        )
      ).rows[0];
      if (!c) throw erro("E-PERM", NEGADO);
      const d = decidir(c);
      if (c.versao !== p.versaoEsperada) throw erro("E-VER", "O chamado mudou. Reabra antes de registrar.");
      await tx.query(
        `UPDATE chamado_suporte SET situacao = $2, versao = versao + 1, atualizado_em = now() WHERE id = $1`,
        [p.chamadoId, d.situacao],
      );
      await tx.query(
        `INSERT INTO chamado_suporte_evento (chamado_id, acao, texto, situacao_depois, origem, autor_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [p.chamadoId, d.acao, texto, d.situacao, d.origem, ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'chamado_suporte', $3, $4, $5, 'A', $6)`,
        [ator, operacao, p.chamadoId, c.versao, c.versao + 1, JSON.stringify({ acao: d.acao, situacao: d.situacao })],
      );
      return { situacao: d.situacao, versao: c.versao + 1 };
    }),
  );
}

/** T-04 · retorno técnico (Técnico ou Direção). */
export async function responderChamado(db: pg.Pool, sessao: SessaoPortal, p: AtoChamado) {
  garantirSessaoApta(sessao);
  if (!podeVerTodos(sessao)) throw erro("E-PERM", NEGADO);
  if (!SITUACOES_TECNICAS.includes(p?.situacao as (typeof SITUACOES_TECNICAS)[number]))
    throw erro("E-VAL", "Escolha a situação do chamado.");
  return atuar(db, sessao, p, "chamado.retorno-tecnico", () => ({
    acao: "Retorno técnico",
    situacao: p.situacao!,
    origem: "tecnico",
  }));
}

/** P-15, S-11 · conferência de quem informou o problema. */
export async function conferirChamado(db: pg.Pool, sessao: SessaoPortal, p: AtoChamado) {
  garantirSessaoApta(sessao);
  if (!ACOES_SOLICITANTE.includes(p?.acao as (typeof ACOES_SOLICITANTE)[number]))
    throw erro("E-VAL", "Escolha o retorno.");
  return atuar(db, sessao, p, "chamado.conferencia", (c) => {
    // Chamado de outra pessoa: mesma resposta que inexistente (RQ-30).
    if (c.solicitante_id !== sessao.profissionalId) throw erro("E-PERM", NEGADO);
    if (p.acao === "Confirmar solução") {
      if (!["Correção disponibilizada", "Resolvido"].includes(c.situacao)) throw erro("E-VAL", SOLUCAO_ANTES);
      return { acao: p.acao, situacao: "Resolvido", origem: "solicitante" };
    }
    return { acao: p.acao!, situacao: AGUARDANDO, origem: "solicitante" };
  });
}
