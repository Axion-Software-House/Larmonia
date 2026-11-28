# Fase 1 · E7 · Controle de continuidade da F1.2

Data: 23/11/2026. Atualiza `docs/fase1/encerramento-f1.1/E5_CONTROLE_CONTINUIDADE.md`, que fica preservado.

## 1. Situação da F1.2

**Executada no escopo autorizado, com validação oficial do Prisma pendente na Axion.** Não é homologação.

| Escopo da F1.2                              | Situação                                                | Evidência                                                                                                                      |
| ------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Aplicação com servidor                      | Feito                                                   | `next build` com rota dinâmica `/api/saude`; servidor respondeu com o banco e a hora do servidor (`f12-evidencias/saude.json`) |
| Camada de serviços                          | Feito: base e uma operação de referência (ESC-36)       | `src/server`                                                                                                                   |
| Persistência relacional mínima              | Feito                                                   | 8 tabelas; `prisma/schema.prisma`                                                                                              |
| Migrações versionadas                       | Feito, no formato Prisma; **não validadas pelo Prisma** | `prisma/migrations`; teste de aplicação do zero e sem reaplicação                                                              |
| Transações e identificadores estáveis       | Feito                                                   | Teste de desfazer em erro; UUID interno; homônimos com Jornadas distintas                                                      |
| Estrutura de auditoria                      | Feito                                                   | Função única, somente acréscimo, sem conteúdo, data do servidor                                                                |
| Versionamento                               | Feito na Jornada e na titularidade                      | E-VER, inclusive com duas gravações simultâneas                                                                                |
| Idempotência                                | Feito na operação de referência                         | E-DUP                                                                                                                          |
| Escopo por núcleo no desenho de autorização | Estrutura de dados e consultas                          | `tests/fase1/nucleos.test.ts`                                                                                                  |
| Telas preservadas                           | Feito                                                   | 26/26 capturas sem nenhum pixel diferente (`f12-evidencias/regressao-visual-592f6ad-x-f12.json`)                               |
| Somente dados fictícios                     | Feito                                                   | Fixture do protótipo e nomes "Fictício"                                                                                        |

## 2. Pendências técnicas

| Item                                                      | Responsável                         | Bloqueia                                       |
| --------------------------------------------------------- | ----------------------------------- | ---------------------------------------------- |
| Validação Prisma (`validate`, `generate`, `migrate diff`) | Axion                               | O registro da F1.2 como validada               |
| Testes em PostgreSQL 17 no contêiner                      | Axion                               | Idem                                           |
| Publicação no GitHub da Axion e verificação automática    | Axion                               | Integração contínua                            |
| Troca do acesso temporário `pg` pelo cliente Prisma       | Axion e Claude, depois da validação | Nada da F1.3                                   |
| Alertas do `npm audit`                                    | Axion                               | Antes de qualquer ambiente acessível pela rede |

## 3. Divergências e requisitos

| Id                            | Situação em 23/11/2026                                                                                                                                                                                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| DV-11 (crítica)               | Aberta. F1.4                                                                                                                                                                                                                                                                                                                   |
| DV-03                         | **Resolvida na camada de serviços** (E-VER, transação, histórico protegido). A tela C-14 ainda usa o caminho do protótipo: os casos pendentes da Fase 0 sobre DV-03 continuam como `todo` até a tela ser ligada ao serviço                                                                                                     |
| DV-13, DV-02, DV-08, DV-09    | DV-02: estrutura de auditoria referencial pronta; troca do mecanismo demonstrativo quando as operações migrarem. As demais seguem abertas para a F1.5                                                                                                                                                                          |
| DV-10                         | Regra ratificada; implementação no fluxo de relatórios                                                                                                                                                                                                                                                                         |
| DV-12                         | Diretriz B ajustada; aguarda validação da Coordenação; telas inalteradas                                                                                                                                                                                                                                                       |
| 14 testes pendentes da Fase 0 | Todos mantidos. Na camada de serviços, os casos 2 e 3 (DV-03) já estão comprovados por `tests/fase1/titularidade-servico.test.ts`, e o mecanismo E-DUP, que os casos 1 e 4 exigem para ESC-14, 18, 21, 26 e 31, foi comprovado na ESC-36. Os casos continuam pendentes até as operações migrarem para o servidor (F1.3 a F1.5) |

## 4. Próximo marco

**F1.3 (identidade e sessões):** Better Auth 1.7, contas individuais, sessões no banco, TOTP obrigatório para Direção e Coordenação, LF-01B por comando auditado, recuperação segura.

Condição para iniciar: as verificações Prisma da Axion, porque a biblioteca de autenticação usa o adaptador Prisma, ou uma decisão de manter o acesso temporário também na F1.3. **A F1.3 não foi iniciada.**

## 5. Pendências institucionais

- PS-06 C1 e C2.
- Validação pedagógica da DV-12 e da correspondência Iniciação Musical com KIDS.
- As seis decisões do Conselho (Fase 3).
- Resposta do Emusys.
- Referências Stitch das telas S e conferência de A01 a A03.
