// Módulo da Direção · parte A: mural institucional (ESC-38) e configurações
// institucionais (ESC-43; PDV-06). Dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import {
  alterarConfiguracoes,
  CONFIGURACAO_INICIAL,
  lerConfiguracoes,
  listarPublicacoes,
  muralDoProfessor,
  salvarPublicacao,
  type DadosPublicacao,
} from "../../src/server/servicos/direcao/mural-configuracoes.ts";

let db: BancoTeste;
let P: Record<string, string>;
const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const coord = () => sessao(P.coordenacao, ["coordenacao"]);
const direcao = () => sessao(P.direcao, ["direcao"]);
const professor = () => sessao(P.titular, ["professor"]);
const outro = () => sessao(P.outro, ["professor"]);
let n = 0;
const chave = () => "teste-mural-" + ++n;
const pub = (extra: Partial<DadosPublicacao> & Record<string, unknown> = {}) => ({
  chaveOperacao: chave(),
  versaoEsperada: 0,
  categoria: "Comunicado",
  titulo: "Aviso fictício",
  descricao: "Descrição fictícia",
  situacao: "Publicado",
  ...extra,
});

before(async () => {
  db = await criarBancoTeste();
  P = db.profissionais;
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio) VALUES ($1, 'kids', $2, current_date)`,
    [P.coordenacao, P.direcao],
  );
});
after(async () => {
  await db?.encerrar();
});

test("ESC-38 · mural: validação, quem publica, versões e o que o professor vê", async () => {
  await assert.rejects(salvarPublicacao(db.app, professor(), pub()), { codigo: "E-PERM" });
  await assert.rejects(salvarPublicacao(db.app, coord(), pub({ situacao: "Programado" })), {
    message: "Informe a data de início para programar.",
  });
  await assert.rejects(salvarPublicacao(db.app, coord(), pub({ inicio: "2026-12-10", fim: "2026-12-01" })), {
    message: "O fim da exibição deve ser posterior ao início.",
  });
  await assert.rejects(salvarPublicacao(db.app, coord(), pub({ acaoTexto: "Abrir" })), {
    message: "Preencha juntos o texto da ação e seu destino, ou deixe ambos vazios.",
  });
  await assert.rejects(salvarPublicacao(db.app, coord(), pub({ acaoTexto: "Abrir", acaoDestino: "http://x.test" })), {
    message: "Use um endereço HTTPS ou uma rota interna do Portal (/professor/...).",
  });
  // Duas barras no início apontam para outro site, mesmo com caminho de rota do professor.
  await assert.rejects(salvarPublicacao(db.app, coord(), pub({ acaoTexto: "Abrir", acaoDestino: "//x.test/professor/agenda/" })), {
    message: "Use um endereço HTTPS ou uma rota interna do Portal (/professor/...).",
  });
  await assert.rejects(salvarPublicacao(db.app, coord(), pub({ acaoTexto: "Abrir", acaoDestino: "https://u:s@x.test" })), {
    message: "O endereço não pode conter credenciais.",
  });
  await assert.rejects(salvarPublicacao(db.app, coord(), pub({ acaoTexto: "Abrir", acaoDestino: "/formacao/" })), {
    message: /Escolha uma rota existente do professor/,
  });
  await assert.rejects(salvarPublicacao(db.app, coord(), pub({ ordem: -1 })), { codigo: "E-VAL" });
  const geral = await salvarPublicacao(db.app, coord(), pub({ titulo: "Geral", acaoTexto: "Ver agenda", acaoDestino: "/professor/agenda/" }));
  const destaque = await salvarPublicacao(db.app, direcao(), pub({ titulo: "Destaque", prioridade: "Destaque", ordem: 5 }));
  await salvarPublicacao(db.app, coord(), pub({ titulo: "Só para outro", publicoProfissionalId: P.outro }));
  await salvarPublicacao(db.app, coord(), pub({ titulo: "Rascunho", situacao: "Rascunho" }));
  await salvarPublicacao(db.app, coord(), pub({ titulo: "Futuro", situacao: "Programado", inicio: "2099-01-01" }));
  await salvarPublicacao(db.app, coord(), pub({ titulo: "Vencido", fim: "2020-01-01" }));
  assert.deepEqual((await muralDoProfessor(db.app, professor())).map((p) => p.titulo), ["Destaque", "Geral"]);
  assert.deepEqual((await muralDoProfessor(db.app, outro())).map((p) => p.titulo), ["Destaque", "Só para outro", "Geral"], "empate: a mais recente antes");
  // Retirar preserva o histórico.
  await assert.rejects(salvarPublicacao(db.app, coord(), pub({ publicacaoId: geral.publicacaoId, versaoEsperada: 0 })), { codigo: "E-VER" });
  await salvarPublicacao(db.app, coord(), pub({ publicacaoId: geral.publicacaoId, versaoEsperada: 1, titulo: "Geral", situacao: "Retirado" }));
  assert.deepEqual((await muralDoProfessor(db.app, professor())).map((p) => p.titulo), ["Destaque"]);
  const versoes = (
    await db.admin.query(`SELECT versao, dados->>'situacao' AS s FROM mural_publicacao_versao WHERE publicacao_id = $1 ORDER BY versao`, [
      geral.publicacaoId,
    ])
  ).rows.map((x) => [x.versao, x.s]);
  assert.deepEqual(versoes, [
    [1, "Publicado"],
    [2, "Retirado"],
  ]);
  assert.equal((await listarPublicacoes(db.app, direcao())).length, 6);
  assert.ok(destaque.publicacaoId);
});

test("ESC-43 · configurações: só a Direção, versões com vigência e motivo", async () => {
  await assert.rejects(lerConfiguracoes(db.app, coord()), { codigo: "E-PERM" });
  let c = await lerConfiguracoes(db.app, direcao());
  assert.deepEqual([c.versao, c.valores], [0, CONFIGURACAO_INICIAL]);
  const alterar = (extra: Record<string, unknown>) =>
    alterarConfiguracoes(db.app, direcao(), {
      chaveOperacao: chave(),
      versaoEsperada: 0,
      valores: { ...CONFIGURACAO_INICIAL, revisaoJornada: "A cada 4 aulas" },
      vigencia: "2027-01-01",
      motivo: "Ajuste fictício",
      ...extra,
    } as never);
  await assert.rejects(
    alterarConfiguracoes(db.app, coord(), {
      chaveOperacao: chave(),
      versaoEsperada: 0,
      valores: CONFIGURACAO_INICIAL,
      vigencia: "2027-01-01",
      motivo: "x",
    }),
    { codigo: "E-PERM" },
  );
  await assert.rejects(alterar({ motivo: " " }), { codigo: "E-VAL" });
  await assert.rejects(alterar({ valores: { ...CONFIGURACAO_INICIAL, revisaoJornada: "Semanal" } }), { codigo: "E-VAL" });
  assert.equal((await alterar({})).versao, 1);
  await assert.rejects(alterar({}), { codigo: "E-VER" });
  c = await lerConfiguracoes(db.app, direcao());
  assert.deepEqual([c.versao, c.valores.revisaoJornada, c.historico.length], [1, "A cada 4 aulas", 1]);
  // F2 · D-05: cada versão traz a data e hora do registro (servidor).
  assert.match(c.historico[0].registradoEm, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
});
