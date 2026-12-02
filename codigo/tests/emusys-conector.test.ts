/**
 * INT-01 · Testes de contrato do conector Emusys com simulador e dados
 * sintéticos (CA v1.6, linha INT-01; E7A v1.6, critérios INT-01).
 * PROTÓTIPO: não declara fase nem homologação. Sem credencial real.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  criarConectorEmusys,
  ENDPOINTS_LEITURA,
  esperaAteReinicio,
} from "../src/server/servicos/emusys/cliente.ts";
import {
  chaveEvento,
  criarReceptorWebhooks,
  origemAutentica,
  registroEventosEmMemoria,
  type EfeitoWebhook,
} from "../src/server/servicos/emusys/webhooks.ts";
import {
  compararMatriculas,
  indiciosDeAulas,
  reconciliar,
  type LeituraPortal,
} from "../src/server/servicos/emusys/reconciliacao.ts";
import { ErroServico } from "../src/server/erros.ts";
import {
  criarSimulador,
  TOKEN_SINTETICO,
  type OpcoesSimulador,
} from "./fixtures/emusys-simulador.ts";

const PASTA = "src/server/servicos/emusys";
const fontes = () =>
  readdirSync(PASTA).map((n) => ({
    nome: n,
    texto: readFileSync(join(PASTA, n), "utf8"),
  }));

function montar(opSim: OpcoesSimulador = {}, tentativas429?: number) {
  const sim = criarSimulador(opSim);
  let relogio = 1_000_000;
  const esperas: number[] = [];
  const conector = criarConectorEmusys({
    transporte: sim.transporte,
    obterCredencial: () => TOKEN_SINTETICO,
    tentativas429,
    agoraMs: () => relogio,
    esperar: async (ms) => {
      esperas.push(ms);
      relogio += ms;
    },
  });
  return { sim, conector, esperas };
}

const codigo = (c: string) => (e: unknown) =>
  e instanceof ErroServico && e.codigo === c;

// ---------------------------------------------------------------------------
// Nenhuma rota de escrita
// ---------------------------------------------------------------------------

test("INT-01 · o conector expõe só consultas", () => {
  const { conector } = montar();
  assert.deepEqual(Object.keys(conector).sort(), [
    "listarAulas",
    "listarInstrumentos",
    "listarMatriculas",
    "listarProfessores",
    "situacaoLimite",
  ]);
  assert.ok(Object.isFrozen(conector));
});

test("INT-01 · o código do conector não contém método HTTP de escrita nem campo de método", () => {
  for (const f of fontes()) {
    const codigoSemComentarios = f.texto
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(
      codigoSemComentarios,
      /\b(POST|PUT|PATCH|DELETE)\b|method\s*:/,
      `${f.nome} não pode ter escrita`,
    );
  }
});

test("INT-01 · toda chamada vai a um caminho de leitura permitido, com cabeçalho token e sem Bearer", async () => {
  const { sim, conector } = montar();
  await conector.listarMatriculas();
  await conector.listarProfessores();
  await conector.listarAulas({ pessoaId: "501" });
  await conector.listarInstrumentos();
  const permitidos = Object.values(ENDPOINTS_LEITURA);
  assert.equal(sim.chamadas.length, 4);
  for (const c of sim.chamadas) {
    const u = new URL(c.url);
    assert.equal(u.origin + "/v1", "https://api.emusys.com.br/v1");
    assert.ok(permitidos.includes(u.pathname.replace(/^\/v1/, "") as never));
    assert.equal(c.cabecalhos.token, TOKEN_SINTETICO);
    assert.ok(
      !Object.keys(c.cabecalhos).some(
        (k) => k.toLowerCase() === "authorization",
      ),
    );
  }
});

test("INT-01 · sem transporte injetado o conector não é criado (nenhuma conexão real implícita)", () => {
  assert.throws(
    () => criarConectorEmusys({ obterCredencial: () => "x" } as never),
    codigo("E-TMP"),
  );
});

// Refinado em 02/12/2026, com autorização do responsável pelo projeto: o
// INT-01 exige receber webhooks e mostrar divergências na C-10, então duas
// rotas precisam entrar no conector. Só elas, e só pelas fachadas; o cliente
// da API e a ativação nunca saem da pasta (INT-01 §1 e §11). Registro:
// docs/CONECTOR-EMUSYS-PROTOTIPO.md.
const ENTRADAS_PERMITIDAS: Record<string, string[]> = {
  "src/app/api/integracao/emusys/[segredo]/[tipo]/route.ts": [
    "@/server/servicos/emusys/webhook-http",
  ],
  "src/app/api/integracao/divergencias/route.ts": [
    "@/server/servicos/emusys/divergencias",
  ],
};

test("INT-01 · fora da pasta, só as rotas permitidas importam o conector, e só pelas fachadas", () => {
  const achados: string[] = [];
  const varrer = (dir: string) => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n);
      const rel = p.replace(/\\/g, "/");
      if (statSync(p).isDirectory()) {
        if (rel !== PASTA) varrer(p);
        continue;
      }
      if (!/\.(ts|tsx)$/.test(n)) continue;
      const texto = readFileSync(p, "utf8");
      if (!/servicos\/emusys/.test(texto)) continue;
      const usados = [...texto.matchAll(/["']([^"']*servicos\/emusys[^"']*)["']/g)].map((m) => m[1]);
      const permitidos = ENTRADAS_PERMITIDAS[rel];
      if (!permitidos || usados.some((u) => !permitidos.includes(u)))
        achados.push(rel + " -> " + usados.join(", "));
    }
  };
  varrer("src");
  assert.deepEqual(achados, []);
  // O cliente da API e a ativação nunca são importados fora da pasta.
  for (const lista of Object.values(ENTRADAS_PERMITIDAS))
    for (const u of lista) assert.doesNotMatch(u, /cliente|ativacao/);
});

test("INT-01 · o conector não importa interface, features nem infraestrutura de cliente", () => {
  for (const f of fontes())
    assert.doesNotMatch(
      f.texto,
      /from\s+["'](react|next[/"']|.*\/(components|features|infrastructure)\/)/,
      f.nome,
    );
});

// ---------------------------------------------------------------------------
// Minimização
// ---------------------------------------------------------------------------

test("INT-01 · minimização: CPF, endereço, financeiro, contatos e lead_id não chegam ao Portal", async () => {
  const { conector } = montar();
  const tudo = JSON.stringify([
    await conector.listarMatriculas(),
    await conector.listarProfessores(),
    await conector.listarAulas({ pessoaId: "501" }),
  ]);
  for (const proibido of [
    "cpf",
    "endereco",
    "valor",
    '"financeiro"',
    "saldo",
    "parcelas",
    "forma_pagamento",
    "salario",
    "lead",
    "email",
    "telefone",
    "000.000.000-00",
    "111.111.111-11",
    "333.333.333-33",
    "Rua Fictícia",
    "123.45",
    "7001",
  ])
    assert.ok(
      !tudo.toLowerCase().includes(proibido.toLowerCase()),
      `vazou: ${proibido}`,
    );
});

test("INT-01 · matrícula minimizada: id da pessoa, disciplinas com professor como indício, responsável financeiro e data prevista", async () => {
  const { conector } = montar();
  const [a, b] = await conector.listarMatriculas();
  assert.deepEqual(a, {
    idPessoa: "501",
    nomeAluno: "Aluno Sintético A",
    disciplinas: [
      { disciplinaId: "11", tipo: "individual", idProfessorIndicio: "301" },
    ],
    qtdContratos: 2,
    motivoInativa: null,
    dataPrevistaUltimaAula: "2027-06-30",
    responsavel: {
      papel: "responsavel_financeiro_contratante",
      nome: "Contratante Sintético A",
    },
  });
  // o id da matrícula (9001) não é usado como id de pessoa nem de Jornada
  assert.ok(!JSON.stringify(a).includes("9001"));
  assert.equal(b.motivoInativa, "concluida");
  assert.ok(!("responsavelLegal" in (b.responsavel ?? {})));
});

test("INT-01 · aulas: professores[0] é o da aula e os seguintes são adicionais", async () => {
  const { conector } = montar();
  const [aula] = await conector.listarAulas({ pessoaId: "502" });
  assert.equal(aula.idProfessorDaAula, "302");
  assert.deepEqual(aula.idsProfessoresAdicionais, ["303"]);
  assert.equal(aula.disciplinaId, "12");
});

test("INT-01 · instrumentos: lista da escola (envelope { data })", async () => {
  const { conector } = montar();
  assert.equal((await conector.listarInstrumentos()).length, 2);
});

test("INT-01 · listarAulas exige o id da pessoa", async () => {
  const { conector } = montar();
  await assert.rejects(
    conector.listarAulas({ pessoaId: " " }),
    codigo("E-VAL"),
  );
});

// ---------------------------------------------------------------------------
// Limite de requisições e HTTP 429
// ---------------------------------------------------------------------------

test("INT-01 · 429: espera pelo X-RateLimit-Reset e tenta de novo, sem rajada", async () => {
  const { sim, conector, esperas } = montar({ respostas429: 2, reset: "5" });
  const r = await conector.listarMatriculas();
  assert.equal(r.length, 2);
  assert.equal(sim.chamadas.length, 3);
  assert.deepEqual(esperas, [5000, 5000]);
  assert.equal(conector.situacaoLimite(), "em_dia");
});

test("INT-01 · 429 persistente: número limitado de tentativas, E-TMP e situação limitada", async () => {
  const { sim, conector } = montar({ respostas429: 100 }, 3);
  await assert.rejects(conector.listarMatriculas(), codigo("E-TMP"));
  assert.equal(sim.chamadas.length, 4);
  assert.equal(conector.situacaoLimite(), "limitada_429");
});

test("INT-01 · X-RateLimit-Reset: segundos restantes ou instante Unix, limitado a um minuto", () => {
  const agora = 1_700_000_000_000;
  assert.equal(esperaAteReinicio("10", agora), 10_000);
  assert.equal(esperaAteReinicio(String(agora / 1000 + 7), agora), 7_000);
  assert.equal(esperaAteReinicio(null, agora), 60_000);
  assert.equal(esperaAteReinicio("9999", agora), 60_000);
  assert.equal(esperaAteReinicio("0", agora), 1_000);
});

// ---------------------------------------------------------------------------
// Credencial fora de logs, erros e retornos
// ---------------------------------------------------------------------------

test("INT-01 · credencial ausente de erros, logs e retornos", async () => {
  const saida: string[] = [];
  const originais = {
    log: console.log,
    warn: console.warn,
    error: console.error,
    info: console.info,
  };
  for (const k of Object.keys(originais) as (keyof typeof originais)[])
    console[k] = (...a: unknown[]) => void saida.push(a.map(String).join(" "));
  try {
    for (const op of [
      { falhaDeRede: true },
      { statusForcado: 500 },
      {},
    ] as OpcoesSimulador[]) {
      const { conector } = montar(op);
      try {
        saida.push(JSON.stringify(await conector.listarMatriculas()));
      } catch (e) {
        saida.push(String(e), (e as Error).stack ?? "", JSON.stringify(e));
      }
    }
  } finally {
    Object.assign(console, originais);
  }
  assert.ok(saida.length >= 3);
  assert.ok(!saida.join("\n").includes(TOKEN_SINTETICO));
});

test("INT-01 · sem credencial configurada: E-TMP antes de qualquer chamada", async () => {
  const sim = criarSimulador();
  const c = criarConectorEmusys({
    transporte: sim.transporte,
    obterCredencial: () => "",
  });
  await assert.rejects(c.listarMatriculas(), codigo("E-TMP"));
  assert.equal(sim.chamadas.length, 0);
});

// ---------------------------------------------------------------------------
// Webhooks
// ---------------------------------------------------------------------------

function receptor(falhar = false) {
  const registro = registroEventosEmMemoria();
  const aplicados: EfeitoWebhook[] = [];
  let falha = falhar;
  const r = criarReceptorWebhooks({
    registro,
    agora: () => new Date("2026-12-01T12:00:00.000Z"),
    aplicar: async (e) => {
      if (falha) throw new Error("banco indisponível");
      aplicados.push(e);
    },
  });
  return { r, registro, aplicados, consertar: () => void (falha = false) };
}

test("INT-01 · webhook duplicado não tem efeito (idempotência pela chave)", async () => {
  const { r, aplicados } = receptor();
  const corpo = { aluno: { id: 501 }, descricao: "Mudança sintética" };
  const a = await r.receber("matricula_alterada", corpo);
  const b = await r.receber("matricula_alterada", {
    descricao: "Mudança sintética",
    aluno: { id: 501 },
  });
  assert.equal(a.situacao, "processado");
  assert.equal(b.situacao, "duplicado");
  assert.equal(aplicados.length, 1);
  assert.equal(chaveEvento("matricula_alterada", corpo), a.chave);
});

test("INT-01 · matricula_alterada não muda titularidade: só sinaliza conferência", async () => {
  const { r, aplicados } = receptor();
  await r.receber("matricula_alterada", {
    aluno: { id: 501 },
    descricao: "Professor alterado para Prof(a) Sintético 9",
    id_professor: 309,
    contrato_atual: { disciplinas: [{ disciplina_id: 11, id_professor: 309 }] },
  });
  assert.deepEqual(aplicados, [
    { tipo: "conferir_matricula", idPessoa: "501" },
  ]);
  assert.ok(!JSON.stringify(aplicados).includes("309"));
});

test("INT-01 · matricula_finalizacao: data efetiva só do webhook; observações descartadas", async () => {
  const { r, registro, aplicados } = receptor();
  await r.receber("matricula_finalizacao", {
    id_aluno: 502,
    data_ultima_aula: "2026-11-28",
    motivo: "Interrompida",
    observacoes: "Texto livre sintético com dado sensível",
    cpf: "222.222.222-22",
  });
  assert.deepEqual(aplicados, [
    {
      tipo: "encerramento_administrativo",
      idPessoa: "502",
      dataEfetivaUltimaAula: "2026-11-28",
      motivo: "interrompida",
    },
  ]);
  const guardado = JSON.stringify(registro.todos());
  assert.ok(!guardado.includes("Texto livre"));
  assert.ok(!guardado.includes("222.222.222-22"));
  assert.equal(registro.todos()[0].recebidoEm, "2026-12-01T12:00:00.000Z");
});

test("INT-01 · matricula_renovacao: atualiza a contagem pela consulta, sem contratos anteriores", async () => {
  const { r, aplicados } = receptor();
  await r.receber("matricula_renovacao", {
    pessoa_id: "501",
    contrato_anterior: { valor: 1 },
  });
  assert.deepEqual(aplicados, [
    { tipo: "atualizar_contagem_contratos", idPessoa: "501" },
  ]);
});

test("INT-01 · falha ao aplicar: reprocessável sem perda", async () => {
  const { r, aplicados, consertar } = receptor(true);
  const a = await r.receber("matricula_alterada", { aluno: { id: 501 } });
  assert.equal(a.situacao, "falha_reprocessavel");
  assert.equal(a.codigoFalha, "E-TMP");
  assert.equal(
    (await r.receber("matricula_alterada", { aluno: { id: 501 } })).situacao,
    "duplicado",
  );
  consertar();
  const b = await r.reprocessar(a.chave);
  assert.equal(b.situacao, "processado");
  assert.equal(b.tentativas, 2);
  assert.equal(aplicados.length, 1);
});

test("INT-01 · evento sem id da pessoa ou de tipo desconhecido: E-VAL", async () => {
  const { r } = receptor();
  await assert.rejects(
    r.receber("matricula_alterada", { lead_id: 7001 }),
    codigo("E-VAL"),
  );
  await assert.rejects(
    r.receber("cobranca_gerada" as never, { aluno: { id: 1 } }),
    codigo("E-VAL"),
  );
});

test("INT-01 · origem: URL secreta comparada em tempo constante; sem segredo configurado, recusa", () => {
  assert.equal(origemAutentica("segredo-sintetico", "segredo-sintetico"), true);
  assert.equal(origemAutentica("outro", "segredo-sintetico"), false);
  assert.equal(origemAutentica("segredo-sintetico", ""), false);
  assert.equal(origemAutentica(undefined, "segredo-sintetico"), false);
});

// ---------------------------------------------------------------------------
// Reconciliação
// ---------------------------------------------------------------------------

function portal(over: Partial<LeituraPortal> = {}): LeituraPortal {
  return {
    vinculosPessoa: async () => ["501", "502", "599"],
    titularRegistrado: async (p, d) =>
      p === "501" && d === "11"
        ? "301"
        : p === "502" && d === "12"
          ? "309"
          : undefined,
    mapeamentoDisciplina: async (d) =>
      d === "11" || d === "12"
        ? { nucleoId: "nucleo-ficticio", etapa: "etapa-ficticia" }
        : null,
    ...over,
  };
}

test("INT-01 · reconciliação gera divergências para a C-10 sem alterar nada", async () => {
  const { sim, conector } = montar();
  const estados: string[] = [];
  const r = await reconciliar(conector, portal(), (s) => estados.push(s));
  assert.deepEqual(estados, ["em_reconciliacao", "em_dia"]);
  assert.equal(r.matriculasLidas, 2);
  assert.deepEqual(r.divergencias, [
    {
      tipo: "professor_disciplina_diverge_do_titular",
      tipoC10: "Professor vinculado",
      idPessoa: "502",
      disciplinaId: "12",
      idProfessorIndicio: "302",
      idTitularPortal: "309",
    },
    {
      tipo: "disciplina_sem_mapeamento_institucional",
      idPessoa: "502",
      disciplinaId: "99",
    },
    { tipo: "vinculo_sem_correspondente", idPessoa: "599" },
  ]);
  assert.equal(sim.chamadas.length, 1);
});

test("INT-01 · mapeamento de núcleo recebe só disciplina_id e tipo (nunca nome ou idade)", async () => {
  const recebidos: unknown[][] = [];
  const { conector } = montar();
  await compararMatriculas(
    await conector.listarMatriculas(),
    portal({ mapeamentoDisciplina: async (...a) => (recebidos.push(a), null) }),
  );
  assert.deepEqual(recebidos, [
    ["11", "individual"],
    ["12", "turma"],
    ["99", "individual"],
  ]);
});

test("INT-01 · professor da aula diferente do da disciplina vira indício único, não titularidade", async () => {
  const { conector } = montar();
  const [m] = await conector.listarMatriculas();
  const d = indiciosDeAulas(m, await conector.listarAulas({ pessoaId: "501" }));
  assert.deepEqual(d, [
    {
      tipo: "professor_da_aula_diverge_da_disciplina",
      tipoC10: "Professor vinculado",
      idPessoa: "501",
      disciplinaId: "11",
      idProfessorDaAula: "302",
      idProfessorIndicio: "301",
    },
  ]);
});

test("INT-01 · reconciliação sob 429 persistente termina como limitada", async () => {
  const { conector } = montar({ respostas429: 100 }, 1);
  const estados: string[] = [];
  await assert.rejects(
    reconciliar(conector, portal(), (s) => estados.push(s)),
    codigo("E-TMP"),
  );
  assert.deepEqual(estados, ["em_reconciliacao", "limitada_429"]);
});
