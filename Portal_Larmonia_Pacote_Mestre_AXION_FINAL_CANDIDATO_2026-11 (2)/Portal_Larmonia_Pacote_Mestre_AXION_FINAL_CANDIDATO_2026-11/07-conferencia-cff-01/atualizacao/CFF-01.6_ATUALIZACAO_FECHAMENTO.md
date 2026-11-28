# CFF-01.6 · Atualização de fechamento funcional

Data: 23/11/2026. **A CFF-01 original (CFF-01.1 a CFF-01.5) está preservada sem alteração.** Este documento mostra o efeito das 12 decisões do Comando de Consolidação Final sobre as linhas com lacuna e sobre as 14 divergências. A numeração das linhas é a da CFF-01.1.

**Regras desta atualização:**

- uma linha só é dada como fechada quando a regra aparece nos documentos v1.2 (E1, CT, E5), não só no registro da decisão;
- a classe A sai quando a Direção decidiu; a classe G sai quando a regra foi incorporada aos documentos v1.2;
- as classes B, C, D e E só saem com a validação correspondente; a única exceção é a linha 38, cuja questão pedagógica foi decidida pela Direção (3.2);
- F (execução técnica) permanece em toda linha que depende de implementação.

## 1. Linhas com lacuna (51 das telas amarelas e 5 da C-11)

| Nº  | Tela           | Funcionalidade                                                                                       | Classes antes       | Classes depois      | Fechada por                                  | Situação                         | Observação                                                                                         |
| --- | -------------- | ---------------------------------------------------------------------------------------------------- | ------------------- | ------------------- | -------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------- |
| 5   | P-02           | Exibição do núcleo de formação e da etapa                                                            | G                   | E, F                | D-PD-25; CT (regras de exibição)             | Fechada com dependência          | Rótulo incorporado; correspondência com o Emusys continua                                          |
| 8   | P-03           | Orientações vigentes com origem e marcar como consultada (ESC-13)                                    | F                   | F                   | Contrato ESC-13                              | Técnica                          | Versão esperada na leitura de orientação (escolha da AXION)                                        |
| 9   | P-03           | Rótulos do bloco Singular                                                                            | G, D                | D, F                | CF-10; CT (regras de exibição)               | Fechada com dependência          | Regra incorporada; conferência visual da troca de textos                                           |
| 11  | P-03           | Exibição do atendimento Singular adicional (Nível 3)                                                 | G, B, D             | B, D, F             | 3.1 (cenário B); D4; CT (regras de exibição) | Fechada com dependência          | Titular e especializado exibidos separadamente; validação pedagógica e visual                      |
| 13  | P-06           | Criar pedido de apoio (ESC-10)                                                                       | F                   | F                   | Contratos                                    | Técnica                          | Chave de operação                                                                                  |
| 17  | P-06           | Situação grave: contato direto, sem formulário prévio                                                | F                   | F                   | GOV-05; PDV-06                               | Técnica                          | Texto configurável no servidor                                                                     |
| 19  | P-06           | Sinalizar "A situação envolve a Coordenação" (direto à Direção)                                      | C, D, F             | C, D, F             | Sem mudança                                  | Sem mudança                      | Validação jurídica e visual                                                                        |
| 22  | P-07           | Indicar experiência (ESC-14)                                                                         | F                   | F                   | Contratos                                    | Técnica                          | Chave de operação                                                                                  |
| 24  | P-07           | Registrar e editar apresentação (ESC-16)                                                             | F                   | F                   | D5; CT-11                                    | Fechada (execução técnica)       | Edição deixa de ser fixa                                                                           |
| 25  | P-07           | Condição operacional exibida ao professor, sem valores                                               | G, A                | F                   | D1; D-PD-26; CT-02                           | Fechada (execução técnica)       | Rótulos D-PD-26 a trocar no código                                                                 |
| 26  | P-07           | Disponibilidade do professor para Encontros (ESC-15)                                                 | A, G, D             | D, F                | D2; CT-03 a CT-05                            | Fechada com dependência          | Ciclo completo definido; referência visual; P-R3 para cancelamento                                 |
| 27  | P-07           | Devolutiva da decisão da indicação ao professor                                                      | A                   | D, F                | D1; CT-01                                    | Fechada com dependência          | Devolutiva separada; segundo campo na C-09 sem referência visual                                   |
| 28  | P-08           | Revisar mapa por conteúdo nas duas dimensões (ESC-07)                                                | B                   | B                   | Sem mudança                                  | Sem mudança                      | Nomes dos níveis (AUD-12, EF-08)                                                                   |
| 30  | P-08           | Jornadas IM: consulta e navegação contextual para a P-16                                             | B, D                | B, D                | 3.4; CT-13                                   | Fechada com dependência          | Validação pedagógica e visual                                                                      |
| 34  | P-09           | Retificação de relatório aprovado (DV-10)                                                            | G, D                | D                   | DV-10                                        | Aberta                           | P-R7: nomes dos estados e mensagem; referência visual                                              |
| 38  | P-13           | Marco de nivelamento                                                                                 | B                   | F                   | 3.2; CT-12                                   | Fechada com ponto de confirmação | P-R6: um marco por conteúdo e dimensão (confirmação da Coordenação)                                |
| 41  | P-16           | Criar e editar observação MISA (ESC-08)                                                              | B                   | B, F                | 3.4; CT-13                                   | Fechada com dependência          | Validação pedagógica                                                                               |
| 43  | P-16           | Retorno contextual à P-08                                                                            | D, F                | D, F                | 3.4                                          | Sem mudança                      | Visual do retorno                                                                                  |
| 45  | C-02           | Assumir demanda e identificar o responsável                                                          | G, D, F             | D, F                | D3; CT-06                                    | Fechada com dependência          | Ação sem referência visual                                                                         |
| 47  | C-02           | Transferir, devolver e alcance de "acompanhar"                                                       | A                   | D, F                | D3; CT-07                                    | Fechada com dependência          | Transferir e devolver com justificativa; referência visual; P-R4                                   |
| 53  | C-03           | Responsável pela condução (CF-04)                                                                    | G, F                | F                   | D3; CT-06, CT-07                             | Fechada (execução técnica)       | Responsável vinculado à conta                                                                      |
| 59  | C-05           | Jornada completa (composição visual V4 herdada)                                                      | A, D                | A, D                | Sem mudança                                  | Sem mudança                      | D-PD-07 (decisão visual já prevista)                                                               |
| 60  | C-05           | Contatos dos responsáveis                                                                            | E, F                | E, F                | Sem mudança                                  | Sem mudança                      | Capacidade do Emusys                                                                               |
| 61  | C-05           | Publicar orientação geral por etapa, Jornada ou grupo (ESC-37)                                       | G, F                | F                   | GOV-03; CT (regras de exibição)              | Fechada (execução técnica)       | Destino limitado aos núcleos do coordenador                                                        |
| 65  | C-07           | Avaliar solicitação de retificação (DV-10)                                                           | G, D                | D                   | DV-10                                        | Aberta                           | P-R7: estados e mensagens; referência visual                                                       |
| 69  | C-09           | Campo "Orientação / justificativa" da decisão                                                        | A                   | D, F                | D1; CT-01                                    | Fechada com dependência          | Dois campos; referência visual                                                                     |
| 70  | C-09           | Rótulos de condição de participação                                                                  | G, A                | F                   | D-PD-26                                      | Fechada (execução técnica)       | Identificador corrigido                                                                            |
| 72  | C-12           | Edições do Recital: criação, situação e encerramento                                                 | A                   | D, F                | D5; CT-11                                    | Fechada com ponto aberto         | P-R1: autoridade da correção depois do encerramento; referência visual                             |
| 76  | C-12           | Registrar realização única (ESC-17)                                                                  | F                   | F                   | Sem mudança                                  | Técnica                          | Versão esperada (DV-13)                                                                            |
| 80  | C-13           | Criar oferta (ESC-31)                                                                                | G, F                | F                   | D-PD-26; D6; CT-02                           | Fechada (execução técnica)       | Rótulos e abrangência                                                                              |
| 81  | C-13           | Condição de participação nas Sessões Musicais                                                        | A                   | F                   | D6; CT-02                                    | Fechada (execução técnica)       | Condição em Encontros e Sessões                                                                    |
| 84  | C-13           | Publicação da oferta aos professores e disponibilidade                                               | A, G, D             | D, F                | D2; CT-02 a CT-05                            | Fechada com dependência          | Respostas e confirmação na C-13; referência visual; P-R3                                           |
| 85  | C-13           | Ofertas e núcleos                                                                                    | A                   | D, F                | D6; CT-02                                    | Fechada com ponto aberto         | P-R2: criação de oferta além dos núcleos do coordenador; seleção dos núcleos sem referência visual |
| 88  | D-02           | Fluxos S1 a S5 (sinalizar, avaliar, abrir diretamente, decidir, encerrar, visibilidade ao professor) | C, D, F             | C, D, F             | Sem mudança                                  | Sem mudança                      | Validação jurídica e visual                                                                        |
| 90  | D-02           | Histórico de Ocorrências: registro direto, 5 categorias, providências, situação, histórico           | G, C, D             | C, D, F             | 3.3; CT-14                                   | Fechada com dependência          | Categorias incorporadas; jurídica e visual                                                         |
| 91  | D-02           | Identificação opcional da diretora (GOV-06)                                                          | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Controle sem referência visual                                                                     |
| 92  | D-02           | Impedimento das duas diretoras                                                                       | G, F                | C, F                | 3.5; CT-15                                   | Fechada com ponto aberto         | P-R5; ativação ligada à validação jurídica                                                         |
| 96  | D-03           | Designação formal (EN-23)                                                                            | A (ato já previsto) | A (ato já previsto) | Sem mudança                                  | Sem mudança                      | Ato PS-06 C1                                                                                       |
| 97  | D-03           | Impedimento simultâneo das diretoras                                                                 | G                   | F                   | 3.5; CT-15                                   | Fechada (execução técnica)       | Incorporada no E1 e no E5 v1.2                                                                     |
| 99  | D-03           | Registro da atribuição de núcleos aos coordenadores                                                  | A                   | F                   | D7; PROC-01                                  | Fechada (execução técnica)       | Procedimento controlado                                                                            |
| 100 | S-01           | Autenticação AU-1 com conta individual                                                               | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 104 | S-02           | Abrir comunicado no contexto, marcar como lido por usuário (ESC-50), histórico                       | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 107 | S-03           | Voltar ou pedir suporte                                                                              | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 110 | S-04           | Resposta genérica, sem registro institucional (D1, ESC-51), fluxo do serviço de identidade           | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 111 | S-05           | Estado vazio sem pendências                                                                          | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 112 | S-06           | Esqueleto, sem dados parciais enganosos                                                              | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 113 | S-07           | Tentar de novo, manter rascunho                                                                      | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 116 | S-08           | Envio aguarda conexão                                                                                | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 119 | S-08           | Preservação segura do rascunho no produto real                                                       | F                   | F                   | Sem mudança                                  | Técnica                          | Escolha técnica da AXION                                                                           |
| 120 | S-09           | Comparar atual e rascunho, reabrir, reaplicar                                                        | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 122 | S-10           | Distingue Salvo, Enviado para análise, Aprovado, Entregue                                            | D, F                | D, F                | Sem mudança                                  | Sem mudança                      | Referência visual pendente                                                                         |
| 124 | C-11 (relação) | Nível 3: substituição definitiva pela C-14 ou atendimento Singular adicional                         | B                   | B                   | 3.1                                          | Fechada com dependência          | Validação pedagógica antes do Nível 3                                                              |
| 125 | C-11 (relação) | Acesso e registro do professor especializado no atendimento adicional                                | A                   | B, D, F             | D4; CT-08, CT-09                             | Fechada com ponto aberto         | P-R8; validação pedagógica; referência visual                                                      |
| 126 | C-11 (relação) | Termos "Responsável pelo acompanhamento" e "Professor especializado"                                 | G, D                | D, F                | CF-10; CT (regras de exibição)               | Fechada com dependência          | Conferência visual                                                                                 |
| 127 | C-11 (relação) | Conselho: disponibilizar caso, contribuir, encaminhar (GOV-04, CF-04)                                | B, A (já previsto)  | B, A (já previsto)  | Sem mudança                                  | Sem mudança                      | Fase 3                                                                                             |
| 128 | C-11 (relação) | Registro da transição, data, responsáveis e encaminhamentos do Nível 3                               | G                   | B, F                | 3.1; D4; CT-08, CT-10                        | Fechada com dependência          | Registro da transição pela C-14 ou pelo vínculo; validação pedagógica                              |

## 2. Contagens (51 linhas das telas amarelas)

| Situação                         | Linhas |
| -------------------------------- | ------ |
| Fechada (execução técnica)       | 9      |
| Fechada com dependência          | 12     |
| Fechada com ponto de confirmação | 1      |
| Fechada com ponto aberto         | 3      |
| Técnica                          | 6      |
| Sem mudança                      | 18     |
| Aberta                           | 2      |
| **Total**                        | **51** |

| Classe | Linhas antes | Linhas depois |
| ------ | ------------ | ------------- |
| A      | 13           | 2             |
| B      | 5            | 4             |
| C      | 3            | 4             |
| D      | 24           | 29            |
| E      | 1            | 2             |
| F      | 27           | 45            |
| G      | 16           | 0             |

**Leitura:** a classe A caiu de 13 para 2 (resta só a D-PD-07, decisão visual já prevista, e o ato PS-06 C1). A classe G caiu de 16 para 0. A classe B caiu uma linha (38, decidida pela 3.2). As classes C, D e E **aumentaram**: ao escrever a regra, ficaram explícitas dependências que antes estavam escondidas na lacuna (por exemplo, o segundo campo da C-09 e as ações da C-13 sem referência visual, e o vínculo jurídico do impedimento simultâneo). F aumentou porque toda regra fechada passa a ser execução da AXION. **As contagens não foram reduzidas artificialmente**: nenhuma linha saiu da lista; as que continuam abertas estão indicadas.

## 3. Linhas completas afetadas pelas decisões

As 72 linhas completas foram conferidas com as 12 decisões. **Nenhuma passou a ter lacuna.** Nas linhas abaixo a regra foi complementada; o critério de aceite passa a incluir o contrato indicado.

| Linhas             | Complemento                                                            |
| ------------------ | ---------------------------------------------------------------------- |
| 1                  | Carteira do professor especializado no vínculo (D4; tela em P-R8)      |
| 36, 37, 79         | Marco de nivelamento (3.2) e Recital realizado por edição (D5) na P-13 |
| 42                 | Zero a quatro dimensões (3.4)                                          |
| 44, 46, 52, 93     | Assumir, transferir, devolver, reatribuir (D3; CT-06, CT-07)           |
| 68, 71             | Decisão com justificativa interna e devolutiva (D1; CT-01)             |
| 73, 74, 75, 77, 78 | Vínculo à edição (D5; CT-11)                                           |
| 82, 83             | Abrangência por núcleo e condição nas Sessões (D6; CT-02)              |
| 86, 87, 95         | Impedimento simultâneo das diretoras (3.5; CT-15)                      |

## 4. Classificação das 14 divergências

Categorias do comando: **1** Resolvida documentalmente; **2** Regra definida, implementação pendente; **3** Dependente de validação pedagógica; **4** Dependente de validação jurídica; **5** Dependente de referência visual; **6** Dependente de fornecedor; **7** Ainda sem definição suficiente.

| Nº     | Tela             | Divergência                                | Classificação principal                                                  | Condições adicionais                             |
| ------ | ---------------- | ------------------------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------ |
| DIV-01 | P-09             | DV-10: reenvio comum proibido              | 2 · Regra definida, implementação pendente                               | 5 (P-R7)                                         |
| DIV-02 | P-08             | DV-12 e 3.4: P-08 sem formulário MISA      | 3 · Dependente de validação pedagógica                                   | 2, 5                                             |
| DIV-03 | C-02, C-03       | Responsável em texto livre                 | 2 (D3) · Regra definida, implementação pendente                          | 5                                                |
| DIV-04 | P-07, C-13       | Disponibilidade sem destinatário           | 2 (D2) · Regra definida, implementação pendente                          | 5; P-R3                                          |
| DIV-05 | P-01             | Guia antigo do Mural × mudança registrada  | 1 (CF-21) · Resolvida documentalmente                                    | 2: remover o componente sem uso, com autorização |
| DIV-06 | P-01, S-02       | Detalhe do comunicado                      | 1 (não há regra que exija página de detalhe) · Resolvida documentalmente | 5: referência da S-02                            |
| DIV-07 | P-07, C-09, C-13 | Rótulos das condições                      | 2 (D-PD-26) · Regra definida, implementação pendente                     | Nenhuma                                          |
| DIV-08 | C-12, P-07       | Edição fixa do Recital                     | 2 (D5) · Regra definida, implementação pendente                          | 5; P-R1                                          |
| DIV-09 | P-03, C-11       | Textos "Especialista"                      | 2 (D-PD-04, CF-10) · Regra definida, implementação pendente              | 5: conferência de texto                          |
| DIV-10 | C-09, P-07       | Campo único visível ao professor           | 2 (D1) · Regra definida, implementação pendente                          | 5                                                |
| DIV-11 | Telas P e C      | Política de acesso no servidor (DV-11)     | 2 (F1.4) · Regra definida, implementação pendente                        | Nenhuma                                          |
| DIV-12 | D-02, P-06, C-03 | Fluxos sensíveis fora do protótipo         | 4 · Dependente de validação jurídica                                     | 5                                                |
| DIV-13 | Protótipo        | Nome de diretora no rótulo de demonstração | 2 (alteração autorizada futura) · Regra definida, implementação pendente | Nenhuma                                          |
| DIV-14 | C-11             | "Especialista" em texto livre              | 2 (D4) · Regra definida, implementação pendente                          | 3; 5; P-R8                                       |

| Categoria                                  | Divergências (classificação principal) |
| ------------------------------------------ | -------------------------------------- |
| 1 · Resolvida documentalmente              | 2                                      |
| 2 · Regra definida, implementação pendente | 10                                     |
| 3 · Dependente de validação pedagógica     | 1                                      |
| 4 · Dependente de validação jurídica       | 1                                      |
| 5 · Dependente de referência visual        | 0                                      |
| 6 · Dependente de fornecedor               | 0                                      |
| 7 · Ainda sem definição suficiente         | 0                                      |

Nenhuma divergência ficou na categoria 7. Os pontos ainda sem definição (P-R1 a P-R8) estão em comportamentos acessórios e aparecem como condição adicional.

## 5. As 16 regras da classe G

Todas foram incorporadas aos documentos v1.2 (E1 seção 3, CT, E5). A classe G não aparece em nenhuma linha depois desta atualização.
