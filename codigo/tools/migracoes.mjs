// F1.2 · Aplicador TEMPORÁRIO de migrações para o ambiente isolado.
//
// Motivo: o motor do Prisma (binaries.prisma.sh) está bloqueado pela política
// de rede do ambiente de execução do Claude. Autorizado pela Direção em
// 23/11/2026 como solução temporária. O Prisma continua sendo a ferramenta
// oficial: no ambiente da Axion usa-se `npx prisma migrate deploy`.
//
// Compatibilidade: aplica os arquivos prisma/migrations/*/migration.sql em
// ordem, cada um numa transação, e registra na tabela `_prisma_migrations`
// com a mesma estrutura e a soma SHA-256 do arquivo, como o Prisma faz.
// A equivalência com o Prisma NÃO está validada até a conferência da Axion.
//
// Uso: DATABASE_URL_MIGRACAO=... node tools/migracoes.mjs
import { readdirSync, readFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import { join } from "node:path";
import pg from "pg";

export async function aplicarMigracoes(url, dir = "prisma/migrations") {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
      "id" VARCHAR(36) PRIMARY KEY NOT NULL,
      "checksum" VARCHAR(64) NOT NULL,
      "finished_at" TIMESTAMPTZ,
      "migration_name" VARCHAR(255) NOT NULL,
      "logs" TEXT,
      "rolled_back_at" TIMESTAMPTZ,
      "started_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
      "applied_steps_count" INTEGER NOT NULL DEFAULT 0)`);
    const feitas = new Map(
      (
        await client.query(
          `SELECT migration_name, checksum FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`,
        )
      ).rows.map((r) => [r.migration_name, r.checksum]),
    );
    const aplicadas = [];
    for (const nome of readdirSync(dir)
      .filter((n) => /^\d{14}_/.test(n))
      .sort()) {
      const sql = readFileSync(join(dir, nome, "migration.sql"), "utf8");
      const soma = createHash("sha256").update(sql).digest("hex");
      if (feitas.has(nome)) {
        if (feitas.get(nome) !== soma)
          throw new Error(`Migração ${nome} foi alterada depois de aplicada.`);
        continue;
      }
      const id = randomUUID();
      await client.query("BEGIN");
      try {
        await client.query(
          `INSERT INTO "_prisma_migrations" (id, checksum, migration_name) VALUES ($1, $2, $3)`,
          [id, soma, nome],
        );
        await client.query(sql);
        await client.query(
          `UPDATE "_prisma_migrations" SET finished_at = now(), applied_steps_count = 1 WHERE id = $1`,
          [id],
        );
        await client.query("COMMIT");
        aplicadas.push(nome);
      } catch (e) {
        await client.query("ROLLBACK");
        throw new Error(`Falha na migração ${nome}: ${e.message}`);
      }
    }
    return aplicadas;
  } finally {
    await client.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.env.DATABASE_URL_MIGRACAO;
  if (!url) throw new Error("Defina DATABASE_URL_MIGRACAO (ver .env.example).");
  const r = await aplicarMigracoes(url);
  console.log(
    r.length ? `Aplicadas: ${r.join(", ")}` : "Nenhuma migração pendente.",
  );
}
