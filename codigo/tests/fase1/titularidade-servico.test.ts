// F1.2 · Operação de referência da camada de serviços: ESC-36 (DV-03).
// Os casos "ESPERADO DV-03" da Fase 0 (concorrencia.test.cjs) continuam lá
// como `todo`, porque a tela C-14 ainda usa o caminho do protótipo. Aqui se
// comprova o comportamento esperado NA CAMADA DE SERVIÇOS.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { aulasDiarias, criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
import {
  registrarTransicao,
  SUBSTITUICAO,
  TROCA_DEFINITIVA,
} from "../../src/server/servicos/titularidade.ts";
import { ErroServico } from "../../src/server/erros.ts";

let db: BancoTeste;
before(async () => {
  db = await criarBancoTeste();
  // A vigência precisa de aulas previstas na agenda (ESC-36).
  const js = [];
  for (const ref of ["helena-v", "bruno-v", "ana-v", "caio-g", "lia-t"])
    js.push((await jornadaPorRef(db, ref)).id);
  await aulasDiarias(db, js, "2026-09-01", "2027-01-31");
});
after(async () => {
  await db?.encerrar();
});

const coord = () => ({ profissionalId: db.profissionais.coordenacao });
const codigo = (c: string) => (e: unknown) =>
  e instanceof ErroServico && e.codigo === c;
const novoProf = async (nome: string) =>
  (
    await db.app.query<{ id: string }>(
      `INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`,
      [nome],
    )
  ).rows[0].id;

test("ESC-36 servidor · troca definitiva: encerra o titular anterior, cria o novo, incrementa a versão e audita sem conteúdo", async () => {
  const j = await jornadaPorRef(db, "helena-v");
  const b = await novoProf("Prof(a) B Fictícia");
  const r = await registrarTransicao(db.app, coord(), {
    jornadaId: j.id,
    versaoEsperada: j.versao,
    chaveOperacao: randomUUID(),
    tipo: TROCA_DEFINITIVA,
    profissionalId: b,
    inicio: "2026-09-10",
    motivo: "Texto livre fictício que não pode ir para a auditoria",
  });
  assert.equal(r.versao, j.versao + 1);
  const periodos = (
    await db.app.query(
      `SELECT id, profissional_id, inicio::text, fim::text, motivo FROM periodo_titularidade WHERE jornada_id = $1 AND tipo = 'titular' ORDER BY inicio`,
      [j.id],
    )
  ).rows;
  assert.equal(periodos.length, 2);
  assert.equal(
    periodos[0].fim,
    "2026-09-09",
    "anterior encerrado na véspera, não apagado",
  );
  assert.equal(periodos[1].profissional_id, b);
  assert.equal(periodos[1].fim, null);
  assert.equal(
    periodos[1].motivo,
    "Texto livre fictício que não pode ir para a auditoria",
  );
  await assert.rejects(
    db.app.query(`UPDATE periodo_titularidade SET motivo = 'Alterado' WHERE id = $1`, [
      periodos[1].id,
    ]),
    /histórico/,
  );
  const aud = (
    await db.admin.query(`SELECT * FROM auditoria WHERE entidade_id = $1`, [
      j.id,
    ])
  ).rows;
  assert.equal(aud.length, 1);
  assert.equal(aud[0].operacao, "titularidade.esc-36");
  assert.equal(aud[0].ator_id, db.profissionais.coordenacao);
  assert.deepEqual(
    [aud[0].versao_antes, aud[0].versao_depois],
    [j.versao, j.versao + 1],
  );
  assert.ok(
    !JSON.stringify(aud[0]).includes("Texto livre"),
    "auditoria sem conteúdo",
  );
});

test("DV-03 servidor · tela antiga (versão esperada desatualizada) é recusada com E-VER e nada é gravado", async () => {
  const j = await jornadaPorRef(db, "bruno-v");
  const a = await novoProf("Prof(a) A Fictícia");
  const b = await novoProf("Prof(a) B2 Fictícia");
  // Coordenador B grava primeiro.
  await registrarTransicao(db.app, coord(), {
    jornadaId: j.id,
    versaoEsperada: j.versao,
    chaveOperacao: randomUUID(),
    tipo: TROCA_DEFINITIVA,
    profissionalId: b,
    inicio: "2026-09-10",
  });
  // Coordenador A grava com a versão que leu antes.
  await assert.rejects(
    registrarTransicao(db.app, coord(), {
      jornadaId: j.id,
      versaoEsperada: j.versao,
      chaveOperacao: randomUUID(),
      tipo: TROCA_DEFINITIVA,
      profissionalId: a,
      inicio: "2026-09-11",
    }),
    codigo("E-VER"),
  );
  const titulares = (
    await db.app.query(
      `SELECT count(*)::int AS n FROM periodo_titularidade WHERE jornada_id = $1 AND profissional_id = $2`,
      [j.id, a],
    )
  ).rows[0].n;
  assert.equal(titulares, 0);
});

test("DV-03 servidor · duas gravações simultâneas com a mesma versão: só uma vence", async () => {
  const j = await jornadaPorRef(db, "ana-v");
  const x = await novoProf("Prof(a) X Fictícia");
  const y = await novoProf("Prof(a) Y Fictícia");
  const res = await Promise.allSettled([
    registrarTransicao(db.app, coord(), {
      jornadaId: j.id,
      versaoEsperada: j.versao,
      chaveOperacao: randomUUID(),
      tipo: SUBSTITUICAO,
      profissionalId: x,
      inicio: "2026-09-10",
      fim: "2026-09-14",
    }),
    registrarTransicao(db.app, coord(), {
      jornadaId: j.id,
      versaoEsperada: j.versao,
      chaveOperacao: randomUUID(),
      tipo: SUBSTITUICAO,
      profissionalId: y,
      inicio: "2026-09-20",
      fim: "2026-09-25",
    }),
  ]);
  assert.equal(res.filter((r) => r.status === "fulfilled").length, 1);
  const falha = res.find(
    (r) => r.status === "rejected",
  ) as PromiseRejectedResult;
  assert.ok(codigo("E-VER")(falha.reason));
});

test("E-DUP servidor · repetir a mesma chave devolve o resultado anterior sem gravar de novo", async () => {
  const j = await jornadaPorRef(db, "caio-g");
  const s = await novoProf("Prof(a) Substituta Fictícia");
  const chave = randomUUID();
  const pedido = {
    jornadaId: j.id,
    versaoEsperada: j.versao,
    chaveOperacao: chave,
    tipo: SUBSTITUICAO,
    profissionalId: s,
    inicio: "2026-09-10",
    fim: "2026-09-14",
  } as const;
  const r1 = await registrarTransicao(db.app, coord(), pedido);
  const r2 = await registrarTransicao(db.app, coord(), pedido);
  assert.equal(r2.repetida, true);
  assert.equal(r2.periodoId, r1.periodoId);
  const n = (
    await db.app.query(
      `SELECT count(*)::int AS n FROM periodo_titularidade WHERE jornada_id = $1 AND tipo = 'substituicao'`,
      [j.id],
    )
  ).rows[0].n;
  assert.equal(n, 1);
  assert.equal(
    (
      await db.admin.query(
        `SELECT count(*)::int AS n FROM auditoria WHERE entidade_id = $1`,
        [j.id],
      )
    ).rows[0].n,
    1,
  );
  await assert.rejects(
    registrarTransicao(
      db.app,
      { profissionalId: db.profissionais.direcao },
      pedido,
    ),
    codigo("E-DUP"),
    "chave de outro ator",
  );
});

test("ESC-36 servidor · validações no servidor (E-VAL): mesmo titular, vigência, sobreposição, troca anterior a outra", async () => {
  const j = await jornadaPorRef(db, "lia-t");
  const s = await novoProf("Prof(a) S Fictícia");
  const base = {
    jornadaId: j.id,
    versaoEsperada: j.versao,
    tipo: SUBSTITUICAO,
    profissionalId: s,
    inicio: "2026-09-10",
    fim: "2026-09-14",
  } as const;
  const k = () => randomUUID();
  await assert.rejects(
    registrarTransicao(db.app, coord(), {
      ...base,
      chaveOperacao: k(),
      profissionalId: db.profissionais.titular,
    }),
    codigo("E-VAL"),
  );
  await assert.rejects(
    registrarTransicao(db.app, coord(), {
      ...base,
      chaveOperacao: k(),
      fim: "2026-09-01",
    }),
    codigo("E-VAL"),
  );
  await assert.rejects(
    registrarTransicao(db.app, coord(), {
      ...base,
      chaveOperacao: k(),
      profissionalId: randomUUID(),
    }),
    codigo("E-VAL"),
  );
  const r = await registrarTransicao(db.app, coord(), {
    ...base,
    chaveOperacao: k(),
  });
  await assert.rejects(
    registrarTransicao(db.app, coord(), {
      ...base,
      versaoEsperada: r.versao,
      chaveOperacao: k(),
      inicio: "2026-09-12",
      fim: "2026-09-20",
    }),
    /Já existe substituição/,
  );
  const d = await registrarTransicao(db.app, coord(), {
    ...base,
    versaoEsperada: r.versao,
    chaveOperacao: k(),
    tipo: TROCA_DEFINITIVA,
    fim: undefined,
    inicio: "2026-10-01",
  });
  await assert.rejects(
    registrarTransicao(db.app, coord(), {
      ...base,
      versaoEsperada: d.versao,
      chaveOperacao: k(),
      tipo: TROCA_DEFINITIVA,
      fim: undefined,
      profissionalId: db.profissionais.outro,
      inicio: "2026-09-20",
    }),
    /troca definitiva posterior/,
  );
  await assert.rejects(
    registrarTransicao(db.app, coord(), { ...base, chaveOperacao: "  " }),
    codigo("E-VAL"),
  );
});

test("ESC-36 servidor · vigência precisa de aulas previstas da Jornada; aula cancelada não conta", async () => {
  const j = (
    await db.app.query<{ id: string; versao: number }>(
      `SELECT j.id, j.versao FROM jornada j
        WHERE NOT EXISTS (SELECT 1 FROM ocorrencia_participante op WHERE op.jornada_id = j.id)
        ORDER BY j.id LIMIT 1`,
    )
  ).rows[0];
  const b = await novoProf("Prof(a) Agenda Fictícia");
  const pedido = (extra: Partial<Parameters<typeof registrarTransicao>[2]> = {}) => ({
    jornadaId: j.id,
    versaoEsperada: j.versao,
    chaveOperacao: randomUUID(),
    tipo: SUBSTITUICAO as typeof SUBSTITUICAO | typeof TROCA_DEFINITIVA,
    profissionalId: b,
    inicio: "2026-11-02",
    fim: "2026-11-06" as string | undefined,
    ...extra,
  });
  await assert.rejects(registrarTransicao(db.app, coord(), pedido()), codigo("E-VAL"));
  await assert.rejects(
    registrarTransicao(db.app, coord(), pedido({ tipo: TROCA_DEFINITIVA, fim: undefined })),
    codigo("E-VAL"),
  );
  const oc = (
    await db.admin.query<{ id: string }>(
      `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao, cancelada)
       VALUES ('portal', '2026-11-04', '10:00', 'individual', 'Aula fictícia', true) RETURNING id`,
    )
  ).rows[0].id;
  await db.admin.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [oc, j.id]);
  await assert.rejects(registrarTransicao(db.app, coord(), pedido()), codigo("E-VAL"), "cancelada não conta");
  await aulasDiarias(db, [j.id], "2026-11-05", "2026-11-05");
  await assert.rejects(
    registrarTransicao(db.app, coord(), pedido({ inicio: "2026-11-06", fim: "2026-11-08" })),
    codigo("E-VAL"),
    "fora da vigência",
  );
  const r = await registrarTransicao(db.app, coord(), pedido());
  assert.equal(r.versao, j.versao + 1);
});
