# Compatibilidade com banco gerenciado (Supabase como candidato)

Situação em 01/12/2026: **trabalho preparatório, sem autorização de fase.** Atualização em 02/12/2026: esquema aplicado no Supabase de produção (ver a seção "Aplicação no Supabase de produção"). O desenvolvimento continua no PostgreSQL local em Docker (decisão F1.1), com Prisma e Better Auth. O Supabase era só **candidato futuro** (F1.2, E1 item 7 e E5 "Banco gerenciado futuro"). As condições originais para adotá-lo estão abaixo: a autorização veio como informada (ver a próxima seção) e a C-02 continua aberta.

- autorização expressa da Direção (sem contratação nesta fase; AGENTS.md, regra 12);
- análise jurídica de retenção, minimização e hospedagem (E8 v1.6, C-02);
- conferência técnica da AXION neste documento, que **não foi validado contra um projeto Supabase real**.

## Aplicação no Supabase de produção (02/12/2026)

**Autorização:** informada pelo responsável pelo projeto em 02/12/2026, sem documento formal, para usar o Supabase e subir o esquema. **Só o esquema subiu. Nenhum dado pessoal foi carregado**, nem a carga fictícia.

| Item | Situação |
| --- | --- |
| Projeto | Organização da escola no Supabase, PostgreSQL 17.12, região `us-west-2` (EUA) |
| Conexão | Session pooler (5432) para administração e migrações; transaction pooler (6543) para a aplicação. **TLS com certificado conferido** (`sslmode=verify-full` e a CA `Supabase Root 2021 CA`). Sem esses parâmetros, o pooler aceitava conexão sem criptografia |
| Papéis | `larmonia_migracao`, `larmonia_app` e `larmonia_auditoria`, criados por `tools/banco-gerenciado.mjs papeis`, com senhas aleatórias que nunca foram exibidas e ficam só no arquivo local ignorado pelo Git, para ir ao cofre |
| Esquema `public` | Continua do Supabase (`pg_database_owner`). O papel de migração tem `USAGE, CREATE ... WITH GRANT OPTION` (item 3 acima). Uso revogado de `PUBLIC`, `anon` e `authenticated`, como no contêiner local |
| Migrações | As 4 aplicadas por `prisma migrate deploy`, depois de um ensaio com todas numa transação desfeita |
| Conferência | 22 tabelas, todas com `larmonia_migracao` como dono; `registrar_auditoria` com `larmonia_auditoria` como dono; papéis da API sem acesso a tabelas, esquema ou função de auditoria; `larmonia_app` conecta pelo pooler de transação e não apaga `pessoa` nem insere direto em `auditoria` |

**Atualização em 05/12/2026 (autorizada pelo responsável pelo projeto):** aplicadas por `prisma migrate deploy` as 7 migrações pendentes (`20261203120000_d_pd_25_classificacao` a `20261207120000_coordenacao_singular`), depois de um ensaio só das pendentes numa transação desfeita e da conferência das somas das 6 já aplicadas. Conferência depois da aplicação (`banco-gerenciado.mjs conferir`): 13 migrações concluídas, 48 tabelas com `larmonia_migracao` como dono, `registrar_auditoria` com `larmonia_auditoria`, e os papéis da API sem acesso a tabelas, esquema ou função de auditoria. Nenhum dado foi carregado; havia só as 16 matrículas minimizadas do conector.

**Atualização em 05/12/2026, segunda aplicação (autorizada pelo responsável pelo projeto):** aplicadas `20261208120000_coordenacao_ofertas`, `20261209120000_coordenacao_experiencias` e `20261210120000_coordenacao_recital_apresentacoes`, pelo mesmo procedimento (ensaio só das pendentes, somas das 13 aplicadas conferidas, `prisma migrate deploy`). Conferência: 16 migrações concluídas, 63 tabelas com `larmonia_migracao` como dono e a API do Supabase sem acesso. Nenhum dado carregado.

**Atualização em 06/12/2026, terceira aplicação (autorizada pelo responsável pelo projeto):** aplicadas `20261211120000_relatorio_ciclos`, `20261212120000_nivelamento` e `20261213120000_misa_marco`, pelo mesmo procedimento. Conferência: 19 migrações concluídas, 79 tabelas com `larmonia_migracao` como dono e a API do Supabase sem acesso. Nenhum dado carregado; as matrizes MIL ainda não foram publicadas em produção (falta conta de Direção).

**Atualização em 06/12/2026, quarta aplicação (autorizada pelo responsável pelo projeto):** aplicadas `20261214120000_direcao_mural_configuracoes`, `20261215120000_direcao_decisoes_encaminhamentos` e `20261216120000_hoi_conselho`, pelo mesmo procedimento. Conferência: 22 migrações concluídas, 89 tabelas com `larmonia_migracao` como dono e a API do Supabase sem acesso. Nenhum dado carregado. Os fluxos sensíveis (C-01) continuam recusados pelo servidor até `LARMONIA_VALIDACAO_JURIDICA_C01`.

**Atualização em 11/12/2026, quinta aplicação (autorizada pelo responsável pelo projeto):** aplicadas `20261217120000_direcao_consulta_auditoria`, `20261218120000_direcao_concessoes_versionadas` e `20261219120000_avisos_leitura`, pelo mesmo procedimento (somas das 22 aplicadas conferidas, ensaio das 3 pendentes em transação desfeita, `prisma migrate deploy`). Conferência: 25 migrações concluídas, 90 tabelas com `larmonia_migracao` como dono, `registrar_auditoria` e `consultar_auditoria` com `larmonia_auditoria` como dono, a API do Supabase (`anon` e `authenticated`) sem acesso às tabelas, ao esquema `public` nem às funções de auditoria, e `larmonia_app` sem `SELECT` direto na tabela `auditoria`. Nenhum dado carregado. Os fluxos sensíveis (C-01) continuam recusados pelo servidor até `LARMONIA_VALIDACAO_JURIDICA_C01`.

**Atualização em 11/12/2026, sexta aplicação (autorizada pela Direção):** aplicada `20261220120000_direcao_concessoes_aprovacao` (estados de solicitação, aprovação e recusa e segregação solicitante × aprovador na D-03), pelo mesmo procedimento (somas das 25 aplicadas conferidas, ensaio em transação desfeita, `prisma migrate deploy`). Conferência: 26 migrações concluídas, 90 tabelas com `larmonia_migracao` como dono, `concessao_extraordinaria` com `solicitante_id`, `aprovado_por` e constraint `concessao_extraordinaria_segregacao_check`, e a API do Supabase sem acesso. Nenhum dado carregado. Fluxos sensíveis (C-01) liberados pela Direção em 11/12/2026 (`docs/DECISAO-LIBERACAO-FLUXOS-SENSIVEIS-C01-E-CONCESSOES.md`).

**RLS:** não foi ligado. Com o esquema fechado para a API, as tabelas não são alcançáveis por ela. Ligar RLS sem políticas bloquearia o `larmonia_app`, e criar políticas exigiria nova migração autorizada. O aviso "RLS disabled" do painel é esperado.

**Pendências:**

- **Região:** o projeto está nos EUA. O estudo DPD21 previa São Paulo (`sa-east-1`), e hospedar dados de alunos fora do Brasil depende da análise C-02 (transferência internacional). **Nenhum dado real pode entrar antes disso.** Se a região for recusada, o projeto deve ser recriado em São Paulo enquanto está vazio.
- **Painel:** ligar "Enforce SSL on incoming connections" e conferir se a API de dados pode ser desligada para o esquema `public`.
- **Cofre:** levar as URLs dos papéis para o cofre da hospedagem e apagá-las do arquivo local. A senha do usuário `postgres` deve ser trocada depois desta preparação.
- **Hospedagem da aplicação:** a configuração da Vercel não foi feita.

## O que já é neutro quanto ao provedor

| Ponto | Como está |
| --- | --- |
| URLs | `DATABASE_URL` (aplicação, papel `larmonia_app`) e `DATABASE_URL_MIGRACAO` (migrações, papel `larmonia_migracao`) vêm do ambiente |
| SSL | Vai na URL (`sslmode`, `sslrootcert`), lido pelo `pg` e pelo Prisma. Não há código específico de provedor |
| Pool | `LARMONIA_DB_POOL_MAX` (padrão 5; de 1 a 50), em `src/server/db/conexao.ts` |
| Transações | O driver `pg` não usa *prepared statements* nomeados nas consultas dos serviços, o que é compatível com pooler em modo transação |

## Pontos de atenção se o Supabase for autorizado

1. **Duas conexões.** A aplicação pode usar o pooler (Supavisor, modo transação, porta 6543). As migrações (`prisma migrate deploy` ou `tools/migracoes.mjs`) usam conexão direta ou o pooler em modo sessão (porta 5432), porque executam DDL e funções em bloco.
2. **Papéis.** Lá não existe o `docker/postgres/init/01-papeis.sh`. Os papéis `larmonia_migracao`, `larmonia_app` e `larmonia_auditoria` precisam ser criados por procedimento autorizado, com senhas do cofre.
3. **Esquema `public`.** No contêiner, o `larmonia_migracao` é dono do esquema. No Supabase o dono é outro papel. A migração `20261123120100_f12_permissoes_integridade` concede `CREATE` no esquema ao `larmonia_auditoria`, o que exige que o papel de migração tenha essa permissão com `GRANT OPTION`. **As migrações não podem ser editadas** (regra 7), então o ajuste precisa vir da preparação dos papéis, antes da primeira migração. Esboço, **não executado**:

   ```sql
   -- como dono do banco, por procedimento autorizado
   CREATE ROLE larmonia_migracao LOGIN PASSWORD '<cofre>';
   CREATE ROLE larmonia_app LOGIN PASSWORD '<cofre>';
   CREATE ROLE larmonia_auditoria NOLOGIN;
   GRANT larmonia_auditoria TO larmonia_migracao;
   GRANT USAGE, CREATE ON SCHEMA public TO larmonia_migracao WITH GRANT OPTION;
   ```

   A alternativa seria um esquema próprio do Portal, mas isso muda o schema e as migrações e exige nova migração autorizada.
4. **API de dados (PostgREST).** O Supabase expõe o esquema `public` por HTTP. A autorização do Portal é sempre no servidor (regra 9), então essa API deve ficar **desativada**, ou o esquema deve ficar fora dela, e os papéis `anon` e `authenticated` não podem ter permissão nas tabelas do Portal. Conferir também os privilégios padrão do projeto.
5. **Autenticação.** O Supabase Auth **não** substitui o Better Auth sem nova decisão (AU-1).
6. **Região e cópias.** Região São Paulo (`sa-east-1`), cópias e PITR conforme o estudo financeiro DPD21. Isso é decisão de contratação, fora do escopo da AXION.

## Verificação

`tests/conexao-pool.test.ts` cobre a configuração do pool. A compatibilidade real com o Supabase **não foi testada**.
