/**
 * F2 · Contratos das respostas da Formação MIL (`/api/formacao/*`) e
 * conversão para o mapa de registros que as telas F já usam (as mesmas
 * chaves do protótipo: `offer:`, `interest:`, `reflection:`,
 * `application:`, `external:`, `external-review:`, `referral:`,
 * `development:`), com versão, data, autoria e versões anteriores. Nada aqui
 * decide regra: permissões, categoria D e versões são do servidor
 * (src/server/servicos/formacao.ts).
 */

export type TipoFormacaoServidor =
  | "oferta"
  | "interesse"
  | "reflexao"
  | "aplicacao"
  | "formacao_externa"
  | "validacao_externa"
  | "encaminhamento"
  | "sintese";

export interface RegistroFormacaoServidor {
  tipo: TipoFormacaoServidor;
  ofertaId: string | null;
  professorId: string | null;
  versao: number;
  campos: Record<string, string>;
  origem: "professor" | "coordenacao" | "direcao";
  autorNome: string;
  registradoEm: string;
}

export interface OfertaFormacaoServidor {
  id: string;
  criadaEm: string;
  /** Da mais recente à mais antiga. */
  versoes: RegistroFormacaoServidor[];
}

export interface ProfessorFormacaoServidor {
  id: string;
  nome: string;
}

export interface FormacaoProfessorServidor {
  ofertas: OfertaFormacaoServidor[];
  registros: RegistroFormacaoServidor[];
}

export interface GestaoFormacaoServidor {
  ofertas: OfertaFormacaoServidor[];
  professores: ProfessorFormacaoServidor[];
  registros: RegistroFormacaoServidor[];
}

export interface DesenvolvimentoServidor {
  professor: ProfessorFormacaoServidor;
  ofertas: OfertaFormacaoServidor[];
  registros: RegistroFormacaoServidor[];
}

export interface OfertaTela {
  id: string;
  name: string;
  type: string;
  goal: string;
}

/** Oferta no formato das telas (título, tipo e objetivo da versão vigente). */
export function ofertaComoOffer(o: OfertaFormacaoServidor): OfertaTela {
  const c = o.versoes[0]?.campos ?? {};
  return { id: o.id, name: c["Título"] || "Oferta sem título", type: c["Tipo"] || "", goal: c["Objetivo"] || "" };
}

/** Professor de quem é o registro: na tela do professor, "eu"; na gestão, o id. */
export const EU = "eu";

/**
 * Chave do protótipo para um registro. `professorKey` traduz o professor do
 * registro (na tela do professor, sempre `EU`). O encaminhamento, na
 * gestão, leva também o professor (`referral:<oferta>:<professor>`).
 */
export function chaveRegistro(
  r: Pick<RegistroFormacaoServidor, "tipo" | "ofertaId" | "professorId">,
  professorKey: (id: string) => string,
  encaminhamentoPorProfessor = false,
): string {
  const p = r.professorId ? professorKey(r.professorId) : "";
  switch (r.tipo) {
    case "oferta":
      return "offer:" + r.ofertaId;
    case "interesse":
      return "interest:" + r.ofertaId;
    case "reflexao":
      return "reflection:" + r.ofertaId;
    case "aplicacao":
      return "application:" + r.ofertaId;
    case "formacao_externa":
      return "external:" + p;
    case "validacao_externa":
      return "external-review:" + p;
    case "encaminhamento":
      return "referral:" + r.ofertaId + (encaminhamentoPorProfessor ? ":" + p : "");
    case "sintese":
      return "development:" + p;
  }
}

export type RegistroTela = Record<string, unknown>;

/**
 * Mapa chave → versão vigente, no formato do protótipo: campos de texto,
 * `version`, `at`, `author` e `previous` (a versão anterior, encadeada).
 */
export function registrosComoRecords(
  registros: RegistroFormacaoServidor[],
  ofertas: OfertaFormacaoServidor[],
  professorKey: (id: string) => string,
  encaminhamentoPorProfessor = false,
): Record<string, RegistroTela> {
  const grupos = new Map<string, RegistroFormacaoServidor[]>();
  for (const r of [...ofertas.flatMap((o) => o.versoes), ...registros]) {
    const k = chaveRegistro(r, professorKey, encaminhamentoPorProfessor);
    grupos.set(k, [...(grupos.get(k) ?? []), r]);
  }
  const out: Record<string, RegistroTela> = {};
  for (const [k, versoes] of grupos) {
    const ordenadas = [...versoes].sort((a, b) => a.versao - b.versao);
    let anterior: RegistroTela | undefined;
    for (const v of ordenadas) {
      anterior = {
        ...v.campos,
        version: v.versao,
        at: v.registradoEm,
        author: v.autorNome,
        ...(anterior ? { previous: anterior } : {}),
      };
    }
    if (anterior) out[k] = anterior;
  }
  return out;
}

/** Versão vigente de um registro do mapa (0 sem registro): a versão esperada no envio. */
export const versaoAtual = (r: RegistroTela | undefined) => Number(r?.version || 0);
