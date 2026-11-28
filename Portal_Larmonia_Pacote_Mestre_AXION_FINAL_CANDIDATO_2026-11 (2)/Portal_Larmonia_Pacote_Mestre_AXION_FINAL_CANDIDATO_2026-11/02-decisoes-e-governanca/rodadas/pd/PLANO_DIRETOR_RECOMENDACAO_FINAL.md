# Plano Diretor · Recomendação final

Data: 16/11/2026. Recomendação para a Direção decidir. **Não é autorização.**

## 1. Qual será a próxima fase

**Fase 0, Decisões fundamentais e regularização documental**, seguida da execução coordenada:

- **fase 1:** consolidação do protótipo;
- **fase 2:** planejamento institucional das situações sensíveis;
- **fase 3:** levantamento operacional e definição de arquitetura.

As três podem correr em paralelo, desde que as decisões que as alimentam estejam tomadas. A sequência adotada é a alternativa C.

## 2. Qual problema ela resolverá

Hoje o Portal tem uma base funcional e institucional consolidada, mas há **decisões em aberto que definem como as entidades da plataforma serão modeladas**:

- detalhes da DI-05;
- concessões;
- exportações;
- proteção de dados;
- fonte oficial de pessoas e titularidade;
- nomenclaturas.

Há também duas inconsistências documentais (INC-01, INC-02).

Construir a plataforma antes dessas decisões significaria modelar sobre hipóteses.

## 3. Por que deverá acontecer antes das demais

**Dependências obrigatórias:**

- decisões institucionais antes da modelagem;
- protótipo estável antes da migração;
- arquitetura aprovada antes da implementação;
- núcleo operacional antes de qualquer uso real.

`PLANO_DIRETOR_MAPA_DEPENDENCIAS.md`, seção 4.

## 4. Quais decisões precisam ser tomadas

**Prioridade imediata** (`PLANO_DIRETOR_DECISOES_DIRECAO.md`):

1. **D-PD-01:** errata INC-01 e INC-02.
2. **D-PD-02:** sequência (recomendada C).
3. **D-PD-03 a D-PD-11:** textos, nomenclaturas, C-05, Recital, aplicação de MIL-04 e EF-01, EF-02, testes históricos.
4. **D-PD-12:** autorização do bloco de planejamento da DI-05, já previsto pela DEC-04 aprovada.
5. **D-PD-16:** proteção de dados, com assessoria jurídica.
6. **D-PD-17:** critérios de homologação institucional definitiva do protótipo.
7. **D-PD-22:** formalização da informação sobre a API do Emusys e autorização da investigação documental, sem dados reais.

## 5. Quais recursos serão necessários

Descritos por competência, sem números nem custos (`PLANO_DIRETOR_SUSTENTABILIDADE.md`):

| Fase | Recursos |
| --- | --- |
| Fase 0 | Tempo da Direção e da Coordenação; assessoria jurídica em proteção de dados |
| Fase 1 | Desenvolvimento de interface; QA (a mesma forma de trabalho da B2) |
| Fase 2 | Direção e Coordenação; registro documental |
| Fase 3 | Análise de requisitos e arquitetura; levantamento de custos com fontes; acesso à documentação do Emusys |
| Fase 4 em diante | A definir na fase 3 (desenvolvimento de backend, segurança, infraestrutura); contratações só com autorização |

## 6. Como será validada

| Fase | Validação |
| --- | --- |
| Fase 0 | Deliberações registradas; errata aplicada com versões preservadas |
| Fase 1 | Bateria integral; regressão visual; avaliação manual de acessibilidade; P-13 sem V3; C-05 sem V4 |
| Fase 2 | Regras da DI-05 aprovadas pela Direção |
| Fase 3 | Arquitetura aprovada; custos com fonte; cobertura dos requisitos da Governança, seção 16 |
| Plataforma | Validação operacional, homologação institucional, homologação de segurança e autorização de produção como **marcos distintos** (`PLANO_DIRETOR_ESTRATEGIA_TESTES.md`) |

## 7. Quais riscos precisam ser controlados

**Prioritários** (`PLANO_DIRETOR_MATRIZ_RISCOS.md`):

- R-14 · uso indevido do protótipo com dados reais;
- R-16 · proteção de dados de crianças e adolescentes;
- R-12 · dependência de pessoas específicas;
- R-09 · custos desproporcionais;
- R-17 · documentação inconsistente.

## 8. Preservação do que foi feito

- **Nada do que foi aprovado precisa ser descartado** (`PLANO_DIRETOR_FRENTE_B_OPERACIONAL.md`, seção 3).
- As regras, os estados, as telas e os testes do protótipo são a especificação da plataforma.
- A ausência de backend não justifica reconstrução.

## 9. Condições permanentes

- O Portal continua **não homologado para produção** e **não autorizado para dados pessoais reais**.
- S1 a S5 não serão implementadas sem autorização específica (DEC-04: planejamento e implementação próprios).
- Nenhuma tecnologia, fornecedor ou contratação é escolhido neste Plano.

**Nenhuma implementação ou etapa nova foi iniciada.**
