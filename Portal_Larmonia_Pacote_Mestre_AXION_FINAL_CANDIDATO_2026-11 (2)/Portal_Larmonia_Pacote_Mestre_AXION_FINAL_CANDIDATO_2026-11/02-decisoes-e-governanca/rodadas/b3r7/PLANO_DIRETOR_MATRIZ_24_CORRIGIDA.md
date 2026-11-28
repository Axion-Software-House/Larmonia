# Plano Diretor · Matriz das 24 decisões, versão corrigida (E1)

Data: 17/11/2026. **Correção de apresentação; nenhum mérito ou estado foi alterado.** Substitui, para uso futuro, a contagem da seção 4 de `PLANO_DIRETOR_MATRIZ_24_CONSOLIDADA.md` (pacote da Rodada 6, `a1a966a8…d4e9`), que fica preservada. Estados: os vigentes ao fim da Rodada 6.

## 1. Regra adotada

| Dimensão | Regra |
| --- | --- |
| **1 · Estado principal** | Exatamente um por decisão, com os estados já usados no Plano Diretor. Nenhuma taxonomia nova |
| **2 · Dependências complementares** | Quantas forem necessárias; não entram na contagem |

## 2. Matriz

### 2.1 Estado principal (uma linha por decisão)

| Id | Nome | Estado principal |
| --- | --- | --- |
| D-PD-01 | Errata INC-01 e INC-02 | Concluída documentalmente |
| D-PD-02 | Estratégia de continuidade | Aprovada |
| D-PD-03 | Texto do cartão da P-13 (V3) | Pendente de deliberação |
| D-PD-04 | Nomenclaturas da P-03 e termo "especialista" | Pendente de deliberação |
| D-PD-05 | Apresentação das versões da C-11 | Pendente de deliberação |
| D-PD-06 | Limites do histórico na D-04 | Pendente de deliberação |
| D-PD-07 | Incorporação visual da Jornada completa da C-05 (V4 herdada) | Pendente de deliberação |
| D-PD-08 | Campo único nas experiências (AUD-10) | Pendente de deliberação |
| D-PD-09 | Edição do Recital fixa em 2026 (AUD-21) | Pendente de deliberação |
| D-PD-10 | Autorizar as evoluções futuras EF-01 e EF-02 (nome do núcleo, AUD-11) | Pendente de deliberação |
| D-PD-11 | Testes históricos (`qa_p04_06`, `qa_b2_1`, sementes) | Pendente de deliberação |
| D-PD-12 | Bloco de planejamento detalhado da DI-05 | Concluída documentalmente |
| D-PD-13 | Estados, critérios, textos neutros, impedimentos (S2) e concessões (S5) | Aprovada com condicionantes |
| D-PD-14 | Modelo de concessões, segregação e conflito de interesse | Aprovada |
| D-PD-15 | Política de exportações | Pendente de deliberação |
| D-PD-16 | Proteção de dados pessoais | Em planejamento autorizado |
| D-PD-17 | Critérios de homologação | Concluída documentalmente |
| D-PD-18 | Fonte oficial de pessoas, matrículas e titularidade | Parcialmente encaminhada |
| D-PD-19 | Perfil do professor do Núcleo Singular | Pendente de deliberação |
| D-PD-20 | Arquitetura, banco, autenticação e hospedagem | Dependente de outra decisão (não iniciada) |
| D-PD-21 | Teto de custo recorrente e modelo de contratação | Pendente de deliberação |
| D-PD-22 | Investigação documental do Emusys | Concluída documentalmente (validação operacional e contratual pendente) |
| D-PD-23 | Representar S1 a S5 no protótipo | Dependente de outra decisão |
| D-PD-24 | Confirmar se a EF-05 está atendida pela B2.7 | Pendente de deliberação |

### 2.2 Dependências complementares

**Colunas:** Val = validação técnica; Forn = resposta de fornecedor; Jur = parecer jurídico; D-PD = depende de outra decisão; Impl = implementação futura; Iní = condição para iniciar a D-PD-20; Apr = condição para aprovar a arquitetura; BD = condição para o banco definitivo. "Sim" marca a dependência; vazio, nenhuma.

| Id | Val | Forn | Jur | D-PD | Impl | Iní | Apr | BD | Observação |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D-PD-01 | | | | | | | | | Novo pacote do Portal depende de autorização própria |
| D-PD-02 | | | | | | | | | |
| D-PD-03 | | | | | | | | | Bloco B1 |
| D-PD-04 | | | | | | | | Sim | Parecer da Coordenação |
| D-PD-05 | | | | | | | | | Bloco B1 |
| D-PD-06 | | | | | | | | | Bloco B1 |
| D-PD-07 | | | | | | | | | Bloco B1 |
| D-PD-08 | | | | | | | | Sim | Parecer da Coordenação |
| D-PD-09 | | | | | | | | Sim | |
| D-PD-10 | | | | | | | | | Depois da V1.0 (B7) |
| D-PD-11 | | | | | | | | | Bloco B1 |
| D-PD-12 | | | | | Sim | | | | B28-S01 em P2 |
| D-PD-13 | Sim | | Sim | | Sim | | Sim | Parcial | Atos C1 e C2 da PS-06; VJ-16 (RI-S4-02) |
| D-PD-14 | Sim | | | | Sim | | | | B28-CON em P2 |
| D-PD-15 | | | Sim | | | Sim | Sim | Sim | VJ-13 e VJ-17 recomendáveis; condição de início em revisão (E3) |
| D-PD-16 | | | Sim | | | | Sim | Sim | Respostas do advogado |
| D-PD-17 | | | | | | | | | Homologação não autorizada |
| D-PD-18 | Sim | Sim | Sim | | | | Sim | Sim | Emusys; VJ-17, VJ-19; PDV-02 |
| D-PD-19 | | | | | | | | Sim | Parecer da Coordenação |
| D-PD-20 | | | | Sim | | | | | Depende de D-PD-21, D-PD-15 e PDV-03 e de autorização expressa |
| D-PD-21 | | | | | | Sim | Sim | | Estudo no E2 |
| D-PD-22 | Sim | Sim | | | | | Sim | | Validação operacional e contratual (PDV-09) |
| D-PD-23 | | | | Sim | | | | | Deliberação reservada ao B7 |
| D-PD-24 | | | | | | | | | Depois da V1.0 (B7) |

Fora das 24, também condicionam a arquitetura: PDV-03 (Iní, Apr, BD), PDV-02 (Apr) e PDV-06 (Apr).

## 3. Contagem consolidada (sem duplicidade)

| Estado principal | Qtde | Decisões |
| --- | --- | --- |
| Concluída documentalmente | 4 | 01, 12, 17, 22 |
| Aprovada | 2 | 02, 14 |
| Aprovada com condicionantes | 1 | 13 |
| Em planejamento autorizado | 1 | 16 |
| Parcialmente encaminhada | 1 | 18 |
| Pendente de deliberação | 13 | 03, 04, 05, 06, 07, 08, 09, 10, 11, 15, 19, 21, 24 |
| Dependente de outra decisão | 2 | 20, 23 |
| **Total** | **24** | |

Leitura gerencial: **6** concluídas ou aprovadas; **1** aprovada com condicionantes; **2** em andamento; **15** aguardam deliberação ou outra decisão (13 + 2).

## 4. Comparação e justificativa

| Ponto | Rodada 6 | Corrigido | Justificativa |
| --- | --- | --- | --- |
| Base da contagem | Grupos A a D, que podiam se sobrepor | Estado principal único | Os grupos misturavam estado e dependência |
| D-PD-22 | Em A e em D | Só "Concluída documentalmente"; validação externa como dependência (Forn, Val) | Estado preservado; dupla contagem eliminada |
| D-PD-20 | Só no grupo E, fora da contagem | "Dependente de outra decisão (não iniciada)", contada | Toda decisão precisa de um estado principal |
| D-PD-23 | Contada como "pendente de deliberação" (grupo C), embora o estado fosse "Dependente de outra decisão" | Contada pelo estado real | Erro de agrupamento da Rodada 6 |
| D-PD-16 e 18 | Grupo D ("dependentes de terceiros") | Estados reais: "Em planejamento autorizado" e "Parcialmente encaminhada"; terceiros como dependência | "Dependente de terceiros" não é estado do Plano Diretor |
| Soma | 6 + 1 + 14 + 3 = 24 classificações, com 22 contada duas vezes e 20 ausente | 24 decisões distintas | Correção pedida pela Lari |

**Nenhum estado foi alterado.** A coluna "Grupo" da matriz da Rodada 6 deixa de ser usada para contagem; o histórico permanece no pacote anterior.
