/**
 * G-03 · Fachada HTTP da carga inicial (procedimento técnico, sem tela).
 *
 * Roda na hospedagem, onde está a credencial do Emusys: a credencial nunca
 * sai do servidor. Rota: /nova/api/integracao/emusys/carga/.
 *
 * - `GET`: devolve a planilha do mapeamento (CSV), sem dados de alunos;
 * - `POST`: executa a carga com `{ chave, decisor, pedido?, planilha? }`. O
 *   decisor precisa ter Direção vigente (`conferirDecisor`). `planilha` é o
 *   CSV preenchido, usado só para os nomes das disciplinas; o mapeamento já
 *   precisa estar registrado (`tools/emusys.mts mapear-planilha`).
 *
 * Exige o conector ativado e `Authorization: Bearer <LARMONIA_CARGA_SEGREDO>`
 * (32 caracteres ou mais), conferido em tempo constante. Sem isso, 404 sem
 * detalhe. Não há sessão de Direção utilizável em produção enquanto não
 * houver correio contratado, por isso o segredo técnico.
 */
import type pg from "pg";
import { ErroServico } from "../../erros.ts";
import {
  criarConectorAutorizado,
  situacaoAtivacao,
  type AmbienteEmusys,
} from "./ativacao.ts";
import {
  CABECALHO_PLANILHA,
  executarCarga,
  levantarPlanilha,
  planilhaCsv,
} from "./carga.ts";
import { origemAutentica } from "./webhooks.ts";

export interface AmbienteCarga extends AmbienteEmusys {
  LARMONIA_CARGA_SEGREDO?: string;
}

export interface RespostaCarga {
  status: number;
  corpo: Record<string, unknown> | string;
  tipo?: string;
}

const NAO_ENCONTRADO: RespostaCarga = { status: 404, corpo: {} };

export function chamadaCargaAutorizada(
  env: AmbienteCarga,
  authorization: string | null,
): boolean {
  const segredo = env.LARMONIA_CARGA_SEGREDO?.trim();
  if (!segredo || segredo.length < 32 || !authorization) return false;
  const m = /^Bearer\s+(.+)$/.exec(authorization.trim());
  return origemAutentica(m?.[1] ?? null, segredo);
}

const liberada = (env: AmbienteCarga, authorization: string | null) =>
  situacaoAtivacao(env).ativo && chamadaCargaAutorizada(env, authorization);

const falha = (e: unknown): RespostaCarga => {
  if (e instanceof ErroServico)
    return {
      status: e.codigo === "E-VAL" ? 422 : e.codigo === "E-PERM" ? 403 : 409,
      corpo: { codigo: e.codigo, mensagem: e.message },
    };
  return { status: 503, corpo: { codigo: "E-TMP" } };
};

export async function obterPlanilha(
  db: pg.Pool,
  env: AmbienteCarga,
  authorization: string | null,
): Promise<RespostaCarga> {
  if (!liberada(env, authorization)) return NAO_ENCONTRADO;
  try {
    // Janela de aulas para achar os nomes: 120 dias, pelo relógio do banco.
    const desde = (
      await db.query<{ d: string }>(`SELECT (current_date - 120)::text AS d`)
    ).rows[0].d;
    const linhas = await levantarPlanilha(criarConectorAutorizado(env), { desde });
    return {
      status: 200,
      corpo: planilhaCsv(linhas),
      tipo: "text/csv; charset=utf-8",
    };
  } catch (e) {
    return falha(e);
  }
}

/** Nomes das disciplinas a partir da planilha (colunas disciplina_id e nome). */
export function nomesDaPlanilha(texto: unknown): Record<string, string> {
  if (typeof texto !== "string" || !texto.trim()) return {};
  const linhas = texto.replace(/^﻿/, "").split(/\r?\n/).filter(Boolean);
  const sep = linhas[0]?.includes(";") ? ";" : ",";
  const cab = (linhas[0] ?? "").split(sep).map((c) => c.trim().toLowerCase());
  const iD = cab.indexOf(CABECALHO_PLANILHA[0]);
  const iN = cab.indexOf("nome");
  if (iD < 0 || iN < 0) return {};
  const out: Record<string, string> = {};
  for (const l of linhas.slice(1)) {
    const c = l.split(sep).map((x) => x.trim().replace(/^"|"$/g, ""));
    if (/^\d+$/.test(c[iD] ?? "") && c[iN]) out[c[iD]] = c[iN];
  }
  return out;
}

export async function executarCargaHttp(
  db: pg.Pool,
  env: AmbienteCarga,
  authorization: string | null,
  corpoTexto: string,
): Promise<RespostaCarga> {
  if (!liberada(env, authorization)) return NAO_ENCONTRADO;
  let corpo: Record<string, unknown>;
  try {
    const c: unknown = JSON.parse(corpoTexto);
    if (!c || typeof c !== "object") throw new Error();
    corpo = c as Record<string, unknown>;
  } catch {
    return { status: 400, corpo: {} };
  }
  try {
    const r = await executarCarga(
      db,
      {
        chaveOperacao: String(corpo.chave ?? ""),
        decididoPor: String(corpo.decisor ?? ""),
        referencia: typeof corpo.pedido === "string" ? corpo.pedido : undefined,
      },
      criarConectorAutorizado(env),
      { nomesDisciplina: nomesDaPlanilha(corpo.planilha) },
    );
    return { status: 200, corpo: { ...r } };
  } catch (e) {
    return falha(e);
  }
}
