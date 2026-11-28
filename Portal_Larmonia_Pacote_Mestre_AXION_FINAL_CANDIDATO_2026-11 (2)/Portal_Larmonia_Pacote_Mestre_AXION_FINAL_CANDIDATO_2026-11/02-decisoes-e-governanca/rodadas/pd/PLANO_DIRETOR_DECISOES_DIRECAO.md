# Plano Diretor · Matriz de decisões da Direção

Data: 16/11/2026.

**Tipos de decisão:** Institucional (I) · Pedagógica (P) · Técnica (T) · Financeira (F) · Visual (V). Decisões técnicas que afetam custo, dados ou dependência de fornecedor exigem aprovação da Direção. Nenhuma decisão da Direção foi atribuída à equipe técnica.

**Momento sugerido:** fase do roadmap (`PLANO_DIRETOR_ROADMAP_PROPOSTO.md`), sem datas.

## 1. Inconsistência documental registrada (deliberação de 16/11/2026)

| Id | Assunto | Tipo | Contexto | Alternativas | Recomendação | Impacto | Dependências | Momento | Consequência de adiar |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D-PD-01 | Errata INC-01 (DEC-04 descrita como pendente) e INC-02 (AUD-11 e AUD-12 descritas como pendentes) | I | **Situação institucional aprovada:** DEC-04 oficialmente aprovada em 12/11/2026 e confirmada em 16/11/2026; AUD-12 resolvida por MIL-04 e MIL-02; AUD-11 registrada como EF-01 e EF-02. **Classificação documental incorreta** nos documentos de encerramento da B2. Identificadores, prioridades e contagens não são afetados. Origem e redações em `PLANO_DIRETOR_ERRATA_PROPOSTA.md` | (a) Revisão documental posterior com versões preservadas e mapa de correspondência; (b) só anotar a errata no Plano Diretor; (c) manter | **(a)** | Coerência entre documentos oficiais e decisões | Nenhuma | Fase 0 | Risco de aplicar decisão errada em etapas futuras (R-17) |

## 2. Fase 0 · Decisões fundamentais

| Id | Assunto | Tipo | Contexto | Alternativas | Recomendação | Impacto | Dependências | Momento | Consequência de adiar |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D-PD-02 | Sequência do próximo ciclo | I | Três alternativas analisadas | A, B, C | **C** (frentes coordenadas) | Define todo o roadmap | Nenhuma | Fase 0 | Nenhuma fase pode ser autorizada com clareza |
| D-PD-03 | Texto do cartão da P-13 (V3) | V | Etiqueta da orientação ao lado da última movimentação | A manter; B "Última movimentação:"; C etiqueta neutra; D etiqueta pelo último registro | **B** | Elimina risco de confusão de autoria | Nenhuma | Fase 0 | P2 continua aberto; risco R-03 |
| D-PD-04 | Nomenclaturas da P-03 e termo "especialista" | P | Rótulos divergentes da C-11 e da MIL | Propostas "Histórico do acompanhamento" e "Intensidade do suporte e professor do Núcleo Singular"; ou manter | Adotar as propostas | Coerência com a MIL (§10.3) e a Governança, seção 14 | Nenhuma | Fase 0 | Termo fora da MIL migra para a plataforma |
| D-PD-05 | Apresentação das versões da C-11 | V | Página longa com muitas versões | A manter; B recolher anteriores; C só diferenças; D filtro | **B**, depois C | Leitura mais rápida, sem perda de rastreabilidade | Nenhuma | Fase 0 | Leitura lenta; nenhum risco de regra |
| D-PD-06 | Limites do histórico na D-04 | I/V | D-04 sem Singular e C-03 | A nota; B ligação para a C-11; C eventos na D-04; D só no backend | **A agora, B depois; C no backend** | Clareza de auditoria | B28-TRI para a solução final | Fase 0 | Direção sem indicação clara dos limites |
| D-PD-07 | Incorporação visual da Jornada completa da C-05 (V4 herdada) | V | Composição anterior ao Stitch; não há tela Stitch específica da Jornada completa | Incorporar com composição de referência aprovada; manter como está | Incorporar na Frente A, com composição aprovada antes | Consistência visual | Referência visual | Fase 0 (decisão) e fase 1 | V4 permanece |
| D-PD-08 | Campo único nas experiências (AUD-10) | P | Pendente desde a Governança, seção 18, item 8 | A definir pela Coordenação e pela Direção | Decidir antes da modelagem | Modelo de experiências | Nenhuma | Fase 0 | Modelagem provisória |
| D-PD-09 | Edição do Recital fixa em 2026 (AUD-21) | I | Impede uso fora de 2026 | Edição configurável; regra por calendário | Definir a regra institucional da edição | Uso operacional | Nenhuma | Fase 0 | P2 continua; incoerência em 2027 |
| D-PD-10 | Aplicar no Portal as decisões já tomadas (MIL-04; EF-01, EF-02) | P | Decididas, mas "sem autorização de desenvolvimento" | Autorizar na Frente A; adiar para a plataforma | Autorizar na Frente A | Nomenclatura oficial no protótipo e na especificação | D-PD-01 | Fase 0 | Divergência terminológica entra na plataforma |
| D-PD-11 | Testes históricos (`qa_p04_06`, `qa_b2_1`, sementes) | T | Correção mínima de uma linha; congelamento documentado; datas fixas | Autorizar; manter | Autorizar a correção mínima e o congelamento | Bateria sem falha conhecida | Nenhuma | Fase 0 | Falha histórica permanece em toda bateria |
| D-PD-16 | Proteção de dados pessoais | I (jurídica) | Alunos menores; categorias A a E; C3 não substitui a LGPD | Assessoria jurídica antes da arquitetura; depois | **Antes da arquitetura** | Define retenção, base legal, finalidades | Assessoria | Fase 0 | Arquitetura sem requisitos legais (R-16) |
| D-PD-17 | Critérios de homologação institucional definitiva do protótipo | I | Parecer B aceito; homologação definitiva pendente | Homologar após a Frente A; homologar só a plataforma | Definir os critérios (sugestão: Frente A concluída, sem V3 nem V4, sem P2 de protótipo) | Encerramento formal do protótipo | Fase 1 | Fase 0 | Protótipo sem marco de aceite definitivo |
| D-PD-18 | Fonte oficial de pessoas, matrículas e titularidade | I/T | Portal ou Emusys | Emusys como origem; Portal como origem; misto | Decidir após a investigação E-01 a E-10 | Modelagem e integração | D-PD-22 | Fase 0 (princípio) e fase 3 (detalhe) | Risco R-04 e R-11 |
| D-PD-22 | Formalizar a informação sobre a API do Emusys e autorizar a investigação documental | I/T | API declarada ativa (out/2026), não documentada no pacote | Autorizar investigação sem dados reais; adiar | Autorizar | Viabiliza a fase 3 | Nenhuma | Fase 0 | Integração sem base (R-08) |

## 3. Situações sensíveis (unidade própria)

| Id | Assunto | Tipo | Contexto | Alternativas | Recomendação | Impacto | Dependências | Momento | Consequência de adiar |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D-PD-12 | Autorizar o bloco de planejamento detalhado da DI-05 | I | DEC-04 aprovada; pré-condições atendidas | Autorizar agora (fase 2); depois da arquitetura | **Autorizar na fase 2, antes da arquitetura** | Permite modelar S1 a S5 | DEC-04 | Fase 2 | Arquitetura sem a entidade situação sensível |
| D-PD-13 | Estados, critérios, textos neutros, impedimentos (S2) e relação com concessões (S5) | I | Pendências complementares 2, 3 e 5 | A definir no bloco | Definir no bloco autorizado | Regras da DI-05 | D-PD-12 | Fase 2 | Idem |
| D-PD-23 | Representar S1 a S5 no protótipo antes da plataforma | I | Validação de fluxo e linguagem, sem proteção real | Representar com dados fictícios; só na plataforma | Decidir no fim da fase 2 | Validação antecipada | D-PD-13 | Fase 2 | Validação só na plataforma |

## 4. Modelos institucionais e políticas

| Id | Assunto | Tipo | Contexto | Alternativas | Recomendação | Impacto | Dependências | Momento | Consequência de adiar |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D-PD-14 | Modelo de concessões; segregação solicitante e aprovador; conflito de interesse | I | DI-07; PCD-08; pendências complementares 2 e 3 | Representar no protótipo; definir só para a plataforma | Definir regras antes da arquitetura; representação opcional | Entidade concessão | Nenhuma | Fases 0 a 3 | P2 aberto; modelagem provisória |
| D-PD-15 | Política de exportações | I | PCD-09; pendência complementar 4 | A definir | Definir antes da arquitetura | Segurança e auditoria | D-PD-16 | Fases 0 a 3 | P2 aberto |
| D-PD-19 | Perfil do professor do Núcleo Singular | I | Hoje campo do plano | Perfil próprio; campo | Decidir antes da modelagem | Usuários e permissões | D-PD-04 | Fase 3 | Modelagem provisória |
| D-PD-24 | Confirmar se a EF-05 está atendida pela B2.7 | P | Origem "Direção · participação plena" nas versões do Singular | Confirmar; manter pendente | Confirmar com base na B2.7 | Fecha uma evolução futura | Nenhuma | Fase 0 | Evolução aberta sem necessidade |

## 5. Técnicas e financeiras

| Id | Assunto | Tipo | Contexto | Alternativas | Recomendação | Impacto | Dependências | Momento | Consequência de adiar |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D-PD-20 | Arquitetura, banco, autenticação e hospedagem | T (aprovação da Direção) | Alternativas sem escolha (Frente B, seção 2) | Ver Frente B | Escolher na fase 3, com análise comparativa e, se autorizada, prova de conceito | Toda a plataforma | D-PD-12 a D-PD-18, D-PD-21 | Fase 3 | Fase 4 não pode começar |
| D-PD-21 | Teto de custo recorrente e modelo de contratação | F | Sem orçamento verificado | A definir | Definir antes da escolha de arquitetura | Sustentabilidade (R-09) | Levantamento da fase 3 | Fase 3 | Escolha técnica sem limite financeiro |
