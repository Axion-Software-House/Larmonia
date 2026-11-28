// F1.2 · Carga de dados FICTÍCIOS a partir da fixture do protótipo
// (src/data/legacy-v18.json). Nenhum dado real. Executar só em
// desenvolvimento, com o papel da aplicação.
//
// Premissa a validar pela Coordenação: Iniciação Musical (IM1 a IM3)
// pertence ao núcleo KIDS. Base Musical → Base Musical; Formação Musical →
// Formação Musical 7+.
//
// Uso: DATABASE_URL=... node tools/carga-ficticia.mjs
import { readFileSync } from "node:fs";
import pg from "pg";

export const NUCLEO_DO_PROTOTIPO = (nucleus) =>
  /Iniciação Musical/.test(nucleus)
    ? "kids"
    : /Base Musical/.test(nucleus)
      ? "base-musical"
      : /Formação Musical/.test(nucleus)
        ? "formacao-musical-7"
        : null;

export const PROFISSIONAIS_FICTICIOS = {
  titular: "Prof(a) Marina Alves",
  outro: "Prof(a) Outro Professor Fictício",
  coordenacao: "Coordenação Fictícia A",
  direcao: "Direção Fictícia",
};

export async function cargaFicticia(
  url,
  fixturePath = "src/data/legacy-v18.json",
) {
  const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query("BEGIN");
    const prof = {};
    for (const [k, nome] of Object.entries(PROFISSIONAIS_FICTICIOS))
      prof[k] = (
        await client.query(
          `INSERT INTO profissional (nome_exibicao) VALUES ($1) RETURNING id`,
          [nome],
        )
      ).rows[0].id;
    const pessoas = new Map();
    let jornadas = 0;
    for (const p of fixture.people) {
      const nucleo = NUCLEO_DO_PROTOTIPO(p.nucleus || "");
      if (!nucleo) continue;
      const ref = p.personRef || p.id;
      if (!pessoas.has(ref))
        pessoas.set(
          ref,
          (
            await client.query(
              `INSERT INTO pessoa (nome, referencia_prototipo) VALUES ($1, $2) RETURNING id`,
              [p.name, ref],
            )
          ).rows[0].id,
        );
      const etapa = (p.nucleus.match(/IM[123]/) || [null])[0];
      const j = (
        await client.query(
          `INSERT INTO jornada (pessoa_id, nucleo_id, descricao, etapa, referencia_prototipo) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          [pessoas.get(ref), nucleo, p.instrument || p.nucleus, etapa, p.id],
        )
      ).rows[0].id;
      await client.query(
        `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, registrado_por) VALUES ($1, $2, 'titular', DATE '2026-02-01', $3)`,
        [j, p.other ? prof.outro : prof.titular, prof.coordenacao],
      );
      jornadas++;
    }
    await client.query("COMMIT");
    return { profissionais: prof, pessoas: pessoas.size, jornadas };
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    await client.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL (ver .env.example).");
  console.log(await cargaFicticia(url));
}
