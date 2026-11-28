# Plano Diretor · Frente B · Plataforma operacional

Data: 16/11/2026. Planejamento apenas.

**Limites deste documento:**

- Nenhuma tecnologia, framework, banco de dados, provedor, VPS, serviço de autenticação, arquitetura de integração ou mensageria é escolhido aqui (seção 7).
- Onde a escolha depende de análise posterior, o documento apresenta alternativas e critérios.

**Base de requisitos.** Governança Oficial v1.1, seção 16, e `governanca-oficial-v1.1/REQUISITOS_BACKEND_ATUALIZADOS.md`. Este último já lista conceitos, estados, regras de autorização, grupos de operações, trilha de auditoria, necessidades do Emusys e regras de migração. **Não há schema SQL**, e este Plano não cria um.

**Objetivo.** Transformar o protótipo num sistema confiável, seguro, persistente e operacional, preservando o comportamento funcional aprovado.

## 1. Avaliação dos 24 itens (autorização, seção 7)

| # | Item | O que o protótipo já define | O que falta definir | Decisão de quem |
| --- | --- | --- | --- | --- |
| 1 | Arquitetura de aplicação | Interface em Next.js 16 com exportação estática; domínio em módulos TypeScript separados da interface; porta de armazenamento (`StoragePort`) | Onde roda a lógica que hoje está no navegador; como a interface conversa com o servidor (seção 2) | Técnica, com aprovação da Direção |
| 2 | Backend | Grupos de operações conceituais (Requisitos, seção 4) | Tecnologia; contrato de API | Técnica |
| 3 | Banco de dados | Estrutura do estado (`PortalState`, `models.ts`) e relações (pessoa, Jornada, pedido, orientação, encaminhamento, Singular, versões) | Tipo de banco e modelo físico | Técnica |
| 4 | Modelagem de entidades | Conceitos aprovados (Requisitos, seção 1) e modelos do protótipo | Concessão, designação formal, situação sensível, usuário e função: entidades novas, com estados pendentes (pendência complementar 5) | Institucional (regras) e técnica (modelo) |
| 5 | Persistência | Versões com `previous`; nada se apaga | Persistência no servidor; política de retenção (pendência complementar 6) | Institucional (retenção) e técnica |
| 6 | Autenticação | Nenhuma (S-01 demonstrativa) | Autenticação individual; uma pessoa com várias funções; recuperação de acesso | Técnica; política de acesso pela Direção |
| 7 | Autorização | Regras na interface; regras aprovadas no servidor (Requisitos, seção 3) | Aplicação no servidor por função, operação e objeto | Técnica, conforme regras aprovadas |
| 8 | Permissões por perfil | Professor, Coordenação, Direção, Atendimento, Técnico, Formação (ministrante) | Matriz final de operações; competência transversal da Direção; exclusões fixas | Institucional (já aprovada) e técnica (aplicação) |
| 9 | Titularidade e acesso às Jornadas | `currentTeacher`, `teacherOn`, `responsibility.ts`; testes `qa_titularidade` | Fonte oficial da titularidade (Portal ou Emusys); bloqueio real por Jornada (AUD-07) | Institucional e técnica |
| 10 | Auditoria institucional | D-04 com natureza, origem e competência | Evento de auditoria no servidor; consulta exclusiva da Direção; vedação de rankings (DI-10) | Técnica, conforme DI-10 |
| 11 | Integridade e imutabilidade | Correções como novos registros | Garantia técnica de não alteração; carimbo do servidor (PCD-16) | Técnica |
| 12 | Concorrência | Teste de domínio de concorrência do histórico do pedido | Gravação simultânea por vários perfis; conflito de versão (S-09 demonstrativa) | Técnica |
| 13 | Versionamento | Decisões, Singular, registros de aula e concessões versionados | Versionamento no servidor com autoria real | Técnica |
| 14 | Segurança | Proteção de interface aprovada (cenários 31 e 32) | Sessão, transporte, armazenamento, testes negativos obrigatórios (Requisitos, seção 3, item 8) | Técnica; homologação de segurança |
| 15 | Proteção de dados pessoais | Categorias A a E (DI-08); C3 não substitui definições legais da LGPD | Base legal, finalidades, direitos dos titulares, retenção, responsáveis; dados de crianças e adolescentes (alunos menores) | **Institucional e jurídica**; técnica na aplicação |
| 16 | Backup | Nenhum | Frequência, retenção, local, teste de restauração | Técnica, com aprovação institucional |
| 17 | Recuperação | T-04 demonstrativa | Objetivos de recuperação; procedimento testado | Técnica e institucional |
| 18 | Monitoramento | Nenhum | Disponibilidade, erros, segurança | Técnica |
| 19 | Infraestrutura | Nenhuma (arquivos estáticos) | Hospedagem (seção 2) | Técnica e **financeira** |
| 20 | Integração Emusys | T-01 e T-02 demonstrativas | Ver `PLANO_DIRETOR_INTEGRACAO_EMUSYS.md` | Técnica, com informação externa |
| 21 | Migração de dados | Requisitos, seção 7: dados demonstrativos **não migram** | Carga inicial real (pessoas, Jornadas, titularidade) a partir do Emusys ou de cadastro; regras de domínio migram como regras | Institucional e técnica |
| 22 | Implantação | Nenhuma | Ambientes (teste, homologação, produção); implantação controlada | Técnica |
| 23 | Treinamento | Guia funcional; telas S e F demonstrativas | Material por perfil; acompanhamento inicial | Institucional |
| 24 | Homologação operacional | Critérios de aceite funcionais no QA do protótipo | Homologações distintas (`PLANO_DIRETOR_ESTRATEGIA_TESTES.md`) | Institucional |

## 2. Alternativas técnicas, sem escolha

| Tema | Alternativas | Critérios de escolha |
| --- | --- | --- |
| Forma da aplicação | (a) Interface atual mantida como cliente, com serviço de API separado. (b) Aplicação única com interface e servidor no mesmo projeto, deixando a exportação estática. (c) Serviço de backend gerenciado (autenticação, banco e regras de acesso prontos), com a interface atual | Preservação do código existente; onde ficam as regras de autorização (devem estar no servidor em qualquer caso); capacidade de manutenção pela equipe disponível; dependência de fornecedor |
| Banco de dados | Relacional ou de documentos | Relações fortes entre entidades (pessoa, Jornada, titularidade, pedido, versões) e necessidade de consultas de auditoria; integridade referencial; familiaridade da equipe |
| Autenticação | Implementação própria ou provedor de identidade | Segurança, recuperação de acesso, custo recorrente, dependência de fornecedor, uma pessoa com várias funções |
| Hospedagem | Plataforma gerenciada; servidor virtual (VPS) administrado pela equipe; serviço já contratado pela escola | Custo recorrente; quem administra atualizações, backup e segurança; localização dos dados; suporte |
| Integração Emusys | Consulta sob demanda, sincronização periódica ou recebimento de eventos | **Depende de informação externa** ainda não verificada |

**Recomendação de método.** As escolhas devem ser feitas numa fase própria de definição de arquitetura (`PLANO_DIRETOR_ROADMAP_PROPOSTO.md`, fase 3), com:

- análise comparativa documentada;
- prova de conceito restrita, se a Direção autorizar.

Toda contratação depende de autorização (seção 21).

## 3. Preservação da arquitetura existente (autorização, seção 8)

| Componente | Classificação | Justificativa |
| --- | --- | --- |
| Regras pedagógicas e de governança (DN-03, pertinência, complementos, respostas vinculadas, natureza dos atos, titularidade, referência temporal) | **Reutilizável sem alteração relevante** (como regra) | Estão em módulos de domínio puros (`support.ts`, `orientation.ts`, `forwarding.ts`, `act-nature.ts`, `singular-emission.ts`, `responsibility.ts` e outros), cobertos por 145 testes |
| Modelos de domínio (`models.ts`) | **Reutilizável com adaptação** | Estrutura e relações valem; autor em texto deve virar identificador de usuário (Requisitos, seção 7); identificadores de pessoa são de demonstração |
| Estados e transições | **Reutilizável sem alteração relevante** | Estados de pedido e encaminhamento aprovados (Requisitos, seção 2) |
| Relacionamentos | **Reutilizável com adaptação** | Vínculos por identificador já são a regra (pedido e Singular por `supportId`); falta integridade no banco |
| Identificadores | **Exige revisão técnica** | Pessoas com identificadores de demonstração (`ana-v`); entradas com UUID gerado no navegador; precisam de identificadores estáveis do servidor e, para pessoas e matrículas, possível vínculo com o Emusys |
| Histórico e versionamento | **Reutilizável com adaptação** | Cadeia `previous` e "nada se apaga" valem; imutabilidade e carimbo passam ao servidor |
| Persistência (`session-repository.ts`, `StoragePort`) | **Dependente de infraestrutura** | A porta existe; a implementação muda de sessão do navegador para servidor |
| Identidade pelo endereço (`use-acting-author.ts`, `acting=direcao`) | **Exige revisão técnica** | Precisa ser substituída por sessão autenticada (PCD-07); a regra "Direção atua com sua autoria nas telas C" permanece |
| Componentes e telas (React) | **Reutilizável com adaptação** | Composição Stitch aprovada; precisam receber dados do servidor, estados de carregamento, erro e conflito (S-06 a S-09 já desenhados) |
| Carimbos de data | **Dependente de infraestrutura** | Relógio do navegador passa a ser do servidor (PCD-16) |
| Concessões (`access:<nome>`) | **Exige decisão institucional** | Sem migração; modelo novo (Requisitos, seção 7; DI-07) |
| Situações sensíveis | **Exige decisão institucional** | Detalhamento da DI-05 antes de modelar |
| Dados de catálogo (`data/catalog.ts`, `pedagogy.json`, `singular.ts`) | **Reutilizável com adaptação** | Conteúdos institucionais e pedagógicos; podem virar dados gerenciados; exigem conferência com a MIL (EF-06, EF-08) |
| Testes de domínio (145) | **Reutilizável sem alteração relevante** | Especificação executável das regras |
| Verificações `verify_*` e legadas | **Reutilizável com adaptação** | Algumas verificam a interface estática |
| QA de navegador (78 roteiros, 31 sementes) | **Reutilizável com adaptação** | Hoje semeiam a sessão do navegador; precisarão semear um ambiente de teste do servidor |
| Regressão visual e axe | **Reutilizável sem alteração relevante** | Ferramentas independentes do backend |
| Decisões de governança | **Reutilizável sem alteração relevante** | Normativas; preservadas salvo decisão expressa |

**Conclusão:** nada do que foi aprovado precisa ser descartado. A ausência de backend não justifica reconstruir o Portal (seção 3).

## 4. Requisitos de produção que nascem na Frente B

- Testes negativos de autorização por endereço, API, exportação e busca (Requisitos, seção 3, item 8).
- Registro técnico de leitura das categorias C1, C3 e D (DI-08).
- Vedação do uso da auditoria para rankings ou comparações individuais (DI-10).
- Registro pedagógico distinto do evento técnico (Requisitos, seção 5).
- Exclusões fixas: planejamento privado só do próprio professor; impersonação de professor proibida.
