// Agenda FICTÍCIA de desenvolvimento para as telas do Professor ligadas ao
// servidor (P-01, P-02, P-18). Nenhum dado real.
//
// Repete, da semana -2 à semana +2 em torno da data do servidor, o padrão
// semanal das aulas da fixture do protótipo (src/data/legacy-v18.json):
// mesmo dia da semana, horário, formato e participantes (Jornadas da
// `carga-ficticia.mjs`, pela `referencia_prototipo`). Cancelamento e
// substituição só na semana atual. Aulas com origem 'portal' (nunca
// 'emusys'); idempotente pela descrição, data e horário.
//
// Só para banco local: recusa qualquer host que não seja localhost.
// Uso (em codigo/): npm run db:agenda-ficticia
import { readFileSync } from "node:fs";
import pg from "pg";

const TIPOS = { Individual: "individual", Dupla: "dupla", Turma: "turma" };
const hora = (t) => (t ? t.replace("h", ":") : null);
const diaDaSemana = (d) => new Date(d + "T12:00:00Z").getUTCDay();

export async function cargaAgendaFicticia(url, fixturePath = "src/data/legacy-v18.json") {
  const host = new URL(url).hostname;
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(host))
    throw new Error(`Carga fictícia só em banco local (recebido: ${host}).`);
  const fixture = JSON.parse(readFileSync(fixturePath, "utf8"));
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("BEGIN");
    const hoje = (await c.query(`SELECT current_date::text AS d`)).rows[0].d;
    const segunda = (
      await c.query(`SELECT (date_trunc('week', current_date))::date::text AS d`)
    ).rows[0].d;
    const jornadas = new Map(
      (await c.query(`SELECT id, referencia_prototipo FROM jornada WHERE referencia_prototipo IS NOT NULL`)).rows.map(
        (r) => [r.referencia_prototipo, r.id],
      ),
    );
    const titular = (
      await c.query(`SELECT id FROM profissional WHERE nome_exibicao = 'Prof(a) Marina Alves' LIMIT 1`)
    ).rows[0]?.id;
    const coordenacao = (
      await c.query(`SELECT id FROM profissional WHERE nome_exibicao = 'Coordenação Fictícia A' LIMIT 1`)
    ).rows[0]?.id;
    let criadas = 0;
    let substituicoes = 0;
    for (let semana = -2; semana <= 2; semana++)
      for (const o of fixture.occurrences) {
        const tipo = TIPOS[o.kind];
        const membros = (o.members || []).map((m) => jornadas.get(m)).filter(Boolean);
        if (!tipo || !membros.length || membros.length !== o.members.length) continue;
        const dow = diaDaSemana(o.date); // 1 = segunda … 6 = sábado
        if (dow === 0) continue;
        const data = (
          await c.query(`SELECT ($1::date + $2::int)::text AS d`, [segunda, semana * 7 + (dow - 1)])
        ).rows[0].d;
        const atual = semana === 0;
        const existe = await c.query(
          `SELECT 1 FROM ocorrencia_aula WHERE origem = 'portal' AND descricao = $1 AND data = $2::date
              AND hora_inicio = $3::time`,
          [o.name, data, hora(o.time)],
        );
        if (existe.rowCount) continue;
        const id = (
          await c.query(
            `INSERT INTO ocorrencia_aula (origem, data, hora_inicio, hora_fim, tipo, descricao, cancelada)
             VALUES ('portal', $1::date, $2::time, $3::time, $4, $5, $6) RETURNING id`,
            [data, hora(o.time), hora(o.end), tipo, o.name, atual && o.state === "Cancelada"],
          )
        ).rows[0].id;
        for (const j of membros)
          await c.query(`INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id) VALUES ($1, $2)`, [id, j]);
        criadas++;
        // Substituição pontual (sem transferir titularidade), só na semana atual.
        if (atual && o.substitute && titular && coordenacao) {
          const ja = await c.query(
            `SELECT 1 FROM periodo_titularidade WHERE jornada_id = $1 AND profissional_id = $2
                AND tipo = 'substituicao' AND inicio = $3::date`,
            [membros[0], titular, data],
          );
          if (!ja.rowCount) {
            await c.query(
              `INSERT INTO periodo_titularidade (jornada_id, profissional_id, tipo, inicio, fim, registrado_por)
               VALUES ($1, $2, 'substituicao', $3::date, $3::date, $4)`,
              [membros[0], titular, data, coordenacao],
            );
            substituicoes++;
          }
        }
      }
    await c.query("COMMIT");
    return { dataServidor: hoje, aulasCriadas: criadas, substituicoes };
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    await c.end();
  }
}

const direto = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop());
if (direto) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL (ver .env.example).");
  console.log(await cargaAgendaFicticia(url));
}
