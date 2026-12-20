// F1.2 · Persistência mínima, permissões e proteção do histórico.
// Dados exclusivamente fictícios. Banco descartável por arquivo.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { criarBancoTeste, jornadaPorRef, type BancoTeste } from "./banco.ts";
// @ts-expect-error módulo .mjs sem tipos
import { aplicarMigracoes } from "../../tools/migracoes.mjs";
import { transacao } from "../../src/server/db/conexao.ts";

let db: BancoTeste;
before(async () => {
  db = await criarBancoTeste();
});
after(async () => {
  await db?.encerrar();
});

test("Migrações aplicam do zero, registram como o Prisma e não reaplicam", async () => {
  const r = await db.admin.query(
    `SELECT migration_name, checksum, finished_at FROM "_prisma_migrations" ORDER BY migration_name`,
  );
  assert.deepEqual(
    r.rows.map((x) => x.migration_name),
    [
      "20261123120000_f12_fundacoes",
      "20261123120100_f12_permissoes_integridade",
      "20261201120000_f13_identidade",
      "20261202120000_f14_autorizacao",
      "20261202200000_int01_conector",
      "20261202210000_int01_formato_real",
    "20261203120000_d_pd_25_classificacao",
    "20261205120000_professor_momento_linha_tempo",
    "20261205130000_professor_agenda_registro",
    "20261205140000_professor_apoio",
    "20261205150000_professor_inconsistencia_orientacao",
    "20261206120000_coordenacao_conducao_fila",
    "20261207120000_coordenacao_singular",
    "20261208120000_coordenacao_ofertas",
    "20261209120000_coordenacao_experiencias",
    "20261210120000_coordenacao_recital_apresentacoes",
    "20261211120000_relatorio_ciclos",
    "20261212120000_nivelamento",
    "20261213120000_misa_marco",
    "20261214120000_direcao_mural_configuracoes",
    "20261215120000_direcao_decisoes_encaminhamentos",
    "20261216120000_hoi_conselho",
    "20261217120000_direcao_consulta_auditoria",
    "20261218120000_direcao_concessoes_versionadas",
      "20261219120000_avisos_leitura",
      "20261220120000_direcao_concessoes_aprovacao",
      "20261221120000_periodo_titularidade_motivo",
      "20261222120000_atendimento_tecnico",
      "20261223120000_formacao_mil",
      "20261224120000_formacao_ministrante_anexos",
      "20261225120000_tipos_de_oferta",
      "20261226120000_dia_de_fortaleza",
      "20261227120000_substituicao_emusys",
    ],
  );
  for (const x of r.rows) {
    const sql = readFileSync(
      `prisma/migrations/${x.migration_name}/migration.sql`,
      "utf8",
    );
    assert.equal(x.checksum, createHash("sha256").update(sql).digest("hex"));
    assert.ok(x.finished_at);
  }
  assert.deepEqual(
    await aplicarMigracoes(db.urlMigracao),
    [],
    "segunda execução não aplica nada",
  );
});

test("Núcleos de formação: exatamente KIDS, Base Musical e Formação Musical 7+ (Singular não é núcleo)", async () => {
  const r = await db.app.query(
    `SELECT id, nome FROM nucleo_formacao ORDER BY ordem`,
  );
  assert.deepEqual(
    r.rows.map((x) => x.nome),
    ["KIDS", "Base Musical", "Formação Musical 7+"],
  );
  assert.ok(!r.rows.some((x) => /singular/i.test(x.nome)));
});

test("Carga fictícia: Jornadas com núcleo; homônimos são Jornadas distintas da mesma pessoa, com identificadores estáveis", async () => {
  const v = await jornadaPorRef(db, "helena-v");
  const c = await jornadaPorRef(db, "helena-c");
  assert.ok(v && c);
  assert.notEqual(v.id, c.id);
  assert.equal(
    v.pessoa_id,
    c.pessoa_id,
    "mesma pessoa (personRef), duas Jornadas",
  );
  assert.match(v.id, /^[0-9a-f-]{36}$/);
  const im = await jornadaPorRef(db, "lia-t");
  assert.equal(
    im.nucleo_id,
    "kids",
    "premissa a validar: Iniciação Musical em KIDS",
  );
  assert.equal((await jornadaPorRef(db, "davi-v")).nucleo_id, "base-musical");
  assert.equal(v.nucleo_id, "formacao-musical-7");
  const semNucleo = await db.app.query(
    `SELECT count(*)::int AS n FROM jornada WHERE nucleo_id IS NULL`,
  );
  assert.equal(semNucleo.rows[0].n, 0);
});

test("Transação: erro no meio desfaz tudo", async () => {
  const antes = (await db.app.query(`SELECT count(*)::int AS n FROM pessoa`))
    .rows[0].n;
  await assert.rejects(
    transacao(db.app, async (tx) => {
      await tx.query(
        `INSERT INTO pessoa (nome) VALUES ('Pessoa Fictícia Transação')`,
      );
      await tx.query(
        `INSERT INTO jornada (pessoa_id, nucleo_id, descricao) VALUES (gen_random_uuid(), 'kids', 'x')`,
      );
    }),
  );
  const depois = (await db.app.query(`SELECT count(*)::int AS n FROM pessoa`))
    .rows[0].n;
  assert.equal(depois, antes);
});

test("Papel da aplicação: não apaga nada e não acessa a auditoria diretamente", async () => {
  await assert.rejects(
    db.app.query(`DELETE FROM pessoa`),
    /permission denied|permissão negada/,
  );
  await assert.rejects(
    db.app.query(`DELETE FROM jornada`),
    /permission denied|permissão negada/,
  );
  await assert.rejects(
    db.app.query(`SELECT * FROM auditoria`),
    /permission denied|permissão negada/,
  );
  await assert.rejects(
    db.app.query(
      `INSERT INTO auditoria (operacao, entidade, entidade_id, categoria) VALUES ('x','x','x','B')`,
    ),
    /permission denied|permissão negada/,
  );
  await assert.rejects(
    db.app.query(`CREATE TABLE intrusa (id int)`),
    /permission denied|permissão negada/,
  );
});

test("Auditoria: só pela função, com hora do servidor; nem o dono das tabelas altera ou apaga", async () => {
  const id = (
    await db.app.query(
      `SELECT registrar_auditoria(NULL, 'teste.f12', 'jornada', 'x', 1, 2, 'B', '{}') AS id`,
    )
  ).rows[0].id;
  const mig = new (await import("pg")).default.Client({
    connectionString: db.urlMigracao,
  });
  await mig.connect();
  try {
    const r = await db.admin.query(
      `SELECT ocorrido_em, now() - ocorrido_em < interval '1 minute' AS recente FROM auditoria WHERE id = $1`,
      [id],
    );
    assert.equal(r.rows[0].recente, true);
    await assert.rejects(
      mig.query(`UPDATE auditoria SET operacao = 'adulterada' WHERE id = $1`, [
        id,
      ]),
      /somente acréscimo/,
    );
    await assert.rejects(
      mig.query(`DELETE FROM auditoria WHERE id = $1`, [id]),
      /somente acréscimo/,
    );
    await assert.rejects(mig.query(`TRUNCATE auditoria`), /somente acréscimo/);
    await assert.rejects(
      db.app.query(
        `SELECT registrar_auditoria(NULL, 'x', 'x', 'x', NULL, NULL, 'Z', '{}')`,
      ),
      /auditoria_categoria_check/,
    );
  } finally {
    await mig.end();
  }
});

test("Histórico de titularidade: período encerrado não muda; aberto só recebe o fim", async () => {
  const j = await jornadaPorRef(db, "bruno-v");
  const p = (
    await db.app.query(
      `SELECT id FROM periodo_titularidade WHERE jornada_id = $1 AND fim IS NULL`,
      [j.id],
    )
  ).rows[0].id;
  await assert.rejects(
    db.app.query(
      `UPDATE periodo_titularidade SET inicio = DATE '2025-01-01' WHERE id = $1`,
      [p],
    ),
    /histórico/,
  );
  await db.app.query(
    `UPDATE periodo_titularidade SET fim = DATE '2026-03-01' WHERE id = $1`,
    [p],
  );
  await assert.rejects(
    db.app.query(
      `UPDATE periodo_titularidade SET fim = DATE '2026-04-01' WHERE id = $1`,
      [p],
    ),
    /histórico/,
  );
  await assert.rejects(
    db.app.query(`DELETE FROM periodo_titularidade WHERE id = $1`, [p]),
    /permission denied|permissão negada/,
  );
});

test("Um único titular em aberto por Jornada (restrição do banco)", async () => {
  const j = await jornadaPorRef(db, "ana-v");
  await assert.rejects(
    db.app.query(
      `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, registrado_por) VALUES ($1, $2, 'titular', DATE '2026-05-01', $2)`,
      [j.id, db.profissionais.outro],
    ),
    /periodo_titularidade_titular_aberto_key/,
  );
});
