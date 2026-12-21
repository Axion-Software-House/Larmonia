/**
 * BC-D-04 · Sincronização focada numa pessoa, disparada por webhook.
 *
 * Cada webhook de matrícula, e o de aula cancelada, dispara depois da
 * resposta a sincronização da pessoa envolvida, sem reler a agenda da escola:
 * 1. relê as matrículas (o Emusys não filtra `GET /matriculas` por pessoa: é
 *    a leitura paginada de sempre, sem as aulas de ninguém);
 * 2. só das matrículas da pessoa: cadastro automático e troca de professor
 *    (BC-D-02), matrícula minimizada e divergências;
 * 3. relê as aulas só dessa pessoa, grava a agenda e reconhece substituições
 *    (BC-C-05).
 *
 * Mesma trava das demais sincronizações (`trava.ts`): se outra estiver em
 * curso, espera até `ESPERA_MAXIMA_MS`; esgotada, desiste e a matrícula
 * continua marcada para releitura (próxima execução). Somente leitura no
 * Emusys; não cria linha em `execucao_conector`, para não adiar a
 * sincronização da escola inteira.
 */
import type pg from "pg";
import { transacao } from "../../db/conexao.ts";
import { situacaoAtivacao, criarConectorAutorizado, type AmbienteEmusys } from "./ativacao.ts";
import { gravarAgenda } from "./agenda.ts";
import type { ConectorEmusys } from "./cliente.ts";
import { sincronizarCadastros, type ResultadoCadastros } from "./criacao-automatica.ts";
import { leituraPortalPostgres, registrarDivergencia, type DivergenciaRegistro } from "./persistencia.ts";
import { compararMatriculas, indiciosDeAulas } from "./reconciliacao.ts";
import { gravarMatricula, JANELA_AULAS_DIAS } from "./sincronizacao.ts";
import { sincronizarSubstituicoes, type ResultadoSubstituicoes } from "./substituicoes.ts";
import { comTrava } from "./trava.ts";
import type { AulaMinimizada, MatriculaMinimizada } from "./tipos.ts";

export const ESPERA_MAXIMA_MS = 120_000;
/** Orçamento total da sincronia depois do webhook: a rota tem `maxDuration = 300`;
 * 30 s ficam de folga para as aulas e substituições da pessoa (revisão BC-D-04). */
export const ORCAMENTO_TOTAL_MS = 270_000;
/** Uma leitura completa de matrículas por intervalo, para toda a escola (carimbo no banco). */
export const INTERVALO_LEITURA_SEGUNDOS = 60;
export const CARIMBO = "leitura-matriculas-webhook";

export type Gatilho = (
  | { idMatricula: string }
  | { idAula: string }
) & {
  /** Instante (ms) em que o evento foi recebido; a lista guardada só serve se começou depois. */
  recebidoEm?: number;
};

export interface ResultadoSincroniaPessoa {
  situacao:
    | "concluida"
    | "ocupada"
    | "aula_desconhecida"
    | "matricula_ausente"
    | "inativa"
    | "pendente";
  pessoas: number;
  cadastros?: ResultadoCadastros;
  substituicoes?: ResultadoSubstituicoes;
}

export interface OpcoesSincroniaPessoa {
  esperaMaxMs?: number;
  passoMs?: number;
  intervaloSegundos?: number;
  /** Padrão true: sem carimbo, espera o intervalo vencer e tenta mais uma vez. */
  esperarIntervalo?: boolean;
}

/** Última leitura completa desta instância (as outras instâncias não a veem). */
let ultimaLeitura: { iniciadaEm: number; matriculas: MatriculaMinimizada[] } | null = null;
export function limparLeituraGuardada() {
  ultimaLeitura = null;
}

/** Pessoa (id no Emusys) dona de uma aula já gravada na agenda do Portal. */
async function pessoasDaAula(db: pg.Pool, idAula: string): Promise<string[]> {
  const r = await db.query<{ id_externo: string }>(
    `SELECT DISTINCT v.id_externo
       FROM ocorrencia_aula o
       JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
       JOIN jornada j ON j.id = op.jornada_id
       JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
      WHERE o.origem = 'emusys' AND o.id_externo = $1`,
    [idAula],
  );
  return r.rows.map((x) => x.id_externo);
}

/** Matrícula já conhecida (com vínculo): pessoa e matrículas minimizadas gravadas, sem ler o Emusys. */
async function matriculasConhecidas(
  db: pg.Pool,
  filtro: { idMatricula?: string; ids?: Set<string> },
): Promise<MatriculaMinimizada[]> {
  const r = await db.query<{
    id_matricula_emusys: string;
    status: string | null;
    disciplinas: { disciplinaId: string; tipo: string | null; idProfessorIndicio: string | null }[];
    id_pessoa: string;
  }>(
    `SELECT m.id_matricula_emusys, m.status, m.disciplinas, v.id_externo AS id_pessoa
       FROM matricula_emusys m JOIN vinculo_integracao v ON v.id = m.vinculo_id AND v.tipo = 'pessoa'`,
  );
  const alvo = filtro.idMatricula
    ? r.rows.find((x) => x.id_matricula_emusys === filtro.idMatricula)?.id_pessoa
    : undefined;
  return r.rows
    .filter((x) => (filtro.ids ? filtro.ids.has(x.id_pessoa) : x.id_pessoa === alvo))
    .map((x) => ({
      idMatricula: x.id_matricula_emusys,
      status: (x.status as MatriculaMinimizada["status"]) ?? null,
      idPessoa: x.id_pessoa,
      nomeAluno: null,
      disciplinas: x.disciplinas ?? [],
      qtdContratos: null,
      motivoInativa: null,
      dataPrevistaUltimaAula: null,
      responsavel: null,
      nascimento: null,
    }));
}

export async function sincronizarPessoaDoGatilho(
  db: pg.Pool,
  conector: ConectorEmusys,
  gatilho: Gatilho,
  op: OpcoesSincroniaPessoa = {},
): Promise<ResultadoSincroniaPessoa> {
  const {
    esperaMaxMs = ESPERA_MAXIMA_MS,
    passoMs,
    intervaloSegundos = INTERVALO_LEITURA_SEGUNDOS,
    esperarIntervalo = true,
  } = op;
  // Relógio monotônico só para medir a duração (não é data de negócio).
  const entrada = performance.now();
  // Aula desconhecida: o evento já foi registrado e não há nada a reler.
  const pessoasAula = "idAula" in gatilho ? await pessoasDaAula(db, gatilho.idAula) : null;
  if (pessoasAula && !pessoasAula.length) return { situacao: "aula_desconhecida", pessoas: 0 };
  const idMatricula = "idMatricula" in gatilho ? gatilho.idMatricula : undefined;

  // 1. A lista completa, fora da trava (não segura as demais sincronizações enquanto espera):
  //    a guardada, se começou depois do evento; senão, uma leitura por intervalo para toda a
  //    escola (carimbo no banco). Sem o carimbo, espera o intervalo vencer e tenta UMA vez mais.
  const guardada = () =>
    gatilho.recebidoEm !== undefined && ultimaLeitura && ultimaLeitura.iniciadaEm >= gatilho.recebidoEm
      ? ultimaLeitura.matriculas
      : null;
  const lerComCarimbo = async (): Promise<MatriculaMinimizada[] | null> => {
    const pode = await db.query(
      `INSERT INTO carimbo_conector (chave, em) VALUES ($1, now())
       ON CONFLICT (chave) DO UPDATE SET em = now()
         WHERE carimbo_conector.em <= now() - make_interval(secs => $2::int)
       RETURNING 1`,
      [CARIMBO, intervaloSegundos],
    );
    if (!pode.rowCount) return null;
    const inicio = Number(
      (await db.query<{ ms: string }>(`SELECT (extract(epoch from clock_timestamp()) * 1000)::bigint AS ms`)).rows[0].ms,
    );
    const lista = await conector.listarMatriculas();
    ultimaLeitura = { iniciadaEm: inicio, matriculas: lista };
    return lista;
  };
  let todas: MatriculaMinimizada[] | null = guardada() ?? (await lerComCarimbo());
  if (!todas && esperarIntervalo) {
    const resta = (
      await db.query<{ ms: string }>(
        `SELECT coalesce(greatest(0, extract(epoch from (em + make_interval(secs => $2::int) - now())) * 1000), 0)::bigint AS ms
           FROM carimbo_conector WHERE chave = $1`,
        [CARIMBO, intervaloSegundos],
      )
    ).rows[0]?.ms;
    const espera = Math.min(Number(resta ?? 0) + 300, intervaloSegundos * 1000 + 1000);
    await new Promise((r) => setTimeout(r, espera));
    todas = guardada() ?? (await lerComCarimbo());
  }

  const r = await comTrava(
    db,
    async (): Promise<ResultadoSincroniaPessoa> => {
      let ids: Set<string>;
      let minhas: MatriculaMinimizada[];
      if (todas) {
        if (pessoasAula) ids = new Set(pessoasAula);
        else {
          const m = todas.find((x) => x.idMatricula === idMatricula);
          if (!m) {
            await db.query(
              `UPDATE matricula_emusys SET releitura_pendente = false, atualizado_em = now()
                WHERE id_matricula_emusys = $1`,
              [idMatricula],
            );
            return { situacao: "matricula_ausente", pessoas: 0 };
          }
          ids = new Set([m.idPessoa]);
        }
        minhas = todas.filter((m) => ids.has(m.idPessoa));
      } else {
        // Dentro do intervalo e sem lista aproveitável: não relê. A matrícula segue marcada
        // (`releitura_pendente`) para a próxima leitura. Só segue a agenda se a pessoa já é conhecida.
        if (pessoasAula) ids = new Set(pessoasAula);
        else {
          const conhecidas = await matriculasConhecidas(db, { idMatricula });
          if (!conhecidas.length) return { situacao: "pendente", pessoas: 0 };
          ids = new Set(conhecidas.map((m) => m.idPessoa));
        }
        minhas = await matriculasConhecidas(db, { ids });
      }
      const referencia = idMatricula ? `matricula:${idMatricula}` : `aula:${(gatilho as { idAula: string }).idAula}`;

      let cadastros: ResultadoCadastros | undefined;
      if (todas && idMatricula) cadastros = await sincronizarCadastros(db, conector, minhas, referencia);

      const portal = leituraPortalPostgres(db);
      const vinculados = new Set((await portal.vinculosPessoa()).filter((p) => ids.has(p)));
      const hoje = (await db.query<{ d: string }>(`SELECT larmonia_hoje()::text AS d`)).rows[0].d;
      const divergencias: DivergenciaRegistro[] = todas
        ? await compararMatriculas(minhas, { ...portal, vinculosPessoa: async () => [...vinculados] }, hoje)
        : [];
      const desde = (
        await db.query<{ d: string }>(
          `SELECT to_char(now() - make_interval(days => $1), 'YYYY-MM-DD HH24:MI:SS') AS d`,
          [JANELA_AULAS_DIAS],
        )
      ).rows[0].d;
      const aulasLidas = new Map<string, AulaMinimizada[]>();
      for (const idPessoa of vinculados) {
        const aulas = await conector.listarAulas({ pessoaId: idPessoa, desde });
        aulasLidas.set(idPessoa, aulas);
        for (const m of minhas.filter((y) => y.idPessoa === idPessoa))
          divergencias.push(...indiciosDeAulas(m, aulas));
      }
      await transacao(db, async (tx) => {
        if (todas)
          for (const m of minhas) {
            const d = await gravarMatricula(tx, m);
            if (d) divergencias.push(d);
          }
        for (const d of divergencias) await registrarDivergencia(tx, d);
        for (const [idPessoa, aulas] of aulasLidas) {
          await gravarAgenda(tx, idPessoa, aulas);
          await tx.query(
            `UPDATE vinculo_integracao SET agenda_lida_em = now() WHERE tipo = 'pessoa' AND id_externo = $1`,
            [idPessoa],
          );
        }
      });
      const substituicoes = await sincronizarSubstituicoes(db, aulasLidas, minhas);
      return { situacao: todas ? "concluida" : "pendente", pessoas: ids.size, cadastros, substituicoes };
    },
    {
      // A espera pela trava usa só o que sobra do orçamento, para nunca passar do limite da rota.
      esperaMaxMs: Math.max(0, Math.min(esperaMaxMs, ORCAMENTO_TOTAL_MS - (performance.now() - entrada))),
      ...(passoMs ? { passoMs } : {}),
    },
  );
  return r.obtida ? r.valor : { situacao: "ocupada", pessoas: 0 };
}

/**
 * Depois da resposta do webhook: só com o conector ativado. Falhas ficam na
 * marcação de releitura (a próxima execução refaz); nada vai a log.
 */
export async function sincronizarAposWebhook(
  db: pg.Pool,
  env: AmbienteEmusys,
  gatilho: Gatilho,
): Promise<ResultadoSincroniaPessoa | null> {
  try {
    if (!situacaoAtivacao(env).ativo) return null;
    return await sincronizarPessoaDoGatilho(db, criarConectorAutorizado(env), gatilho);
  } catch {
    return null;
  }
}
