# Implantação na Vercel (preparação)

Situação em 02/12/2026: **o código está preparado, mas o Portal não foi implantado.** Colocar o Portal no ar é implantação em produção e depende de autorização expressa da Direção (AGENTS.md, regra 12). A autorização informada em 02/12/2026 cobre o uso do Supabase e a subida do esquema (ver `COMPATIBILIDADE-BANCO-GERENCIADO.md`).

## Ambiente de testes do cliente

Em 02/12/2026 o desenvolvedor responsável informou que a Direção autorizou um **ambiente de testes para o cliente**, ligado ao banco do Supabase e **somente com dados fictícios**. Esse ambiente não é a produção do Portal e não representa homologação (regra 12).

- **Projeto na Vercel:** separado, só de testes. Usa o domínio `*.vercel.app` do projeto, que fica público para o cliente acessar.
- **Dados:** nenhum dado pessoal real (C-02: banco fora do Brasil, análise jurídica pendente).
- **Emusys:** continua travado, sem nenhuma variável `LARMONIA_EMUSYS_*`.
- **Envio:** desde 20/12/2026 o projeto está ligado ao repositório `Axion-Software-House/Larmonia` (Root Directory `codigo`). Cada merge na `main` publica em produção sozinho, e cada PR ganha um deploy de prévia. Publicar sem passar pela `main` só em emergência, pela CLI a partir de cópia limpa da tag (`git archive <tag> codigo`), que usa o `.vercelignore` e não envia o `.env` local.
- **Autor dos commits:** no plano atual, a Vercel bloqueia o deploy ("commit author doesn't have permission") quando quem fez o commit não é membro do projeto. Isso já aconteceu em 12/12/2026. Se acontecer, adicionar a pessoa ao projeto na Vercel, ou mesclar pela conta que é dona dele.

## O que o código já resolve

| Ponto | Como está |
| --- | --- |
| Build | `npm run build` roda `prisma generate` antes do `next build`. O cliente do Prisma (`src/server/db/prisma/`) não é versionado |
| TLS do banco | A CA pública do Supabase está em `certs/supabase-prod-ca-2021.crt` (Supabase Root 2021 CA; SHA-256 `80:70:25:AD:…:CA:FA`, válida até 26/04/2031). As URLs usam `sslmode=verify-full&sslrootcert=certs/supabase-prod-ca-2021.crt`, caminho relativo à raiz do app. Em execução, o Portal não lê esse arquivo: o mesmo conteúdo está embutido em `src/server/db/certificados.ts` (o teste `tests/conexao-pool.test.ts` exige que os dois sejam idênticos), e `opcoesPool` passa a CA pela opção `ssl` com verificação do nome do servidor. Motivo (hotfix 0.6.1): o Proxy (`src/proxy.ts`) roda numa função própria, e o `outputFileTracingIncludes` do `next.config.ts` só leva `certs/**` às rotas de `app/`; sem a CA embutida, toda tela voltava ao login com ENOENT. Trocar a CA exige atualizar o arquivo e o módulo juntos |
| Raiz do domínio | `/` abre o acesso (`/login/`). Desde 06/12/2026 o Portal não usa mais `/nova`: endereços antigos de tela redirecionam (307) para o caminho sem `/nova`, e `/nova/api/...` é reescrito para `/api/...` durante a transição |
| Emusys | Continua travado: sem as variáveis do INT-01, o conector não existe e a rota de webhooks responde 404 |

Conferido localmente em 02/12/2026: build com o certificado no pacote, redirecionamento da raiz e conexão do `larmonia_app` ao Supabase pela porta 6543 com o caminho relativo e TLS 1.3.

## Projeto na Vercel

- **Root Directory:** `codigo`.
- **Framework:** Next.js (detectado). Build e start padrão (`npm run build`).
- **Node:** 22 ou mais recente (`engines`).
- **Região das funções:** a mesma do banco. Hoje o banco está em `us-west-2`, e a região mais próxima na Vercel é `pdx1` (Portland), fixada em `vercel.json` (`regions`) desde o hotfix 0.6.2. Sem isso, as funções rodavam em `gru1` (São Paulo) e cada consulta cruzava o continente. Se o banco for recriado em São Paulo, trocar para `gru1`.
- **Pool:** `LARMONIA_DB_POOL_MAX=1`. Nenhum serviço pode reservar uma conexão e, com ela presa, pedir outra ao mesmo pool: com uma conexão só, isso espera para sempre. Foi o defeito da trava do Emusys (hotfix 0.6.2), coberto pelo teste "pool de uma conexão" em `tests/fase1/emusys-sincronizar.test.ts`.

## Variáveis de ambiente (Production)

Valores só no painel da Vercel, colocados pela gestão técnica. Nunca no repositório, em chat ou em ticket.

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | URL do `larmonia_app` no transaction pooler (6543), com `sslmode=verify-full&sslrootcert=certs/supabase-prod-ca-2021.crt` |
| `LARMONIA_DB_POOL_MAX` | `1` (cada instância de função abre o próprio pool; o pooler do Supabase multiplexa) |
| `LARMONIA_AUTH_SEGREDO` | Novo, só para produção: `openssl rand -hex 32`. Nunca reutilizar o de desenvolvimento |
| `LARMONIA_URL_BASE` | Origem pública com `https://` (cookies com Secure) |

**Não configurar:** `DATABASE_URL_MIGRACAO` (migrações rodam fora da Vercel, pela gestão técnica), as do Emusys (`LARMONIA_EMUSYS_*`) e as `NEXT_PUBLIC_SUPABASE_*` (o Portal não usa a API do Supabase).

**Nunca definir em produção:** `PORTAL_DATA_REFERENCIA` (BC-X-04, 20/12/2026). Ela fixa a
data de referência do Portal para testes e conferências; na Vercel, congelaria a data e o
semestre de produção.

## Migrações

Rodam pela gestão técnica, antes do deploy que precisar delas: `prisma migrate deploy` com `DATABASE_URL_MIGRACAO` (session pooler, 5432). Para o Prisma, os parâmetros de TLS são `sslmode=require&sslcert=<CA>&sslaccept=strict`. Ver `tools/banco-gerenciado.mjs` (`ensaio` antes, `conferir` depois).

## O que ainda impede o uso real

1. **Autorização da Direção** para a implantação (regra 12).
2. **Região do banco e C-02:** com o banco nos EUA, nenhum dado pessoal real entra antes da análise jurídica.
3. **Primeiro acesso:**
   - a conta da Direção é criada pelo LF-01B (`tools/lf01b.mts`) em carga inicial, e o link de criação de senha é entregue em mão;
   - antes disso, os profissionais precisam existir no banco, e não há comando para cadastrar profissionais reais (ato G-03, carga inicial).
4. **Envio de e-mail:** não há provedor contratado. Em produção, a recuperação de senha responde que o envio não está configurado (`correioIndisponivel`). A redefinição fica pelo LF-01B até haver provedor.
5. **Telas de acesso:** resolvido em 02/12/2026. Testadas no navegador e mescladas na `develop` (ver `RECONSTRUCAO-TELAS-S.md`).
6. **F1.4:** a política de autorização ainda não está na `develop` nem aplicada às rotas.

## Ordem sugerida

1. Criar o projeto na Vercel (Root Directory `codigo`) e configurar as variáveis.
2. Fazer um deploy de **pré-visualização**, protegido por Vercel Authentication, e testar `/`, `/login/`, `/professor/inicio/` e `/api/saude/`.
3. Só com os itens 1 a 3 resolvidos: carga inicial, primeira conta e deploy de produção.
