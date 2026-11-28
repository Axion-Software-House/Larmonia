// Configuração do Prisma 7. As URLs vêm do ambiente (.env fora do Git).
// Migrações rodam com o papel de migração; a aplicação usa DATABASE_URL.
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL_MIGRACAO ?? "" },
});
