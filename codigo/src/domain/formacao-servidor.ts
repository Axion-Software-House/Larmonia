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
  | "sintese"
  | "presenca"
  | "conclusao"
  | "devolutiva"
  | "material";

export interface RegistroFormacaoServidor {
  tipo: TipoFormacaoServidor;
  ofertaId: string | null;
  professorId: string | null;
  versao: number;
  campos: Record<string, string>;
  origem: "professor" | "coordenacao" | "direcao" | "ministrante";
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

export interface AnexoFormacaoServidor {
  id: string;
  tipo: TipoFormacaoServidor;
  ofertaId: string | null;
  professorId: string | null;
  versao: number;
  nome: string;
  mime: string;
  tamanho: number;
  autorNome: string;
  registradoEm: string;
}

export interface MinistranteServidor {
  ofertaId: string;
  profissionalId: string;
  nome: string;
  inicio: string;
}

export interface FormacaoProfessorServidor {
  ofertas: OfertaFormacaoServidor[];
  registros: RegistroFormacaoServidor[];
  anexos: AnexoFormacaoServidor[];
  ministrantes: MinistranteServidor[];
  /** Professores com interesse vigente "Tenho interesse" por oferta (número). */
  inscritos?: { ofertaId: string; total: number }[];
}

export interface GestaoFormacaoServidor extends FormacaoProfessorServidor {
  professores: ProfessorFormacaoServidor[];
  /** Profissionais com conta ativa, que podem ser designados ministrantes. */
  profissionais: ProfessorFormacaoServidor[];
}

export interface DesenvolvimentoServidor extends FormacaoProfessorServidor {
  professor: ProfessorFormacaoServidor;
}

export interface AreaMinistranteServidor extends FormacaoProfessorServidor {
  participantes: (ProfessorFormacaoServidor & { ofertaId: string })[];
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
 * registro (na tela do professor, sempre `EU`). Com vários professores
 * (gestão e ministrante, `porProfessor`), os registros de oferta e
 * professor levam também o professor (`referral:<oferta>:<professor>`).
 */
export function chaveRegistro(
  r: Pick<RegistroFormacaoServidor, "tipo" | "ofertaId" | "professorId">,
  professorKey: (id: string) => string,
  porProfessor = false,
): string {
  const p = r.professorId ? professorKey(r.professorId) : "";
  const op = r.ofertaId + (porProfessor ? ":" + p : "");
  switch (r.tipo) {
    case "oferta":
      return "offer:" + r.ofertaId;
    case "material":
      return "material:" + r.ofertaId;
    case "interesse":
      return "interest:" + op;
    case "reflexao":
      return "reflection:" + op;
    case "aplicacao":
      return "application:" + op;
    case "encaminhamento":
      return "referral:" + op;
    case "presenca":
      return "presence:" + op;
    case "conclusao":
      return "completion:" + op;
    case "devolutiva":
      return "feedback:" + op;
    case "formacao_externa":
      return "external:" + p;
    case "validacao_externa":
      return "external-review:" + p;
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
  porProfessor = false,
): Record<string, RegistroTela> {
  const grupos = new Map<string, RegistroFormacaoServidor[]>();
  for (const r of [...ofertas.flatMap((o) => o.versoes), ...registros]) {
    const k = chaveRegistro(r, professorKey, porProfessor);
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

/** Anexos de um registro (todas as versões), na ordem em que foram enviados. */
export function anexosDoRegistro(
  anexos: AnexoFormacaoServidor[],
  tipo: TipoFormacaoServidor,
  ofertaId: string | null,
  professorId?: string | null,
): AnexoFormacaoServidor[] {
  return anexos.filter(
    (a) =>
      a.tipo === tipo &&
      a.ofertaId === ofertaId &&
      (professorId === undefined || a.professorId === professorId),
  );
}

/** Ministrante vigente da oferta (ou `undefined`). */
export const ministranteDa = (ministrantes: MinistranteServidor[], ofertaId: string) =>
  ministrantes.find((m) => m.ofertaId === ofertaId);

/** Inscritos ("Tenho interesse") na oferta. */
export const inscritosNa = (inscritos: { ofertaId: string; total: number }[] | undefined, ofertaId: string) =>
  inscritos?.find((i) => i.ofertaId === ofertaId)?.total ?? 0;
