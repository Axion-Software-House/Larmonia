# D-PD-20 · Etapa 3 · Modelo lógico preliminar (E3)

Data: 17/11/2026. **Proposta lógica: sem SQL, sem banco físico, sem alteração das 38 entidades.** Base: modelo conceitual e lógico preliminares (pacote de continuidade de 16/11/2026), decisões registradas até a Rodada 8, inventário de escritas da Etapa 2.

**Distinções usadas:**

- **Entidade:** as 38 do modelo preliminar, com o mesmo identificador e nome.
- **Atributo proposto:** sugestão técnica para análise (seção 4), não aprovada.
- **Relacionamento condicionado:** depende de decisão pendente (seção 5).
- **Estrutura técnica:** tabela de apoio que não é entidade de negócio (seção 6).

## 1. Regras gerais

| Regra | Proposta |
| --- | --- |
| Identificadores | Internos, gerados pelo servidor, estáveis e nunca reaproveitados. Nenhum nome de pessoa é identificador |
| Identificadores do Emusys | Só como referência externa no vínculo de integração (EN-34), nunca como chave de relacionamento interno |
| Integridade | Referências obrigatórias entre entidades; exclusão física bloqueada para registros institucionais |
| Datas | Do servidor; data de referência operacional como configuração (EN-37) |
| Categoria de proteção | Conteúdo C1, C2 e C3 em estruturas separadas do conteúdo B quando a mesma entidade misturar categorias |

**Políticas de versionamento:**

| Código | Política |
| --- | --- |
| VP-1 | Cada versão é uma nova linha, só por inclusão, com autor, data do servidor e referência à anterior; a vigente é a última válida |
| VP-2 | Evento imutável, só inclusão, sem versões |
| VP-3 | Período de validade (início, fim): mudanças encerram o período anterior e abrem outro, sem sobrescrever |
| VP-4 | Referência sincronizada: última leitura válida mais o histórico das mudanças detectadas |
| VP-5 | Estado atual com histórico de transições (quem, quando, motivo) |
| VP-6 | Configuração versionada, com vigência e autor |

## 2. Entidades

| Id | Entidade | Finalidade | Módulo | Relacionamentos e cardinalidades | Restrições de integridade | Versionamento | Categoria | Dependências institucionais | Dependências externas | Situação no modelo preliminar |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| EN-01 | Pessoa | Identificar a pessoa (aluno, profissional, responsável) por identificador interno | M2 | 1 : N Jornadas (EN-02); 0..1 Profissional (EN-05); 0..1 Usuário (EN-06); 0..N vínculos externos (EN-34) | Identificador interno único e estável; nunca o nome; homônimos coexistem | VP-4 (dados cadastrais de referência) | B | D-PD-16 (minimização) | Correspondência com identificadores do Emusys (perguntas 1 e 2) | Comprovada |
| EN-02 | Jornada Musical | Unidade central: matrícula numa modalidade e núcleo | M2 | N : 1 Pessoa; 1 : N registros pedagógicos; 1 : N titularidades; 0..1 Matrícula de origem (EN-03) | Pertence a uma Pessoa; encerramento sem exclusão | VP-3 (situação com período) + VP-4 (dados de origem) | B | D-PD-04 (nomenclaturas); D-PD-19 | Definição a partir de disciplina, curso e modalidade (pergunta 3) | Comprovada |
| EN-03 | Matrícula | Referência administrativa da Jornada no Emusys | M13 (referência) / M2 | N : 1 Pessoa; 1 : 0..N Jornadas (a definir) | Só referência externa; sem dados financeiros | VP-4 | B | D-PD-18 | Histórico e data de encerramento (perguntas 5 e 6) | Prevista em decisão |
| EN-04 | Responsável legal (referência) | Contato do responsável para Coordenação e Direção | M2 | N : N Pessoa (aluno) (a confirmar) | Sem acesso do professor; finalidade declarada se C3 | VP-4 | C3 proposta (PDV-03) | PDV-03; VJ-17; VJ-18 | Legal ou financeiro (pergunta 4) | Proposta dependente de decisão |
| EN-05 | Profissional | Pessoa com vínculo de trabalho; base do cadastro docente | M2 | 1 : 1 Pessoa; 0..1 Usuário (a confirmar); 1 : N titularidades | Vínculo com período | VP-3 | B | D-PD-18; PDV-05 | Identificador do professor (pergunta 2) | Prevista em decisão |
| EN-06 | Usuário | Conta individual autenticada | M1 | 1 : 1 Pessoa; 1 : N funções (EN-07) | Uma conta por pessoa; nenhuma conta compartilhada; ciclo de vida registrado | VP-5 (situação: ativa, bloqueada, encerrada) | C3 (recuperação) | Ciclo de vida das contas (lacuna LF-01) | Independente do Emusys | Prevista em decisão |
| EN-07 | Atribuição de função | Funções e competências da pessoa | M1 | N : 1 Usuário | Período de vigência; competências da Direção conforme ato da PS-06 C1 | VP-3 | B | PS-06 C1 (ato institucional) | Nenhuma | Prevista em decisão |
| EN-08 | Titularidade | Professor titular por Jornada e período | M2 | N : 1 Jornada; N : 1 Profissional | Um titular por Jornada por período, sem sobreposição; troca definitiva encerra o período anterior | VP-3 (nunca sobrescrever) | B | PDV-02 (direcionamento condicionado) | Histórico do Emusys (perguntas 5 a 7) | Comprovada |
| EN-09 | Substituição | Professor substituto por Jornada, período e aulas; não transfere titularidade | M2 | N : 1 Jornada; N : 1 Profissional; 0..N Ocorrências | Sem sobreposição de substituições da mesma Jornada; período com aulas previstas | VP-3 | B | DI-06 | Professor substituto em aulas (pergunta 7) | Comprovada |
| EN-10 | Ocorrência de aula | Aula na agenda, com participantes | M2 / M3 | 1 : N Jornadas participantes (N : N); 1 : N Registros de aula | Origem a confirmar (Emusys ou Portal) | VP-4 se vier do Emusys; VP-1 se do Portal | B | Nenhuma | Agenda e aulas no Emusys (não confirmada) | Comprovada |
| EN-11 | Registro de aula | Registro pedagógico da aula, com participação por aluno | M3 | N : 1 Ocorrência; N : 1 autor | Só o autor edita; aula realizada; participação de todos | VP-1 | B | PDV-10 (frequência administrativa separada) | Nenhuma | Comprovada |
| EN-12 | Momento Atual | Leitura vigente do momento do aluno | M3 | N versões : 1 Jornada | Versão esperada; vigente = última | VP-1 | B | Nenhuma | Nenhuma | Comprovada |
| EN-13 | Leitura de nivelamento | Mapa por critério, duas dimensões; exceção Não aplicável | M4 | N : 1 Jornada; N : 1 ciclo (EN-27) | Matriz publicada do instrumento; exceção validada | VP-1 | B | MIL (matrizes) | Nenhuma | Comprovada |
| EN-14 | Evolução da criança (MISA) | Observações MISA (IM1 a IM3) | M3 | N : 1 Jornada | Data não futura; só o autor edita | VP-1 | B | Nenhuma | Nenhuma | Comprovada |
| EN-15 | Relatório semestral | Relatório versionado com revisão, aprovação e entrega | M3 | N versões : 1 Jornada; 1 : N registros de entrega | Aprovação congela a versão; entrega só de versão aprovada | VP-1 + VP-5 | B | VJ-18 (envio à família) | Nenhuma | Comprovada |
| EN-16 | Pedido de apoio | Pedido do professor e sua condução | M5 | N : 1 Jornada; 1 : N entradas (EN-17); 0..N encaminhamentos (EN-18) | Estados aprovados; reabertura com motivo | VP-5 | B (entradas internas C1) | DI-04 | Nenhuma | Comprovada |
| EN-17 | Entrada do histórico do pedido | Orientações, respostas, complementos, entradas internas | M5 | N : 1 Pedido; 0..1 resposta a orientação (`inReplyTo`) | Histórico só cresce; conferência de tamanho | VP-2 | B; C1 quando interna | DI-03 | Nenhuma | Comprovada |
| EN-18 | Encaminhamento institucional | Encaminhamento da Direção à Coordenação | M8 | N : 1 Pedido; 1 : N eventos (EN-19); N : 1 versão de decisão | Transições válidas; eventos esperados | VP-5 | B | DI-02 | Nenhuma | Comprovada |
| EN-19 | Evento de encaminhamento | Envio, recebimento, providência, conclusão, devolução | M8 | N : 1 Encaminhamento | Só inclusão | VP-2 | B | DI-02 | Nenhuma | Comprovada |
| EN-20 | Decisão institucional | Decisão versionada com fundamentação restrita e decisão compartilhável | M8 | N versões : 1 Pedido ou Situação (EN-35) | Exclusiva da Direção; fundamentação separada | VP-1 | B (compartilhável) e C2 (fundamentação) | DI-02; DI-08 | Nenhuma | Comprovada |
| EN-21 | Acompanhamento Singular | Plano do Núcleo Singular, versionado | M6 | N versões : 1 Jornada; 0..1 Pedido vinculado | Campos C1 separados dos compartilhados | VP-1 | C1 e B | VJ-03 | Nenhuma | Comprovada |
| EN-22 | Concessão extraordinária | Acesso além da função, Jornada ou período | M8 (dados) / M1 (aplicação) | N : 1 beneficiário (Usuário); N : N Jornadas ou áreas | Seis estados (D14-1); início e término obrigatórios; segregação (D14-2/3) | VP-1 + VP-5 | B (finalidade) e C2 (justificativa) | D-PD-14 (aprovada) | Nenhuma | Prevista em decisão |
| EN-23 | Designação formal | Transferência temporária de competência | M8 (dados) / M1 (aplicação) | N : 1 designado; N : 1 ato | Regra prévia congelada por situação aberta (PS-06 C2) | VP-1 | C2 | PS-06 C1 e C2 (atos pendentes) | Nenhuma | Prevista em decisão |
| EN-24 | Planejamento privado | Planejamento da aula pelo professor | M3 | N versões : 1 Ocorrência; N : 1 autor | Só o autor lê e grava (categoria E) | VP-1 | E | Nenhuma | Nenhuma | Comprovada |
| EN-25 | Indicação de experiência | Indicação, decisão, confirmação e presença | M7 | N : 1 Jornada; N : 0..1 oferta (EN-28) | Vagas; confirmação na própria edição ou oferta | VP-1 + VP-5 | B | Nenhuma | Nenhuma | Comprovada |
| EN-26 | Apresentação no Recital | Apresentação por edição, repertório e realização | M7 | N : 1 Jornada; N : 1 edição | Duração de 1 a 180 segundos; realização única | VP-1 | B | D-PD-09 (edição fixa) | Nenhuma | Comprovada |
| EN-27 | Ciclo pedagógico | Ciclo e tarefas por Jornada elegível | M4 | 1 : N tarefas; tarefa N : 1 Jornada | Sem tarefa duplicada; encerramento com regras | VP-5 | B | Nenhuma | Nenhuma | Comprovada |
| EN-28 | Encontro ou sessão | Oferta com condição de acesso, vagas e presença | M7 | 1 : N indicações; 1 : N disponibilidades de professores | Vagas não inferiores às confirmações | VP-1 + VP-5 | B | D-PD-08 (campo único) | Nenhuma | Comprovada |
| EN-29 | Inconsistência cadastral | Relato de divergência com o Emusys e seu tratamento | M9 | N : 0..1 Jornada; 1 : N ações | Encerramento só após correção e conferência | VP-5 | B | Nenhuma | Divergências da sincronização (EN-34) | Comprovada |
| EN-30 | Aviso, evento e mural | Publicações institucionais e avisos | M10 | N : N públicos | Vigência pela data de referência | VP-1 | A e B | Nenhuma | Nenhuma | Comprovada |
| EN-31 | Leitura de orientação | Registro de que o destinatário leu a orientação | M5 | N : 1 Usuário; N : 1 orientação | Leitura não é confirmação de recebimento | VP-2 | B | Nenhuma | Nenhuma | Comprovada |
| EN-32 | Evento de auditoria | Trilha imutável de atos | Transversal (SV-AUD) | N : 1 objeto (referência); N : 1 Usuário | Só inclusão; sem conteúdo restrito copiado | VP-2 | Restrita (Direção) | DI-10; VJ-05 (retenção); VJ-12 | Nenhuma | Prevista em decisão |
| EN-33 | Registro de leitura de restritos | Leitura de C1, C3 e D | Transversal (SV-AUD) | N : 1 objeto; N : 1 Usuário | Só inclusão; finalidade quando exigida | VP-2 | Restrita | DI-08; VJ-12 | Nenhuma | Prevista em decisão |
| EN-34 | Vínculo de integração | Identificadores externos e situação da sincronização | M13 | N : 1 entidade interna (Pessoa, Matrícula, Profissional) | Identificador externo nunca é chave interna | VP-2 (histórico de sincronizações) | Técnica | D-PD-18; D-PD-22 | Todas as perguntas de identificadores | Proposta dependente de decisão |
| EN-35 | Situação sensível | Registro próprio de situação S1 a S5 e da comunicação institucional | M8 | N : 0..1 Jornada; 1 : N decisões (EN-20); 0..N concessões vinculadas (PS-07) | Categoria pela rota (C1 ordinária; C2 direta e R5); nunca rebaixada; impedidos sem acesso | VP-1 + VP-5 | C1 ou C2 (Q2, R5) | PS-06 C1 e C2; RI-S4-02; VJ-16 | Nenhuma | Prevista em decisão |
| EN-36 | Formação MIL | Ofertas, reflexões, evidências e validações | M11 | A levantar quando autorizado | Categoria D | VP-1 | D | PDV-04 (POS-V1 proposto) | Nenhuma | Comprovada (demonstrativa) |
| EN-37 | Configuração institucional | Data de referência operacional, fuso e regras configuráveis | M12 | Nenhum | Só Direção altera; auditada | VP-6 | A | PDV-06 | Nenhuma | Proposta dependente de decisão |
| EN-38 | Chamado de suporte técnico | Chamado, retorno e confirmação | M12 | N : 1 solicitante | Só o solicitante e o técnico | VP-1 + VP-5 | B | S-11 (POS-V1 proposto) | Nenhuma | Comprovada (demonstrativa) |

## 3. Relações principais

```
Pessoa (EN-01) 1──N Jornada (EN-02) ──N:N── Ocorrência (EN-10) 1──N Registro de aula (EN-11, VP-1)
   │                 ├─ Titularidade (EN-08, VP-3) ── Profissional (EN-05)
   │                 ├─ Substituição (EN-09, VP-3)
   │                 ├─ Momento (EN-12) · Nivelamento (EN-13) · MISA (EN-14) · Relatório (EN-15)
   │                 ├─ Pedido (EN-16) 1──N Entradas (EN-17) ; 1──N Encaminhamentos (EN-18) 1──N Eventos (EN-19)
   │                 ├─ Singular (EN-21) ── 0..1 Pedido
   │                 ├─ Indicações (EN-25) ── Ofertas (EN-28) ; Recital (EN-26)
   │                 └─ Situação sensível (EN-35) 1──N Decisões (EN-20) ── 0..N Concessões vinculadas (EN-22)
   ├─ Usuário (EN-06) 1──N Funções (EN-07) ; N Concessões (EN-22) ; Designações (EN-23) ; Planejamento (EN-24)
   └─ Vínculos de integração (EN-34) ── Matrícula (EN-03) ; Responsável (EN-04)
Auditoria (EN-32) e Leituras restritas (EN-33): referência a qualquer objeto e versão
```

## 4. Atributos propostos para análise (não aprovados)

| Entidade | Atributo proposto | Motivo | Origem |
| --- | --- | --- | --- |
| EN-06 | Preferências de avisos; foto do perfil | ESC-19 e ESC-20 (classe C) | E6 deste pacote |
| EN-11 | Participação pedagógica por aluno, separada da frequência administrativa | PDV-10 | Decisão aprovada |
| EN-16 | Estado de leitura por usuário | ESC-12 e ESC-24 | E6 |
| EN-22 | Vínculo com decisão de S5 | PS-07 | Decisão aprovada |
| EN-23 | Regra prévia, situação congelada | PS-06 C2 | Direcionamento condicionado |
| EN-28 | Disponibilidade do professor por oferta | ESC-15 (não há entidade própria no modelo preliminar) | Inventário |
| EN-30 | Avisos lidos por usuário | ESC-50 | E6 |
| EN-35 | Rota (ordinária, direta, encaminhamento imediato); indicador de comunicação neutra; reclassificação sem rebaixamento; data do acionamento fora do Portal | Q1 a Q4 da S4; R5 | Decisões aprovadas; data do acionamento é proposta |
| Todas as VP-1 | Chave da operação (idempotência) | DV-08 | E4 deste pacote |

## 5. Relacionamentos condicionados

| Relacionamento | Depende de |
| --- | --- |
| Pessoa ↔ identificadores do Emusys (aluno, pessoa, professor) | Perguntas 1 e 2 |
| Jornada ↔ Matrícula (1:1 ou 1:N) | Pergunta 3; D-PD-18 |
| Pessoa (aluno) ↔ Responsável legal | Pergunta 4; PDV-03 |
| Titularidade inicial a partir do Emusys | Perguntas 5 a 7; PDV-02 |
| Ocorrência de aula: origem Emusys ou Portal | Agenda (não confirmada) |
| Atributos de Jornada e experiências | D-PD-04, D-PD-08, D-PD-09, D-PD-19 |
| Profissional ↔ Usuário (0..1 ou 1) | D-PD-18; ciclo de vida das contas (LF-01) |
| Retenção, anonimização e eliminação | VJ-05; D-PD-16 |

## 6. Estruturas técnicas (não são entidades de negócio)

| Estrutura | Para quê | Relação |
| --- | --- | --- |
| Sessões e credenciais | Autenticação (AU-1) ou referência ao provedor (AU-2) | EN-06 |
| Área de preparação da integração | Dados recebidos, já reduzidos ao mínimo, antes da conciliação | EN-34 |
| Execuções de sincronização | Início, fim, páginas, falhas, divergências | EN-34 |
| Chaves de operação | Idempotência | Comandos de escrita |
| Controle de cópias e restaurações | Evidência de RPO e RTO | Operação |

Nenhuma delas cria entidade nova no modelo de negócio. A decisão de mantê-las fora das 38 é técnica e pode ser revista pela Direção.

## 7. Divergência de mapeamento registrada

Os **eventos de atividade** do protótipo (`events`, ESC-60), mostrados na linha do tempo, não têm entidade própria entre as 38.

**Proposta técnica:** derivar a linha do tempo das versões dos registros pedagógicos, sem nova entidade. Se a Direção preferir manter um registro próprio, a alternativa é tratá-lo dentro da EN-30, o que exigiria ajustar a finalidade dessa entidade.
