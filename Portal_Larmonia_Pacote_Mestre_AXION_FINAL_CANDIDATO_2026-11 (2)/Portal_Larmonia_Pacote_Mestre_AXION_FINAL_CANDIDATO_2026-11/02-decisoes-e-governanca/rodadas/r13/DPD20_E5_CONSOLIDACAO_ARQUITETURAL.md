# D-PD-20 · Etapa 5 · Consolidação arquitetural (E1)

Data: 17/11/2026. **A+C é a direção técnica preferencial**, sujeita às dependências abertas. Não é escolha de fornecedor ou produto. O detalhamento continua nos pacotes das Etapas 3 e 4, preservados. Este documento consolida o que vale para a implementação.

## 1. Camadas

| Camada | Responsabilidade | Limite |
| --- | --- | --- |
| **Apresentação** | Telas Stitch aprovadas; navegação; estados locais permitidos (rascunhos, posição, contexto: 6 operações da classe B) | Não autoriza nem guarda registros oficiais. Proibido restaurar o visual anterior |
| **Servidor** | Regras de negócio (portadas de `src/domain`); autenticação com segundo fator para Direção e Coordenação (D5); política de acesso única (nega por padrão; impedimento prevalece); auditoria transversal sem conteúdo restrito; versionamento; versão esperada (inclusive na troca de professor); chave da operação; data do servidor | Toda autorização relevante acontece aqui |
| **Persistência** | Banco relacional; integridade referencial; versões e auditoria só por inclusão; C2 separado; privilégio mínimo; acesso só pelo servidor | Sem banco físico ou SQL antes da autorização de implementação |
| **Integração** | Conector Emusys isolado, só leitura, com limitador, descarte de campos excedentes, área de preparação e conciliação (C-10) | Vínculos definitivos só depois das respostas do fornecedor |

## 2. O que está definido × condicionado

| Elemento | Situação |
| --- | --- |
| Separação Emusys (administrativo) × Portal (pedagógico) | **Definido** (decisões vigentes) |
| Identificadores internos estáveis; IDs do Emusys como referência externa | **Definido** (RQ-18; Etapa 3) |
| Política de acesso (funções, competências, titularidade por período, concessões D14, designações, impedimentos, categorias) | **Definido em regra**. Configuração depende da PS-06 C1 e C2 |
| Auditoria por referência à versão, sem copiar C1, C2 ou C3 | Proposta técnica da Etapa 3, sem objeção; implementação a autorizar |
| Gestão de contas por procedimento administrativo auditado | **Aprovado (D2)** |
| Segundo fator: Direção e Coordenação | **Aprovado (D5)**; mecanismo a escolher |
| Linha do tempo derivada (LT-1 ampliada) | **Aprovado (D3)**; lista depende da Coordenação |
| Marcas de leitura, preferências, recuperação de acesso | **Aprovado (D1)** |
| RPO 1 h, RTO 4 h | **Metas de projeto (RR)**; comprovação por ensaios |
| AU-1 ou AU-2; IN-1 ou IN-2; fornecedores | **Abertos**, a definir com o desenvolvedor antes de contratar ou ativar |
| Vínculos e sincronização com o Emusys | **Condicionados** às respostas |
| Exportações; contatos de responsáveis; retenção | Condicionados (D-PD-15, PDV-03, VJ-05) |

## 3. Requisitos de infraestrutura que permanecem explícitos

Valem qualquer que seja a escolha feita com o desenvolvedor:

| Requisito | Fonte |
| --- | --- |
| Banco acessível só pelo servidor; segredos fora do código e do navegador | RA-10, RA-15 |
| Ambientes separados (desenvolvimento, testes, homologação, produção); nenhum dado real fora da produção | RA-14, RQ-34 |
| Proteção em trânsito e em repouso, inclusive nas cópias | RQ-19 |
| Cópias compatíveis com RPO de 1 h e restauração compatível com RTO de 4 h, comprovadas por ensaio | RR (metas aprovadas) |
| Monitoramento de disponibilidade, erros e segurança, sem dados pessoais nos registros de erro | RQ-23 |
| IP de saída próprio para o conector, se o limite do Emusys for por IP | Pergunta 12 |
| Contas, credenciais e documentação sob titularidade da escola | D-PD-21 (modelo combinado) |
| Fornecedores que guardem dados reais: VJ-07 e VJ-14 documentadas antes da contratação | D-PD-16 |
| Execução de servidor Node e de tarefas agendadas | Arquitetura A+C |

## 4. Referência técnica de esforço (Etapa 4; só horas, sem valor financeiro)

| Fase | Horas de referência |
| --- | --- |
| 0 · Preparação e testes | 179 a 296 |
| 1 · Fundações | 412 a 672 |
| 2 · Pessoas, Jornadas e titularidade | 148 a 237 |
| 3 · Núcleo pedagógico | 551 a 887 |
| 4 · Experiências e governança | 417 a 668 |
| 5 · Integração, ensaios e homologação técnica | 170 a 358 |

Servem para planejamento com o desenvolvedor e **não geram despesa por si**.
