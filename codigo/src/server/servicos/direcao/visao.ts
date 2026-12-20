/**
 * D-01 · Visão Institucional: leitura agregada da Direção, só contagens e
 * referências (sem conteúdo restrito), na data do servidor.
 *
 * Mesmas definições de `domain/institutional-overview.ts` (painel do
 * protótipo), agora sobre os registros do servidor e reaproveitando os
 * serviços que já aplicam as regras:
 * - panorama: Jornadas, pessoas, modalidades (descrição da Jornada) e
 *   Jornadas com titular vigente;
 * - decisões: pedidos com decisão institucional registrada (D-02);
 * - encaminhamentos abertos e devolvidos à Direção (B2.2);
 * - ciclos não encerrados (C-06), relatórios por situação (C-07), exceções
 *   do mapa aguardando validação ou com revisão vencida (C-08), pedidos e
 *   Singular (C-02, C-11), edições do Recital com indicações (C-12) e ofertas
 *   futuras e já ocorridas por tipo (C-13);
 * - atenção institucional: pedido aberto urgente/alto ou vencido, troca
 *   programada e substituição programada ou em vigor (C-14), revisão Singular
 *   alcançada (C-11) e demanda pendente de atribuição (CT-18).
 *
 * Só a Direção (E5 v1.6).
 */
import type pg from "pg";
import { forwardingStatus, isOpen } from "../../../domain/forwarding.ts";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { listarCiclos } from "../coordenacao/ciclos.ts";
import { NEGADO } from "../coordenacao/comum.ts";
import { listarIndicacoes } from "../coordenacao/indicacoes.ts";
import { listarOfertas } from "../coordenacao/ofertas.ts";
import { listarEdicoes } from "../coordenacao/recital-edicoes.ts";
import { listarSingular } from "../coordenacao/singular.ts";
import { resumoExcecoesNivelamento } from "../nivelamento.ts";
import { JORNADA_ATIVA_SQL } from "../jornada-ativa.ts";
import { hoje } from "../professor/comum.ts";
import { carregarEncaminhamentos } from "./decisoes.ts";
import { listarSituacoes } from "./situacoes.ts";

const RANK: Record<string, string> = { Urgente: "0", Alta: "1" };
const FECHADO = ["Concluído", "Cancelado"];
const ENCONTRO = "Encontro Musical";
const SESSAO = "Sessão Musical";

export interface ItemAtencao {
  id: string;
  kind: "support" | "transition" | "singular" | "attribution";
  title: string;
  person: { name: string; instrument: string } | null;
  status: string;
  origin: string;
  responsible: string;
  milestone: string;
  decision?: string;
  action: string;
  screen: string;
  params: Record<string, string>;
  sortKey: string;
}

const dm = (d: string) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : "");

export async function lerVisaoInstitucional(db: pg.Pool, sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  const dataRef = await hoje(db);

  // Panorama vigente.
  const jornadas = (
    await db.query<{ pessoa_id: string; descricao: string; com_titular: boolean; ficticia: boolean }>(
      `SELECT j.pessoa_id, j.descricao,
              EXISTS (SELECT 1 FROM periodo_titularidade pt WHERE pt.jornada_id = j.id AND pt.tipo = 'titular'
                         AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())) AS com_titular,
              j.referencia_prototipo IS NOT NULL AS ficticia
         FROM jornada j
        WHERE ${JORNADA_ATIVA_SQL("j")}`,
    )
  ).rows;
  const porModalidade = new Map<string, number>();
  for (const j of jornadas) porModalidade.set(j.descricao, (porModalidade.get(j.descricao) ?? 0) + 1);
  const panorama = {
    journeys: jornadas.length,
    persons: new Set(jornadas.map((j) => j.pessoa_id)).size,
    testRecords: jornadas.filter((j) => j.ficticia).length,
    modalities: [...porModalidade.keys()].sort((a, b) => a.localeCompare(b, "pt-BR")),
    withTeacher: jornadas.filter((j) => j.com_titular).length,
    byModality: [...porModalidade.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "pt-BR")),
  };

  // Pedidos (com decisão e impedimentos) e encaminhamentos.
  const situacoes = await listarSituacoes(db, sessao);
  const abertos = situacoes.filter((s) => !FECHADO.includes(s.situacao));
  let encAbertos = 0;
  let encDevolvidos = 0;
  for (const s of situacoes)
    for (const f of await carregarEncaminhamentos(db, s.id, s.jornadaId)) {
      if (isOpen(f)) encAbertos++;
      if (forwardingStatus(f) === "Devolvido à Direção") encDevolvidos++;
    }

  // Ciclos não encerrados (C-06).
  const ciclos = (await listarCiclos(db, sessao))
    .filter((c) => c.situacao !== "Encerrado")
    .map((c) => ({
      name: c.nome,
      kind: c.tipo,
      deadline: c.prazo,
      deadlineState: !c.prazo
        ? ("sem-prazo" as const)
        : c.prazo < dataRef
          ? ("vencido" as const)
          : c.prazo === dataRef
            ? ("hoje" as const)
            : ("no-prazo" as const),
      total: c.contagem.total,
      done: c.contagem.concluidas,
    }))
    .sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));

  // Relatórios por situação registrada (C-07).
  const rel = (
    await db.query<{ situacao: string; n: number }>(
      `SELECT situacao, count(*)::int AS n FROM relatorio_semestral GROUP BY situacao`,
    )
  ).rows;
  const nRel = (s: string) => rel.find((x) => x.situacao === s)?.n ?? 0;
  const relatorios = {
    total: rel.reduce((t, x) => t + x.n, 0),
    review: nRel("Em análise"),
    returned: nRel("Devolvido para ajuste"),
    approved: nRel("Aprovado"),
  };

  // Singular (C-11): só contagens e a revisão.
  const singular = (await listarSingular(db, sessao)).filter((g) => g.situacao !== "Encerrado");
  const apoio = {
    open: abertos.length,
    withCoordination: abertos.filter((s) => s.ator === "Ação da coordenação").length,
    withTeacher: abertos.filter((s) => s.ator === "Aguardando professor").length,
    singularActive: singular.length,
    singularReviewReached: singular.filter((g) => !!g.revisao && g.revisao <= dataRef).length,
    singularReviewAhead: singular.filter((g) => !!g.revisao && g.revisao > dataRef).length,
  };

  // Recital (C-12): edições e indicações ativas.
  const indicacoes = (await listarIndicacoes(db, sessao)).filter(
    (i) => !!i.edicaoId && i.participacao !== "Cancelada" && i.situacao !== "Cancelada",
  );
  const recital = (await listarEdicoes(db, sessao)).map((e) => {
    const minhas = indicacoes.filter((i) => i.edicaoId === e.id);
    return {
      edition: e.nome,
      period: e.periodo,
      place: e.local,
      indications: minhas.length,
      confirmed: minhas.filter((i) => i.participacao === "Confirmada").length,
    };
  });

  // Ofertas (C-13) por tipo: futuras e já ocorridas, fora as canceladas.
  const ofertas = (await listarOfertas(db, sessao)).filter((o) => o.situacao !== "Cancelada");
  const porData = ofertas.flatMap((o) => o.datas.map((d) => ({ tipo: o.tipo, title: o.titulo, date: d.data })));
  const ofertasPorTipo = [ENCONTRO, SESSAO].map((kind) => {
    const minhas = porData.filter((x) => x.tipo === kind);
    const futuras = minhas.filter((x) => x.date >= dataRef).sort((a, b) => a.date.localeCompare(b.date));
    return {
      kind,
      upcoming: futuras.length,
      next: futuras[0] ? { title: futuras[0].title, date: futuras[0].date } : undefined,
      past: minhas.filter((x) => x.date < dataRef).length,
    };
  });

  // Atenção institucional.
  const atencao: ItemAtencao[] = [];
  for (const s of abertos.filter((x) => !!RANK[x.prioridadeCoordenacao ?? ""] || (!!x.prazo && x.prazo < dataRef))) {
    const late = !!s.prazo && s.prazo < dataRef;
    atencao.push({
      id: "support-" + s.id,
      kind: "support",
      title: "Pedido de apoio · " + s.assunto,
      person: { name: s.pessoaNome, instrument: s.descricao },
      status: s.situacao,
      origin: "Coordenação · Central de pedidos (C-02)",
      responsible: s.ator === "Aguardando professor" ? "Aguardando professor" : "Coordenação",
      milestone: s.prazo ? (late ? "Prazo vencido em " : "Prazo em ") + dm(s.prazo) : "",
      decision: s.decisao
        ? "Decisão institucional registrada em " + dm(s.decisao.registradoEm.slice(0, 10))
        : "Sem decisão institucional registrada",
      action: "Consultar em Situações sensíveis",
      screen: "D-02",
      params: { s: s.id },
      sortKey: (RANK[s.prioridadeCoordenacao ?? ""] || (late ? "2" : "3")) + (s.prazo || "9999"),
    });
  }
  const periodos = (
    await db.query<{
      id: string;
      jornada_id: string;
      tipo: "titular" | "substituicao";
      inicio: string;
      fim: string | null;
      nome: string;
      pessoa: string;
      descricao: string;
      titular: string | null;
    }>(
      `SELECT pt.id, pt.jornada_id, pt.tipo, pt.inicio::text AS inicio, pt.fim::text AS fim, pr.nome_exibicao AS nome,
              pe.nome AS pessoa, j.descricao,
              (SELECT x.nome_exibicao FROM periodo_titularidade t JOIN profissional x ON x.id = t.profissional_id
                WHERE t.jornada_id = pt.jornada_id AND t.tipo = 'titular' AND t.id <> pt.id
                  AND t.inicio <= larmonia_hoje() AND (t.fim IS NULL OR t.fim >= larmonia_hoje()) LIMIT 1) AS titular
         FROM periodo_titularidade pt JOIN profissional pr ON pr.id = pt.profissional_id
         JOIN jornada j ON j.id = pt.jornada_id JOIN pessoa pe ON pe.id = j.pessoa_id
        WHERE (pt.tipo = 'titular' AND pt.inicio > larmonia_hoje())
           OR (pt.tipo = 'substituicao' AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje()))`,
    )
  ).rows;
  for (const t of periodos) {
    const definitiva = t.tipo === "titular";
    const status = t.inicio > dataRef ? "Programada" : "Em vigor";
    atencao.push({
      id: "transition-" + t.id,
      kind: "transition",
      title: definitiva ? "Troca definitiva" : "Substituição",
      person: { name: t.pessoa, instrument: t.descricao },
      status,
      origin: "Coordenação · Trocas e substituições (C-14)",
      // Só a troca definitiva transfere a titularidade; a substituição não.
      responsible: definitiva
        ? "Titularidade: " + [t.titular, t.nome].filter(Boolean).join(" → ")
        : "Substituto: " + t.nome + (t.titular ? " · titular mantido: " + t.titular : ""),
      milestone:
        status === "Programada"
          ? "Início em " + dm(t.inicio)
          : t.fim
            ? "Término em " + dm(t.fim)
            : "Em vigor desde " + dm(t.inicio),
      action: "Consultar na Coordenação",
      screen: "C-14",
      params: { j: t.jornada_id },
      sortKey: "4" + (status === "Programada" ? t.inicio : t.fim || t.inicio),
    });
  }
  for (const g of singular.filter((x) => !!x.revisao && x.revisao <= dataRef))
    atencao.push({
      id: "singular-" + g.jornadaId,
      kind: "singular",
      title: "Revisão do acompanhamento Singular",
      person: { name: g.pessoaNome, instrument: g.descricao },
      status: g.revisao! < dataRef ? "Revisão vencida" : "Revisão hoje",
      origin: "Coordenação · Núcleo Singular (C-11)",
      responsible: "Coordenação",
      milestone: "Revisão em " + dm(g.revisao!),
      action: "Consultar na Coordenação",
      screen: "C-11",
      params: { j: g.jornadaId },
      sortKey: "5" + g.revisao,
    });
  for (const s of abertos.filter((x) => x.fila === "Pendente de atribuição institucional"))
    atencao.push({
      id: "attribution-" + s.id,
      kind: "attribution",
      title: "Demanda pendente de atribuição institucional · " + s.assunto,
      person: { name: s.pessoaNome, instrument: s.descricao },
      status: "Pendente de atribuição institucional",
      origin: "Coordenação · Fila de demandas do núcleo (C-02)",
      responsible: "Sem coordenador vigente no núcleo " + s.nucleoNome,
      milestone: "",
      action: "Consultar na Coordenação",
      screen: "C-03",
      params: { j: s.jornadaId, s: s.id },
      sortKey: "3z",
    });
  atencao.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  return {
    dataReferencia: dataRef,
    panorama,
    decisoes: situacoes.filter((s) => !!s.decisao).length,
    encaminhamentos: { abertos: encAbertos, devolvidos: encDevolvidos },
    ciclos,
    relatorios,
    nivelamento: await resumoExcecoesNivelamento(db, dataRef),
    apoio,
    recital,
    ofertas: ofertasPorTipo,
    atencao,
  };
}
