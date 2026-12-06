/**
 * P-16 · ESC-08 · Observação MISA da Evolução da criança (EN-14; CT-13;
 * `domain/shared-rules.ts`, `saveMisaObservation`).
 *
 * - Quem registra: o professor titular ou o substituto no período, só em
 *   Jornada da Iniciação Musical (IM1 a IM3). A P-16 é o único local de
 *   criação e edição (a P-08 não grava MISA).
 * - Dados: data até hoje; referência pedagógica e descrição obrigatórias;
 *   mediação e próximo convite opcionais; dimensões de zero a quatro, só entre
 *   Movimento, Interação, Som e Acolhimento, sem repetição e sem nível ou
 *   nota.
 * - Edição só pelo autor, por versão nova (versão esperada).
 *
 * Uso definitivo depois da homologação formal pela Coordenação (B-02; E9
 * v1.6; regra 10 do AGENTS.md): até lá o servidor recusa o registro, salvo
 * com `LARMONIA_HOMOLOGACAO_MISA` (referência do ato) configurada.
 */
import type pg from "pg";
import { autorizarLeituraCategoria, garantirSessaoApta, professorVigenteNaJornada, temCompetencia } from "../../autorizacao/politica.ts";
import { transacao } from "../../db/conexao.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { comChaveOperacao, hoje, registrarEvento, textoObrigatorio } from "./comum.ts";

export const DIMENSOES_MISA = ["Movimento", "Interação", "Som", "Acolhimento"] as const;
export const MISA_PENDENTE =
  "A observação MISA aguarda a homologação formal pela Coordenação (B-02). O registro fica disponível depois do ato.";
export const DIMENSOES_INVALIDAS =
  "Escolha até quatro dimensões entre Movimento, Interação, Som e Acolhimento, sem repetir.";
const NEGADO = "Acesso não autorizado.";

export interface ObservacaoMisaLida {
  id: string;
  autorNome: string;
  /** Versão vigente: enviar como `versaoEsperada` ao editar. */
  versao: number;
  data: string;
  etapa: string;
  referencia: string;
  descricao: string;
  mediacao: string | null;
  dimensoes: string[];
  proximoConvite: string | null;
  editadaEm: string | null;
  anteriores: Omit<ObservacaoMisaLida, "id" | "autorNome" | "anteriores" | "editadaEm">[];
}

export async function listarObservacoesMisa(
  db: pg.Pool,
  sessao: SessaoPortal,
  jornadaId: string,
): Promise<ObservacaoMisaLida[]> {
  await autorizarLeituraCategoria(db, sessao, { categoria: "B", jornadaId });
  const r = await db.query<{
    id: string;
    autor: string;
    versao: number;
    data: string;
    etapa: string;
    referencia: string;
    descricao: string;
    mediacao: string | null;
    dimensoes: string[];
    proximo_convite: string | null;
    registrado_em: string;
  }>(
    `SELECT o.id, p.nome_exibicao AS autor, v.versao, v.data::text AS data, v.etapa, v.referencia, v.descricao,
            v.mediacao, v.dimensoes, v.proximo_convite,
            to_char(v.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS registrado_em
       FROM observacao_misa o JOIN profissional p ON p.id = o.autor_id
       JOIN observacao_misa_versao v ON v.observacao_id = o.id
      WHERE o.jornada_id = $1
      ORDER BY o.criada_em DESC, o.id, v.versao DESC`,
    [jornadaId],
  );
  const out: ObservacaoMisaLida[] = [];
  for (const x of r.rows) {
    const campos = {
      versao: x.versao,
      data: x.data,
      etapa: x.etapa,
      referencia: x.referencia,
      descricao: x.descricao,
      mediacao: x.mediacao,
      dimensoes: x.dimensoes,
      proximoConvite: x.proximo_convite,
    };
    const atual = out.find((o) => o.id === x.id);
    if (atual) atual.anteriores.push(campos);
    else out.push({ id: x.id, autorNome: x.autor, ...campos, editadaEm: x.versao > 1 ? x.registrado_em : null, anteriores: [] });
  }
  return out;
}

export interface PedidoObservacaoMisa {
  jornadaId: string;
  /** Ausente: nova observação. */
  observacaoId?: string;
  chaveOperacao: string;
  /** 0 para nova; senão a versão vigente lida. */
  versaoEsperada: number;
  data: string;
  referencia: string;
  descricao: string;
  mediacao?: string;
  dimensoes?: string[];
  proximoConvite?: string;
}

const opcional = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

export async function registrarObservacaoMisa(
  db: pg.Pool,
  sessao: SessaoPortal,
  p: PedidoObservacaoMisa,
  ambiente: Readonly<Record<string, string | undefined>> = process.env as Record<string, string | undefined>,
): Promise<{ observacaoId: string; versao: number; repetida: boolean }> {
  garantirSessaoApta(sessao);
  if (!ambiente.LARMONIA_HOMOLOGACAO_MISA?.trim()) throw erro("E-VAL", MISA_PENDENTE);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", NEGADO);
  const referencia = textoObrigatorio(p?.referencia, "Escolha a referência pedagógica.");
  const descricao = textoObrigatorio(p.descricao, "Descreva a resposta observada.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.data))) throw erro("E-VAL", "Informe a data da observação.");
  const dimensoes = Array.isArray(p.dimensoes) ? p.dimensoes.map(String) : [];
  if (
    dimensoes.length > 4 ||
    new Set(dimensoes).size !== dimensoes.length ||
    dimensoes.some((d) => !DIMENSOES_MISA.includes(d as (typeof DIMENSOES_MISA)[number]))
  )
    throw erro("E-VAL", DIMENSOES_INVALIDAS);
  const ator = sessao.profissionalId;
  return transacao(db, (tx) =>
    comChaveOperacao(tx, p.chaveOperacao, "misa.esc-08", ator, async () => {
      const j = (
        await tx.query<{ etapa: string | null }>(`SELECT etapa FROM jornada WHERE id = $1 FOR UPDATE`, [p.jornadaId])
      ).rows[0];
      if (!j || !(await professorVigenteNaJornada(tx, ator, p.jornadaId))) throw erro("E-PERM", NEGADO);
      if (!/^IM[123]$/.test(j.etapa ?? ""))
        throw erro("E-VAL", "A observação MISA é da Iniciação Musical (IM1 a IM3).");
      if (p.data > (await hoje(tx))) throw erro("E-VAL", "Informe uma data até hoje.");
      let id = p.observacaoId;
      let versao = 1;
      if (id) {
        const o = (
          await tx.query<{ autor_id: string; versao: number; jornada_id: string }>(
            `SELECT autor_id, versao, jornada_id FROM observacao_misa WHERE id::text = $1 FOR UPDATE`,
            [id],
          )
        ).rows[0];
        if (!o || o.jornada_id !== p.jornadaId) throw erro("E-PERM", NEGADO);
        if (o.autor_id !== ator) throw erro("E-PERM", "Edite apenas observações próprias.");
        if (o.versao !== p.versaoEsperada)
          throw erro("E-VER", "A observação mudou depois da leitura. Reabra antes de salvar.");
        versao = o.versao + 1;
        await tx.query(`UPDATE observacao_misa SET versao = versao + 1, atualizada_em = now() WHERE id = $1`, [id]);
      } else {
        if (p.versaoEsperada !== 0) throw erro("E-VER", "A observação mudou depois da leitura. Reabra antes de salvar.");
        id = (
          await tx.query<{ id: string }>(
            `INSERT INTO observacao_misa (jornada_id, autor_id) VALUES ($1, $2) RETURNING id`,
            [p.jornadaId, ator],
          )
        ).rows[0].id;
      }
      await tx.query(
        `INSERT INTO observacao_misa_versao (observacao_id, versao, data, etapa, referencia, descricao, mediacao, dimensoes,
           proximo_convite, autor_id)
         VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9, $10)`,
        [id, versao, p.data, j.etapa, referencia, descricao, opcional(p.mediacao), dimensoes, opcional(p.proximoConvite), ator],
      );
      await tx.query(
        `SELECT registrar_auditoria($1, 'misa.esc-08', 'observacao_misa', $2, $3, $4, 'B', $5)`,
        [ator, id, versao > 1 ? versao - 1 : null, versao, JSON.stringify({ jornada: p.jornadaId })],
      );
      await registrarEvento(tx, {
        titulo: "Observação individual registrada",
        texto: referencia,
        autorId: ator,
        operacao: "misa.esc-08",
        referenciaId: id!,
        jornadas: [p.jornadaId],
      });
      return { observacaoId: id!, versao };
    }),
  );
}
