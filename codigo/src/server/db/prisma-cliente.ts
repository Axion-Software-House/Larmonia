/**
 * F1.3 · Cliente Prisma da aplicação (papel `larmonia_app`).
 *
 * Usa o mesmo pool `pg` da camada de serviços (`conexao.ts`), pelo adaptador
 * `@prisma/adapter-pg`: uma só fonte de conexões por instância. Nesta etapa
 * o cliente atende a biblioteca de autenticação (AU-1); os serviços
 * existentes continuam na interface `Executor` e migram aos poucos
 * (devolutiva F1.2, item 6).
 *
 * Somente servidor: nunca importar em componente de cliente.
 */
import type pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./prisma/client.ts";
import { poolAplicacao } from "./conexao.ts";

let cliente: PrismaClient | undefined;

export function criarClientePrisma(pool: pg.Pool): PrismaClient {
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

/** Cliente único da aplicação, sobre o pool de `DATABASE_URL`. */
export function prismaAplicacao(): PrismaClient {
  if (!cliente) cliente = criarClientePrisma(poolAplicacao());
  return cliente;
}
