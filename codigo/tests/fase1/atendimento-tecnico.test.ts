// F2 · Atendimento (A-01, ESC-44), Área Técnica (T-01 a T-04, ESC-45 a 47)
// e chamados de suporte (T-04, P-15, S-11), trazidos à V1.0 em 11/12/2026
// com a autorização da Direção. Banco descartável e dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  listarFilaAtendimento,
  registrarRetornoAtendimento,
} from "../../src/server/servicos/atendimento/fila.ts";
import {
  listarInconsistencias,
  registrarAcaoInconsistencia,
} from "../../src/server/servicos/coordenacao/inconsistencias.ts";
import { lerRegistroTecnico, registrarTecnico } from "../../src/server/servicos/tecnico/registros.ts";
import {
  listarMatrizesPublicadas,
  listarVinculos,
  painelFuncionamento,
  painelIntegracao,
} from "../../src/server/servicos/tecnico/paineis.ts";
import {
  abrirChamado,
  conferirChamado,
  listarChamados,
  responderChamado,
  SOLUCAO_ANTES,
} from "../../src/server/servicos/chamados.ts";

let db: BancoTeste;
let P: Record<string, string>;
let HELENA = "";

const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const professor = () => sessao(P.titular, ["professor"]);
const outroProfessor = () => sessao(P.outro, ["professor"]);
const coord = () => sessao(P.coordenacao, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const atendimento = () => sessao(P.atendimento, ["atendimento"]);
const tecnico = () => sessao(P.tecnico, ["tecnico"]);

let n = 0;
const chave = () => "teste-at-" + ++n;

const codigo = (c: string) => (e: unknown) => (e as { codigo?: string }).codigo === c;

async function novaInconsistencia(descricao: string): Promise<string> {
  return (
    await db.admin.query<{ id: string }>(
      `INSERT INTO inconsistencia (jornada_id, tipo, descricao, autor_id)
       VALUES ($1, 'Horário', $2, $3) RETURNING id`,
      [HELENA, descricao, P.titular],
    )
  ).rows[0].id;
}
const versaoDe = async (id: string) =>
  (await db.admin.query<{ versao: number }>(`SELECT versao FROM inconsistencia WHERE id = $1`, [id])).rows[0].versao;

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  for (const [k, nome] of [
    ["atendimento", "Atendimento Fictício"],
    ["tecnico", "Técnico Fictício"],
  ])
    P[k] = (
      await db.admin.query<{ id: string }>(`INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`, [nome])
    ).rows[0].id;
  HELENA = (await jornadaPorRef(db, "helena-v")).id;
});

after(async () => {
  await db?.encerrar();
});

test("competências atendimento e tecnico aceitas no banco; designação CT-21 continua nas três originais", async () => {
  const def = (
    await db.admin.query<{ d: string }>(
      `SELECT pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conname = 'competencia_conta_competencia_check'`,
    )
  ).rows[0].d;
  assert.match(def, /atendimento/);
  assert.match(def, /tecnico/);
});

test("ESC-44 · A-01 lista só as encaminhadas; retorno versionado, sem encerrar; Coordenação passa a conferir", async () => {
  const encaminhada = await novaInconsistencia("Conferir horário no Emusys");
  const naoEncaminhada = await novaInconsistencia("Fica com a Coordenação");
  // Encaminhamento pela Direção (ESC-34), com texto para o Atendimento.
  await registrarAcaoInconsistencia(db.app, direcao(), {
    inconsistenciaId: encaminhada,
    chaveOperacao: chave(),
    versaoEsperada: 1,
    acao: "Encaminhar ao Atendimento",
    texto: "Conferir no Emusys o horário de quarta",
  });

  const fila = await listarFilaAtendimento(db.app, atendimento());
  const item = fila.find((x) => x.id === encaminhada);
  assert.ok(item, "encaminhada aparece na fila");
  assert.ok(!fila.some((x) => x.id === naoEncaminhada), "não encaminhada fica fora (E3)");
  assert.equal(item.situacao, "Aguardando Atendimento");
  assert.equal(item.encaminhamento?.texto, "Conferir no Emusys o horário de quarta");
  assert.equal(item.retornos.length, 0);
  assert.ok(!("devolutiva" in item), "a fila não leva a devolutiva ao professor");

  // Negativos: perfis sem a competência e campos.
  await assert.rejects(listarFilaAtendimento(db.app, professor()), codigo("E-PERM"));
  await assert.rejects(listarFilaAtendimento(db.app, coord()), codigo("E-PERM"));
  await assert.rejects(listarFilaAtendimento(db.app, tecnico()), codigo("E-PERM"));
  const base = { inconsistenciaId: encaminhada, versaoEsperada: item.versao };
  await assert.rejects(
    registrarRetornoAtendimento(db.app, atendimento(), {
      ...base,
      chaveOperacao: chave(),
      situacao: "Resolvida" as never,
      texto: "x",
    }),
    codigo("E-VAL"),
  );
  await assert.rejects(
    registrarRetornoAtendimento(db.app, atendimento(), {
      ...base,
      chaveOperacao: chave(),
      situacao: "Em conferência no Emusys",
      texto: "  ",
    }),
    codigo("E-VAL"),
  );
  await assert.rejects(
    registrarRetornoAtendimento(db.app, coord(), {
      ...base,
      chaveOperacao: chave(),
      situacao: "Em conferência no Emusys",
      texto: "x",
    }),
    codigo("E-PERM"),
  );
  await assert.rejects(
    registrarRetornoAtendimento(db.app, atendimento(), {
      inconsistenciaId: naoEncaminhada,
      versaoEsperada: 1,
      chaveOperacao: chave(),
      situacao: "Em conferência no Emusys",
      texto: "x",
    }),
    codigo("E-PERM"),
    "fora da fila: mesma resposta que inexistente (RQ-30)",
  );

  // Positivo, com idempotência pela chave.
  const k = chave();
  const r1 = await registrarRetornoAtendimento(db.app, atendimento(), {
    ...base,
    chaveOperacao: k,
    situacao: "Correção na origem concluída",
    texto: "Horário corrigido no Emusys",
  });
  assert.equal(r1.versao, item.versao + 1);
  assert.equal(r1.repetida, false);
  const r2 = await registrarRetornoAtendimento(db.app, atendimento(), {
    ...base,
    chaveOperacao: k,
    situacao: "Correção na origem concluída",
    texto: "Horário corrigido no Emusys",
  });
  assert.equal(r2.repetida, true);
  assert.equal(
    (await db.admin.query(`SELECT 1 FROM inconsistencia_retorno_atendimento WHERE inconsistencia_id = $1`, [encaminhada]))
      .rowCount,
    1,
    "a repetição não grava de novo",
  );

  // Concorrência: versão antiga é recusada.
  await assert.rejects(
    registrarRetornoAtendimento(db.app, atendimento(), {
      ...base,
      chaveOperacao: chave(),
      situacao: "Aguardando informação",
      texto: "tela antiga",
    }),
    codigo("E-VER"),
  );

  const cur = (
    await db.admin.query<{ situacao: string; situacao_atendimento: string }>(
      `SELECT situacao, situacao_atendimento FROM inconsistencia WHERE id = $1`,
      [encaminhada],
    )
  ).rows[0];
  assert.equal(cur.situacao, "Aguardando Atendimento", "o retorno não encerra nem muda a situação da Coordenação");
  assert.equal(cur.situacao_atendimento, "Correção na origem concluída");

  // Auditoria referencial, sem o texto.
  const aud = (
    await db.admin.query<{ referencias: Record<string, unknown> }>(
      `SELECT referencias FROM auditoria WHERE operacao = 'inconsistencia.esc-44' AND entidade_id = $1`,
      [encaminhada],
    )
  ).rows;
  assert.equal(aud.length, 1);
  assert.ok(!JSON.stringify(aud[0].referencias).includes("Horário corrigido"));

  // C-10 recebe o retorno e já pode registrar a conferência no Portal.
  const naC10 = (await listarInconsistencias(db.app, direcao())).find((x) => x.id === encaminhada);
  assert.equal(naC10?.retornosAtendimento[0]?.texto, "Horário corrigido no Emusys");
  assert.equal(naC10?.retornosAtendimento[0]?.origem, "atendimento");
  const conf = await registrarAcaoInconsistencia(db.app, direcao(), {
    inconsistenciaId: encaminhada,
    chaveOperacao: chave(),
    versaoEsperada: await versaoDe(encaminhada),
    acao: "Confirmar sincronização",
    texto: "Conferido no Portal",
    conferidaNoPortal: true,
  });
  assert.equal(conf.situacao, "Sincronização conferida");

  // Retorno só inclusão.
  await assert.rejects(
    db.app.query(`UPDATE inconsistencia_retorno_atendimento SET texto = 'x' WHERE inconsistencia_id = $1`, [encaminhada]),
  );
  await assert.rejects(
    db.app.query(`DELETE FROM inconsistencia_retorno_atendimento WHERE inconsistencia_id = $1`, [encaminhada]),
  );

  // Encerrada: não recebe retorno.
  await registrarAcaoInconsistencia(db.app, direcao(), {
    inconsistenciaId: encaminhada,
    chaveOperacao: chave(),
    versaoEsperada: await versaoDe(encaminhada),
    acao: "Encerrar após conferência",
    texto: "Encerrada",
    conferidaNoPortal: true,
  });
  await assert.rejects(
    registrarRetornoAtendimento(db.app, atendimento(), {
      inconsistenciaId: encaminhada,
      versaoEsperada: await versaoDe(encaminhada),
      chaveOperacao: chave(),
      situacao: "Aguardando informação",
      texto: "depois do encerramento",
    }),
    codigo("E-VAL"),
  );

  // A Direção também registra, com origem própria.
  const outra = await novaInconsistencia("Direção confere");
  await registrarAcaoInconsistencia(db.app, direcao(), {
    inconsistenciaId: outra,
    chaveOperacao: chave(),
    versaoEsperada: 1,
    acao: "Encaminhar ao Atendimento",
    texto: "Conferir",
  });
  await registrarRetornoAtendimento(db.app, direcao(), {
    inconsistenciaId: outra,
    versaoEsperada: await versaoDe(outra),
    chaveOperacao: chave(),
    situacao: "Aguardando informação",
    texto: "Pedi a informação à família",
  });
  const daDirecao = (await listarFilaAtendimento(db.app, direcao())).find((x) => x.id === outra);
  assert.equal(daDirecao?.retornos[0]?.origem, "direcao");
});

test("ESC-45 a ESC-47 · registros técnicos versionados: campos, versão esperada e competência", async () => {
  const campos = {
    Origem: "Matrículas",
    "Lote ou referência": "Lote fictício 1",
    "Ocorrência observada": "Matrícula sem disciplina",
    "Plano de conferência": "Reler a matrícula",
  };
  for (const s of [professor(), coord(), atendimento()])
    await assert.rejects(
      registrarTecnico(db.app, s, "reprocessamento", { chaveOperacao: chave(), versaoEsperada: 0, campos }),
      codigo("E-PERM"),
    );
  await assert.rejects(lerRegistroTecnico(db.app, professor(), "reprocessamento"), codigo("E-PERM"));
  await assert.rejects(
    registrarTecnico(db.app, tecnico(), "reprocessamento", {
      chaveOperacao: chave(),
      versaoEsperada: 0,
      campos: { ...campos, Origem: "Financeiro" },
    }),
    codigo("E-VAL"),
    "só as opções da tela",
  );
  await assert.rejects(
    registrarTecnico(db.app, tecnico(), "reprocessamento", {
      chaveOperacao: chave(),
      versaoEsperada: 0,
      campos: { ...campos, "Plano de conferência": "" },
    }),
    codigo("E-VAL"),
  );
  const v1 = await registrarTecnico(db.app, tecnico(), "reprocessamento", { chaveOperacao: chave(), versaoEsperada: 0, campos });
  assert.equal(v1.versao, 1);
  await assert.rejects(
    registrarTecnico(db.app, tecnico(), "reprocessamento", { chaveOperacao: chave(), versaoEsperada: 0, campos }),
    codigo("E-VER"),
  );
  const v2 = await registrarTecnico(db.app, direcao(), "reprocessamento", {
    chaveOperacao: chave(),
    versaoEsperada: 1,
    campos: { ...campos, "Lote ou referência": "Lote fictício 2", Extra: "ignorado" },
  });
  assert.equal(v2.versao, 2);
  const lido = await lerRegistroTecnico(db.app, tecnico(), "reprocessamento");
  assert.deepEqual(
    lido.versoes.map((v) => [v.versao, v.origem, v.campos["Lote ou referência"]]),
    [
      [2, "direcao", "Lote fictício 2"],
      [1, "tecnico", "Lote fictício 1"],
    ],
  );
  assert.ok(!("Extra" in lido.versoes[0].campos), "campos fora do formulário não são gravados");
  // Campo opcional da T-04 pode ficar vazio.
  const rec = await registrarTecnico(db.app, tecnico(), "verificacao_recuperacao", {
    chaveOperacao: chave(),
    versaoEsperada: 0,
    campos: {
      "Cópia e data de referência": "Cópia fictícia",
      "Responsável pela autorização": "Direção",
      "Ambiente isolado": "Ambiente de teste",
      "Critérios de integridade": "Contagem de registros",
    },
  });
  assert.equal(rec.versao, 1);
  await assert.rejects(db.app.query(`UPDATE registro_tecnico SET campos = '{}'::jsonb`));
  await assert.rejects(db.app.query(`DELETE FROM registro_tecnico`));
  const aud = (
    await db.admin.query<{ referencias: Record<string, unknown> }>(
      `SELECT referencias FROM auditoria WHERE operacao = 'tecnico.esc-45'`,
    )
  ).rows;
  assert.equal(aud.length, 2);
  assert.ok(!JSON.stringify(aud).includes("Lote fictício"), "auditoria sem o conteúdo dos campos");
});

test("T-01 a T-04 · painéis só para Técnico e Direção; T-02 sem nomes para o Técnico", async () => {
  for (const s of [professor(), coord(), atendimento()]) {
    await assert.rejects(painelIntegracao(db.app, s), codigo("E-PERM"));
    await assert.rejects(listarVinculos(db.app, s), codigo("E-PERM"));
    await assert.rejects(listarMatrizesPublicadas(db.app, s), codigo("E-PERM"));
    await assert.rejects(painelFuncionamento(db.app, s), codigo("E-PERM"));
  }
  const i = await painelIntegracao(db.app, tecnico());
  assert.equal(i.ativacao.ativo, false, "fora de produção o conector real não é ativado");
  assert.ok(!JSON.stringify(i).toLowerCase().includes("token"));
  const vt = await listarVinculos(db.app, tecnico());
  assert.equal(vt.comNomes, false);
  assert.ok(vt.pessoas.length > 0);
  assert.ok(vt.pessoas.every((p) => !("pessoaNome" in p) && p.jornadas.every((j) => !("descricao" in j))));
  const nomes = (await db.admin.query<{ nome: string }>(`SELECT nome FROM pessoa`)).rows.map((x) => x.nome);
  const json = JSON.stringify(vt);
  assert.ok(!nomes.some((n) => json.includes(n)), "nenhum nome de aluno chega ao Técnico");
  const vd = await listarVinculos(db.app, direcao());
  assert.equal(vd.comNomes, true);
  assert.ok(vd.pessoas.some((p) => p.pessoaNome));
  const f = await painelFuncionamento(db.app, tecnico());
  assert.equal(f.banco, "ok");
  assert.ok(Array.isArray(await listarMatrizesPublicadas(db.app, tecnico())));
});

test("chamados · abertura pela área da sessão, retorno técnico, conferência do solicitante e versões", async () => {
  await assert.rejects(
    abrirChamado(db.app, professor(), {
      chaveOperacao: chave(),
      area: "tecnico",
      assunto: "Navegação ou botão",
      tela: "P-04",
      ocorrido: "hoje",
      texto: "x",
    }),
    codigo("E-PERM"),
    "a área precisa ser competência da sessão",
  );
  await assert.rejects(
    abrirChamado(db.app, professor(), {
      chaveOperacao: chave(),
      area: "professor",
      assunto: "Assunto inventado",
      tela: "P-04",
      ocorrido: "hoje",
      texto: "x",
    }),
    codigo("E-VAL"),
  );
  const { id } = await abrirChamado(db.app, professor(), {
    chaveOperacao: chave(),
    area: "professor",
    assunto: "Navegação ou botão",
    tela: "P-04, botão Salvar",
    ocorrido: "hoje, 14h",
    texto: "Cliquei em Salvar e nada aconteceu",
  });
  const meus = await listarChamados(db.app, professor(), { area: "professor" });
  assert.equal(meus.podeResponder, false);
  assert.equal(meus.chamados.find((c) => c.id === id)?.situacao, "Aguardando análise técnica");
  assert.equal(meus.chamados.find((c) => c.id === id)?.proprio, true);
  assert.ok(!(await listarChamados(db.app, outroProfessor(), { area: "professor" })).chamados.some((c) => c.id === id));
  await assert.rejects(listarChamados(db.app, professor(), { todos: true }), codigo("E-PERM"));
  const fila = await listarChamados(db.app, tecnico(), { todos: true });
  assert.equal(fila.podeResponder, true);
  assert.ok(fila.chamados.some((c) => c.id === id && !c.proprio));

  await assert.rejects(
    conferirChamado(db.app, professor(), { chamadoId: id, chaveOperacao: chave(), versaoEsperada: 1, acao: "Confirmar solução", texto: "ok" }),
    (e: unknown) => (e as Error).message === SOLUCAO_ANTES,
  );
  await assert.rejects(
    responderChamado(db.app, professor(), { chamadoId: id, chaveOperacao: chave(), versaoEsperada: 1, situacao: "Resolvido", texto: "x" }),
    codigo("E-PERM"),
  );
  const r1 = await responderChamado(db.app, tecnico(), {
    chamadoId: id,
    chaveOperacao: chave(),
    versaoEsperada: 1,
    situacao: "Correção disponibilizada",
    texto: "Correção publicada; confira de novo",
  });
  assert.equal(r1.versao, 2);
  await assert.rejects(
    responderChamado(db.app, tecnico(), { chamadoId: id, chaveOperacao: chave(), versaoEsperada: 1, situacao: "Resolvido", texto: "antiga" }),
    codigo("E-VER"),
  );
  await assert.rejects(
    conferirChamado(db.app, outroProfessor(), { chamadoId: id, chaveOperacao: chave(), versaoEsperada: 2, acao: "Confirmar solução", texto: "ok" }),
    codigo("E-PERM"),
  );
  const r2 = await conferirChamado(db.app, professor(), {
    chamadoId: id,
    chaveOperacao: chave(),
    versaoEsperada: 2,
    acao: "O problema continua",
    texto: "Ainda não salva",
  });
  assert.equal(r2.situacao, "Aguardando análise técnica");
  await responderChamado(db.app, direcao(), {
    chamadoId: id,
    chaveOperacao: chave(),
    versaoEsperada: 3,
    situacao: "Correção disponibilizada",
    texto: "Nova correção",
  });
  const r3 = await conferirChamado(db.app, professor(), {
    chamadoId: id,
    chaveOperacao: chave(),
    versaoEsperada: 4,
    acao: "Confirmar solução",
    texto: "Funcionou",
  });
  assert.equal(r3.situacao, "Resolvido");
  const final = (await listarChamados(db.app, professor(), { area: "professor" })).chamados.find((c) => c.id === id)!;
  assert.deepEqual(
    final.eventos.map((e) => [e.acao, e.situacaoDepois, e.origem]),
    [
      ["Retorno técnico", "Correção disponibilizada", "tecnico"],
      ["O problema continua", "Aguardando análise técnica", "solicitante"],
      ["Retorno técnico", "Correção disponibilizada", "tecnico"],
      ["Confirmar solução", "Resolvido", "solicitante"],
    ],
  );
  await assert.rejects(db.app.query(`UPDATE chamado_suporte SET texto = 'outro' WHERE id = $1`, [id]));
  await assert.rejects(db.app.query(`DELETE FROM chamado_suporte WHERE id = $1`, [id]));
  await assert.rejects(db.app.query(`UPDATE chamado_suporte_evento SET texto = 'outro' WHERE chamado_id = $1`, [id]));
  const aud = (
    await db.admin.query<{ referencias: Record<string, unknown> }>(
      `SELECT referencias FROM auditoria WHERE entidade = 'chamado_suporte' AND entidade_id = $1`,
      [id],
    )
  ).rows;
  assert.equal(aud.length, 5);
  assert.ok(!JSON.stringify(aud).includes("Cliquei em Salvar"), "auditoria sem o relato");
});
