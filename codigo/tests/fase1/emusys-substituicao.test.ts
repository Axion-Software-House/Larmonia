// BC-C-05 · Substituição pontual reconhecida pela agenda do Emusys e
// BC-D-04 · sincronia a cada mudança (webhooks de matrícula e aula cancelada).
// SOMENTE simulador e dados sintéticos: nenhuma chamada ao Emusys, nenhuma
// credencial real. Decisão: docs/DECISAO-DADOS-REAIS-PRODUCAO.md (20/12/2026).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import { criarSimulador, TOKEN_SINTETICO } from "../fixtures/emusys-simulador.ts";
import { criarConectorEmusys, type ConectorEmusys } from "../../src/server/servicos/emusys/cliente.ts";
import { mapearDisciplina } from "../../src/server/servicos/emusys/configuracao.ts";
import { executarReconciliacao } from "../../src/server/servicos/emusys/sincronizacao.ts";
import { CARIMBO, limparLeituraGuardada, sincronizarPessoaDoGatilho } from "../../src/server/servicos/emusys/sincronia-pessoa.ts";
import { processarWebhook } from "../../src/server/servicos/emusys/webhook-http.ts";
import {
  executarAgendada,
  JANELA_COM_SEGREDO_MINUTOS,
} from "../../src/server/servicos/emusys/execucao-http.ts";
import { comTrava } from "../../src/server/servicos/emusys/trava.ts";
import { professorVigenteNaJornada } from "../../src/server/autorizacao/politica.ts";
import { cancelarSubstituicaoAutorizada } from "../../src/server/servicos/titularidade.ts";
import { criarConta } from "../../src/server/servicos/contas.ts";
import { listarTransicoesCoordenacao } from "../../src/server/servicos/coordenacao/transicoes.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";

let db: BancoTeste;
let n = 0;
const P: Record<string, string> = {};
const pedido = (decididoPor: string) => ({ chaveOperacao: "teste-bcc05-" + ++n, decididoPor });
const q = async (sql: string, p: unknown[] = []) => (await db.admin.query(sql, p)).rows;
const dia = async (delta: number) =>
  (await q(`SELECT (larmonia_hoje() + $1::int)::text AS d`, [delta]))[0].d as string;
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000000",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});

const mat = (id: number, aluno: number, prof: number) => ({
  id,
  status: "ativa",
  aluno: { id: aluno, nome: `Aluno Subst ${aluno}`, data_nascimento: "2016-03-10" },
  responsavel: { nome: "Contratante" },
  contrato_atual: { disciplinas: [{ disciplina_id: 31, tipo: "individual", id_professor: prof, nome: "Piano Subst" }] },
  qtd_contratos: 1,
});
const MATRICULAS = [mat(9101, 811, 301), mat(9102, 812, 301), mat(9103, 813, 302)];

interface AulaTeste {
  id: number;
  aluno: number;
  data: string;
  profs: number[];
  cancelada?: boolean;
  tipo?: string;
}
let AULAS: AulaTeste[] = [];
const bruta = (a: AulaTeste) => ({
  id: a.id,
  tipo: a.tipo ?? "individual",
  curso_id: 31,
  curso_nome: "Piano Subst",
  cancelada: a.cancelada ?? false,
  data_hora_inicio: a.data + " 10:00:00",
  professores: a.profs.map((p) => ({ id: p, nome: "Prof(a)" })),
  alunos: [{ id_aluno: a.aluno, nome_aluno: "Aluno" }],
});
/** Simulador com matrículas fixas e aulas do teste (mutáveis entre as execuções). */
const conector = (): ConectorEmusys => {
  const base = criarSimulador({ matriculas: MATRICULAS }).transporte;
  return criarConectorEmusys({
    transporte: async (url, cab) => {
      const u = new URL(url);
      if (u.pathname.endsWith("/aulas")) {
        const p = u.searchParams.get("pessoa_id");
        const itens = AULAS.filter((a) => String(a.aluno) === p).map(bruta);
        return {
          status: 200,
          cabecalho: () => null,
          json: async () => ({ items: itens, paginacao: { proximo_cursor: null, tem_mais: false, limite: 50 } }),
        };
      }
      return base(url, cab);
    },
    obterCredencial: () => TOKEN_SINTETICO,
    esperar: async () => {},
    tentativas429: 1,
    intervaloMinimoMs: 0,
  });
};
const rodar = () => executarReconciliacao(db.app, conector(), { incluirAulas: true });
const periodos = (aluno: string, origemRef?: string) =>
  q(
    `SELECT t.id, t.tipo, t.inicio::text AS inicio, t.fim::text AS fim, t.origem, t.origem_ref, t.cancelada_em,
            vp.id_externo AS prof
       FROM periodo_titularidade t JOIN jornada j ON j.id = t.jornada_id
       JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
       LEFT JOIN vinculo_integracao vp ON vp.profissional_id = t.profissional_id AND vp.tipo = 'profissional'
      WHERE v.id_externo = $1 AND t.tipo <> 'titular' AND ($2::text IS NULL OR t.origem_ref = $2)
      ORDER BY t.inicio, t.registrado_em`,
    [aluno, origemRef ?? null],
  );
const jornadaDe = async (aluno: string) =>
  (await q(
    `SELECT j.id FROM jornada j JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
      WHERE v.id_externo = $1 AND j.disciplina_emusys_id = '31'`,
    [aluno],
  ))[0].id as string;
const profDe = async (idExterno: string) =>
  (await q(`SELECT profissional_id FROM vinculo_integracao WHERE tipo = 'profissional' AND id_externo = $1`, [idExterno]))[0]
    .profissional_id as string;

before(async () => {
  db = await criarBancoTeste();
  Object.assign(P, db.profissionais);
  await criarConta(db.app, pedido(P.coordenacao), {
    profissionalId: P.direcao,
    nome: "Direção Substituição",
    email: "direcao-bcc05@exemplo.invalid",
    competencias: ["direcao"],
  });
  await mapearDisciplina(db.app, pedido(P.direcao), { disciplinaId: "31", modalidade: "regular" });
  // Primeira leitura sem aulas: cria Pessoas, Jornadas e titulares (301, 301, 302).
  await rodar();
});
after(async () => {
  await db?.encerrar();
});

test("BC-C-05 · aula do 302 para aluno do 301 vira substituição; turma com dois professores, titular e professor sem vínculo não", async () => {
  const [d0, d7, d14] = [await dia(0), await dia(7), await dia(14)];
  AULAS = [
    { id: 1001, aluno: 811, data: d0, profs: [302] },
    { id: 1002, aluno: 811, data: d7, profs: [301] },
    { id: 1003, aluno: 812, data: d7, profs: [302, 303], tipo: "turma" },
    { id: 1004, aluno: 812, data: d14, profs: [399] },
  ];
  const r = await rodar();
  assert.equal(r.substituicoes?.registradas, 1);
  const p = await periodos("811");
  assert.equal(p.length, 1);
  assert.deepEqual([p[0].tipo, p[0].inicio, p[0].fim, p[0].origem, p[0].origem_ref, p[0].prof], [
    "substituicao",
    d0,
    d0,
    "emusys",
    "1001",
    "302",
  ]);
  assert.equal((await periodos("812")).length, 0, "turma com dois professores e professor sem vínculo: só divergência");
  const a = await q(`SELECT referencias FROM auditoria WHERE operacao = 'titularidade.esc-36' AND referencias->>'tipo' = 'substituicao'`);
  assert.equal(a[0].referencias.origem, "emusys");
  // Acesso do substituto só na data da aula.
  const j = await jornadaDe("811");
  assert.equal(await professorVigenteNaJornada(db.app, await profDe("302"), j), true);
  // C-14 mostra a origem.
  const lista = await listarTransicoesCoordenacao(db.app, sessao(P.direcao, ["direcao"]));
  const item = lista.transicoes.find((t) => t.jornadaId === j && t.tipo === "Substituição pontual");
  assert.equal(item?.origem, "emusys");
});

test("BC-C-05 · segunda execução não duplica", async () => {
  const antes = await q(`SELECT count(*)::int AS n, max(versao) AS v FROM periodo_titularidade, jornada WHERE jornada.id = periodo_titularidade.jornada_id`);
  const r = await rodar();
  assert.equal(r.substituicoes?.registradas, 0);
  assert.equal((await periodos("811")).length, 1);
  const depois = await q(`SELECT count(*)::int AS n, max(versao) AS v FROM periodo_titularidade, jornada WHERE jornada.id = periodo_titularidade.jornada_id`);
  assert.deepEqual(depois, antes);
});

test("BC-C-05 · aula cancelada na releitura desfaz a substituição sem apagar o histórico; o acesso acaba", async () => {
  AULAS[0].cancelada = true;
  const r = await rodar();
  assert.equal(r.substituicoes?.desfeitas, 1);
  const p = await periodos("811");
  assert.equal(p.length, 1, "o período continua no histórico");
  assert.equal(p[0].tipo, "substituicao_cancelada");
  assert.ok(p[0].cancelada_em);
  assert.equal(await professorVigenteNaJornada(db.app, await profDe("302"), await jornadaDe("811")), false);
  const a = await q(`SELECT referencias FROM auditoria WHERE operacao = 'titularidade.cancelar-substituicao'`);
  assert.equal(a.length, 1);
  assert.equal(a[0].referencias.origem, "emusys");
  // Repetir não faz mais nada nem recria.
  const r2 = await rodar();
  assert.equal(r2.substituicoes?.registradas, 0);
  assert.equal(r2.substituicoes?.desfeitas, 0);
  // O período cancelado não aparece na C-14.
  const lista = await listarTransicoesCoordenacao(db.app, sessao(P.direcao, ["direcao"]));
  assert.equal(lista.transicoes.filter((t) => t.jornadaId === (p[0] && "x")).length, 0);
  assert.ok(!lista.transicoes.some((t) => t.id === p[0].id));
});

test("BC-C-05 · professor da aula mudou: a substituição anterior é desfeita; voltar ao titular não registra nada", async () => {
  const d3 = await dia(3);
  AULAS.push({ id: 1005, aluno: 811, data: d3, profs: [302] });
  assert.equal((await rodar()).substituicoes?.registradas, 1);
  AULAS.find((a) => a.id === 1005)!.profs = [301];
  const r = await rodar();
  assert.equal(r.substituicoes?.desfeitas, 1);
  assert.equal(r.substituicoes?.registradas, 0);
  assert.equal((await periodos("811", "1005"))[0].tipo, "substituicao_cancelada");
});

test("BC-C-05 · substituição manual da Coordenação para o mesmo dia não é duplicada nem desfeita", async () => {
  const d9 = await dia(9);
  const j = await jornadaDe("812");
  await db.admin.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, motivo, registrado_por)
     VALUES ($1, $2, 'substituicao', $3::date, $3::date, 'Manual', $4)`,
    [j, P.coordenacao, d9, P.coordenacao],
  );
  AULAS.push({ id: 1006, aluno: 812, data: d9, profs: [302] });
  const r = await rodar();
  assert.equal(r.substituicoes?.registradas, 0);
  const p = await periodos("812");
  assert.equal(p.length, 1);
  assert.equal(p[0].origem, null);
  // Aula cancelada: a manual continua valendo.
  AULAS.find((a) => a.id === 1006)!.cancelada = true;
  const r2 = await rodar();
  assert.equal(r2.substituicoes?.desfeitas, 0);
  assert.equal((await periodos("812"))[0].tipo, "substituicao");
});

test("BC-C-05 · troca definitiva no contrato não vira substituição", async () => {
  // 813 tem titular 302 e contrato 302; aula do 301 é substituição; se o contrato passar ao 301, é troca (BC-D-02).
  const d5 = await dia(5);
  AULAS.push({ id: 1007, aluno: 813, data: d5, profs: [301] });
  assert.equal((await rodar()).substituicoes?.registradas, 1);
  assert.equal((await periodos("813", "1007"))[0].prof, "301");
  const j = await jornadaDe("813");
  // Contrato passa ao 301: o titular do Portal (302) já não é o do contrato → nada novo é registrado como substituição.
  MATRICULAS[2] = mat(9103, 813, 301);
  AULAS.push({ id: 1008, aluno: 813, data: await dia(6), profs: [301] });
  const r = await rodar();
  assert.equal(r.substituicoes?.registradas, 0);
  assert.ok(j);
  MATRICULAS[2] = mat(9103, 813, 302);
});

test("BC-C-05 · Coordenação desfaz substituição de origem Emusys; manual não; a sincronização não recria", async () => {
  const d11 = await dia(11);
  AULAS.push({ id: 1009, aluno: 811, data: d11, profs: [302] });
  assert.equal((await rodar()).substituicoes?.registradas, 1);
  const per = (await periodos("811", "1009"))[0];
  const j = await jornadaDe("811");
  const versao = (await q(`SELECT versao FROM jornada WHERE id = $1`, [j]))[0].versao;
  // Coordenação sem o núcleo: recusado.
  await assert.rejects(
    cancelarSubstituicaoAutorizada(db.app, sessao(P.coordenacao, ["coordenacao"]), { periodoId: per.id, versaoEsperada: versao, chaveOperacao: "c-1" }),
    /não autorizado/i,
  );
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, 'formacao-musical-7', $2, current_date)`,
    [P.coordenacao, P.direcao],
  );
  const s = sessao(P.coordenacao, ["coordenacao"]);
  // Versão desatualizada: E-VER.
  await assert.rejects(
    cancelarSubstituicaoAutorizada(db.app, s, { periodoId: per.id, versaoEsperada: versao - 1, chaveOperacao: "c-2" }),
    (e: { codigo?: string }) => e.codigo === "E-VER",
  );
  const ok = await cancelarSubstituicaoAutorizada(db.app, s, { periodoId: per.id, versaoEsperada: versao, chaveOperacao: "c-3" });
  assert.equal(ok.repetida, false);
  assert.equal((await periodos("811", "1009"))[0].tipo, "substituicao_cancelada");
  const rep = await cancelarSubstituicaoAutorizada(db.app, s, { periodoId: per.id, versaoEsperada: versao, chaveOperacao: "c-3" });
  assert.equal(rep.repetida, true);
  const a = await q(`SELECT referencias FROM auditoria WHERE operacao = 'titularidade.cancelar-substituicao' AND referencias->>'motivo' = 'coordenacao'`);
  assert.equal(a.length, 1);
  // A sincronização seguinte não recria o que a Coordenação desfez.
  assert.equal((await rodar()).substituicoes?.registradas, 0);
  assert.equal((await periodos("811", "1009"))[0].tipo, "substituicao_cancelada");
  // A manual (812, dia 9) não pode ser desfeita por esta operação.
  const manual = (await periodos("812"))[0];
  await assert.rejects(
    cancelarSubstituicaoAutorizada(db.app, sessao(P.direcao, ["direcao"]), { periodoId: manual.id, chaveOperacao: "c-4" }),
    (e: { codigo?: string }) => e.codigo === "E-VAL",
  );
});

test("BC-D-04 · webhook de matrícula sincroniza só aquela pessoa: cria o cadastro e reconhece a substituição", async () => {
  MATRICULAS.push(mat(9104, 814, 301));
  AULAS.push({ id: 1010, aluno: 814, data: await dia(2), profs: [302] });
  // O webhook de matrícula devolve o gatilho (a rota o executa depois da resposta).
  const env = { NODE_ENV: "production", LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO };
  const w = await processarWebhook(
    db.app,
    env,
    "matricula_nova",
    JSON.stringify({ evento: "matricula_nova", id: 501, escola_id: 77, matricula: { matricula_id: 9104 } }),
  );
  assert.equal(w.status, 200);
  assert.equal((w.gatilho as { idMatricula: string }).idMatricula, "9104");
  assert.equal(typeof (w.gatilho as { recebidoEm: number }).recebidoEm, "number");
  assert.deepEqual(w.corpo, { situacao: "processado" }, "o gatilho não vai no corpo");
  const chamadasAulas: string[] = [];
  const base = conector();
  const espiao: ConectorEmusys = {
    ...base,
    listarAulas: async (f) => {
      chamadasAulas.push(f.pessoaId);
      return base.listarAulas(f);
    },
  };
  const r = await sincronizarPessoaDoGatilho(db.app, espiao, { idMatricula: "9104" }, { intervaloSegundos: 0 });
  assert.equal(r.situacao, "concluida");
  assert.equal(r.cadastros?.jornadasCriadas, 1);
  assert.deepEqual(chamadasAulas, ["814"], "só a agenda daquela pessoa");
  assert.equal(r.substituicoes?.registradas, 1, "o titular nasce hoje e a aula é futura");
  assert.equal((await periodos("814", "1010"))[0].prof, "302");
});

test("BC-D-04 · aula_cancelada desconhecida não quebra; conhecida desfaz a substituição", async () => {
  const env = { NODE_ENV: "production", LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO };
  const corpo = (idAula: number, id: number) =>
    JSON.stringify({
      evento: "aula_cancelada",
      id,
      data_hora_criacao: "2026-12-20 09:00:00",
      escola_id: 77,
      aula: { id: idAula, data_hora: "2026-12-30 10:00:00", motivo: "Texto livre", status_reposicao: "pendente" },
    });
  const r = await processarWebhook(db.app, env, "aula_cancelada", corpo(987654, 1));
  assert.equal(r.status, 200);
  assert.equal((r.gatilho as { idAula: string }).idAula, "987654");
  const ev = await q(`SELECT tipo, situacao FROM evento_integracao WHERE chave LIKE '%aula_cancelada%'`);
  assert.equal(ev.length, 1, "o evento fica registrado");
  const sem = await sincronizarPessoaDoGatilho(db.app, conector(), { idAula: "987654" }, { intervaloSegundos: 0 });
  assert.equal(sem.situacao, "aula_desconhecida");
  // Repetição do mesmo evento: duplicado, sem gatilho.
  const dup = await processarWebhook(db.app, env, "aula_cancelada", corpo(987654, 1));
  assert.equal(dup.corpo.situacao, "duplicado");
  assert.equal(dup.gatilho, undefined);
  // Corpo sem aula: 422.
  assert.equal((await processarWebhook(db.app, env, "aula_cancelada", JSON.stringify({ evento: "aula_cancelada", id: 2 }))).status, 422);
  // Aula conhecida (1010, aluno 814): cancelada no Emusys, a releitura da pessoa desfaz.
  assert.equal((await periodos("814", "1010"))[0]?.tipo, "substituicao");
  AULAS.find((a) => a.id === 1010)!.cancelada = true;
  const conhecida = await sincronizarPessoaDoGatilho(db.app, conector(), { idAula: "1010" }, { intervaloSegundos: 0 });
  assert.equal(conhecida.situacao, "concluida");
  assert.equal(conhecida.substituicoes?.desfeitas, 1);
  assert.equal((await periodos("814", "1010"))[0].tipo, "substituicao_cancelada");
});

test("BC-D-04 · trava única: ocupada, desiste sem executar; execução agendada com segredo é espaçada", async () => {
  const ocupada = await comTrava(db.app, async () => {
    const r = await sincronizarPessoaDoGatilho(db.app, conector(), { idMatricula: "9104" }, { esperaMaxMs: 0 });
    return r.situacao;
  });
  assert.deepEqual(ocupada, { obtida: true, valor: "ocupada" });
  // Com segredo, uma execução iniciada há pouco adia a seguinte (200 "recente"), sem reler o Emusys.
  await db.admin.query(`INSERT INTO execucao_conector (tipo, situacao, concluida_em) VALUES ('reconciliacao', 'em_dia', now())`);
  const env = { NODE_ENV: "production", LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO, CRON_SECRET: "cron-ficticio-de-teste-0123456789" };
  const r = await executarAgendada(db.app, env, "Bearer " + env.CRON_SECRET);
  assert.deepEqual(r, { status: 200, corpo: { situacao: "recente" } });
  assert.ok(JANELA_COM_SEGREDO_MINUTOS >= 5);
  // Com outra sincronização em curso: 200 "em_andamento".
  const emCurso = await comTrava(db.app, () => executarAgendada(db.app, env, "Bearer " + env.CRON_SECRET));
  assert.deepEqual(emCurso, { obtida: true, valor: { status: 200, corpo: { situacao: "em_andamento" } } });
});

const msDoBanco = async () => Number((await q(`SELECT (extract(epoch from clock_timestamp()) * 1000)::bigint AS ms`))[0].ms);
const contador = () => {
  const base = conector();
  const c = { leituras: 0 };
  const espiao: ConectorEmusys = {
    ...base,
    listarMatriculas: async () => {
      c.leituras++;
      return base.listarMatriculas();
    },
  };
  return { c, espiao };
};

test("BC-D-04 · três webhooks seguidos fazem uma única leitura completa; matrícula ausente dentro do intervalo não lê", async () => {
  limparLeituraGuardada();
  await db.admin.query(`DELETE FROM carimbo_conector`);
  const { c, espiao } = contador();
  const t0 = await msDoBanco();
  for (const id of ["9101", "9102", "9103"]) {
    const r = await sincronizarPessoaDoGatilho(db.app, espiao, { idMatricula: id, recebidoEm: t0 });
    assert.equal(r.situacao, "concluida");
  }
  assert.equal(c.leituras, 1, "a lista guardada começou depois do recebimento dos eventos");
  // Evento mais novo que a lista guardada, dentro do intervalo, de matrícula que o Portal não conhece: não lê.
  const novo = await msDoBanco();
  const r = await sincronizarPessoaDoGatilho(db.app, espiao, { idMatricula: "99999", recebidoEm: novo }, { esperarIntervalo: false });
  assert.equal(r.situacao, "pendente");
  assert.equal(c.leituras, 1);
  // Matrícula conhecida, dentro do intervalo: não relê as matrículas, mas a agenda da pessoa segue.
  const k = await sincronizarPessoaDoGatilho(db.app, espiao, { idMatricula: "9101", recebidoEm: novo }, { esperarIntervalo: false });
  assert.equal(k.situacao, "pendente");
  assert.equal(k.pessoas, 1);
  assert.equal(c.leituras, 1);
  // Vencido o intervalo (carimbo antigo), o evento desconhecido faz uma leitura e é dado como ausente.
  await db.admin.query(`UPDATE carimbo_conector SET em = now() - interval '2 minutes' WHERE chave = $1`, [CARIMBO]);
  limparLeituraGuardada();
  const aus = await sincronizarPessoaDoGatilho(db.app, espiao, { idMatricula: "99999", recebidoEm: await msDoBanco() });
  assert.equal(aus.situacao, "matricula_ausente");
  assert.equal(c.leituras, 2);
});

test("BC-C-05 · substituto A → B → A na mesma aula: A volta a ter cobertura; o que a Coordenação desfez não volta", async () => {
  MATRICULAS.push(mat(9105, 815, 303));
  await rodar(); // cria o vínculo do professor 303
  const d4 = await dia(4);
  AULAS.push({ id: 1020, aluno: 811, data: d4, profs: [302] });
  await rodar();
  AULAS.find((a) => a.id === 1020)!.profs = [303];
  await rodar();
  AULAS.find((a) => a.id === 1020)!.profs = [302];
  const r = await rodar();
  assert.equal(r.substituicoes?.registradas, 1);
  const p = await periodos("811", "1020");
  assert.deepEqual(p.map((x) => [x.prof, x.tipo]), [
    ["302", "substituicao_cancelada"],
    ["303", "substituicao_cancelada"],
    ["302", "substituicao"],
  ]);
});

test("BC-D-04 · matrícula nova dentro do intervalo espera o carimbo vencer e é cadastrada na hora", async () => {
  limparLeituraGuardada();
  await db.admin.query(`UPDATE carimbo_conector SET em = now() WHERE chave = $1`, [CARIMBO]);
  MATRICULAS.push(mat(9106, 816, 301));
  const { c, espiao } = contador();
  const antes = (await q(`SELECT count(*)::int AS n FROM jornada`))[0].n;
  const r = await sincronizarPessoaDoGatilho(
    db.app,
    espiao,
    { idMatricula: "9106", recebidoEm: await msDoBanco() },
    { intervaloSegundos: 1 },
  );
  assert.equal(r.situacao, "concluida");
  assert.equal(r.cadastros?.jornadasCriadas, 1);
  assert.equal(c.leituras, 1, "uma leitura, depois da espera");
  assert.equal((await q(`SELECT count(*)::int AS n FROM jornada`))[0].n, antes + 1);
});
