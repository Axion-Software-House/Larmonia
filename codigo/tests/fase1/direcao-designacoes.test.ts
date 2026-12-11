// D-02 · CT-21 (ESC-82, ESC-83, ESC-84): leitura de instrumentos de designação
// excepcional e exposição de acionamentos, desfecho e profissionais em
// `lerSituacaoCompleta`. Banco descartável e dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { criarPedido } from "../../src/server/servicos/professor/apoio.ts";
import {
  acionarDesignacao,
  registrarDesfechoDesignacao,
  registrarImpedimento,
  registrarInstrumentoDesignacao,
} from "../../src/server/servicos/impedimento.ts";
import { situacaoDoPedido } from "../../src/server/servicos/direcao/decisoes.ts";
import { listarInstrumentosDesignacao } from "../../src/server/servicos/direcao/designacoes.ts";
import { lerSituacaoCompleta } from "../../src/server/servicos/direcao/situacoes.ts";
import { transacao } from "../../src/server/db/conexao.ts";

let db: BancoTeste;
let P: Record<string, string>;
let PEDIDO = "";

const sessao = (profissionalId: string, competencias: SessaoPortal["competencias"]): SessaoPortal => ({
  contaId: "00000000-0000-0000-0000-000000000001",
  profissionalId,
  competencias,
  segundoFatorAtivo: true,
});
const direcao = () => sessao(P.direcao, ["direcao"]);
const direcao2 = () => sessao(P.direcao2, ["direcao"]);
const coordA = () => sessao(P.coordenacao, ["coordenacao"]);
const professor = () => sessao(P.titular, ["professor"]);

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  P.direcao2 = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO profissional (nome_exibicao) VALUES ('Direção Fictícia 2') RETURNING id`,
    )
  ).rows[0].id;
  const c2 = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO conta (profissional_id, nome, email, segundo_fator_ativo, situacao)
       VALUES ($1, 'Direção 2', 'direcao2-ct21@ficticio.test', true, 'ativa') RETURNING id`,
      [P.direcao2],
    )
  ).rows[0].id;
  await db.admin.query(
    `INSERT INTO competencia_conta (conta_id, competencia, decidido_por, inicio)
     VALUES ($1, 'direcao', $2, current_date - 1)`,
    [c2, P.direcao],
  );
  const j = await jornadaPorRef(db, "helena-v");
  PEDIDO = (
    await criarPedido(db.app, professor(), {
      jornadaId: j.id,
      chaveOperacao: randomUUID(),
      assunto: "Assunto CT-21 fictício",
      contexto: "Contexto fictício",
      estrategias: ["Estratégia fictícia"],
      prioridade: "É urgente",
    })
  ).pedidoId;
});

after(async () => {
  await db?.encerrar();
});

test("CT-21 · listarInstrumentosDesignacao, acionamento e desfecho em lerSituacaoCompleta", async () => {
  await assert.rejects(listarInstrumentosDesignacao(db.app, coordA()), { codigo: "E-PERM" });

  // ESC-82: registra instrumento de designação
  const inst = await registrarInstrumentoDesignacao(db.app, direcao(), {
    referenciaAto: "Ato A-01.1/2026 (fictício)",
    designadoId: P.coordenacao,
    suplenteId: P.titular,
    competenciasAutorizadas: ["direcao"],
    tiposSituacao: ["esc-41"],
    limites: "Condução administrativa da situação",
    fundamento: "Fundamento fictício CT-21",
    inicio: "2026-01-01",
    fim: "2099-12-31",
    chaveOperacao: randomUUID(),
  });

  const lista = await listarInstrumentosDesignacao(db.app, direcao());
  const item = lista.find((x) => x.id === inst.instrumentoId)!;
  assert.ok(item);
  assert.deepEqual(
    [item.referenciaAto, item.designado.id, item.suplente?.id, item.vigenteHoje],
    ["Ato A-01.1/2026 (fictício)", P.coordenacao, P.titular, true],
  );

  // Impedimento simultâneo das duas diretoras -> pendente_encaminhamento
  const sitId = await transacao(db.app, (tx) => situacaoDoPedido(tx, PEDIDO));
  await registrarImpedimento(db.app, direcao(), {
    situacaoId: sitId,
    profissionalId: P.direcao,
    motivo: "Impedimento 1",
    versaoEsperada: 1,
    chaveOperacao: randomUUID(),
  });
  await registrarImpedimento(db.app, direcao2(), {
    situacaoId: sitId,
    profissionalId: P.direcao2,
    motivo: "Impedimento 2",
    versaoEsperada: 2,
    chaveOperacao: randomUUID(),
  });

  // ESC-83: aciona designação
  const ac = await acionarDesignacao(db.app, direcao(), {
    situacaoId: sitId,
    instrumentoId: inst.instrumentoId,
    fundamento: "Ambas as diretoras impedidas (fictício)",
    versaoEsperada: 3,
    chaveOperacao: randomUUID(),
  });
  assert.equal(ac.estadoSituacao, "acionada");

  let sit = await lerSituacaoCompleta(db.app, direcao(), PEDIDO);
  assert.equal(sit.situacaoInstitucional, "acionada");
  assert.equal(sit.acionamentos.length, 1);
  assert.deepEqual(
    [sit.acionamentos[0].instrumentoId, sit.acionamentos[0].atuanteId, sit.acionamentos[0].ativo],
    [inst.instrumentoId, P.coordenacao, true],
  );
  assert.equal(sit.desfecho, null);
  assert.ok(sit.profissionais.length > 0);

  // ESC-84: registra desfecho administrativo
  await registrarDesfechoDesignacao(db.app, direcao(), {
    situacaoId: sitId,
    encaminhamentoRef: "Encaminhamento ADM-2026-01",
    fundamento: "Encerramento administrativo documentado",
    versaoEsperada: 4,
    chaveOperacao: randomUUID(),
  });

  sit = await lerSituacaoCompleta(db.app, direcao(), PEDIDO);
  assert.equal(sit.situacaoInstitucional, "encerrada_administrativamente");
  assert.equal(sit.acionamentos[0].ativo, false);
  assert.equal(sit.desfecho?.encaminhamentoRef, "Encaminhamento ADM-2026-01");
  assert.ok(sit.desfecho?.encerradaPorNome);
});
