# AFI-01 · E2 · Matriz de compatibilidade (versão 1.2)

Versão 1.2 (23/11/2026). As versões 1.0 e 1.1 estão preservadas. Esta versão registra o efeito das 12 decisões sobre as regras anteriores.

**Legenda:**

- **Preservada:** a regra continua igual.
- **Modificada:** a regra continua, com alteração indicada.
- **Substituída:** a regra deixa de valer; vale a nova.
- **Resolvida:** o conflito ou a lacuna anterior foi decidida.

## 1. Conflitos da v1.1

| Nº           | Assunto                       | Situação na v1.1                           | Situação na v1.2                                                                              |
| ------------ | ----------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------------- |
| CF-01, CF-02 | Alternativa B                 | Concluída; ativação com validação jurídica | Preservada. Validação jurídica continua pendente                                              |
| CF-03        | PS-06 × GOV-02                | Sem conflito                               | Preservada. A 3.5 complementa a PS-06                                                         |
| CF-04        | Coordenador responsável       | Concluída                                  | **Modificada** pela D3: transferir, devolver, justificativa, concorrência, vínculo à conta    |
| CF-05        | C1 × núcleos e Conselho       | Concluída                                  | Preservada. Aplicada também à D3 (transferência não compartilha C1) e à D4 (vínculo sem C1)   |
| CF-06        | HOI × EN-35                   | Concluída                                  | **Modificada** pela 3.3: campo "tipo" passa a "categoria", com cinco opções                   |
| CF-07        | Identificador D-PD-19         | Concluída; D-PD-19 pendente                | **Resolvida**: D-PD-19 decidida (3.1)                                                         |
| CF-08        | Nomes das diretoras           | Concluída                                  | Preservada. Aplicada à 3.5 neste pacote                                                       |
| CF-09        | P-08 × DV-12                  | Pedagógica                                 | Preservada e **confirmada** pela 3.4 (zero a quatro dimensões). Validação pedagógica pendente |
| CF-10        | Termos                        | Concluída                                  | Preservada. Usada na exibição do cenário B                                                    |
| CF-11        | Exportação do protótipo       | Técnica                                    | Preservada                                                                                    |
| CF-12        | Emusys                        | Externa                                    | Preservada                                                                                    |
| CF-13        | D3 × LT-1                     | Pedagógica (critério do marco)             | **Resolvida** pela 3.2; ponto P-R6 para confirmação                                           |
| CF-14        | PS-06 C2 (as duas diretoras)  | Pendente                                   | **Resolvida** pela 3.5; ponto P-R5                                                            |
| CF-15        | GOV-06 × autoria              | Compatível                                 | Preservada                                                                                    |
| CF-16        | Nome de diretora no protótipo | Achado                                     | Preservada (mudança autorizada futura)                                                        |
| CF-17        | Nível 3 × titularidade        | Pedagógica e institucional                 | **Resolvida** pela 3.1 e pela D4. Validação pedagógica antes da implementação                 |

## 2. Conflitos novos desta consolidação

| Nº    | Conflito                                                                                                                  | Tratamento                                                                                                                                                        |
| ----- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CF-18 | Identificador "D-PD-08" usado para as condições de participação (E1 a E5 v1.1, CFF-01) × D-PD-08 original (campo da C-09) | **Resolvido** pela D1: condições = D-PD-26; D-PD-08 = campo da C-09, decidida. Os documentos v1.1 não foram alterados; a leitura correta está no E1 v1.2, seção 3 |
| CF-19 | Alternativa A da D6 (CFF-01.2: condição só no Encontro) × texto da Direção (condição em Encontros e Sessões)              | **Vale o texto da Direção** (E1 v1.2, seção 1)                                                                                                                    |
| CF-20 | Alternativa recomendada na D2 (A) × alternativa aprovada (B)                                                              | Não é conflito: vale a B, aprovada                                                                                                                                |
| CF-21 | Mural da P-01 no Guia Funcional v1.1 × mudança registrada em `REVISAO-STITCH-MURAL.md`                                    | **Substituída**: vale a mudança registrada (P-07). Componente sem uso a remover em mudança autorizada                                                             |

## 3. Regras anteriores e efeito das decisões

| Regra anterior                                              | Origem                                                      | Efeito                                   | Regra vigente                                        |
| ----------------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------- |
| Campo único "Orientação / justificativa" na C-09            | AUD-10; protótipo                                           | **Substituída** (D1)                     | Dois campos (CT-01)                                  |
| Condições "Incluído, Pagamento, Exceção"                    | Protótipo; contrato ESC-31 ("incluído, pagamento, exceção") | **Substituída** (D-PD-26)                | Incluída, Inscrição específica, Exceção autorizada   |
| Condição só no Encontro                                     | Protótipo                                                   | **Substituída** (D6)                     | Encontros e Sessões                                  |
| Oferta sem abrangência por núcleo                           | E2 da F1.2 ("ofertas podem ser comuns, a definir")          | **Resolvida** (D6)                       | Um, vários ou todos os núcleos                       |
| Disponibilidade por calendário fixo                         | Protótipo; ESC-15                                           | **Modificada** (D2)                      | Disponibilidade por Encontro e data, com confirmação |
| "Assumir" sem regra de transferência                        | CF-04                                                       | **Modificada** (D3)                      | CT-06, CT-07                                         |
| Responsável em texto livre                                  | Protótipo                                                   | **Substituída** (D3)                     | Vínculo à conta                                      |
| "Especialista" em texto livre na C-11                       | Protótipo                                                   | **Substituída** (D4)                     | Vínculo do especializado (CT-08)                     |
| Edição fixa do Recital                                      | Protótipo                                                   | **Substituída** (D5)                     | Edições com ciclo (CT-11)                            |
| D-PD-09: edições independentes                              | E1 v1.1                                                     | Preservada e **detalhada** (D5)          | CT-11                                                |
| Atribuição de núcleo "por comando auditado"                 | E5 v1.1                                                     | Preservada e **detalhada** (D7)          | PROC-01                                              |
| LT-1: validação de nivelamento "quando for marco relevante" | E1 v1.1                                                     | **Modificada** (3.2)                     | Só com mudança de nível validada                     |
| HOI: "tipo"                                                 | E1 v1.1                                                     | **Modificada** (3.3)                     | Categoria, com cinco opções                          |
| DV-12 B ajustada                                            | E1 v1.1                                                     | Preservada e **confirmada** (3.4)        | CT-13                                                |
| PS-06: quem é parte não decide                              | B3                                                          | Preservada e **complementada** (3.5)     | CT-15                                                |
| Titularidade por regra única (`currentTeacher`)             | ESC-36                                                      | Preservada. O Nível 3 não a altera (3.1) | CT-10                                                |
| GOV-03: escopo por núcleo                                   | E1 v1.1                                                     | Preservada. Aplicada a D3, D5, D6 e D7   | E5 v1.2                                              |
| D-PD-15: exportação                                         | E1 v1.1                                                     | Preservada                               | Inalterada                                           |
| GOV-05, GOV-06, GOV-01, GOV-02, GOV-04                      | E1 v1.1                                                     | Preservadas                              | Inalteradas                                          |

## 4. Compatibilidade entre as novas decisões

| Par                          | Verificação                                                                                                                   | Resultado                                        |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| D3 × D7                      | Demanda assumida quando o responsável perde a atribuição                                                                      | **Lacuna** (P-R4)                                |
| D4 × 3.1                     | Vínculo do especializado no cenário B; troca no cenário A                                                                     | Compatíveis                                      |
| D4 × GOV-03                  | O especializado pode atender Jornada de qualquer núcleo (Singular transversal); o vínculo limita o acesso à Jornada vinculada | Compatíveis                                      |
| D5 × D6 × GOV-03             | Edição e ofertas multinúcleo não abrem Jornadas de outros núcleos                                                             | Compatíveis. Criação de oferta multinúcleo: P-R2 |
| D2 × D6                      | Disponibilidade só de professores dos núcleos participantes                                                                   | Compatíveis (derivado da abrangência)            |
| D1 × CF-05                   | Justificativa interna é C1 dos coordenadores do núcleo                                                                        | Compatíveis                                      |
| 3.3 × alternativa B × GOV-05 | Categoria organizacional; identidade protegida; ação imediata sem formulário                                                  | Compatíveis                                      |
| 3.5 × GOV-02 × alternativa B | Impedimento das duas não remove o acesso; só bloqueia aprovação e encerramento                                                | Compatíveis                                      |
| 3.2 × LT-1 × D5              | Marco de nivelamento e Recital realizado (por edição) na P-13                                                                 | Compatíveis                                      |
