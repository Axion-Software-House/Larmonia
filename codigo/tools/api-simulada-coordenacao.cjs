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
  const PED = () => load("src/data/pedagogy.json");
  const LEV = () => load("src/domain/levelings.ts");
  const EXP = () => load("src/domain/experiences.ts");
  const EIN = () => load("src/domain/experience-internal-note.ts");
  const SNG = () => load("src/domain/singular.ts");
  const SGC = () => load("src/domain/singular-council.ts");
  const RCT = () => load("src/domain/recital.ts");
  const RCE = () => load("src/domain/recital-editions.ts");
  const ENC = () => load("src/domain/encounters.ts");
  const ENF = () => load("src/domain/encounter-flow.ts");
  const SUP = () => load("src/domain/support.ts");
  const SLV = () => load("src/data/singular.ts");
  const SL3 = () => load("src/domain/singular-level3.ts");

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

    if (p === "/api/coordenacao/nivelamento") {
      const today = REC().today;
      const maps = s.maps || {};
      const evs = REC().list(REC().approved(s).evolution);
      const instrumental = [];
      const misa = [];
      for (const pe of CAT().people.filter((x) => !x.other)) {
        if (LEV().isMisa(pe)) {
          const rows = evs.filter((e) => e.person === pe.id);
          const dims = [...new Set(rows.flatMap((e) => (Array.isArray(e.dimensions) ? e.dimensions : [])))];
          misa.push({
            jornadaId: pe.id,
            pessoaNome: pe.name,
            descricao: pe.instrument,
            nucleoId: pe.nucleus,
            etapa: LEV().stageOf(pe) || "IM1",
            titularNome: PEO().journeyTeacher(s, pe),
            totalObservacoes: rows.length,
            ultimaObservacaoEm: rows[0]?.date || null,
            dimensoesObservadas: dims,
          });
        } else {
          const map = maps[pe.id] || {};
          const exs = LEV().exceptionsOf(s, pe, today);
          const counts = { "Em desenvolvimento": 0, Alcançado: 0, Consolidado: 0, "Não aplicável": 0 };
          for (const v of Object.values(map.contents || {})) {
            if (v && v.state && counts[v.state] !== undefined) counts[v.state]++;
          }
          const cyc = LEV().mapCycles(s)[0];
          const task = cyc ? LEV().mapTaskOf(cyc, pe.id) : null;
          instrumental.push({
            jornadaId: pe.id,
            pessoaNome: pe.name,
            descricao: pe.instrument,
            nucleoId: pe.nucleus,
            nucleoNome: pe.nucleus,
            etapa: LEV().stageOf(pe) || null,
            titularNome: PEO().journeyTeacher(s, pe),
            versao: Number(map.version || 0),
            versaoConteudo: Number(map.version || 0),
            dataUltimaRevisao: map.date || null,
            resumoEstados: counts,
            excecoes: {
              total: exs.length,
              aguardando: exs.filter((e) => e.status === "Aguardando validação").length,
              devolvidas: exs.filter((e) => e.status === "Devolvido para ajuste").length,
              vencidas: exs.filter((e) => e.status === "Revisão vencida").length,
              validadas: exs.filter((e) => e.status === "Validado").length,
            },
            situacaoCiclo: task ? task.status || "Em andamento" : null,
          });
        }
      }
      return { dataReferencia: today, instrumental, misa };
    }

    m = /^\/api\/coordenacao\/nivelamento\/([^/]+)$/.exec(p);
    if (m) {
      const pid = m[1];
      const pe = CAT().personById(pid);
      if (!pe) return { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
      const today = REC().today;
      const misa = LEV().isMisa(pe);
      const map = (s.maps || {})[pid] || {};
      const st = misa ? null : LEV().structureOf(pe);
      const exs = misa ? [] : LEV().exceptionsOf(s, pe, today);
      const pedidoAberto = (s.supports || []).find(
        (x) => x.person === pid && x.kind === "Leitura pedagógica" && !["Concluído", "Cancelado"].includes(x.state),
      );
      const cyc = LEV().mapCycles(s)[0];
      const task = cyc ? LEV().mapTaskOf(cyc, pid) : null;
      const evs = misa ? REC().list(REC().approved(s).evolution).filter((e) => e.person === pid) : [];
      return {
        jornadaId: pid,
        pessoaNome: pe.name,
        descricao: pe.instrument,
        nucleoNome: pe.nucleus,
        etapa: LEV().stageOf(pe) || null,
        titularNome: PEO().journeyTeacher(s, pe),
        misa,
        ...(misa
          ? {
              observacoesMisa: evs.map((e) => ({
                id: String(e.id),
                autorNome: String(e.author || ""),
                versao: Number(e.version || 1),
                data: String(e.date || ""),
                etapa: String(e.stage || ""),
                referencia: String(e.reference || ""),
                descricao: String(e.text || ""),
                mediacao: e.support ? String(e.support) : null,
                dimensoes: Array.isArray(e.dimensions) ? e.dimensions : [],
                proximoConvite: e.next ? String(e.next) : null,
                editadaEm: Number(e.version || 1) > 1 ? String(e.at || "") : null,
                anteriores: Array.isArray(e.previous)
                  ? e.previous.map((pv) => ({
                      versao: Number(pv.version || 1),
                      data: String(pv.date || ""),
                      etapa: String(pv.stage || ""),
                      referencia: String(pv.reference || ""),
                      descricao: String(pv.text || ""),
                      mediacao: pv.support ? String(pv.support) : null,
                      dimensoes: Array.isArray(pv.dimensions) ? pv.dimensions : [],
                      proximoConvite: pv.next ? String(pv.next) : null,
                    }))
                  : [],
              })),
            }
          : {}),
        matriz: st && Array.isArray(st.dims)
          ? {
              id: pid,
              instrumento: pe.instrument,
              versao: 1,
              grupos: st.dims.map((d) => ({
                dimensao: d,
                niveis: [1, 2, 3, 4, 5],
                itens: (st.groups || [])
                  .filter((g) => g.dim === d)
                  .flatMap((g) =>
                    g.items.map((it) => ({
                      chave: LEV().itemKey(d, g.level, it),
                      titulo: `${it} (Nível ${g.level})`,
                      nivel: g.level,
                    })),
                  ),
              })),
            }
          : null,
        versao: Number(map.version || 0),
        versaoConteudo: Number(map.version || 0),
        conteudos: Object.fromEntries(
          Object.entries(map.contents || {}).map(([k, val]) => [
            k,
            {
              estado: val?.state,
              justificativa: val?.reason,
              duracao: val?.duration,
              revisao: val?.review || null,
            },
          ]),
        ),
        notas: map.notes || {},
        revisados: Object.fromEntries(Object.keys(map.contents || {}).map((k) => [k, true])),
        autorNome: map.author || null,
        data: map.date || null,
        excecoes: exs.map((e) => ({
          chave: e.key,
          titulo: e.item,
          justificativa: e.reason,
          duracao: e.duration,
          revisao: e.review || null,
          situacao: e.status,
          nota: e.note || null,
        })),
        pedidoLeituraAberto: pedidoAberto
          ? { id: pedidoAberto.id, historicoEsperado: (pedidoAberto.log || []).length }
          : null,
        tarefaCicloAberta: task
          ? {
              cicloId: cyc.id,
              cicloNome: cyc.name,
              tarefaId: task.id,
              situacao: task.status || "Em andamento",
              versao: Number(task.version || 1),
              notaDevolucao: task.note || null,
            }
          : null,
        versoesAnteriores: (Array.isArray(map.previous) ? map.previous : REC().versions(map.previous || null)).map((pv, idx) => ({
          versaoConteudo: Number(pv.version || idx + 1),
          data: pv.date || "",
          autorNome: pv.author || "",
        })),
      };
    }

    const indItem = (i) => {
      const pe = CAT().personById(i.person);
      const edName = String(i.edition || "");
      const eds = RCE().editionsOf(s);
      const ed = eds.find((x) => x.name === edName || x.id === i.editionId);
      const mom = PEO().registeredMoment(s, i.person);
      const rawNote = i.internalNotes || i.internalNote;
      const notesList = Array.isArray(rawNote)
        ? rawNote
        : rawNote
          ? [{ version: 1, text: String(rawNote), author: i.author || "Coordenação", at: i.at || REC().today }]
          : [];
      return {
        id: String(i.id),
        jornadaId: String(i.person),
        pessoaNome: pe?.name || "",
        nucleoId: pe?.nucleus || "",
        nucleoNome: pe?.nucleus || "",
        descricaoJornada: pe?.instrument || "",
        etapa: LEV().stageOf(pe) || null,
        momentoAtual: mom ? CAT().momentLabels[mom.moment] || mom.moment : null,
        momentoVersao: mom ? Number(mom.version || 1) : null,
        titularNome: pe ? PEO().currentTeacher(s, pe) : null,
        tipo: String(i.type || ""),
        edicao: edName,
        edicaoId: ed?.id || i.editionId || null,
        ofertaId: i.offerId ? String(i.offerId) : null,
        outraExperiencia: i.other ? String(i.other) : null,
        leitura: String(i.reading || ""),
        contribuicao: String(i.contribution || ""),
        evidencias: String(i.evidence || ""),
        cuidados: i.care ? String(i.care) : null,
        funcaoBanda: i.bandRole ? String(i.bandRole) : null,
        decisao: String(i.state || "Em análise"),
        disponibilidade: i.availability ? String(i.availability) : null,
        motivoEspera: i.waitReason ? String(i.waitReason) : null,
        familia: String(i.family || "Aguardando"),
        condicoes: i.conditions === "Sim" || i.conditions === true,
        participacao: String(i.participation || "Não confirmada"),
        devolutiva: i.feedback ? String(i.feedback) : null,
        presenca: i.attendance ? String(i.attendance) : null,
        presencaNota: i.attendanceNote ? String(i.attendanceNote) : null,
        autorNome: String(i.author || ""),
        versao: Number(i.version || 1),
        criadaEm: String(i.at || ""),
        situacao: EXP().experienceStatus(i, s),
        historico: (i.history || []).map((h, idx) => ({
          versao: idx + 1,
          decisaoAntes: h.transition?.changes?.[0] || h.state || "",
          decisaoDepois: h.newState || h.state || "",
          familiaAntes: "",
          familiaDepois: h.family || "",
          condicoesAntes: false,
          condicoesDepois: h.conditions === "Sim",
          participacaoAntes: "",
          participacaoDepois: h.participation || "",
          mudancas: h.transition?.changes || [],
          devolutiva: h.feedback || h.transition?.justification || "",
          origem: h.origin || "coordenacao",
          autorNome: h.author || h.transition?.author || "",
          registradaEm: h.at || h.transition?.at || "",
        })),
        justificativaInterna: notesList.map((n, idx) => ({
          versao: Number(n.version || idx + 1),
          texto: String(n.text || n),
          autorNome: String(n.author || "Coordenação"),
          registradoEm: String(n.at || ""),
        })),
      };
    };

    if (p === "/api/coordenacao/indicacoes") {
      return REC().list(s.indications).map(indItem);
    }
    m = /^\/api\/coordenacao\/indicacoes\/([^/]+)$/.exec(p);
    if (m) {
      const i = REC().list(s.indications).find((x) => x.id === m[1]);
      return i ? indItem(i) : { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
    }

    const singularObj = (pid) => {
      const pe = CAT().personById(pid);
      if (!pe) return null;
      const sg = (s.professor?.singular || {})[pid] || {};
      const st = SNG().singularStatus(sg);
      const vers = sg ? REC().versions(sg) : [];
      const hist = vers.map((rec, idx, arr) => ({
        versao: arr.length - idx,
        ativo: !!rec.active,
        foco: String(rec.focus || ""),
        nivel: String(rec.level || ""),
        especialista: String(rec.specialist || ""),
        estrategias: Array.isArray(rec.strategies) ? rec.strategies : [],
        responsavel: String(rec.owner || rec.responsible || ""),
        revisao: rec.review ? String(rec.review) : null,
        decisao: String(rec.decision || rec.action || "Manter acompanhamento"),
        origem: rec.origin || "coordenacao",
        situacaoAntes: String(rec.before || ""),
        situacaoDepois: String(rec.after || st),
        autorNome: String(rec.author || ""),
        registradoEm: String(rec.at || ""),
        pedidoId: sg.supportId ? String(sg.supportId) : null,
        barreira: rec.barrier ? String(rec.barrier) : null,
        sintese: rec.summary || rec.text || null,
        decisaoConjunta: rec.jointDecision ? String(rec.jointDecision) : null,
        comunicacaoFamilia: rec.familyCommunication ? String(rec.familyCommunication) : null,
      }));
      const sup = sg.supportId ? (s.supports || []).find((x) => x.id === sg.supportId) : null;
      const decs = !sg || !vers.length
        ? ["Ativar acompanhamento"]
        : sg.active
          ? ["Manter acompanhamento", "Ajustar plano", "Encerrar acompanhamento"]
          : ["Reabrir acompanhamento"];
      const aulasSingulares = SL3().singularLessons(s, pid).map((r) => ({
        id: String(r.id),
        data: String(r.date || ""),
        autorNome: String(r.author || ""),
        presenca: String(r.presence || ""),
        nivelSuporte: r.supportLevel ? String(r.supportLevel) : null,
      }));
      const tr = SL3().levelThreeTrack(s, pe);
      const nivel3 = tr
        ? {
            ativo: !!tr.active,
            nivelEm: String(tr.levelAt || ""),
            titularAtual: String(tr.titular || ""),
            troca: tr.swap ? { anterior: tr.swap.from, novo: tr.swap.teacher, inicio: tr.swap.start } : null,
            programada: tr.scheduled ? { novo: tr.scheduled.teacher, inicio: tr.scheduled.start } : null,
            registrosNovoTitular: tr.newTitularRecords.length,
          }
        : null;
      return {
        jornadaId: pid,
        pessoaNome: pe.name,
        descricao: pe.instrument,
        nucleoNome: pe.nucleus,
        etapa: LEV().stageOf(pe) || null,
        titularNome: PEO().currentTeacher(s, pe),
        situacao: st,
        desde: sg.at || null,
        versaoAtual: Number(sg.version || 0),
        decisoes: decs,
        pedidoVinculado: sup && !["Concluído", "Cancelado"].includes(sup.state)
          ? { id: sup.id, situacao: sup.state, historicoEsperado: (sup.log || []).length }
          : null,
        historico: hist,
        aulasSingulares,
        nivel3,
        conselhos: SGC().councilsOf(s, pid).map((c) => ({
          id: c.id,
          jornadaId: pid,
          situacao: c.state,
          finalidade: c.purpose,
          responsavelId: c.ownerId || "coord-1",
          responsavelNome: c.responsible || c.owner || "",
          souResponsavel: !isDirecao(),
          criadoEm: c.at,
          encerradoEm: c.closedAt || null,
          versaoEsperada: Number(c.version || 1) + (c.contributions || []).length,
          recorte: SGC().councilExcerpt(s, c).map((x) => ({
            chave: x.key,
            rotulo: x.label,
            valor: x.value,
          })),
          contribuicoes: (c.contributions || []).map((ct) => ({
            id: ct.id,
            autorId: ct.authorId || "coord-1",
            autorNome: ct.author,
            texto: ct.text,
            versao: Number(ct.version || 1),
            registradoEm: ct.at,
            minha: true,
            versoesAnteriores: (ct.previous || []).map((pv) => ({
              versao: Number(pv.version || 1),
              texto: pv.text,
              registradoEm: pv.at,
            })),
          })),
          sintese: c.synthesis || null,
          encaminhamentos: c.referrals || c.followUps || [],
        })),
      };
    };

    if (p === "/api/coordenacao/singular") {
      return CAT().people
        .filter((pe) => !pe.other && (s.professor?.singular || {})[pe.id])
        .map((pe) => {
          const sg = s.professor.singular[pe.id];
          return {
            jornadaId: pe.id,
            pessoaNome: pe.name,
            nucleoId: pe.nucleus,
            descricao: pe.instrument,
            situacao: SNG().singularStatus(sg),
            nivel: String(sg.level || ""),
            responsavel: String(sg.owner || ""),
            revisao: sg.review || null,
            versao: Number(sg.version || 1),
          };
        });
    }
    m = /^\/api\/coordenacao\/singular\/([^/]+)$/.exec(p);
    if (m) {
      const out = singularObj(m[1]);
      return out || { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
    }
    if (p === "/api/coordenacao/conselhos") {
      return REC().list(s.coordination?.singularCouncils).map((c) => {
        const pe = CAT().personById(c.person);
        return {
          id: c.id,
          jornadaId: c.person,
          pessoaNome: pe?.name || "",
          descricao: pe?.instrument || "",
          nucleoId: pe?.nucleus || "",
          nucleoNome: pe?.nucleus || "",
          situacao: c.status,
          finalidade: c.purpose,
          responsavelNome: c.owner,
          criadoEm: c.at,
          encerradoEm: c.closedAt || null,
          contribuicoes: (c.contributions || []).length,
          recorte: (c.excerptKeys || []).map((k) => ({
            chave: k,
            rotulo: SGC().EXCERPT_FIELDS.find((f) => f.key === k)?.label || k,
          })),
        };
      });
    }
    m = /^\/api\/coordenacao\/conselhos\/([^/]+)$/.exec(p);
    if (m) {
      const c = SGC().councilsOf(s).find((x) => x.id === m[1]);
      if (!c) return { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
      return singularObj(c.person)?.conselhos.find((x) => x.id === c.id);
    }

    if (p === "/api/coordenacao/recital/edicoes") {
      return RCE().editionsOf(s).map((e) => ({
        id: e.id,
        nome: e.name,
        periodo: e.period || "",
        local: e.place || "",
        situacao: e.status,
        versao: Number(e.version || 1),
      }));
    }
    m = /^\/api\/coordenacao\/recital\/edicoes\/([^/]+)$/.exec(p);
    if (m) {
      const e = RCE().editionsOf(s).find((x) => x.id === m[1]);
      if (!e) return { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
      return {
        id: e.id,
        nome: e.name,
        periodo: e.period || "",
        local: e.place || "",
        situacao: e.status,
        versao: Number(e.version || 1),
        historico: (e.history || []).map((h, idx) => ({
          versao: Number(h.version || idx + 1),
          acao: String(h.action || ""),
          antes: h.before || null,
          depois: h.after || null,
          texto: h.text || h.note || null,
          autorNome: String(h.author || ""),
          registradoEm: String(h.at || ""),
        })),
      };
    }
    if (p === "/api/recital/apresentacoes") {
      const eds = RCE().editionsOf(s);
      return REC().list(s.presentations).map((pr) => {
        const ed = eds.find((e) => e.name === pr.edition || e.id === pr.editionId);
        const rel = pr.realization || null;
        return {
          id: String(pr.id),
          edicaoId: ed?.id || String(pr.editionId || pr.edition || ""),
          edicaoNome: String(pr.edition || ""),
          musica: String(pr.song || ""),
          autoria: String(pr.composer || ""),
          arranjo: pr.arrangement ? String(pr.arrangement) : null,
          duracao: Number(pr.duration || 0),
          formacao: String(pr.formation || ""),
          dataApresentacao: pr.eventDate ? String(pr.eventDate) : null,
          preparacao: String(pr.preparation || ""),
          acompanhamento: pr.accompaniment ? String(pr.accompaniment) : null,
          cuidados: pr.care ? String(pr.care) : null,
          participantes: (Array.isArray(pr.members) ? pr.members : []).map((pid) => ({
            jornadaId: String(pid),
            pessoaNome: CAT().personById(pid)?.name || String(pid),
            funcao: String((pr.roles || {})[pid] || ""),
            presenca: (pr.attendance || {})[pid] || null,
            observacao: (pr.attendanceNotes || {})[pid] || null,
          })),
          versao: Number(pr.version || 1),
          realizacao: rel
            ? {
                texto: String(rel.text || ""),
                data: String(rel.date || rel.at || ""),
                autorNome: String(rel.author || ""),
                registradoEm: String(rel.at || ""),
              }
            : null,
          versoes: (pr.previous || []).map((pv, idx) => ({
            versao: idx + 1,
            motivo: pv.reason || null,
            origem: pv.origin || "coordenacao",
            autorNome: pv.author || "",
            registradoEm: pv.at || "",
          })),
        };
      });
    }

    const ofertaItem = (o) => {
      const nucleiList = ENF().offerNuclei(o);
      const responses = o.nucleusResponses || {};
      const published = ENF().publishedNuclei(o);
      const staff = (s.coordination?.staffParticipations || []).filter((sp) => sp.offerId === o.id);
      return {
        id: String(o.id),
        tipo: String(o.type || ""),
        titulo: String(o.title || ""),
        objetivo: String(o.objective || ""),
        publico: String(o.audience || ""),
        condicao: String(o.access || ""),
        detalheCondicao: String(o.conditions || ""),
        vagas: Number(o.capacity || 0),
        grupo: String(o.group || ""),
        situacao: String(o.state || "Proposta"),
        fase: ENF().offerPhase(o),
        versao: Number(o.version || 1),
        criadaPor: "coord-1",
        criadaPorNome: String(o.author || "Coordenação"),
        publicadaEm: o.publishedAt ? String(o.publishedAt) : null,
        datas: Array.isArray(o.dates) && o.dates.length
          ? o.dates.map((d, idx) => ({ id: String(d.id || `${o.id}:d${idx}`), data: String(d.date || ""), hora: String(d.time || "") }))
          : [{ id: `${o.id}:d0`, data: String(o.date || ""), hora: String(o.time || "") }],
        nucleos: nucleiList.map((n) => {
          const resp = responses[n];
          return {
            nucleoId: n,
            nucleoNome: n,
            resposta: resp?.answer || "Pendente",
            respondidoPor: resp?.author || null,
            respondidoEm: resp?.at || null,
            publicado: published.includes(n),
          };
        }),
        confirmados: REC().list(s.indications).filter((i) => i.offerId === o.id && i.participation === "Confirmada").length,
        pendenciasDocentes: staff.filter((sp) => ENF().staffStatus(sp) === "Pendente de confirmação").length,
        historico: (o.history || []).map((h, idx) => ({
          versao: idx + 1,
          acao: String(h.action || h.state || ""),
          nucleoId: h.nucleus || null,
          detalhe: h,
          texto: h.note || null,
          origem: h.origin || "coordenacao",
          autorNome: String(h.author || ""),
          registradoEm: String(h.at || ""),
        })),
        participacoes: staff.map((sp) => ({
          id: String(sp.id),
          ofertaDataId: String(sp.dateId || `${o.id}:d0`),
          profissionalId: String(sp.teacherId || sp.teacher || ""),
          professorNome: String(sp.teacherName || sp.teacher || ""),
          resposta: String(sp.answer || ""),
          confirmacao: sp.confirmation || null,
          confirmadaPor: sp.confirmedBy || null,
          sinal: sp.signal || null,
          sinalEm: sp.signalAt || null,
          confirmadaEm: sp.confirmedAt || null,
          situacao: ENF().staffStatus(sp),
          versao: Number(sp.version || 1),
          historico: sp.history || [],
        })),
      };
    };

    if (p === "/api/coordenacao/ofertas") return ENC().offersOf(s).map(ofertaItem);
    m = /^\/api\/coordenacao\/ofertas\/([^/]+)$/.exec(p);
    if (m) {
      const o = ENC().offersOf(s).find((x) => x.id === m[1]);
      return o ? ofertaItem(o) : { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
    }

    // Onda 4 · C-01 /api/coordenacao/visao
    if (p === "/api/coordenacao/visao") {
      const today = REC().today;
      const nucleos = nucleosSessao().map((nome) => ({ id: nome, nome }));
      const sups = REC().list(s.supports);
      const triagemApoio = sups.filter((x) => !["Concluído", "Cancelado"].includes(x.state) && !x.responsible);
      const comVoce = sups.filter((x) => !["Concluído", "Cancelado"].includes(x.state) && x.responsible === "Coordenação");
      const comProf = sups.filter((x) => !["Concluído", "Cancelado"].includes(x.state) && x.responsible === "Professor");
      const encerrados = sups.filter((x) => ["Concluído", "Cancelado"].includes(x.state));
      const people = CAT().people.filter((pe) => !pe.other);
      const reports = people.map((pe) => s.professor?.reports?.[pe.id]).filter(Boolean);
      const cycles = REC().list(s.coordination?.cycles);
      const openCycles = cycles.filter((c) => c.state !== "Encerrado");
      let exAguardando = 0;
      let exVencidas = 0;
      for (const pe of people) {
        const contents = s.maps?.[pe.id]?.contents || {};
        for (const v of Object.values(contents)) {
          if (v && v.state === "Não aplicável") {
            const st = CLO().exceptionStatus(v, today);
            if (st === "Aguardando validação") exAguardando++;
            if (st === "Revisão vencida") exVencidas++;
          }
        }
      }
      const singularEntries = Object.entries(s.professor?.singular || {}).filter(([, sg]) => sg && sg.active);
      const singularVencidos = singularEntries.filter(([, sg]) => sg.review && String(sg.review) < today).length;
      const eds = RCE().editionsOf(s);
      const edAtual = eds.find((e) => e.state !== "Encerrada") || eds[0] || null;
      const inds = REC().list(s.indications);
      const indsSemOferta = inds.filter((i) => !i.offerId && i.participation !== "Cancelada" && i.state === "Em análise");
      const atencao = [];
      for (const x of triagemApoio.slice(0, 6)) {
        const pe = CAT().personById(x.person);
        atencao.push({
          id: "apoio-" + x.id,
          tipo: "apoio",
          titulo: pe ? `${pe.name} · ${x.kind}` : x.kind,
          subtitulo: x.state,
          urgente: x.priority === "Urgente",
          data: x.deadline || null,
          destino: `/coordenacao/apoio/?s=${x.id}`,
        });
      }
      for (const [pid, sg] of singularEntries) {
        if (sg.review && String(sg.review) < today) {
          const pe = CAT().personById(pid);
          atencao.push({
            id: "sg-" + pid,
            tipo: "singular",
            titulo: pe ? `${pe.name} · Revisão Singular` : "Revisão Singular",
            subtitulo: "Revisão vencida",
            urgente: true,
            data: String(sg.review),
            destino: `/coordenacao/singular/?j=${pid}`,
          });
        }
      }
      const marcos = [];
      for (const c of openCycles) {
        if (c.deadline) {
          marcos.push({
            id: "cyc-" + c.id,
            data: String(c.deadline),
            tipo: "ciclo",
            titulo: c.name,
            subtitulo: c.kind,
            destino: `/coordenacao/ciclos/`,
          });
        }
      }
      marcos.sort((a, b) => a.data.localeCompare(b.data));
      return {
        dataReferencia: today,
        nucleos,
        kpis: {
          atencaoTotal: atencao.length,
          atencaoUrgente: atencao.filter((a) => a.urgente).length,
          triagemTotal: triagemApoio.length + indsSemOferta.length,
          proximoPrazo: marcos[0] || null,
          singularAtivos: singularEntries.length,
          singularRevisaoVencida: singularVencidos,
        },
        apoio: {
          triagem: triagemApoio.length,
          comVoce: comVoce.length,
          comProfessor: comProf.length,
          encerrados: encerrados.length,
        },
        relatorios: {
          aprovados: reports.filter((r) => r.state === "Aprovado").length,
          total: people.length,
          emAnalise: reports.filter((r) => r.state === "Enviado" || r.state === "Em análise").length,
          devolvidos: reports.filter((r) => r.state === "Devolvido para ajuste").length,
        },
        ciclos: {
          abertos: openCycles.map((c) => ({
            id: c.id,
            nome: c.name,
            tipo: c.kind,
            prazo: String(c.deadline || ""),
            total: (c.tasks || []).length,
            concluidas: (c.tasks || []).filter((t) => t.status === "Concluído").length,
            pendentes: (c.tasks || []).filter((t) => t.status !== "Concluído").length,
            emRevisao: (c.tasks || []).filter((t) => t.status === "Devolvido para ajuste").length,
          })),
          concluidas: cycles.reduce((n, c) => n + (c.tasks || []).filter((t) => t.status === "Concluído").length, 0),
          total: cycles.reduce((n, c) => n + (c.tasks || []).length, 0),
        },
        nivelamento: {
          excecoesAguardando: exAguardando,
          excecoesVencidas: exVencidas,
        },
        recital: {
          edicaoAtual: edAtual ? { id: edAtual.id, nome: edAtual.name, periodo: edAtual.period || null, situacao: edAtual.state } : null,
          indicacoesTotal: inds.filter((i) => i.type === "Recital / apresentação").length,
          confirmadas: inds.filter((i) => i.type === "Recital / apresentação" && i.participation === "Confirmada").length,
        },
        atencao,
        triagem: triagemApoio.slice(0, 6).map((x) => {
          const pe = CAT().personById(x.person);
          return {
            id: x.id,
            tipo: "apoio",
            titulo: pe ? pe.name : x.kind,
            subtitulo: x.kind,
            data: x.log?.[0]?.at || today,
            destino: `/coordenacao/apoio/?s=${x.id}`,
          };
        }),
        marcos,
      };
    }

    // Onda 4 · C-05 /api/coordenacao/jornadas/:id
    m = /^\/api\/coordenacao\/jornadas\/([^/]+)$/.exec(p);
    if (m) {
      const pid = m[1];
      const pe = CAT().personById(pid);
      if (!pe) return { __erro: { codigo: "E-PERM", mensagem: "Acesso não autorizado." } };
      const today = REC().today;
      const titularNome = PEO().currentTeacher(s, pe) || null;
      const versao = Number(s.coordination?.journeyVersions?.[pid] || 1);
      const transicoes = REC().list(s.coordination?.transitions).filter((t) => t.pid === pid);
      const subAtiva = transicoes.find(
        (t) => t.type === "Substituição pontual" && t.start <= today && (!t.end || t.end >= today),
      );
      const occs = CAT().occurrences.filter((o) => o.members.includes(pid) && o.state !== "Cancelada");
      const sg = s.professor?.singular?.[pid];
      const rel = s.professor?.reports?.[pid];
      return {
        dataReferencia: today,
        jornada: {
          id: pe.id,
          versao,
          pessoaId: pe.personId || pe.id,
          pessoaNome: pe.name,
          nucleoId: pe.nucleus,
          nucleoNome: pe.nucleus,
          descricao: pe.instrument,
          etapa: LEV().stageOf(pe) || null,
          disciplinaEmusysId: null,
        },
        titular: titularNome ? { id: titularNome, nome: titularNome, desde: "2026-02-01" } : null,
        substitutoAtual: subAtiva
          ? { id: subAtiva.teacher, nome: subAtiva.teacher, inicio: subAtiva.start, fim: subAtiva.end || "" }
          : null,
        historicoTitularidade: (() => {
          const defs = transicoes.filter((t) => t.type === "Troca definitiva");
          const mapped = transicoes.map((t) => ({
            id: String(t.id),
            tipo: t.type === "Troca definitiva" ? "titular" : "substituicao",
            profissionalId: String(t.teacher),
            profissionalNome: String(t.teacher),
            inicio: String(t.start),
            fim: t.end ? String(t.end) : null,
            motivo: t.reason ? String(t.reason) : null,
            registradoPorNome: String(t.author || "Coordenação"),
            registradoEm: String(t.at || ""),
          }));
          if (defs.length && defs[0].previous) {
            return [
              {
                id: "init-" + pid,
                tipo: "titular",
                profissionalId: String(defs[0].previous),
                profissionalNome: String(defs[0].previous),
                inicio: "2026-02-01",
                fim: String(defs[0].start),
                motivo: null,
                registradoPorNome: "Coordenação",
                registradoEm: "",
              },
              ...mapped,
            ];
          }
          return mapped;
        })(),
        proximasAulas: occs.filter((o) => o.date >= today).slice(0, 10).map((o) => ({
          id: String(o.id),
          data: String(o.date),
          horaInicio: String(o.time || ""),
          tipo: String(o.kind || "Individual"),
          descricao: String(o.name || ""),
        })),
        formatosAula: [...new Set(occs.map((o) => String(o.kind || "Individual")))],
        outrasJornadasDaPessoa: CAT().people
          .filter((x) => !x.other && x.id !== pid && x.name === pe.name && x.personId === pe.personId)
          .map((x) => ({
            id: x.id,
            nucleoId: x.nucleus,
            nucleoNome: x.nucleus,
            descricao: x.instrument,
            etapa: LEV().stageOf(x) || null,
          })),
        vigenciasCurriculares: [],
        acompanhamentos: {
          apoiosAbertos: REC().list(s.supports).filter((x) => x.person === pid && !["Concluído", "Cancelado"].includes(x.state)).length,
          inconsistenciasAbertas: REC().list(s.inconsistencies).filter((x) => x.person === pid && !["Encerrada", "Encerrada após conferência"].includes(x.state)).length,
          relatorioSituacao: rel?.state || "Em elaboração",
          singularAtivo: sg?.active === true,
          singularNivel: sg?.active && sg.level ? Number(String(sg.level).match(/\d+/)?.[0] || 1) : null,
        },
      };
    }

    // Onda 4 · C-14 /api/coordenacao/transicoes
    if (p === "/api/coordenacao/transicoes") {
      const today = REC().today;
      const TV = load("src/features/coordenacao/transitions-view.tsx");
      const transicoes = REC().list(s.coordination?.transitions).map((t) => {
        const pe = CAT().personById(t.pid);
        const versao = Number(s.coordination?.journeyVersions?.[t.pid] || 1);
        const occs = CAT().occurrences.filter(
          (o) => o.members.includes(t.pid) && o.date >= t.start && (!t.end || o.date <= t.end) && o.state !== "Cancelada",
        );
        return {
          id: String(t.id),
          jornadaId: String(t.pid),
          jornadaVersao: versao,
          pessoaId: pe?.personId || t.pid,
          pessoaNome: pe?.name || t.pid,
          descricao: pe?.instrument || "",
          nucleoId: pe?.nucleus || "",
          nucleoNome: pe?.nucleus || "",
          tipo: t.type,
          situacao: TV.statusOf(t, today),
          professorAnterior: t.previous ? { id: String(t.previous), nome: String(t.previous) } : null,
          professorNovo: { id: String(t.teacher), nome: String(t.teacher) },
          inicio: String(t.start),
          fim: t.end ? String(t.end) : null,
          motivo: t.reason ? String(t.reason) : null,
          registradoPorNome: String(t.author || "Coordenação"),
          registradoEm: String(t.at || ""),
          aulasNoPeriodo: occs.map((o) => ({
            id: String(o.id),
            data: String(o.date),
            horaInicio: String(o.time || ""),
            tipo: String(o.kind || "Individual"),
            registrada: REC().list(s.lessons).some((l) => l.occurrence === o.id),
          })),
        };
      });
      return { dataReferencia: today, transicoes };
    }

    // Onda 4 · C-05 leitura de aulas e marcos de Jornada
    m = /^\/api\/professor\/jornadas\/([^/]+)\/aulas$/.exec(p);
    if (m) {
      const pid = m[1];
      return REC().list(s.lessons)
        .filter((l) => Array.isArray(l.members) && l.members.some((mb) => (typeof mb === "string" ? mb : mb.id) === pid))
        .map((l) => {
          const mb = l.members.find((x) => (typeof x === "string" ? x : x.id) === pid);
          return {
            id: String(l.id),
            ocorrenciaId: String(l.occurrence || l.id),
            data: String(l.date || ""),
            hora: "",
            tipo: "Individual",
            autorNome: String(l.author || ""),
            substituicao: !!l.substitute,
            foco: String(l.focus || ""),
            trabalho: String(l.work || ""),
            apoios: String(l.evidence || ""),
            retomar: String(l.next || ""),
            presenca: typeof mb === "object" && mb ? String(mb.presence || "Presente") : "Presente",
            observacao: typeof mb === "object" && mb ? String(mb.note || "") : "",
            natureza: typeof mb === "object" && mb && mb.nature === "Atendimento Singular" ? "atendimento_singular" : "aula",
            nivelSuporte: typeof mb === "object" && mb ? mb.supportLevel || null : null,
            versao: Number(l.version || 1),
          };
        });
    }
    m = /^\/api\/professor\/jornadas\/([^/]+)\/marcos$/.exec(p);
    if (m) {
      const pid = m[1];
      return REC().list(s.events)
        .filter((e) => Array.isArray(e.people) && e.people.includes(pid))
        .map((e) => ({
          id: String(e.id),
          titulo: String(e.title || ""),
          data: String(e.at || ""),
          detalhe: String(e.detail || ""),
        }));
    }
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
      p === "/api/coordenacao/mural" ||
      /^\/api\/coordenacao\/nivelamento\/[^/]+\/(excecao|orientacao)$/.test(p) ||
      /^\/api\/coordenacao\/indicacoes\/[^/]+\/(decisao|presenca)$/.test(p) ||
      /^\/api\/coordenacao\/singular\/[^/]+$/.test(p) ||
      /^\/api\/coordenacao\/singular\/[^/]+\/conselho$/.test(p) ||
      /^\/api\/coordenacao\/conselhos\/[^/]+\/(contribuicao|encerramento)$/.test(p) ||
      p === "/api/coordenacao/recital/edicoes" ||
      /^\/api\/coordenacao\/recital\/edicoes\/[^/]+\/(alteracao|retificacao)$/.test(p) ||
      /^\/api\/recital\/apresentacoes\/[^/]+\/realizacao$/.test(p) ||
      p === "/api/coordenacao/ofertas" ||
      /^\/api\/coordenacao\/ofertas\/[^/]+\/(alteracao|publicacao|resposta-nucleo)$/.test(p) ||
      /^\/api\/coordenacao\/participacoes\/[^/]+\/(confirmacao|decisao)$/.test(p) ||
      /^\/api\/coordenacao\/jornadas\/[^/]+\/transicao$/.test(p)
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

      // C-08 · Exceção "Não aplicável"
      m = /^\/api\/coordenacao\/nivelamento\/([^/]+)\/excecao$/.exec(p);
      if (m) {
        const pid = m[1];
        const map = (s.maps || {})[pid] || {};
        if (Number(map.version || 0) !== Number(corpo.versaoEsperada || 0)) {
          throw new Error("E-VER · O mapa mudou depois da leitura.");
        }
        const k = String(corpo.chave || "");
        const prev = (map.contents || {})[k];
        if (!prev || prev.state !== "Não aplicável") {
          throw new Error("E-VAL · Item sem exceção ativa.");
        }
        const sig = CLO().exceptionSignature(prev);
        const nota = String(corpo.nota || "").trim();
        if (!nota) throw new Error("E-VAL · Registre a justificativa da decisão.");
        if (corpo.decisao === "Validado" && (!String(prev.reason || "").trim() || (prev.duration === "Temporária" && !(prev.review > today)))) {
          throw new Error("E-VAL · Exceção Não aplicável exige justificativa e data futura.");
        }
        const nextContents = {
          ...(map.contents || {}),
          [k]: {
            ...prev,
            validation: { state: corpo.decisao, note: nota, signature: sig, author, at: today },
            validationHistory: [{ state: corpo.decisao, note: nota, author, at: today }, ...(prev.validationHistory || [])],
          },
        };
        const nextMap = { ...map, contents: nextContents, version: Number(map.version || 0) + 1 };
        setState({ ...s, maps: { ...(s.maps || {}), [pid]: nextMap } });
        return { situacao: corpo.decisao, versao: nextMap.version, repetida: false };
      }

      // C-08 · Orientação da leitura
      m = /^\/api\/coordenacao\/nivelamento\/([^/]+)\/orientacao$/.exec(p);
      if (m) {
        const pid = m[1];
        const pe = CAT().personById(pid);
        if (!pe) throw new Error("E-PERM · Acesso não autorizado.");
        const texto = String(corpo.texto || "").trim();
        if (!texto) throw new Error("E-VAL · Escreva a orientação.");
        const sup = SUP().openReading(s.supports || [], pid);
        const nextState = SUP().orientReading(
          s,
          pid,
          {
            text: texto,
            deadline: corpo.prazo || "",
            at: today,
            author,
            origin,
            newId: sup?.id || REC().uid(),
            purpose: corpo.finalidade,
          },
          Number(corpo.historicoEsperado || 0),
        );
        setState(nextState);
        const savedSup = SUP().openReading(nextState.supports || [], pid);
        return { pedidoId: savedSup?.id || sup?.id || null, repetida: false };
      }

      // C-09 / C-12 · Decisão sobre indicação
      m = /^\/api\/coordenacao\/indicacoes\/([^/]+)\/decisao$/.exec(p);
      if (m) {
        const id = m[1];
        const list = REC().list(s.indications);
        const i = list.find((x) => x.id === id);
        if (!i) throw new Error("E-PERM · Acesso não autorizado.");
        if (Number(i.version || 1) !== Number(corpo.versaoEsperada || 1)) {
          throw new Error("E-VER · A indicação mudou depois da leitura.");
        }
        if (!String(corpo.devolutiva || "").trim()) throw new Error("E-VAL · Escreva a devolutiva ao professor.");
        if (corpo.disponibilidade === "Aguardando vaga") {
          if (corpo.decisao !== "Favorável") {
            throw new Error("E-VAL · Aguardando vaga exige decisão favorável.");
          }
          if (!String(corpo.motivoEspera || "").trim()) {
            throw new Error("E-VAL · Informe o motivo da espera.");
          }
        }
        if (corpo.participacao === "Confirmada") {
          if (corpo.decisao !== "Favorável" || !corpo.condicoes || !["Confirmou interesse", "Não se aplica"].includes(corpo.familia)) {
            throw new Error("E-VAL · Confirmação requer decisão favorável, condições conferidas e resposta aplicável da família.");
          }
          const offerId = corpo.ofertaId !== undefined ? corpo.ofertaId : i.offerId;
          if (offerId) {
            const offer = REC().list(s.coordination?.offers).find((o) => o.id === offerId);
            if (offer) {
              const confirmed = list.filter((x) => x.id !== id && x.offerId === offerId && x.participation === "Confirmada").length;
              if (confirmed >= Number(offer.capacity || 0)) {
                throw new Error("E-VAL · Esta oferta não possui vagas disponíveis.");
              }
            }
          }
        }
        const changes = [];
        if (i.state !== corpo.decisao) changes.push(`Decisão: ${i.state || "Em análise"} → ${corpo.decisao}`);
        if ((i.conditions === "Sim") !== !!corpo.condicoes) changes.push(`Condições: ${i.conditions === "Sim" ? "Sim" : "Não"} → ${corpo.condicoes ? "Sim" : "Não"}`);
        if ((i.family || "Aguardando") !== corpo.familia) changes.push(`Família: ${i.family || "Aguardando"} → ${corpo.familia}`);
        if ((i.participation || "Não confirmada") !== corpo.participacao) changes.push(`Participação: ${i.participation || "Não confirmada"} → ${corpo.participacao}`);
        const prevNotes = Array.isArray(i.internalNotes) ? i.internalNotes : undefined;
        const nextNotes = corpo.justificativaInterna !== undefined
          ? EIN().appendInternalNote(i, corpo.justificativaInterna, today, author)
          : prevNotes;
        if (nextNotes && nextNotes.length > (prevNotes?.length || 0)) {
          changes.push("Justificativa interna atualizada");
        }
        const entry = {
          state: i.state || "Em análise",
          newState: corpo.decisao,
          family: corpo.familia,
          conditions: corpo.condicoes ? "Sim" : "Não",
          participation: corpo.participacao,
          feedback: corpo.devolutiva,
          author,
          origin,
          at: today,
          transition: { author, at: today, changes, justification: corpo.devolutiva },
        };
        const updated = {
          ...i,
          state: corpo.decisao,
          availability: corpo.disponibilidade ?? i.availability,
          waitReason: corpo.motivoEspera ?? i.waitReason,
          family: corpo.familia,
          conditions: corpo.condicoes ? "Sim" : "Não",
          participation: corpo.participacao,
          feedback: corpo.devolutiva,
          response: corpo.devolutiva,
          offerId: corpo.ofertaId !== undefined ? corpo.ofertaId : i.offerId,
          version: Number(i.version || 1) + 1,
          history: [entry, ...(i.history || [])],
          ...(nextNotes && nextNotes.length ? { internalNotes: nextNotes } : {}),
        };
        setState({ ...s, indications: list.map((x) => (x.id === id ? updated : x)) });
        return { versao: updated.version, repetida: false };
      }

      // C-13 · Presença na indicação
      m = /^\/api\/coordenacao\/indicacoes\/([^/]+)\/presenca$/.exec(p);
      if (m) {
        const id = m[1];
        const list = REC().list(s.indications);
        const i = list.find((x) => x.id === id);
        if (!i) throw new Error("E-PERM · Acesso não autorizado.");
        if (Number(i.version || 1) !== Number(corpo.versaoEsperada || 1)) {
          throw new Error("E-VER · A indicação mudou depois da leitura.");
        }
        const updated = { ...i, attendance: corpo.presenca, attendanceNote: corpo.observacao || "", version: Number(i.version || 1) + 1 };
        setState({ ...s, indications: list.map((x) => (x.id === id ? updated : x)) });
        return { versao: updated.version, repetida: false };
      }

      // C-11 · Decisão Singular
      m = /^\/api\/coordenacao\/singular\/([^/]+)$/.exec(p);
      if (m) {
        const pid = m[1];
        const cur = (s.professor?.singular || {})[pid] || {};
        if (Number(cur.version || 0) !== Number(corpo.versaoEsperada || 0)) {
          throw new Error("E-VER · O acompanhamento Singular mudou depois da leitura.");
        }
        const ativo = corpo.decisao !== "Encerrar acompanhamento";
        const nivelVal = String(corpo.nivel ?? cur.level ?? "").trim();
        const espVal = String(corpo.especialista ?? cur.specialist ?? "").trim();
        if (ativo && (!nivelVal || !espVal)) {
          throw new Error("E-VAL · Informe o nível de suporte e o professor especialista.");
        }
        let supportId = cur.supportId || undefined;
        if (ativo && corpo.decisao !== "Manter acompanhamento") {
          const openSup = supportId
            ? (s.supports || []).find((x) => x.id === supportId && !["Concluído", "Cancelado"].includes(x.state))
            : null;
          const em = SUP().orientSingular(
            s,
            pid,
            {
              supportId: openSup?.id,
              focus: String(corpo.foco ?? cur.focus ?? ""),
              plan: (corpo.estrategias ?? cur.strategies ?? []).join("; ") || String(corpo.sintese || ""),
              review: String(corpo.revisao ?? cur.review ?? ""),
              owner: String(corpo.responsavel ?? cur.owner ?? author),
              at: today,
              author,
              origin,
              newId: REC().uid(),
              purpose: corpo.finalidade,
            },
            openSup ? (openSup.log || []).length : 0,
          );
          s = em.state;
          supportId = em.supportId;
        }
        const nextVer = Number(cur.version || 0) + 1;
        const rec = {
          active: ativo,
          focus: corpo.foco ?? cur.focus ?? "",
          level: nivelVal,
          specialist: espVal,
          strategies: corpo.estrategias ?? cur.strategies ?? [],
          owner: corpo.responsavel ?? cur.owner ?? author,
          review: corpo.revisao ?? cur.review ?? "",
          decision: corpo.decisao,
          origin,
          before: cur.focus ? SNG().singularStatus(cur) : "Sem acompanhamento",
          after: ativo ? "Em acompanhamento" : "Encerrado",
          author,
          at: today,
          barrier: corpo.barreira ?? cur.barrier ?? null,
          summary: corpo.sintese ?? "",
          jointDecision: corpo.decisaoConjunta ?? null,
          familyCommunication: corpo.comunicacaoFamilia ?? null,
        };
        const nextSg = {
          ...cur,
          ...rec,
          ...(supportId ? { supportId } : {}),
          version: nextVer,
          history: [rec, ...(cur.history || [])],
        };
        setState({
          ...s,
          professor: { ...s.professor, singular: { ...(s.professor?.singular || {}), [pid]: nextSg } },
        });
        return { versao: nextVer, pedidoId: supportId || null, repetida: false };
      }

      // C-11 · Conselho Singular: abrir, contribuir, encerrar
      m = /^\/api\/coordenacao\/singular\/([^/]+)\/conselho$/.exec(p);
      if (m) {
        const pid = m[1];
        const next = SGC().openCouncil(s, pid, { purpose: corpo.finalidade, excerpt: corpo.recorte || [] }, author, origin);
        setState(next);
        return { repetida: false };
      }
      m = /^\/api\/coordenacao\/conselhos\/([^/]+)\/contribuicao$/.exec(p);
      if (m) {
        const cid = m[1];
        const c = SGC().councilById(s, cid);
        const oldContrib = corpo.contribuicaoId && c ? (c.contributions || []).find((x) => x.id === corpo.contribuicaoId) : null;
        const next = corpo.contribuicaoId
          ? SGC().reviseContribution(s, cid, oldContrib, corpo.texto, author, origin)
          : SGC().contributeCouncil(s, cid, corpo.texto, author, origin);
        setState(next);
        return { repetida: false };
      }
      m = /^\/api\/coordenacao\/conselhos\/([^/]+)\/encerramento$/.exec(p);
      if (m) {
        const cid = m[1];
        const c = SGC().councilById(s, cid);
        const next = SGC().closeCouncil(s, c, { synthesis: corpo.sintese, referrals: corpo.encaminhamentos || "" }, author, origin);
        setState(next);
        return { repetida: false };
      }

      // C-12 · Edições do Recital
      if (p === "/api/coordenacao/recital/edicoes") {
        const next = RCE().createEdition(s, { name: corpo.nome, period: corpo.periodo || "", place: corpo.local || "" }, author, today);
        setState(next);
        return { repetida: false };
      }
      m = /^\/api\/coordenacao\/recital\/edicoes\/([^/]+)\/alteracao$/.exec(p);
      if (m) {
        const next = RCE().updateEdition(s, m[1], {
          action: corpo.acao,
          period: corpo.periodo,
          place: corpo.local,
          note: corpo.observacao,
        }, author, today);
        setState(next);
        return { repetida: false };
      }
      m = /^\/api\/coordenacao\/recital\/edicoes\/([^/]+)\/retificacao$/.exec(p);
      if (m) {
        const next = RCE().rectifyEdition(s, m[1], {
          period: corpo.periodo,
          place: corpo.local,
          justification: corpo.justificativa,
        }, author, today);
        setState(next);
        return { repetida: false };
      }

      // C-12 · Realização da apresentação
      m = /^\/api\/recital\/apresentacoes\/([^/]+)\/realizacao$/.exec(p);
      if (m) {
        const id = m[1];
        const list = REC().list(s.presentations);
        const pr = list.find((x) => x.id === id);
        if (!pr) throw new Error("E-PERM · Acesso não autorizado.");
        if (pr.preparation === "Realizada") {
          throw new Error("E-VAL · A realização já está registrada.");
        }
        if (Number(pr.version || 1) !== Number(corpo.versaoEsperada || 1)) {
          throw new Error("E-VER · A apresentação mudou depois da leitura.");
        }
        const att = {};
        const notes = {};
        for (const pt of corpo.participantes || []) {
          att[pt.jornadaId] = pt.presenca;
          if (pt.observacao) notes[pt.jornadaId] = pt.observacao;
        }
        const updated = {
          ...pr,
          preparation: "Realizada",
          attendance: att,
          attendanceNotes: notes,
          realization: { text: corpo.texto || "", author, at: today, date: today },
          version: Number(pr.version || 1) + 1,
        };
        setState({ ...s, presentations: list.map((x) => (x.id === id ? updated : x)) });
        return { versao: updated.version, repetida: false };
      }

      // C-13 · Ofertas e Participações
      if (p === "/api/coordenacao/ofertas") {
        const id = REC().uid();
        const datas = Array.isArray(corpo.datas) && corpo.datas.length ? corpo.datas : [{ data: corpo.data || "", hora: corpo.hora || "" }];
        const data0 = datas[0]?.data || "";
        if (REC().list(REC().obj(s.coordination).offers).some((o) => o.title === corpo.titulo && o.date === data0)) {
          throw new Error("E-DUP · Já existe oferta com esse nome e data. Use um nome que identifique a turma.");
        }
        const created = {
          id,
          type: corpo.tipo,
          title: corpo.titulo,
          objective: corpo.objetivo,
          audience: corpo.publico,
          nuclei: Array.isArray(corpo.nucleos) ? corpo.nucleos.join(", ") : String(corpo.nucleos || ""),
          nucleusResponses: {},
          access: corpo.condicao,
          conditions: corpo.detalheCondicao,
          date: datas[0]?.data || "",
          time: datas[0]?.hora || "",
          dates: datas.map((d, idx) => ({ id: `${id}:d${idx}`, date: d.data, time: d.hora })),
          capacity: String(corpo.vagas),
          group: corpo.grupo,
          state: "Proposta",
          version: 1,
          at: today,
          author,
          history: [],
        };
        setState({
          ...s,
          coordination: { ...REC().obj(s.coordination), offers: [...REC().list(REC().obj(s.coordination).offers), created] },
        });
        return { ofertaId: id, versao: 1, repetida: false };
      }
      m = /^\/api\/coordenacao\/ofertas\/([^/]+)\/alteracao$/.exec(p);
      if (m) {
        const oid = m[1];
        const offers = REC().list(REC().obj(s.coordination).offers);
        const o = offers.find((x) => x.id === oid);
        if (!o) throw new Error("E-PERM · Acesso não autorizado.");
        if (Number(o.version || 1) !== Number(corpo.versaoEsperada || 1)) {
          throw new Error("E-VER · A oferta mudou depois da leitura.");
        }
        const confirmed = REC().list(s.indications).filter((x) => x.offerId === oid && x.participation === "Confirmada");
        if (!Number.isInteger(Number(corpo.vagas)) || Number(corpo.vagas) < Math.max(1, confirmed.length)) {
          throw new Error("E-VAL · As vagas não podem ser inferiores às confirmações.");
        }
        const novaData = Array.isArray(corpo.datas) && corpo.datas[0]?.data ? corpo.datas[0].data : o.date;
        if (corpo.situacao === "Realizada" && (String(novaData || "") > today || confirmed.some((x) => !["Presente", "Ausente"].includes(String(x.attendance || ""))))) {
          throw new Error("E-VAL · Confira a data e registre a presença de todos antes de concluir.");
        }
        const updated = {
          ...o,
          state: corpo.situacao ?? o.state,
          capacity: String(corpo.vagas ?? o.capacity),
          group: corpo.grupo ?? o.group,
          version: Number(o.version || 1) + 1,
          history: [...(o.history || []), { action: "Alterar oferta", state: corpo.situacao, note: corpo.sintese || "", origin, author, at: today }],
        };
        setState({ ...s, coordination: { ...REC().obj(s.coordination), offers: offers.map((x) => (x.id === oid ? updated : x)) } });
        return { versao: updated.version, repetida: false };
      }
      m = /^\/api\/coordenacao\/ofertas\/([^/]+)\/publicacao$/.exec(p);
      if (m) {
        const next = ENF().publishOffer(s, m[1], author, today);
        setState(next);
        return { repetida: false };
      }
      m = /^\/api\/coordenacao\/ofertas\/([^/]+)\/resposta-nucleo$/.exec(p);
      if (m) {
        const next = ENF().respondNucleus(s, m[1], corpo.nucleoId, corpo.resposta, author, today, corpo.observacao || "");
        setState(next);
        return { repetida: false };
      }
      m = /^\/api\/coordenacao\/participacoes\/([^/]+)\/confirmacao$/.exec(p);
      if (m) {
        const next = ENF().confirmParticipation(s, m[1], author, today);
        setState(next);
        return { repetida: false };
      }
      m = /^\/api\/coordenacao\/participacoes\/([^/]+)\/decisao$/.exec(p);
      if (m) {
        const next = ENF().decideSignal(s, m[1], corpo.decisao, corpo.justificativa, author, today);
        setState(next);
        return { repetida: false };
      }

      // Onda 4 · C-14 /api/coordenacao/jornadas/:id/transicao
      m = /^\/api\/coordenacao\/jornadas\/([^/]+)\/transicao$/.exec(p);
      if (m) {
        const pid = m[1];
        const pe = CAT().personById(pid);
        if (!pe) throw new Error("E-PERM · Acesso não autorizado.");
        const curVer = Number(s.coordination?.journeyVersions?.[pid] || 1);
        if (Number(corpo.versaoEsperada) !== curVer) {
          throw new Error("E-VER · A Jornada mudou depois da leitura.");
        }
        const TV = load("src/features/coordenacao/transitions-view.tsx");
        const next = TV.saveTransition(
          s,
          pe,
          {
            type: corpo.tipo,
            teacher: String(corpo.profissionalId || ""),
            start: String(corpo.inicio || ""),
            end: String(corpo.fim || ""),
            reason: String(corpo.motivo || ""),
            note: "",
          },
          author,
        );
        const versions = { ...(next.coordination?.journeyVersions || {}), [pid]: curVer + 1 };
        setState({ ...next, coordination: { ...REC().obj(next.coordination), journeyVersions: versions } });
        return { versao: curVer + 1, repetida: false };
      }

      return { repetida: false };
    });

  return { ler, trata, enviar };
}

module.exports = { criarApiCoordenacao };
