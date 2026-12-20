/**
 * S-02 · Avisos do Portal (EN-30; ESC-50; DPD20 D1): fonte única no servidor
 * para o sino do shell e a tela S-02.
 *
 * - Professor: próprias pendências e novidades (`listarPendencias`).
 * - Coordenação: pedidos de apoio que aguardam ação da Coordenação nos
 *   núcleos da sessão (`listarFila`), sem conteúdo C1, C2 ou C3.
 * - Direção: na área da Coordenação enxerga todos os núcleos; na área da
 *   Direção não inventa avisos sem fonte documental (`itens: []`).
 * - ESC-50: marca de leitura por usuário no servidor (`leitura_aviso`), sem
 *   valor de confirmação formal de recebimento (DI-02) e sem resolver a
 *   pendência subjacente.
 */
import type pg from "pg";
import type { AreaAviso, AvisoServidor, RespostaAvisosServidor } from "../../domain/avisos-servidor.ts";
import { garantirSessaoApta, temCompetencia } from "../autorizacao/politica.ts";
import { transacao } from "../db/conexao.ts";
import { erro } from "../erros.ts";
import type { SessaoPortal } from "../identidade/sessao.ts";
import { listarFila } from "./coordenacao/pedidos.ts";
import { listarPendencias } from "./professor/pendencias.ts";

const AREAS = new Set<string>(["professor", "coordenacao", "direcao"]);
const MAX_IDS = 200;
const MAX_LEN_ID = 120;

export async function listarAvisos(
  db: pg.Pool,
  sessao: SessaoPortal,
  area: unknown,
): Promise<RespostaAvisosServidor> {
  garantirSessaoApta(sessao);
  if (typeof area !== "string" || !AREAS.has(area)) {
    throw erro("E-VAL", "Área de avisos inválida.");
  }
  const areaValida = area as AreaAviso;
  const itens: AvisoServidor[] = [];

  if (areaValida === "professor") {
    if (!temCompetencia(sessao, "professor")) return { itens: [], leituras: {} };
    const { itens: pendencias } = await listarPendencias(db, sessao);
    for (const a of pendencias) {
      const [nome, ...rest] = a.nota.split(" · ");
      const meta = rest.length ? rest.join(" · ") : undefined;
      itens.push({
        id: "p:" + a.id,
        kicker: a.titulo,
        nome,
        ...(meta ? { meta } : {}),
        tela: a.tela,
        parametros: {
          j: a.jornadaId,
          ...(a.ocorrenciaId ? { o: a.ocorrenciaId } : {}),
          ...(a.pedidoId ? { s: a.pedidoId } : {}),
        },
        pendente: a.pendente,
      });
    }
  } else if (areaValida === "coordenacao") {
    if (!temCompetencia(sessao, "coordenacao") && !temCompetencia(sessao, "direcao")) {
      return { itens: [], leituras: {} };
    }
    const fila = await listarFila(db, sessao);
    for (const r of fila) {
      if (r.ator !== "Ação da coordenação") continue;
      itens.push({
        id: "c:" + r.id,
        kicker: "Pedido de apoio · " + r.situacao,
        nome: r.pessoaNome + " · " + r.descricao,
        meta: r.assunto,
        tela: "C-03",
        parametros: { s: r.id },
        pendente: true,
      });
    }
  } else {
    if (!temCompetencia(sessao, "direcao")) return { itens: [], leituras: {} };
    return { itens: [], leituras: {} };
  }

  const leituras: Record<string, string> = {};
  if (itens.length > 0) {
    const r = await db.query<{ id: string; lidaEm: string }>(
      `SELECT aviso_id AS id,
              to_char(lida_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "lidaEm"
         FROM leitura_aviso
        WHERE profissional_id = $1 AND aviso_id = ANY($2::text[])`,
      [sessao.profissionalId, itens.map((i) => i.id)],
    );
    for (const row of r.rows) leituras[row.id] = row.lidaEm;
  }

  return { itens, leituras };
}

export async function marcarAvisosLidos(
  db: pg.Pool,
  sessao: SessaoPortal,
  idsBrutos: unknown,
): Promise<{ leituras: Record<string, string> }> {
  garantirSessaoApta(sessao);
  if (!Array.isArray(idsBrutos) || idsBrutos.length === 0 || idsBrutos.length > MAX_IDS) {
    throw erro("E-VAL", "Informe ao menos um aviso válido.");
  }
  const vistos = new Set<string>();
  const ids: string[] = [];
  for (const raw of idsBrutos) {
    if (typeof raw !== "string") throw erro("E-VAL", "Informe ao menos um aviso válido.");
    const id = raw.trim();
    if (!id || id.length > MAX_LEN_ID) throw erro("E-VAL", "Informe ao menos um aviso válido.");
    if (!vistos.has(id)) {
      vistos.add(id);
      ids.push(id);
    }
  }

  const leituras = await transacao(db, async (tx) => {
    const r = await tx.query<{ id: string; lidaEm: string }>(
      `INSERT INTO leitura_aviso (profissional_id, aviso_id, lida_em)
       SELECT $1, id, CURRENT_TIMESTAMP FROM unnest($2::text[]) AS id
       ON CONFLICT (profissional_id, aviso_id) DO UPDATE SET lida_em = CURRENT_TIMESTAMP
       RETURNING aviso_id AS id,
                 to_char(lida_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "lidaEm"`,
      [sessao.profissionalId, ids],
    );
    const out: Record<string, string> = {};
    for (const row of r.rows) out[row.id] = row.lidaEm;
    return out;
  });

  return { leituras };
}
