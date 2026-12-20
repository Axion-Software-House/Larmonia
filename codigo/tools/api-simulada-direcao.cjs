// F2 (10/12/2026, autorizado pelo responsável) · API simulada da Direção para
// os verificadores e a Fase 0, sem banco e sem navegador.
//
// As telas D ligadas ao servidor leem `/api/direcao/*` (e a fila da
// Coordenação) e gravam por `enviarApi`. Aqui as respostas são a projeção do
// estado fictício (src/data/legacy-v18.json) no formato do servidor, e cada
// gravação aplica as MESMAS funções do domínio que o servidor aplica
// (src/server/servicos/direcao/decisoes.ts: saveRecord/versão, applyDecision,
// orientFromDirection com a assinatura GOV-06; CT-15 com assertCanDecide;
// CT-14 com saveOccurrence; DEC-03 com actOnForwarding). Nenhuma regra nova:
// o objetivo é manter as asserções sobre o estado que já existiam.
//
// O servidor real está coberto em tests/fase1 (direcao-decisoes,
// direcao-hoi-conselho, coordenacao-apoio).
"use strict";

/**
 * @param {{ load: (f: string) => any, getState: () => any, setState: (s: any) => void, autor: string }} o
 */
function criarApiDirecao({ load, getState, setState, autor }) {
  const SP = () => load("src/domain/support.ts");
  const Q = () => load("src/domain/support-queue.ts");
  const IO = () => load("src/domain/institutional-overview.ts");
  const IM = () => load("src/domain/impediments.ts");
  const OC = () => load("src/domain/occurrences.ts");
  const FW = () => load("src/domain/forwarding.ts");
  const REC = () => load("src/domain/records.ts");
  const SH = () => load("src/features/institutional/shared.tsx");
  const SG = () => load("src/domain/direction-signature.ts");
  const CAT = () => load("src/data/catalog.ts");
  const PE = () => load("src/domain/people.ts");
  const TR = () => load("src/domain/transitions.ts");

  /** Erro do domínio ("E-PERM · …") com o código, como o servidor responde. */
  const comCodigo = (e) => {
    const m = /^(E-[A-Z]+)/.exec(String(e && e.message));
    if (m) e.codigo = m[1];
    else if (/mudou/.test(String(e && e.message))) e.codigo = "E-VER";
    return e;
  };
  const exec = (f) => {
    try {
      return f();
    } catch (e) {
      throw comCodigo(e);
    }
  };

  const decisoes = (s, id) =>
    IO()
      .decisionVersions(s, id)
      .map((r) => ({
        versao: Number(r.version),
        fundamentacao: String(r["Decisão e justificativa"] || ""),
        responsavel: String(r["Responsável pela continuidade"] || ""),
        proximaRevisao: String(r["Próxima revisão"] || ""),
        providencia: r["Providência solicitada à Coordenação"] ? String(r["Providência solicitada à Coordenação"]) : null,
        compartilhamento: String(r.Compartilhamento || ""),
        autorNome: String(r.author || ""),
        registradoEm: String(r.at || ""),
      }));

  const item = (s, sup) => {
    const pe = CAT().personById(sup.person);
    const req = sup.log.find((l) => l.kind === "request");
    const d = decisoes(s, sup.id)[0];
    const subj = IM().supportSubject(sup.id);
    return {
      id: sup.id,
      jornadaId: sup.person,
      pessoaNome: (pe && pe.name) || "",
      descricao: (pe && pe.instrument) || "",
      nucleoId: "",
      nucleoNome: (pe && pe.nucleus) || "",
      assunto: sup.kind,
      prioridadeProfessor: sup.priority,
      prioridadeCoordenacao: sup.coordPriority || null,
      situacao: sup.state,
      responsavel: sup.responsible || null,
      docente: (req && req.author) || null,
      ator: SP().actor(sup),
      fila: Q().queueStatus(sup),
      responsavelPrincipal: sup.holder ? { id: sup.holder.id, nome: sup.holder.name } : null,
      novidade: "",
      prazo: sup.deadline || null,
      criadoEm: (sup.log[0] && sup.log[0].at) || "",
      encaminhamento: null,
      podeAssumir: false,
      historicoEsperado: sup.log.length,
      decisao: d ? { versao: d.versao, proximaRevisao: d.proximaRevisao, registradoEm: d.registradoEm } : null,
      situacaoInstitucional: IM().bothImpeded(s, subj) ? "pendente_encaminhamento" : "aberta",
      impedidas: IM().impededDirectors(s, subj),
    };
  };

  const situacao = (s, sup) => {
    const subj = IM().supportSubject(sup.id);
    const impedidas = IM().impededDirectors(s, subj);
    const ultimo = IM().impedimentsOf(s, subj)[0];
    const ambas = IM().bothImpeded(s, subj);
    const pode = IM().canDecide(s, subj, autor);
    const pe = CAT().personById(sup.person);
    const ds = decisoes(s, sup.id);
    const sing = (s.professor && s.professor.singular && s.professor.singular[sup.person]) || null;
    return {
      pedidoId: sup.id,
      jornadaId: sup.person,
      situacaoInstitucional: ambas ? "pendente_encaminhamento" : "aberta",
      situacaoPedido: sup.state,
      historicoEsperado: sup.log.length,
      versaoDecisao: ds[0] ? ds[0].versao : 0,
      decisoes: ds,
      assunto: sup.kind,
      contexto: sup.context,
      estrategias: sup.strategies || [],
      prioridadeCoordenacao: sup.coordPriority || null,
      responsavel: sup.responsible || null,
      prazo: sup.deadline || null,
      proximoAtor: sup.nextActor || null,
      registro: sup.log,
      pessoaNome: (pe && pe.name) || "",
      descricao: (pe && pe.instrument) || "",
      nucleoNome: (pe && pe.nucleus) || "",
      titular: (pe && PE().currentTeacher(s, pe)) || null,
      trocas: TR().transitionsOfJourney(s, sup.person).length,
      singularAtivo: !!(sing && sing.active),
      situacaoId: "sit-" + sup.id,
      versaoSituacao: ultimo ? Number(ultimo.version || 0) : 0,
      impedimentos: impedidas.map((nome) => ({
        id: "imp-" + nome,
        profissionalId: nome,
        nome,
        motivo: String((ultimo && ultimo.Motivo) || ""),
        registradoPorNome: String((ultimo && ultimo.author) || ""),
        registradoEm: String((ultimo && ultimo.at) || ""),
      })),
      acionamentos: [],
      desfecho: null,
      diretoras: IM().DIRECTORS.map((nome) => ({ id: nome, nome })),
      profissionais: [],
      eu: autor,
      podeDecidir: pode,
      motivoSemDecisao: pode ? "" : ambas ? "Situação pendente de encaminhamento institucional." : IM().IMPEDED_LABEL,
      encaminhamentosDominio: FW().forwardingsOf(s, sup.id),
    };
  };

  const ocorrencias = (s) =>
    OC()
      .occurrencesOf(s)
      .map((o) => {
        const v = (r) => ({
          id: o.id,
          versao: Number(r.version),
          data: String(r.Data || ""),
          categoria: String(r.Categoria || ""),
          descricao: String(r["Descrição objetiva"] || ""),
          providencias: String(r["Providências"] || ""),
          responsavel: String(r["Responsável"] || ""),
          situacao: String(r["Situação do acompanhamento"] || ""),
          autorNome: String(r.author || ""),
          registradoEm: String(r.at || ""),
        });
        return { id: o.id, pedidoId: o.situation || null, versao: Number(o.record.version), vigente: v(o.record), anteriores: o.versions.slice(1).map(v) };
      });

  /** D-01 · as mesmas leituras de `institutional-overview.ts` sobre o estado. */
  const visao = (s) => {
    const o = IO();
    const fws = FW().forwardings(s);
    return {
      dataReferencia: REC().today,
      panorama: o.panorama(s),
      decisoes: o.decisionCount(s),
      encaminhamentos: {
        abertos: fws.filter(FW().isOpen).length,
        devolvidos: fws.filter((f) => FW().forwardingStatus(f) === "Devolvido à Direção").length,
      },
      ciclos: o.openCycles(s),
      relatorios: o.reportSummary(s),
      nivelamento: o.levelingSummary(s),
      apoio: o.supportSummary(s),
      recital: o.recitalSummary(s),
      ofertas: o.offerSummary(s).map((x) => ({
        kind: x.kind,
        upcoming: x.upcoming,
        past: x.past,
        ...(x.next ? { next: { title: String(x.next.title || ""), date: String(x.next.date || "") } } : {}),
      })),
      atencao: o.attentionItems(s).map((a) => ({
        ...a,
        person: a.person ? { name: a.person.name, instrument: a.person.instrument } : null,
      })),
    };
  };

  /** Campos da D-05 ↔ chaves do servidor (`CAMPOS_CONFIGURACAO`). */
  const CAMPOS = () => load("src/domain/direcao-servidor.ts").CAMPOS_CONFIGURACAO;
  /**
   * D-04 · registros versionados da Direção (decisões e configurações) e
   * eventos: os pedagógicos do estado e os do pedido de apoio e do Singular
   * (auditoria central, só referência), como o servidor devolve.
   */
  const auditoria = (s) => {
    const inst = s.institutional || {};
    const decisoesAud = Object.keys(inst)
      .filter((k) => k.startsWith("decision:"))
      .map((k) => {
        const id = k.slice("decision:".length);
        const sup = s.supports.find((x) => x.id === id);
        const pe = sup && CAT().personById(sup.person);
        return {
          pedidoId: id,
          jornadaId: (sup && sup.person) || "",
          assunto: (sup && sup.kind) || "",
          situacaoPedido: (sup && sup.state) || "",
          pessoaNome: (pe && pe.name) || "",
          descricao: (pe && pe.instrument) || "",
          versoes: decisoes(s, id),
        };
      });
    const cadeia = [];
    for (let r = REC().obj(inst.settings); Object.keys(r).length; r = REC().obj(r.previous)) cadeia.push(r);
    const valoresDe = (r) => Object.fromEntries(CAMPOS().map(([nome, k]) => [k, String(r[nome] || "")]));
    const configuracoes = {
      versao: cadeia[0] ? Number(cadeia[0].version || 0) : 0,
      valores: cadeia[0] ? valoresDe(cadeia[0]) : {},
      vigencia: cadeia[0] ? String(cadeia[0]["Vigência"] || "") : null,
      historico: cadeia.map((r) => ({
        versao: Number(r.version || 0),
        vigencia: String(r["Vigência"] || ""),
        motivo: String(r["Motivo da alteração"] || ""),
        autorNome: String(r.author || ""),
        registradoEm: String(r.at || ""),
        valores: valoresDe(r),
      })),
    };
    const pedagogicos = (s.events || []).map((e) => ({
      id: String(e.id),
      operacao: String(e.title || "Evento"),
      entidade: "evento",
      entidadeId: String(e.id),
      versaoAntes: null,
      versaoDepois: null,
      categoria: "B",
      autorNome: e.author ? String(e.author) : null,
      registradoEm: String(e.at || ""),
    }));
    // No servidor, a orientação compartilhada pela Direção é gravada na mesma
    // operação da decisão (decisao.esc-41), que a D-04 mostra como registro
    // versionado; por isso ela não vira evento central próprio aqui.
    const semDirecao = { ...s, supports: (s.supports || []).map((x) => ({ ...x, log: (x.log || []).filter((l) => l.origin !== "direcao") })) };
    const centrais = load("src/domain/central-audit.ts")
      .centralAuditEvents(semDirecao)
      .map((e) => ({
        id: e.id,
        operacao: (e.area === "pedido" ? "apoio." : "singular.") + "evento",
        entidade: e.area === "pedido" ? "pedido_apoio" : "singular_versao",
        entidadeId: e.entityId,
        versaoAntes: null,
        versaoDepois: e.version || null,
        categoria: e.restricted ? "C1" : "B",
        autorNome: e.author || null,
        registradoEm: e.at,
        jornadaId: e.person,
        referencia: e.reference,
      }));
    const eventos = [...pedagogicos, ...centrais].sort((a, b) => b.registradoEm.localeCompare(a.registradoEm));
    return { decisoes: decisoesAud, configuracoes, eventos, limite: 2000 };
  };

  /** D-03 · concessões do estado (`access:<nome>`), no formato do servidor. */
  const concessoes = (s) => ({
    concessoes: IO()
      .concessions(s)
      .map((c) => {
        const subj = IM().accessSubject(c.name);
        const impedidas = IM().impededDirectors(s, subj);
        const ultimo = IM().impedimentsOf(s, subj)[0];
        const pode = IM().canDecide(s, subj, autor);
        return {
          id: c.name,
          beneficiario: { id: c.name, nome: c.name },
          solicitante: null,
          aprovador: null,
          versao: Number(c.record.version || 1),
          versoes: c.versions.map((r) => ({
            versao: Number(r.version || 1),
            papel: r.Papel ? String(r.Papel) : null,
            escopo: String(r.Escopo || ""),
            justificativa: String(r.Justificativa || ""),
            inicio: String(r["Início"] || ""),
            fim: String(r["Expiração"] || ""),
            situacao: String(r["Situação"] || ""),
            autorNome: String(r.author || ""),
            registradoEm: String(r.at || ""),
            encerradaEm: null,
          })),
          situacaoInstitucional: IM().bothImpeded(s, subj) ? "pendente_encaminhamento" : "aberta",
          impedimentos: impedidas.map((nome) => ({
            id: "imp-" + nome,
            profissionalId: nome,
            nome,
            motivo: String((ultimo && ultimo.Motivo) || ""),
            registradoPorNome: String((ultimo && ultimo.author) || ""),
            registradoEm: String((ultimo && ultimo.at) || ""),
          })),
          podeDecidir: pode,
          motivoSemDecisao: pode ? "" : IM().IMPEDED_LABEL,
          versaoSituacao: ultimo ? Number(ultimo.version || 0) : 0,
        };
      }),
    diretoras: IM().DIRECTORS.map((nome) => ({ id: nome, nome })),
    eu: autor,
  });
  const camposConcessao = (c) => ({
    Papel: c.papel,
    Escopo: c.escopo,
    Início: c.inicio,
    Expiração: c.fim,
    Situação: c.situacao,
    Justificativa: c.justificativa,
  });

  function ler(p) {
    const s = getState();
    let m;
    if (p === "/api/direcao/visao/") return visao(s);
    if (p === "/api/direcao/concessoes/") return concessoes(s);
    // Destinatários: os nomes já usados nas concessões e nas pessoas fictícias.
    if (p === "/api/direcao/profissionais/")
      return IO()
        .concessions(s)
        .map((c) => ({ id: c.name, nome: c.name }));
    if (p === "/api/direcao/auditoria/") return auditoria(s);
    if (p === "/api/sessao/") return { autenticado: true, competencias: ["direcao"] };
    if (p === "/api/direcao/situacoes/") return s.supports.map((x) => item(s, x));
    if ((m = /^\/api\/direcao\/situacoes\/([^/]+)\/$/.exec(p))) {
      const sup = s.supports.find((x) => x.id === m[1]);
      return sup && situacao(s, sup);
    }
    if (p === "/api/direcao/ocorrencias/") return ocorrencias(s);
    if (p === "/api/direcao/designacoes/") return [];
    return undefined;
  }

  /** Rotas de gravação atendidas (as demais seguem o comportamento de quem chama). */
  function trata(p) {
    return /^\/api\/direcao\/(situacoes\/[^/]+\/(decisao|impedimento)|ocorrencias|designacoes|concessoes(\/[^/]+\/(versao|impedimento))?)\/$/.test(p) ||
      /^\/api\/coordenacao\/encaminhamentos\/[^/]+\/ato\/$/.test(p);
  }

  function enviar(p, c) {
    const s = getState();
    let m;
    if ((m = /^\/api\/direcao\/situacoes\/([^/]+)\/decisao\/$/.exec(p))) {
      const id = m[1];
      const key = "decision:" + id;
      const sup = s.supports.find((x) => x.id === id);
      return exec(() => {
        // CT-15: impedida (ou as duas) não decide.
        IM().assertCanDecide(s, IM().supportSubject(id), autor);
        const atual = SH().data(s)[key];
        const versaoAtual = Number(REC().obj(atual).version || 0);
        const esperado = Number(c.versaoEsperada) === versaoAtual ? atual : { version: c.versaoEsperada };
        const especifica = c.compartilhamento === "Orientação específica ao professor";
        const valores = {
          "Decisão e justificativa": c.fundamentacao,
          "Responsável pela continuidade": c.responsavel,
          "Próxima revisão": c.proximaRevisao,
          "Providência solicitada à Coordenação": c.providencia || "",
          Compartilhamento: c.compartilhamento,
          "Orientação compartilhável": especifica ? c.orientacao || "" : "",
        };
        const salvo = SH().saveRecord(s, key, valores, autor, esperado);
        const reg = REC().obj(SH().data(salvo)[key]);
        const depois = FW().applyDecision(salvo, {
          supportId: id,
          person: sup.person,
          decisionKey: key,
          decisionVersion: Number(reg.version),
          request: c.providencia || "",
          responsible: c.responsavel || "",
          due: c.proximaRevisao || "",
          at: String(reg.at),
          author: autor,
        });
        if (!especifica) return setState(depois), { versao: reg.version };
        if (!String(c.orientacao || "").trim()) throw Error("E-VAL · Escreva a orientação que será compartilhada.");
        setState(
          SP().orientFromDirection(
            depois,
            id,
            {
              text: c.orientacao,
              at: REC().stamp(),
              author: autor,
              purpose: c.finalidade,
              ...SG().signatureFields(c.identificar, autor),
            },
            Number.isInteger(c.historicoEsperado) ? c.historicoEsperado : -1,
          ),
        );
        return { versao: reg.version };
      });
    }
    if ((m = /^\/api\/direcao\/situacoes\/([^/]+)\/impedimento\/$/.exec(p))) {
      const subj = IM().supportSubject(m[1]);
      return exec(() => {
        const atual = s.institutional && s.institutional["impediment:" + subj];
        setState(
          IM().registerImpediment(
            s,
            {
              subject: subj,
              impeded: [c.profissionalId],
              reason: c.motivo,
              date: REC().today,
              form: c.profissionalId === autor ? IM().SELF_DECLARED : IM().BY_DIRECTION,
            },
            autor,
            atual,
          ),
        );
        return { repetida: false };
      });
    }
    if (p === "/api/direcao/concessoes/" || p === "/api/concessoes/solicitar/") {
      return exec(() => {
        setState(SH().saveRecord(s, "access:" + c.beneficiarioId, camposConcessao(c), autor, undefined));
        return {
          concessaoId: c.beneficiarioId,
          situacao: p === "/api/concessoes/solicitar/" ? "Solicitada" : "Ativo",
          repetida: false,
        };
      });
    }
    if ((m = /^\/api\/direcao\/concessoes\/([^/]+)\/versao\/$/.exec(p))) {
      const nome = decodeURIComponent(m[1]);
      return exec(() => {
        // CT-15: nova versão é decisão; a impedida recebe E-PERM.
        IM().assertCanDecide(s, IM().accessSubject(nome), autor);
        const atual = SH().data(s)["access:" + nome];
        const esperado = Number(c.versaoEsperada) === Number(REC().obj(atual).version || 0) ? atual : { version: c.versaoEsperada };
        setState(SH().saveRecord(s, "access:" + nome, camposConcessao(c), autor, esperado));
        return { versao: Number(REC().obj(atual).version || 0) + 1, repetida: false };
      });
    }
    if ((m = /^\/api\/direcao\/concessoes\/([^/]+)\/impedimento\/$/.exec(p))) {
      const subj = IM().accessSubject(decodeURIComponent(m[1]));
      return exec(() => {
        const atual = s.institutional && s.institutional["impediment:" + subj];
        setState(
          IM().registerImpediment(
            s,
            { subject: subj, impeded: [c.profissionalId], reason: c.motivo, date: REC().today, form: c.profissionalId === autor ? IM().SELF_DECLARED : IM().BY_DIRECTION },
            autor,
            atual,
          ),
        );
        return { repetida: false };
      });
    }
    if (p === "/api/direcao/ocorrencias/") {
      return exec(() => {
        const atual = c.ocorrenciaId ? OC().occurrencesOf(s).find((o) => o.id === c.ocorrenciaId) : undefined;
        const esperado = atual && Number(c.versaoEsperada) === Number(atual.record.version) ? atual.record : atual ? { version: c.versaoEsperada } : undefined;
        setState(
          OC().saveOccurrence(s, {
            id: c.ocorrenciaId,
            situation: c.pedidoId,
            values: {
              Data: c.data,
              Categoria: c.categoria,
              "Descrição objetiva": c.descricao,
              Providências: c.providencias,
              Responsável: c.responsavel,
              "Situação do acompanhamento": c.situacao,
            },
            author: autor,
            direction: true,
            expected: esperado,
          }),
        );
        return { repetida: false };
      });
    }
    if ((m = /^\/api\/coordenacao\/encaminhamentos\/([^/]+)\/ato\/$/.exec(p))) {
      return exec(() => {
        setState(
          FW().actOnForwarding(s, m[1], c.acao, {
            at: REC().stamp(),
            author: autor,
            origin: c.atuacao === "direcao" ? "direcao" : "coordenacao",
            text: c.texto || "",
            expectedEvents: Number(c.eventosEsperados),
          }),
        );
        return { repetida: false };
      });
    }
    return undefined;
  }

  return { ler, trata, enviar };
}

module.exports = { criarApiDirecao };
