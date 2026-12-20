/**
 * D-02 · CT-21 · ESC-82..84 · Leitura dos instrumentos de designação
 * excepcional registrados no servidor (só a Direção).
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";
import { NEGADO } from "../coordenacao/comum.ts";

export interface InstrumentoDesignacaoLido {
  id: string;
  referenciaAto: string;
  designado: { id: string; nome: string };
  suplente: { id: string; nome: string } | null;
  competenciasAutorizadas: string[];
  tiposSituacao: string[];
  limites: string;
  fundamento: string;
  inicio: string;
  fim: string;
  estado: string;
  vigenteHoje: boolean;
  autorNome: string;
  registradoEm: string;
}

export async function listarInstrumentosDesignacao(
  db: pg.Pool,
  sessao: SessaoPortal,
): Promise<InstrumentoDesignacaoLido[]> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "direcao")) throw erro("E-PERM", NEGADO);
  const r = await db.query<{
    id: string;
    referenciaAto: string;
    designadoId: string;
    designadoNome: string;
    suplenteId: string | null;
    suplenteNome: string | null;
    competenciasAutorizadas: string[];
    tiposSituacao: string[];
    limites: string;
    fundamento: string;
    inicio: string;
    fim: string;
    estado: string;
    vigenteHoje: boolean;
    autorNome: string;
    registradoEm: string;
  }>(
    `SELECT i.id, i.referencia_ato AS "referenciaAto",
            i.designado_id AS "designadoId", d.nome_exibicao AS "designadoNome",
            i.suplente_id AS "suplenteId", s.nome_exibicao AS "suplenteNome",
            i.competencias_autorizadas AS "competenciasAutorizadas",
            i.tipos_situacao AS "tiposSituacao",
            i.limites, i.fundamento, i.inicio::text AS inicio, i.fim::text AS fim,
            i.estado,
            (i.estado = 'vigente' AND i.inicio <= larmonia_hoje() AND i.fim >= larmonia_hoje()) AS "vigenteHoje",
            a.nome_exibicao AS "autorNome",
            to_char(i.registrado_em AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "registradoEm"
       FROM instrumento_designacao i
       JOIN profissional d ON d.id = i.designado_id
       LEFT JOIN profissional s ON s.id = i.suplente_id
       JOIN profissional a ON a.id = i.autor_id
      ORDER BY "vigenteHoje" DESC, i.registrado_em DESC`,
  );
  return r.rows.map(
    ({ designadoId, designadoNome, suplenteId, suplenteNome, ...rest }) => ({
      ...rest,
      designado: { id: designadoId, nome: designadoNome },
      suplente: suplenteId ? { id: suplenteId, nome: suplenteNome ?? "" } : null,
    }),
  );
}
