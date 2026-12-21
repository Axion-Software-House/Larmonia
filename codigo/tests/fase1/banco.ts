// F1.2 · Banco descartável para os testes de servidor (dados fictícios).
// Cada arquivo de teste cria um banco novo, aplica as migrações com o papel de
// migração, faz a carga fictícia com o papel da aplicação e apaga tudo no fim.
// Requer LARMONIA_DB_ADMIN_URL, LARMONIA_SENHA_MIGRACAO e LARMONIA_SENHA_APP
// (ver .env.example). Os papéis são criados se ainda não existirem.
import pg from "pg";
import { randomBytes } from "node:crypto";
import { FUSO_BANCO, opcoesPool } from "../../src/server/db/conexao.ts";
// @ts-expect-error módulo .mjs sem tipos
import { aplicarMigracoes } from "../../tools/migracoes.mjs";
// @ts-expect-error módulo .mjs sem tipos
import { cargaFicticia } from "../../tools/carga-ficticia.mjs";

const exigir = (k: string) => {
  const v = process.env[k];
  if (!v)
    throw new Error(
      `Defina ${k} para os testes de servidor (ver .env.example).`,
    );
  return v;
};

const comBanco = (
  url: string,
  banco: string,
  usuario?: string,
  senha?: string,
) => {
  const u = new URL(url);
  u.pathname = "/" + banco;
  if (usuario) u.username = usuario;
  if (senha !== undefined) u.password = senha;
  return u.toString();
};

export interface BancoTeste {
  nome: string;
  app: pg.Pool;
  admin: pg.Client;
  urlApp: string;
  urlMigracao: string;
  profissionais: Record<string, string>;
  encerrar(): Promise<void>;
}

export async function criarBancoTeste(): Promise<BancoTeste> {
  const adminUrl = exigir("LARMONIA_DB_ADMIN_URL");
  const senhaMig = exigir("LARMONIA_SENHA_MIGRACAO");
  const senhaApp = exigir("LARMONIA_SENHA_APP");
  const nome = "larmonia_t_" + randomBytes(5).toString("hex");
  const raiz = new pg.Client({ connectionString: adminUrl });
  await raiz.connect();
  const papeis = (
    await raiz.query(
      `SELECT rolname FROM pg_roles WHERE rolname LIKE 'larmonia_%'`,
    )
  ).rows.map((r) => r.rolname);
  const lit = (s: string) => "'" + s.replace(/'/g, "''") + "'";
  if (!papeis.includes("larmonia_migracao"))
    await raiz.query(
      `CREATE ROLE larmonia_migracao LOGIN PASSWORD ${lit(senhaMig)}`,
    );
  if (!papeis.includes("larmonia_app"))
    await raiz.query(
      `CREATE ROLE larmonia_app LOGIN PASSWORD ${lit(senhaApp)}`,
    );
  if (!papeis.includes("larmonia_auditoria"))
    await raiz.query(`CREATE ROLE larmonia_auditoria NOLOGIN`);
  await raiz.query(`GRANT larmonia_auditoria TO larmonia_migracao`);
  await raiz.query(`CREATE DATABASE ${nome} OWNER larmonia_migracao`);
  await raiz.end();
  // Fuso de Fortaleza, como o Portal (`larmonia_hoje()`): as cargas dos testes
  // usam `current_date`, que no banco em UTC já é o dia seguinte entre 21h e
  // 24h de Fortaleza, e as atribuições "de hoje" nasciam no futuro.
  const admin = new pg.Client({
    connectionString: comBanco(adminUrl, nome),
    options: `-c timezone=${FUSO_BANCO}`,
  });
  await admin.connect();
  const urlMigracao = comBanco(adminUrl, nome, "larmonia_migracao", senhaMig);
  const urlApp = comBanco(adminUrl, nome, "larmonia_app", senhaApp);
  let carga;
  try {
    await admin.query(
      `REVOKE ALL ON SCHEMA public FROM PUBLIC; ALTER SCHEMA public OWNER TO larmonia_migracao`,
    );
    await aplicarMigracoes(urlMigracao);
    carga = await cargaFicticia(urlApp);
  } catch (e) {
    await admin.end();
    const r = new pg.Client({ connectionString: adminUrl });
    await r.connect();
    await r.query(`DROP DATABASE IF EXISTS ${nome} WITH (FORCE)`);
    await r.end();
    throw e;
  }
  const app = new pg.Pool({ ...opcoesPool(urlApp), max: 6 });
  return {
    nome,
    app,
    admin,
    urlApp,
    urlMigracao,
    profissionais: carga.profissionais,
    async encerrar() {
      await app.end();
      await admin.end();
      const r = new pg.Client({ connectionString: adminUrl });
      await r.connect();
      await r.query(`DROP DATABASE IF EXISTS ${nome} WITH (FORCE)`);
      await r.end();
    },
  };
}

export const jornadaPorRef = async (db: BancoTeste, ref: string) =>
  (
    await db.app.query<{
      id: string;
      versao: number;
      nucleo_id: string;
      pessoa_id: string;
    }>(
      `SELECT id, versao, nucleo_id, pessoa_id FROM jornada WHERE referencia_prototipo = $1`,
      [ref],
    )
  ).rows[0];

/**
 * Agenda fictícia: uma aula por dia, no período, para cada Jornada (ESC-36
 * exige vigência com aulas previstas).
 */
export const aulasDiarias = async (db: BancoTeste, jornadas: string[], de: string, ate: string) =>
  db.admin.query(
    `WITH o AS (
       INSERT INTO ocorrencia_aula (origem, data, hora_inicio, tipo, descricao)
       SELECT 'portal', d::date, '10:00', 'individual', 'Aula fictícia · ' || j
         FROM unnest($1::uuid[]) j, generate_series($2::date, $3::date, interval '1 day') d
       RETURNING id, descricao)
     INSERT INTO ocorrencia_participante (ocorrencia_id, jornada_id)
     SELECT id, split_part(descricao, ' · ', 2)::uuid FROM o`,
    [jornadas, de, ate],
  );
