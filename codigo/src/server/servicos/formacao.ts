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
 * conta presença ou conclusão. Anexos não entram (VJ-15; ESC-49 POS-V1).
 */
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
  | "sintese";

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
};

const DO_PROFESSOR: readonly TipoFormacao[] = ["interesse", "reflexao", "aplicacao", "formacao_externa"];
const DA_GESTAO: readonly TipoFormacao[] = ["validacao_externa", "encaminhamento", "sintese"];
/** Categoria D individual (DI-08): reflexões, aplicação e síntese. */
const CATEGORIA_D: readonly TipoFormacao[] = ["reflexao", "aplicacao", "sintese"];
const COM_OFERTA: readonly TipoFormacao[] = ["oferta", "interesse", "reflexao", "aplicacao", "encaminhamento"];

export const ehTipoFormacao = (v: unknown): v is TipoFormacao =>
  typeof v === "string" && Object.hasOwn(CAMPOS_FORMACAO, v);

export interface RegistroFormacao {
  tipo: TipoFormacao;
  ofertaId: string | null;
  professorId: string | null;
  versao: number;
  campos: Record<string, string>;
  origem: "professor" | "coordenacao" | "direcao";
  autorNome: string;
  registradoEm: string;
}

const CAMPOS_SQL = `r.tipo, r.oferta_id AS "ofertaId", r.professor_id AS "professorId", r.versao, r.campos,
  r.origem, p.nome_exibicao AS "autorNome", ${ISO("r.registrado_em")} AS "registradoEm"`;

async function registros(
  db: Executor,
  filtro: { tipos: readonly TipoFormacao[]; professores?: string[] | null },
): Promise<RegistroFormacao[]> {
  return (
    await db.query<RegistroFormacao>(
      `SELECT ${CAMPOS_SQL}
         FROM formacao_registro r JOIN profissional p ON p.id = r.autor_id
        WHERE r.tipo = ANY($1::text[])
          AND ($2::uuid[] IS NULL OR r.professor_id = ANY($2::uuid[]))
        ORDER BY r.tipo, r.oferta_id NULLS FIRST, r.professor_id NULLS FIRST, r.versao DESC`,
      [filtro.tipos, filtro.professores ?? null],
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
                     AND cc.inicio <= current_date AND (cc.fim IS NULL OR cc.fim >= current_date)
                   WHERE ct.profissional_id = p.id)
             OR EXISTS (
                  SELECT 1 FROM periodo_titularidade pt
                   WHERE pt.profissional_id = p.id AND pt.tipo IN ('titular', 'substituicao')
                     AND pt.inicio <= current_date AND (pt.fim IS NULL OR pt.fim >= current_date))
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
            AND pt.inicio <= current_date AND (pt.fim IS NULL OR pt.fim >= current_date)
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

/** F-01 a F-09 · catálogo e registros do próprio professor. */
export async function lerFormacaoProfessor(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
): Promise<{ ofertas: OfertaFormacao[]; registros: RegistroFormacao[] }> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  return {
    ofertas: await ofertas(db),
    registros: await registros(db, {
      tipos: [...DO_PROFESSOR, "validacao_externa", "encaminhamento"],
      professores: [sessao.profissionalId],
    }),
  };
}

/** F-11 · gestão: catálogo, professores acompanhados, encaminhamentos e formações externas. */
export async function lerGestaoFormacao(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
): Promise<{ ofertas: OfertaFormacao[]; professores: ProfessorFormacao[]; registros: RegistroFormacao[] }> {
  atuacaoGestao(sessao);
  const professores = await professoresNoEscopo(db, sessao);
  return {
    ofertas: await ofertas(db),
    professores,
    registros: await registros(db, {
      tipos: ["formacao_externa", "validacao_externa", "encaminhamento"],
      professores: professores.map((p) => p.id),
    }),
  };
}

/** F-10 · síntese e evidências de um professor (categoria D). */
export async function lerDesenvolvimentoProfessor(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
  professorId: string,
  finalidade?: string,
): Promise<{ professor: ProfessorFormacao; ofertas: OfertaFormacao[]; registros: RegistroFormacao[] }> {
  atuacaoGestao(sessao);
  await autorizarCategoriaD(db, sessao, professorId, finalidade);
  const professor = (await professoresNoEscopo(db, sessao)).find((p) => p.id === professorId)!;
  return {
    professor,
    ofertas: await ofertas(db),
    registros: await registros(db, {
      tipos: ["sintese", "reflexao", "aplicacao", "interesse", "formacao_externa", "validacao_externa", "encaminhamento"],
      professores: [professorId],
    }),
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
    if (campo.formato === "numero" && !(Number(v) > 0)) throw erro("E-VAL", "Informe uma carga horária positiva.");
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
  if (tipo === "oferta") {
    origem = atuacaoGestao(sessao);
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
