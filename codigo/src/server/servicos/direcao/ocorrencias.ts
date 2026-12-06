/**
 * D-02 · CT-14 · ESC-73 · Histórico de Ocorrências Institucionais (HOI; 3.3;
 * CF-01/02 B; RFD-01.2). Regras de `domain/occurrences.ts`
 * (`occurrenceError`), no servidor:
 * - só as diretoras registram e leem (C2), com acesso integral e equivalente
 *   (GOV-02; A-01, art. 4º);
 * - categoria entre as cinco (finalidade organizacional, nunca diagnóstico,
 *   conclusão jurídica ou atribuição de responsabilidade); data, descrição
 *   objetiva, providências, responsável e situação (Em acompanhamento ou
 *   Encerrada) obrigatórios;
 * - versões por entrada, com autoria e data; alteração só por nova versão;
 * - nunca gera notificação, não aparece na P-13 nem em indicadores, não
 *   aceita anexo.
 *
 * Fluxo sensível (E8 C-01): recusado até a validação jurídica
 * (`exigirValidacaoJuridica`), sem gravar nada.
 */
import type pg from "pg";
import { occurrenceError, type OccurrenceInput } from "../../../domain/occurrences.ts";
import { autorizarLeituraCategoria, garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { NEGADO } from "../coordenacao/comum.ts";
import { comChaveOperacao } from "../professor/comum.ts";
import { exigirValidacaoJuridica } from "./ativacao-juridica.ts";

export interface PedidoOcorrencia {
  /** Ausente: nova ocorrência. */
  ocorrenciaId?: string;
  /** Pedido (situação da D-02), quando houver. */
  pedidoId?: string;
  chaveOperacao: string;
  versaoEsperada: number;
  data: string;
  categoria: string;
  descricao: string;
  providencias: string;
  responsavel: string;
  situacao: string;
}

export async function registrarOcorrencia(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoOcorrencia,
  ambiente?: Readonly<Record<string, string | undefined>>,
): Promise<{ ocorrenciaId: string; versao: number; repetida: boolean }> {
  exigirValidacaoJuridica(ambiente);
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao"))
    throw erro("E-PERM", "O Histórico de Ocorrências Institucionais é registrado só pelas diretoras.");
  const valores: Partial<OccurrenceInput> = {
    Data: p?.data,
    Categoria: p?.categoria,
    "Descrição objetiva": p?.descricao,
    Providências: p?.providencias,
    Responsável: p?.responsavel,
    "Situação do acompanhamento": p?.situacao,
  };
  const falha = occurrenceError(valores);
  if (falha) throw erro("E-VAL", falha.replace(/^E-VAL · /, ""));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.data))) throw erro("E-VAL", "Informe a data da ocorrência.");
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "ocorrencia.esc-73", ator, async () => {
      let id = p.ocorrenciaId;
      let versao = 1;
      if (id) {
        const o = (
          await tx.query<{ versao: number }>(`SELECT versao FROM ocorrencia_institucional WHERE id::text = $1 FOR UPDATE`, [id])
        ).rows[0];
        if (!o) throw erro("E-VAL", "Ocorrência não encontrada.");
        if (o.versao !== p.versaoEsperada) throw erro("E-VER", "A ocorrência mudou depois da leitura. Confira o histórico.");
        versao = o.versao + 1;
        await tx.query(`UPDATE ocorrencia_institucional SET versao = versao + 1 WHERE id = $1`, [id]);
      } else {
        if (p.versaoEsperada !== 0) throw erro("E-VER", "A ocorrência mudou depois da leitura. Confira o histórico.");
        if (p.pedidoId && !(await tx.query(`SELECT 1 FROM pedido_apoio WHERE id::text = $1`, [p.pedidoId])).rowCount)
          throw erro("E-VAL", "Pedido não encontrado.");
        id = (
          await tx.query<{ id: string }>(`INSERT INTO ocorrencia_institucional (pedido_id) VALUES ($1) RETURNING id`, [
            p.pedidoId ?? null,
          ])
        ).rows[0].id;
      }
      await tx.query(
        `INSERT INTO ocorrencia_institucional_versao (ocorrencia_id, versao, data, categoria, descricao, providencias,
           responsavel, situacao, autor_id)
         VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9)`,
        [id, versao, p.data, p.categoria, p.descricao.trim(), p.providencias.trim(), p.responsavel.trim(), p.situacao, ator],
      );
      await tx.query(`SELECT registrar_auditoria($1, 'ocorrencia.esc-73', 'ocorrencia_institucional', $2, $3, $4, 'C2', '{}')`, [
        ator,
        id,
        versao > 1 ? versao - 1 : null,
        versao,
      ]);
      return { ocorrenciaId: id!, versao };
    }),
  );
}

/** Ocorrências com as versões (C2; só as diretoras). */
export async function listarOcorrencias(
  db: pg.Pool,
  sessao: SessaoPortal,
  ambiente?: Readonly<Record<string, string | undefined>>,
) {
  exigirValidacaoJuridica(ambiente);
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  await autorizarLeituraCategoria(db, sessao, { categoria: "C2" });
  const r = await db.query<{
    id: string;
    pedidoId: string | null;
    versao: number;
    data: string;
    categoria: string;
    descricao: string;
    providencias: string;
    responsavel: string;
    situacao: string;
    autorNome: string;
    registradoEm: string;
  }>(
    `SELECT o.id, o.pedido_id AS "pedidoId", v.versao, v.data::text AS data, v.categoria, v.descricao, v.providencias,
            v.responsavel, v.situacao, p.nome_exibicao AS "autorNome",
            to_char(v.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
       FROM ocorrencia_institucional o JOIN ocorrencia_institucional_versao v ON v.ocorrencia_id = o.id
       JOIN profissional p ON p.id = v.autor_id
      ORDER BY o.criada_em DESC, o.id, v.versao DESC`,
  );
  const out: { id: string; pedidoId: string | null; versao: number; vigente: (typeof r.rows)[number]; anteriores: (typeof r.rows)[number][] }[] = [];
  for (const x of r.rows) {
    const o = out.find((y) => y.id === x.id);
    if (o) o.anteriores.push(x);
    else out.push({ id: x.id, pedidoId: x.pedidoId, versao: x.versao, vigente: x, anteriores: [] });
  }
  return out;
}
