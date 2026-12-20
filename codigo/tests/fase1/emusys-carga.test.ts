// G-03 e D-PD-25 (adendo de 03/12/2026) · Carga inicial controlada a partir
// do Emusys, classificação por matrícula e transição curricular, sobre o banco
// descartável. SOMENTE simulador e dados sintéticos: nenhuma chamada ao
// Emusys, nenhuma credencial real.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import { criarSimulador, TOKEN_SINTETICO } from "../fixtures/emusys-simulador.ts";
import { criarConectorEmusys } from "../../src/server/servicos/emusys/cliente.ts";
import { mapearDisciplina } from "../../src/server/servicos/emusys/configuracao.ts";
import {
  executarCarga,
  lerModalidade,
  lerPlanilhaPreenchida,
  levantarPlanilha,
  modalidadeExplicita,
  planilhaCsv,
} from "../../src/server/servicos/emusys/carga.ts";
import { executarReconciliacao } from "../../src/server/servicos/emusys/sincronizacao.ts";
import {
  aplicarVigenciasDevidas,
  registrarDecisaoCurricular,
  registrarDecisaoCurricularAutorizada,
} from "../../src/server/servicos/transicao-curricular.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  chamadaCargaAutorizada,
  executarCargaHttp,
  nomesDaPlanilha,
  obterPlanilha,
} from "../../src/server/servicos/emusys/carga-http.ts";
import { registrarProfissional } from "../../src/server/servicos/profissionais.ts";
import { criarConta } from "../../src/server/servicos/contas.ts";

let db: BancoTeste;
const P: Record<string, string> = {};
let n = 0;
const pedido = (decididoPor = P.direcao) => ({
  chaveOperacao: "teste-g03-" + ++n,
  decididoPor,
});
const conector = (matriculas?: unknown[]) =>
  criarConectorEmusys({
    transporte: criarSimulador(matriculas ? { matriculas } : {}).transporte,
    obterCredencial: () => TOKEN_SINTETICO,
    esperar: async () => {},
    tentativas429: 1,
    intervaloMinimoMs: 0,
  });
const contar = async (sql: string, p: unknown[] = []) =>
  (await db.admin.query<{ n: number }>(`SELECT count(*)::int AS n FROM (${sql}) x`, p)).rows[0].n;

// Datas de nascimento relativas ao relógio do banco (data de referência).
let HOJE = "";
const anosAtras = (anos: number, meses = 0) => {
  const [a, m, d] = HOJE.split("-").map(Number);
  const t = new Date(Date.UTC(a - anos, m - 1 - meses, d));
  return t.toISOString().slice(0, 10);
};
const mat = (
  id: number,
  aluno: number,
  status: string,
  disciplinas: { disciplina_id: number; tipo: string; id_professor?: number }[],
  nascimento?: string,
) => ({
  id,
  status,
  aluno: {
    id: aluno,
    nome: `Aluno Carga ${aluno}`,
    cpf: "000.000.000-00",
    email: "a@exemplo.invalid",
    ...(nascimento ? { data_nascimento: nascimento } : {}),
  },
  responsavel: { nome: "Contratante", cpf: "111", telefone: "(00) 0000-0000" },
  contrato_atual: { valor_mensal: 99.9, disciplinas },
  qtd_contratos: 1,
});
let MATRICULAS: ReturnType<typeof mat>[] = [];
const montarMatriculas = () => [
  // 6 anos: regular → Base Musical; turma IM2 → KIDS IM2 com alerta de idade.
  mat(8001, 601, "ativa", [
    { disciplina_id: 11, tipo: "individual", id_professor: 301 },
    { disciplina_id: 12, tipo: "turma", id_professor: 302 },
  ], anosAtras(6)),
  // 8 anos, formato DD/MM/AAAA: regular → Formação Musical 7+.
  mat(8002, 602, "ativa", [{ disciplina_id: 11, tipo: "individual", id_professor: 301 }],
    anosAtras(8).split("-").reverse().join("/")),
  // 3 anos e 2 meses, IM2 sem professor.
  mat(8003, 603, "ativa", [{ disciplina_id: 77, tipo: "individual" }], anosAtras(3, 2)),
  // Sem data de nascimento: regular não classifica.
  mat(8004, 604, "ativa", [{ disciplina_id: 11, tipo: "individual", id_professor: 303 }]),
  mat(8005, 605, "inativa", [{ disciplina_id: 11, tipo: "individual", id_professor: 301 }], anosAtras(9)),
  // 4 anos em disciplina regular: abaixo da Base Musical.
  mat(8006, 606, "ativa", [{ disciplina_id: 11, tipo: "individual", id_professor: 301 }], anosAtras(4)),
  // Disciplina sem mapeamento.
  mat(8007, 607, "ativa", [{ disciplina_id: 55, tipo: "individual", id_professor: 303 }], anosAtras(9)),
  // Disciplina não contemplada.
  mat(8008, 608, "ativa", [{ disciplina_id: 13, tipo: "individual", id_professor: 303 }], anosAtras(9)),
];

before(async () => {
  db = await criarBancoTeste();
  Object.assign(P, db.profissionais);
  HOJE = (await db.admin.query<{ d: string }>(`SELECT current_date::text AS d`)).rows[0].d;
  MATRICULAS = montarMatriculas();
});
after(async () => {
  await db?.encerrar();
});

test("G-03 · registro de profissional: carga inicial sem Direção; depois só com Direção vigente", async () => {
  const r = await registrarProfissional(
    db.app,
    { chaveOperacao: "teste-g03-prof-1" },
    { nome: "Direção Sintética G03" },
  );
  assert.equal(r.repetida, false);
  const a = await db.admin.query(
    `SELECT referencias FROM auditoria WHERE operacao = 'profissional.lf-01b.registrar' AND entidade_id = $1`,
    [r.profissionalId],
  );
  assert.equal(a.rows[0].referencias.cargaInicial, true);
  assert.ok(!JSON.stringify(a.rows).includes("Sintética G03"), "auditoria sem nome");
  assert.deepEqual(
    await registrarProfissional(db.app, { chaveOperacao: "teste-g03-prof-1" }, { nome: "x" }),
    { ...r, repetida: true },
  );
  // Primeira conta de Direção (carga inicial, LF-01B).
  await criarConta(db.app, pedido(P.coordenacao), {
    profissionalId: P.direcao,
    nome: "Direção Fictícia",
    email: "direcao-g03@exemplo.invalid",
    competencias: ["direcao"],
  });
  await assert.rejects(
    registrarProfissional(db.app, { chaveOperacao: "teste-g03-prof-2" }, { nome: "Sem decisor" }),
    { codigo: "E-VAL" },
  );
  await assert.rejects(
    registrarProfissional(db.app, pedido(P.coordenacao), { nome: "Decisor sem Direção" }),
    { codigo: "E-PERM" },
  );
  const ok = await registrarProfissional(db.app, pedido(), { nome: "Coordenação Sintética" });
  assert.equal(ok.repetida, false);
});

test("G-03 · planilha: uma linha por disciplina e tipo ativos, com nome e professores, sem alunos", async () => {
  const linhas = await levantarPlanilha(conector(), { desde: "2026-01-01" });
  assert.deepEqual(linhas, [
    {
      disciplinaId: "11",
      tipo: "individual",
      nome: "Disciplina Sintética",
      matriculasAtivas: 1,
      professores: ["Prof(a) Sintético 1"],
      modalidadeSugerida: null,
    },
  ]);
  const csv = planilhaCsv(linhas);
  assert.match(
    csv,
    /^disciplina_id;tipo;nome;matriculas_ativas;professores;modalidade_sugerida;modalidade\r\n/,
  );
  assert.ok(!/Aluno|000\.000|exemplo\.invalid|123\.45/.test(csv), "sem dados de alunos");
  assert.deepEqual(nomesDaPlanilha(csv), { "11": "Disciplina Sintética" });
});

test("G-03 · planilha: nome da disciplina vem da matrícula, sem consultar aulas", async () => {
  const linhas = await levantarPlanilha(
    conector([
      {
        id: 8101, status: "ativa", aluno: { id: 701 },
        contrato_atual: { disciplinas: [
          { disciplina_id: 21, tipo: "individual", id_professor: 301, nome: "Violão Sintético" },
          { disciplina_id: 22, tipo: "turma" },
        ] },
      },
    ]),
    { desde: "2026-01-01", consultasMaximo: 0 },
  );
  assert.deepEqual(
    linhas.map((l) => [l.disciplinaId, l.nome]),
    [["21", "Violão Sintético"], ["22", null]],
  );
});

test("D-PD-25 · planilha preenchida: só linhas com modalidade; rótulos usuais; sugestão só pela etapa IM explícita", () => {
  const t =
    "\ufeffdisciplina_id;tipo;nome;matriculas_ativas;professores;modalidade_sugerida;modalidade\r\n" +
    '11;individual;"Piano; Individual";3;"A, B";;Regular\r\n' +
    "12;turma;Coral;2;C;;\r\n" +
    "13;;IM 2 - Teclado;1;;im2;IM 2\r\n" +
    "14;;Cavaquinho;1;;;Não contemplada\r\n";
  assert.deepEqual(lerPlanilhaPreenchida(t), [
    { disciplinaId: "11", tipo: "individual", modalidade: "regular" },
    { disciplinaId: "13", tipo: null, modalidade: "im2" },
    { disciplinaId: "14", tipo: null, modalidade: "nao_contemplada" },
  ]);
  assert.throws(() => lerPlanilhaPreenchida("x;y\n1;2"), { codigo: "E-VAL" });
  assert.throws(
    () => lerPlanilhaPreenchida("disciplina_id;tipo;modalidade\n11;;kids\n"),
    { codigo: "E-VAL" },
    "núcleo direto não é modalidade",
  );
  assert.equal(modalidadeExplicita("IM 3 - Teclado Ind"), "im3");
  assert.equal(modalidadeExplicita("Iniciação Musical 1"), "im1");
  assert.equal(modalidadeExplicita("Piano Individual"), null);
  assert.equal(lerModalidade("regular compatível"), "regular");
});

test("D-PD-25 · carga: classifica cada matrícula por etapa IM ou idade; sem idade ou fora da regra, sinaliza sem criar", async () => {
  await assert.rejects(executarCarga(db.app, pedido(P.coordenacao), conector(MATRICULAS)), {
    codigo: "E-PERM",
  });
  await assert.rejects(
    mapearDisciplina(db.app, pedido(), { disciplinaId: "11", modalidade: "kids" as never }),
    { codigo: "E-VAL" },
  );
  await mapearDisciplina(db.app, pedido(), { disciplinaId: "11", tipo: "individual", modalidade: "regular" });
  await mapearDisciplina(db.app, pedido(), { disciplinaId: "12", modalidade: "im2" });
  await mapearDisciplina(db.app, pedido(), { disciplinaId: "77", modalidade: "im2" });
  await mapearDisciplina(db.app, pedido(), { disciplinaId: "13", modalidade: "nao_contemplada" });

  const p1 = pedido();
  const r = await executarCarga(db.app, p1, conector(MATRICULAS), {
    nomesDisciplina: { "11": "Piano Sintético" },
  });
  assert.deepEqual(r, {
    repetida: false,
    matriculasAtivas: 7,
    profissionaisCriados: 2,
    pessoasCriadas: 3,
    jornadasCriadas: 4,
    titularesRegistrados: 3,
    jornadasSemProfessor: 1,
    disciplinasSemMapeamento: 1,
    classificacoesPendentes: 3,
    alertasClassificacao: 1,
    dataReferencia: HOJE,
  });
  const j = (
    await db.admin.query(
      `SELECT v.id_externo AS aluno, j.nucleo_id, j.etapa, j.descricao, j.disciplina_emusys_id AS disc,
              vp.id_externo AS titular, c.tipo AS vigencia, c.data_referencia::text AS ref
         FROM jornada j
         JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id
         JOIN vigencia_curricular c ON c.jornada_id = j.id
         LEFT JOIN periodo_titularidade t ON t.jornada_id = j.id AND t.fim IS NULL AND t.tipo = 'titular'
         LEFT JOIN vinculo_integracao vp ON vp.profissional_id = t.profissional_id
        ORDER BY 1, 5`,
    )
  ).rows;
  const ci = { vigencia: "classificacao_inicial", ref: HOJE };
  assert.deepEqual(j, [
    { aluno: "601", nucleo_id: "base-musical", etapa: null, descricao: "Piano Sintético", disc: "11", titular: "301", ...ci },
    { aluno: "601", nucleo_id: "kids", etapa: "IM2", descricao: "Disciplina 12", disc: "12", titular: "302", ...ci },
    { aluno: "602", nucleo_id: "formacao-musical-7", etapa: null, descricao: "Piano Sintético", disc: "11", titular: "301", ...ci },
    { aluno: "603", nucleo_id: "kids", etapa: "IM2", descricao: "Disciplina 77", disc: "77", titular: null, ...ci },
  ]);
  // Pendências e alertas para a Coordenação, só por identificador.
  const sinais = (
    await db.admin.query(
      `SELECT tipo, referencias->>'idPessoa' AS p, referencias->>'motivo' AS motivo,
              referencias->>'alerta' AS alerta
         FROM divergencia_integracao
        WHERE tipo LIKE 'classificacao_curricular_%' ORDER BY 2, 1`,
    )
  ).rows;
  assert.deepEqual(sinais, [
    { tipo: "classificacao_curricular_alerta", p: "601", motivo: null, alerta: "idade_fora_da_referencia_im" },
    { tipo: "classificacao_curricular_pendente", p: "604", motivo: "sem_data_nascimento", alerta: null },
    { tipo: "classificacao_curricular_pendente", p: "606", motivo: "idade_abaixo_da_base_musical", alerta: null },
    { tipo: "classificacao_curricular_pendente", p: "608", motivo: "modalidade_nao_contemplada", alerta: null },
  ]);
  assert.equal(await contar(`SELECT * FROM vinculo_integracao WHERE id_externo IN ('604', '605', '606', '607', '608', '303')`), 0);
  // A data de nascimento não é gravada em lugar nenhum.
  const nasc601 = anosAtras(6);
  for (const t of ["pessoa", "jornada", "vigencia_curricular", "divergencia_integracao", "auditoria", "chave_operacao"]) {
    const linhas = JSON.stringify((await db.admin.query(`SELECT * FROM ${t}`)).rows);
    assert.ok(!linhas.includes(nasc601), `${t} sem data de nascimento`);
  }
  const aud = (
    await db.admin.query(`SELECT ator_id, referencias FROM auditoria WHERE operacao = 'emusys.carga-inicial'`)
  ).rows;
  assert.equal(aud.length, 1);
  assert.equal(aud[0].ator_id, P.direcao);
  assert.equal(aud[0].referencias.origem, "carga inicial conferida");
  assert.ok(!/Aluno|Prof\(a\)|000\.000|99\.9/.test(JSON.stringify(aud)), "auditoria só referencial");

  assert.deepEqual(await executarCarga(db.app, p1, conector(MATRICULAS)), { ...r, repetida: true });
  const r2 = await executarCarga(db.app, pedido(), conector(MATRICULAS));
  assert.equal(r2.pessoasCriadas + r2.jornadasCriadas + r2.profissionaisCriados + r2.titularesRegistrados, 0);
});

const sessaoCoord = (): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId: P.coordenacao,
  competencias: ["coordenacao"],
  segundoFatorAtivo: true,
});
const jornadaDe = async (aluno: string, disc: string) =>
  (
    await db.admin.query<{ id: string; versao: number; nucleo_id: string; etapa: string | null }>(
      `SELECT j.id, j.versao, j.nucleo_id, j.etapa FROM jornada j
         JOIN vinculo_integracao v ON v.pessoa_id = j.pessoa_id AND v.tipo = 'pessoa'
        WHERE v.id_externo = $1 AND j.disciplina_emusys_id = $2`,
      [aluno, disc],
    )
  ).rows[0];
const sinaisAbertos = async () =>
  (
    await db.admin.query(
      `SELECT referencias->>'jornadaId' AS j, referencias->>'nucleoReferencia' AS n,
              referencias->>'etapaReferencia' AS e
         FROM divergencia_integracao WHERE tipo = 'idade_referencia_atingida' AND situacao = 'aberta'
        ORDER BY 2, 3`,
    )
  ).rows;

test("D-PD-25 · aluno da Base que completa 7 anos: só sinal; a sincronização não muda núcleo nem etapa", async () => {
  const base = await jornadaDe("601", "11");
  // 601 completou 7 anos (o Emusys passa a informar a idade atual).
  const depois = MATRICULAS.map((m) =>
    m.aluno.id === 601 ? { ...m, aluno: { ...m.aluno, data_nascimento: anosAtras(7) } } : m,
  );
  await executarReconciliacao(db.app, conector(depois));
  // Base Musical → 7+; a turma IM2 do mesmo aluno também atingiu a referência do IM3.
  const im2 = await jornadaDe("601", "12");
  assert.deepEqual(await sinaisAbertos(), [
    { j: base.id, n: "formacao-musical-7", e: null },
    { j: im2.id, n: "kids", e: "IM3" },
  ]);
  const igual = await jornadaDe("601", "11");
  assert.deepEqual(igual, base, "núcleo, etapa e versão intactos");
  await executarReconciliacao(db.app, conector(depois));
  assert.equal((await sinaisAbertos()).length, 2, "sinal não duplica");
});

test("D-PD-25 · Coordenação decide: permanência encerra o sinal; transição preserva titular e histórico", async () => {
  const base = await jornadaDe("601", "11");
  const titularesAntes = await contar(`SELECT * FROM periodo_titularidade`);
  // Só Coordenação com o núcleo da Jornada atribuído.
  const chave = () => "teste-dpd25-" + ++n;
  const permanencia = () => ({
    jornadaId: base.id,
    versaoEsperada: base.versao,
    chaveOperacao: chave(),
    decisao: "permanencia" as const,
    fundamentacao: "Processo pedagógico em desenvolvimento (fictício).",
    continuidadeEsperada: "Concluir o ciclo atual (fictício).",
  });
  await assert.rejects(registrarDecisaoCurricularAutorizada(db.app, sessaoCoord(), permanencia()), {
    codigo: "E-PERM",
  });
  await assert.rejects(
    registrarDecisaoCurricularAutorizada(
      db.app,
      { ...sessaoCoord(), profissionalId: P.direcao, competencias: ["direcao"] },
      permanencia(),
    ),
    { codigo: "E-PERM" },
    "a decisão é da Coordenação",
  );
  await db.app.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, 'base-musical', $2, current_date), ($1, 'kids', $2, current_date)`,
    [P.coordenacao, P.direcao],
  );
  await assert.rejects(
    registrarDecisaoCurricularAutorizada(db.app, sessaoCoord(), { ...permanencia(), fundamentacao: " " }),
    { codigo: "E-VAL" },
  );
  const r = await registrarDecisaoCurricularAutorizada(db.app, sessaoCoord(), permanencia());
  assert.equal(r.aplicada, true);
  assert.equal(r.versao, base.versao + 1);
  const daBase = async () => (await sinaisAbertos()).filter((x) => x.j === base.id);
  assert.deepEqual(await daBase(), [], "sinal tratado");
  const depois = MATRICULAS.map((m) =>
    m.aluno.id === 601 ? { ...m, aluno: { ...m.aluno, data_nascimento: anosAtras(7) } } : m,
  );
  await executarReconciliacao(db.app, conector(depois));
  assert.deepEqual(await daBase(), [], "permanência decidida: o sinal não volta");
  assert.equal((await jornadaDe("601", "11")).nucleo_id, "base-musical");
  await assert.rejects(
    registrarDecisaoCurricularAutorizada(db.app, sessaoCoord(), permanencia()),
    { codigo: "E-VER" },
  );

  // Transição com início hoje: vale já, sem mudar titular nem criar Jornada.
  const atual = await jornadaDe("601", "11");
  const jornadasAntes = await contar(`SELECT * FROM jornada`);
  const t = await registrarDecisaoCurricularAutorizada(db.app, sessaoCoord(), {
    jornadaId: atual.id,
    versaoEsperada: atual.versao,
    chaveOperacao: chave(),
    decisao: "transicao",
    destino: { nucleoId: "formacao-musical-7" },
    fundamentacao: "Prontidão observada nos registros (fictício).",
    inicio: HOJE,
  });
  assert.equal(t.aplicada, true);
  const fm7 = await jornadaDe("601", "11");
  assert.equal(fm7.nucleo_id, "formacao-musical-7");
  assert.equal(fm7.id, base.id);
  assert.equal(await contar(`SELECT * FROM jornada`), jornadasAntes);
  assert.equal(await contar(`SELECT * FROM periodo_titularidade`), titularesAntes);
  const hist = (
    await db.admin.query(
      `SELECT tipo, nucleo_origem, nucleo_id, decidido_por, aplicada_em IS NOT NULL AS aplicada
         FROM vigencia_curricular WHERE jornada_id = $1 ORDER BY registrado_em`,
      [base.id],
    )
  ).rows;
  assert.deepEqual(hist, [
    { tipo: "classificacao_inicial", nucleo_origem: null, nucleo_id: "base-musical", decidido_por: P.direcao, aplicada: true },
    { tipo: "permanencia", nucleo_origem: "base-musical", nucleo_id: "base-musical", decidido_por: P.coordenacao, aplicada: true },
    { tipo: "transicao", nucleo_origem: "base-musical", nucleo_id: "formacao-musical-7", decidido_por: P.coordenacao, aplicada: true },
  ]);
  const aud = JSON.stringify(
    (await db.admin.query(`SELECT referencias FROM auditoria WHERE operacao LIKE 'jornada.d-pd-25.%'`)).rows,
  );
  assert.ok(!/fictício/.test(aud), "fundamentação fora da auditoria");
  await assert.rejects(db.app.query(`DELETE FROM vigencia_curricular`), /permission denied|permissão negada/);
  await assert.rejects(
    db.app.query(`UPDATE vigencia_curricular SET fundamentacao = 'x' WHERE jornada_id = $1`, [base.id]),
    /histórica/,
  );
});

test("D-PD-25 · transição com início futuro só vale na data autorizada", async () => {
  const im2 = await jornadaDe("603", "77");
  const amanha = (await db.admin.query<{ d: string }>(`SELECT (current_date + 1)::text AS d`)).rows[0].d;
  const r = await registrarDecisaoCurricular(db.app, { profissionalId: P.coordenacao }, {
    jornadaId: im2.id,
    versaoEsperada: im2.versao,
    chaveOperacao: "teste-dpd25-futura",
    decisao: "transicao",
    destino: { nucleoId: "kids", etapa: "IM3" },
    fundamentacao: "Passagem para IM3 (fictício).",
    inicio: amanha,
  });
  assert.equal(r.aplicada, false);
  const antes = await jornadaDe("603", "77");
  assert.equal(antes.etapa, "IM2", "não vale antes da data");
  assert.equal(await aplicarVigenciasDevidas(db.app), 0);
  await assert.rejects(
    registrarDecisaoCurricular(db.app, { profissionalId: P.coordenacao }, {
      jornadaId: im2.id,
      versaoEsperada: antes.versao,
      chaveOperacao: "teste-dpd25-segunda",
      decisao: "transicao",
      destino: { nucleoId: "base-musical" },
      fundamentacao: "x",
      inicio: amanha,
    }),
    { codigo: "E-VAL" },
    "uma transição pendente por vez",
  );
  await assert.rejects(
    registrarDecisaoCurricular(db.app, { profissionalId: P.coordenacao }, {
      jornadaId: im2.id,
      versaoEsperada: antes.versao,
      chaveOperacao: "teste-dpd25-kids-sem-etapa",
      decisao: "permanencia",
      fundamentacao: "x",
    }),
    { codigo: "E-VAL" },
  );
  // Simula a chegada da data: transição decidida ontem com início hoje.
  const outra = await jornadaDe("601", "12");
  await db.admin.query(
    `INSERT INTO vigencia_curricular (jornada_id, tipo, nucleo_origem, etapa_origem, nucleo_id, etapa,
       fundamentacao, decidido_por, decidido_em, inicio)
     VALUES ($1, 'transicao', 'kids', 'IM2', 'kids', 'IM3', 'Fictício', $2, current_date - 1, current_date)`,
    [outra.id, P.coordenacao],
  );
  assert.equal(await aplicarVigenciasDevidas(db.app), 1);
  const aplicada = await jornadaDe("601", "12");
  assert.equal(aplicada.etapa, "IM3");
  assert.equal(aplicada.versao, outra.versao + 1);
  assert.equal(await aplicarVigenciasDevidas(db.app), 0, "idempotente");
});

test("G-03 · rota da carga: 404 sem ativação ou sem segredo técnico (32+ caracteres)", async () => {
  const seg = "segredo-ficticio-carga-0123456789abcdef";
  const ativo = { NODE_ENV: "production", LARMONIA_EMUSYS_TOKEN: TOKEN_SINTETICO, LARMONIA_CARGA_SEGREDO: seg };
  assert.equal(chamadaCargaAutorizada(ativo, "Bearer " + seg), true);
  assert.equal(chamadaCargaAutorizada({ ...ativo, LARMONIA_CARGA_SEGREDO: "curto" }, "Bearer curto"), false);
  assert.equal(chamadaCargaAutorizada({ ...ativo, LARMONIA_CARGA_SEGREDO: "" }, "Bearer "), false);
  for (const [env, auth] of [
    [{ ...ativo, NODE_ENV: "development" }, "Bearer " + seg],
    [ativo, null],
    [ativo, "Bearer errado"],
    [{ ...ativo, LARMONIA_CARGA_SEGREDO: undefined }, "Bearer " + seg],
  ] as const) {
    assert.equal((await obterPlanilha(db.app, env, auth)).status, 404);
    assert.equal((await executarCargaHttp(db.app, env, auth, "{}")).status, 404);
  }
});
