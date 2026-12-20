/**
 * G-03 · Carga inicial controlada a partir do Emusys (somente leitura).
 *
 * Duas etapas, ambas decididas pela Direção e executadas pela gestão técnica
 * (E8 v1.6, G-03; INT_EMUSYS_RESPOSTA_OFICIAL, carga inicial):
 *
 * 1. **Planilha do mapeamento** (`levantarPlanilha`): uma linha por disciplina
 *    e tipo das matrículas ativas, com o nome da disciplina (o `nome` da
 *    disciplina na própria matrícula; sem ele, o `curso_nome` das aulas), a
 *    quantidade de matrículas e os professores da disciplina. Sem
 *    dados de alunos. A coluna `modalidade` fica em branco: quem preenche é a
 *    Direção (IM1, IM2, IM3, regular ou não contemplada; D-PD-25, adendo de
 *    03/12/2026). `modalidade_sugerida` só aponta a etapa IM explícita no nome
 *    do Emusys, para conferência; nunca vale sozinha.
 * 2. **Carga** (`executarCarga`): classifica **cada matrícula** ativa
 *    (`classificarMatricula`): etapa IM explícita → KIDS; disciplina regular
 *    → Base Musical (5–6 anos) ou Formação Musical 7+ (7 anos ou mais), pela
 *    idade na data de referência (data da carga, relógio do banco). Para cada
 *    matrícula classificada, cria (se ainda não existir) o Profissional do
 *    professor da disciplina, a Pessoa do aluno, os vínculos de integração
 *    (EN-34), a Jornada, a vigência curricular "classificação inicial" e o
 *    período de titularidade proposto pelo professor da disciplina no
 *    contrato vigente, registrado como "carga inicial conferida" na
 *    auditoria. Matrícula sem classificação possível (sem idade, menos de 5
 *    anos em disciplina regular, disciplina não contemplada) não cria nada e
 *    vira sinal para a Coordenação (C-10), sem atribuição arbitrária.
 *    Idempotente: rodar de novo só cria o que falta. Nada muda Jornada nem
 *    titularidade já registradas.
 *
 * Dados gravados: nome do aluno e do professor e ids do Emusys. A data de
 * nascimento é usada só em memória. Nada de contato, documento, responsável
 * ou dado financeiro (minimização na fonte).
 */
import type pg from "pg";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import { conferirDecisor, type PedidoLF01B } from "../contas.ts";
import {
  classificarMatricula,
  ehModalidade,
  MODALIDADES,
  type Modalidade,
} from "../../../domain/classificacao-curricular.ts";
import type { ConectorEmusys } from "./cliente.ts";
import { registrarDivergencia } from "./persistencia.ts";
import type { MatriculaMinimizada } from "./tipos.ts";

export interface LinhaPlanilha {
  disciplinaId: string;
  tipo: string | null;
  nome: string | null;
  matriculasAtivas: number;
  professores: string[];
  /** Etapa IM explícita no nome do Emusys; só sugestão para conferência. */
  modalidadeSugerida: Modalidade | null;
}

/** Etapa IM explícita no nome ("IM 2 - ...", "Iniciação Musical 1"). */
export function modalidadeExplicita(nome: string | null): Modalidade | null {
  const m = /^\s*(?:IM|Inicia[çc][ãa]o\s+Musical)\s*([123])\b/i.exec(nome ?? "");
  return m ? (`im${m[1]}` as Modalidade) : null;
}

/** Máximo de consultas de aulas para achar os nomes (limite do fornecedor). */
export const CONSULTAS_NOME_MAXIMO = 120;

const chaveDisciplina = (id: string, tipo: string | null) => `${id}|${tipo ?? ""}`;

function ativas(ms: MatriculaMinimizada[]) {
  return ms.filter((m) => m.status === "ativa");
}

/**
 * Levanta a planilha do mapeamento. O nome da disciplina vem da matrícula
 * (`contrato_atual.disciplinas[].nome`, documentação 1.8.3); só as disciplinas
 * sem nome ali consultam aulas, e `desde` (AAAA-MM-DD) limita essa consulta.
 */
export async function levantarPlanilha(
  conector: ConectorEmusys,
  op: { desde: string; consultasMaximo?: number },
): Promise<LinhaPlanilha[]> {
  const matriculas = ativas(await conector.listarMatriculas());
  const nomesProf = new Map(
    (await conector.listarProfessores()).map((p) => [p.idProfessor, p.nome]),
  );
  const linhas = new Map<
    string,
    LinhaPlanilha & { profs: Set<string>; amostras: string[] }
  >();
  const nomes = new Map<string, string>();
  for (const m of matriculas)
    for (const d of m.disciplinas) {
      if (d.nome && !nomes.has(d.disciplinaId)) nomes.set(d.disciplinaId, d.nome);
      const k = chaveDisciplina(d.disciplinaId, d.tipo);
      let l = linhas.get(k);
      if (!l) {
        l = {
          disciplinaId: d.disciplinaId,
          tipo: d.tipo,
          nome: null,
          matriculasAtivas: 0,
          professores: [],
          modalidadeSugerida: null,
          profs: new Set(),
          amostras: [],
        };
        linhas.set(k, l);
      }
      l.matriculasAtivas++;
      if (d.idProfessorIndicio)
        l.profs.add(
          nomesProf.get(d.idProfessorIndicio) ??
            `Professor(a) ${d.idProfessorIndicio}`,
        );
      if (l.amostras.length < 3 && !l.amostras.includes(m.idPessoa))
        l.amostras.push(m.idPessoa);
    }

  // Sem nome na matrícula: `curso_nome` nas aulas de um aluno da disciplina.
  let consultas = op.consultasMaximo ?? CONSULTAS_NOME_MAXIMO;
  for (const l of linhas.values()) {
    for (const pessoaId of l.amostras) {
      if (nomes.has(l.disciplinaId) || consultas <= 0) break;
      consultas--;
      const aulas = await conector.listarAulas({ pessoaId, desde: op.desde });
      for (const a of aulas)
        if (a.disciplinaId && a.disciplinaNome && !nomes.has(a.disciplinaId))
          nomes.set(a.disciplinaId, a.disciplinaNome);
    }
  }
  return [...linhas.values()]
    .map(({ profs, amostras: _a, ...l }) => {
      const nome = nomes.get(l.disciplinaId) ?? null;
      return {
        ...l,
        nome,
        professores: [...profs].sort(),
        modalidadeSugerida: modalidadeExplicita(nome),
      };
    })
    .sort(
      (a, b) =>
        Number(a.disciplinaId) - Number(b.disciplinaId) ||
        (a.tipo ?? "").localeCompare(b.tipo ?? ""),
    );
}

const campoCsv = (v: unknown) => {
  const t = v === null || v === undefined ? "" : String(v);
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

export const CABECALHO_PLANILHA = [
  "disciplina_id",
  "tipo",
  "nome",
  "matriculas_ativas",
  "professores",
  "modalidade_sugerida",
  "modalidade",
] as const;

/** CSV com `;` (Excel em português), para a Direção preencher. */
export function planilhaCsv(linhas: LinhaPlanilha[]): string {
  const corpo = linhas.map((l) =>
    [
      l.disciplinaId,
      l.tipo,
      l.nome,
      l.matriculasAtivas,
      l.professores.join(", "),
      l.modalidadeSugerida ?? "",
      "",
    ]
      .map(campoCsv)
      .join(";"),
  );
  return [CABECALHO_PLANILHA.join(";"), ...corpo].join("\r\n") + "\r\n";
}

export interface LinhaMapeamento {
  disciplinaId: string;
  tipo: string | null;
  modalidade: Modalidade;
}

/** Aceita o código ou o rótulo usual ("IM1", "Regular", "Não contemplada"). */
export function lerModalidade(v: string): Modalidade | null {
  const t = v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const c = t.replace(/^im_?([123])$/, "im$1").replace(/^regular_.*$/, "regular");
  return ehModalidade(c) ? c : null;
}

function lerCampos(linha: string, sep: string): string[] {
  const out: string[] = [];
  let atual = "";
  let aspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      if (c === '"' && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else if (c === '"') aspas = false;
      else atual += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) {
      out.push(atual);
      atual = "";
    } else atual += c;
  }
  out.push(atual);
  return out.map((x) => x.trim());
}

/**
 * Lê a planilha preenchida pela Direção (separador `;` ou `,`). Só as linhas
 * com `modalidade` preenchida viram mapeamento; as demais ficam sem
 * mapeamento. `modalidade_sugerida` é ignorada.
 */
export function lerPlanilhaPreenchida(texto: string): LinhaMapeamento[] {
  const linhas = texto
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim());
  if (!linhas.length) throw erro("E-VAL", "Planilha vazia.");
  const sep = linhas[0].includes(";") ? ";" : ",";
  const cab = lerCampos(linhas[0], sep).map((c) => c.toLowerCase());
  const col = (n: string) => {
    const i = cab.indexOf(n);
    if (i < 0) throw erro("E-VAL", `Coluna ${n} ausente na planilha.`);
    return i;
  };
  const [iD, iT, iM] = [col("disciplina_id"), col("tipo"), col("modalidade")];
  const out: LinhaMapeamento[] = [];
  for (const l of linhas.slice(1)) {
    const c = lerCampos(l, sep);
    const texto = c[iM] ?? "";
    if (!texto) continue;
    if (!/^\d+$/.test(c[iD] ?? ""))
      throw erro("E-VAL", `Disciplina inválida na planilha: ${c[iD] ?? ""}.`);
    const modalidade = lerModalidade(texto);
    if (!modalidade)
      throw erro(
        "E-VAL",
        `Modalidade inválida na disciplina ${c[iD]}: ${texto}. Use: ${MODALIDADES.join(", ")}.`,
      );
    out.push({ disciplinaId: c[iD], tipo: c[iT] || null, modalidade });
  }
  return out;
}

export interface ResultadoCarga {
  repetida: boolean;
  matriculasAtivas: number;
  profissionaisCriados: number;
  pessoasCriadas: number;
  jornadasCriadas: number;
  titularesRegistrados: number;
  jornadasSemProfessor: number;
  disciplinasSemMapeamento: number;
  /** Matrículas não classificadas, sinalizadas para análise (D-PD-25). */
  classificacoesPendentes: number;
  /** Matrículas classificadas pela etapa IM com alerta de idade. */
  alertasClassificacao: number;
  /** Data de referência da idade (AAAA-MM-DD, relógio do banco). */
  dataReferencia: string;
}

const OPERACAO = "emusys.carga-inicial";

/**
 * Executa a carga inicial. `nomesDisciplina` (da planilha) dá a descrição da
 * Jornada; sem ele, a descrição é "Disciplina <id>".
 */
export async function executarCarga(
  db: pg.Pool,
  p: PedidoLF01B,
  conector: ConectorEmusys,
  op: { nomesDisciplina?: Record<string, string> } = {},
): Promise<ResultadoCarga> {
  if (!p?.chaveOperacao?.trim()) throw erro("E-VAL", "Chave de operação ausente.");
  if (!p.decididoPor) throw erro("E-VAL", "Informe quem decidiu o pedido.");
  // Leitura do Emusys antes da transação (somente leitura, minimizada).
  const matriculas = ativas(await conector.listarMatriculas());
  const nomesProf = new Map(
    (await conector.listarProfessores()).map((x) => [x.idProfessor, x.nome]),
  );
  const nomes = op.nomesDisciplina ?? {};

  return transacao(db, async (tx) => {
    const anterior = await tx.query<{
      operacao: string;
      ator_id: string;
      resultado: ResultadoCarga;
    }>(`SELECT operacao, ator_id, resultado FROM chave_operacao WHERE chave = $1`, [
      p.chaveOperacao,
    ]);
    if (anterior.rowCount) {
      const a = anterior.rows[0];
      if (a.operacao !== OPERACAO || a.ator_id !== p.decididoPor)
        throw erro("E-DUP", "Chave de operação já usada em outra operação.");
      return { ...a.resultado, repetida: true };
    }
    await conferirDecisor(tx, p.decididoPor, false);
    // Uma carga por vez.
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext('emusys-carga-inicial'))`);

    const mapa = await mapeamentosVigentes(tx);
    const dataReferencia = (
      await tx.query<{ d: string }>(`SELECT larmonia_hoje()::text AS d`)
    ).rows[0].d;
    const r: ResultadoCarga = {
      repetida: false,
      matriculasAtivas: matriculas.length,
      profissionaisCriados: 0,
      pessoasCriadas: 0,
      jornadasCriadas: 0,
      titularesRegistrados: 0,
      jornadasSemProfessor: 0,
      disciplinasSemMapeamento: 0,
      classificacoesPendentes: 0,
      alertasClassificacao: 0,
      dataReferencia,
    };
    const { semMapa } = await criarFaltantes(
      tx,
      { matriculas, nomesProf, nomes, mapa, dataReferencia, decididoPor: p.decididoPor },
      r,
    );
    r.disciplinasSemMapeamento = semMapa.size;

    await tx.query(
      `SELECT registrar_auditoria($1, $2, 'carga_inicial', $3, NULL, 1, 'A', $4)`,
      [
        p.decididoPor,
        OPERACAO,
        p.chaveOperacao,
        JSON.stringify({
          executor: "gestao-tecnica",
          origem: "carga inicial conferida",
          ...(p.referencia ? { pedido: p.referencia } : {}),
          contagens: { ...r, repetida: undefined },
        }),
      ],
    );
    await tx.query(
      `INSERT INTO chave_operacao (chave, operacao, ator_id, resultado) VALUES ($1, $2, $3, $4)`,
      [p.chaveOperacao, OPERACAO, p.decididoPor, JSON.stringify(r)],
    );
    return r;
  });
}

/** Modalidade vigente por disciplina e tipo. Mapeamentos antigos, de núcleo
 * fixo por disciplina (anteriores ao adendo D-PD-25), não classificam. */
async function mapeamentosVigentes(tx: Executor) {
  const m = await tx.query<{
    disciplina_id: string;
    tipo: string | null;
    modalidade: Modalidade;
  }>(
    `SELECT disciplina_id, tipo, modalidade FROM mapeamento_disciplina
      WHERE modalidade IS NOT NULL
        AND inicio <= larmonia_hoje() AND (fim IS NULL OR fim >= larmonia_hoje())`,
  );
  return new Map(
    m.rows.map((x) => [chaveDisciplina(x.disciplina_id, x.tipo), x.modalidade]),
  );
}

export interface JornadaExistente {
  jornadaId: string;
  m: MatriculaMinimizada;
  d: MatriculaMinimizada["disciplinas"][number];
}

export interface EntradaCriacao {
  matriculas: MatriculaMinimizada[];
  nomesProf: Map<string, string | null>;
  /** Descrição da Jornada por disciplina; sem ela, "Disciplina <id>". */
  nomes: Record<string, string>;
  mapa: Map<string, Modalidade>;
  dataReferencia: string;
  /** Direção que responde pelo registro (vigência e titular proposto). */
  decididoPor: string;
}

export type ContagemCriacao = Pick<
  ResultadoCarga,
  | "profissionaisCriados"
  | "pessoasCriadas"
  | "jornadasCriadas"
  | "titularesRegistrados"
  | "jornadasSemProfessor"
  | "classificacoesPendentes"
  | "alertasClassificacao"
>;

/**
 * Cria o que falta (Profissional, Pessoa, vínculos, Jornada, vigência inicial
 * e titular proposto) com as regras da carga inicial. Compartilhada pela
 * carga manual (G-03) e pela sincronização automática (BC-D-02). Idempotente;
 * não altera Jornada existente (devolvida em `existentes`). Disciplina sem
 * mapeamento vai em `semMapa` (chave `disciplina|tipo`).
 */
export async function criarFaltantes(
  tx: Executor,
  e: EntradaCriacao,
  r: ContagemCriacao,
) {
  const semMapa = new Set<string>();
  const existentes: JornadaExistente[] = [];
  const profissionais = new Map<string, string>();
  const pessoas = new Map<string, string>();

  const profissional = async (idExterno: string) => {
    const memo = profissionais.get(idExterno);
    if (memo) return memo;
    const idp = await garantirProfissional(tx, idExterno, e.nomesProf.get(idExterno), r);
    profissionais.set(idExterno, idp);
    return idp;
  };

  const pessoa = async (m: MatriculaMinimizada) => {
    const memo = pessoas.get(m.idPessoa);
    if (memo) return memo;
    const v = await tx.query<{ pessoa_id: string }>(
      `SELECT pessoa_id FROM vinculo_integracao WHERE tipo = 'pessoa' AND id_externo = $1`,
      [m.idPessoa],
    );
    let idp = v.rows[0]?.pessoa_id;
    if (!idp) {
      idp = (
        await tx.query<{ id: string }>(
          `INSERT INTO pessoa (nome) VALUES ($1) RETURNING id`,
          [m.nomeAluno?.trim() || `Aluno(a) Emusys ${m.idPessoa}`],
        )
      ).rows[0].id;
      await tx.query(
        `INSERT INTO vinculo_integracao (tipo, id_externo, pessoa_id) VALUES ('pessoa', $1, $2)`,
        [m.idPessoa, idp],
      );
      r.pessoasCriadas++;
    }
    pessoas.set(m.idPessoa, idp);
    return idp;
  };

  for (const m of e.matriculas)
    for (const d of m.disciplinas) {
      const modalidade =
        e.mapa.get(chaveDisciplina(d.disciplinaId, d.tipo)) ??
        e.mapa.get(chaveDisciplina(d.disciplinaId, null));
      if (!modalidade) {
        semMapa.add(chaveDisciplina(d.disciplinaId, d.tipo));
        continue;
      }
      // Jornada já existente: a classificação vigente é do Portal; nada muda.
      const existente = await tx.query<{ id: string }>(
        `SELECT j.id FROM jornada j
           JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
          WHERE v.id_externo = $1 AND j.disciplina_emusys_id = $2`,
        [m.idPessoa, d.disciplinaId],
      );
      if (existente.rowCount) {
        existentes.push({ jornadaId: existente.rows[0].id, m, d });
        continue;
      }
      const c = classificarMatricula({
        modalidade,
        nascimento: m.nascimento,
        referencia: e.dataReferencia,
      });
      if (!c.classificada) {
        r.classificacoesPendentes++;
        await registrarDivergencia(tx, {
          tipo: "classificacao_curricular_pendente",
          idPessoa: m.idPessoa,
          disciplinaId: d.disciplinaId,
          motivo: c.motivo,
        });
        continue;
      }
      const pessoaId = await pessoa(m);
      const j = await tx.query<{ id: string }>(
        `INSERT INTO jornada (pessoa_id, nucleo_id, descricao, etapa, disciplina_emusys_id)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [
          pessoaId,
          c.nucleoId,
          e.nomes[d.disciplinaId]?.trim() || `Disciplina ${d.disciplinaId}`,
          c.etapa,
          d.disciplinaId,
        ],
      );
      r.jornadasCriadas++;
      await tx.query(
        `INSERT INTO vigencia_curricular (jornada_id, tipo, nucleo_id, etapa, data_referencia,
           decidido_por, decidido_em, inicio, aplicada_em)
         VALUES ($1, 'classificacao_inicial', $2, $3, $4::date, $5, $4::date, $4::date, now())`,
        [j.rows[0].id, c.nucleoId, c.etapa, e.dataReferencia, e.decididoPor],
      );
      for (const alerta of c.alertas) {
        r.alertasClassificacao++;
        await registrarDivergencia(tx, {
          tipo: "classificacao_curricular_alerta",
          idPessoa: m.idPessoa,
          disciplinaId: d.disciplinaId,
          jornadaId: j.rows[0].id,
          alerta,
        });
      }
      if (!d.idProfessorIndicio) {
        r.jornadasSemProfessor++;
        continue;
      }
      await tx.query(
        `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, registrado_por)
         VALUES ($1, $2, 'titular', larmonia_hoje(), $3)`,
        [j.rows[0].id, await profissional(d.idProfessorIndicio), e.decididoPor],
      );
      r.titularesRegistrados++;
    }
  return { semMapa, existentes };
}

export { chaveDisciplina, mapeamentosVigentes };

/** Profissional ligado ao professor do Emusys; cria (com o vínculo EN-34) se faltar. */
export async function garantirProfissional(
  tx: Executor,
  idExterno: string,
  nome: string | null | undefined,
  r?: Pick<ContagemCriacao, "profissionaisCriados">,
): Promise<string> {
  const v = await tx.query<{ profissional_id: string }>(
    `SELECT profissional_id FROM vinculo_integracao WHERE tipo = 'profissional' AND id_externo = $1`,
    [idExterno],
  );
  if (v.rows[0]) return v.rows[0].profissional_id;
  const idp = (
    await tx.query<{ id: string }>(
      `INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`,
      [nome?.trim() || `Professor(a) Emusys ${idExterno}`],
    )
  ).rows[0].id;
  await tx.query(
    `INSERT INTO vinculo_integracao (tipo, id_externo, profissional_id) VALUES ('profissional', $1, $2)`,
    [idExterno, idp],
  );
  if (r) r.profissionaisCriados++;
  return idp;
}
