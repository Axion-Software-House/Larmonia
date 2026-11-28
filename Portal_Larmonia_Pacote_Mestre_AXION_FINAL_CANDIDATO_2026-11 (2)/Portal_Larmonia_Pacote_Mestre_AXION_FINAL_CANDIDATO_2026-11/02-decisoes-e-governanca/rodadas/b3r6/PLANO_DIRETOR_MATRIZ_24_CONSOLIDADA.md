# Plano Diretor · Matriz consolidada das 24 decisões (E4)

Data: 17/11/2026. **Continua a matriz oficial; não a substitui.** Identificadores, nomes e competências: Fase 0. Situações: `PLANO_DIRETOR_MATRIZ_24_POR_DEPENDENCIAS.md` (pacote `5f698ef5…`), preservado. **Três situações mudaram** (D-PD-12, 13 e 14), com justificativa na seção 3.

## 1. Grupos

| Grupo | Critério |
| --- | --- |
| **A · Concluídas** | Aprovadas ou concluídas documentalmente no escopo autorizado. Aprovação institucional não equivale a validação técnica |
| **B · Aprovadas com condicionantes** | Direção definida; faltam complementos |
| **C · Pendentes de deliberação** | A Direção ainda precisa decidir |
| **D · Dependentes de terceiros** | Condicionadas ao Emusys, ao advogado ou a outros agentes |
| **E · Preparatórias da arquitetura** | Precisam estar definidas para iniciar ou concluir a D-PD-20. **Cumulativo** com A a D |

## 2. Matriz

### 2.1 Situação e próxima ação

| Id | Nome | Situação | Grupo | Relacionadas | Dependências | Próxima ação | Responsável |
| --- | --- | --- | --- | --- | --- | --- | --- |
| D-PD-01 | Errata INC-01 e INC-02 | Concluída documentalmente | A | | | Nenhuma (novo pacote completo do Portal depende de autorização própria) | Direção |
| D-PD-02 | Estratégia de continuidade | Aprovada | A | | | Nenhuma | Direção |
| D-PD-03 | Texto do cartão da P-13 (V3) | Pendente de deliberação | C | B1 | | Deliberar no B1 | Direção |
| D-PD-04 | Nomenclaturas da P-03 e termo "especialista" | Pendente de deliberação | C, E | B1 | Parecer da Coordenação | Deliberar no B1 | Direção, ouvida a Coordenação |
| D-PD-05 | Apresentação das versões da C-11 | Pendente de deliberação | C | B1 | | Deliberar no B1 | Direção |
| D-PD-06 | Limites do histórico na D-04 | Pendente de deliberação | C | B1 | | Deliberar no B1 | Direção |
| D-PD-07 | Incorporação visual da Jornada completa da C-05 (V4 herdada) | Pendente de deliberação | C | B1 | | Deliberar no B1 | Direção |
| D-PD-08 | Campo único nas experiências (AUD-10) | Pendente de deliberação | C, E | B1 | Parecer da Coordenação | Deliberar no B1 | Direção |
| D-PD-09 | Edição do Recital fixa em 2026 (AUD-21) | Pendente de deliberação | C, E | B1 | | Deliberar no B1 | Direção |
| D-PD-10 | Autorizar as evoluções futuras EF-01 e EF-02 (nome do núcleo, AUD-11) | Pendente de deliberação | C | B7; MIL-12 | | Depois da V1.0 | Direção |
| D-PD-11 | Testes históricos (`qa_p04_06`, `qa_b2_1`, sementes) | Pendente de deliberação | C | B1 | | Deliberar no B1 | Direção |
| **D-PD-12** | Bloco de planejamento detalhado da DI-05 | **Concluída documentalmente** | A | PDV-01; S1 a S5 | | Nenhuma no planejamento; implementação não autorizada | Direção |
| **D-PD-13** | Estados, critérios, textos neutros, impedimentos (S2) e concessões (S5) | **Aprovada com condicionantes** | B, E | PS-01 a PS-08; RI-S4-01 e 02 | PS-06 C1 e C2 (atos); H3-06; VJ-16 (RI-S4-02) | Atos da C1 e da C2 | Direção |
| **D-PD-14** | Modelo de concessões, segregação e conflito de interesse | **Aprovada (17/11/2026)**; validação técnica pendente | A, E | D14-1 a D14-4; PS-07; B28-CON | Implementação | Nenhuma até a implementação | Direção |
| D-PD-15 | Política de exportações | Pendente de deliberação | C, E | B2; PDV-03 | VJ-13 e VJ-17 recomendáveis | Preparar a deliberação | Direção |
| D-PD-16 | Proteção de dados pessoais | Em planejamento autorizado | D, E | VJ-01 a 05, 12, 13, 16 a 19 | Respostas do advogado | Autorizar o envio do documento ao advogado | Direção, com validação jurídica |
| D-PD-17 | Critérios de homologação | Concluída documentalmente | A | H1 a H5 | | Nenhuma (homologação não autorizada) | Direção |
| D-PD-18 | Fonte oficial de pessoas, matrículas e titularidade | Parcialmente encaminhada | D, E | PDV-02 (condicionada); PDV-10 (aprovada) | Respostas do Emusys; VJ-17, VJ-19 | Autorizar o envio da mensagem ao Emusys | Direção |
| D-PD-19 | Perfil do professor do Núcleo Singular | Pendente de deliberação | C, E | B1 | Parecer da Coordenação | Deliberar no B1 | Direção |
| D-PD-20 | Arquitetura, banco, autenticação e hospedagem | Dependente de outra decisão | E | Todas as do grupo E | Ver `DPD20_MAPA_BLOQUEIOS_E_SEQUENCIA.md` | Cumprir as condições de início | Direção |
| D-PD-21 | Teto de custo recorrente e modelo de contratação | Pendente de deliberação | C, E | B6 | | Deliberar | Direção |
| D-PD-22 | Investigação documental do Emusys | Concluída documentalmente (fontes públicas); validação operacional e contratual pendente | A, D, E | PDV-08, PDV-09; B28-EMU (P2) | Respostas do Emusys | Autorizar o envio da mensagem ao Emusys | Direção |
| D-PD-23 | Representar S1 a S5 no protótipo | Dependente de outra decisão | C | B7; D14-4 | Dependência documental (D-PD-12 e 13) atendida | Deliberar depois da V1.0 | Direção |
| D-PD-24 | Confirmar se a EF-05 está atendida pela B2.7 | Pendente de deliberação | C | B7 | | Depois da V1.0 | Direção |

### 2.2 Bloqueios

**Legenda:** "Início" = bloqueia o início da D-PD-20. "Aprovação" = bloqueia a aprovação definitiva da arquitetura. "Banco" = bloqueia o modelo de dados definitivo. "Paralelo" = pode avançar enquanto outras seguem.

| Id | Início | Aprovação | Banco | Paralelo |
| --- | --- | --- | --- | --- |
| D-PD-01, 02, 12, 17 | Não | Não | Não | Concluídas |
| D-PD-03, 05, 06, 07, 11 | Não | Não | Não | Sim |
| D-PD-04, 08, 09, 19 | Não | Não | **Sim** (modelo lógico) | Sim |
| D-PD-10, 23, 24 | Não | Não | Não | Sim (depois da V1.0) |
| D-PD-13 | Não | **Sim** (C2 define a designação substituta) | Parcial (estrutura da EN-23 pode ser desenhada; a configuração depende dos atos) | Sim |
| D-PD-14 | Não | Não | Não | Concluída |
| D-PD-15 | **Sim, pela condição vigente** (bloco B2 decidido); ver proposta em E5 | **Sim** | **Sim** (registro de exportações) | Sim |
| D-PD-16 | Não | **Sim** (minimização, retenção, responsáveis) | **Sim** (retenção e campos de responsáveis) | Sim |
| D-PD-18 | Não (recomendável) | **Sim** (titularidade e integração) | **Sim** (origem da EN-08) | Sim |
| D-PD-20 | | | | |
| D-PD-21 | **Sim** | **Sim** | Não | Sim |
| D-PD-22 | Não | **Sim** (validação operacional; token só de leitura) | Não | Sim |

Itens fora das 24 que também bloqueiam: **PDV-03** (categoria dos contatos dos responsáveis): início pela condição B2, aprovação e banco. **PDV-02**: aprovação (depende do Emusys). **PDV-06**: configurações indispensáveis no servidor (aprovação).

## 3. Situações alteradas nesta rodada

| Decisão | Antes | Agora | Justificativa |
| --- | --- | --- | --- |
| D-PD-12 | Em planejamento autorizado | **Concluída documentalmente** | O objeto é o planejamento detalhado da DI-05. A especificação (`DPD12_*`) foi produzida e as cinco situações foram deliberadas (S1 a S5, Rodadas 1 a 6). A implementação continua não autorizada; B28-S01 continua P2 |
| D-PD-13 | Dependente de outra decisão | **Aprovada com condicionantes** | PS-01 a PS-08 deliberadas; a última (PS-07) aprovada em 17/11/2026. Restam as condicionantes C1 e C2 da PS-06, que exigem atos da Direção |
| D-PD-14 | Pendente de deliberação | **Aprovada (17/11/2026)** | D14-1 a D14-4 ratificadas pela Direção. Validação técnica só na implementação; B28-CON continua P2 |

**Nenhuma outra situação foi alterada.** A D-PD-23 mantém "Dependente de outra decisão", embora sua dependência documental esteja atendida, porque a deliberação foi reservada ao bloco B7 (depois da V1.0); a mudança fica para a Direção.

## 4. Resumo por grupo

| Grupo | Decisões |
| --- | --- |
| A · Concluídas | 01, 02, 12, 14, 17, 22 (22 com validação pendente) |
| B · Aprovadas com condicionantes | 13 |
| C · Pendentes de deliberação | 03, 04, 05, 06, 07, 08, 09, 10, 11, 15, 19, 21, 23, 24 |
| D · Dependentes de terceiros | 16, 18, 22 (validação) |
| E · Preparatórias da arquitetura | 04, 08, 09, 13, 14, 15, 16, 18, 19, 20, 21, 22 |
