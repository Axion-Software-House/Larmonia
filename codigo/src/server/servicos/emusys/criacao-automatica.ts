/**
 * BC-D-02 · Cadastros automáticos a partir da releitura do Emusys.
 *
 * Decisão da Direção de 20/12/2026 (`docs/DECISAO-DADOS-REAIS-PRODUCAO.md`):
 * em produção, pessoas, matrículas, rematrículas e professor responsável vêm
 * do Emusys e se atualizam sozinhos. Ao fim de cada releitura (agendada,
 * automática ao abrir a tela ou botão), este passo:
 *
 * 1. cria o que falta com as MESMAS regras da carga inicial (`criarFaltantes`
 *    em `carga.ts`: Profissional, Pessoa, vínculos, Jornada, vigência
 *    "classificação inicial" e titular proposto), só para disciplina com
 *    mapeamento vigente e matrícula ativa;
 * 2. aplica a troca de professor: o titular aberto passa a ser o professor
 *    atual do Emusys, pelo caminho da troca definitiva (`registrarTransicao`),
 *    que encerra o período anterior e abre o novo, sem apagar histórico.
 *    A troca só vale quando o Portal não decidiu por conta própria (Jornada
 *    nunca mexida: versão 1) ou quando o professor mudou no Emusys desde a
 *    leitura anterior; assim uma troca definitiva feita pela Coordenação não
 *    é desfeita a cada sincronização.
 *
 * Autoria. Os registros de vigência e de titularidade exigem um profissional
 * decisor (FK). Usa-se a Direção vigente: a conta que disparou, se for
 * Direção; senão a primeira conta de Direção ativa. A auditoria leva a conta
 * da sessão (botão e automática) ou ator nulo (execução agendada), a
 * operação `conector.emusys.cadastro-automatico` e a referência da
 * autorização (`REFERENCIA_AUTORIZACAO`). Sem Direção vigente, nada é criado
 * e o motivo fica no resultado.
 *
 * Idempotente. Somente leitura no Emusys.
 */
import type pg from "pg";
import { transacao } from "../../db/conexao.ts";
import { ErroServico } from "../../erros.ts";
import { registrarTransicao, TROCA_DEFINITIVA } from "../titularidade.ts";
import { REFERENCIA_AUTORIZACAO } from "./ativacao.ts";
import {
  criarFaltantes,
  garantirProfissional,
  mapeamentosVigentes,
  type ContagemCriacao,
  type JornadaExistente,
} from "./carga.ts";
import type { ConectorEmusys } from "./cliente.ts";
import type { MatriculaMinimizada } from "./tipos.ts";

export const OPERACAO_CADASTRO = "conector.emusys.cadastro-automatico";
export const MOTIVO_TROCA_EMUSYS = "Troca de professor registrada no Emusys";

export interface AtorSincronizacao {
  contaId: string;
  profissionalId: string;
}

export interface ResultadoCadastros {
  executado: boolean;
  /** Preenchido quando `executado` é falso. */
  motivo?: "sem_direcao_vigente";
  jornadasCriadas: number;
  pessoasCriadas: number;
  profissionaisCriados: number;
  titularesRegistrados: number;
  /** Titular aberto em Jornada que estava sem professor. */
  titularesAbertos: number;
  /** Troca de professor aplicada (período anterior encerrado). */
  trocasProfessor: number;
  /** Trocas que o servidor recusou (ficam como divergência na C-10). */
  trocasRecusadas: number;
  classificacoesPendentes: number;
  /** Disciplinas ativas sem mapeamento (divergência já registrada na releitura). */
  disciplinasSemMapeamento: number;
}

const VAZIO: ResultadoCadastros = {
  executado: false,
  jornadasCriadas: 0,
  pessoasCriadas: 0,
  profissionaisCriados: 0,
  titularesRegistrados: 0,
  titularesAbertos: 0,
  trocasProfessor: 0,
  trocasRecusadas: 0,
  classificacoesPendentes: 0,
  disciplinasSemMapeamento: 0,
};

/** Direção vigente que responde pelo registro (a da sessão, se for Direção). */
export async function decisorDaDirecao(
  db: pg.Pool,
  preferido?: string,
): Promise<string | null> {
  const r = await db.query<{ profissional_id: string }>(
    `SELECT c.profissional_id FROM competencia_conta k JOIN conta c ON c.id = k.conta_id
      WHERE k.competencia = 'direcao' AND c.situacao = 'ativa'
        AND k.inicio <= larmonia_hoje() AND (k.fim IS NULL OR k.fim >= larmonia_hoje())
      ORDER BY (c.profissional_id = $1::uuid) DESC, k.inicio, c.id LIMIT 1`,
    [preferido && /^[0-9a-f-]{36}$/i.test(preferido) ? preferido : null],
  );
  return r.rows[0]?.profissional_id ?? null;
}

/** Professor anterior por matrícula e disciplina, lido antes de a releitura regravar. */
async function indiciosAnteriores(db: pg.Pool) {
  const r = await db.query<{
    id_matricula_emusys: string;
    disciplinas: { disciplinaId: string; idProfessorIndicio: string | null }[];
  }>(`SELECT id_matricula_emusys, disciplinas FROM matricula_emusys WHERE vinculo_id IS NOT NULL`);
  const mapa = new Map<string, string | null>();
  for (const x of r.rows)
    for (const d of x.disciplinas ?? [])
      mapa.set(`${x.id_matricula_emusys}|${d.disciplinaId}`, d.idProfessorIndicio ?? null);
  return mapa;
}

export async function sincronizarCadastros(
  db: pg.Pool,
  conector: ConectorEmusys,
  matriculasLidas: MatriculaMinimizada[],
  execucaoId: string,
  ator?: AtorSincronizacao,
): Promise<ResultadoCadastros> {
  const decididoPor = await decisorDaDirecao(db, ator?.profissionalId);
  if (!decididoPor) return { ...VAZIO, motivo: "sem_direcao_vigente" };

  const matriculas = matriculasLidas.filter((m) => m.status === "ativa");
  const anteriores = await indiciosAnteriores(db);
  const nomesProf = new Map(
    (await conector.listarProfessores()).map((x) => [x.idProfessor, x.nome]),
  );
  const nomes: Record<string, string> = {};
  for (const m of matriculas)
    for (const d of m.disciplinas) if (d.nome?.trim()) nomes[d.disciplinaId] ??= d.nome.trim();

  const r: ResultadoCadastros = { ...VAZIO, executado: true };
  const conta: ContagemCriacao = {
    profissionaisCriados: 0,
    pessoasCriadas: 0,
    jornadasCriadas: 0,
    titularesRegistrados: 0,
    jornadasSemProfessor: 0,
    classificacoesPendentes: 0,
    alertasClassificacao: 0,
  };

  const { existentes, hoje } = await transacao(db, async (tx) => {
    // Mesma trava da carga inicial: uma criação por vez.
    await tx.query(`SELECT pg_advisory_xact_lock(hashtext('emusys-carga-inicial'))`);
    const dataReferencia = (await tx.query<{ d: string }>(`SELECT larmonia_hoje()::text AS d`)).rows[0].d;
    const criado = await criarFaltantes(
      tx,
      { matriculas, nomesProf, nomes, mapa: await mapeamentosVigentes(tx), dataReferencia, decididoPor },
      conta,
    );
    r.disciplinasSemMapeamento = criado.semMapa.size;
    return { existentes: criado.existentes, hoje: dataReferencia };
  });
  Object.assign(r, {
    jornadasCriadas: conta.jornadasCriadas,
    pessoasCriadas: conta.pessoasCriadas,
    profissionaisCriados: conta.profissionaisCriados,
    titularesRegistrados: conta.titularesRegistrados,
    classificacoesPendentes: conta.classificacoesPendentes,
  });

  // Troca de professor nas Jornadas que já existiam.
  for (const e of existentes) {
    const indicio = e.d.idProfessorIndicio;
    if (!indicio) continue;
    const mudouNoEmusys =
      anteriores.has(`${e.m.idMatricula}|${e.d.disciplinaId}`) &&
      anteriores.get(`${e.m.idMatricula}|${e.d.disciplinaId}`) !== indicio;
    try {
      const efeito = await aplicarProfessor(db, e, indicio, nomesProf.get(indicio), mudouNoEmusys, decididoPor, hoje);
      if (efeito === "aberto") r.titularesAbertos++;
      if (efeito === "troca") r.trocasProfessor++;
    } catch (x) {
      if (!(x instanceof ErroServico)) throw x;
      r.trocasRecusadas++;
    }
  }

  const mudou =
    r.jornadasCriadas + r.pessoasCriadas + r.profissionaisCriados + r.titularesAbertos + r.trocasProfessor;
  if (mudou > 0 || r.classificacoesPendentes > 0)
    await db.query(
      `SELECT registrar_auditoria($1, $2, 'execucao_conector', $3, NULL, NULL, 'A', $4)`,
      [
        ator?.contaId ?? null,
        OPERACAO_CADASTRO,
        execucaoId,
        JSON.stringify({
          origem: "emusys",
          autorizacao: REFERENCIA_AUTORIZACAO,
          decisao: "DECISAO-DADOS-REAIS-PRODUCAO (20/12/2026)",
          contagens: { ...r, executado: undefined, motivo: undefined },
        }),
      ],
    );
  return r;
}

async function aplicarProfessor(
  db: pg.Pool,
  e: JornadaExistente,
  indicio: string,
  nome: string | null | undefined,
  mudouNoEmusys: boolean,
  decididoPor: string,
  hoje: string,
): Promise<"igual" | "aberto" | "troca" | "mantido"> {
  const atual = (
    await db.query<{
      versao: number;
      periodo_id: string | null;
      inicio: string | null;
      id_externo: string | null;
      futuro: boolean;
    }>(
      `SELECT j.versao, p.id AS periodo_id, p.inicio::text AS inicio, vp.id_externo,
              EXISTS (SELECT 1 FROM periodo_titularidade f
                       WHERE f.jornada_id = j.id AND f.tipo = 'titular' AND f.inicio > larmonia_hoje()) AS futuro
         FROM jornada j
         LEFT JOIN periodo_titularidade p ON p.jornada_id = j.id AND p.tipo = 'titular'
              AND p.fim IS NULL AND p.inicio <= larmonia_hoje()
         LEFT JOIN vinculo_integracao vp ON vp.tipo = 'profissional' AND vp.profissional_id = p.profissional_id
        WHERE j.id = $1`,
      [e.jornadaId],
    )
  ).rows[0];
  if (!atual || atual.futuro) return "mantido";
  if (atual.id_externo === indicio) return "igual";

  if (!atual.periodo_id) {
    // Jornada sem titular vigente: abre o titular proposto pelo Emusys.
    await transacao(db, async (tx) => {
      const prof = await garantirProfissional(tx, indicio, nome);
      await tx.query(
        `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, motivo, registrado_por)
         VALUES ($1, $2, 'titular', larmonia_hoje(), $3, $4)`,
        [e.jornadaId, prof, MOTIVO_TROCA_EMUSYS, decididoPor],
      );
    });
    return "aberto";
  }
  // O Portal decidiu por conta própria e o Emusys não mudou: só divergência.
  if (atual.versao !== 1 && !mudouNoEmusys) return "mantido";

  const novo = await transacao(db, (tx) => garantirProfissional(tx, indicio, nome));
  // O período anterior termina na véspera; se começou hoje, a troca vale amanhã.
  const inicio = (
    await db.query<{ d: string }>(
      `SELECT greatest($1::date, $2::date + 1)::text AS d`,
      [hoje, atual.inicio],
    )
  ).rows[0].d;
  await registrarTransicao(
    db,
    { profissionalId: decididoPor },
    {
      jornadaId: e.jornadaId,
      versaoEsperada: atual.versao,
      chaveOperacao: `emusys-troca:${e.jornadaId}:${indicio}:${inicio}`,
      tipo: TROCA_DEFINITIVA,
      profissionalId: novo,
      inicio,
      motivo: MOTIVO_TROCA_EMUSYS,
      origemExterna: "emusys",
    },
  );
  return "troca";
}
