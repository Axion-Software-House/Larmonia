# AFI-01 · E7 · Auditoria do código, testes e arquitetura

Data: 23/11/2026. Repositório: ramo `fase1-fundacoes`, commit `f9fc243` (94 commits no histórico, 420 arquivos versionados). Nenhum código foi alterado nesta auditoria.

## 1. Estado da implementação (sem confundir protótipo com sistema)

| Camada                  | Estado real                                                                                                                                       | Evidência                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Telas P, C, D, S        | **Protótipo**. Funcionam no navegador, com dados guardados na sessão (`sessionStorage`). Sem servidor, sem autenticação, sem autorização real     | `src/features`, `src/infrastructure/session-repository.ts` |
| Regras de domínio       | No navegador. 145 testes do marco e 54 da Fase 0                                                                                                  | `tests/*.test.ts`, `tests/fase0`                           |
| Servidor                | Base da F1.2: execução Next.js com servidor, rota `/api/saude`, camada de serviços, uma operação de referência (ESC-36)                           | `src/server`, `src/app/api`                                |
| Persistência            | Schema Prisma (8 modelos), 2 migrações escritas no formato do Prisma, papéis de banco, auditoria só de acréscimo. **Validação da Axion pendente** | `prisma/`, `docker/`                                       |
| Identidade, MFA, contas | **Não implementados** (F1.3)                                                                                                                      |                                                            |
| Política de acesso      | **Não implementada** (F1.4). Só estrutura de núcleos e consultas                                                                                  | `src/server/servicos/escopo-nucleos.ts`                    |
| Integração Emusys       | **Não implementada**                                                                                                                              |                                                            |
| Cópias e restauração    | **Não implementadas**                                                                                                                             |                                                            |

**Nenhuma funcionalidade da V1.0 está implementada operacionalmente.** O que existe é protótipo funcional completo das telas, especificação, testes de regras e a base técnica da F1.2.

## 2. Testes

| Suíte                                                          | Resultado no ambiente isolado                |
| -------------------------------------------------------------- | -------------------------------------------- |
| Marco                                                          | 145 aprovados                                |
| Fase 0                                                         | 54 aprovados; 14 pendentes (`todo`) mantidos |
| Fase 1 (servidor)                                              | 17 aprovados, em PostgreSQL 16.15            |
| Verificações (`tools/verify_*`), incluindo a catraca de tokens | OK                                           |
| Regressão visual                                               | 26/26                                        |

A reexecução pela Axion está pendente.

## 3. Arquitetura e modelo

| Item                           | Situação                                                                                                                                                                                                                                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A+C                            | Preservada. Next.js com servidor, banco relacional, serviços centralizados                                                                                                                                                                                                                                    |
| 38 entidades                   | Preservadas como referência                                                                                                                                                                                                                                                                                   |
| Propostas de mudança no modelo | EN-39 Núcleo de formação; atribuição de núcleo como especialização da EN-07 (F1.2); Histórico de Ocorrências reaproveitando a EN-35 (sem entidade nova); **edição do Recital** (D-PD-09) a modelar, como nova entidade ou atributo versionado ligado à EN-26. Nenhuma aplicada ao modelo oficial sem registro |
| 62 operações                   | Inventário preservado. Rastreabilidade das 42 institucionais na Fase 0 (E2 e F6)                                                                                                                                                                                                                              |
| Divergências técnicas          | DV-11 (crítica, F1.4); DV-03 resolvida só no serviço; DV-02, DV-08, DV-09, DV-13 abertas; DV-10 e DV-12 com decisão, sem implementação                                                                                                                                                                        |

As novas decisões trazem mudanças de código que não foram feitas:

- rótulos da D-PD-08;
- termos da D-PD-04;
- edição do Recital (D-PD-09);
- P-08 (DV-12);
- P-09 (DV-10);
- eventos da LT-1.

## 4. Segurança do pacote

Varredura dos 420 arquivos versionados e de todo o histórico Git, procurando:

- chaves privadas, chaves AWS, tokens GitHub e OpenAI, tokens Slack e JWT;
- e-mails, telefones e CPF;
- atribuições literais de senha.

| Resultado           | Detalhe                                                                                                                                                     |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Segredos            | **Nenhum encontrado.** `.env` não é versionado. A senha local fictícia do ambiente isolado não aparece no histórico                                         |
| Literais fictícios  | `.github/workflows/verificacao.yml` usa senhas descartáveis de teste ("ci-ficticio"). Aceitável para CI; a Axion pode trocá-las por segredos do repositório |
| E-mails             | Somente de exemplo (`exemplo.com`, `example.com`) e o de atribuição dos commits                                                                             |
| Telefones e CPF     | Nenhum                                                                                                                                                      |
| Pessoas             | A fixture usa nomes de demonstração (`pessoa-demo-*`). **Recomenda-se que a Direção confirme** que não correspondem a alunos reais                          |
| Nomes das diretoras | Não reproduzidos no pacote técnico (CF-08)                                                                                                                  |

Nenhuma integração autenticada, chamada ao Emusys ou contratação foi feita.
