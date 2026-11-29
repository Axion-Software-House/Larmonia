import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/** Arquivos .ts e .tsx de src/, exceto dados. */
const sources = (dir = "src"): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory())
      return path === join("src", "data") ? [] : sources(path);
    return /\.tsx?$/.test(name) ? [path] : [];
  });

test("AUD-23: a interface não oferece a exportação integral da sessão", () => {
  for (const file of sources()) {
    const text = readFileSync(file, "utf8");
    assert.ok(
      !text.includes("Exportar registros"),
      `${file} ainda menciona "Exportar registros"`,
    );
    assert.ok(
      !text.includes("larmonia-registros-da-sessao"),
      `${file} ainda gera o arquivo da sessão`,
    );
  }
  const shell = readFileSync(
    "src/components/templates/portal-shell.tsx",
    "utf8",
  );
  assert.ok(!/exportData/.test(shell), "portal-shell.tsx ainda tem exportData");
  assert.ok(
    !/STORAGE_KEY|larmonia-integrated-v1/.test(shell),
    "portal-shell.tsx ainda lê o estado completo da sessão",
  );
});

test("AUD-23: só a exportação específica do Recital gera arquivo para download", () => {
  const withDownload = sources().filter((file) =>
    /createObjectURL|\.download\s*=/.test(readFileSync(file, "utf8")),
  );
  assert.deepEqual(withDownload, [
    join("src", "infrastructure", "export-csv.ts"),
  ]);
});
