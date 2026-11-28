# AFI-01 · E7 · Auditoria do código, testes e arquitetura (versão 1.1)

Versão 1.1 (23/11/2026). Seções 1 a 4 conforme a versão 1.0; **as seções 5 e 6 prevalecem** onde divergirem. Nenhum código foi alterado.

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

## 5. Critérios técnicos das decisões da atualização final

Para a Axion implementar. Não implementado nesta execução.

| Decisão             | Requisito técnico                                                                                                                                                                                                                                                                                                                                                                                                                            | Critério de aceite (teste)                                                                                                                                                                                                                    |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CF-01 e CF-02 (B)   | A identidade de quem comunicou fica num campo protegido do registro (EN-35 ou EN-17), com política de leitura por objeto: a diretora mencionada não tem leitura. A proteção vale também para dados derivados (nome, função, turma, Jornada, horário ou texto que identifiquem), para notificações, contagens, listas, auditoria consultável e exportação. Ativação por **chave de configuração desligada até a validação jurídica** (PDV-06) | Teste negativo: a diretora mencionada não obtém a identidade por tela, API, notificação, auditoria visível nem exportação; a mesma diretora não consegue registrar decisão no caso (E-PERM); a diretora não envolvida lê com registro (EN-33) |
| CF-04 (A)           | Pedido e encaminhamento com "responsável pela condução" (identificador do coordenador), data e histórico de mudanças. Fila por núcleo da Jornada. "Assumir" é operação versionada (versão esperada) e idempotente                                                                                                                                                                                                                            | Dois coordenadores do mesmo núcleo veem a fila; assumir ao mesmo tempo: só um vence (E-VER); coordenador sem o núcleo recebe E-PERM; assumir não altera `atribuicao_nucleo` nem a titularidade                                                |
| CF-07               | Atributo e documentos referem "D-PD-25" para a classificação                                                                                                                                                                                                                                                                                                                                                                                 | Classificação por Jornada; divergência gera registro rastreável                                                                                                                                                                               |
| CF-08               | Nenhum nome real em seed, fixture, teste ou documento técnico; contas reais criadas só por LF-01B no ambiente da Axion                                                                                                                                                                                                                                                                                                                       | Varredura automática (CI) por lista de nomes proibidos fornecida pela Direção ao ambiente da Axion, fora do repositório                                                                                                                       |
| CF-10               | Dois rótulos distintos na C-11; nenhuma conversão automática entre eles                                                                                                                                                                                                                                                                                                                                                                      | Teste de rótulos                                                                                                                                                                                                                              |
| GOV-06              | Resposta (EN-17 ou EN-20) com `autor_id` obrigatório e `identificacao_exibida` (booleano, padrão falso), gravados na versão. A exibição usa "Direção Larmonia" ou o nome de exibição da conta. Edição gera nova versão e preserva a opção anterior                                                                                                                                                                                           | Resposta sem autor é recusada; padrão "Direção Larmonia"; a opção aparece na auditoria; ligar a identificação não expõe quem comunicou                                                                                                        |
| Nível 3 do Singular | **Não implementar** até a D-PD-19                                                                                                                                                                                                                                                                                                                                                                                                            | Nenhum                                                                                                                                                                                                                                        |

## 6. Conferência dos dados de demonstração

| Item                                                     | Evidência                                                                                                                                                                                                                                                                                         | Conclusão                                                                                                                 |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Alunos da fixture (10 nomes, `src/data/legacy-v18.json`) | Identificadores `pessoa-demo-*`; extraídos dos scripts originais do protótipo com a nota "no student data accessed" (`tools/extract-legacy-fixture.cjs`); declarados fictícios em `docs/transferencia/06-SEGURANCA-E-AMBIENTE.md`; só nome, instrumento, núcleo e idade, sem contato ou documento | **Não há comprovação independente.** A declaração é documental. Os nomes são verossímeis e não inequivocamente sintéticos |
| Professora da fixture ("Prof(a)" com nome e sobrenome)   | Mesma origem; e-mails só em domínios de exemplo                                                                                                                                                                                                                                                   | Idem                                                                                                                      |
| Rótulo de demonstração da Direção                        | Usa o **primeiro nome de uma das diretoras** em 25 arquivos (código, testes e documentos de incorporação)                                                                                                                                                                                         | Contraria a CF-08 para documentos técnicos. Pendência CF-16                                                               |

**Recomendação (não executada):** substituir, numa mudança autorizada, os nomes da fixture por dados **inequivocamente sintéticos** (por exemplo, "Aluna Fictícia 01 · Violino") e o rótulo da Direção por "Diretora 1 · demonstração". Ajustar os testes que comparam o rótulo e repetir a regressão visual. Até lá, este relatório **não reproduz** os nomes da fixture nem o das diretoras.
