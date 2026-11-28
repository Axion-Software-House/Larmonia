# Plano Diretor · Roadmap proposto

Data: 16/11/2026. **Proposta de execução, não autorização.** Cada fase depende de autorização expressa da Direção. Segue a alternativa C (frentes coordenadas).

**O que o roadmap não define:** datas, prazos, orçamento, equipe e tecnologias. Os prazos dependem de estimativa fundamentada, e esta só é possível depois das fases 0 e 3.

**Marcos de versionamento.** São propostas de nomenclatura. Nenhuma tag é criada por este Plano. Nenhum nome sugere homologação ou produção antes da decisão correspondente.

## Visão geral

| Fase | Nome | Frente |
| --- | --- | --- |
| 0 | Decisões fundamentais e regularização documental | Direção |
| 1 | Consolidação do protótipo | A |
| 2 | Planejamento institucional das situações sensíveis | A (unidade própria) |
| 3 | Levantamento operacional e definição de arquitetura | B (preparação) |
| 4 | Núcleo operacional | B |
| 5 | Migração funcional e situações sensíveis operacionais | B |
| 6 | Integração Emusys | B |
| 7 | Homologações e implantação controlada | B e Direção |
| 8 | Decisão de produção | Direção |

As fases 1, 2 e 3 podem correr em paralelo depois da fase 0. Isso vale quando as decisões que as alimentam estiverem tomadas.

## Fase 0 · Decisões fundamentais e regularização documental

| Campo | Conteúdo |
| --- | --- |
| Objetivo | Tomar as decisões que destravam as duas frentes e corrigir a documentação |
| Escopo | Errata INC-01 e INC-02; decisões A-0 (P-13, P-03, C-11, D-04, AUD-10, AUD-21, termo "especialista", aplicação de MIL-04, EF-01, EF-02); decisões de dados (retenção, proteção de dados, fonte oficial de pessoas e titularidade); escolha da sequência |
| Entregáveis | Deliberações registradas; documentos da B2 regularizados com versões anteriores preservadas |
| Dependências | Nenhuma técnica; assessoria jurídica para proteção de dados |
| Riscos | Excesso de decisões simultâneas; decisões provisórias tratadas como definitivas |
| Decisões necessárias | `PLANO_DIRETOR_DECISOES_DIRECAO.md`, grupo "Fase 0" |
| Critérios de aceite | Cada decisão com identificador, alternativa escolhida e data; errata aplicada com mapa de correspondência |
| Critérios de interrupção | Decisão que altere competência, regra pedagógica, MIL ou Governança sem processo próprio |
| Marco de versionamento | Pacote documental (sem código), por exemplo `Portal_Larmonia_Decisoes_Fase0_<data>.zip` |
| Relação com a homologação | Define parte dos critérios de homologação institucional |

## Fase 1 · Consolidação do protótipo (Frente A)

| Campo | Conteúdo |
| --- | --- |
| Objetivo | Deixar o protótipo como especificação estável e decidida |
| Escopo | Unidades A-1 (textos e apresentação), A-2 (C-05), A-3 (testes e ferramentas), A-4 (correções localizadas e avaliação manual de acessibilidade) |
| Entregáveis | Telas ajustadas; testes novos; regressão visual; relatório de acessibilidade manual |
| Dependências | Fase 0 (decisões A-0); autorização para alterar testes (A-3) |
| Riscos | Alteração de comportamento aprovado; diferenças visuais fora do previsto |
| Decisões necessárias | As da A-0 já tomadas; aprovação da composição da C-05 |
| Critérios de aceite | Bateria integral sem falha nova; diferenças visuais só V1; P-13 sem V3; C-05 sem V4 (se incorporada) |
| Critérios de interrupção | Necessidade de mudar regra, competência ou teste histórico sem autorização |
| Marco de versionamento | Branch e tags de etapa, como na B2 (por exemplo `etapa-c1-…`); pacote completo |
| Relação com a homologação | Pré-requisito da homologação institucional do protótipo |

## Fase 2 · Planejamento institucional das situações sensíveis (A-S)

| Campo | Conteúdo |
| --- | --- |
| Objetivo | Detalhar a DI-05 até o ponto de permitir modelagem, sem implementar |
| Escopo | Estados e transições; critérios operacionais; textos de "Em acompanhamento institucional" e da comunicação neutra; impedimentos (S2); relação com concessões (S5); independência em relação ao pedido pedagógico |
| Entregáveis | Documento de regras DI-05 detalhadas, para aprovação |
| Dependências | DEC-04 (aprovada); autorização do bloco |
| Riscos | Presumir regras; expor situação por inferência |
| Decisões necessárias | `PLANO_DIRETOR_SITUACOES_SENSIVEIS.md`, seção 5 |
| Critérios de aceite | Regras aprovadas pela Direção; nenhuma categoria de dado criada sem referência |
| Critérios de interrupção | Necessidade de alterar a Governança; uso de dado real |
| Marco de versionamento | Pacote documental |
| Relação com a homologação | Requisito da homologação institucional da plataforma; não do protótipo |

## Fase 3 · Levantamento operacional e definição de arquitetura

| Campo | Conteúdo |
| --- | --- |
| Objetivo | Escolher, com análise documentada, a arquitetura e os serviços da plataforma |
| Escopo | Investigação do Emusys (`PLANO_DIRETOR_INTEGRACAO_EMUSYS.md`); análise comparativa das alternativas técnicas (Frente B, seção 2); levantamento de custos recorrentes com fontes verificáveis; requisitos de proteção de dados; plano de migração e de carga inicial |
| Entregáveis | Documento de arquitetura com alternativas e escolha justificada; orçamento verificado; contrato técnico de integração (se a API permitir); prova de conceito restrita, se autorizada |
| Dependências | Fase 0 (decisões de dados); informação externa do Emusys; recomendado: fase 2 |
| Riscos | Escolha por conveniência; custo recorrente desproporcional; dependência de fornecedor |
| Decisões necessárias | Arquitetura, hospedagem, autenticação e banco (técnicas, com aprovação da Direção); orçamento (financeira) |
| Critérios de aceite | Arquitetura aprovada pela Direção; custos com fonte; todos os requisitos da Governança, seção 16, atendidos no desenho |
| Critérios de interrupção | Contratação não autorizada; informação do Emusys indisponível para decisão (registrar e seguir sem integração) |
| Marco de versionamento | Pacote documental; repositório de prova de conceito separado, se autorizado |
| Relação com a homologação | Define como a homologação de segurança será feita |

## Fase 4 · Núcleo operacional

| Campo | Conteúdo |
| --- | --- |
| Objetivo | Construir identidade, autorização, persistência e auditoria no servidor |
| Escopo | Autenticação; autorização por função, operação e objeto; persistência; trilha imutável; carimbo do servidor; backup e recuperação; ambientes de teste e homologação |
| Entregáveis | Núcleo funcional em ambiente de teste, com dados fictícios; testes negativos obrigatórios |
| Dependências | Fase 3 aprovada; contratação autorizada |
| Riscos | Falhas de autorização; perda de integridade |
| Decisões necessárias | Política de acesso; retenção |
| Critérios de aceite | Testes negativos (Requisitos, seção 3, item 8) aprovados; restauração de backup testada |
| Critérios de interrupção | Regra de autorização que contrarie a Governança; necessidade de dado real |
| Marco de versionamento | Repositório da plataforma; tags de fase |
| Relação com a homologação | Base da homologação de segurança |

## Fase 5 · Migração funcional e situações sensíveis operacionais

| Campo | Conteúdo |
| --- | --- |
| Objetivo | Levar as regras e as telas aprovadas para a plataforma e implementar S1 a S5 |
| Escopo | Regras de domínio; telas com dados do servidor; estados de carregamento, erro e conflito; S1 a S5 conforme a fase 2 |
| Entregáveis | Plataforma funcional em homologação, com dados fictícios |
| Dependências | Fases 1, 2 e 4 |
| Riscos | Divergência de comportamento em relação ao protótipo |
| Decisões necessárias | Nenhuma nova, se as fases anteriores foram concluídas |
| Critérios de aceite | Testes de domínio e critérios do QA do protótipo aprovados contra o servidor; regressão visual em relação ao protótipo |
| Critérios de interrupção | Comportamento aprovado que não possa ser reproduzido |
| Marco de versionamento | Tags de fase |
| Relação com a homologação | Base da homologação institucional da plataforma |

## Fase 6 · Integração Emusys

| Campo | Conteúdo |
| --- | --- |
| Objetivo | Integrar os dados que o Emusys gerencia, conforme o contrato técnico |
| Escopo | Conforme a investigação da fase 3 |
| Entregáveis | Integração testada em ambiente de homologação |
| Dependências | Fases 3 e 4; condições contratuais do Emusys |
| Riscos | Indisponibilidade ou mudança da API; divergência de identificadores |
| Decisões necessárias | Fonte oficial de cada dado; frequência e sentido da sincronização |
| Critérios de aceite | Testes de integração com dados de teste; tratamento de falhas |
| Critérios de interrupção | Condição contratual ou técnica não confirmada |
| Marco de versionamento | Tag de fase |
| Relação com a homologação | Parte da homologação operacional |

## Fase 7 · Homologações e implantação controlada

| Campo | Conteúdo |
| --- | --- |
| Objetivo | Validar a plataforma nos quatro marcos distintos e preparar o uso |
| Escopo | Homologação de segurança; homologação institucional; homologação operacional; treinamento; implantação controlada com grupo restrito, **só com autorização para dados reais** |
| Entregáveis | Pareceres de homologação; material de treinamento; plano de implantação |
| Dependências | Fases 4 a 6 |
| Riscos | Homologação confundida com produção |
| Decisões necessárias | Aceite de cada homologação; autorização de dados reais para grupo restrito |
| Critérios de aceite | `PLANO_DIRETOR_ESTRATEGIA_TESTES.md` |
| Critérios de interrupção | Falha de segurança; exposição de restrito; erro de autoria ou titularidade |
| Marco de versionamento | Tags de homologação, só com aprovação expressa |
| Relação com a homologação | É a homologação |

## Fase 8 · Decisão de produção

| Campo | Conteúdo |
| --- | --- |
| Objetivo | Decidir pela operação da plataforma |
| Escopo | Avaliação dos pareceres; plano de suporte e manutenção |
| Entregáveis | Autorização de produção da Direção |
| Dependências | Fase 7 |
| Riscos | Sustentabilidade não demonstrada |
| Decisões necessárias | Autorização de produção (institucional e financeira) |
| Critérios de aceite | Todos os P2 resolvidos ou aceitos formalmente; homologações aprovadas |
| Critérios de interrupção | Qualquer pendência de segurança aberta |
| Marco de versionamento | Tag de produção, só por decisão expressa |
| Relação com a homologação | Posterior a todas as homologações |
