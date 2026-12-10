/**
 * Módulo da Direção · parte A.
 *
 * ESC-38 · Mural institucional (EN-30; C-01 na gestão, P-01 na leitura).
 * Regras de `domain/mural.ts` (`validatePublication`, `activePublication`),
 * reproduzidas no servidor com as mesmas mensagens:
 * - Coordenação (com atribuição vigente) ou Direção publica; versão esperada;
 *   cada gravação é uma versão; retirar preserva o histórico;
 * - situação: Rascunho, Publicado, Programado (exige início) ou Retirado;
 *   datas válidas e fim não anterior ao início;
 * - ação opcional: texto e destino juntos; destino HTTPS sem credenciais ou
 *   rota existente do professor (/professor/...);
 * - ordem numérica não negativa; destaques primeiro, menor ordem antes;
 * - o professor vê só o que está publicado ou programado, vigente pela data
 *   do servidor, para todos os professores ou para ele.
 *
 * ESC-43 · Configurações institucionais (EN-37; PDV-06; D-05): valores
 * indispensáveis no servidor, versionados e auditados; só a Direção altera,
 * com vigência e motivo. A leitura é da Direção.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { nucleosVigentes } from "../escopo-nucleos.ts";
import { escolherAtuacao, NEGADO, textoObrigatorio } from "../coordenacao/comum.ts";
import { comChaveOperacao, hoje } from "../professor/comum.ts";

export const SITUACOES_MURAL = ["Rascunho", "Publicado", "Programado", "Retirado"] as const;
/** Rotas do professor (mesmas de `domain/navigation.ts`, `screenRoutes`). */
const ROTAS_PROFESSOR = [
  "inicio", "alunos", "jornada", "registro", "momento", "apoio", "experiencias", "nivelamento", "relatorio",
  "substituicao", "pendencias", "orientacoes", "historico", "inconsistencia", "perfil", "evolucao",
  "orientacao-pedagogica", "agenda", "planejamento",
].map((r) => `/professor/${r}/`);
const DATA = /^\d{4}-\d{2}-\d{2}$/;

export interface DadosPublicacao {
  categoria: string;
  titulo: string;
  descricao: string;
  situacao: string;
  inicio?: string | null;
  fim?: string | null;
  /** Ausente ou nulo: todos os professores. */
  publicoProfissionalId?: string | null;
  prioridade?: string;
  ordem?: number;
  acaoTexto?: string | null;
  acaoDestino?: string | null;
}

const opcional = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Mesma regra de `validatePublication`. */
export function validarPublicacao(p: DadosPublicacao) {
  const inicio = opcional(p.inicio);
  const fim = opcional(p.fim);
  for (const d of [inicio, fim])
    if (d && (!DATA.test(d) || !Number.isFinite(Date.parse(d)))) throw erro("E-VAL", "Informe uma data válida.");
  if (inicio && fim && fim < inicio) throw erro("E-VAL", "O fim da exibição deve ser posterior ao início.");
  if (!SITUACOES_MURAL.includes(p.situacao as (typeof SITUACOES_MURAL)[number])) throw erro("E-VAL", "Escolha a situação.");
  if (p.situacao === "Programado" && !inicio) throw erro("E-VAL", "Informe a data de início para programar.");
  const texto = opcional(p.acaoTexto);
  const destino = opcional(p.acaoDestino);
  if (!!texto !== !!destino)
    throw erro("E-VAL", "Preencha juntos o texto da ação e seu destino, ou deixe ambos vazios.");
  if (destino) {
    if (!/^https:\/\//i.test(destino) && !/^\/(?!\/)[a-z0-9/?=&_%.-]+$/i.test(destino))
      throw erro("E-VAL", "Use um endereço HTTPS ou uma rota interna do Portal (/professor/...).");
    const url = new URL(destino, "https://portal.invalid");
    if (url.username || url.password) throw erro("E-VAL", "O endereço não pode conter credenciais.");
    if (destino.startsWith("/") && !ROTAS_PROFESSOR.includes(url.pathname))
      throw erro("E-VAL", "Escolha uma rota existente do professor. Formação MIL ainda é um módulo em preparação.");
  }
  const ordem = Number(p.ordem ?? 0);
  if (!Number.isInteger(ordem) || ordem < 0) throw erro("E-VAL", "A ordem deve ser um número positivo ou zero.");
  if (p.prioridade !== undefined && p.prioridade !== "Normal" && p.prioridade !== "Destaque")
    throw erro("E-VAL", "Escolha a prioridade.");
  return {
    categoria: textoObrigatorio(p.categoria, "Informe a categoria."),
    titulo: textoObrigatorio(p.titulo, "Informe o título."),
    descricao: textoObrigatorio(p.descricao, "Informe a descrição breve."),
    situacao: p.situacao,
    inicio,
    fim,
    publicoProfissionalId: opcional(p.publicoProfissionalId),
    prioridade: p.prioridade ?? "Normal",
    ordem,
    acaoTexto: texto,
    acaoDestino: destino,
  };
}

async function atuacaoNoMural(db: Executor, sessao: SessaoPortal, pedida?: unknown) {
  garantirSessaoApta(sessao);
  const coordenacao = temCompetencia(sessao, "coordenacao") && (await nucleosVigentes(db, sessao.profissionalId)).length > 0;
  return escolherAtuacao(sessao, coordenacao, pedida);
}

export async function salvarPublicacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: DadosPublicacao & { publicacaoId?: string; chaveOperacao: string; versaoEsperada: number; atuacao?: string },
): Promise<{ publicacaoId: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  const d = validarPublicacao(p);
  if (d.publicoProfissionalId && !/^[0-9a-f-]{36}$/i.test(d.publicoProfissionalId))
    throw erro("E-VAL", "Escolha o público.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "mural.esc-38", ator, async () => {
      const origem = await atuacaoNoMural(tx, sessao, p.atuacao);
      if (d.publicoProfissionalId && !(await tx.query(`SELECT 1 FROM profissional WHERE id = $1`, [d.publicoProfissionalId])).rowCount)
        throw erro("E-VAL", "Escolha o público.");
      let id = p.publicacaoId;
      let versao = 1;
      if (id) {
        const atual = (
          await tx.query<{ versao: number }>(`SELECT versao FROM mural_publicacao WHERE id::text = $1 FOR UPDATE`, [id])
        ).rows[0];
        if (!atual) throw erro("E-PERM", NEGADO);
        if (atual.versao !== p.versaoEsperada) throw erro("E-VER", "A publicação mudou depois da leitura. Reabra antes de salvar.");
        versao = atual.versao + 1;
        await tx.query(
          `UPDATE mural_publicacao SET categoria = $2, titulo = $3, descricao = $4, situacao = $5, inicio = $6::date,
                  fim = $7::date, publico_profissional_id = $8, prioridade = $9, ordem = $10, acao_texto = $11,
                  acao_destino = $12, versao = versao + 1, atualizada_em = now()
            WHERE id = $1`,
          [id, d.categoria, d.titulo, d.descricao, d.situacao, d.inicio, d.fim, d.publicoProfissionalId, d.prioridade, d.ordem, d.acaoTexto, d.acaoDestino],
        );
      } else {
        if (p.versaoEsperada !== 0) throw erro("E-VER", "A publicação mudou depois da leitura. Reabra antes de salvar.");
        id = (
          await tx.query<{ id: string }>(
            `INSERT INTO mural_publicacao (categoria, titulo, descricao, situacao, inicio, fim, publico_profissional_id,
               prioridade, ordem, acao_texto, acao_destino, criada_por)
             VALUES ($1, $2, $3, $4, $5::date, $6::date, $7, $8, $9, $10, $11, $12) RETURNING id`,
            [d.categoria, d.titulo, d.descricao, d.situacao, d.inicio, d.fim, d.publicoProfissionalId, d.prioridade, d.ordem, d.acaoTexto, d.acaoDestino, ator],
          )
        ).rows[0].id;
      }
      await tx.query(
        `INSERT INTO mural_publicacao_versao (publicacao_id, versao, dados, origem, autor_id) VALUES ($1, $2, $3, $4, $5)`,
        [id, versao, JSON.stringify(d), origem, ator],
      );
      await tx.query(`SELECT registrar_auditoria($1, 'mural.esc-38', 'mural_publicacao', $2, $3, $4, 'A', $5)`, [
        ator,
        id,
        versao > 1 ? versao - 1 : null,
        versao,
        JSON.stringify({ situacao: d.situacao, origem }),
      ]);
      return { publicacaoId: id!, versao };
    }),
  );
}

export interface PublicacaoLida {
  id: string;
  categoria: string;
  titulo: string;
  descricao: string;
  situacao: string;
  inicio: string | null;
  fim: string | null;
  publicoProfissionalId: string | null;
  prioridade: string;
  ordem: number;
  acaoTexto: string | null;
  acaoDestino: string | null;
  versao: number;
}
const CAMPOS = `id, categoria, titulo, descricao, situacao, inicio::text AS inicio, fim::text AS fim,
  publico_profissional_id AS "publicoProfissionalId", prioridade, ordem, acao_texto AS "acaoTexto",
  acao_destino AS "acaoDestino", versao`;
const ORDEM = `ORDER BY (prioridade = 'Destaque') DESC, ordem, criada_em DESC, id`;

/** C-01 · todas as publicações, para a gestão. */
export async function listarPublicacoes(db: pg.Pool, sessao: SessaoPortal): Promise<PublicacaoLida[]> {
  await atuacaoNoMural(db, sessao, temCompetencia(sessao, "direcao") ? "direcao" : "coordenacao");
  return (await db.query<PublicacaoLida>(`SELECT ${CAMPOS} FROM mural_publicacao ${ORDEM}`)).rows;
}

/** P-01 · mural do professor (mesma regra de `activePublication`). */
export async function muralDoProfessor(db: pg.Pool, sessao: SessaoPortal): Promise<PublicacaoLida[]> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  return (
    await db.query<PublicacaoLida>(
      `SELECT ${CAMPOS} FROM mural_publicacao
        WHERE situacao IN ('Publicado', 'Programado')
          AND (publico_profissional_id IS NULL OR publico_profissional_id = $1)
          AND (inicio IS NULL OR inicio <= $2::date) AND (fim IS NULL OR fim >= $2::date)
        ${ORDEM}`,
      [sessao.profissionalId, await hoje(db)],
    )
  ).rows;
}

// ---------------------------------------------------------------------------
// ESC-43 · Configurações institucionais
// ---------------------------------------------------------------------------

export interface ValoresConfiguracao {
  revisaoJornada: "Mensal" | "A cada 4 aulas";
  aprovadorRelatorio: "Coordenação" | "Coordenação com intervenção da Direção";
  entregaRelatorio: string;
  fusoInstitucional: string;
  condicoesAcesso: string;
  notificacoes: string;
  orientacaoUrgencia: string;
}

/** Valores iniciais da D-05 (protótipo), enquanto não há versão registrada. */
export const CONFIGURACAO_INICIAL: ValoresConfiguracao = {
  revisaoJornada: "Mensal",
  aprovadorRelatorio: "Coordenação",
  entregaRelatorio: "Operação autorizada após aprovação",
  fusoInstitucional: "America/Fortaleza",
  condicoesAcesso: "Conforme plano e regra vigente da oferta",
  notificacoes: "Aviso discreto com acesso ao conteúdo no portal",
  orientacaoUrgencia: "Comunicar diretamente a Coordenação ou Direção em necessidade imediata.",
};

function exigirDirecao(sessao: SessaoPortal) {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
}

export async function lerConfiguracoes(db: pg.Pool, sessao: SessaoPortal) {
  exigirDirecao(sessao);
  const r = (
    await db.query<{ versao: number; valores: ValoresConfiguracao; vigencia: string; motivo: string; autor: string; em: string }>(
      `SELECT c.versao, c.valores, c.vigencia::text AS vigencia, c.motivo, p.nome_exibicao AS autor,
              to_char(c.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS em
         FROM configuracao_institucional c JOIN profissional p ON p.id = c.autor_id ORDER BY c.versao DESC`,
    )
  ).rows;
  return {
    versao: r[0]?.versao ?? 0,
    valores: r[0]?.valores ?? CONFIGURACAO_INICIAL,
    vigencia: r[0]?.vigencia ?? null,
    historico: r.map((x) => ({
      versao: x.versao,
      vigencia: x.vigencia,
      motivo: x.motivo,
      autorNome: x.autor,
      registradoEm: x.em,
      valores: x.valores,
    })),
  };
}

export async function alterarConfiguracoes(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: { chaveOperacao: string; versaoEsperada: number; valores: ValoresConfiguracao; vigencia: string; motivo: string },
): Promise<{ versao: number; repetida: boolean }> {
  exigirDirecao(sessao);
  const v = p?.valores;
  if (!v || !["Mensal", "A cada 4 aulas"].includes(v.revisaoJornada))
    throw erro("E-VAL", "Escolha a revisão da jornada.");
  if (!["Coordenação", "Coordenação com intervenção da Direção"].includes(v.aprovadorRelatorio))
    throw erro("E-VAL", "Escolha o aprovador do relatório.");
  const valores: ValoresConfiguracao = {
    revisaoJornada: v.revisaoJornada,
    aprovadorRelatorio: v.aprovadorRelatorio,
    entregaRelatorio: textoObrigatorio(v.entregaRelatorio, "Informe a entrega do relatório."),
    fusoInstitucional: textoObrigatorio(v.fusoInstitucional, "Informe o fuso institucional."),
    condicoesAcesso: textoObrigatorio(v.condicoesAcesso, "Informe as condições de acesso às experiências."),
    notificacoes: textoObrigatorio(v.notificacoes, "Informe as notificações."),
    orientacaoUrgencia: textoObrigatorio(v.orientacaoUrgencia, "Informe a orientação para urgência."),
  };
  if (!DATA.test(String(p.vigencia))) throw erro("E-VAL", "Informe a vigência.");
  const motivo = textoObrigatorio(p.motivo, "Informe o motivo da alteração.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "configuracao.esc-43", ator, async () => {
      await tx.query(`SELECT pg_advisory_xact_lock(hashtext('configuracao-institucional'))`);
      const atual = (await tx.query<{ v: number }>(`SELECT COALESCE(max(versao), 0)::int AS v FROM configuracao_institucional`)).rows[0].v;
      if (atual !== p.versaoEsperada) throw erro("E-VER", "As configurações mudaram depois da leitura. Reabra antes de salvar.");
      await tx.query(
        `INSERT INTO configuracao_institucional (versao, valores, vigencia, motivo, autor_id) VALUES ($1, $2, $3::date, $4, $5)`,
        [atual + 1, JSON.stringify(valores), p.vigencia, motivo, ator],
      );
      await tx.query(`SELECT registrar_auditoria($1, 'configuracao.esc-43', 'configuracao_institucional', $2, $3, $4, 'A', '{}')`, [
        ator,
        String(atual + 1),
        atual || null,
        atual + 1,
      ]);
      return { versao: atual + 1 };
    }),
  );
}
