# AFI-01 · E7 · Impactos técnicos (versão 1.2)

Versão 1.2 (23/11/2026). As versões 1.0 e 1.1 estão preservadas (o E7 v1.1 continua valendo para segurança do pacote e dados de demonstração). **Nada foi implementado nesta execução.** Os requisitos abaixo derivam das 12 decisões; a forma de implementação é da AXION.

## 1. Estado técnico (inalterado)

| Camada             | Estado                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Telas              | Protótipo no navegador (`sessionStorage`), sem servidor real                                                      |
| Servidor           | Base da F1.2 (ramo `fase1-fundacoes`): serviços, rota de saúde, operação de referência ESC-36                     |
| Persistência       | Schema Prisma e migrações em formato Prisma, aplicadas por ferramenta temporária. **Validação da AXION pendente** |
| Identidade e MFA   | Não implementados (F1.3, não autorizada)                                                                          |
| Política de acesso | Não implementada (F1.4)                                                                                           |
| Emusys             | Não implementado                                                                                                  |

**Conferência nesta execução (commit `4e696a3`, sem mudança de código):** `npx tsc --noEmit` sem erros; `npm test` com 145 aprovados (marco) e 54 aprovados mais 14 pendentes mantidos (Fase 0); verificações e catraca de tokens OK. Os 17 testes de servidor (F1.2) não foram reexecutados nesta execução; o último resultado (17 aprovados, PostgreSQL 16.15) está nas evidências da F1.2.

## 2. Requisitos de dados derivados

| Decisão | Requisito de dados                                                                                                                                                                 | Entidades           |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| D1      | Decisão de indicação com dois textos versionados: justificativa interna (C1) e devolutiva                                                                                          | EN-25               |
| D-PD-26 | Enumeração da condição: Incluída, Inscrição específica, Exceção autorizada. Migração dos valores fictícios antigos (Incluído, Pagamento, Exceção). Nenhum campo financeiro         | EN-28               |
| D6      | Oferta ligada a um ou mais núcleos (N:N com EN-39)                                                                                                                                 | EN-28, EN-39\*      |
| D2      | Disponibilidade por Encontro, data e professor (versionada); confirmação por Encontro, professor e data, com responsável, data e hora do servidor e estado                         | EN-40\*             |
| D3      | Responsável principal da demanda como referência a usuário (EN-06), nunca texto; histórico de assunção, transferência, devolução e reatribuição com anterior, novo e justificativa | EN-16, EN-17        |
| D4      | Vínculo do especializado: professor, Jornada, nível de suporte, início, encerramento, autoridade, versões; registros do atendimento ligados ao vínculo                             | EN-21, EN-42\*      |
| 3.1     | Nenhum gatilho que altere a titularidade pela mudança do nível de suporte                                                                                                          | EN-08, EN-21        |
| D5      | Edição do Recital com identificação, situação (em preparação, realizada, encerrada), versões; apresentações e realizações com chave da edição                                      | EN-26, EN-41\*      |
| 3.2     | Evento de marco na Linha do Tempo derivado da validação: conteúdo, dimensão, nível anterior, novo, data, autor                                                                     | EN-13 (origem)      |
| 3.3     | Categoria do HOI como enumeração das cinco categorias                                                                                                                              | EN-35               |
| 3.4     | Dimensões MISA como conjunto de 0 a 4 valores das quatro dimensões; próximo convite opcional                                                                                       | EN-14               |
| 3.5     | Registro de impedimento por assunto; situação "Decisão pendente de encaminhamento institucional"                                                                                   | EN-18, EN-20, EN-35 |
| D7      | Atribuição com núcleos, vigência, autoridade e autoria da execução                                                                                                                 | EN-07               |

## 3. Testes exigidos antes da homologação de cada funcionalidade

| Decisão | Testes de servidor (positivos, negativos, concorrência)                                                                                                                                                  |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1      | Professor recebe E-PERM ao ler a justificativa interna; justificativa ausente de notificação e exportação                                                                                                |
| D2      | Ciclo completo; disponibilidade sem vínculo recusada (E-VAL); professor de núcleo não participante recusado (E-PERM); P-07 não mostra confirmação antes do ato; confirmação repetida não duplica (E-DUP) |
| D3      | Dois coordenadores assumem ao mesmo tempo: um vence, o outro recebe E-VER; transferência para coordenador sem o núcleo (E-PERM); sem justificativa (E-VAL)                                               |
| D4      | Acesso só na vigência; E-PERM a C1 e ao planejamento privado; encerramento preserva registros; titularidade inalterada                                                                                   |
| 3.1     | Mudança para Nível 3 não altera titularidade                                                                                                                                                             |
| D5      | Duas edições coexistem; alteração comum em edição encerrada recusada; registro sem edição recusado                                                                                                       |
| D6      | Oferta multinúcleo visível só aos núcleos participantes; abrangência não abre Jornadas                                                                                                                   |
| 3.2     | Validação com mudança gera marco; sem mudança não gera; repetição não duplica                                                                                                                            |
| 3.3     | Categoria fora das cinco recusada; nenhuma notificação; nada na P-13                                                                                                                                     |
| 3.4     | 0 e 4 dimensões aceitas; quinta recusada; P-08 sem gravação                                                                                                                                              |
| 3.5     | Diretora impedida não aprova nem encerra; nenhuma designação automática                                                                                                                                  |
| D7      | Coordenador sem atribuição vigente recebe E-PERM; atribuição encerrada preserva autoria                                                                                                                  |

## 4. Ordem técnica sugerida (sem iniciar)

As decisões não mudam a ordem das fases. Elas entram nas fases já previstas:

- **F1.4 (política de acesso):** D3, D4 (permissões do vínculo), D6 (abrangência), D7, 3.5.
- **F2 (fluxos da Coordenação e do professor):** D1, D2, D5, D6, 3.2, 3.4, DV-10.
- **Fase 3 (Singular):** 3.1 e D4, depois da validação pedagógica.
- **Fluxos sensíveis:** 3.3, 3.5, alternativa B, com chave de configuração desligada até a validação jurídica.

A F1.3 continua **não autorizada**.

## 5. Dados de demonstração

Mantido o alerta da AFI-01 (E7 v1.1, seção 6, e CF-16):

- não há comprovação independente de que todos os nomes da fixture sejam fictícios;
- o rótulo demonstrativo da Direção usa o primeiro nome de uma diretora.

A AXION substitui esses dados por dados claramente sintéticos **mediante alteração autorizada**. Nenhum código foi alterado nesta execução. Nenhuma informação pessoal real pode entrar em pacotes de teste ou em conversas com IA.
