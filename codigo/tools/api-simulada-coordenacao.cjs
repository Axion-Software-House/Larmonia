// F2 · API simulada da Coordenação para verificadores e testes Fase 0 (sem banco).
// Projeta `getState()` e `src/data/catalog.ts` nos mesmos formatos de
// `/api/coordenacao/*` e aplica as funções reais do domínio sobre `state`.
"use strict";

function criarApiCoordenacao({ load, getState, setState, autor, getParams }) {
  const CAT = () => load("src/data/catalog.ts");
  const REC = () => load("src/domain/records.ts");
  const CYC = () => load("src/domain/cycles.ts");
  const CLO = () => load("src/domain/closure.ts");
  const SR = () => load("src/domain/shared-rules.ts");
  const RR = () => load("src/domain/report-rectification.ts");
  const INC = () => load("src/domain/inconsistencies.ts");
  const MUR = () => load("src/domain/mural.ts");
  const GUD = () => load("src/domain/guidance.ts");
  const PEO = () => load("src/domain/people.ts");
  const ACC = () => load("src/data/coordination-accounts.ts");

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
  const strip = (p) => String(p || "").split("?")[0].replace(/\/$/, "");
  const isDirecao = () => getParams?.().get("acting") === "direcao";
  const actingAuthor = () =>
    isDirecao() ? autor || "Priscilla · Direção (demonstração)" : "Coordenação";
  const origemAtual = () => (isDirecao() ? "direcao" : "coordenacao");

  const nucleosSessao = () => {
    const conta = ACC().COORDINATION_ACCOUNTS.find((c) => c.id === ACC().DEMO_COORDINATION_ACCOUNT);
    return isDirecao() ? ["kids", "base-musical", "formacao-musical-7"] : conta?.nuclei || ["kids", "base-musical", "formacao-musical-7"];
  };

  const relatorioItem = (s, p) => {
    const r = (s.professor?.reports || {})[p.id];
    const sitFila = CYC().reportStatus(r);
    const rotulo = r ? RR().reportStateLabel(r) : "Em elaboração";
    const deliveries = Array.isArray(r?.deliveries) ? r.deliveries : [];
    const ult = deliveries.at(-1);
    const cycles = (s.coordination?.cycles || [])
      .filter((c) => c.kind === "Relatório semestral" && (c.tasks || []).some((t) => t.pid === p.id))
      .map((c) => ({ id: c.id, nome: c.name }));
    return {
      jornadaId: p.id,
      pessoaNome: p.name,
      nucleoId: p.nucleus,
      nucleoNome: p.nucleus,
      descricao: p.instrument,
      titularNome: PEO().journeyTeacher(s, p),
      situacao: rotulo,
      situacaoNaFila: sitFila,
      versaoConteudo: Number(r?.version || 0),
      versao: Number(r?.version || 0),
      temRetificacaoPendente: !!RR().pendingRectification(r),
      ultimaEntrega: ult ? { resultado: String(ult.result || ""), data: String(ult.date || "") } : null,
      ciclos: cycles,
    };
  };

  const relatorioDetalhe = (s, id) => {
    const p = CAT().personById(id);
    if (!p) return { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
    const r = (s.professor?.reports || {})[id];
    if (!r) {
      return {
        jornadaId: id,
        pessoaNome: p.name,
        descricao: p.instrument,
        nucleoNome: p.nucleus,
        titularNome: PEO().journeyTeacher(s, p),
        situacao: "Em elaboração",
        situacaoNaFila: "Em elaboração",
        etapaRetificacao: null,
        versao: 0,
        versaoConteudo: 0,
        blocos: ["", "", "", "", ""],
        ajuste: null,
        mensagem: null,
        versoes: [],
        decisoes: [],
        retificacoes: [],
        entregas: [],
      };
    }
    const allVers = CYC().reportVersions(r);
    const stage = RR().rectificationStage(r);
    const sit = RR().reportStateLabel(r);
    const msg =
      sit === "Em retificação"
        ? RR().RECTIFICATION_DURING
        : sit === "Retificado"
          ? RR().RECTIFICATION_DONE
          : null;
    return {
      jornadaId: id,
      pessoaNome: p.name,
      descricao: p.instrument,
      nucleoNome: p.nucleus,
      titularNome: PEO().journeyTeacher(s, p),
      situacao: sit,
      situacaoNaFila: CYC().reportStatus(r),
      etapaRetificacao: stage || null,
      versao: Number(r.version || 0),
      versaoConteudo: Number(r.version || 0),
      blocos: [r.r0 || "", r.r1 || "", r.r2 || "", r.r3 || "", r.r4 || ""],
      ajuste: r.request || r.requestBlock ? { bloco: r.requestBlock || null, pedido: r.request || null } : null,
      mensagem: msg,
      versoes: allVers.map((v) => ({
        versaoConteudo: Number(v.version || 1),
        blocos: [v.r0 || "", v.r1 || "", v.r2 || "", v.r3 || "", v.r4 || ""],
        retificacao: !!v.rectification,
        autorNome: String(v.author || ""),
        data: String(v.at || ""),
      })),
      decisoes: (r.decisions || []).map((d) => ({
        versaoConteudo: Number(d.version || 1),
        acao: String(d.action || ""),
        bloco: d.block || null,
        comentario: d.comment || null,
        origem: String(d.origin || "coordenacao"),
        autorNome: String(d.author || ""),
        registradoEm: String(d.at || ""),
      })),
      retificacoes: RR()
        .rectificationHistory(r)
        .map((x) => ({
          versaoConteudo: Number(x.version || 1),
          situacaoOrigem: String(x.fromState || "Aprovado"),
          justificativa: String(x.reason || ""),
          estado: String(x.status || "Aguardando decisão"),
          comentario: x.comment || null,
          solicitadoEm: String(x.at || ""),
        })),
      entregas: (r.deliveries || []).map((e) => ({
        versaoConteudo: Number(e.version || r.version || 1),
        meio: String(e.medium || ""),
        data: String(e.date || ""),
        responsavel: String(e.owner || ""),
        resultado: String(e.result || ""),
        observacao: String(e.note || ""),
      })),
    };
  };

  const inconsistenciaItem = (s, i) => {
    const p = i.person ? CAT().personById(i.person) : null;
    const ops = (s.institutional || {})[`ops:${i.id}`];
    const hist = [];
    if (Array.isArray(i.history)) {
      for (const h of i.history) {
        hist.push({
          acao: String(h.action || "Ação"),
          texto: String(h.text || h.note || ""),
          situacaoAntes: String(h.from || i.state || ""),
          situacaoDepois: String(h.to || i.state || ""),
          origem: h.origin === "direcao" ? "direcao" : "coordenacao",
          autorNome: String(h.author || "Coordenação"),
          registradaEm: String(h.at || i.at || ""),
        });
      }
    }
    if (ops) {
      hist.push({
        acao: "Retorno do Atendimento",
        texto: String(ops["Retorno para a coordenação"] || ""),
        situacaoAntes: i.state || "",
        situacaoDepois: i.state || "",
        origem: "coordenacao",
        autorNome: String(ops.author || "Atendimento"),
        registradaEm: String(ops.at || ""),
      });
    }
    return {
      id: i.id,
      jornadaId: i.person || null,
      pessoaNome: p?.name || i.name || null,
      nucleoId: p?.nucleus || null,
      nucleoNome: p?.nucleus || null,
      descricaoJornada: p?.instrument || null,
      tipo: i.kind || i.issue || "Cadastro",
      nomeInformado: i.name || null,
      dataRelacionada: i.date || null,
      descricao: i.description || i.text || "",
      situacao: i.state || "Aguardando conferência",
      destino: i.destination || null,
      devolutiva: i.response || null,
      conferidaEm: i.checkedAt || null,
      situacaoAtendimento: ops ? String(ops["Situação"] || "") : i.operationalStatus || null,
      autorNome: i.author || "Professor",
      versao: Number(i.version || 1),
      registradaEm: i.at || i.date || "",
      historico: hist,
    };
  };

  const cicloItem = (s, c) => {
    const ts = (c.tasks || []).map((t) => {
      const p = CAT().personById(t.pid);
      const st = CLO().taskStatus(s, t);
      return {
        id: t.id,
        jornadaId: t.pid,
        pessoaNome: p?.name || t.pid,
        nucleoId: p?.nucleus || "",
        descricao: p?.instrument || "",
        titularNome: p ? PEO().journeyTeacher(s, p) : null,
        situacao: st,
        analise: t.review
          ? {
              situacao: String(t.review.decision || ""),
              versao: Number(t.review.version || 1),
              nota: t.review.note || null,
              dimensao: t.review.dimension || null,
            }
          : null,
        versao: Number(t.version || 1),
      };
    });
    const cnt = CYC().cycleCounts(s, c);
    return {
      id: c.id,
      tipo: c.kind,
      nome: c.name,
      prazo: c.deadline,
      situacao: c.state,
      versao: Number(c.version || 1),
      contagem: {
        total: cnt.total,
        aguardando: cnt.waiting,
        emAnalise: cnt.review,
        devolvidas: cnt.returned,
        concluidas: cnt.done,
      },
      tarefas: ts,
      historico: (c.history || []).map((h) => ({
        versao: Number(h.version || 1),
        acao: String(h.action || ""),
        prazo: String(h.deadline || c.deadline),
        motivo: h.reason || null,
        autorNome: String(h.author || "Coordenação"),
      })),
    };
  };

  const orientacoesLista = (s) => {
    const ID_NUCLEO = {
      "Iniciação Musical": "kids",
      KIDS: "kids",
      "Base Musical": "base-musical",
      "Formação Musical": "formacao-musical-7",
      "Formação Musical 7+": "formacao-musical-7",
    };
    return Object.entries(s.professor?.guidance || {}).map(([id, g]) => {
      const p = g.person && g.person !== "Todos" ? CAT().personById(g.person) : null;
      return {
        id,
        nucleoId: ID_NUCLEO[g.nucleus] || g.nucleus || "Todos",
        nucleoNome: g.nucleus || "Todos",
        etapa: g.stage && g.stage !== "Todas" ? g.stage : null,
        disciplinaEmusysId: g.instrument && g.instrument !== "Todas" ? g.instrument : null,
        jornadaId: p ? p.id : null,
        pessoaNome: p ? p.name : null,
        versao: Number(g.version || 1),
        titulo: g.title || null,
        texto: String(g.text || ""),
        origem: g.origin || "coordenacao",
        autorNome: String(g.author || "Coordenação"),
        registradoEm: String(g.at || ""),
      };
    });
  };

  const muralLista = (s) => {
    return MUR()
      .publications(s)
      .map((p) => ({
        id: p.key,
        categoria: String(p.category || ""),
        titulo: String(p.title || ""),
        descricao: String(p.description || ""),
        situacao: String(p.status || "Rascunho"),
        inicio: p.start || null,
        fim: p.end || null,
        publicoProfissionalId: p.audience && p.audience !== "Todos os professores" ? p.audience : null,
        publicoNome: p.audience && p.audience !== "Todos os professores" ? p.audience : null,
        prioridade: String(p.priority || "Normal"),
        ordem: Number(p.order || 0),
        acaoTexto: p.cta || null,
        acaoDestino: p.destination || null,
        versao: Number(p.version || 1),
        origem: p.origin || "coordenacao",
        autorNome: String(p.author || "Coordenação"),
        registradoEm: String(p.at || ""),
      }));
  };

  const jornadasLista = (s) => {
    return {
      dataReferencia: REC().today,
      jornadas: CAT().people.map((p) => ({
        id: p.id,
        versao: 1,
        pessoaId: p.personRef || p.id,
        pessoaNome: p.name,
        nucleoId: p.nucleus,
        nucleoNome: p.nucleus,
        descricao: p.instrument,
        etapa: p.stage || null,
        disciplinaEmusysId: p.instrument,
        titular: { id: p.teacher || "titular", nome: PEO().journeyTeacher(s, p), desde: "2026-02-01" },
        substitutoAtual: null,
        momentoAtual: null,
        proximaAula: null,
        formatosAula: ["Individual"],
        acompanhamentos: {
          apoiosAbertos: 0,
          singularAtivo: !!(s.professor?.singular || {})[p.id]?.active,
          singularNivel: null,
          relatorioSituacao: "Em elaboração",
          inconsistenciasAbertas: 0,
        },
      })),
    };
  };

  const professoresLista = (s) => {
    const nomes = [...new Set(CAT().people.map((p) => PEO().journeyTeacher(s, p)).filter(Boolean))];
    return {
      dataReferencia: REC().today,
      professores: nomes.map((nome, idx) => ({
        id: `prof-${idx}`,
        nome,
        jornadas: [],
        acompanhamentos: {
          apoiosAbertos: 0,
          relatoriosEmAnalise: 0,
          inconsistenciasAbertas: 0,
          orientacoesAguardandoRetorno: 0,
          singularAtivos: 0,
        },
        transicoes: [],
      })),
      todosDocentes: nomes.map((nome, idx) => ({ id: `prof-${idx}`, nome })),
    };
  };

  const ler = (rota) => {
    const p = strip(rota);
    const s = getState();
    if (p === "/api/sessao") {
      return {
        autenticado: true,
        profissionalId: "coord-demo",
        nome: actingAuthor(),
        competencias: isDirecao() ? ["direcao", "coordenacao"] : ["coordenacao"],
        nucleosVigentes: nucleosSessao(),
      };
    }
    if (p === "/api/coordenacao/relatorios") {
      return CAT().people.filter((x) => !x.other).map((x) => relatorioItem(s, x));
    }
    let m = /^\/api\/coordenacao\/relatorios\/([^/]+)$/.exec(p);
    if (m) return relatorioDetalhe(s, m[1]);
    if (p === "/api/coordenacao/inconsistencias") {
      return (s.inconsistencies || []).map((i) => inconsistenciaItem(s, i));
    }
    if (p === "/api/integracao/divergencias") {
      return { divergencias: [] };
    }
    if (p === "/api/coordenacao/ciclos") {
      return (s.coordination?.cycles || []).map((c) => cicloItem(s, c));
    }
    m = /^\/api\/coordenacao\/ciclos\/([^/]+)$/.exec(p);
    if (m) {
      const c = (s.coordination?.cycles || []).find((x) => x.id === m[1]);
      return c ? cicloItem(s, c) : { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
    }
    if (p === "/api/coordenacao/orientacoes") return orientacoesLista(s);
    if (p === "/api/coordenacao/mural") return muralLista(s);
    if (p === "/api/coordenacao/jornadas") return jornadasLista(s);
    if (p === "/api/coordenacao/professores") return professoresLista(s);
    return undefined;
  };

  const trata = (rota) => {
    const p = strip(rota);
    return (
      /^\/api\/coordenacao\/relatorios\/[^/]+\/(decisao|retificacao|entrega)$/.test(p) ||
      /^\/api\/coordenacao\/inconsistencias\/[^/]+\/acao$/.test(p) ||
      p === "/api/coordenacao/ciclos" ||
      /^\/api\/coordenacao\/ciclos\/[^/]+\/alteracao$/.test(p) ||
      /^\/api\/coordenacao\/ciclos\/tarefas\/[^/]+\/analise$/.test(p) ||
      p === "/api/coordenacao/orientacoes" ||
      p === "/api/coordenacao/mural"
    );
  };

  const enviar = (rota, corpo) =>
    exec(() => {
      const p = strip(rota);
      let s = getState();
      const author = actingAuthor();
      const origin = origemAtual();
      const today = REC().today;

      let m = /^\/api\/coordenacao\/relatorios\/([^/]+)\/decisao$/.exec(p);
      if (m) {
        const pid = m[1];
        const r = (s.professor?.reports || {})[pid];
        if (Number(r?.version || 0) !== Number(corpo.versaoEsperada)) {
          throw new Error("E-VER · O relatório mudou depois da leitura.");
        }
        const vals = {
          action: corpo.acao === "Aprovar" ? "Aprovar esta versão" : "Solicitar ajuste",
          block: corpo.bloco || "",
          comment: corpo.comentario || "",
        };
        const next =
          RR().reportStateLabel(r) === "Em retificação"
            ? RR().decideRectifiedVersion(s, pid, r, vals, author)
            : SR().decideReport(s, pid, r, vals, author);
        setState(next);
        return { situacao: RR().reportStateLabel(next.professor.reports[pid]), versao: next.professor.reports[pid].version, repetida: false };
      }

      m = /^\/api\/coordenacao\/relatorios\/([^/]+)\/retificacao$/.exec(p);
      if (m) {
        const pid = m[1];
        const r = (s.professor?.reports || {})[pid];
        if (Number(r?.version || 0) !== Number(corpo.versaoEsperada)) {
          throw new Error("E-VER · O relatório mudou depois da leitura.");
        }
        const next = RR().decideRectification(
          s,
          pid,
          r,
          { action: corpo.acao, comment: corpo.comentario || "" },
          author,
        );
        setState(next);
        return { situacao: RR().reportStateLabel(next.professor.reports[pid]), versao: next.professor.reports[pid].version, repetida: false };
      }

      m = /^\/api\/coordenacao\/relatorios\/([^/]+)\/entrega$/.exec(p);
      if (m) {
        const pid = m[1];
        const r = (s.professor?.reports || {})[pid];
        if (Number(r?.version || 0) !== Number(corpo.versaoEsperada)) {
          throw new Error("E-VER · O relatório mudou depois da leitura.");
        }
        if (!corpo.data || corpo.data > today) throw new Error("E-VAL · Data da entrega inválida.");
        const delivery = {
          version: r.version,
          medium: corpo.meio,
          date: corpo.data,
          owner: corpo.responsavel,
          result: corpo.resultado,
          note: corpo.observacao,
        };
        const nextReport = { ...r, deliveries: [...(r.deliveries || []), delivery] };
        const next = { ...s, professor: { ...s.professor, reports: { ...s.professor.reports, [pid]: nextReport } } };
        setState(next);
        return { situacaoNaFila: CYC().reportStatus(nextReport), versao: nextReport.version, repetida: false };
      }

      m = /^\/api\/coordenacao\/inconsistencias\/([^/]+)\/acao$/.exec(p);
      if (m) {
        const id = m[1];
        const list = s.inconsistencies || [];
        const i = list.find((x) => x.id === id);
        if (!i) throw new Error("E-PERM · Acesso não autorizado.");
        if (Number(i.version || 1) !== Number(corpo.versaoEsperada)) {
          throw new Error("E-VER · A inconsistência mudou depois da leitura.");
        }
        const texto = String(corpo.texto || "").trim();
        if (!texto) throw new Error("E-VAL · Escreva o encaminhamento ou a devolutiva.");
        const ops = (s.institutional || {})[`ops:${id}`];
        const opStatus = (ops && ops["Situação"]) || i.operationalStatus;
        let nextState = i.state;
        let synced = !!i.synced;
        if (corpo.acao === "Encaminhar ao Atendimento") {
          nextState = "Encaminhada ao Atendimento";
        } else if (corpo.acao === "Confirmar sincronização") {
          if (opStatus !== "Correção na origem concluída") {
            throw new Error("E-VAL · É necessário o retorno da correção na origem e a conferência no portal.");
          }
          if (!corpo.conferidaNoPortal) throw new Error("E-VAL · Confirme que a informação foi conferida no portal.");
          synced = true;
          nextState = "Devolutiva disponível";
        } else if (corpo.acao === "Encerrar após conferência") {
          if (!synced) throw new Error("E-VAL · Confirme a sincronização antes de encerrar.");
          nextState = "Encerrada";
        } else if (corpo.acao === "Reabrir") {
          nextState = "Em análise";
        } else {
          nextState = "Devolutiva disponível";
        }
        const nextItem = {
          ...i,
          state: nextState,
          synced,
          response: texto,
          version: Number(i.version || 1) + 1,
          history: [
            ...(i.history || []),
            { action: corpo.acao, text: texto, from: i.state, to: nextState, origin, author, at: today },
          ],
        };
        const next = { ...s, inconsistencies: list.map((x) => (x.id === id ? nextItem : x)) };
        setState(next);
        return { situacao: nextState, versao: nextItem.version, repetida: false };
      }

      if (p === "/api/coordenacao/ciclos") {
        const nome = String(corpo.nome || "").trim();
        if (!nome || !corpo.prazo) throw new Error("E-VAL · Informe nome e prazo.");
        const elegiveis = CAT().people.filter(
          (x) =>
            !x.other &&
            (corpo.tipo !== "Revisão do mapa" || !/IM[123]/.test(x.nucleus || "")) &&
            (!corpo.jornadaId || x.id === corpo.jornadaId),
        );
        if (!elegiveis.length) throw new Error("E-VAL · Selecione jornadas compatíveis com a atividade.");
        const cid = "cycle-" + REC().uid();
        const cycle = {
          id: cid,
          kind: corpo.tipo,
          name: nome,
          deadline: corpo.prazo,
          state: "Aberto",
          version: 1,
          tasks: elegiveis.map((x, idx) => ({
            id: `${cid}-t-${idx}`,
            pid: x.id,
            kind: corpo.tipo,
            baseline: REC().taskVersion(s, x.id, corpo.tipo),
            version: 1,
          })),
          history: [{ version: 1, action: "Abertura", deadline: corpo.prazo, author, at: today }],
        };
        const next = {
          ...s,
          coordination: { ...s.coordination, cycles: [...(s.coordination?.cycles || []), cycle] },
        };
        setState(next);
        return { cicloId: cid, tarefas: cycle.tasks.length, repetida: false };
      }

      m = /^\/api\/coordenacao\/ciclos\/([^/]+)\/alteracao$/.exec(p);
      if (m) {
        const cid = m[1];
        const cycles = s.coordination?.cycles || [];
        const c = cycles.find((x) => x.id === cid);
        if (!c) throw new Error("E-PERM · Ciclo não encontrado.");
        if (Number(c.version || 1) !== Number(corpo.versaoEsperada)) {
          throw new Error("E-VER · O ciclo mudou depois da leitura.");
        }
        if (
          corpo.acao === "Encerrar ciclo" &&
          (c.tasks || []).some((t) => CLO().taskStatus(s, t) !== "Concluído")
        ) {
          throw new Error("E-VAL · Conclua todas as atividades do ciclo antes de encerrar.");
        }
        const nextSituacao =
          corpo.acao === "Encerrar ciclo" ? "Encerrado" : corpo.acao === "Reabrir ciclo" ? "Aberto" : c.state;
        const nextC = {
          ...c,
          state: nextSituacao,
          deadline: corpo.prazo || c.deadline,
          version: Number(c.version || 1) + 1,
          history: [
            ...(c.history || []),
            { version: Number(c.version || 1) + 1, action: corpo.acao, deadline: corpo.prazo || c.deadline, reason: corpo.motivo, author, at: today },
          ],
        };
        setState({ ...s, coordination: { ...s.coordination, cycles: cycles.map((x) => (x.id === cid ? nextC : x)) } });
        return { situacao: nextC.state, versao: nextC.version, repetida: false };
      }

      m = /^\/api\/coordenacao\/ciclos\/tarefas\/([^/]+)\/analise$/.exec(p);
      if (m) {
        const tid = m[1];
        const cycles = s.coordination?.cycles || [];
        let foundCycle = null;
        let foundTask = null;
        for (const c of cycles) {
          const t = (c.tasks || []).find((x) => x.id === tid);
          if (t) {
            foundCycle = c;
            foundTask = t;
            break;
          }
        }
        if (!foundCycle || !foundTask) throw new Error("E-PERM · Tarefa não encontrada.");
        if (Number(foundTask.version || 1) !== Number(corpo.versaoEsperada)) {
          throw new Error("E-VER · A tarefa mudou depois da leitura.");
        }
        const version = REC().taskVersion(s, foundTask.pid, foundCycle.kind);
        if (
          foundTask.review?.state === "Devolvido para ajuste" &&
          foundTask.review?.version === version &&
          corpo.decisao === "Concluído"
        ) {
          throw new Error("E-VAL · Aguarde o reenvio da atividade corrigida.");
        }
        if (version <= Number(foundTask.baseline)) {
          throw new Error("E-VAL · Aguarde o envio do professor.");
        }
        const nextTask = {
          ...foundTask,
          version: Number(foundTask.version || 1) + 1,
          review: {
            state: corpo.decisao,
            decision: corpo.decisao,
            version,
            note: corpo.nota,
            dimension: corpo.dimensao || null,
            author,
            at: today,
          },
        };
        const nextC = {
          ...foundCycle,
          tasks: foundCycle.tasks.map((x) => (x.id === tid ? nextTask : x)),
        };
        setState({ ...s, coordination: { ...s.coordination, cycles: cycles.map((x) => (x.id === foundCycle.id ? nextC : x)) } });
        return { situacao: corpo.decisao, versao: nextTask.version, repetida: false };
      }

      if (p === "/api/coordenacao/orientacoes") {
        const ROTULO = {
          kids: "Iniciação Musical",
          "base-musical": "Base Musical",
          "formacao-musical-7": "Formação Musical",
        };
        const OFICIAL = {
          kids: "KIDS",
          "base-musical": "Base Musical",
          "formacao-musical-7": "Formação Musical 7+",
        };
        const nucleus = ROTULO[corpo.nucleoId] || corpo.nucleoId || "Todos";
        if (!isDirecao()) {
          const permitidos = nucleosSessao();
          const oficial = OFICIAL[corpo.nucleoId] || nucleus;
          if (!permitidos.includes(oficial) && !permitidos.includes(nucleus) && !permitidos.includes(corpo.nucleoId)) {
            throw new Error("E-PERM · Acesso não autorizado.");
          }
        }
        const stage = corpo.etapa || "Todas";
        const instrument = corpo.disciplinaEmusysId || "Todas";
        const person = corpo.jornadaId || "";
        const gObj = { nucleus, stage, instrument, person, group: "" };
        const dests = CAT().people.filter(
          (x) =>
            !x.other &&
            GUD().nucleusOf(x) === nucleus &&
            (!person || x.id === person) &&
            (stage === "Todas" || x.nucleus?.match(/IM[123]/)?.[0] === stage) &&
            (instrument === "Todas" || x.instrument === instrument),
        );
        if (!dests.length) throw new Error("E-VAL · Não há destinatários para o escopo escolhido.");
        const key =
          stage === "Todas" && instrument === "Todas" && !person
            ? nucleus
            : [nucleus, stage, instrument, person, ""].join("|");
        const prev = (s.professor?.guidance || {})[key];
        const atualVer = Number(prev?.version || 0);
        if (atualVer !== Number(corpo.versaoEsperada || 0)) {
          throw new Error("E-VER · Este registro mudou. Reabra a tela para conferir a versão mais recente.");
        }
        const nextVer = atualVer + 1;
        const rec = {
          ...gObj,
          title: corpo.titulo || GUD().guidanceLabel({ origin }),
          text: corpo.texto,
          origin,
          author,
          at: today,
          version: nextVer,
          previous: prev || null,
        };
        const next = {
          ...s,
          professor: {
            ...s.professor,
            guidance: { ...(s.professor?.guidance || {}), [key]: rec },
          },
        };
        setState(next);
        return { orientacaoId: key, versao: nextVer, repetida: false };
      }

      if (p === "/api/coordenacao/mural") {
        const key = corpo.publicacaoId || `mural:${REC().uid()}`;
        const prev = (s.institutional || {})[key];
        const atualVer = prev ? Number(prev.version || 1) : 0;
        if (atualVer !== Number(corpo.versaoEsperada || 0)) {
          throw new Error("E-VER · Este registro mudou. Reabra a tela para conferir a versão mais recente.");
        }
        const nextVer = atualVer + 1;
        const val = {
          category: String(corpo.categoria || ""),
          title: String(corpo.titulo || ""),
          description: String(corpo.descricao || ""),
          status: String(corpo.situacao || "Rascunho"),
          start: corpo.inicio || "",
          end: corpo.fim || "",
          audience: corpo.publicoProfissionalId || "Todos os professores",
          priority: String(corpo.prioridade || "Normal"),
          order: String(corpo.ordem ?? 0),
          cta: corpo.acaoTexto || "",
          destination: corpo.acaoDestino || "",
        };
        MUR().validatePublication(val);
        const saved = { ...val, version: nextVer, origin, author, at: today, previous: prev || null };
        setState({
          ...s,
          institutional: { ...(s.institutional || {}), [key]: saved },
        });
        return { publicacaoId: key, versao: nextVer, repetida: false };
      }

      return { repetida: false };
    });

  return { ler, trata, enviar };
}

module.exports = { criarApiCoordenacao };
