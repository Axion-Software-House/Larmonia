// EN-10 · Agenda a partir das aulas do Emusys (simulador e dados
// sintéticos), lida na reconciliação, com rodízio por pessoa.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import { criarSimulador, TOKEN_SINTETICO } from "../fixtures/emusys-simulador.ts";
import { criarConectorEmusys } from "../../src/server/servicos/emusys/cliente.ts";
import { executarReconciliacao } from "../../src/server/servicos/emusys/sincronizacao.ts";
import { partesDataHora } from "../../src/server/servicos/emusys/agenda.ts";
import { listarAgenda } from "../../src/server/servicos/professor/registro-aula.ts";

let db: BancoTeste;
let HELENA: { id: string; pessoa_id: string };
let OUTRA: { id: string; pessoa_id: string };
before(async () => {
  db = await criarBancoTeste();
  HELENA = await jornadaPorRef(db, "helena-v");
  OUTRA = (
    await db.admin.query(
      `SELECT j.id, j.pessoa_id FROM jornada j JOIN periodo_titularidade t ON t.jornada_id = j.id
        WHERE t.profissional_id = $1 AND j.pessoa_id <> $2 ORDER BY j.id LIMIT 1`,
      [db.profissionais.titular, HELENA.pessoa_id],
    )
  ).rows[0];
  // Vínculos e disciplinas: 501 → Helena (disciplina 11); 502 → outra (12).
  await db.app.query(
    `INSERT INTO vinculo_integracao (tipo, id_externo, pessoa_id) VALUES ('pessoa', '501', $1), ('pessoa', '502', $2)`,
    [HELENA.pessoa_id, OUTRA.pessoa_id],
  );
  await db.app.query(`UPDATE jornada SET disciplina_emusys_id = '11' WHERE id = $1`, [HELENA.id]);
  await db.app.query(`UPDATE jornada SET disciplina_emusys_id = '12' WHERE id = $1`, [OUTRA.id]);
});
after(async () => {
  await db?.encerrar();
});

const conector = () =>
  criarConectorEmusys({
    transporte: criarSimulador({
      matriculas: [
        { id: 9001, status: "ativa", aluno: { id: 501 }, contrato_atual: { disciplinas: [{ disciplina_id: 11, tipo: "individual", id_professor: 301 }] } },
        { id: 9002, status: "ativa", aluno: { id: 502 }, contrato_atual: { disciplinas: [{ disciplina_id: 12, tipo: "turma", id_professor: 302 }] } },
      ],
    }).transporte,
    obterCredencial: () => TOKEN_SINTETICO,
    esperar: async () => {},
    tentativas429: 1,
    intervaloMinimoMs: 0,
  });

test("Agenda · data e hora do fornecedor", () => {
  assert.deepEqual(partesDataHora("2026-11-02 10:00:00"), { data: "2026-11-02", hora: "10:00" });
  assert.deepEqual(partesDataHora("2026-11-02T08:30:00-03:00"), { data: "2026-11-02", hora: "08:30" });
  assert.equal(partesDataHora("02/11/2026"), null);
});

test("Agenda · aulas lidas viram ocorrências com a Jornada correspondente; releitura não duplica", async () => {
  await executarReconciliacao(db.app, conector(), { incluirAulas: true });
  const oc = async () =>
    (
      await db.admin.query(
        `SELECT o.id_externo AS aula, o.data::text AS data, to_char(o.hora_inicio, 'HH24:MI') AS hora, o.tipo,
                o.cancelada, o.id_professor_indicio AS prof,
                array_agg(op.jornada_id::text ORDER BY op.jornada_id) AS jornadas
           FROM ocorrencia_aula o JOIN ocorrencia_participante op ON op.ocorrencia_id = o.id
          GROUP BY o.id ORDER BY 1`,
      )
    ).rows;
  const primeira = await oc();
  assert.deepEqual(primeira, [
    { aula: "1", data: "2026-11-02", hora: "10:00", tipo: "individual", cancelada: false, prof: "301", jornadas: [HELENA.id] },
    { aula: "2", data: "2026-11-09", hora: "10:00", tipo: "individual", cancelada: false, prof: "302", jornadas: [HELENA.id] },
    { aula: "3", data: "2026-11-16", hora: "10:00", tipo: "individual", cancelada: false, prof: "302", jornadas: [HELENA.id] },
    { aula: "4", data: "2026-11-23", hora: "10:00", tipo: "individual", cancelada: true, prof: "304", jornadas: [HELENA.id] },
    // Turma: 503 não tem vínculo; só a Jornada de 502 participa.
    { aula: "5", data: "2026-11-03", hora: "10:00", tipo: "turma", cancelada: false, prof: "302", jornadas: [OUTRA.id] },
  ]);
  const lidas = (await db.admin.query(`SELECT count(*)::int AS n FROM vinculo_integracao WHERE agenda_lida_em IS NOT NULL`)).rows[0].n;
  assert.equal(lidas, 2);
  await executarReconciliacao(db.app, conector(), { incluirAulas: true });
  assert.deepEqual(await oc(), primeira, "releitura não duplica");
  // A agenda do titular mostra as aulas; o professor do Emusys não autoriza nada.
  const ag = await listarAgenda(
    db.app,
    { contaId: "00000000-0000-0000-0000-000000000001", profissionalId: db.profissionais.titular, competencias: ["professor"], segundoFatorAtivo: true },
    { de: "2026-11-01", ate: "2026-11-30" },
  );
  assert.equal(ag.aulas.length, 5);
  assert.ok(ag.aulas.every((a) => a.meuPapel === "titular"));
});
