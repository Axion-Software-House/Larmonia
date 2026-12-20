/**
 * F-01 a F-11 · Formação MIL no servidor (V1.0 desde 11/12/2026, com a
 * autorização da Direção informada pelo responsável; ESC-48; EN-36).
 *
 * Mesmos formulários e campos do protótipo, agora por professor:
 * - oferta (F-11 cria e atualiza; F-04/F-05 consultam): Coordenação ou Direção;
 * - interesse (F-05), reflexão (F-07), aplicação (F-09), formação externa
 *   (F-02): só o próprio professor;
 * - validação da formação externa e encaminhamento formativo (F-11, F-08) e
 *   síntese de desenvolvimento (F-10): Coordenação com o professor no seu
 *   núcleo (titular ou substituto vigente numa Jornada do núcleo) ou Direção.
 *
 * Categoria D (DI-08; E5 v1.6): reflexão, aplicação e síntese individuais. O
 * professor lê só os próprios registros; a Coordenação lê os dos professores
 * do seu núcleo; a Direção, mediante finalidade declarada, com registro
 * técnico da leitura (a gestão geral, como ofertas, encaminhamentos e
 * validações, segue acessível a ela sem finalidade). Coordenação sem o
 * núcleo: E-PERM, igual a inexistente (RQ-30).
 *
 * Cada gravação é uma versão nova ligada à anterior (só inclusão), com versão
 * esperada, chave de operação, auditoria referencial sem o conteúdo e data do
 * servidor. Sem nota automática, ranking nem selo de bom professor; nada aqui
 * conta presença ou conclusão sozinho.
 *
 * Decisão da Direção de 11/12/2026 (docs/DECISAO-FORMACAO-MIL-ANEXOS-MINISTRANTE.md):
 * - ministrante por oferta (F-12): profissional com conta ativa designado na
 *   F-11; registra presença, conclusão, devolutiva e material só da oferta
 *   designada e só dos participantes dela (interesse ou encaminhamento);
 *   lê a reflexão e a aplicação dos participantes nessa oferta (categoria D,
 *   "livre nas ofertas ministradas", DI-08); sem acesso às Jornadas;
 * - presença e conclusão também podem ser registradas pela gestão;
 * - anexos (VJ-15 liberada): PDF, PNG, JPG ou TXT de até 2 MB, no banco, só
 *   inclusão, presos à versão do registro e lidos com a mesma permissão dele.
 */
import { createHash } from "node:crypto";
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../autorizacao/politica.ts";
import { transacao, type Executor } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import type { SessaoPortal } from "../identidade/sessao.ts";
import { nucleosVigentes } from "./escopo-nucleos.ts";
import { comChaveOperacao } from "./professor/comum.ts";

const NEGADO = "Acesso não autorizado.";
const ISO = (col: string) => `to_char(${col} AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`;

export type TipoFormacao =
  | "oferta"
  | "interesse"
  | "reflexao"
  | "aplicacao"
  | "formacao_externa"
  | "validacao_externa"
  | "encaminhamento"
  | "sintese"
  | "presenca"
  | "conclusao"
  | "devolutiva"
  | "material";

type Formato = "texto" | "data" | "numero";
interface Campo {
  nome: string;
  obrigatorio: boolean;
  opcoes?: readonly string[];
  formato?: Formato;
}
const c = (nome: string, obrigatorio = true, formato: Formato = "texto"): Campo => ({ nome, obrigatorio, formato });
const escolha = (nome: string, opcoes: string[]): Campo => ({ nome, obrigatorio: true, opcoes });

/** Campos de cada registro, iguais aos formulários aprovados das telas F. */
export const CAMPOS_FORMACAO: Record<TipoFormacao, readonly Campo[]> = {
  oferta: [
    c("Título"),
    escolha("Tipo", ["Formação", "LPM", "Protocolo"]),
    c("Objetivo"),
    c("Público"),
    c("Datas e carga horária"),
    c("Ministrante"),
    c("Critérios de conclusão"),
    c("Aplicação esperada"),
    // Guia funcional F-05/F-11 ("vagas") e F-07 ("prazo explícito"): informativos.
    c("Vagas", false, "numero"),
    c("Prazo da atividade", false, "data"),
  ],
  interesse: [
    escolha("Interesse", ["Tenho interesse", "Preciso de informações", "Não participarei nesta edição"]),
    c("Observação", false),
  ],
  reflexao: [c("Minha reflexão"), c("Referência da evidência", false)],
  aplicacao: [
    c("O que vou experimentar"),
    c("Contexto de aplicação"),
    c("Quando revisar", true, "data"),
    c("O que aconteceu", false),
    c("O que manter ou ajustar", false),
    c("Referência da evidência", false),
    // Guia funcional F-09: "enviar para revisão de efeito" (o ministrante responde na devolutiva).
    { nome: "Situação da aplicação", obrigatorio: false, opcoes: ["Em planejamento", "Enviada para revisão de efeito"] },
  ],
  formacao_externa: [
    c("Atividade e instituição"),
    c("Carga horária", true, "numero"),
    c("Relação com a prática pedagógica"),
    c("Referência do comprovante"),
  ],
  validacao_externa: [escolha("Situação", ["Solicitar complemento", "Reconhecida", "Não reconhecida"]), c("Justificativa")],
  encaminhamento: [
    c("Necessidade"),
    escolha("Caráter", ["Recomendado", "Combinado no acompanhamento"]),
    c("Aplicação esperada"),
    c("Responsável"),
    c("Prazo", true, "data"),
  ],
  sintese: [
    c("Síntese a partir das evidências"),
    c("Próximos focos e apoio previsto"),
    c("Quando revisar", true, "data"),
  ],
  presenca: [escolha("Situação", ["Presente", "Ausente", "Dispensado"]), c("Justificativa", false)],
  conclusao: [escolha("Situação", ["Concluída", "Não concluída"]), c("Critérios observados")],
  devolutiva: [c("Devolutiva"), c("Próximo passo", false)],
  // Mesmos campos do material da F-12 do protótipo (`material:`).
  material: [c("Título do material", false), c("Orientação"), c("Referência no Classroom", false)],
};

const DO_PROFESSOR: readonly TipoFormacao[] = ["interesse", "reflexao", "aplicacao", "formacao_externa"];
const DA_GESTAO: readonly TipoFormacao[] = ["validacao_externa", "encaminhamento", "sintese"];
/** Categoria D individual (DI-08): reflexões, aplicação e síntese. */
const CATEGORIA_D: readonly TipoFormacao[] = ["reflexao", "aplicacao", "sintese"];
const COM_OFERTA: readonly TipoFormacao[] = [
  "oferta",
  "interesse",
  "reflexao",
  "aplicacao",
  "encaminhamento",
  "presenca",
  "conclusao",
  "devolutiva",
  "material",
];
/** Registrados na condução da oferta (F-12): ministrante; presença, conclusão e material também pela gestão. */
const DA_CONDUCAO: readonly TipoFormacao[] = ["presenca", "conclusao", "devolutiva", "material"];
/** Tipos que aceitam anexo (ESC-49). */
export const COM_ANEXO: readonly TipoFormacao[] = ["reflexao", "aplicacao", "formacao_externa", "material"];

export const ehTipoFormacao = (v: unknown): v is TipoFormacao =>
  typeof v === "string" && Object.hasOwn(CAMPOS_FORMACAO, v);

export interface RegistroFormacao {
  tipo: TipoFormacao;
  ofertaId: string | null;
  professorId: string | null;
  versao: number;
  campos: Record<string, string>;
  origem: "professor" | "coordenacao" | "direcao" | "ministrante";
  autorNome: string;
  registradoEm: string;
}

const CAMPOS_SQL = `r.tipo, r.oferta_id AS "ofertaId", r.professor_id AS "professorId", r.versao, r.campos,
  r.origem, p.nome_exibicao AS "autorNome", ${ISO("r.registrado_em")} AS "registradoEm"`;

async function registros(
  db: Executor,
  filtro: { tipos: readonly TipoFormacao[]; professores?: string[] | null; ofertas?: string[] | null },
): Promise<RegistroFormacao[]> {
  return (
    await db.query<RegistroFormacao>(
      `SELECT ${CAMPOS_SQL}
         FROM formacao_registro r JOIN profissional p ON p.id = r.autor_id
        WHERE r.tipo = ANY($1::text[])
          AND ($2::uuid[] IS NULL OR r.professor_id = ANY($2::uuid[]))
          AND ($3::uuid[] IS NULL OR r.oferta_id = ANY($3::uuid[]))
        ORDER BY r.tipo, r.oferta_id NULLS FIRST, r.professor_id NULLS FIRST, r.versao DESC`,
      [filtro.tipos, filtro.professores ?? null, filtro.ofertas ?? null],
    )
  ).rows;
}

// ------------------------------------------------------------- ministrante e anexos

export interface MinistranteVigente {
  ofertaId: string;
  profissionalId: string;
  nome: string;
  inicio: string;
}

async function ministrantesVigentes(db: Executor, ofertas?: string[]): Promise<MinistranteVigente[]> {
  return (
    await db.query<MinistranteVigente>(
      `SELECT m.oferta_id AS "ofertaId", m.profissional_id AS "profissionalId", p.nome_exibicao AS nome,
              ${ISO("m.inicio")} AS inicio
         FROM formacao_ministrante m JOIN profissional p ON p.id = m.profissional_id
        WHERE m.fim IS NULL AND ($1::uuid[] IS NULL OR m.oferta_id = ANY($1::uuid[]))
        ORDER BY m.inicio`,
      [ofertas ?? null],
    )
  ).rows;
}

async function ehMinistrante(db: Executor, ofertaId: string, profissionalId: string): Promise<boolean> {
  return (
    ((
      await db.query(`SELECT 1 FROM formacao_ministrante WHERE oferta_id = $1 AND profissional_id = $2 AND fim IS NULL`, [
        ofertaId,
        profissionalId,
      ])
    ).rowCount ?? 0) > 0
  );
}

/**
 * Participantes da oferta: professores com interesse vigente "Tenho
 * interesse" ou "Preciso de informações", ou com encaminhamento ou presença
 * registrados nela.
 */
async function participantes(db: Executor, ofertaId: string): Promise<ProfessorFormacao[]> {
  return (
    await db.query<ProfessorFormacao>(
      `SELECT DISTINCT p.id, p.nome_exibicao AS nome
         FROM profissional p
        WHERE EXISTS (
                SELECT 1 FROM formacao_registro r
                 WHERE r.oferta_id = $1 AND r.professor_id = p.id
                   AND r.tipo IN ('encaminhamento', 'presenca'))
           OR (SELECT r.campos->>'Interesse' FROM formacao_registro r
                WHERE r.oferta_id = $1 AND r.professor_id = p.id AND r.tipo = 'interesse'
                ORDER BY r.versao DESC LIMIT 1) IN ('Tenho interesse', 'Preciso de informações')
        ORDER BY nome, p.id`,
      [ofertaId],
    )
  ).rows;
}

export interface AnexoFormacao {
  id: string;
  tipo: TipoFormacao;
  ofertaId: string | null;
  professorId: string | null;
  versao: number;
  nome: string;
  mime: string;
  tamanho: number;
  autorNome: string;
  registradoEm: string;
}

async function anexos(
  db: Executor,
  filtro: { tipos: readonly TipoFormacao[]; professores?: string[] | null; ofertas?: string[] | null },
): Promise<AnexoFormacao[]> {
  return (
    await db.query<AnexoFormacao>(
      `SELECT a.id, r.tipo, r.oferta_id AS "ofertaId", r.professor_id AS "professorId", r.versao,
              a.nome, a.mime, a.tamanho, p.nome_exibicao AS "autorNome", ${ISO("a.registrado_em")} AS "registradoEm"
         FROM formacao_anexo a
         JOIN formacao_registro r ON r.id = a.registro_id
         JOIN profissional p ON p.id = a.autor_id
        WHERE r.tipo = ANY($1::text[])
          AND ($2::uuid[] IS NULL OR r.professor_id = ANY($2::uuid[]))
          AND ($3::uuid[] IS NULL OR r.oferta_id = ANY($3::uuid[]))
        ORDER BY a.registrado_em, a.id`,
      [filtro.tipos, filtro.professores ?? null, filtro.ofertas ?? null],
    )
  ).rows;
}

// ------------------------------------------------------------- escopo

/** Atuação na gestão da formação: `coordenacao` ou `direcao` (Coordenação primeiro). */
function atuacaoGestao(sessao: SessaoPortal): "coordenacao" | "direcao" {
  garantirSessaoApta(sessao);
  if (temCompetencia(sessao, "coordenacao")) return "coordenacao";
  if (temCompetencia(sessao, "direcao")) return "direcao";
  throw erro("E-PERM", NEGADO);
}

export interface ProfessorFormacao {
  id: string;
  nome: string;
}

/**
 * Professores que a sessão acompanha: Direção, todos com competência de
 * Professor vigente ou titularidade/substituição vigente numa Jornada;
 * Coordenação, os titulares ou substitutos vigentes numa Jornada dos seus
 * núcleos vigentes.
 */
export async function professoresNoEscopo(db: Executor, sessao: SessaoPortal): Promise<ProfessorFormacao[]> {
  garantirSessaoApta(sessao);
  if (temCompetencia(sessao, "direcao"))
    return (
      await db.query<ProfessorFormacao>(
        `SELECT p.id, p.nome_exibicao AS nome
           FROM profissional p
          WHERE EXISTS (
                  SELECT 1 FROM conta ct
                    JOIN competencia_conta cc ON cc.conta_id = ct.id AND cc.competencia = 'professor'
                     AND cc.inicio <= larmonia_hoje() AND (cc.fim IS NULL OR cc.fim >= larmonia_hoje())
                   WHERE ct.profissional_id = p.id)
             OR EXISTS (
                  SELECT 1 FROM periodo_titularidade pt
                   WHERE pt.profissional_id = p.id AND pt.tipo IN ('titular', 'substituicao')
                     AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje()))
          ORDER BY nome, p.id`,
      )
    ).rows;
  if (temCompetencia(sessao, "coordenacao")) {
    const nucleos = await nucleosVigentes(db, sessao.profissionalId);
    return (
      await db.query<ProfessorFormacao>(
        `SELECT DISTINCT p.id, p.nome_exibicao AS nome
           FROM periodo_titularidade pt
           JOIN jornada j ON j.id = pt.jornada_id
           JOIN profissional p ON p.id = pt.profissional_id
          WHERE j.nucleo_id = ANY($1::text[])
            AND pt.tipo IN ('titular', 'substituicao')
            AND pt.inicio <= larmonia_hoje() AND (pt.fim IS NULL OR pt.fim >= larmonia_hoje())
          ORDER BY nome, p.id`,
        [nucleos],
      )
    ).rows;
  }
  throw erro("E-PERM", NEGADO);
}

async function exigirProfessorNoEscopo(db: Executor, sessao: SessaoPortal, professorId: string) {
  if (!(await professoresNoEscopo(db, sessao)).some((p) => p.id === professorId)) throw erro("E-PERM", NEGADO);
}

async function registrarLeituraComFinalidade(
  db: Executor,
  sessao: SessaoPortal,
  professorId: string,
  finalidade: string,
) {
  await db.query(
    `SELECT registrar_auditoria($1, 'leitura.d.finalidade', 'profissional', $2, NULL, NULL, 'D', $3::jsonb)`,
    [sessao.profissionalId, professorId, JSON.stringify({ finalidade })],
  );
}

/**
 * Categoria D de outro professor: Coordenação do núcleo livre; Direção só
 * com finalidade declarada, com registro técnico da leitura.
 */
async function autorizarCategoriaD(
  db: Executor,
  sessao: SessaoPortal,
  professorId: string,
  finalidade?: string,
): Promise<void> {
  await exigirProfessorNoEscopo(db, sessao, professorId);
  if (temCompetencia(sessao, "coordenacao")) return;
  const f = finalidade?.trim();
  if (!f) throw erro("E-VAL", "Finalidade declarada obrigatória para ler a formação individual do professor.");
  await registrarLeituraComFinalidade(db, sessao, professorId, f);
}

// ------------------------------------------------------------- leituras

export interface OfertaFormacao {
  id: string;
  criadaEm: string;
  versoes: RegistroFormacao[];
}

async function ofertas(db: Executor): Promise<OfertaFormacao[]> {
  const base = (
    await db.query<{ id: string; criadaEm: string }>(
      `SELECT id, ${ISO("criada_em")} AS "criadaEm" FROM formacao_oferta ORDER BY criada_em, id`,
    )
  ).rows;
  const versoes = await registros(db, { tipos: ["oferta"] });
  return base.map((o) => ({ ...o, versoes: versoes.filter((v) => v.ofertaId === o.id) }));
}

export interface LeituraFormacao {
  ofertas: OfertaFormacao[];
  registros: RegistroFormacao[];
  anexos: AnexoFormacao[];
  ministrantes: MinistranteVigente[];
  /** Professores com interesse vigente "Tenho interesse" por oferta (número, sem nomes). */
  inscritos: { ofertaId: string; total: number }[];
}

async function inscritos(db: Executor): Promise<{ ofertaId: string; total: number }[]> {
  return (
    await db.query<{ ofertaId: string; total: number }>(
      `SELECT oferta_id AS "ofertaId", count(*)::int AS total
         FROM (SELECT DISTINCT ON (oferta_id, professor_id) oferta_id, campos->>'Interesse' AS interesse
                 FROM formacao_registro WHERE tipo = 'interesse'
                ORDER BY oferta_id, professor_id, versao DESC) v
        WHERE interesse = 'Tenho interesse'
        GROUP BY oferta_id`,
    )
  ).rows;
}

/** F-01 a F-09 · catálogo, material das ofertas e registros do próprio professor. */
export async function lerFormacaoProfessor(db: pg.Pool | pg.PoolClient, sessao: SessaoPortal): Promise<LeituraFormacao> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  const proprios = [...DO_PROFESSOR, "validacao_externa", "encaminhamento", "presenca", "conclusao", "devolutiva"] as const;
  return {
    ofertas: await ofertas(db),
    registros: [
      ...(await registros(db, { tipos: proprios, professores: [sessao.profissionalId] })),
      ...(await registros(db, { tipos: ["material"] })),
    ],
    anexos: [
      ...(await anexos(db, { tipos: ["reflexao", "aplicacao", "formacao_externa"], professores: [sessao.profissionalId] })),
      ...(await anexos(db, { tipos: ["material"] })),
    ],
    ministrantes: await ministrantesVigentes(db),
    inscritos: await inscritos(db),
  };
}

/**
 * F-11 · gestão: catálogo, professores acompanhados, ministrantes,
 * encaminhamentos, formações externas, presença e conclusão (sem categoria D).
 */
export async function lerGestaoFormacao(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
): Promise<LeituraFormacao & { professores: ProfessorFormacao[]; profissionais: ProfessorFormacao[] }> {
  atuacaoGestao(sessao);
  const professores = await professoresNoEscopo(db, sessao);
  const ids = professores.map((p) => p.id);
  return {
    ofertas: await ofertas(db),
    professores,
    // Quem pode ser designado ministrante: profissional com conta ativa.
    profissionais: (
      await db.query<ProfessorFormacao>(
        `SELECT p.id, p.nome_exibicao AS nome FROM profissional p
           JOIN conta ct ON ct.profissional_id = p.id AND ct.situacao = 'ativa'
          ORDER BY nome, p.id`,
      )
    ).rows,
    registros: [
      ...(await registros(db, {
        tipos: ["formacao_externa", "validacao_externa", "encaminhamento", "presenca", "conclusao"],
        professores: ids,
      })),
      ...(await registros(db, { tipos: ["material"] })),
    ],
    anexos: [
      ...(await anexos(db, { tipos: ["formacao_externa"], professores: ids })),
      ...(await anexos(db, { tipos: ["material"] })),
    ],
    ministrantes: await ministrantesVigentes(db),
    inscritos: await inscritos(db),
  };
}

/**
 * F-12 · Área do ministrante: as ofertas em que a sessão é ministrante
 * vigente, com os participantes e os registros deles nessas ofertas.
 */
export async function lerAreaMinistrante(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
): Promise<LeituraFormacao & { participantes: (ProfessorFormacao & { ofertaId: string })[] }> {
  garantirSessaoApta(sessao);
  if (!sessao.competencias.length) throw erro("E-PERM", NEGADO);
  const ministradas = (await ministrantesVigentes(db)).filter((m) => m.profissionalId === sessao.profissionalId);
  const ids = ministradas.map((m) => m.ofertaId);
  const todas = await ofertas(db);
  const lista: (ProfessorFormacao & { ofertaId: string })[] = [];
  for (const o of ids) for (const p of await participantes(db, o)) lista.push({ ...p, ofertaId: o });
  const professores = [...new Set(lista.map((p) => p.id))];
  const doMinistrante = ["interesse", "reflexao", "aplicacao", "encaminhamento", "presenca", "conclusao", "devolutiva"] as const;
  return {
    ofertas: todas.filter((o) => ids.includes(o.id)),
    participantes: lista,
    registros: [
      ...(ids.length && professores.length
        ? (await registros(db, { tipos: doMinistrante, ofertas: ids, professores })).filter((r) =>
            lista.some((p) => p.id === r.professorId && p.ofertaId === r.ofertaId),
          )
        : []),
      ...(ids.length ? await registros(db, { tipos: ["material"], ofertas: ids }) : []),
    ],
    anexos:
      ids.length
        ? (await anexos(db, { tipos: ["reflexao", "aplicacao", "material"], ofertas: ids })).filter(
            (a) => a.tipo === "material" || lista.some((p) => p.id === a.professorId && p.ofertaId === a.ofertaId),
          )
        : [],
    ministrantes: ministradas,
    inscritos: await inscritos(db),
  };
}

/** F-10 · síntese e evidências de um professor (categoria D). */
export async function lerDesenvolvimentoProfessor(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
  professorId: string,
  finalidade?: string,
): Promise<LeituraFormacao & { professor: ProfessorFormacao }> {
  atuacaoGestao(sessao);
  await autorizarCategoriaD(db, sessao, professorId, finalidade);
  const professor = (await professoresNoEscopo(db, sessao)).find((p) => p.id === professorId)!;
  return {
    professor,
    ofertas: await ofertas(db),
    registros: await registros(db, {
      tipos: [
        "sintese",
        "reflexao",
        "aplicacao",
        "interesse",
        "formacao_externa",
        "validacao_externa",
        "encaminhamento",
        "presenca",
        "conclusao",
        "devolutiva",
      ],
      professores: [professorId],
    }),
    anexos: await anexos(db, { tipos: ["reflexao", "aplicacao", "formacao_externa"], professores: [professorId] }),
    ministrantes: await ministrantesVigentes(db),
    inscritos: await inscritos(db),
  };
}

// ------------------------------------------------------------- gravações

function camposValidos(tipo: TipoFormacao, recebidos: unknown): Record<string, string> {
  const r = recebidos && typeof recebidos === "object" && !Array.isArray(recebidos) ? recebidos : {};
  const out: Record<string, string> = {};
  for (const campo of CAMPOS_FORMACAO[tipo]) {
    const bruto = (r as Record<string, unknown>)[campo.nome];
    const v = typeof bruto === "string" ? bruto.trim() : typeof bruto === "number" ? String(bruto) : "";
    if (!v) {
      if (campo.obrigatorio) throw erro("E-VAL", `Preencha o campo "${campo.nome}".`);
      continue;
    }
    if (campo.opcoes && !campo.opcoes.includes(v)) throw erro("E-VAL", `Escolha uma opção em "${campo.nome}".`);
    if (campo.formato === "data" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw erro("E-VAL", `Informe uma data em "${campo.nome}".`);
    if (campo.formato === "numero" && !(Number.isInteger(Number(v)) && Number(v) > 0))
      throw erro("E-VAL", `Informe um número inteiro positivo em "${campo.nome}".`);
    out[campo.nome] = v;
  }
  return out;
}

export interface NovaOferta {
  chaveOperacao: string;
  campos: Record<string, unknown>;
}

/** F-11 · nova oferta no catálogo (primeira versão). */
export async function criarOferta(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: NovaOferta,
): Promise<{ ofertaId: string; versao: number; repetida: boolean }> {
  const origem = atuacaoGestao(sessao);
  const campos = camposValidos("oferta", p?.campos);
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "formacao.oferta.criar", ator, async () => {
      const ofertaId = (
        await tx.query<{ id: string }>(`INSERT INTO formacao_oferta (criada_por) VALUES ($1) RETURNING id`, [ator])
      ).rows[0].id;
      await tx.query(
        `INSERT INTO formacao_registro (tipo, oferta_id, versao, campos, origem, autor_id)
         VALUES ('oferta', $1, 1, $2::jsonb, $3, $4)`,
        [ofertaId, JSON.stringify(campos), origem, ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'formacao.oferta.criar', 'formacao_oferta', $2, NULL, 1, 'A', $3::jsonb)`,
        [ator, ofertaId, JSON.stringify({ origem })],
      );
      return { ofertaId, versao: 1 };
    }),
  );
}

export interface PedidoRegistroFormacao {
  chaveOperacao: string;
  tipo: TipoFormacao;
  ofertaId?: string | null;
  professorId?: string | null;
  versaoEsperada: number;
  campos: Record<string, unknown>;
  /** Direção na síntese (F-10): finalidade declarada (DI-08). */
  finalidade?: string;
}

/** Nova versão de um registro da Formação MIL (todos os tipos). */
export async function registrarFormacao(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoRegistroFormacao,
): Promise<{ versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!ehTipoFormacao(p?.tipo)) throw erro("E-VAL", "Tipo de registro inválido.");
  const tipo = p.tipo;
  if (!Number.isInteger(p.versaoEsperada) || p.versaoEsperada < 0) throw erro("E-VAL", "Versão esperada inválida.");
  const campos = camposValidos(tipo, p.campos);
  const ofertaId = COM_OFERTA.includes(tipo) ? p.ofertaId || null : null;
  if (COM_OFERTA.includes(tipo) && !ofertaId) throw erro("E-VAL", "Informe a oferta.");
  let professorId: string | null = null;
  let origem: RegistroFormacao["origem"];
  if (tipo === "presenca") {
    const sit = typeof p.campos?.["Situação"] === "string" ? String(p.campos["Situação"]) : "";
    if (sit && sit !== "Presente" && !campos["Justificativa"])
      throw erro("E-VAL", "Informe a justificativa da ausência ou da dispensa.");
  }
  let conducao: "ministrante" | "gestao" | null = null;
  if (tipo === "oferta") {
    origem = atuacaoGestao(sessao);
  } else if (DA_CONDUCAO.includes(tipo)) {
    // Ministrante vigente da oferta; presença, conclusão e material também pela gestão.
    garantirSessaoApta(sessao);
    if (tipo !== "material" && !p.professorId) throw erro("E-VAL", "Informe o professor.");
    professorId = tipo === "material" ? null : p.professorId!;
    if (ofertaId && (await ehMinistrante(db, ofertaId, sessao.profissionalId))) {
      origem = "ministrante";
      conducao = "ministrante";
    } else if (tipo !== "devolutiva" && (temCompetencia(sessao, "coordenacao") || temCompetencia(sessao, "direcao"))) {
      origem = atuacaoGestao(sessao);
      conducao = "gestao";
    } else throw erro("E-PERM", NEGADO);
  } else if (DO_PROFESSOR.includes(tipo)) {
    // Só o próprio professor; o identificador vem da sessão, nunca do pedido.
    if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
    if (p.professorId && p.professorId !== sessao.profissionalId) throw erro("E-PERM", NEGADO);
    professorId = sessao.profissionalId;
    origem = "professor";
  } else {
    origem = atuacaoGestao(sessao);
    if (!p.professorId) throw erro("E-VAL", "Informe o professor.");
    professorId = p.professorId;
  }
  const ator = sessao.profissionalId;
  const operacao = `formacao.${tipo}`;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, operacao, ator, async () => {
      if (DA_GESTAO.includes(tipo)) {
        if (tipo === "sintese") await autorizarCategoriaD(tx, sessao, professorId!, p.finalidade);
        else await exigirProfessorNoEscopo(tx, sessao, professorId!);
      }
      if (conducao && professorId) {
        // Ministrante: só participantes da oferta; gestão: professor no escopo.
        if (conducao === "ministrante") {
          if (!(await participantes(tx, ofertaId!)).some((x) => x.id === professorId)) throw erro("E-PERM", NEGADO);
        } else await exigirProfessorNoEscopo(tx, sessao, professorId);
      }
      if (ofertaId) {
        const existe = await tx.query(`SELECT 1 FROM formacao_oferta WHERE id = $1`, [ofertaId]);
        if (!existe.rowCount) throw erro("E-PERM", NEGADO);
      }
      if (tipo === "validacao_externa") {
        const enviada = await tx.query(
          `SELECT 1 FROM formacao_registro WHERE tipo = 'formacao_externa' AND professor_id = $1 LIMIT 1`,
          [professorId],
        );
        if (!enviada.rowCount)
          throw erro("E-VAL", "A validação fica disponível quando o professor envia a formação externa.");
      }
      // Uma gravação por vez em cada registro: a versão esperada decide a disputa.
      await tx.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
        `formacao:${tipo}:${ofertaId ?? "-"}:${professorId ?? "-"}`,
      ]);
      const atual = (
        await tx.query<{ id: string; versao: number }>(
          `SELECT id, versao FROM formacao_registro
            WHERE tipo = $1 AND oferta_id IS NOT DISTINCT FROM $2::uuid AND professor_id IS NOT DISTINCT FROM $3::uuid
            ORDER BY versao DESC LIMIT 1`,
          [tipo, ofertaId, professorId],
        )
      ).rows[0];
      const versaoAtual = atual?.versao ?? 0;
      if (tipo === "oferta" && !atual) throw erro("E-PERM", NEGADO);
      if (versaoAtual !== p.versaoEsperada)
        throw erro("E-VER", "O registro mudou depois da leitura. Confira o histórico de versões.");
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO formacao_registro (tipo, oferta_id, professor_id, versao, campos, origem, autor_id, anterior_id)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8) RETURNING id`,
          [tipo, ofertaId, professorId, versaoAtual + 1, JSON.stringify(campos), origem, ator, atual?.id ?? null],
        )
      ).rows[0].id;
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'formacao_registro', $3, $4, $5, $6, $7::jsonb)`,
        [
          ator,
          operacao,
          id,
          versaoAtual || null,
          versaoAtual + 1,
          tipo === "oferta" ? "A" : "D",
          JSON.stringify({
            tipo,
            origem,
            ...(ofertaId ? { oferta: ofertaId } : {}),
            ...(professorId ? { professor: professorId } : {}),
          }),
        ],
      );
      return { versao: versaoAtual + 1 };
    }),
  );
}

export { CATEGORIA_D };

// ------------------------------------------------------------- F-12 · designação

export interface PedidoMinistrante {
  chaveOperacao: string;
  ofertaId: string;
  /** Profissional com conta ativa; nulo encerra a designação aberta. */
  profissionalId: string | null;
}

/** F-11 · designa (ou encerra) o ministrante da oferta, com histórico. */
export async function designarMinistrante(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoMinistrante,
): Promise<{ profissionalId: string | null; repetida: boolean }> {
  atuacaoGestao(sessao);
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "formacao.ministrante", ator, async () => {
      if (!(await tx.query(`SELECT 1 FROM formacao_oferta WHERE id = $1`, [p.ofertaId])).rowCount)
        throw erro("E-PERM", NEGADO);
      if (p.profissionalId) {
        const ativo = await tx.query(`SELECT 1 FROM conta WHERE profissional_id = $1 AND situacao = 'ativa'`, [
          p.profissionalId,
        ]);
        if (!ativo.rowCount) throw erro("E-VAL", "O ministrante precisa ter conta ativa no Portal.");
      }
      await tx.query(`SELECT pg_advisory_xact_lock(hashtext('formacao_ministrante:' || $1))`, [p.ofertaId]);
      const atual = (
        await tx.query<{ id: string; profissional_id: string }>(
          `SELECT id, profissional_id FROM formacao_ministrante WHERE oferta_id = $1 AND fim IS NULL`,
          [p.ofertaId],
        )
      ).rows[0];
      if (atual?.profissional_id === p.profissionalId) return { profissionalId: p.profissionalId };
      if (atual)
        await tx.query(`UPDATE formacao_ministrante SET fim = now(), encerrado_por = $2 WHERE id = $1`, [atual.id, ator]);
      if (p.profissionalId)
        await tx.query(
          `INSERT INTO formacao_ministrante (oferta_id, profissional_id, designado_por) VALUES ($1, $2, $3)`,
          [p.ofertaId, p.profissionalId, ator],
        );
      await tx.query(
        `SELECT registrar_auditoria($1, 'formacao.ministrante', 'formacao_oferta', $2, NULL, NULL, 'A', $3::jsonb)`,
        [ator, p.ofertaId, JSON.stringify({ ministrante: p.profissionalId, anterior: atual?.profissional_id ?? null })],
      );
      return { profissionalId: p.profissionalId };
    }),
  );
}

// ------------------------------------------------------------- ESC-49 · anexos

const MIMES = ["application/pdf", "image/png", "image/jpeg", "text/plain"] as const;
const LIMITE = 2 * 1024 * 1024;

/** Assinatura do conteúdo conferida com o tipo declarado (não confia só na extensão). */
function conteudoConfere(mime: string, b: Buffer): boolean {
  if (mime === "application/pdf") return b.subarray(0, 5).toString("latin1") === "%PDF-";
  if (mime === "image/png") return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (mime === "text/plain") return !b.includes(0) && Buffer.from(b.toString("utf8"), "utf8").equals(b);
  return false;
}

export interface NovoAnexo {
  chaveOperacao: string;
  tipo: TipoFormacao;
  ofertaId?: string | null;
  /** Gestão ou ministrante anexando ao registro de outro (não usado hoje). */
  professorId?: string | null;
  nome: string;
  mime: string;
  /** Conteúdo em base64. */
  conteudo: string;
}

/**
 * Anexa um arquivo à versão vigente do registro. Quem pode: quem grava o
 * registro (reflexão, aplicação e formação externa: o próprio professor;
 * material: ministrante vigente ou gestão).
 */
export async function enviarAnexo(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: NovoAnexo,
): Promise<{ id: string; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!COM_ANEXO.includes(p?.tipo)) throw erro("E-VAL", "Este registro não aceita anexo.");
  if (!MIMES.includes(p.mime as (typeof MIMES)[number])) throw erro("E-VAL", "Use PDF, PNG, JPG ou TXT de até 2 MB.");
  const nome = String(p.nome ?? "").trim().slice(0, 200);
  if (!nome) throw erro("E-VAL", "Informe o nome do arquivo.");
  const b = Buffer.from(String(p.conteudo ?? ""), "base64");
  if (!b.length || b.length > LIMITE) throw erro("E-VAL", "Use PDF, PNG, JPG ou TXT de até 2 MB.");
  if (!conteudoConfere(p.mime, b)) throw erro("E-VAL", "O conteúdo do arquivo não corresponde ao tipo informado.");
  const ofertaId = p.tipo === "formacao_externa" ? null : p.ofertaId || null;
  if (p.tipo !== "formacao_externa" && !ofertaId) throw erro("E-VAL", "Informe a oferta.");
  let professorId: string | null = null;
  if (p.tipo === "material") {
    const pode =
      (await ehMinistrante(db, ofertaId!, sessao.profissionalId)) ||
      temCompetencia(sessao, "coordenacao") ||
      temCompetencia(sessao, "direcao");
    if (!pode) throw erro("E-PERM", NEGADO);
  } else {
    if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
    professorId = sessao.profissionalId;
  }
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "formacao.anexo", ator, async () => {
      const registro = (
        await tx.query<{ id: string }>(
          `SELECT id FROM formacao_registro
            WHERE tipo = $1 AND oferta_id IS NOT DISTINCT FROM $2::uuid AND professor_id IS NOT DISTINCT FROM $3::uuid
            ORDER BY versao DESC LIMIT 1`,
          [p.tipo, ofertaId, professorId],
        )
      ).rows[0];
      if (!registro) throw erro("E-VAL", "Grave o registro antes de anexar o arquivo.");
      const sha = createHash("sha256").update(b).digest("hex");
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO formacao_anexo (registro_id, nome, mime, tamanho, sha256, conteudo, autor_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          [registro.id, nome, p.mime, b.length, sha, b, ator],
        )
      ).rows[0].id;
      await tx.query(
        `SELECT registrar_auditoria($1, 'formacao.anexo', 'formacao_anexo', $2, NULL, 1, $3, $4::jsonb)`,
        [ator, id, p.tipo === "material" ? "A" : "D", JSON.stringify({ tipo: p.tipo, registro: registro.id, tamanho: b.length })],
      );
      return { id };
    }),
  );
}

/** Download do anexo, com a mesma permissão de leitura do registro. */
export async function baixarAnexo(
  db: pg.Pool,
  sessao: SessaoPortal,
  anexoId: string,
  finalidade?: string,
): Promise<{ nome: string; mime: string; conteudo: Buffer }> {
  garantirSessaoApta(sessao);
  const a = (
    await db.query<{ nome: string; mime: string; conteudo: Buffer; tipo: TipoFormacao; oferta_id: string | null; professor_id: string | null }>(
      `SELECT a.nome, a.mime, a.conteudo, r.tipo, r.oferta_id, r.professor_id
         FROM formacao_anexo a JOIN formacao_registro r ON r.id = a.registro_id WHERE a.id = $1`,
      [anexoId],
    )
  ).rows[0];
  if (!a) throw erro("E-PERM", NEGADO);
  const proprio = !!a.professor_id && a.professor_id === sessao.profissionalId;
  const gestao = temCompetencia(sessao, "coordenacao") || temCompetencia(sessao, "direcao");
  if (a.tipo === "material") {
    if (!temCompetencia(sessao, "professor") && !gestao && !(await ehMinistrante(db, a.oferta_id!, sessao.profissionalId)))
      throw erro("E-PERM", NEGADO);
  } else if (!proprio) {
    const ministrante =
      a.tipo !== "formacao_externa" &&
      !!a.oferta_id &&
      (await ehMinistrante(db, a.oferta_id, sessao.profissionalId)) &&
      (await participantes(db, a.oferta_id)).some((x) => x.id === a.professor_id);
    if (!ministrante) {
      if (!gestao) throw erro("E-PERM", NEGADO);
      if (a.tipo === "formacao_externa") await exigirProfessorNoEscopo(db, sessao, a.professor_id!);
      else await autorizarCategoriaD(db, sessao, a.professor_id!, finalidade);
    }
  }
  return { nome: a.nome, mime: a.mime, conteudo: a.conteudo };
}
