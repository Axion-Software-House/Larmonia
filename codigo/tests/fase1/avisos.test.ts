// S-02 · Notificações no servidor (EN-30; ESC-50; DPD20 D1): escopo por
// perfil/núcleo, ausência de conteúdo restrito (C1/C2/C3), persistência de
// leitura por usuário sem resolver a pendência subjacente e sem DELETE.
// Banco descartável e dados fictícios.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import type { SessaoPortal } from "../../src/server/identidade/sessao.ts";
import { listarAvisos, marcarAvisosLidos } from "../../src/server/servicos/avisos.ts";
import { criarPedido } from "../../src/server/servicos/professor/apoio.ts";

let db: BancoTeste;
let P: Record<string, string>;
let HELENA = "";
let OUTRA_JORNADA = "";
let PEDIDO = "";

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

let n = 0;
const chave = () => "teste-avisos-" + ++n;

before(async () => {
  db = await criarBancoTeste();
  P = { ...db.profissionais };
  const helena = await jornadaPorRef(db, "helena-v");
  HELENA = helena.id;
  OUTRA_JORNADA = (
    await db.admin.query<{ jornada_id: string }>(
      `SELECT pt.jornada_id FROM periodo_titularidade pt
         JOIN jornada j ON j.id = pt.jornada_id
        WHERE pt.profissional_id = $1 AND j.nucleo_id <> $2 LIMIT 1`,
      [P.outro, helena.nucleo_id],
    )
  ).rows[0]?.jornada_id ?? "";
  if (!OUTRA_JORNADA) {
    // Fallback: cria jornada em outro núcleo para P.outro caso todas sejam do mesmo núcleo.
    const outroNucleo = (
      await db.admin.query<{ id: string }>(`SELECT id FROM nucleo_formacao WHERE id <> $1 LIMIT 1`, [
        helena.nucleo_id,
      ])
    ).rows[0].id;
    const pessoaOutro = (
      await db.admin.query<{ id: string }>(`SELECT id FROM pessoa LIMIT 1`)
    ).rows[0].id;
    OUTRA_JORNADA = (
      await db.admin.query<{ id: string }>(
        `INSERT INTO jornada (pessoa_id, nucleo_id, descricao) VALUES ($1, $2, 'Piano') RETURNING id`,
        [pessoaOutro, outroNucleo],
      )
    ).rows[0].id;
    await db.admin.query(
      `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, registrado_por)
       VALUES ($1, $2, 'titular', current_date - 10, $3)`,
      [OUTRA_JORNADA, P.outro, P.direcao],
    );
  }

  // Atribui à Coordenação apenas o núcleo da Jornada de Helena.
  await db.admin.query(
    `INSERT INTO atribuicao_nucleo (profissional_id, nucleo_id, decidido_por, inicio)
     VALUES ($1, $2, $3, current_date - 1)`,
    [P.coordenacao, helena.nucleo_id, P.direcao],
  );

  // Cria uma ocorrência ontem para o professor titular ter pendência de aula.
  const ontem = (await db.admin.query<{ d: string }>(`SELECT (current_date - 1)::text AS d`)).rows[0].d;
  const occId = (
    await db.app.query<{ id: string }>(
      `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao, cancelada)
       VALUES ('portal', $1::date, '14:00', 'individual', 'Aula fictícia aviso', false) RETURNING id`,
      [ontem],
    )
  ).rows[0].id;
  await db.app.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [occId, HELENA]);

  // Cria um pedido de apoio na Jornada de Helena (aguardando Coordenação) e
  // outro em núcleo diferente se houver.
  PEDIDO = (
    await criarPedido(db.app, professor(), {
      jornadaId: HELENA,
      chaveOperacao: chave(),
      assunto: "Assunto fictício aviso",
      contexto: "Contexto fictício confidencial de apoio",
      estrategias: ["Estratégia fictícia"],
      prioridade: "Preciso de orientação",
    })
  ).pedidoId;

  await criarPedido(db.app, outroProfessor(), {
    jornadaId: OUTRA_JORNADA,
    chaveOperacao: chave(),
    assunto: "Assunto de outro núcleo",
    contexto: "Contexto de outro professor",
    estrategias: ["Estratégia"],
    prioridade: "Preciso de orientação",
  });
});

after(async () => {
  await db?.encerrar();
});

test("S-02 · escopo por área, núcleo e ausência de conteúdo sensível", async () => {
  // Área inválida -> E-VAL
  await assert.rejects(listarAvisos(db.app, professor(), "invalida"), { codigo: "E-VAL" });

  // Professor vê apenas próprias Jornadas; pedindo coordenação ou direção recebe vazio.
  const avProf = await listarAvisos(db.app, professor(), "professor");
  assert.ok(avProf.itens.some((i) => i.tela === "P-04" && i.parametros.j === HELENA));
  assert.ok(!avProf.itens.some((i) => i.parametros.j === OUTRA_JORNADA));
  assert.deepEqual(await listarAvisos(db.app, professor(), "coordenacao"), { itens: [], leituras: {} });
  assert.deepEqual(await listarAvisos(db.app, professor(), "direcao"), { itens: [], leituras: {} });

  // Coordenação vê apenas pedidos do núcleo atribuído (HELENA) sem conteúdo do contexto.
  const avCoord = await listarAvisos(db.app, coord(), "coordenacao");
  assert.ok(avCoord.itens.some((i) => i.id === "c:" + PEDIDO && i.tela === "C-03"));
  assert.ok(!JSON.stringify(avCoord).includes("Contexto fictício confidencial"));
  assert.ok(!JSON.stringify(avCoord).includes("Assunto de outro núcleo"));

  // Direção vê todos os núcleos em coordenação e lista vazia na área da Direção.
  const avDirCoord = await listarAvisos(db.app, direcao(), "coordenacao");
  assert.ok(avDirCoord.itens.length >= avCoord.itens.length);
  assert.ok(avDirCoord.itens.some((i) => i.meta === "Assunto de outro núcleo"));
  assert.deepEqual(await listarAvisos(db.app, direcao(), "direcao"), { itens: [], leituras: {} });
});

test("ESC-50 · marcar como lido persiste por usuário, não resolve pendência e não permite DELETE", async () => {
  await assert.rejects(marcarAvisosLidos(db.app, professor(), []), { codigo: "E-VAL" });
  await assert.rejects(marcarAvisosLidos(db.app, professor(), ["   "]), { codigo: "E-VAL" });

  const antes = await listarAvisos(db.app, professor(), "professor");
  const alvo = antes.itens[0];
  assert.ok(alvo, "há ao menos um aviso do professor");
  assert.equal(antes.leituras[alvo.id], undefined);

  const marcado = await marcarAvisosLidos(db.app, professor(), [alvo.id, alvo.id]);
  assert.match(marcado.leituras[alvo.id], /^\d{4}-\d{2}-\d{2}T/);

  // Re-marcar atualiza sem duplicar e a pendência continua listada (lida, não resolvida).
  const depois = await listarAvisos(db.app, professor(), "professor");
  assert.ok(depois.itens.some((i) => i.id === alvo.id), "marcar como lido não resolve pendência");
  assert.ok(depois.leituras[alvo.id], "marca de leitura preservada no servidor");

  // Outro usuário não herda a marca de leitura.
  const outro = await listarAvisos(db.app, outroProfessor(), "professor");
  assert.equal(outro.leituras[alvo.id], undefined);

  // Marca de leitura da Coordenação é independente da do Professor.
  const cId = "c:" + PEDIDO;
  await marcarAvisosLidos(db.app, coord(), [cId]);
  const avCoord = await listarAvisos(db.app, coord(), "coordenacao");
  assert.ok(avCoord.leituras[cId]);
  const avDir = await listarAvisos(db.app, direcao(), "coordenacao");
  assert.equal(avDir.leituras[cId], undefined);

  // Aplicação não tem DELETE em leitura_aviso.
  await assert.rejects(
    db.app.query(`DELETE FROM leitura_aviso WHERE aviso_id = $1`, [alvo.id]),
    /permission denied/,
  );
});
