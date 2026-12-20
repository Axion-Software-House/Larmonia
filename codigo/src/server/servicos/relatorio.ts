/**
 * P-09 e C-07 · Relatório semestral (EN-15; ESC-04, ESC-05, ESC-06; CT-19
 * com ESC-77 e ESC-78; P-R7, DV-10).
 *
 * Regras do domínio já validado (`domain/shared-rules.ts`, `submitReport` e
 * `decideReport`; `domain/report-rectification.ts`), no servidor:
 * - ESC-04 · o professor titular envia a versão em cinco blocos (os quatro
 *   primeiros obrigatórios); cada envio é uma versão nova e vai para revisão;
 *   reenvio comum sobre versão aprovada é recusado (CT-19, item 4);
 * - ESC-05 · a Coordenação do núcleo (ou a Direção) aprova a versão ou pede
 *   ajuste por bloco, com comentário; só sobre versão em revisão;
 * - ESC-77 · o professor solicita retificação de relatório Aprovado ou
 *   Retificado, com justificativa; uma solicitação aguardando por vez;
 * - ESC-78 · a Coordenação autoriza ("Em retificação", nova versão em
 *   preparação) ou recusa com motivo (continua como estava);
 * - na retificação, a nova versão passa por nova análise; aprovada, o
 *   relatório fica "Retificado"; a versão aprovada anterior nunca é
 *   sobrescrita e fica ligada pelo histórico de versões;
 * - ESC-06 · entrega à família registrada pela Coordenação, só de versão
 *   aprovada, sem data futura; aprovar não é entregar.
 */
import type pg from "pg";
import { JORNADA_ATIVA_SQL } from "./jornada-ativa.ts";
import { autorizarLeituraCategoria, garantirSessaoApta, temCompetencia } from "../autorizacao/politica.ts";
import { transacao, type Executor } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import type { SessaoPortal } from "../identidade/sessao.ts";
import { atuacaoNoNucleo, NEGADO } from "./coordenacao/comum.ts";
import { comChaveOperacao, exigirTitularVigente, hoje, registrarEvento, textoObrigatorio } from "./professor/comum.ts";

/** Blocos institucionais (mesmos de `src/data/pedagogy.json`, `reportLabels`). */
export const BLOCOS_RELATORIO = [
  "Conteúdos e experiências",
  "Evoluções percebidas",
  "Aspectos em desenvolvimento",
  "Próximos objetivos",
  "Observações",
] as const;

/** Mensagens do critério de aceite (CA v1.6, CT-19). */
export const RETIFICACAO_DURANTE =
  "Este relatório possui uma versão aprovada. A correção será registrada como uma nova versão, preservando o histórico anterior.";
export const RETIFICACAO_CONCLUIDA = "Relatório retificado. A versão anterior permanece preservada no histórico.";
export const REENVIO_APROVADO =
  "Este relatório possui uma versão aprovada. Para corrigir, solicite a retificação à Coordenação.";

const ROTULO: Record<string, string> = {
  "Em análise": "Em revisão",
  "Devolvido para ajuste": "Ajustes solicitados",
  Aprovado: "Aprovado",
  "Em retificação": "Em retificação",
  Retificado: "Retificado",
};
const congelado = (situacao: string | undefined) => situacao === "Aprovado" || situacao === "Retificado";

interface Linha {
  id: string;
  jornada_id: string;
  nucleo_id: string;
  situacao: string;
  versao_conteudo: number;
  etapa_retificacao: string | null;
  bloco_ajuste: string | null;
  pedido_ajuste: string | null;
  versao: number;
}

async function carregar(db: Executor, jornadaId: string, bloquear = false): Promise<Linha | undefined> {
  if (bloquear) await db.query(`SELECT 1 FROM jornada WHERE id = $1 FOR UPDATE`, [jornadaId]);
  return (
    await db.query<Linha>(
      `SELECT r.id, r.jornada_id, j.nucleo_id, r.situacao, r.versao_conteudo, r.etapa_retificacao, r.bloco_ajuste,
              r.pedido_ajuste, r.versao
         FROM relatorio_semestral r JOIN jornada j ON j.id = r.jornada_id WHERE r.jornada_id = $1`,
      [jornadaId],
    )
  ).rows[0];
}

async function retificacaoPendente(db: Executor, relatorioId: string) {
  return (
    await db.query<{ id: string; versao_conteudo: number; situacao_origem: string }>(
      `SELECT id, versao_conteudo, situacao_origem FROM relatorio_retificacao
        WHERE relatorio_id = $1 AND estado = 'Aguardando decisão' FOR UPDATE`,
      [relatorioId],
    )
  ).rows[0];
}

/** Situação na fila da C-07 (mesma regra de `domain/cycles.ts`, `reportStatus`). */
export async function situacaoNaFila(db: Executor, r: Linha | undefined): Promise<string> {
  if (!r) return "Não iniciado";
  const rotulo = ROTULO[r.situacao] ?? r.situacao;
  if (await retificacaoPendente(db, r.id)) return rotulo + " · retificação solicitada";
  if (!congelado(r.situacao)) return rotulo;
  const ultima = (
    await db.query<{ resultado: string }>(
      `SELECT resultado FROM relatorio_entrega WHERE relatorio_id = $1 AND versao_conteudo = $2
        ORDER BY registrado_em DESC, id DESC LIMIT 1`,
      [r.id, r.versao_conteudo],
    )
  ).rows[0];
  if (ultima?.resultado === "Entregue") return rotulo + " · entregue";
  if (ultima?.resultado === "Falha na entrega") return rotulo + " · falha na entrega";
  return rotulo + " · aguarda entrega";
}

// ---------------------------------------------------------------------------
// Leitura (P-09, C-07)
// ---------------------------------------------------------------------------

export interface RelatorioLido {
  jornadaId: string;
  pessoaNome?: string;
  descricao?: string;
  nucleoNome?: string;
  titularNome?: string | null;
  /** Nome institucional (P-R7). */
  situacao: string;
  situacaoNaFila: string;
  etapaRetificacao: string | null;
  /** Controle de concorrência: enviar como `versaoEsperada` (0 sem relatório). */
  versao: number;
  versaoConteudo: number;
  blocos: string[];
  ajuste: { bloco: string | null; pedido: string | null } | null;
  /** Mensagem do CT-19 durante ou depois da retificação. */
  mensagem: string | null;
  versoes: { versaoConteudo: number; blocos: string[]; retificacao: boolean; autorNome: string; data: string }[];
  decisoes: { versaoConteudo: number; acao: string; bloco: string | null; comentario: string | null; origem: string; autorNome: string; registradoEm: string }[];
  retificacoes: { versaoConteudo: number; situacaoOrigem: string; justificativa: string; estado: string; comentario: string | null; solicitadoEm: string }[];
  entregas: { versaoConteudo: number; meio: string; data: string; responsavel: string; resultado: string; observacao: string }[];
}

const ISO = (c: string) => `to_char(${c} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

export async function lerRelatorio(db: pg.Pool, sessao: SessaoPortal, jornadaId: string): Promise<RelatorioLido> {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const dataRef = await hoje(db);
  const meta = (
    await db.query<{ pessoaNome: string; descricao: string; nucleoNome: string; titularNome: string | null }>(
      `SELECT pe.nome AS "pessoaNome", j.descricao, n.nome AS "nucleoNome",
              (SELECT pr.nome_exibicao FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
                WHERE pt.jornada_id = j.id AND pt.tipo = 'titular'
                  AND pt.inicio <= $2::date AND (pt.fim IS NULL OR pt.fim >= $2::date)
                ORDER BY pt.inicio DESC LIMIT 1) AS "titularNome"
         FROM jornada j JOIN pessoa pe ON pe.id = j.pessoa_id JOIN nucleo_formacao n ON n.id = j.nucleo_id
        WHERE j.id = $1`,
      [jornadaId, dataRef],
    )
  ).rows[0];
  const r = await carregar(db, jornadaId);
  if (!r)
    return {
      jornadaId,
      pessoaNome: meta?.pessoaNome,
      descricao: meta?.descricao,
      nucleoNome: meta?.nucleoNome,
      titularNome: meta?.titularNome ?? null,
      situacao: "Não iniciado",
      situacaoNaFila: "Não iniciado",
      etapaRetificacao: null,
      versao: 0,
      versaoConteudo: 0,
      blocos: ["", "", "", "", ""],
      ajuste: null,
      mensagem: null,
      versoes: [],
      decisoes: [],
      retificacoes: [],
      entregas: [],
    };
  const versoes = (
    await db.query<RelatorioLido["versoes"][number]>(
      `SELECT v.versao_conteudo AS "versaoConteudo", v.blocos, v.retificacao, p.nome_exibicao AS "autorNome", v.data::text AS data
         FROM relatorio_versao v JOIN profissional p ON p.id = v.autor_id
        WHERE v.relatorio_id = $1 ORDER BY v.versao_conteudo DESC`,
      [r.id],
    )
  ).rows;
  const decisoes = (
    await db.query<RelatorioLido["decisoes"][number]>(
      `SELECT d.versao_conteudo AS "versaoConteudo", d.acao, d.bloco, d.comentario, d.origem, p.nome_exibicao AS "autorNome",
              ${ISO("d.registrado_em")} AS "registradoEm"
         FROM relatorio_decisao d JOIN profissional p ON p.id = d.autor_id WHERE d.relatorio_id = $1
        ORDER BY d.registrado_em, d.id`,
      [r.id],
    )
  ).rows;
  const retificacoes = (
    await db.query<RelatorioLido["retificacoes"][number]>(
      `SELECT versao_conteudo AS "versaoConteudo", situacao_origem AS "situacaoOrigem", justificativa, estado, comentario,
              ${ISO("solicitado_em")} AS "solicitadoEm"
         FROM relatorio_retificacao WHERE relatorio_id = $1 ORDER BY solicitado_em, id`,
      [r.id],
    )
  ).rows;
  const entregas = (
    await db.query<RelatorioLido["entregas"][number]>(
      `SELECT versao_conteudo AS "versaoConteudo", meio, data::text AS data, responsavel, resultado, observacao
         FROM relatorio_entrega WHERE relatorio_id = $1 ORDER BY registrado_em, id`,
      [r.id],
    )
  ).rows;
  return {
    jornadaId,
    pessoaNome: meta?.pessoaNome,
    descricao: meta?.descricao,
    nucleoNome: meta?.nucleoNome,
    titularNome: meta?.titularNome ?? null,
    situacao: ROTULO[r.situacao] ?? r.situacao,
    situacaoNaFila: await situacaoNaFila(db, r),
    etapaRetificacao: r.etapa_retificacao,
    versao: r.versao,
    versaoConteudo: r.versao_conteudo,
    blocos: versoes[0]?.blocos ?? ["", "", "", "", ""],
    ajuste:
      r.situacao === "Devolvido para ajuste" || r.etapa_retificacao === "Ajustes solicitados"
        ? { bloco: r.bloco_ajuste, pedido: r.pedido_ajuste }
        : null,
    mensagem: r.situacao === "Em retificação" ? RETIFICACAO_DURANTE : r.situacao === "Retificado" ? RETIFICACAO_CONCLUIDA : null,
    versoes,
    decisoes,
    retificacoes,
    entregas,
  };
}

function conferirVersao(r: Linha | undefined, versaoEsperada: number) {
  if ((r?.versao ?? 0) !== versaoEsperada)
    throw erro("E-VER", "O relatório mudou depois da leitura. Reabra a tela para conferir a versão mais recente.");
}

const auditar = (tx: Executor, ator: string, op: string, id: string, antes: number | null, depois: number, ref: object) =>
  tx.query(`SELECT registrar_auditoria($1, $2, 'relatorio_semestral', $3, $4, $5, 'B', $6)`, [
    ator,
    op,
    id,
    antes,
    depois,
    JSON.stringify(ref),
  ]);

// ---------------------------------------------------------------------------
// ESC-04 · Envio pelo professor (inclusive na retificação)
// ---------------------------------------------------------------------------

export async function enviarRelatorio(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { jornadaId: string; chaveOperacao: string; versaoEsperada: number; blocos: string[] },
): Promise<{ situacao: string; versaoConteudo: number; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  const recebidos = Array.isArray(p?.blocos) ? p.blocos.map((x) => (typeof x === "string" ? x.trim() : "")) : [];
  const blocos = BLOCOS_RELATORIO.map((_, i) => recebidos[i] ?? "");
  BLOCOS_RELATORIO.slice(0, 4).forEach((b, i) => {
    if (!blocos[i]) throw erro("E-VAL", `Preencha o bloco "${b}".`);
  });
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "relatorio.esc-04", ator, async () => {
      const r = await carregar(tx, p.jornadaId, true);
      await exigirTitularVigente(tx, sessao, p.jornadaId);
      conferirVersao(r, p.versaoEsperada);
      if (congelado(r?.situacao)) throw erro("E-VAL", REENVIO_APROVADO);
      const retificando = r?.situacao === "Em retificação";
      if (retificando && r!.etapa_retificacao === "Em revisão")
        throw erro("E-VAL", "A nova versão já está em revisão pela Coordenação.");
      const versaoConteudo = (r?.versao_conteudo ?? 0) + 1;
      let id = r?.id;
      if (!r)
        id = (
          await tx.query<{ id: string }>(
            `INSERT INTO relatorio_semestral (jornada_id, situacao, versao_conteudo) VALUES ($1, 'Em análise', 1) RETURNING id`,
            [p.jornadaId],
          )
        ).rows[0].id;
      else
        await tx.query(
          `UPDATE relatorio_semestral SET situacao = $2, versao_conteudo = $3, etapa_retificacao = $4,
                  versao = versao + 1, atualizado_em = now() WHERE id = $1`,
          [r.id, retificando ? "Em retificação" : "Em análise", versaoConteudo, retificando ? "Em revisão" : null],
        );
      await tx.query(
        `INSERT INTO relatorio_versao (relatorio_id, versao_conteudo, blocos, retificacao, autor_id) VALUES ($1, $2, $3, $4, $5)`,
        [id, versaoConteudo, blocos, retificando, ator],
      );
      const versao = (r?.versao ?? 0) + 1;
      await auditar(tx, ator, "relatorio.esc-04", id!, r?.versao ?? null, versao, { jornada: p.jornadaId, versaoConteudo });
      await registrarEvento(tx, {
        titulo: retificando ? "Relatório retificado encaminhado" : "Relatório encaminhado",
        texto: retificando ? "Nova versão aguardando revisão da Coordenação" : "Aguardando análise da coordenação",
        autorId: ator,
        operacao: "relatorio.esc-04",
        referenciaId: id!,
        jornadas: [p.jornadaId],
      });
      return { situacao: retificando ? "Em retificação" : "Em revisão", versaoConteudo, versao };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-77 · Solicitar retificação
// ---------------------------------------------------------------------------

export async function solicitarRetificacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { jornadaId: string; chaveOperacao: string; versaoEsperada: number; justificativa: string },
): Promise<{ estado: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  const justificativa = textoObrigatorio(p?.justificativa, "Informe a justificativa da retificação.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "relatorio.esc-77", ator, async () => {
      const r = await carregar(tx, p.jornadaId, true);
      await exigirTitularVigente(tx, sessao, p.jornadaId);
      conferirVersao(r, p.versaoEsperada);
      if (!r || !congelado(r.situacao)) throw erro("E-VAL", "A retificação só vale para relatório Aprovado ou Retificado.");
      if (await retificacaoPendente(tx, r.id))
        throw erro("E-VAL", "Já existe uma solicitação aguardando a decisão da Coordenação.");
      await tx.query(
        `INSERT INTO relatorio_retificacao (relatorio_id, versao_conteudo, situacao_origem, justificativa, solicitado_por)
         VALUES ($1, $2, $3, $4, $5)`,
        [r.id, r.versao_conteudo, r.situacao, justificativa, ator],
      );
      await tx.query(`UPDATE relatorio_semestral SET versao = versao + 1, atualizado_em = now() WHERE id = $1`, [r.id]);
      await auditar(tx, ator, "relatorio.esc-77", r.id, r.versao, r.versao + 1, { jornada: p.jornadaId });
      await registrarEvento(tx, {
        titulo: "Retificação de relatório solicitada",
        texto: "Aguardando decisão da Coordenação",
        autorId: ator,
        operacao: "relatorio.esc-77",
        referenciaId: r.id,
        jornadas: [p.jornadaId],
      });
      return { estado: "Aguardando decisão", versao: r.versao + 1 };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-78 · Decidir a solicitação
// ---------------------------------------------------------------------------

export async function decidirRetificacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { jornadaId: string; chaveOperacao: string; versaoEsperada: number; acao: string; comentario?: string },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (p?.acao !== "Autorizar retificação" && p?.acao !== "Recusar retificação")
    throw erro("E-VAL", "Escolha autorizar ou recusar a retificação.");
  const autorizar = p.acao === "Autorizar retificação";
  const comentario = typeof p.comentario === "string" ? p.comentario.trim() : "";
  if (!autorizar && !comentario) throw erro("E-VAL", "Explique ao professor o motivo da recusa.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "relatorio.esc-78", ator, async () => {
      const r = await carregar(tx, p.jornadaId, true);
      if (!r) throw erro("E-PERM", NEGADO);
      // CT-19: decide a Coordenação (com o núcleo da Jornada).
      if (!temCompetencia(sessao, "coordenacao")) throw erro("E-PERM", NEGADO);
      await atuacaoNoNucleo(tx, sessao, r.nucleo_id, "coordenacao");
      conferirVersao(r, p.versaoEsperada);
      const pendente = await retificacaoPendente(tx, r.id);
      if (!pendente) throw erro("E-VAL", "Não há solicitação de retificação aguardando decisão.");
      await tx.query(
        `UPDATE relatorio_retificacao SET estado = $2, decidido_por = $3, decidido_em = now(), comentario = $4 WHERE id = $1`,
        [pendente.id, autorizar ? "Autorizada" : "Recusada", ator, comentario || null],
      );
      await tx.query(
        `UPDATE relatorio_semestral SET situacao = $2, etapa_retificacao = $3, versao = versao + 1, atualizado_em = now()
          WHERE id = $1`,
        [r.id, autorizar ? "Em retificação" : r.situacao, autorizar ? "Em preparação" : null],
      );
      await auditar(tx, ator, "relatorio.esc-78", r.id, r.versao, r.versao + 1, { decisao: autorizar ? "autorizada" : "recusada" });
      await registrarEvento(tx, {
        titulo: autorizar ? "Retificação autorizada" : "Retificação recusada",
        texto: autorizar ? "Nova versão em preparação pelo professor" : "Relatório mantido",
        autorId: ator,
        operacao: "relatorio.esc-78",
        referenciaId: r.id,
        jornadas: [p.jornadaId],
      });
      return { situacao: autorizar ? "Em retificação" : (ROTULO[r.situacao] ?? r.situacao), versao: r.versao + 1 };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-05 · Decidir a versão (inclusive a da retificação)
// ---------------------------------------------------------------------------

export async function decidirRelatorio(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { jornadaId: string; chaveOperacao: string; versaoEsperada: number; acao: string; bloco?: string; comentario?: string; atuacao?: string },
): Promise<{ situacao: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (p?.acao !== "Aprovar" && p?.acao !== "Solicitar ajuste") throw erro("E-VAL", "Escolha aprovar ou solicitar ajuste.");
  const aprovar = p.acao === "Aprovar";
  const comentario = typeof p.comentario === "string" ? p.comentario.trim() : "";
  if (!aprovar && !comentario) throw erro("E-VAL", "Descreva o ajuste necessário.");
  const bloco = p.bloco ?? (aprovar ? null : BLOCOS_RELATORIO[0]);
  if (bloco !== null && !BLOCOS_RELATORIO.includes(bloco as (typeof BLOCOS_RELATORIO)[number]))
    throw erro("E-VAL", "Escolha o bloco para ajuste.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "relatorio.esc-05", ator, async () => {
      const r = await carregar(tx, p.jornadaId, true);
      if (!r) throw erro("E-PERM", NEGADO);
      const origem = await atuacaoNoNucleo(tx, sessao, r.nucleo_id, p.atuacao);
      conferirVersao(r, p.versaoEsperada);
      const retificacao = r.situacao === "Em retificação";
      if (retificacao ? r.etapa_retificacao !== "Em revisão" : r.situacao !== "Em análise")
        throw erro(
          "E-VAL",
          retificacao ? "Aguarde a nova versão do professor antes de decidir." : "Aguarde o reenvio do professor antes de decidir.",
        );
      const situacao = aprovar ? (retificacao ? "Retificado" : "Aprovado") : retificacao ? "Em retificação" : "Devolvido para ajuste";
      await tx.query(
        `UPDATE relatorio_semestral SET situacao = $2, etapa_retificacao = $3, bloco_ajuste = $4, pedido_ajuste = $5,
                versao = versao + 1, atualizado_em = now() WHERE id = $1`,
        [r.id, situacao, !aprovar && retificacao ? "Ajustes solicitados" : null, aprovar ? null : bloco, aprovar ? null : comentario],
      );
      await tx.query(
        `INSERT INTO relatorio_decisao (relatorio_id, versao_conteudo, acao, bloco, comentario, origem, autor_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          r.id,
          r.versao_conteudo,
          aprovar ? (retificacao ? "Retificação aprovada" : "Aprovado") : retificacao ? "Ajuste solicitado na retificação" : "Devolvido para ajuste",
          bloco,
          comentario || null,
          origem,
          ator,
        ],
      );
      await auditar(tx, ator, "relatorio.esc-05", r.id, r.versao, r.versao + 1, { situacao, origem });
      return { situacao: ROTULO[situacao], versao: r.versao + 1 };
    }),
  );
}

// ---------------------------------------------------------------------------
// ESC-06 · Entrega à família
// ---------------------------------------------------------------------------

export const MEIOS_ENTREGA = ["WhatsApp", "E-mail", "Presencial", "Outro"] as const;

export async function registrarEntrega(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: {
    jornadaId: string;
    chaveOperacao: string;
    versaoEsperada: number;
    meio: string;
    data: string;
    responsavel: string;
    resultado: string;
    observacao: string;
  },
): Promise<{ situacaoNaFila: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!MEIOS_ENTREGA.includes(p?.meio as (typeof MEIOS_ENTREGA)[number])) throw erro("E-VAL", "Escolha o meio da entrega.");
  if (p.resultado !== "Entregue" && p.resultado !== "Falha na entrega") throw erro("E-VAL", "Escolha o resultado.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.data))) throw erro("E-VAL", "Informe a data da tentativa ou da entrega.");
  const responsavel = textoObrigatorio(p.responsavel, "Informe o responsável pela entrega.");
  const observacao = textoObrigatorio(p.observacao, "Registre o comprovante ou a observação.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "relatorio.esc-06", ator, async () => {
      const r = await carregar(tx, p.jornadaId, true);
      if (!r || !temCompetencia(sessao, "coordenacao")) throw erro("E-PERM", NEGADO);
      await atuacaoNoNucleo(tx, sessao, r.nucleo_id, "coordenacao");
      conferirVersao(r, p.versaoEsperada);
      if (!congelado(r.situacao)) throw erro("E-VAL", "A entrega exige uma versão aprovada.");
      if (p.data > (await hoje(tx))) throw erro("E-VAL", "A entrega não pode ter data futura.");
      await tx.query(
        `INSERT INTO relatorio_entrega (relatorio_id, versao_conteudo, meio, data, responsavel, resultado, observacao, autor_id)
         VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8)`,
        [r.id, r.versao_conteudo, p.meio, p.data, responsavel, p.resultado, observacao, ator],
      );
      await tx.query(`UPDATE relatorio_semestral SET versao = versao + 1, atualizado_em = now() WHERE id = $1`, [r.id]);
      await auditar(tx, ator, "relatorio.esc-06", r.id, r.versao, r.versao + 1, { resultado: p.resultado });
      return { situacaoNaFila: await situacaoNaFila(tx, { ...r, versao: r.versao + 1 }), versao: r.versao + 1 };
    }),
  );
}

// ---------------------------------------------------------------------------
// Fila da C-07
// ---------------------------------------------------------------------------

export interface ItemFilaRelatorio {
  jornadaId: string;
  pessoaNome: string;
  nucleoId: string;
  nucleoNome: string;
  descricao: string;
  titularNome: string | null;
  situacao: string;
  situacaoNaFila: string;
  versaoConteudo: number;
  versao: number;
  temRetificacaoPendente: boolean;
  ultimaEntrega: { resultado: string; data: string } | null;
  ciclos: { id: string; nome: string }[];
}

/** Relatórios das Jornadas dos núcleos da sessão (Direção: todos). */
export async function listarRelatorios(
  db: pg.Pool,
  sessao: SessaoPortal,
  filtro: { incluirSemEnvio?: boolean } = {},
): Promise<ItemFilaRelatorio[]> {
  garantirSessaoApta(sessao);
  const direcao = temCompetencia(sessao, "direcao");
  if (!direcao && !temCompetencia(sessao, "coordenacao")) throw erro("E-PERM", NEGADO);
  const incluirSemEnvio = !!filtro.incluirSemEnvio;
  const r = await db.query<{
    id: string | null;
    jornada_id: string;
    nucleo_id: string;
    nucleo_nome: string;
    descricao: string;
    pessoa_nome: string;
    titular_nome: string | null;
    situacao: string | null;
    versao_conteudo: number | null;
    etapa_retificacao: string | null;
    bloco_ajuste: string | null;
    pedido_ajuste: string | null;
    versao: number | null;
    tem_retificacao_pendente: boolean;
    ultima_entrega_resultado: string | null;
    ultima_entrega_data: string | null;
    ciclos: { id: string; nome: string }[];
  }>(
    `SELECT r.id, j.id AS jornada_id, j.nucleo_id, n.nome AS nucleo_nome, j.descricao,
            pe.nome AS pessoa_nome,
            (SELECT pr.nome_exibicao FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
              WHERE pt.jornada_id = j.id AND pt.tipo = 'titular'
                AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())
              ORDER BY pt.inicio DESC LIMIT 1) AS titular_nome,
            r.situacao, r.versao_conteudo, r.etapa_retificacao, r.bloco_ajuste,
            r.pedido_ajuste, r.versao,
            COALESCE(EXISTS (SELECT 1 FROM relatorio_retificacao rr WHERE rr.relatorio_id = r.id AND rr.estado = 'Aguardando decisão'), false) AS tem_retificacao_pendente,
            ent.resultado AS ultima_entrega_resultado,
            ent.data::text AS ultima_entrega_data,
            COALESCE((
              SELECT json_agg(json_build_object('id', c.id, 'nome', c.nome) ORDER BY c.criado_em DESC)
                FROM ciclo_tarefa ct JOIN ciclo c ON c.id = ct.ciclo_id
               WHERE ct.jornada_id = j.id AND c.tipo = 'Relatório semestral'
            ), '[]'::json) AS ciclos
       FROM jornada j
       JOIN pessoa pe ON pe.id = j.pessoa_id
       JOIN nucleo_formacao n ON n.id = j.nucleo_id
       LEFT JOIN relatorio_semestral r ON r.jornada_id = j.id
       LEFT JOIN LATERAL (
         SELECT resultado, data FROM relatorio_entrega
          WHERE relatorio_id = r.id AND versao_conteudo = r.versao_conteudo
          ORDER BY registrado_em DESC, id DESC LIMIT 1
       ) ent ON true
      WHERE ($3 OR r.id IS NOT NULL)
        AND ${JORNADA_ATIVA_SQL("j")}
        AND ($1 OR j.nucleo_id IN (SELECT nucleo_id FROM atribuicao_nucleo
                                   WHERE profissional_id = $2 AND inicio <= larmonia_hoje()
                                     AND (fim IS NULL OR fim >= larmonia_hoje())))
      ORDER BY r.atualizado_em DESC NULLS LAST, pe.nome, j.id`,
    [direcao, sessao.profissionalId, incluirSemEnvio],
  );
  const out: ItemFilaRelatorio[] = [];
  for (const x of r.rows) {
    const linha = x.id
      ? ({
          id: x.id,
          jornada_id: x.jornada_id,
          nucleo_id: x.nucleo_id,
          situacao: x.situacao!,
          versao_conteudo: x.versao_conteudo!,
          etapa_retificacao: x.etapa_retificacao,
          bloco_ajuste: x.bloco_ajuste,
          pedido_ajuste: x.pedido_ajuste,
          versao: x.versao!,
        } satisfies Linha)
      : undefined;
    out.push({
      jornadaId: x.jornada_id,
      pessoaNome: x.pessoa_nome,
      nucleoId: x.nucleo_id,
      nucleoNome: x.nucleo_nome,
      descricao: x.descricao,
      titularNome: x.titular_nome,
      situacao: x.situacao ? (ROTULO[x.situacao] ?? x.situacao) : "Não iniciado",
      situacaoNaFila: await situacaoNaFila(db, linha),
      versaoConteudo: x.versao_conteudo ?? 0,
      versao: x.versao ?? 0,
      temRetificacaoPendente: x.tem_retificacao_pendente,
      ultimaEntrega: x.ultima_entrega_resultado
        ? { resultado: x.ultima_entrega_resultado, data: x.ultima_entrega_data ?? "" }
        : null,
      ciclos: Array.isArray(x.ciclos) ? x.ciclos : [],
    });
  }
  return out;
}
