/**
 * T-01 a T-04 · leituras da Área Técnica (V1.0 desde 11/12/2026).
 *
 * Só leitura e só o que é técnico (E5 v1.6, coluna "Gestão técnica": sem
 * acesso às categorias A a E; executa o conector isolado, só leitura):
 * - T-01: ativação do conector (sem revelar credencial), execuções,
 *   eventos de webhook e divergências, em números;
 * - T-02: vínculos de integração (identificador do Emusys, situação),
 *   matrículas minimizadas e Jornadas por referência técnica. O nome da
 *   pessoa e a descrição da Jornada só vão para a Direção; o Técnico vê
 *   referências (nunca concilia pelo nome);
 * - T-03: matrizes MIL publicadas (conteúdo institucional de referência);
 * - T-04: funcionamento do servidor e do banco, conector e chamados.
 *
 * Quem: `tecnico` ou `direcao` (origemTecnica). Demais: E-PERM.
 */
import type pg from "pg";
import { temCompetencia } from "../../autorizacao/politica.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { situacaoAtivacao } from "../emusys/ativacao.ts";
import { saude } from "../saude.ts";
import { origemTecnica } from "./registros.ts";

const ISO = (col: string) => `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

export interface ExecucaoLida {
  tipo: string;
  situacao: string;
  iniciadaEm: string;
  concluidaEm: string | null;
  matriculasLidas: number | null;
  divergencias: number | null;
}

export interface AtivacaoLida {
  ativo: boolean;
  /** Referência da autorização (ativo) ou motivo (inativo). Nunca a credencial. */
  descricao: string;
}

function ativacao(): AtivacaoLida {
  const s = situacaoAtivacao();
  return s.ativo ? { ativo: true, descricao: s.autorizacao } : { ativo: false, descricao: s.motivo };
}

async function ultimaExecucao(db: pg.Pool | pg.PoolClient): Promise<ExecucaoLida | null> {
  return (
    (
      await db.query<ExecucaoLida>(
        `SELECT tipo, situacao, ${ISO("iniciada_em")} AS "iniciadaEm", ${ISO("concluida_em")} AS "concluidaEm",
                matriculas_lidas AS "matriculasLidas", divergencias
           FROM execucao_conector ORDER BY iniciada_em DESC, id DESC LIMIT 1`,
      )
    ).rows[0] ?? null
  );
}

// ------------------------------------------------------------- T-01

export interface PainelIntegracao {
  ativacao: AtivacaoLida;
  ultimaExecucao: ExecucaoLida | null;
  execucoes: { total: number; comFalha: number; limitadas: number };
  eventos: { recebidos: number; processados: number; falhas: number };
  divergencias: { abertas: number; conferidas: number };
  matriculas: { total: number; releituraPendente: number };
}

export async function painelIntegracao(db: pg.Pool | pg.PoolClient, sessao: SessaoPortal): Promise<PainelIntegracao> {
  origemTecnica(sessao);
  const n = (await db.query<{
    execucoes: number;
    falhas_execucao: number;
    limitadas: number;
    recebidos: number;
    processados: number;
    falhas_evento: number;
    abertas: number;
    conferidas: number;
    matriculas: number;
    releitura: number;
  }>(
    `SELECT (SELECT count(*)::int FROM execucao_conector) AS execucoes,
            (SELECT count(*)::int FROM execucao_conector WHERE situacao = 'falha') AS falhas_execucao,
            (SELECT count(*)::int FROM execucao_conector WHERE situacao = 'limitada_429') AS limitadas,
            (SELECT count(*)::int FROM evento_integracao WHERE situacao = 'recebido') AS recebidos,
            (SELECT count(*)::int FROM evento_integracao WHERE situacao = 'processado') AS processados,
            (SELECT count(*)::int FROM evento_integracao WHERE situacao = 'falha_reprocessavel') AS falhas_evento,
            (SELECT count(*)::int FROM divergencia_integracao WHERE situacao = 'aberta') AS abertas,
            (SELECT count(*)::int FROM divergencia_integracao WHERE situacao = 'conferida') AS conferidas,
            (SELECT count(*)::int FROM matricula_emusys) AS matriculas,
            (SELECT count(*)::int FROM matricula_emusys WHERE releitura_pendente) AS releitura`,
  )).rows[0];
  return {
    ativacao: ativacao(),
    ultimaExecucao: await ultimaExecucao(db),
    execucoes: { total: n.execucoes, comFalha: n.falhas_execucao, limitadas: n.limitadas },
    eventos: { recebidos: n.recebidos, processados: n.processados, falhas: n.falhas_evento },
    divergencias: { abertas: n.abertas, conferidas: n.conferidas },
    matriculas: { total: n.matriculas, releituraPendente: n.releitura },
  };
}

// ------------------------------------------------------------- T-02

export interface MatriculaLida {
  id: string;
  status: string | null;
  qtdContratos: number | null;
  disciplinas: number;
  dataPrevistaUltimaAula: string | null;
  dataEfetivaEncerramento: string | null;
  releituraPendente: boolean;
  lidaEm: string | null;
}

export interface JornadaTecnica {
  id: string;
  nucleoNome: string;
  disciplinaEmusysId: string | null;
  /** Só para a Direção. */
  descricao?: string;
}

export interface VinculoTecnico {
  pessoaId: string;
  /** Só para a Direção. */
  pessoaNome?: string;
  vinculo: { idExterno: string; situacao: string; criadoEm: string; agendaLidaEm: string | null } | null;
  matriculas: MatriculaLida[];
  jornadas: JornadaTecnica[];
}

export interface RespostaVinculos {
  /** A sessão recebe nomes (Direção) ou só referências (Técnico). */
  comNomes: boolean;
  pessoas: VinculoTecnico[];
}

export async function listarVinculos(db: pg.Pool | pg.PoolClient, sessao: SessaoPortal): Promise<RespostaVinculos> {
  origemTecnica(sessao);
  const comNomes = temCompetencia(sessao, "direcao");
  const pessoas = (
    await db.query<{
      id: string;
      nome: string;
      idExterno: string | null;
      situacao: string | null;
      criadoEm: string | null;
      agendaLidaEm: string | null;
      vinculoId: string | null;
    }>(
      `SELECT p.id, p.nome, v.id AS "vinculoId", v.id_externo AS "idExterno", v.situacao,
              ${ISO("v.criado_em")} AS "criadoEm", ${ISO("v.agenda_lida_em")} AS "agendaLidaEm"
         FROM pessoa p LEFT JOIN vinculo_integracao v ON v.pessoa_id = p.id
        WHERE v.id IS NOT NULL OR EXISTS (SELECT 1 FROM jornada j WHERE j.pessoa_id = p.id)
        ORDER BY (v.id IS NULL), p.criado_em, p.id`,
    )
  ).rows;
  const ids = pessoas.map((p) => p.id);
  const vinculos = pessoas.map((p) => p.vinculoId).filter((v): v is string => !!v);
  const matriculas = (
    await db.query<MatriculaLida & { vinculoId: string }>(
      `SELECT id_matricula_emusys AS id, vinculo_id AS "vinculoId", status, qtd_contratos AS "qtdContratos",
              CASE WHEN jsonb_typeof(disciplinas) = 'array' THEN jsonb_array_length(disciplinas) ELSE 0 END AS disciplinas,
              data_prevista_ultima_aula::text AS "dataPrevistaUltimaAula",
              data_efetiva_encerramento::text AS "dataEfetivaEncerramento",
              releitura_pendente AS "releituraPendente", ${ISO("lida_em")} AS "lidaEm"
         FROM matricula_emusys WHERE vinculo_id = ANY($1::uuid[])
        ORDER BY id_matricula_emusys`,
      [vinculos],
    )
  ).rows;
  const jornadas = (
    await db.query<JornadaTecnica & { pessoaId: string; descricaoJ: string }>(
      `SELECT j.id, j.pessoa_id AS "pessoaId", n.nome AS "nucleoNome", j.descricao AS "descricaoJ",
              j.disciplina_emusys_id AS "disciplinaEmusysId"
         FROM jornada j JOIN nucleo_formacao n ON n.id = j.nucleo_id
        WHERE j.pessoa_id = ANY($1::uuid[]) ORDER BY n.ordem, j.criado_em, j.id`,
      [ids],
    )
  ).rows;
  return {
    comNomes,
    pessoas: pessoas.map((p) => ({
      pessoaId: p.id,
      ...(comNomes ? { pessoaNome: p.nome } : {}),
      vinculo: p.idExterno
        ? { idExterno: p.idExterno, situacao: p.situacao ?? "ativo", criadoEm: p.criadoEm ?? "", agendaLidaEm: p.agendaLidaEm }
        : null,
      matriculas: matriculas.filter((m) => m.vinculoId === p.vinculoId).map(({ vinculoId: _, ...m }) => m),
      jornadas: jornadas
        .filter((j) => j.pessoaId === p.id)
        .map(({ pessoaId: _, descricaoJ, ...j }) => ({ ...j, ...(comNomes ? { descricao: descricaoJ } : {}) })),
    })),
  };
}

// ------------------------------------------------------------- T-03

export interface MatrizTecnica {
  instrumento: string;
  versao: number;
  versoes: number;
  niveis: { title: string; columns: string[][] }[];
  referencia: string | null;
  decisorNome: string;
  publicadaEm: string;
}

/** Versão vigente de cada matriz publicada, com o total de versões. */
export async function listarMatrizesPublicadas(db: pg.Pool | pg.PoolClient, sessao: SessaoPortal): Promise<MatrizTecnica[]> {
  origemTecnica(sessao);
  return (
    await db.query<MatrizTecnica>(
      `SELECT DISTINCT ON (lower(btrim(m.instrumento)))
              m.instrumento, m.versao,
              (SELECT count(*)::int FROM matriz_mil x WHERE lower(btrim(x.instrumento)) = lower(btrim(m.instrumento))) AS versoes,
              m.niveis, m.referencia, p.nome_exibicao AS "decisorNome", ${ISO("m.publicada_em")} AS "publicadaEm"
         FROM matriz_mil m JOIN profissional p ON p.id = m.decidido_por
        ORDER BY lower(btrim(m.instrumento)), m.versao DESC`,
    )
  ).rows;
}

// ------------------------------------------------------------- T-04

export interface PainelFuncionamento {
  banco: "ok" | "indisponivel" | "nao-configurado";
  horaServidor: string | null;
  ativacao: AtivacaoLida;
  ultimaExecucao: ExecucaoLida | null;
  chamados: { total: number; aguardando: number; emAndamento: number; resolvidos: number };
}

export async function painelFuncionamento(db: pg.Pool, sessao: SessaoPortal): Promise<PainelFuncionamento> {
  origemTecnica(sessao);
  const s = await saude(db);
  const c = (
    await db.query<{ total: number; aguardando: number; resolvidos: number }>(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE situacao = 'Aguardando análise técnica')::int AS aguardando,
              count(*) FILTER (WHERE situacao = 'Resolvido')::int AS resolvidos
         FROM chamado_suporte`,
    )
  ).rows[0];
  return {
    banco: s.banco,
    horaServidor: "horaServidor" in s ? (s.horaServidor ?? null) : null,
    ativacao: ativacao(),
    ultimaExecucao: await ultimaExecucao(db),
    chamados: {
      total: c.total,
      aguardando: c.aguardando,
      emAndamento: c.total - c.aguardando - c.resolvidos,
      resolvidos: c.resolvidos,
    },
  };
}
