// F2 (11/12/2026, autorizado pelo responsável) · API simulada do Atendimento
// (A-01), da Área Técnica (T-01 a T-04) e dos chamados de suporte (T-04,
// P-15, S-11) para verificadores e testes Fase 0 (sem banco).
//
// Projeta `getState()` nos mesmos formatos de `/api/atendimento/*`,
// `/api/tecnico/*` e `/api/chamados/*` e grava em `state` com as mesmas
// regras do servidor (src/server/servicos/atendimento/fila.ts,
// tecnico/registros.ts e chamados.ts):
// - A-01: só as inconsistências encaminhadas ao Atendimento; o retorno
//   (situação e texto obrigatórios) é versionado em `institutional["ops:<id>"]`
//   e não muda a situação da Coordenação; encerrada não recebe retorno;
// - registros técnicos: as mesmas chaves do protótipo ("sync-plan",
//   "matrix-review", "recovery-plan"), versão esperada;
// - chamados: abertura, retorno técnico com versão esperada e conferência do
//   solicitante (confirmar só depois da correção).
// O Técnico não recebe nomes na T-02 (`comNomes: false`), como no servidor.
"use strict";

const ENCAMINHADA = ["Encaminhada ao Atendimento", "Aguardando Atendimento"];
const SITUACOES = ["Em conferência no Emusys", "Aguardando informação", "Correção na origem concluída"];
const REGISTROS = {
  reprocessamento: "sync-plan",
  conferencia_matriz: "matrix-review",
  verificacao_recuperacao: "recovery-plan",
};
const NOMES = {
  professor: "Prof(a) Marina Alves",
  coordenacao: "Coordenação",
  direcao: "Priscilla · Direção (demonstração)",
  atendimento: "Atendimento",
  tecnico: "Técnico",
};

function criarApiAtendimentoTecnico({ load, getState, setState, autor, getParams }) {
  const CAT = () => load("src/data/catalog.ts");
  const REC = () => load("src/domain/records.ts");
  const SHARED = () => load("src/features/institutional/shared.tsx");
  const strip = (p) => String(p || "").split("?")[0].replace(/\/$/, "");
  const query = (p) => new URLSearchParams(String(p || "").split("?")[1] || "");
  const falha = (codigo, msg) => {
    const e = new Error(msg);
    e.codigo = codigo;
    return e;
  };
  const acting = () => (getParams ? getParams().get("acting") === "direcao" : false);

  const encaminhada = (i) => i.destination === "Atendimento" || ENCAMINHADA.includes(i.state);
  const versoesOps = (s, id) => {
    const out = [];
    for (let r = REC().obj(REC().obj(s.institutional)["ops:" + id]); Object.keys(r).length; r = REC().obj(r.previous))
      out.push(r);
    return out;
  };
  const itemFila = (s, i) => {
    const p = CAT().personById(i.person);
    const fw = REC().list(i.history).filter((h) => /Encaminhar ao Atendimento/.test(String(h.action || ""))).at(-1);
    return {
      id: i.id,
      jornadaId: i.person || null,
      pessoaNome: p?.name || null,
      descricaoJornada: p?.instrument || null,
      nucleoNome: p?.nucleus || null,
      tipo: i.kind || i.issue || "Cadastro",
      nomeInformado: i.name || null,
      dataRelacionada: i.date || null,
      descricao: i.description || i.text || "",
      situacao: i.state || "Aguardando conferência",
      situacaoAtendimento: i.operationalStatus || null,
      versao: Number(i.version || 1),
      registradaEm: i.at || i.date || "",
      encaminhamento: fw ? { texto: String(fw.text || ""), autorNome: String(fw.author || ""), registradaEm: String(fw.at || "") } : null,
      retornos: versoesOps(s, i.id).map((r) => ({
        situacao: String(r["Situação"] || ""),
        texto: String(r["Retorno para a coordenação"] || ""),
        origem: "atendimento",
        autorNome: String(r.author || ""),
        registradoEm: String(r.at || ""),
      })),
    };
  };
  const ticket = (t, proprio) => ({
    id: String(t.id),
    area: String(t.requester || "professor"),
    solicitanteNome: String(t.author || ""),
    proprio,
    assunto: String(t.kind || ""),
    tela: String(t.screen || ""),
    ocorrido: String(t.occurredAt || ""),
    texto: String(t.text || ""),
    situacao: String(t.state || ""),
    versao: Number(t.version || 0),
    registradoEm: String(t.at || t.date || ""),
    atualizadoEm: String(t.updatedAt || t.at || ""),
    eventos: REC().list(t.history).map((h) => ({
      acao: String(h.action || ""),
      texto: String(h.text || ""),
      situacaoDepois: String(h.state || ""),
      origem: String(h.author) === "Técnico" ? "tecnico" : "solicitante",
      autorNome: String(h.author || ""),
      registradoEm: String(h.at || ""),
    })),
    // Legado do protótipo (complementos de chamados antigos), só exibição.
    ...(t.complements ? { complements: t.complements } : {}),
  });
  const registro = (s, chave) => {
    const out = [];
    for (let r = REC().obj(REC().obj(s.institutional)[chave]); Object.keys(r).length; r = REC().obj(r.previous))
      out.push({
        versao: Number(r.version || 0),
        campos: Object.fromEntries(Object.entries(r).filter(([k, v]) => typeof v === "string" && !["at", "author"].includes(k))),
        origem: "tecnico",
        autorNome: String(r.author || ""),
        registradoEm: String(r.at || ""),
      });
    return out;
  };

  function ler(rota) {
    const p = strip(rota);
    const s = getState();
    if (p === "/api/atendimento/fila") return (s.inconsistencies || []).filter(encaminhada).map((i) => itemFila(s, i));
    if (p === "/api/chamados") {
      const q = query(rota);
      const todos = q.get("todos") === "1";
      const area = q.get("area") || "professor";
      const lista = REC().list(s.professor && s.professor.supportTickets);
      return {
        podeResponder: todos,
        chamados: (todos ? lista : lista.filter((t) => String(t.requester || "professor") === area)).map((t) =>
          ticket(t, todos ? String(t.requester || "professor") === "direcao" : true),
        ),
      };
    }
    let m = /^\/api\/tecnico\/registros\/([a-z_]+)$/.exec(p);
    if (m && REGISTROS[m[1]]) return { tipo: m[1], versoes: registro(s, REGISTROS[m[1]]) };
    if (p === "/api/tecnico/integracao")
      return {
        ativacao: { ativo: false, descricao: "Fora de produção: credencial real não é usada (adendo técnico, §5)." },
        ultimaExecucao: null,
        execucoes: { total: 0, comFalha: 0, limitadas: 0 },
        eventos: { recebidos: 0, processados: 0, falhas: 0 },
        divergencias: { abertas: 0, conferidas: 0 },
        matriculas: { total: 0, releituraPendente: 0 },
      };
    if (p === "/api/tecnico/vinculos")
      return {
        comNomes: false,
        pessoas: CAT().people.map((x) => ({
          pessoaId: x.id,
          vinculo: null,
          matriculas: [],
          jornadas: [{ id: x.id, nucleoNome: x.nucleus, disciplinaEmusysId: null }],
        })),
      };
    if (p === "/api/tecnico/matrizes") return [];
    if (p === "/api/tecnico/funcionamento") {
      const lista = REC().list(s.professor && s.professor.supportTickets);
      const n = (f) => lista.filter(f).length;
      const aguardando = n((t) => t.state === "Aguardando análise técnica");
      const resolvidos = n((t) => t.state === "Resolvido");
      return {
        banco: "ok",
        horaServidor: null,
        ativacao: { ativo: false, descricao: "Fora de produção." },
        ultimaExecucao: null,
        chamados: { total: lista.length, aguardando, emAndamento: lista.length - aguardando - resolvidos, resolvidos },
      };
    }
    return undefined;
  }

  const trata = (rota) => {
    const p = strip(rota);
    return (
      /^\/api\/atendimento\/inconsistencias\/[^/]+\/retorno$/.test(p) ||
      /^\/api\/tecnico\/registros\/[a-z_]+$/.test(p) ||
      p === "/api/chamados" ||
      /^\/api\/chamados\/[^/]+\/(retorno|conferencia)$/.test(p)
    );
  };

  function mudarChamado(s, id, versao, texto, autorNome, situacao, acao) {
    const lista = REC().list(s.professor.supportTickets);
    const t = lista.find((x) => x.id === id);
    if (!t) throw falha("E-PERM", "Acesso não autorizado.");
    if (Number(t.version || 0) !== Number(versao)) throw falha("E-VER", "O chamado mudou. Reabra antes de registrar.");
    if (!String(texto || "").trim()) throw falha("E-VAL", "Descreva o retorno.");
    const at = REC().stamp();
    return {
      ...s,
      professor: {
        ...s.professor,
        supportTickets: lista.map((x) =>
          x.id === id
            ? {
                ...x,
                version: Number(versao) + 1,
                state: situacao,
                updatedAt: at,
                history: [...REC().list(x.history), { text: String(texto).trim(), author: autorNome, at, state: situacao, action: acao }],
              }
            : x,
        ),
      },
    };
  }

  async function enviar(rota, c) {
    const p = strip(rota);
    const s = getState();
    let m = /^\/api\/atendimento\/inconsistencias\/([^/]+)\/retorno$/.exec(p);
    if (m) {
      const i = (s.inconsistencies || []).find((x) => x.id === m[1]);
      if (!i || !encaminhada(i)) throw falha("E-PERM", "Acesso não autorizado.");
      if (Number(i.version || 1) !== Number(c.versaoEsperada))
        throw falha("E-VER", "A inconsistência mudou depois da leitura. Confira o histórico.");
      if (i.state === "Encerrada") throw falha("E-VAL", "A inconsistência já foi encerrada pela Coordenação.");
      if (!SITUACOES.includes(c.situacao)) throw falha("E-VAL", "Escolha a situação do retorno.");
      if (!String(c.texto || "").trim()) throw falha("E-VAL", "Descreva o que foi conferido no Emusys.");
      const quem = acting() ? autor : NOMES.atendimento;
      const v = { "Situação": c.situacao, "Retorno para a coordenação": String(c.texto).trim() };
      const next = SHARED().saveRecord(s, "ops:" + i.id, v, quem, REC().obj(s.institutional)["ops:" + i.id]);
      setState({
        ...next,
        inconsistencies: REC().list(next.inconsistencies).map((x) =>
          x.id === i.id
            ? {
                ...x,
                version: Number(x.version || 1) + 1,
                operationalStatus: c.situacao,
                operationalReturn: v["Retorno para a coordenação"],
                operationalAt: REC().stamp(),
              }
            : x,
        ),
      });
      return { situacaoAtendimento: c.situacao, versao: Number(i.version || 1) + 1, repetida: false };
    }
    m = /^\/api\/tecnico\/registros\/([a-z_]+)$/.exec(p);
    if (m && REGISTROS[m[1]]) {
      const chave = REGISTROS[m[1]];
      const atual = REC().obj(s.institutional)[chave];
      if (Number(REC().obj(atual).version || 0) !== Number(c.versaoEsperada))
        throw falha("E-VER", "O registro mudou depois da leitura. Confira o histórico de versões.");
      setState(SHARED().saveRecord(s, chave, c.campos || {}, acting() ? autor : NOMES.tecnico, atual));
      return { versao: Number(REC().obj(atual).version || 0) + 1, repetida: false };
    }
    if (p === "/api/chamados") {
      const area = String(c.area || "professor");
      const t = {
        id: REC().uid(),
        requester: area,
        author: NOMES[area] || "Equipe interna",
        kind: c.assunto,
        screen: c.tela,
        occurredAt: c.ocorrido,
        text: c.texto,
        at: REC().stamp(),
        state: "Aguardando análise técnica",
        version: 1,
        history: [],
      };
      setState({ ...s, professor: { ...s.professor, supportTickets: [t, ...REC().list(s.professor.supportTickets)] } });
      return { id: t.id, versao: 1, repetida: false };
    }
    m = /^\/api\/chamados\/([^/]+)\/retorno$/.exec(p);
    if (m) {
      setState(mudarChamado(s, m[1], c.versaoEsperada, c.texto, NOMES.tecnico, c.situacao, "Retorno técnico"));
      return { repetida: false };
    }
    m = /^\/api\/chamados\/([^/]+)\/conferencia$/.exec(p);
    if (m) {
      const t = REC().list(s.professor.supportTickets).find((x) => x.id === m[1]);
      if (!t) throw falha("E-PERM", "Acesso não autorizado.");
      const quem = NOMES[String(t.requester || "professor")] || "Equipe interna";
      if (c.acao === "Confirmar solução") {
        if (!["Correção disponibilizada", "Resolvido"].includes(String(t.state)))
          throw falha("E-VAL", "Aguarde o retorno técnico antes de confirmar a solução.");
        setState(mudarChamado(s, m[1], c.versaoEsperada, c.texto, quem, "Resolvido", c.acao));
      } else setState(mudarChamado(s, m[1], c.versaoEsperada, c.texto, quem, "Aguardando análise técnica", c.acao));
      return { repetida: false };
    }
    return { repetida: false };
  }

  return { ler, trata, enviar };
}

module.exports = { criarApiAtendimentoTecnico };
