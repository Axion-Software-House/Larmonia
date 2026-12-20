/**
 * F2 · C-01 · Visão inicial consolidada da Coordenação no servidor.
 *
 * - Escopo estrito pelos núcleos vigentes da sessão (Direção: todos).
 * - Coordenador sem núcleo vigente recebe visão agregada zerada (E5 §2).
 * - Nenhum dado C1, C2, C3 ou E é exposto nesta leitura (Categoria A).
 * - Datas e prazos avaliados exclusivamente contra `larmonia_hoje()` do servidor.
 */
import type pg from "pg";
import { JORNADA_ATIVA_SQL } from "../jornada-ativa.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { listarEncaminhamentos } from "../direcao/decisoes.ts";
import { resumoExcecoesNivelamento } from "../nivelamento.ts";
import { hoje } from "../professor/comum.ts";
import { listarCiclos } from "./ciclos.ts";
import { nucleosDaGestao } from "./comum.ts";
import { listarIndicacoes } from "./indicacoes.ts";

export interface ItemAtencaoCoordenacao {
  id: string;
  tipo: "apoio" | "encaminhamento" | "relatorio" | "singular" | "inconsistencia";
  titulo: string;
  subtitulo: string;
  urgente: boolean;
  data: string | null;
  destino: string;
}

export interface ItemTriagemCoordenacao {
  id: string;
  tipo: "apoio" | "indicacao";
  titulo: string;
  subtitulo: string;
  data: string;
  destino: string;
}

export interface MarcoCalendarioCoordenacao {
  id: string;
  data: string;
  tipo: "apoio" | "singular" | "ciclo" | "transicao";
  titulo: string;
  subtitulo: string;
  destino: string;
}

export interface VisaoCoordenacao {
  dataReferencia: string;
  nucleos: { id: string; nome: string }[];
  kpis: {
    atencaoTotal: number;
    atencaoUrgente: number;
    triagemTotal: number;
    proximoPrazo: MarcoCalendarioCoordenacao | null;
    singularAtivos: number;
    singularRevisaoVencida: number;
  };
  apoio: {
    triagem: number;
    comVoce: number;
    comProfessor: number;
    encerrados: number;
  };
  relatorios: {
    aprovados: number;
    total: number;
    emAnalise: number;
    devolvidos: number;
  };
  ciclos: {
    abertos: {
      id: string;
      nome: string;
      tipo: string;
      prazo: string;
      total: number;
      concluidas: number;
      pendentes: number;
      emRevisao: number;
    }[];
    concluidas: number;
    total: number;
  };
  nivelamento: {
    excecoesAguardando: number;
    excecoesVencidas: number;
  };
  recital: {
    edicaoAtual: { id: string; nome: string; periodo: string | null; situacao: string } | null;
    indicacoesTotal: number;
    confirmadas: number;
  };
  atencao: ItemAtencaoCoordenacao[];
  triagem: ItemTriagemCoordenacao[];
  marcos: MarcoCalendarioCoordenacao[];
}

export async function lerVisaoCoordenacao(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<VisaoCoordenacao> {
  const meus = await nucleosDaGestao(db, sessao);
  const dataReferencia = await hoje(db);

  const nucleos = (
    await db.query<{ id: string; nome: string }>(
      `SELECT id, nome FROM nucleo_formacao
        WHERE ($1::text[] IS NULL OR id = ANY($1))
        ORDER BY ordem`,
      [meus],
    )
  ).rows;

  if (meus && !meus.length) {
    return {
      dataReferencia,
      nucleos: [],
      kpis: {
        atencaoTotal: 0,
        atencaoUrgente: 0,
        triagemTotal: 0,
        proximoPrazo: null,
        singularAtivos: 0,
        singularRevisaoVencida: 0,
      },
      apoio: { triagem: 0, comVoce: 0, comProfessor: 0, encerrados: 0 },
      relatorios: { aprovados: 0, total: 0, emAnalise: 0, devolvidos: 0 },
      ciclos: { abertos: [], concluidas: 0, total: 0 },
      nivelamento: { excecoesAguardando: 0, excecoesVencidas: 0 },
      recital: { edicaoAtual: null, indicacoesTotal: 0, confirmadas: 0 },
      atencao: [],
      triagem: [],
      marcos: [],
    };
  }

  // 1. Pedidos de apoio (Categoria A/B sem C1)
  const apoios = (
    await db.query<{
      id: string;
      jornadaId: string;
      pessoaNome: string;
      descricao: string;
      assunto: string;
      situacao: string;
      prioridadeProfessor: string;
      prioridadeCoordenacao: string | null;
      prazo: string | null;
      criadoEm: string;
    }>(
      `SELECT pa.id, pa.jornada_id AS "jornadaId", pe.nome AS "pessoaNome", j.descricao,
              pa.assunto, pa.situacao, pa.prioridade_professor AS "prioridadeProfessor",
              pa.prioridade_coordenacao AS "prioridadeCoordenacao",
              pa.prazo::text AS prazo,
              to_char(pa.criado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS "criadoEm"
         FROM pedido_apoio pa
         JOIN jornada j ON j.id = pa.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
        WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
          -- Sem filtro de Jornada ativa: pedido aberto ainda pede atendimento e a fila da C-02 também o lista.
        ORDER BY pa.criado_em DESC`,
      [meus],
    )
  ).rows;

  let apoioTriagem = 0;
  let apoioComVoce = 0;
  let apoioComProfessor = 0;
  let apoioEncerrados = 0;
  const atencao: ItemAtencaoCoordenacao[] = [];
  const triagem: ItemTriagemCoordenacao[] = [];
  const marcos: MarcoCalendarioCoordenacao[] = [];

  for (const p of apoios) {
    if (p.situacao === "Concluído" || p.situacao === "Cancelado") {
      apoioEncerrados++;
      continue;
    }
    if (p.situacao === "Aguardando professor") {
      apoioComProfessor++;
    } else if (!p.prioridadeCoordenacao) {
      apoioTriagem++;
      triagem.push({
        id: p.id,
        tipo: "apoio",
        titulo: `${p.pessoaNome} · ${p.assunto}`,
        subtitulo: `${p.descricao} · ${p.prioridadeProfessor}`,
        data: p.criadoEm,
        destino: `/coordenacao/pedido/?j=${p.jornadaId}&s=${p.id}`,
      });
    } else {
      apoioComVoce++;
      const urgente =
        p.prioridadeCoordenacao === "Urgente" ||
        p.prioridadeCoordenacao === "Alta" ||
        (!!p.prazo && p.prazo <= dataReferencia);
      atencao.push({
        id: `apoio-${p.id}`,
        tipo: "apoio",
        titulo: `${p.pessoaNome} · ${p.assunto}`,
        subtitulo: `${p.descricao} · ${p.prioridadeCoordenacao}`,
        urgente,
        data: p.prazo ?? p.criadoEm,
        destino: `/coordenacao/pedido/?j=${p.jornadaId}&s=${p.id}`,
      });
    }
    if (p.prazo && p.prazo >= dataReferencia) {
      marcos.push({
        id: `apoio-${p.id}`,
        data: p.prazo,
        tipo: "apoio",
        titulo: `Prazo · ${p.pessoaNome}`,
        subtitulo: p.assunto,
        destino: `/coordenacao/pedido/?j=${p.jornadaId}&s=${p.id}`,
      });
    }
  }

  // 2. Encaminhamentos da Direção pendentes com a Coordenação
  const encs = (await listarEncaminhamentos(db, sessao)).filter((e) =>
    ["Enviado", "Recebido", "Em providência"].includes(e.situacao),
  );
  for (const e of encs) {
    atencao.push({
      id: `enc-${e.id}`,
      tipo: "encaminhamento",
      titulo: `Encaminhamento da Direção · ${e.pessoaNome}`,
      subtitulo: `${e.assunto} · ${e.situacao}`,
      urgente: !!e.prazo && e.prazo <= dataReferencia,
      data: e.prazo || null,
      destino: `/coordenacao/pedido/?j=${e.jornadaId}&s=${e.pedidoId}`,
    });
  }

  // 3. Relatórios semestrais
  const totalJornadas = (
    await db.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM jornada j WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
          AND ${JORNADA_ATIVA_SQL("j")}`,
      [meus],
    )
  ).rows[0].n;
  const rels = (
    await db.query<{ jornadaId: string; pessoaNome: string; descricao: string; situacao: string }>(
      `SELECT r.jornada_id AS "jornadaId", pe.nome AS "pessoaNome", j.descricao, r.situacao
         FROM relatorio_semestral r
         JOIN jornada j ON j.id = r.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
        WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
          AND ${JORNADA_ATIVA_SQL("j")}`,
      [meus],
    )
  ).rows;
  let relAprovados = 0;
  let relAnalise = 0;
  let relDevolvidos = 0;
  for (const r of rels) {
    if (r.situacao === "Aprovado" || r.situacao === "Retificado") relAprovados++;
    if (r.situacao === "Em análise") {
      relAnalise++;
      atencao.push({
        id: `rel-${r.jornadaId}`,
        tipo: "relatorio",
        titulo: `Relatório em revisão · ${r.pessoaNome}`,
        subtitulo: r.descricao,
        urgente: false,
        data: null,
        destino: `/coordenacao/relatorios/?j=${r.jornadaId}`,
      });
    }
    if (r.situacao === "Devolvido para ajuste") relDevolvidos++;
  }

  // 4. Núcleo Singular (apenas metadados sem C1)
  const sings = (
    await db.query<{
      jornadaId: string;
      pessoaNome: string;
      descricao: string;
      ativo: boolean;
      revisao: string | null;
    }>(
      `SELECT DISTINCT ON (s.jornada_id) s.jornada_id AS "jornadaId", pe.nome AS "pessoaNome",
              j.descricao, s.ativo, s.revisao::text AS revisao
         FROM singular_versao s
         JOIN jornada j ON j.id = s.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
        WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
        ORDER BY s.jornada_id, s.versao DESC`,
      [meus],
    )
  ).rows;
  let singularAtivos = 0;
  let singularRevisaoVencida = 0;
  for (const s of sings) {
    if (!s.ativo) continue;
    singularAtivos++;
    if (s.revisao && s.revisao <= dataReferencia) {
      singularRevisaoVencida++;
      atencao.push({
        id: `sing-${s.jornadaId}`,
        tipo: "singular",
        titulo: `Revisão Singular · ${s.pessoaNome}`,
        subtitulo: `${s.descricao} · prevista ${s.revisao}`,
        urgente: s.revisao < dataReferencia,
        data: s.revisao,
        destino: `/coordenacao/singular/?j=${s.jornadaId}`,
      });
    } else if (s.revisao && s.revisao > dataReferencia) {
      marcos.push({
        id: `sing-${s.jornadaId}`,
        data: s.revisao,
        tipo: "singular",
        titulo: `Revisão Singular · ${s.pessoaNome}`,
        subtitulo: s.descricao,
        destino: `/coordenacao/singular/?j=${s.jornadaId}`,
      });
    }
  }

  // 5. Inconsistências abertas
  const incs = (
    await db.query<{ id: string; jornadaId: string | null; pessoaNome: string | null; tipo: string; situacao: string }>(
      `SELECT i.id, i.jornada_id AS "jornadaId", pe.nome AS "pessoaNome", i.tipo, i.situacao
         FROM inconsistencia i
         LEFT JOIN jornada j ON j.id = i.jornada_id
         LEFT JOIN pessoa pe ON pe.id = j.pessoa_id
        WHERE ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
          AND i.situacao NOT IN ('Encerrada', 'Encerrada após conferência')
        ORDER BY i.registrada_em DESC`,
      [meus],
    )
  ).rows;
  for (const i of incs) {
    atencao.push({
      id: `inc-${i.id}`,
      tipo: "inconsistencia",
      titulo: `Inconsistência · ${i.pessoaNome ?? i.tipo}`,
      subtitulo: `${i.tipo} · ${i.situacao}`,
      urgente: false,
      data: null,
      destino: `/coordenacao/inconsistencias/?item-issues=${i.id}`,
    });
  }

  // 6. Indicações aguardando análise (triagem) + Recital
  const inds = await listarIndicacoes(db, sessao);
  let recitalTotal = 0;
  let recitalConfirmadas = 0;
  for (const ind of inds) {
    if (ind.situacao === "Em análise" || ind.situacao === "Indicada") {
      triagem.push({
        id: ind.id,
        tipo: "indicacao",
        titulo: `${ind.pessoaNome} · ${ind.tipo}`,
        subtitulo: "Indicação aguardando análise",
        data: ind.data,
        destino: `/coordenacao/experiencias/?item-experiences=${ind.id}`,
      });
    }
    if (/recital/i.test(ind.tipo) && ind.situacao !== "Cancelada" && ind.situacao !== "Não indicada neste momento") {
      recitalTotal++;
      if (ind.participacao === "Confirmada") recitalConfirmadas++;
    }
  }

  const edicaoAtual = (
    await db.query<{ id: string; nome: string; periodo: string | null; situacao: string }>(
      `SELECT id, nome, periodo, situacao FROM recital_edicao ORDER BY criada_em DESC LIMIT 1`,
    )
  ).rows[0] ?? null;

  // 7. Ciclos pedagógicos (contando apenas tarefas nos núcleos da sessão)
  const ciclosRows = (await listarCiclos(db, sessao))
    .filter((c) => c.situacao === "Aberto")
    .map((c) => ({
      id: c.id,
      nome: c.nome,
      tipo: c.tipo,
      prazo: c.prazo,
      total: c.contagem.total,
      concluidas: c.contagem.concluidas,
      pendentes: c.contagem.aguardando + c.contagem.devolvidas,
      emRevisao: c.contagem.emAnalise,
    }));
  let ciclosConcluidas = 0;
  let ciclosTotal = 0;
  for (const c of ciclosRows) {
    ciclosConcluidas += c.concluidas;
    ciclosTotal += c.total;
    if (c.prazo >= dataReferencia) {
      marcos.push({
        id: `ciclo-${c.id}`,
        data: c.prazo,
        tipo: "ciclo",
        titulo: `Prazo do ciclo · ${c.nome}`,
        subtitulo: `${c.concluidas}/${c.total} concluídas`,
        destino: `/coordenacao/ciclos/?c=${c.id}`,
      });
    }
  }

  // 8. Substituições em vigor / futuras no calendário
  const subs = (
    await db.query<{ id: string; jornadaId: string; pessoaNome: string; professorNome: string; fim: string }>(
      `SELECT pt.id, pt.jornada_id AS "jornadaId", pe.nome AS "pessoaNome",
              pr.nome_exibicao AS "professorNome", pt.fim::text AS fim
         FROM periodo_titularidade pt
         JOIN jornada j ON j.id = pt.jornada_id
         JOIN pessoa pe ON pe.id = j.pessoa_id
         JOIN profissional pr ON pr.id = pt.profissional_id
        WHERE pt.tipo = 'substituicao' AND pt.fim >= $2::date
          AND ($1::text[] IS NULL OR j.nucleo_id = ANY($1))
          AND ${JORNADA_ATIVA_SQL("j")}`,
      [meus, dataReferencia],
    )
  ).rows;
  for (const sub of subs) {
    marcos.push({
      id: `sub-${sub.id}`,
      data: sub.fim,
      tipo: "transicao",
      titulo: `Fim de substituição · ${sub.pessoaNome}`,
      subtitulo: sub.professorNome,
      destino: `/coordenacao/transicoes/?t=${sub.id}`,
    });
  }

  // 9. Nivelamento (exceções nos núcleos)
  const niv = await resumoExcecoesNivelamento(db, dataReferencia, meus ?? undefined);

  marcos.sort((a, b) => a.data.localeCompare(b.data));
  atencao.sort((a, b) => Number(b.urgente) - Number(a.urgente));

  return {
    dataReferencia,
    nucleos,
    kpis: {
      atencaoTotal: atencao.length,
      atencaoUrgente: atencao.filter((a) => a.urgente).length,
      triagemTotal: triagem.length,
      proximoPrazo: marcos[0] ?? null,
      singularAtivos,
      singularRevisaoVencida,
    },
    apoio: {
      triagem: apoioTriagem,
      comVoce: apoioComVoce,
      comProfessor: apoioComProfessor,
      encerrados: apoioEncerrados,
    },
    relatorios: {
      aprovados: relAprovados,
      total: totalJornadas,
      emAnalise: relAnalise,
      devolvidos: relDevolvidos,
    },
    ciclos: {
      abertos: ciclosRows,
      concluidas: ciclosConcluidas,
      total: ciclosTotal,
    },
    nivelamento: {
      excecoesAguardando: niv.waiting,
      excecoesVencidas: niv.overdue,
    },
    recital: {
      edicaoAtual,
      indicacoesTotal: recitalTotal,
      confirmadas: recitalConfirmadas,
    },
    atencao,
    triagem,
    marcos,
  };
}
