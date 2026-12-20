// F1.4 · Política central de autorização (E5), impedimento (CT-15 / ESC-74),
// designação excepcional (CT-21 / ESC-82..84) e negativos de segurança (RQ-29 / RQ-30).
// Os casos `todo` em tests/fase0/negativos.test.cjs seguem preservados na Fase 0;
// aqui se comprova o comportamento real na camada de servidor e no PostgreSQL.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { criarBancoTeste, jornadaPorRef, type BancoTeste, aulasDiarias } from "./banco.ts";
import { ErroServico } from "../../src/server/erros.ts";
import {
  autorizarDecisaoMerito,
  autorizarEscritaJornada,
  autorizarLeituraCategoria,
  listarJornadasAutorizadas,
} from "../../src/server/autorizacao/politica.ts";
import {
  acionarDesignacao,
  criarSituacaoInstitucional,
  registrarConcessaoExtraordinaria,
  registrarDesfechoDesignacao,
  registrarImpedimento,
  registrarInstrumentoDesignacao,
} from "../../src/server/servicos/impedimento.ts";
import {
  registrarTransicaoAutorizada,
  SUBSTITUICAO,
  TROCA_DEFINITIVA,
} from "../../src/server/servicos/titularidade.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";

let db: BancoTeste;
let diretora1Id: string;
let diretora2Id: string;
let coordBaseId: string;
let coordSemNucleoId: string;
let profTitularId: string;
let profOutroId: string;
let profSuplenteId: string;
let jornadaKidsId: string;
let jornadaBaseId: string;

const err = (c: string) => (e: unknown) =>
  e instanceof ErroServico && e.codigo === c;

const sessao = (
  profissionalId: string,
  competencias: SessaoPortal["competencias"],
  segundoFatorAtivo = true,
): SessaoPortal => ({
  contaId: randomUUID(),
  profissionalId,
  competencias,
  segundoFatorAtivo,
});

async function criarProfComConta(
  nome: string,
  email: string,
  competencia?: "direcao" | "coordenacao" | "professor",
): Promise<string> {
  const profId = (
    await db.app.query<{ id: string }>(
      `INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`,
      [nome],
    )
  ).rows[0].id;
  const contaId = (
    await db.app.query<{ id: string }>(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, $2, $3, true, 'ativa') RETURNING id`,
      [profId, nome, email],
    )
  ).rows[0].id;
  if (competencia) {
    await db.app.query(
      `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio)
       VALUES ($1, $2, $3, current_date - 1)`,
      [contaId, competencia, db.profissionais.direcao],
    );
  }
  return profId;
}

before(async () => {
  db = await criarBancoTeste();
  diretora1Id = db.profissionais.direcao;
  // Conta ativa para a diretora 1 (necessária para contagem de diretoras vigentes no CT-15).
  const contaD1 = (
    await db.app.query<{ id: string }>(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, 'Diretora 1 Fictícia', 'd1@ficticio.test', true, 'ativa') RETURNING id`,
      [diretora1Id],
    )
  ).rows[0].id;
  await db.app.query(
    `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio)
     VALUES ($1, 'direcao', $2, current_date - 1)`,
    [contaD1, db.profissionais.coordenacao],
  );

  diretora2Id = await criarProfComConta(
    "Diretora 2 Fictícia",
    "d2@ficticio.test",
    "direcao",
  );
  coordBaseId = await criarProfComConta(
    "Coord Base Fictícia",
    "coord.base@ficticio.test",
    "coordenacao",
  );
  await db.app.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, 'base-musical', $2, current_date - 1)`,
    [coordBaseId, diretora1Id],
  );
  coordSemNucleoId = await criarProfComConta(
    "Coord Sem Núcleo Fictícia",
    "coord.sem@ficticio.test",
    "coordenacao",
  );

  // helena-v é KIDS; busca o titular vigente dela no banco.
  jornadaKidsId = (await jornadaPorRef(db, "helena-v")).id;
  profTitularId = (
    await db.app.query<{ profissional_id: string }>(
      `SELECT profissional_id FROM periodo_titularidade
        WHERE jornada_id = $1 AND tipo = 'titular' AND fim IS NULL LIMIT 1`,
      [jornadaKidsId],
    )
  ).rows[0].profissional_id;

  profOutroId = await criarProfComConta(
    "Outro Prof Fictício",
    "outro.prof@ficticio.test",
    "professor",
  );
  profSuplenteId = await criarProfComConta(
    "Suplente Fictício",
    "suplente@ficticio.test",
    "professor",
  );

  // Cria uma Jornada em 'base-musical' com profOutroId como titular vigente e mesmo nome (homônimo!)
  const pessoaHomonima = (
    await db.app.query<{ id: string }>(
      `INSERT INTO pessoa (nome) VALUES ('Helena V. Fictícia') RETURNING id`,
    )
  ).rows[0].id;
  jornadaBaseId = (
    await db.app.query<{ id: string }>(
      `INSERT INTO jornada (pessoa_id, nucleo_id, descricao, etapa)
       VALUES ($1, 'base-musical', 'Violão · Base Musical (Fictício)', 'Etapa 1') RETURNING id`,
      [pessoaHomonima],
    )
  ).rows[0].id;
  await db.app.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, registrado_por)
     VALUES ($1, $2, 'titular', current_date - 10, $3)`,
    [jornadaBaseId, profOutroId, diretora1Id],
  );
  // A vigência da ESC-36 precisa de aulas previstas na agenda.
  await aulasDiarias(db, [jornadaKidsId, jornadaBaseId], "2026-11-25", "2026-12-15");
});

after(async () => {
  await db?.encerrar();
});

test("RQ-29 MFA · D5 revogada: Direção e Coordenação operam sem segundo fator; sessão ausente segue E-AUT", async () => {
  const sSemMfa = sessao(diretora1Id, ["direcao"], false);
  await autorizarLeituraCategoria(db.app, sSemMfa, { categoria: "A" });
  const sCoordSemMfa = sessao(coordBaseId, ["coordenacao"], false);
  await autorizarEscritaJornada(db.app, sCoordSemMfa, jornadaBaseId, "gestao");
  await assert.rejects(
    autorizarLeituraCategoria(db.app, null as unknown as SessaoPortal, { categoria: "A" }),
    err("E-AUT"),
  );
});

test("E5 / RQ-29 · Professor não lê C1/C2/C3, não acessa Jornada alheia nem executa ESC-36", async () => {
  const sProf = sessao(profTitularId, ["professor"]);
  // Lê categoria B da própria Jornada vigente (helena-v): OK
  await autorizarLeituraCategoria(db.app, sProf, {
    categoria: "B",
    jornadaId: jornadaKidsId,
  });
  // Lê planejamento privado E próprio: OK
  await autorizarLeituraCategoria(db.app, sProf, {
    categoria: "E",
    autorId: profTitularId,
  });
  // Recusa Jornada de outro professor (DV-11)
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sProf, {
      categoria: "B",
      jornadaId: jornadaBaseId,
    }),
    err("E-PERM"),
  );
  // Recusa C1, C2, C3 e ESC-36 (gestão)
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sProf, {
      categoria: "C1",
      jornadaId: jornadaKidsId,
    }),
    err("E-PERM"),
  );
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sProf, { categoria: "C2" }),
    err("E-PERM"),
  );
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sProf, {
      categoria: "C3",
      jornadaId: jornadaKidsId,
      finalidade: "Acompanhamento",
    }),
    err("E-PERM"),
  );
  await assert.rejects(
    registrarTransicaoAutorizada(db.app, sProf, {
      jornadaId: jornadaKidsId,
      versaoEsperada: 1,
      chaveOperacao: randomUUID(),
      tipo: TROCA_DEFINITIVA,
      profissionalId: profOutroId,
      inicio: "2026-12-01",
    }),
    err("E-PERM"),
  );
});

test("E5 / RQ-29 · Direção e Coordenação nunca leem Planejamento Privado (E); C3 exige finalidade e audita", async () => {
  const sDir = sessao(diretora1Id, ["direcao"]);
  const sCoord = sessao(coordBaseId, ["coordenacao"]);
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sDir, {
      categoria: "E",
      autorId: profTitularId,
    }),
    err("E-PERM"),
  );
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sCoord, {
      categoria: "E",
      autorId: profOutroId,
    }),
    err("E-PERM"),
  );
  // Coordenador sem núcleo não acessa Jornada de outro núcleo nem C2
  const sCoordSem = sessao(coordSemNucleoId, ["coordenacao"]);
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sCoordSem, {
      categoria: "B",
      jornadaId: jornadaBaseId,
    }),
    err("E-PERM"),
  );
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sCoord, { categoria: "C2" }),
    err("E-PERM"),
  );

  // C3 exige finalidade (E-VAL) e audita quando autorizada (LF)
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sCoord, {
      categoria: "C3",
      jornadaId: jornadaBaseId,
      finalidade: "   ",
    }),
    err("E-VAL"),
  );
  await autorizarLeituraCategoria(db.app, sCoord, {
    categoria: "C3",
    jornadaId: jornadaBaseId,
    finalidade: "Atendimento de saúde declarado",
  });
  const audC3 = await db.admin.query(
    `SELECT operacao, categoria FROM auditoria
      WHERE ator_id = $1 AND operacao = 'leitura.c3.finalidade'`,
    [coordBaseId],
  );
  assert.equal(audC3.rowCount, 1);
  assert.equal(audC3.rows[0].categoria, "C3");
});

test("RQ-30 Inferência · erro neutro e busca por homônimo não revela Jornada de outro professor", async () => {
  const sProf = sessao(profTitularId, ["professor"]);
  let msgExistente = "";
  let msgInexistente = "";
  try {
    await autorizarLeituraCategoria(db.app, sProf, {
      categoria: "B",
      jornadaId: jornadaBaseId,
    });
  } catch (e) {
    msgExistente = (e as Error).message;
  }
  try {
    await autorizarLeituraCategoria(db.app, sProf, {
      categoria: "B",
      jornadaId: randomUUID(),
    });
  } catch (e) {
    msgInexistente = (e as Error).message;
  }
  assert.equal(msgExistente, msgInexistente);

  // Busca por "Helena" como profTitularId retorna só a Jornada em que ele é titular (KIDS),
  // nunca a jornadaBaseId do homônimo de profOutroId.
  const lista = await listarJornadasAutorizadas(db.app, sProf, "Helena");
  assert.ok(lista.some((j) => j.id === jornadaKidsId));
  assert.ok(!lista.some((j) => j.id === jornadaBaseId));
});

test("RQ-29 Concessão · concessão vencida não autoriza; vigente autoriza; autoconcessão é recusada", async () => {
  const sDir = sessao(diretora1Id, ["direcao"]);
  const sCoordSem = sessao(coordSemNucleoId, ["coordenacao"]);

  await assert.rejects(
    registrarConcessaoExtraordinaria(db.app, sDir, {
      beneficiarioId: diretora1Id,
      escopo: `jornada:${jornadaBaseId}`,
      justificativa: "Tentativa de autoconcessão",
      inicio: "2026-01-01",
      fim: "2099-12-31",
      chaveOperacao: randomUUID(),
    }),
    err("E-PERM"),
  );

  // Concessão vencida (datas no passado pelo relógio do servidor)
  await registrarConcessaoExtraordinaria(db.app, sDir, {
    beneficiarioId: coordSemNucleoId,
    escopo: `jornada:${jornadaBaseId}`,
    justificativa: "Concessão antiga vencida",
    inicio: "2020-01-01",
    fim: "2020-01-10",
    chaveOperacao: randomUUID(),
  });
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sCoordSem, {
      categoria: "B",
      jornadaId: jornadaBaseId,
    }),
    err("E-PERM"),
  );

  // Concessão vigente no relógio do servidor
  await registrarConcessaoExtraordinaria(db.app, sDir, {
    beneficiarioId: coordSemNucleoId,
    escopo: `jornada:${jornadaBaseId}`,
    justificativa: "Apoio temporário autorizado",
    inicio: "2020-01-01",
    fim: "2099-12-31",
    chaveOperacao: randomUUID(),
  });
  await autorizarLeituraCategoria(db.app, sCoordSem, {
    categoria: "B",
    jornadaId: jornadaBaseId,
  });
});

test("CT-15 / CT-21 · impedimento simultâneo, designação com suplente apto e desfecho documentado", async () => {
  const sD1 = sessao(diretora1Id, ["direcao"]);
  const sD2 = sessao(diretora2Id, ["direcao"]);
  const sDesignado = sessao(profOutroId, ["professor"]);
  const sSuplente = sessao(profSuplenteId, ["professor"]);

  const sit = await criarSituacaoInstitucional(db.app, sD1, {
    referencia: `caso-f14-${randomUUID()}`,
    tipo: "esc-40",
    chaveOperacao: randomUUID(),
  });

  // 1. Impedimento da diretora 1 (com motivo obrigatório): ela mantém leitura C2, mas não decide mérito.
  await assert.rejects(
    registrarImpedimento(db.app, sD1, {
      situacaoId: sit.situacaoId,
      profissionalId: diretora1Id,
      motivo: "   ",
      versaoEsperada: sit.versao,
      chaveOperacao: randomUUID(),
    }),
    err("E-VAL"),
  );

  const imp1 = await registrarImpedimento(db.app, sD1, {
    situacaoId: sit.situacaoId,
    profissionalId: diretora1Id,
    motivo: "Vínculo direto fictício com o caso",
    versaoEsperada: sit.versao,
    chaveOperacao: randomUUID(),
  });
  assert.equal(imp1.estadoSituacao, "aberta");

  // GOV-02: diretora 1 impedida mantém leitura C2 integral, mas recebe E-PERM no mérito
  await autorizarLeituraCategoria(db.app, sD1, {
    categoria: "C2",
    situacaoId: sit.situacaoId,
  });
  await assert.rejects(
    autorizarDecisaoMerito(db.app, sD1, sit.situacaoId),
    err("E-PERM"),
  );
  // Diretora 2 ainda apta pode decidir
  await autorizarDecisaoMerito(db.app, sD2, sit.situacaoId);

  // 2. Diretora 2 registra instrumento de designação (A-01) antes de se declarar impedida.
  // Autodesignação recusada:
  await assert.rejects(
    registrarInstrumentoDesignacao(db.app, sD2, {
      referenciaAto: "Ato A-01/2026",
      designadoId: diretora2Id,
      competenciasAutorizadas: ["direcao"],
      tiposSituacao: ["esc-40"],
      limites: "Apenas encaminhamento administrativo",
      fundamento: "Tentativa inválida",
      inicio: "2020-01-01",
      fim: "2099-12-31",
      chaveOperacao: randomUUID(),
    }),
    err("E-PERM"),
  );

  const inst = await registrarInstrumentoDesignacao(db.app, sD2, {
    referenciaAto: "Ato A-01/2026",
    designadoId: profOutroId,
    suplenteId: profSuplenteId,
    competenciasAutorizadas: ["direcao"],
    tiposSituacao: ["esc-40"],
    limites: "Somente situação abrangida",
    fundamento: "Prevenção de impedimento simultâneo",
    inicio: "2020-01-01",
    fim: "2099-12-31",
    chaveOperacao: randomUUID(),
    situacaoContextoId: sit.situacaoId,
  });

  // 3. Impedimento simultâneo da diretora 2 -> estado pendente_encaminhamento
  const imp2 = await registrarImpedimento(db.app, sD2, {
    situacaoId: sit.situacaoId,
    profissionalId: diretora2Id,
    motivo: "Conflito fictício secundário",
    versaoEsperada: imp1.versaoSituacao,
    chaveOperacao: randomUUID(),
  });
  assert.equal(imp2.estadoSituacao, "pendente_encaminhamento");
  await assert.rejects(
    autorizarDecisaoMerito(db.app, sD2, sit.situacaoId),
    err("E-PERM"),
  );

  // 4. Designado também fica impedido -> acionamento deve passar ao suplente apto (A-01 art. 12)
  const impDes = await registrarImpedimento(db.app, sDesignado, {
    situacaoId: sit.situacaoId,
    profissionalId: profOutroId,
    motivo: "Autodeclaração do designado",
    versaoEsperada: imp2.versaoSituacao,
    chaveOperacao: randomUUID(),
  });

  const ac = await acionarDesignacao(db.app, sD1, {
    situacaoId: sit.situacaoId,
    instrumentoId: inst.instrumentoId,
    fundamento: "Acionamento conforme A-01",
    versaoEsperada: impDes.versaoSituacao,
    chaveOperacao: randomUUID(),
  });
  assert.equal(ac.atuanteId, profSuplenteId);
  assert.equal(ac.estadoSituacao, "acionada");

  // Suplente acionado lê C2 DAQUELA situação, mas continua sem acesso geral C2 (art. 7º)
  await autorizarLeituraCategoria(db.app, sSuplente, {
    categoria: "C2",
    situacaoId: sit.situacaoId,
  });
  await assert.rejects(
    autorizarLeituraCategoria(db.app, sSuplente, { categoria: "C2" }),
    err("E-PERM"),
  );

  // 5. Desfecho exige encaminhamento válido (E-VAL sem referência); com referência, encerra.
  await assert.rejects(
    registrarDesfechoDesignacao(db.app, sSuplente, {
      situacaoId: sit.situacaoId,
      encaminhamentoRef: "",
      fundamento: "Sem referência",
      versaoEsperada: ac.versaoSituacao,
      chaveOperacao: randomUUID(),
    }),
    err("E-VAL"),
  );

  const desfecho = await registrarDesfechoDesignacao(db.app, sSuplente, {
    situacaoId: sit.situacaoId,
    encaminhamentoRef: "PROC-EXT-2026-001",
    fundamento: "Encaminhamento externo documentado",
    versaoEsperada: ac.versaoSituacao,
    chaveOperacao: randomUUID(),
  });
  assert.equal(desfecho.estadoSituacao, "encerrada_administrativamente");

  // 6. Auditoria não contém o motivo em texto livre nem a aplicação apaga registros.
  const aud = await db.admin.query(
    `SELECT referencias FROM auditoria WHERE entidade_id = $1`,
    [sit.situacaoId],
  );
  assert.ok(
    !JSON.stringify(aud.rows).includes("Vínculo direto fictício"),
    "auditoria referencial sem conteúdo C2",
  );
  await assert.rejects(
    db.app.query(`DELETE FROM impedimento WHERE id = $1`, [imp1.impedimentoId]),
    /permission denied|insufficient_privilege/,
  );
  // Instrumento já acionado não pode ter competências alteradas retroativamente
  await assert.rejects(
    db.app.query(
      `UPDATE instrumento_designacao SET competencias_autorizadas = ARRAY['professor'] WHERE id = $1`,
      [inst.instrumentoId],
    ),
    /retroativamente/,
  );
});

test("ESC-36 servidor autorizado · Coordenação do núcleo e Direção executam; Coordenação de outro núcleo recebe E-PERM", async () => {
  const sCoordBase = sessao(coordBaseId, ["coordenacao"]);
  const sCoordSem = sessao(coordSemNucleoId, ["coordenacao"]);
  const sDir = sessao(diretora1Id, ["direcao"]);

  // Coordenação sem o núcleo da Jornada (base-musical) é barrada
  await assert.rejects(
    registrarTransicaoAutorizada(db.app, sCoordSem, {
      jornadaId: jornadaBaseId,
      versaoEsperada: 1,
      chaveOperacao: randomUUID(),
      tipo: SUBSTITUICAO,
      profissionalId: profSuplenteId,
      inicio: "2026-12-01",
      fim: "2026-12-02",
    }),
    err("E-PERM"),
  );

  // Coordenação com o núcleo base-musical executa substituição pontual
  const vAntes = (
    await db.app.query<{ versao: number }>(
      `SELECT versao FROM jornada WHERE id = $1`,
      [jornadaBaseId],
    )
  ).rows[0].versao;
  const rCoord = await registrarTransicaoAutorizada(db.app, sCoordBase, {
    jornadaId: jornadaBaseId,
    versaoEsperada: vAntes,
    chaveOperacao: randomUUID(),
    tipo: SUBSTITUICAO,
    profissionalId: profSuplenteId,
    inicio: "2026-12-01",
    fim: "2026-12-02",
  });
  assert.equal(rCoord.versao, vAntes + 1);

  // Direção executa em qualquer núcleo (KIDS)
  const vKids = (
    await db.app.query<{ versao: number }>(
      `SELECT versao FROM jornada WHERE id = $1`,
      [jornadaKidsId],
    )
  ).rows[0].versao;
  const rDir = await registrarTransicaoAutorizada(db.app, sDir, {
    jornadaId: jornadaKidsId,
    versaoEsperada: vKids,
    chaveOperacao: randomUUID(),
    tipo: SUBSTITUICAO,
    profissionalId: profOutroId,
    inicio: "2026-12-05",
    fim: "2026-12-06",
  });
  assert.equal(rDir.versao, vKids + 1);
});

test("E5 C1 Direção (LR) · leitura técnica pela Direção grava auditoria em C1", async () => {
  const sDir = sessao(diretora1Id, ["direcao"]);
  await autorizarLeituraCategoria(db.app, sDir, {
    categoria: "C1",
    jornadaId: jornadaKidsId,
  });
  const audC1 = await db.admin.query(
    `SELECT operacao, categoria, entidade_id
       FROM auditoria
      WHERE ator_id = $1
        AND operacao = 'leitura.c1.direcao'
        AND entidade_id = $2`,
    [diretora1Id, jornadaKidsId],
  );
  assert.ok((audC1.rowCount ?? 0) >= 1);
  assert.equal(audC1.rows[0].categoria, "C1");
});

test("CT-15 / CT-21 · concorrência (E-VER) e idempotência (E-DUP) nos serviços de impedimento e designação", async () => {
  const sD1 = sessao(diretora1Id, ["direcao"]);
  const sD2 = sessao(diretora2Id, ["direcao"]);

  const sit = await criarSituacaoInstitucional(db.app, sD1, {
    referencia: `caso-ver-dup-${randomUUID()}`,
    tipo: "esc-41",
    chaveOperacao: randomUUID(),
  });

  // Repetir criação com mesma chave retorna repetida: true
  const chaveImp = randomUUID();
  const imp = await registrarImpedimento(db.app, sD1, {
    situacaoId: sit.situacaoId,
    profissionalId: diretora1Id,
    motivo: "Conflito de teste",
    versaoEsperada: sit.versao,
    chaveOperacao: chaveImp,
  });
  const impRep = await registrarImpedimento(db.app, sD1, {
    situacaoId: sit.situacaoId,
    profissionalId: diretora1Id,
    motivo: "Conflito de teste",
    versaoEsperada: sit.versao,
    chaveOperacao: chaveImp,
  });
  assert.equal(impRep.repetida, true);
  assert.equal(impRep.impedimentoId, imp.impedimentoId);

  // Reusar mesma chave por outro ator retorna E-DUP
  await assert.rejects(
    registrarImpedimento(db.app, sD2, {
      situacaoId: sit.situacaoId,
      profissionalId: diretora2Id,
      motivo: "Outro ator",
      versaoEsperada: imp.versaoSituacao,
      chaveOperacao: chaveImp,
    }),
    err("E-DUP"),
  );

  // Versão desatualizada em registrarImpedimento retorna E-VER
  await assert.rejects(
    registrarImpedimento(db.app, sD2, {
      situacaoId: sit.situacaoId,
      profissionalId: diretora2Id,
      motivo: "Versão antiga",
      versaoEsperada: sit.versao,
      chaveOperacao: randomUUID(),
    }),
    err("E-VER"),
  );

  const inst = await registrarInstrumentoDesignacao(db.app, sD2, {
    referenciaAto: "Ato A-01/2026-B",
    designadoId: profOutroId,
    competenciasAutorizadas: ["direcao"],
    tiposSituacao: ["esc-41"],
    limites: "Encaminhamento",
    fundamento: "Prevenção",
    inicio: "2020-01-01",
    fim: "2099-12-31",
    chaveOperacao: randomUUID(),
  });

  // Versão desatualizada em acionarDesignacao retorna E-VER
  await assert.rejects(
    acionarDesignacao(db.app, sD2, {
      situacaoId: sit.situacaoId,
      instrumentoId: inst.instrumentoId,
      fundamento: "Versão antiga",
      versaoEsperada: sit.versao,
      chaveOperacao: randomUUID(),
    }),
    err("E-VER"),
  );

  const chaveAc = randomUUID();
  const ac = await acionarDesignacao(db.app, sD2, {
    situacaoId: sit.situacaoId,
    instrumentoId: inst.instrumentoId,
    fundamento: "Acionamento válido",
    versaoEsperada: imp.versaoSituacao,
    chaveOperacao: chaveAc,
  });
  const acRep = await acionarDesignacao(db.app, sD2, {
    situacaoId: sit.situacaoId,
    instrumentoId: inst.instrumentoId,
    fundamento: "Acionamento válido",
    versaoEsperada: imp.versaoSituacao,
    chaveOperacao: chaveAc,
  });
  assert.equal(acRep.repetida, true);

  // Versão desatualizada em registrarDesfechoDesignacao retorna E-VER
  await assert.rejects(
    registrarDesfechoDesignacao(db.app, sD2, {
      situacaoId: sit.situacaoId,
      encaminhamentoRef: "PROC-VER-01",
      fundamento: "Versão antiga",
      versaoEsperada: imp.versaoSituacao,
      chaveOperacao: randomUUID(),
    }),
    err("E-VER"),
  );

  const chaveDesf = randomUUID();
  const desf = await registrarDesfechoDesignacao(db.app, sD2, {
    situacaoId: sit.situacaoId,
    encaminhamentoRef: "PROC-VER-02",
    fundamento: "Encerramento válido",
    versaoEsperada: ac.versaoSituacao,
    chaveOperacao: chaveDesf,
  });
  const desfRep = await registrarDesfechoDesignacao(db.app, sD2, {
    situacaoId: sit.situacaoId,
    encaminhamentoRef: "PROC-VER-02",
    fundamento: "Encerramento válido",
    versaoEsperada: ac.versaoSituacao,
    chaveOperacao: chaveDesf,
  });
  assert.equal(desfRep.repetida, true);
  assert.equal(desfRep.estadoSituacao, desf.estadoSituacao);
});

test("CT-21 bordas · instrumento vencido, tipo incompatível, sem suplente apto, diretora impedida e desfecho não autorizado", async () => {
  const sD1 = sessao(diretora1Id, ["direcao"]);
  const sD2 = sessao(diretora2Id, ["direcao"]);
  const sProf = sessao(profTitularId, ["professor"]);

  const sit = await criarSituacaoInstitucional(db.app, sD1, {
    referencia: `caso-bordas-${randomUUID()}`,
    tipo: "esc-42",
    chaveOperacao: randomUUID(),
  });
  const impD1 = await registrarImpedimento(db.app, sD1, {
    situacaoId: sit.situacaoId,
    profissionalId: diretora1Id,
    motivo: "Impedimento da D1",
    versaoEsperada: sit.versao,
    chaveOperacao: randomUUID(),
  });

  // Diretora impedida não pode registrar instrumento vinculado à situação
  await assert.rejects(
    registrarInstrumentoDesignacao(db.app, sD1, {
      referenciaAto: "Ato inválido",
      designadoId: profOutroId,
      competenciasAutorizadas: ["direcao"],
      tiposSituacao: ["esc-42"],
      limites: "Limite",
      fundamento: "Fundamento",
      inicio: "2020-01-01",
      fim: "2099-12-31",
      chaveOperacao: randomUUID(),
      situacaoContextoId: sit.situacaoId,
    }),
    err("E-PERM"),
  );

  // Instrumento vencido não pode ser acionado (E-VAL)
  const instVencido = await registrarInstrumentoDesignacao(db.app, sD2, {
    referenciaAto: "Ato vencido",
    designadoId: profOutroId,
    competenciasAutorizadas: ["direcao"],
    tiposSituacao: ["esc-42"],
    limites: "Limite",
    fundamento: "Fundamento",
    inicio: "2020-01-01",
    fim: "2020-01-10",
    chaveOperacao: randomUUID(),
  });
  await assert.rejects(
    acionarDesignacao(db.app, sD2, {
      situacaoId: sit.situacaoId,
      instrumentoId: instVencido.instrumentoId,
      fundamento: "Tentativa vencida",
      versaoEsperada: impD1.versaoSituacao,
      chaveOperacao: randomUUID(),
    }),
    err("E-VAL"),
  );

  // Instrumento de outro tipo de situação é recusado (E-VAL)
  const instOutroTipo = await registrarInstrumentoDesignacao(db.app, sD2, {
    referenciaAto: "Ato outro tipo",
    designadoId: profOutroId,
    competenciasAutorizadas: ["direcao"],
    tiposSituacao: ["esc-40"],
    limites: "Limite",
    fundamento: "Fundamento",
    inicio: "2020-01-01",
    fim: "2099-12-31",
    chaveOperacao: randomUUID(),
  });
  await assert.rejects(
    acionarDesignacao(db.app, sD2, {
      situacaoId: sit.situacaoId,
      instrumentoId: instOutroTipo.instrumentoId,
      fundamento: "Tipo incompatível",
      versaoEsperada: impD1.versaoSituacao,
      chaveOperacao: randomUUID(),
    }),
    err("E-VAL"),
  );

  // Designado e suplente ambos impedidos -> E-PERM
  const instComSuplente = await registrarInstrumentoDesignacao(db.app, sD2, {
    referenciaAto: "Ato ambos impedidos",
    designadoId: profOutroId,
    suplenteId: profSuplenteId,
    competenciasAutorizadas: ["direcao"],
    tiposSituacao: ["esc-42"],
    limites: "Limite",
    fundamento: "Fundamento",
    inicio: "2020-01-01",
    fim: "2099-12-31",
    chaveOperacao: randomUUID(),
  });
  const impDes = await registrarImpedimento(db.app, sD2, {
    situacaoId: sit.situacaoId,
    profissionalId: profOutroId,
    motivo: "Impedimento do designado",
    versaoEsperada: impD1.versaoSituacao,
    chaveOperacao: randomUUID(),
  });
  const impSup = await registrarImpedimento(db.app, sD2, {
    situacaoId: sit.situacaoId,
    profissionalId: profSuplenteId,
    motivo: "Impedimento do suplente",
    versaoEsperada: impDes.versaoSituacao,
    chaveOperacao: randomUUID(),
  });
  await assert.rejects(
    acionarDesignacao(db.app, sD2, {
      situacaoId: sit.situacaoId,
      instrumentoId: instComSuplente.instrumentoId,
      fundamento: "Sem suplente apto",
      versaoEsperada: impSup.versaoSituacao,
      chaveOperacao: randomUUID(),
    }),
    err("E-PERM"),
  );

  // Usuário sem Direção nem acionamento ativo não encerra desfecho (E-PERM)
  await assert.rejects(
    registrarDesfechoDesignacao(db.app, sProf, {
      situacaoId: sit.situacaoId,
      encaminhamentoRef: "PROC-NAO-AUTORIZADO",
      fundamento: "Tentativa sem perfil",
      versaoEsperada: impSup.versaoSituacao,
      chaveOperacao: randomUUID(),
    }),
    err("E-PERM"),
  );
});

test("E5 Professor substituto e vigência · substituto vigente acessa e escreve; período encerrado ou futuro não autoriza", async () => {
  const profSubVigenteId = await criarProfComConta(
    "Prof Substituto Vigente",
    "sub.vigente@ficticio.test",
    "professor",
  );
  const profSubVencidoId = await criarProfComConta(
    "Prof Substituto Vencido",
    "sub.vencido@ficticio.test",
    "professor",
  );
  const profSubFuturoId = await criarProfComConta(
    "Prof Substituto Futuro",
    "sub.futuro@ficticio.test",
    "professor",
  );

  await db.app.query(
    `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, registrado_por)
     VALUES ($1, $2, 'substituicao', current_date - 1, current_date + 2, $5),
            ($1, $3, 'substituicao', '2020-01-01', '2020-01-05', $5),
            ($1, $4, 'substituicao', current_date + 5, current_date + 10, $5)`,
    [jornadaBaseId, profSubVigenteId, profSubVencidoId, profSubFuturoId, diretora1Id],
  );

  const sVigente = sessao(profSubVigenteId, ["professor"]);
  const sVencido = sessao(profSubVencidoId, ["professor"]);
  const sFuturo = sessao(profSubFuturoId, ["professor"]);

  // Substituto vigente lê B, escreve pedagógica e enxerga a Jornada
  await autorizarLeituraCategoria(db.app, sVigente, {
    categoria: "B",
    jornadaId: jornadaBaseId,
  });
  await autorizarEscritaJornada(db.app, sVigente, jornadaBaseId, "pedagogica");
  const listaVigente = await listarJornadasAutorizadas(db.app, sVigente);
  assert.ok(listaVigente.some((j) => j.id === jornadaBaseId));

  // Substituto vencido ou futuro é recusado e não lista a Jornada
  for (const sInapto of [sVencido, sFuturo]) {
    await assert.rejects(
      autorizarLeituraCategoria(db.app, sInapto, {
        categoria: "B",
        jornadaId: jornadaBaseId,
      }),
      err("E-PERM"),
    );
    await assert.rejects(
      autorizarEscritaJornada(db.app, sInapto, jornadaBaseId, "pedagogica"),
      err("E-PERM"),
    );
    const lista = await listarJornadasAutorizadas(db.app, sInapto);
    assert.ok(!lista.some((j) => j.id === jornadaBaseId));
  }
});
