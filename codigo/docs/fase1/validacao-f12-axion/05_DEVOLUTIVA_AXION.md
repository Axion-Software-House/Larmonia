# PORTAL LARMONIA · VALIDAÇÃO TÉCNICA F1.2

Devolutiva da AXION no modelo `03_MODELO_DEVOLUTIVA_AXION.md`, referente às pendências de `02_PENDENCIAS_TECNICAS_ENCAMINHADAS.md`. Data: 01/12/2026. Ambiente: Windows 10, Node 25.6.1, Docker Desktop, PostgreSQL 17.12. Somente dados fictícios e segredos descartáveis. Este documento não declara homologação (AGENTS.md, regra 12).

**1. Prisma e migrações**

( ) Aprovado (x) Ajustes necessários ( ) Bloqueado

Observações:

- `npx prisma validate` e `npx prisma generate` passam com o Prisma 7.10.1.
- `npx prisma migrate deploy` aplica as duas migrações em banco vazio. `migrate status` informa o banco em dia.
- `migrate diff` (banco × schema) apontou uma divergência: o índice da auditoria se chama `auditoria_entidade_idx` na migração, mas o schema não declarava o nome. **Ajuste feito só no schema** (`map: "auditoria_entidade_idx"`), sem nova migração e sem alteração em migração aplicada (regra 7). O diff passou a ser vazio.
- O aplicador temporário `tools/migracoes.mjs` continua coberto pelo teste de servidor 5. A troca pelo `prisma migrate deploy` pode acontecer na F1.3, porque os dois registram as migrações da mesma forma.

**2. PostgreSQL 17 e Docker**

( ) Aprovado (x) Ajustes necessários ( ) Bloqueado

Observações:

- **Falha em Windows corrigida.** Com `core.autocrlf=true`, o Git gravava `docker/postgres/init/01-papeis.sh` com CRLF. O contêiner abortava com "cannot execute: required file not found" e não criava os papéis. Correção: `.gitattributes` na raiz força LF em `*.sh` e `.githooks/*`.
- Com a correção, o contêiner `postgres:17` sobe saudável, com a porta só em 127.0.0.1.
- Papéis conferidos: `larmonia_migracao` (login), `larmonia_app` (login), `larmonia_auditoria` (sem login). A aplicação não tem DELETE em nenhuma tabela e não tem acesso direto à `auditoria`.
- Ruído inofensivo: o healthcheck (`pg_isready -U <admin>` sem `-d`) gera `FATAL: database "<admin>" does not exist` no log. Não afeta o funcionamento. Pode ser corrigido acrescentando `-d postgres`.

**3. Testes automatizados**

Quantidade executada: `npm test` 175 (marco e conector) + 110 (Fase 0), mais os verificadores `verify_*.cjs` e a catraca de tokens; `npm run test:fase1` 17.

Quantidade aprovada: 175 + 96 + 17. Os 14 pendentes (`todo`) da Fase 0 foram mantidos. `npx tsc --noEmit` sem erros. Os números são maiores que os de referência (145 + 54 + 17) porque o marco ganhou testes depois do pacote F1.2, entre eles os do conector Emusys com simulador.

Falhas identificadas: nenhuma.

**4. Segurança das dependências**

Alertas avaliados (`npm audit`): 7 (2 críticos, 5 altos).

| Pacote | Severidade | Origem | Avaliação |
| --- | --- | --- | --- |
| `next` 16.3.5 | Crítico | Direta | Corrigido em 16.4.6 (fora da faixa fixada). Os alertas tratam de repasse de respostas obtidas por fetch e de `use cache` com argumentos binários, recursos que o Portal não usa hoje. Atualizar passando pela regressão visual |
| `cross-spawn` 7.0.6 | Crítico | `prisma` → `@prisma/dev` (ferramenta de desenvolvimento) | Não vai para o servidor da aplicação. A correção vem com a atualização do Prisma |
| `prisma`, `@prisma/config`, `effect` | Alto | Ferramenta de desenvolvimento | O `npm audit` sugere voltar para o Prisma 6.12, o que é inaceitável. Aguardar o patch do Prisma 7 |
| `sharp`, `source-map-js` | Alto | Transitivas, já existentes no marco | `npm audit fix` sem `--force` resolve. Fazer junto com a atualização do Next |

Correções necessárias: atualizar `next` para ≥ 16.4.6 com `npm audit fix` (sem `--force`), seguido de `npm run test:visual` e `npm run build`. Nesta validação não foi feito, porque muda a versão fixada e exige regressão visual com REF/CAND.

Existem riscos que impedem a continuidade? Não. Os alertas críticos estão em recursos não usados ou em ferramentas de desenvolvimento, e a correção do Next tem que ser feita antes de qualquer exposição do Portal.

**5. Repositório GitHub**

Código integrado: (x) Sim ( ) Não

Commit ou referência da versão: ramo `develop` do repositório privado da AXION, com a correção desta validação no ramo `feature/f12-validation`.

- O workflow `.github/workflows/verificacao.yml` existe.
- **Proteção do `main`: não disponível.** O repositório é privado no plano gratuito. A API devolve 403 para rulesets e 404 para proteção de ramo. Ativar exige plano pago do GitHub, que é decisão de contratação, fora do escopo da AXION. Até lá, a proteção fica nos hooks locais (`.githooks/`) e no Gitflow (sem commit direto no `main`).

**6. Parecer técnico**

A F1.2 está validada? ( ) Sim ( ) Não (x) Com ressalvas

Podemos iniciar a F1.3 (Identidade e Sessões)? ( ) Sim ( ) Não (x) Com condições

**Prova prática do Better Auth (item 10).** Feita num projeto descartável, fora do repositório e sem instalar nada no Portal, com Better Auth 1.7.29, Next 16.3.5, React 19, Prisma 7.10.1, `@prisma/adapter-pg` e o PostgreSQL 17 do contêiner, num banco temporário removido em seguida. Com o adaptador Prisma e o handler `toNextJsHandler`:

- cadastro: 200;
- login: 200, com cookie de sessão;
- leitura da sessão: 200, com o usuário correto;
- senha errada: 401;
- usuário e sessões gravados pelo Prisma.

A instalação não teve conflito de dependências *peer*. A telemetria foi desativada (`telemetry: { enabled: false }`). **Compatibilidade confirmada na prática.** Faltam MFA, papéis e o modelo de dados de identidade, que são escopo da F1.3.

**Acesso ao banco (item 6).** Recomendação técnica: manter o `pg` com a interface `Executor` até o fim da F1.2 e adotar o cliente Prisma com `@prisma/adapter-pg` no início da F1.3, porque o Better Auth vai usar o mesmo cliente. A troca fica limitada à camada de serviços.

**7. Pendências e recomendações**

1. Condição para a F1.3: autorização expressa da Direção (E8 v1.6, G-05).
2. Antes de qualquer exposição do Portal: atualizar `next` para ≥ 16.4.6 com regressão visual.
3. Acompanhar o patch do Prisma 7 para `effect` e `cross-spawn`. Não regredir para o Prisma 6.
4. Proteção do `main` depende de decisão de contratação do plano do GitHub.
5. Opcional: acrescentar `-d postgres` ao healthcheck do `docker-compose.yml`.
