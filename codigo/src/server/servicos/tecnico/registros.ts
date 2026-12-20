/**
 * T-01, T-03, T-04 · ESC-45, ESC-46, ESC-47 · registros técnicos (V1.0 desde
 * 11/12/2026, com a autorização da Direção informada pelo responsável).
 *
 * Os três formulários da Área Técnica ("sync-plan", "matrix-review",
 * "recovery-plan" no protótipo) viram registros técnicos versionados no
 * servidor (DPD20 E2: "funções de operação com registro técnico próprio").
 * Registram; NÃO executam sincronização, publicação de matriz nem
 * restauração:
 * - campos conferidos no servidor (os mesmos do formulário aprovado; os de
 *   escolha só aceitam as opções da tela);
 * - cada gravação é uma versão nova ligada à anterior (só inclusão), com
 *   versão esperada, chave de operação, auditoria referencial (sem o
 *   conteúdo dos campos) e data do servidor.
 *
 * Quem: competência `tecnico`; a Direção também, pela Área Técnica do seu
 * menu (origem `direcao`). Demais competências: E-PERM.
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { comChaveOperacao } from "../professor/comum.ts";

const NEGADO = "Acesso não autorizado.";

export type TipoRegistroTecnico = "reprocessamento" | "conferencia_matriz" | "verificacao_recuperacao";

interface Campo {
  nome: string;
  obrigatorio: boolean;
  opcoes?: readonly string[];
}

/** Campos de cada registro, iguais aos dos formulários aprovados (T-01, T-03, T-04). */
export const CAMPOS_REGISTRO: Record<TipoRegistroTecnico, { operacao: string; campos: readonly Campo[] }> = {
  reprocessamento: {
    operacao: "tecnico.esc-45",
    campos: [
      { nome: "Origem", obrigatorio: true, opcoes: ["Professores", "Matrículas", "Agenda"] },
      { nome: "Lote ou referência", obrigatorio: true },
      { nome: "Ocorrência observada", obrigatorio: true },
      { nome: "Plano de conferência", obrigatorio: true },
    ],
  },
  conferencia_matriz: {
    operacao: "tecnico.esc-46",
    campos: [
      { nome: "Matriz e versão", obrigatorio: true },
      { nome: "Referência homologada", obrigatorio: true },
      { nome: "Responsável pedagógico", obrigatorio: true },
      { nome: "Resultado da conferência", obrigatorio: true },
      {
        nome: "Situação",
        obrigatorio: true,
        opcoes: ["Em conferência", "Aguardando homologação", "Pronta para publicação autorizada"],
      },
    ],
  },
  verificacao_recuperacao: {
    operacao: "tecnico.esc-47",
    campos: [
      { nome: "Cópia e data de referência", obrigatorio: true },
      { nome: "Responsável pela autorização", obrigatorio: true },
      { nome: "Ambiente isolado", obrigatorio: true },
      { nome: "Critérios de integridade", obrigatorio: true },
      { nome: "Resultado observado", obrigatorio: false },
    ],
  },
};

export const ehTipoRegistro = (v: unknown): v is TipoRegistroTecnico =>
  typeof v === "string" && Object.hasOwn(CAMPOS_REGISTRO, v);

/** Origem do ato técnico: `tecnico` ou `direcao`. Quem tem as duas atua como Técnico. */
export function origemTecnica(sessao: SessaoPortal): "tecnico" | "direcao" {
  garantirSessaoApta(sessao);
  if (temCompetencia(sessao, "tecnico")) return "tecnico";
  if (temCompetencia(sessao, "direcao")) return "direcao";
  throw erro("E-PERM", NEGADO);
}

export interface VersaoRegistroTecnico {
  versao: number;
  campos: Record<string, string>;
  origem: "tecnico" | "direcao";
  autorNome: string;
  registradoEm: string;
}

/** Versões do registro, da mais recente à mais antiga (vazio sem registro). */
export async function lerRegistroTecnico(
  db: pg.Pool | pg.PoolClient,
  sessao: SessaoPortal,
  tipo: TipoRegistroTecnico,
): Promise<{ tipo: TipoRegistroTecnico; versoes: VersaoRegistroTecnico[] }> {
  origemTecnica(sessao);
  if (!ehTipoRegistro(tipo)) throw erro("E-PERM", NEGADO);
  const r = await db.query<VersaoRegistroTecnico>(
    `SELECT r.versao, r.campos, r.origem, p.nome_exibicao AS "autorNome",
            to_char(r.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
       FROM registro_tecnico r JOIN profissional p ON p.id = r.autor_id
      WHERE r.tipo = $1 ORDER BY r.versao DESC`,
    [tipo],
  );
  return { tipo, versoes: r.rows };
}

export interface PedidoRegistroTecnico {
  chaveOperacao: string;
  versaoEsperada: number;
  campos: Record<string, unknown>;
}

function camposValidos(tipo: TipoRegistroTecnico, recebidos: unknown): Record<string, string> {
  const c = recebidos && typeof recebidos === "object" && !Array.isArray(recebidos) ? recebidos : {};
  const out: Record<string, string> = {};
  for (const campo of CAMPOS_REGISTRO[tipo].campos) {
    const bruto = (c as Record<string, unknown>)[campo.nome];
    const v = typeof bruto === "string" ? bruto.trim() : "";
    if (!v) {
      if (campo.obrigatorio) throw erro("E-VAL", `Preencha o campo "${campo.nome}".`);
      continue;
    }
    if (campo.opcoes && !campo.opcoes.includes(v)) throw erro("E-VAL", `Escolha uma opção em "${campo.nome}".`);
    out[campo.nome] = v;
  }
  return out;
}

export async function registrarTecnico(
  db: pg.Pool,
  sessao: SessaoPortal,
  tipo: TipoRegistroTecnico,
  p: PedidoRegistroTecnico,
): Promise<{ versao: number; repetida: boolean }> {
  const origem = origemTecnica(sessao);
  if (!ehTipoRegistro(tipo)) throw erro("E-PERM", NEGADO);
  if (!Number.isInteger(p?.versaoEsperada) || p.versaoEsperada < 0) throw erro("E-VAL", "Versão esperada inválida.");
  const campos = camposValidos(tipo, p.campos);
  const { operacao } = CAMPOS_REGISTRO[tipo];
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, operacao, ator, async () => {
      // Uma gravação por vez em cada tipo: a versão esperada decide a disputa.
      await tx.query(`SELECT pg_advisory_xact_lock(hashtext('registro_tecnico:' || $1))`, [tipo]);
      const atual = (
        await tx.query<{ id: string; versao: number }>(
          `SELECT id, versao FROM registro_tecnico WHERE tipo = $1 ORDER BY versao DESC LIMIT 1`,
          [tipo],
        )
      ).rows[0];
      const versaoAtual = atual?.versao ?? 0;
      if (versaoAtual !== p.versaoEsperada)
        throw erro("E-VER", "O registro mudou depois da leitura. Confira o histórico de versões.");
      const id = (
        await tx.query<{ id: string }>(
          `INSERT INTO registro_tecnico (tipo, versao, campos, origem, autor_id, anterior_id)
           VALUES ($1, $2, $3::jsonb, $4, $5, $6) RETURNING id`,
          [tipo, versaoAtual + 1, JSON.stringify(campos), origem, ator, atual?.id ?? null],
        )
      ).rows[0].id;
      await tx.query(
        `SELECT registrar_auditoria($1, $2, 'registro_tecnico', $3, $4, $5, 'A', $6)`,
        [ator, operacao, id, versaoAtual || null, versaoAtual + 1, JSON.stringify({ tipo, origem })],
      );
      return { versao: versaoAtual + 1 };
    }),
  );
}
