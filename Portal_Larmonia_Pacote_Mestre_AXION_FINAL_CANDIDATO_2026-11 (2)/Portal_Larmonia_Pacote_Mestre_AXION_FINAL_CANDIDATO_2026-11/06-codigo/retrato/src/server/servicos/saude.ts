/**
 * F1.2 · Verificação de funcionamento do servidor e do banco. Não devolve
 * nenhum dado institucional: só se o banco responde e a hora do servidor.
 */
import type pg from "pg";

export async function saude(db: pg.Pool | undefined) {
  if (!db)
    return { servidor: "ok" as const, banco: "nao-configurado" as const };
  try {
    const r = await db.query<{ agora: Date }>("SELECT now() AS agora");
    return {
      servidor: "ok" as const,
      banco: "ok" as const,
      horaServidor: r.rows[0].agora.toISOString(),
    };
  } catch {
    return { servidor: "ok" as const, banco: "indisponivel" as const };
  }
}
