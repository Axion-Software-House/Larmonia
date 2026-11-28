# RFD-01.4 · Reconciliação visual

Data: 23/11/2026. Fontes:

- Stitch no pacote (`05-visual`);
- documentos de incorporação (`docs/INCORPORACAO-STITCH-*.md`);
- DS-LARMONIA;
- E6 v1.2;
- E8 v1.3 e v1.4;
- `rodadas/r13/DPD20_E5_REGISTRO_DECISOES.md` (D4);
- DV-10 (ratificação: "Se a P-09 ou a C-07 precisarem de elemento visual novo, ele será feito no padrão Stitch aprovado e apresentado à Direção antes");
- `CLAUDE.md` ("Não altere a aparência de telas aprovadas sem validação específica"; "Não crie telas S sem referência Stitch aprovada").

**Nenhuma referência foi criada por inferência.** Nenhuma tela foi dada como aprovada só porque existe no protótipo.

**Categorias do comando:**

| Nº  | Categoria                                                        |
| --- | ---------------------------------------------------------------- |
| 1   | Decisão não tomada                                               |
| 2   | Referência aprovada ainda não incorporada ou não conferida       |
| 3   | Componente existente reutilizável; a Direção só aprova a posição |
| 4   | Detalhe técnico                                                  |
| 5   | Tela de versão futura                                            |

## 1. Telas e referências

| Item                                             | Categoria                | Situação                                                                                                                                           | O que falta, exatamente                                                                                                                                                        |
| ------------------------------------------------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P-01 a P-16, P-18, P-19                          | Aprovadas e incorporadas | Stitch aprovado (27/09/2026)                                                                                                                       | Nada, salvo os controles da seção 2                                                                                                                                            |
| C-01 a C-14                                      | Aprovadas e incorporadas | Stitch incorporado; VIS-01 a VIS-04                                                                                                                | Idem                                                                                                                                                                           |
| D-01 a D-04                                      | Aprovadas e incorporadas | Stitch D (pacote final)                                                                                                                            | Idem                                                                                                                                                                           |
| S-01, S-04 (A01 a A03)                           | **2**                    | A D4 confirmou A01 a A03 como referência, "condicionado à verificação de que são as versões finais". **Os arquivos A01 a A03 não estão no pacote** | Entregar os arquivos finais de A01 a A03 e conferir                                                                                                                            |
| S-02, S-03, S-05 a S-10                          | **1**                    | A D4 autorizou a produção no Stitch; nenhuma referência foi recebida                                                                               | Produzir e aprovar 8 referências: notificações; sem acesso; tudo em dia; carregamento; erro recuperável; conexão interrompida; conflito de versão; confirmação e próximo passo |
| C-05, vista "Jornada completa" (D-PD-07)         | **1**                    | Sem Stitch dessa vista; composição V4 herdada                                                                                                      | Aprovar uma composição de referência                                                                                                                                           |
| P-13, rótulo do cartão (D-PD-03)                 | **1**                    | Texto em aberto                                                                                                                                    | Escolher o texto (alternativas A a D). Sem escolha, vale o texto aprovado                                                                                                      |
| C-11, apresentação das versões (D-PD-05)         | **1** (opcional)         | Bloco recolhível já existe                                                                                                                         | Opcional. Sem escolha, vale a tela atual                                                                                                                                       |
| D-04, eventos do Singular e da C-03 (D-PD-06)    | **1**                    | Eventos garantidos pela auditoria central                                                                                                          | Listar na D-04 ou ligar à C-11                                                                                                                                                 |
| D-05, A-01, T-01 a T-04, F-01 a F-12, S-11, P-17 | **5**                    | Fora da V1.0                                                                                                                                       | Nada                                                                                                                                                                           |

## 2. Controles e estados novos decorrentes de decisões aprovadas

A regra da DV-10 e do `CLAUDE.md` exige apresentar à Direção qualquer elemento visual novo em tela aprovada. Para os itens da categoria 3, a aprovação é só da **posição** de componentes já existentes no DS-LARMONIA. Os da categoria 1 pedem uma composição nova.

| Nº    | Tela                      | Decisão     | Elemento                                                                                                | Categoria                                    |
| ----- | ------------------------- | ----------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| VC-01 | C-09                      | D1          | Segundo campo de texto: justificativa interna separada da devolutiva                                    | 3 (campo de formulário existente)            |
| VC-02 | P-07                      | D2, P-R3    | Resposta por data; estados "disponibilidade informada", "participação confirmada", "mudança sinalizada" | 3 (opções e etiquetas de estado existentes)  |
| VC-03 | C-13                      | D2          | Lista de respostas por data, na oferta, com a ação confirmar                                            | **1** (bloco novo dentro da C-13)            |
| VC-04 | C-13                      | D6, P-R2    | Seleção dos núcleos; situação de cada núcleo (pendente, confirmado, recusou)                            | 3 (seleção múltipla e etiquetas existentes)  |
| VC-05 | C-13                      | P-R3        | Decidir sobre a sinalização: manter, alterar, cancelar                                                  | 3 (ações e diálogo existentes)               |
| VC-06 | C-02, C-03                | D3, P-R4    | Assumir; transferir (escolha de conta); devolver; justificativa; responsável identificado               | 3 (botões, diálogo, seleção de pessoa)       |
| VC-07 | C-11                      | D4          | Formulário do vínculo do especializado (professor, nível, início, encerramento, autoridade)             | **1** (bloco novo)                           |
| VC-08 | P-03                      | 3.1, D4     | Titular e professor especializado exibidos separadamente                                                | 3 (linhas de informação existentes)          |
| VC-09 | P-04                      | P-R8        | Natureza "Atendimento Singular" e nível de suporte                                                      | 3 (campos de seleção existentes)             |
| VC-10 | C-12                      | D5, P-R1    | Criar, escolher e encerrar edição; retificação com justificativa                                        | **1** (seletor de edição e ciclo novos)      |
| VC-11 | P-13                      | CF-23       | Cartão do marco consolidado com a lista de conteúdos alterados                                          | **1** (variação de cartão da linha do tempo) |
| VC-12 | P-08                      | 3.4, DV-12  | Retirada do formulário MISA; ligação contextual à P-16                                                  | 3 (ligação existente)                        |
| VC-13 | D-02                      | 3.3         | Seleção da categoria da ocorrência                                                                      | 3                                            |
| VC-14 | D-02, D-03                | 3.5         | Situação "Decisão pendente de encaminhamento institucional"; ações indisponíveis às impedidas           | 3 (etiqueta de estado; ação desabilitada)    |
| VC-15 | D-02                      | GOV-06      | "Identificar a diretora responsável: Sim / Não"                                                         | 3 (opção existente)                          |
| VC-16 | P-09, C-07                | DV-10, P-R7 | Solicitar e decidir retificação; estados e mensagens da P-R7                                            | 3 (os textos já estão definidos pela P-R7)   |
| VC-17 | D-01 ou D-02              | P-R4        | Indicação de demandas pendentes de atribuição institucional                                             | 3. O local é escolha visual, não regra       |
| VC-18 | P-06, S4 Q4, notificações | GOV-02      | Textos a quem comunica, sem promessa de sigilo perante as diretoras                                     | 4 e conferência de texto                     |

**Total:** 18 elementos.

- **4 na categoria 1:** VC-03, VC-07, VC-10, VC-11.
- **13 na categoria 3:** só a posição de componentes existentes.
- **1 na categoria 4.**

A contagem anterior de 19 controles (E8 v1.4) incluía itens repetidos; esta lista os consolida.

## 3. Resultado

**Nenhuma decisão funcional depende do visual.** O que falta é de três tipos:

- **Composição nova (categoria 1):** 8 referências de telas S, 1 vista da C-05, 4 composições novas (VC-03, VC-07, VC-10, VC-11) e as escolhas da D-PD-03, D-PD-05 e D-PD-06;
- **Arquivos de referência já aprovados (categoria 2):** entregar e conferir A01 a A03;
- **Posição de componentes existentes (categoria 3):** pode ser aprovada numa única sessão de conferência visual.
