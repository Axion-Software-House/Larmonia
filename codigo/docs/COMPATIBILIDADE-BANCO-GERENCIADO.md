# Compatibilidade com banco gerenciado (Supabase como candidato)

Situação em 01/12/2026: **trabalho preparatório, sem autorização de fase.** Este documento não muda a decisão F1.1 (PostgreSQL local em Docker + Prisma + Better Auth). O Supabase continua só como **candidato futuro** (F1.2, E1 item 7 e E5 "Banco gerenciado futuro"). Para adotá-lo é preciso:

- autorização expressa da Direção (sem contratação nesta fase; AGENTS.md, regra 12);
- análise jurídica de retenção, minimização e hospedagem (E8 v1.6, C-02);
- conferência técnica da AXION neste documento, que **não foi validado contra um projeto Supabase real**.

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
