// F2 (11/12/2026, autorizado pelo responsável) · API simulada da Formação MIL
// (F-01 a F-11) para verificadores e testes Fase 0 (sem banco).
//
// Projeta `getState().institutional` (chaves do protótipo `offer:`,
// `interest:`, `reflection:`, `application:`, `external:`,
// `external-review:`, `referral:`, `development:`) nos formatos de
// `/api/formacao/*` e grava com a mesma regra do servidor
// (src/server/servicos/formacao.ts): versão esperada, uma versão nova
// ligada à anterior. O catálogo simulado inclui as ofertas de demonstração
// do protótipo (`baseOffers`), só aqui: no servidor o catálogo vem do banco.
"use strict";

const PROF = { id: "prof-simulado", nome: "Prof(a) Marina Alves" };
const PREFIXO = {
  oferta: "offer:",
  interesse: "interest:",
  reflexao: "reflection:",
  aplicacao: "application:",
  formacao_externa: "external:",
  validacao_externa: "external-review:",
  encaminhamento: "referral:",
  sintese: "development:",
  presenca: "presence:",
  conclusao: "completion:",
  devolutiva: "feedback:",
  material: "material:",
};
const COM_OFERTA = ["interesse", "reflexao", "aplicacao", "encaminhamento", "presenca", "conclusao", "devolutiva", "material"];
const DO_PROFESSOR = ["interesse", "reflexao", "aplicacao", "formacao_externa"];

function criarApiFormacao({ load, getState, setState, autor }) {
  const REC = () => load("src/domain/records.ts");
  const SHARED = () => load("src/features/institutional/shared.tsx");
  const BASE = () => load("src/features/institutional/formation.tsx").baseOffers;
  const strip = (p) => String(p || "").split("?")[0].replace(/\/$/, "");
  const falha = (codigo, msg) => {
    const e = new Error(msg);
    e.codigo = codigo;
    return e;
  };
  const inst = (s) => REC().obj(s.institutional);

  /** Versões (da mais recente à mais antiga) de uma cadeia `previous`. */
  const versoes = (r, base) => {
    const out = [];
    for (let x = REC().obj(r); Object.keys(x).length; x = REC().obj(x.previous))
      out.push({
        ...base,
        versao: Number(x.version || 0),
        campos: Object.fromEntries(
          Object.entries(x).filter(([k, v]) => typeof v === "string" && !["at", "author"].includes(k)),
        ),
        origem: base.professorId ? "professor" : "coordenacao",
        autorNome: String(x.author || ""),
        registradoEm: String(x.at || ""),
      });
    return out;
  };
  const ofertas = (s) => {
    const base = BASE().map((o) => ({
      id: o.id,
      criadaEm: "",
      versoes: [
        {
          tipo: "oferta",
          ofertaId: o.id,
          professorId: null,
          versao: 1,
          campos: { "Título": o.name, Tipo: o.type, Objetivo: o.goal },
          origem: "coordenacao",
          autorNome: "Coordenação",
          registradoEm: "",
        },
      ],
    }));
    const criadas = Object.entries(inst(s))
      .filter(([k]) => k.startsWith("offer:"))
      .map(([k, v]) => ({ id: k.slice(6), criadaEm: "", versoes: versoes(v, { tipo: "oferta", ofertaId: k.slice(6), professorId: null }) }));
    return [...base, ...criadas];
  };
  const registros = (s) => {
    const out = [];
    for (const [k, v] of Object.entries(inst(s))) {
      const tipo = Object.keys(PREFIXO).find((t) => t !== "oferta" && k.startsWith(PREFIXO[t]));
      if (!tipo) continue;
      const resto = k.slice(PREFIXO[tipo].length);
      const ofertaId = COM_OFERTA.includes(tipo) ? resto.split(":")[0] : null;
      out.push(...versoes(v, { tipo, ofertaId, professorId: tipo === "material" ? null : PROF.id }));
    }
    return out;
  };

  function ler(rota) {
    const p = strip(rota);
    const s = getState();
    const extra = { anexos: [], ministrantes: [] };
    if (p === "/api/formacao") return { ofertas: ofertas(s), registros: registros(s), ...extra };
    if (p === "/api/formacao/gestao")
      return { ofertas: ofertas(s), professores: [PROF], profissionais: [PROF], registros: registros(s), ...extra };
    if (/^\/api\/formacao\/professores\/[^/]+$/.test(p))
      return { professor: PROF, ofertas: ofertas(s), registros: registros(s), ...extra };
    if (p === "/api/formacao/ministrante") return { ofertas: [], participantes: [], registros: [], ...extra };
    return undefined;
  }

  const trata = (rota) =>
    ["/api/formacao/registros", "/api/formacao/ofertas", "/api/formacao/ministrante", "/api/formacao/anexos"].includes(strip(rota));

  async function enviar(rota, c) {
    const p = strip(rota);
    const s = getState();
    const SH = SHARED();
    if (p === "/api/formacao/ofertas") {
      const id = REC().uid();
      setState(SH.saveRecord(s, "offer:" + id, c.campos || {}, autor, undefined));
      return { ofertaId: id, versao: 1, repetida: false };
    }
    if (p === "/api/formacao/registros") {
      const tipo = c.tipo;
      if (!PREFIXO[tipo]) throw falha("E-VAL", "Tipo de registro inválido.");
      const prof = DO_PROFESSOR.includes(tipo) ? "" : c.professorId || "";
      const chave =
        PREFIXO[tipo] +
        (["encaminhamento", "presenca", "conclusao", "devolutiva"].includes(tipo)
          ? c.ofertaId + ":" + prof
          : ["oferta", "interesse", "reflexao", "aplicacao", "material"].includes(tipo)
            ? c.ofertaId
            : DO_PROFESSOR.includes(tipo)
              ? "eu"
              : prof);
      const atual = inst(s)[chave];
      if (Number(REC().obj(atual).version || 0) !== Number(c.versaoEsperada))
        throw falha("E-VER", "O registro mudou depois da leitura. Confira o histórico de versões.");
      const quem = DO_PROFESSOR.includes(tipo) ? PROF.nome : autor;
      setState(SH.saveRecord(s, chave, c.campos || {}, quem, atual));
      return { versao: Number(REC().obj(atual).version || 0) + 1, repetida: false };
    }
    return { repetida: false };
  }

  return { ler, trata, enviar };
}

module.exports = { criarApiFormacao };
