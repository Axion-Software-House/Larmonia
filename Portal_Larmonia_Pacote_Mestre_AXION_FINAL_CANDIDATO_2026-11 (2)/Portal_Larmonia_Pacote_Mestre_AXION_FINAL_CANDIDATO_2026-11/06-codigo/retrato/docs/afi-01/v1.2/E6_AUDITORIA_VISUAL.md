# AFI-01 · E6 · Auditoria visual atualizada (versão 1.2)

Versão 1.2 (23/11/2026). As versões 1.0 e 1.1 estão preservadas. **Nenhuma tela foi modificada.** Esta versão lista os impactos visuais das 12 decisões e o inventário das referências.

## 1. Inventário das referências visuais

| Conjunto                | Referência                                     | Situação                                      | Local no pacote                                       |
| ----------------------- | ---------------------------------------------- | --------------------------------------------- | ----------------------------------------------------- |
| P-01 a P-16, P-18, P-19 | Stitch aprovado (27/09/2026)                   | Incorporadas no protótipo                     | `05-visual/stitch/stitch-p`; `05-visual/incorporacao` |
| C-01 a C-14             | Stitch incorporado; aprovações VIS-01 a VIS-04 | Incorporadas                                  | `05-visual/stitch/stitch-c`; `05-visual/incorporacao` |
| D-01 a D-04             | Stitch (pacote final)                          | Incorporadas                                  | `05-visual/stitch/stitch-d-*`                         |
| S-01, S-04              | A01 a A03 (D4)                                 | **Conferência das versões finais pendente**   | Não incluídas como referência final                   |
| S-02, S-03, S-05 a S-10 | **Sem referência**                             | Produção autorizada pela D4; nenhuma recebida | Não há                                                |
| DS-LARMONIA             | `docs/design-system/`                          | Tokens, componentes, catraca automática       | `05-visual/design-system`                             |

## 2. Impactos visuais das 12 decisões (não executados)

Regra: **nenhum layout definitivo por inferência.** Controle sem equivalente na tela aprovada exige referência visual aprovada pela Direção antes do código.

| Tela             | Decisão        | Mudança exigida                                                                                                     | Existe na tela aprovada?                            | Critério visual de implementação e validação                                                                                                       |
| ---------------- | -------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| C-09             | D1             | Segundo campo: "Justificativa interna" separado da "Devolutiva ao professor"                                        | Não (campo único)                                   | Os dois campos distinguíveis; a justificativa marcada como interna, sem aparecer em nenhuma área visível ao professor; validação visual da Direção |
| P-07             | D1             | Exibição da devolutiva                                                                                              | Sim (área de retorno)                               | Só a devolutiva; conferência de texto                                                                                                              |
| P-07, C-09, C-13 | D-PD-26        | Rótulos Incluída, Inscrição específica, Exceção autorizada                                                          | Sim (rótulos antigos)                               | Troca de texto; sem nenhum termo financeiro                                                                                                        |
| P-07             | D2             | Resposta por data quando houver várias; distinção entre "disponibilidade informada" e "participação confirmada"     | Parcial (resposta por calendário fixo)              | Estados distinguíveis sem depender só de cor; validação visual                                                                                     |
| C-13             | D2             | Respostas dos professores por data, na oferta; ação de confirmar                                                    | Não                                                 | Sem tela nova; dentro da C-13; validação visual                                                                                                    |
| C-13             | D6             | Seleção dos núcleos participantes; condição também nas Sessões                                                      | Parcial (condição só no Encontro)                   | Validação visual                                                                                                                                   |
| C-02, C-03       | D3             | "Assumir", "Transferir", "Devolver à fila", justificativa, responsável identificado, histórico                      | Não ("assumir" ausente; responsável em texto livre) | Responsável escolhido entre contas, nunca digitado; justificativa obrigatória visível; validação visual                                            |
| C-11             | D4, 3.1        | Vínculo do especializado (professor, nível, início, encerramento, autoridade); dois cenários                        | Não (campo de texto "especialista")                 | Validação visual, depois da validação pedagógica                                                                                                   |
| P-03             | D4, 3.1, CF-10 | Titular e responsável pelo atendimento Singular exibidos separadamente                                              | Parcial                                             | Validação visual                                                                                                                                   |
| P-02, P-04       | D4             | Jornada vinculada na carteira do especializado e registro do atendimento                                            | Não definido (P-R8)                                 | Depende do ponto P-R8                                                                                                                              |
| C-12             | D5             | Criar edição, escolher edição, encerrar                                                                             | Não (edição fixa)                                   | Validação visual                                                                                                                                   |
| P-13             | 3.2            | Marco com nível anterior, novo e data                                                                               | Parcial (tipos da linha do tempo)                   | Validação visual leve                                                                                                                              |
| P-08             | 3.4, DV-12     | Sem formulário; navegação para a P-16                                                                               | Não                                                 | Validação visual                                                                                                                                   |
| P-16             | 3.4            | Dimensões de zero a quatro; próximo convite opcional                                                                | Sim                                                 | Conferência                                                                                                                                        |
| D-02             | 3.3            | Seleção da categoria (cinco opções) no HOI                                                                          | Não                                                 | Validação visual, com a jurídica                                                                                                                   |
| D-02, D-03       | 3.5            | Situação "Decisão pendente de encaminhamento institucional"; ações de aprovar e encerrar indisponíveis às impedidas | Não                                                 | Validação visual, com a jurídica                                                                                                                   |
| D-02             | GOV-06 (v1.1)  | Controle Sim ou Não da assinatura                                                                                   | Não                                                 | Validação visual                                                                                                                                   |
| P-09, C-07       | DV-10 (v1.1)   | Solicitar e decidir retificação                                                                                     | Não                                                 | Validação visual; textos (P-R7)                                                                                                                    |

## 3. Decisões visuais pendentes da matriz das 24 D-PD

D-PD-03 (cartão da P-13), D-PD-05 (versões da C-11), D-PD-06 (limites do histórico na D-04), D-PD-07 (Jornada completa da C-05). Sem deliberação registrada depois da Rodada 6.

## 4. Resultado

**AMARELO.** Telas P, C e D incorporadas e preservadas. Pendentes:

- referências das telas S (S-02, S-03, S-05 a S-10) e conferência de A01 a A03;
- 15 controles ou exibições novas decorrentes de decisões aprovadas (seção 2, linhas com "Não" ou "Parcial");
- D-PD-03, D-PD-05, D-PD-06 e D-PD-07;
- quadro único de aprovação visual por tela (recomendação da v1.1);
- ampliação da regressão visual às telas da V1.0 (AXION).
