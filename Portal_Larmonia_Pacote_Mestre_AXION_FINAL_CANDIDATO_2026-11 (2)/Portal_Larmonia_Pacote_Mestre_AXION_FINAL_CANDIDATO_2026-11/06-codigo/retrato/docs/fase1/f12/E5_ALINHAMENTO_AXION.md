# Fase 1 · E5 · Consolidação do alinhamento técnico com a Axion

Data: 23/11/2026. As escolhas valem como confirmação da Axion, por manifestação da Direção nesta data, com as versões fixadas dentro dos requisitos. A Axion pode revisá-las na revisão de código. Mudança que afete arquitetura, segurança, custos ou escopo volta à Direção.

## 1. Escolhas e versões registradas

| Tema                    | Escolha                             | Versão                                                    | Verificação feita                                                                                                             | Situação                                                                                                |
| ----------------------- | ----------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Interface               | Next.js existente, preservado       | 16.3.5; React 19.3.0                                      | Compilação com servidor; 26/26 capturas sem diferença em relação a `592f6ad`                                                  | Confirmada                                                                                              |
| Execução                | Node                                | 22 (testado em 22.23.4)                                   | Testes e compilação                                                                                                           | Confirmada                                                                                              |
| Autenticação (AU-1)     | Better Auth                         | 1.7.27 (estável)                                          | Compatibilidade declarada pelo pacote: Next ^14 a ^16, React ^18 e ^19, Prisma e @prisma/client ^5 a ^7. Não instalada (F1.3) | **Compatível por metadados**; prova prática na F1.3. Desativar a telemetria da biblioteca na instalação |
| Banco                   | PostgreSQL                          | 17 no contêiner (Axion); 16.15 local (Claude)             | SQL testado em 16.15; o schema não usa nada exclusivo do 17                                                                   | 16.15 só como solução temporária autorizada                                                             |
| Acesso e migrações      | Prisma                              | 7.10.1 (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) | Pacotes instalados. **Motor bloqueado** no ambiente isolado: `generate`, `validate` e `migrate` não rodaram aqui              | **Não validado oficialmente** até a Axion executar as verificações                                      |
| Acesso temporário       | Driver `pg`                         | 8.x                                                       | 17 testes de servidor                                                                                                         | Temporário, restrito a `src/server/db/conexao.ts` e aos serviços                                        |
| Desenvolvimento local   | Docker Compose                      | `postgres:17`                                             | `docker compose config` válido. Imagem não baixada aqui (Docker Hub bloqueado)                                                | A executar pela Axion                                                                                   |
| Banco gerenciado futuro | Supabase                            | Candidato                                                 | Nenhuma                                                                                                                       | Sem contratação                                                                                         |
| Repositório             | GitHub privado da organização Axion | Não se aplica                                             | O Claude não tem acesso nem credenciais                                                                                       | Transferência por bundle até a Axion integrar                                                           |
| Testes                  | Suíte atual preservada e ampliada   | `node --test`                                             | 145 + 54 + 17 passando; 14 pendentes mantidos                                                                                 | Confirmada                                                                                              |

Não houve migração para Vite nem substituição da suíte de testes.

## 2. Pontos técnicos fixados

| Ponto                      | Definição                                                                                                                                                                                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Configuração Docker        | `docker-compose.yml` com `postgres:17`, porta só em 127.0.0.1, volume local, papéis criados por `docker/postgres/init/01-papeis.sh` com senhas do `.env`                                                                                                                                                |
| Papéis de banco            | `larmonia_migracao` (estrutura), `larmonia_app` (aplicação, sem DELETE, sem acesso direto à auditoria), `larmonia_auditoria` (dono da função de auditoria, sem login)                                                                                                                                   |
| Estratégia de migrações    | `prisma/migrations` no formato do Prisma Migrate. Nenhuma migração aplicada é editada. Na Axion, aplicar com `npx prisma migrate deploy`. No ambiente isolado, o aplicador temporário `tools/migracoes.mjs` grava em `_prisma_migrations` com a mesma estrutura                                         |
| Revisão de código          | Ramo principal protegido. Mudanças por pull request, com revisão da Axion. Cada marco entra num ramo próprio                                                                                                                                                                                            |
| Testes automáticos         | `.github/workflows/verificacao.yml` (proposta): `tsc`, `npm test`, `test:fase1` com `postgres:17`, validação e geração Prisma, relatório de diferença entre migrações e schema, compilação. Usa os minutos incluídos no plano da organização; se houver cobrança acima disso, a decisão volta à Direção |
| Integração entre ambientes | O ambiente do Claude entrega o ramo `fase1-fundacoes` por bundle git e patches. A Axion publica no repositório e abre o pull request. Os commits mantêm autoria e mensagens                                                                                                                             |

## 3. Verificações que a Axion precisa executar

1. `npm ci` e `npx prisma validate`.
2. `npx prisma generate`.
3. `npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma` (com banco sombra), para revisar a diferença.

   Restrições CHECK, índices parciais, gatilhos, funções e permissões não são expressos no schema do Prisma e aparecem como diferença esperada.

4. `docker compose up -d banco` com `.env` fictício, depois `npm run db:migrar`, `npm run db:carga-ficticia` e `npm run test:fase1` em PostgreSQL 17.

   Na Axion, `db:migrar` pode ser trocado por `npx prisma migrate deploy`. Conferir que o resultado é o mesmo.

5. Avaliar os alertas de `npm audit`:
   - Next.js: um crítico, já existente no marco, em `next/og` e no modo rascunho, recursos que o Portal não usa;
   - `sharp` e `source-map-js`: altos, já existentes no marco;
   - `@prisma/config` / `effect`: alto, novo, ReDoS.

   Não aplicar `npm audit fix --force`. Atualizações de versão passam pela regressão visual.

6. Decidir sobre o arquivo de verificação automática e publicá-lo no repositório.

Até as etapas 1 a 4, o cliente Prisma e as migrações **não estão validados oficialmente**.
