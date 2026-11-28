# Plano Diretor · Alternativas de sequência

Data: 16/11/2026.

**Regras desta análise:**

- A complexidade é relativa (baixa, média, alta), sem estimativa de prazo ou custo.
- As necessidades de equipe são descritas por competência, não por número de pessoas.

## Alternativa A · Consolidação visual primeiro

**Proposta.** Concluir toda a Frente A (A-0 a A-4 e a unidade de planejamento S1 a S5). Só depois iniciar a definição de arquitetura e o backend.

| Aspecto | Avaliação |
| --- | --- |
| Vantagens | Protótipo estável e decidido antes de virar especificação; nenhuma tecnologia escolhida cedo demais; baixo risco técnico imediato; resultados visíveis para a Direção |
| Desvantagens | Adia o caminho para o uso real; prolonga a fase sem dados reais; decisões de dados (retenção, LGPD, fonte oficial) podem ficar para depois sem necessidade |
| Riscos | Ajustes de interface sem a perspectiva da plataforma podem ter de ser refeitos; tentação de usar o protótipo "como está" |
| Dependências | Só decisões institucionais e autorizações de alteração |
| Impactos institucionais | Clareza de comunicação (P-13, P-03); nomenclaturas resolvidas |
| Impactos pedagógicos | Melhoria de leitura de orientações e do Singular; nenhuma mudança de regra |
| Complexidade relativa | Baixa a média |
| Necessidades de equipe | Desenvolvimento de interface; QA; decisões da Direção e da Coordenação |
| Condições de aprovação | Decisões A-0 tomadas; regressão visual sem diferenças fora do previsto |

## Alternativa B · Arquitetura operacional primeiro

**Proposta.** Definir a arquitetura técnica e os requisitos de segurança e iniciar o núcleo operacional. O protótipo fica congelado como referência. A Frente A vem depois, já na plataforma.

| Aspecto | Avaliação |
| --- | --- |
| Vantagens | Ataca primeiro o que impede o uso real (segurança, identidade, persistência); antecipa custos reais e dependências externas |
| Desvantagens | Modela entidades antes das decisões (S1 a S5, concessões, nomenclaturas), o que gera retrabalho; leva para a plataforma as pendências de leitura (P-13 V3) |
| Riscos | Escolha técnica prematura; dependência de fornecedor antes da análise; custo recorrente assumido cedo; perda de foco pedagógico |
| Dependências | Contratação autorizada; informação do Emusys; assessoria em proteção de dados |
| Impactos institucionais | Maior exigência de decisão financeira cedo; menor visibilidade de resultados para a equipe pedagógica |
| Impactos pedagógicos | Nenhum imediato; risco de regras pedagógicas reimplementadas sem a especificação estabilizada |
| Complexidade relativa | Alta |
| Necessidades de equipe | Arquitetura de software, backend, segurança, infraestrutura, proteção de dados |
| Condições de aprovação | Orçamento verificado; arquitetura documentada; testes de domínio passando contra o servidor |

## Alternativa C · Execução por frentes coordenadas

**Proposta.** Começar pelas **decisões** que destravam as duas frentes. Depois, em paralelo:

- **Frente A**, que consolida o protótipo e conclui o planejamento de S1 a S5;
- **preparação da Frente B**, que levanta requisitos de dados e de proteção, investiga o Emusys e define a arquitetura com análise comparativa.

A implementação do núcleo operacional só começa com:

1. a especificação estabilizada;
2. a arquitetura aprovada;
3. a contratação autorizada.

| Aspecto | Avaliação |
| --- | --- |
| Vantagens | Respeita as dependências reais: decisões antes da modelagem, protótipo estável antes da migração; aproveita o tempo das decisões para o levantamento técnico; não escolhe tecnologia sem análise; preserva o trabalho concluído |
| Desvantagens | Exige coordenação entre as frentes e disciplina de escopo; mais pontos de decisão para a Direção |
| Riscos | Paralelismo mal coordenado (a Frente B fixar modelo antes das decisões); sobrecarga de decisões sobre a Direção |
| Dependências | Ver `PLANO_DIRETOR_MAPA_DEPENDENCIAS.md`; as obrigatórias são respeitadas por desenho |
| Impactos institucionais | Decisões tomadas na ordem certa; clareza sobre o que impede a produção |
| Impactos pedagógicos | Protótipo como especificação pedagógica estável; S1 a S5 tratadas como unidade institucional própria |
| Complexidade relativa | Média (coordenação) |
| Necessidades de equipe | Interface e QA (Frente A); análise de requisitos e arquitetura (preparação da B); Direção, Coordenação e assessoria jurídica para as decisões |
| Condições de aprovação | Cada fase com critérios próprios (`PLANO_DIRETOR_ROADMAP_PROPOSTO.md`) |

## Comparação

| Critério | A | B | C |
| --- | --- | --- | --- |
| Coerência institucional | Alta | Média | **Alta** |
| Segurança (caminho até o uso seguro) | Adiada | Antecipada, com risco de retrabalho | **Planejada antes da implementação** |
| Sustentabilidade | Média | Baixa a média (custos assumidos cedo) | **Alta** (escolha informada) |
| Preservação do trabalho concluído | Alta | Média | **Alta** |
| Clareza para a Direção | Alta | Média | Alta, com mais pontos de decisão |
| Viabilidade de execução | Alta | Depende de orçamento e equipe | **Alta**, por etapas |
| Velocidade até o uso real | Baixa | Aparentemente alta | Média |

## Recomendação

**Alternativa C, execução por frentes coordenadas.** Ela oferece a melhor combinação entre coerência institucional, segurança, sustentabilidade, preservação do trabalho e viabilidade:

- **Decisões antes da modelagem.** Coloca as decisões institucionais antes da modelagem técnica, que é a dependência obrigatória mais forte.
- **Escolhas técnicas informadas.** Evita escolhas técnicas e custos recorrentes sem análise.
- **Protótipo como especificação.** Mantém o protótipo como especificação estável.
- **S1 a S5 com o cuidado devido.** Dá às situações sensíveis o tratamento próprio que a DEC-04 determina.

**Não foi escolhida por ser a mais rápida.** A alternativa B parece mais rápida, mas antecipa riscos de retrabalho e de custo.
