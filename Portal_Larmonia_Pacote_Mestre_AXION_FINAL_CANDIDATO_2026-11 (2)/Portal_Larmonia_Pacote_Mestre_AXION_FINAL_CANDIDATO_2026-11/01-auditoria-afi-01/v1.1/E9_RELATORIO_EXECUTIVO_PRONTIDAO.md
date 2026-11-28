# AFI-01 · E9 · Relatório executivo de prontidão (versão 1.1)

Versão 1.1 (23/11/2026). A versão 1.0 está preservada.

## 1. Parecer

**O pacote está documentalmente apto à transferência à Axion, com ressalvas.** Não há pendência que impeça entregar o projeto e iniciar a implementação na ordem planejada (Fase 1 em diante).

Há uma **lacuna vermelha localizada**: o Nível 3 do Singular e o perfil do professor especializado (D-PD-19). Ela impede implementar corretamente essa parte da C-11. Precisa ser resolvida antes da modelagem do Singular (Fase 3). Enquanto existir, o pacote **não descreve a V1.0 por completo**.

A declaração do pacote como definitivo é da Direção.

## 2. Reclassificações e justificativas

| Item                      | v1.0      | v1.1                                                                  | Justificativa                                                                                                                                               |
| ------------------------- | --------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C-02                      | Vermelho  | **Amarelo**                                                           | CF-04 definiu fila compartilhada e responsável. Falta conferir visualmente o "Assumir"                                                                      |
| C-03                      | Vermelho  | **Amarelo**                                                           | CF-04 resolvida; alternativa B decidida. A ativação do fluxo com menção a diretora depende da validação jurídica                                            |
| D-02                      | Vermelho  | **Amarelo**                                                           | Alternativa B, GOV-06 e Histórico de Ocorrências especificados. Dependências expressas: validação jurídica, tipos de ocorrência, validação visual           |
| Política de acesso        | Vermelho  | **Amarelo**                                                           | Regra da Direção definida. A validação jurídica é condição de ativação                                                                                      |
| Coordenador responsável   | Vermelho  | **Verde**                                                             | Decisão e critérios completos (CF-04)                                                                                                                       |
| Histórico de Ocorrências  | Vermelho  | **Amarelo**                                                           | Acesso definido. Faltam validação jurídica e tipos de ocorrência                                                                                            |
| Nomenclaturas P-03 e C-11 | Amarelo   | **Verde** na rastreabilidade; P-03 continua **Amarelo** no inventário | Regra completa (CF-10). Na tela, resta a conferência visual da troca de textos                                                                              |
| C-11                      | Amarelo   | **Vermelho (localizado)**                                             | Ao separar o "professor especializado" da MIL do "responsável pelo acompanhamento", ficou exposto que o Nível 3 e o perfil do professor não estão definidos |
| P-02                      | Amarelo   | Amarelo                                                               | O identificador foi corrigido; segue a dependência do Emusys                                                                                                |
| GOV-06                    | Não havia | **Verde**                                                             | Especificação completa; validação visual na D-02                                                                                                            |
| Dados de demonstração     | Amarelo   | Amarelo                                                               | Sem comprovação independente; achado novo (CF-16)                                                                                                           |

**Totais do inventário de telas (E3 v1.1):**

| Cor                 | Telas    |
| ------------------- | -------- |
| Verde               | 18       |
| Amarelo             | 27       |
| Vermelho localizado | 1 (C-11) |
| Fora da V1.0        | 19       |

## 3. Verificação final dos dez pontos

| Nº  | Ponto                                     | Resultado                                                                                                | Situação                                                           |
| --- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1   | D-02 e comunicações sensíveis             | Regras completas: alternativa B, GOV-05, GOV-06, Histórico de Ocorrências. Critérios técnicos no E7 v1.1 | Amarelo: **jurídica** (condição de ativação) e visual              |
| 2   | C-02 e C-03 com coordenação compartilhada | Completo (CF-04)                                                                                         | Amarelo: visual                                                    |
| 3   | C-11 e Singular                           | Conselho com regras (GOV-04 e CF-04), detalhes na Fase 3; termos (CF-10)                                 | **Vermelho localizado** (Nível 3)                                  |
| 4   | D-PD-19 original                          | Preservada e pendente                                                                                    | Pedagógica e Institucional                                         |
| 5   | GOV-06                                    | Completo                                                                                                 | Verde (falta validação visual)                                     |
| 6   | Critérios de aceite                       | Presentes no E4 e no E7 v1.1, nos contratos das 42 operações e na matriz negativa                        | Verde, salvo o Nível 3                                             |
| 7   | Segurança                                 | Política, matriz de permissões v1.1, auditoria referencial, varredura de segredos limpa                  | Amarelo: jurídica (D-PD-16 e alternativa B); dados de demonstração |
| 8   | Emusys                                    | D-PD-18 e PDV-03: leitura apenas, sem escrita                                                            | Amarelo: **externa**                                               |
| 9   | Referências visuais                       | Telas P, C e D incorporadas                                                                              | Amarelo: S-02, S-03, S-05 a S-10; A01 a A03                        |
| 10  | Implementação técnica                     | Nada da V1.0 está implementado operacionalmente. F1.2 em validação na Axion; F1.3 não autorizada         | Técnica                                                            |

## 4. Distinções pedidas

| Categoria                         | Itens                                                                                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decisão institucional concluída   | GOV-01 a GOV-06; CF-01/02 (B); CF-04; CF-07; CF-08; CF-10; Histórico de Ocorrências; D-PD-04, 08, 09, 15, 16 (diretriz), 18, 25; PDV-03; PDV-06; LT-1; DV-10; DV-12 |
| Especificação funcional concluída | Todas as anteriores, exceto: tipos de ocorrência; critério de marco do nivelamento; Nível 3 do Singular                                                             |
| Dependência jurídica              | Alternativa B (ativação); D-PD-16                                                                                                                                   |
| Dependência pedagógica            | DV-12; LT-1 (critério de marco); D-PD-19 e Nível 3; Conselho (Fase 3); pendências da MIL                                                                            |
| Dependência externa               | Emusys                                                                                                                                                              |
| Implementação técnica pendente    | Toda a V1.0                                                                                                                                                         |

## 5. O que pode seguir para a Axion sem novas decisões

- Validação da F1.2.
- F1.3, quando a Direção autorizar.
- Política de acesso com escopo por núcleo e fila compartilhada.
- Auditoria e versionamento.
- GOV-06.
- Contratos das 42 operações.
- DS-LARMONIA.
- Matriz negativa.
- Preparação técnica dos fluxos sensíveis **com a chave desligada** até a validação jurídica.
