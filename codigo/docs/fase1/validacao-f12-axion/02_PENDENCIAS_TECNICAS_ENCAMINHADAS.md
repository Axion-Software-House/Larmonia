# Portal Larmonia · Pendências técnicas da F1.2 encaminhadas à Axion

Data: 23/11/2026. Pacote de referência: `Portal_Larmonia_Fase1_F12_Fundacoes_2026-11` (SHA-256 `8d9a01df…`), ramo `fase1-fundacoes`, commit `09abae4`.

Use somente dados fictícios e segredos descartáveis. **A devolutiva não deve conter senhas, tokens, chaves, credenciais, dados pessoais reais nem informações institucionais restritas.**

| Nº  | Item                       | O que verificar                                                                                                                                                                                                                                                                           | Referência no pacote                                                              |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 1   | Prisma                     | `npm ci`, `npx prisma validate`, `npx prisma generate` com Prisma 7.10.1. Ajustar o schema se o Prisma apontar erro                                                                                                                                                                       | `prisma/schema.prisma`, `prisma.config.ts`                                        |
| 2   | Migrações                  | Aplicar com `npx prisma migrate deploy` em banco vazio e conferir `npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma`. Restrições CHECK, índices parciais, gatilhos, funções e permissões não aparecem no schema e geram diferença esperada    | `prisma/migrations/*`; `tools/migracoes.mjs` (aplicador temporário, a substituir) |
| 3   | Papéis de banco            | Confirmar o modelo de três papéis (migração, aplicação, auditoria) e o script de criação. Manter: aplicação sem DELETE e sem acesso direto à auditoria; auditoria só acrescenta                                                                                                           | `docker/postgres/init/01-papeis.sh`; migração `..._f12_permissoes_integridade`    |
| 4   | PostgreSQL 17 e Docker     | `docker compose up -d banco` com `.env` fictício (modelo em `.env.example`), seguido de `npm run test:fase1`                                                                                                                                                                              | `docker-compose.yml`                                                              |
| 5   | Testes                     | `npx tsc --noEmit`, `npm test`, `npm run test:fase1`. Esperado: 145 + 54 + 17 aprovados e 14 pendentes mantidos. Não remover pendentes                                                                                                                                                    | `tests/`, `docs/fase1/f12-evidencias/`                                            |
| 6   | Acesso ao banco            | Decidir se o driver `pg` temporário dá lugar ao cliente Prisma já na F1.2 ou no início da F1.3. A interface `Executor` limita a troca à camada de serviços                                                                                                                                | `src/server/db/conexao.ts`                                                        |
| 7   | Segurança das dependências | Avaliar o `npm audit`: Next.js (crítico, já existente no marco, em recursos não usados); `sharp` e `source-map-js` (altos, já existentes); `@prisma/config`/`effect` (alto, novo). Sem `npm audit fix --force`; atualização de versão passa pela regressão visual (`npm run test:visual`) | `package.json`, `package-lock.json`                                               |
| 8   | GitHub                     | Publicar o ramo no repositório privado da Axion (o bundle preserva autoria e histórico), proteger o ramo principal e decidir sobre `.github/workflows/verificacao.yml`                                                                                                                    | `fase1-fundacoes.bundle`, `patches/`                                              |
| 9   | Compilação e execução      | `npm run build` e `npm start`; `GET /nova/api/saude/` deve responder sem dados institucionais                                                                                                                                                                                             | `src/app/api/saude/route.ts`                                                      |
| 10  | Prontidão para a F1.3      | Confirmar a compatibilidade do Better Auth 1.7 com Next 16, React 19 e o adaptador Prisma 7 (por metadados já confere; falta a prova prática)                                                                                                                                             | `docs/fase1/f12/E5_ALINHAMENTO_AXION.md`                                          |

**O que não muda sem autorização da Direção:**

- funcionalidades e telas (identidade visual);
- permissões e competências institucionais;
- segurança obrigatória:
  - MFA para Direção e Coordenação;
  - auditoria sem conteúdo;
  - negação por padrão;
- escopo e custos.

A devolutiva segue o modelo `03_MODELO_DEVOLUTIVA_AXION.md`.
