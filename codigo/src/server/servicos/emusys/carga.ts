/**
 * G-03 · Carga inicial controlada a partir do Emusys (somente leitura).
 *
 * Duas etapas, ambas decididas pela Direção e executadas pela gestão técnica
 * (E8 v1.6, G-03; INT_EMUSYS_RESPOSTA_OFICIAL, carga inicial):
 *
 * 1. **Planilha do mapeamento** (`levantarPlanilha`): uma linha por disciplina
 *    e tipo das matrículas ativas, com o nome da disciplina (`curso_nome` das
 *    aulas), a quantidade de matrículas e os professores da disciplina. Sem
 *    dados de alunos. As colunas `nucleo` e `etapa` ficam em branco: quem
 *    preenche é a Direção. O núcleo nunca é deduzido do nome ou da idade.
 * 2. **Carga** (`executarCarga`): para cada matrícula ativa cuja disciplina
 *    tenha mapeamento vigente, cria (se ainda não existir) o Profissional do
 *    professor da disciplina, a Pessoa do aluno, os vínculos de integração
 *    (EN-34), a Jornada no núcleo e etapa mapeados e o período de titularidade
 *    proposto pelo professor da disciplina no contrato vigente, registrado
 *    como "carga inicial conferida" na auditoria. Idempotente: rodar de novo
 *    só cria o que falta. Nada muda titularidade já registrada.
 *
 * Dados gravados: nome do aluno e do professor e ids do Emusys. Nada de
 * contato, documento, responsável ou dado financeiro (minimização na fonte).
 */
import type pg from "pg";
import { transacao, type Executor } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import { conferirDecisor, type PedidoLF01B } from "../contas.ts";
import type { ConectorEmusys } from "./cliente.ts";
import type { MatriculaMinimizada } from "./tipos.ts";

export interface LinhaPlanilha {
  disciplinaId: string;
  tipo: string | null;
  nome: string | null;
  matriculasAtivas: number;
  professores: string[];
}

/** Máximo de consultas de aulas para achar os nomes (limite do fornecedor). */
export const CONSULTAS_NOME_MAXIMO = 120;

const chaveDisciplina = (id: string, tipo: string | null) => `${id}|${tipo ?? ""}`;

function ativas(ms: MatriculaMinimizada[]) {
  return ms.filter((m) => m.status === "ativa");
}

/**
 * Levanta a planilha do mapeamento. `desde` (AAAA-MM-DD) limita a consulta
 * de aulas usada só para achar o nome da disciplina.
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
  for (const m of matriculas)
    for (const d of m.disciplinas) {
      const k = chaveDisciplina(d.disciplinaId, d.tipo);
      let l = linhas.get(k);
      if (!l) {
        l = {
          disciplinaId: d.disciplinaId,
          tipo: d.tipo,
          nome: null,
          matriculasAtivas: 0,
          professores: [],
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

  // Nome da disciplina: `curso_nome` nas aulas de um aluno da disciplina.
  const nomes = new Map<string, string>();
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
    .map(({ profs, amostras: _a, ...l }) => ({
      ...l,
      nome: nomes.get(l.disciplinaId) ?? null,
      professores: [...profs].sort(),
    }))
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
  "nucleo",
  "etapa",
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
      "",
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
  nucleoId: string;
  etapa: string | null;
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
 * com `nucleo` preenchido viram mapeamento; as demais ficam sem mapeamento.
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
  const [iD, iT, iN, iE] = [
    col("disciplina_id"),
    col("tipo"),
    col("nucleo"),
    col("etapa"),
  ];
  const out: LinhaMapeamento[] = [];
  for (const l of linhas.slice(1)) {
    const c = lerCampos(l, sep);
    const nucleo = c[iN] ?? "";
    if (!nucleo) continue;
    if (!/^\d+$/.test(c[iD] ?? ""))
      throw erro("E-VAL", `Disciplina inválida na planilha: ${c[iD] ?? ""}.`);
    out.push({
      disciplinaId: c[iD],
      tipo: c[iT] || null,
      nucleoId: nucleo,
      etapa: c[iE] || null,
    });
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
    const r: ResultadoCarga = {
      repetida: false,
      matriculasAtivas: matriculas.length,
      profissionaisCriados: 0,
      pessoasCriadas: 0,
      jornadasCriadas: 0,
      titularesRegistrados: 0,
      jornadasSemProfessor: 0,
      disciplinasSemMapeamento: 0,
    };
    const semMapa = new Set<string>();
    const profissionais = new Map<string, string>();
    const pessoas = new Map<string, string>();

    const profissional = async (idExterno: string) => {
      const memo = profissionais.get(idExterno);
      if (memo) return memo;
      const v = await tx.query<{ profissional_id: string }>(
        `SELECT profissional_id FROM vinculo_integracao WHERE tipo = 'profissional' AND id_externo = $1`,
        [idExterno],
      );
      let idp = v.rows[0]?.profissional_id;
      if (!idp) {
        idp = (
          await tx.query<{ id: string }>(
            `INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`,
            [nomesProf.get(idExterno)?.trim() || `Professor(a) Emusys ${idExterno}`],
          )
        ).rows[0].id;
        await tx.query(
          `INSERT INTO vinculo_integracao (tipo, id_externo, profissional_id) VALUES ('profissional', $1, $2)`,
          [idExterno, idp],
        );
        r.profissionaisCriados++;
      }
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

    for (const m of matriculas)
      for (const d of m.disciplinas) {
        const alvo =
          mapa.get(chaveDisciplina(d.disciplinaId, d.tipo)) ??
          mapa.get(chaveDisciplina(d.disciplinaId, null));
        if (!alvo) {
          semMapa.add(chaveDisciplina(d.disciplinaId, d.tipo));
          continue;
        }
        const pessoaId = await pessoa(m);
        const ja = await tx.query(
          `SELECT 1 FROM jornada WHERE pessoa_id = $1 AND disciplina_emusys_id = $2`,
          [pessoaId, d.disciplinaId],
        );
        if (ja.rowCount) continue;
        const j = await tx.query<{ id: string }>(
          `INSERT INTO jornada (pessoa_id, nucleo_id, descricao, etapa, disciplina_emusys_id)
           VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [
            pessoaId,
            alvo.nucleoId,
            nomes[d.disciplinaId]?.trim() || `Disciplina ${d.disciplinaId}`,
            alvo.etapa,
            d.disciplinaId,
          ],
        );
        r.jornadasCriadas++;
        if (!d.idProfessorIndicio) {
          r.jornadasSemProfessor++;
          continue;
        }
        await tx.query(
          `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, registrado_por)
           VALUES ($1, $2, 'titular', current_date, $3)`,
          [j.rows[0].id, await profissional(d.idProfessorIndicio), p.decididoPor],
        );
        r.titularesRegistrados++;
      }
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

async function mapeamentosVigentes(tx: Executor) {
  const m = await tx.query<{
    disciplina_id: string;
    tipo: string | null;
    nucleo_id: string;
    etapa: string | null;
  }>(
    `SELECT disciplina_id, tipo, nucleo_id, etapa FROM mapeamento_disciplina
      WHERE inicio <= current_date AND (fim IS NULL OR fim >= current_date)`,
  );
  return new Map(
    m.rows.map((x) => [
      chaveDisciplina(x.disciplina_id, x.tipo),
      { nucleoId: x.nucleo_id, etapa: x.etapa },
    ]),
  );
}
