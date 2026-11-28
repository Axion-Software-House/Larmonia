# ESCOLA DE MÚSICA LARMONIA
# Governança Integrada do Portal Larmonia · Versão oficial 1.1

| Item | Valor |
| --- | --- |
| Versão | 1.1 (oficial) |
| Data | 11 de novembro de 2026 |
| Autoridade deliberativa | Direção da Escola de Música Larmonia |
| Fonte normativa | `fonte-normativa/GOVERNANCA_INTEGRADA_PORTAL_LARMONIA_BASE_APROVADA_PARA_V1_1.md` (preservada sem alteração) |
| Base técnica | Commit `e099e59`, tag `stitch-d04-2026-11-10` (código congelado) |
| Implementação | Pendente |

**A música é o meio. O desenvolvimento humano é o propósito.**

## Como ler este documento

Cada regra traz quatro informações distintas:

| Marca | Significado |
| --- | --- |
| **APROVADO PELA DIREÇÃO** | Deliberação expressa da Direção, transcrita da fonte normativa. É a regra vigente para o desenvolvimento |
| **EXISTENTE NO PROTÓTIPO** | O que o código do commit `e099e59` já faz, conferido no código e na Auditoria Integrada P + C + D |
| **IMPLEMENTAÇÃO PENDENTE** | O que falta no protótipo para representar a regra; não depende de servidor |
| **DEPENDENTE DE BACKEND** | O que só pode existir com autenticação, autorização no servidor, banco de dados ou trilha imutável |

**Uma regra aprovada não está implementada só por ter sido aprovada.** Onde o protótipo diverge da regra, a divergência está indicada e o tratamento está no `PLANO_ADEQUACAO_FUNCIONAL.md`.

**Precedência.**

1. A hierarquia institucional oficial (seção 1).
2. As deliberações deste documento.
3. As propostas técnicas anteriores (Etapa 1 da Governança e Revisão DI-01/DI-08), que valem só como histórico.

Onde houver divergência, prevalece este documento.

---

## 1. Hierarquia institucional

1. Promessa, Missão, Visão e Valores · Larmonia 2026.
2. Posicionamento da Marca Larmonia 2026.
3. Fundamentos da Experiência Larmonia.
4. Metodologia Integrada Larmonia (MIL).
5. Guia de Narrativa, Mensagens-chave e Prova de Valor.
6. Diretrizes de Tom de Voz.
7. Documentação da Lari.

Os originais disponíveis estão em `institucional/`; as ausências estão em `MANIFESTO_DOCUMENTOS_AUSENTES.md`.

## 2. Finalidade

**APROVADO PELA DIREÇÃO.** O Portal Larmonia é um ambiente institucional destinado ao acompanhamento, à organização e à preservação das Jornadas Musicais dos alunos. Promove:

- a continuidade pedagógica;
- a responsabilidade institucional;
- a comunicação entre os profissionais;
- a integridade dos registros.

A tecnologia representa as competências e os processos definidos pela Larmonia, respeitando sua identidade e a MIL.

## 3. Princípios gerais (APROVADO PELA DIREÇÃO)

| Nº | Princípio | Situação no protótipo |
| --- | --- | --- |
| I | Centralidade da Jornada Musical: identidade, vínculos, responsáveis, histórico, registros e decisões preservados | **EXISTENTE:** a Jornada é a unidade; titularidade única; `personKey` sem fusão por nome |
| II | Clareza de competências do Professor, da Coordenação e da Direção | **PARCIAL:** perfis separados por área; natureza e competência dos atos ainda não registradas |
| III | Competência transversal da Direção, incluindo as funcionalidades da Coordenação | **EXISTENTE (demonstrativo):** "Acessar Coordenação" com `acting=direcao` em todas as telas C |
| IV | Autoria e responsabilidade: quem realizou e em qual competência | **PARCIAL:** autor demonstrativo gravado; competência não registrada; AUD-22 aberto em três pontos |
| V | Continuidade institucional: decisões com encaminhamentos e responsáveis | **PENDENTE:** não há encaminhamento institucional |
| VI | Proteção de informações conforme competência e natureza | **PARCIAL:** só na interface; **DEPENDENTE DE BACKEND** |
| VII | Histórico preservado, sem reescrita de autoria | **EXISTENTE:** versões com `previous`; registros antigos não reescritos |
| VIII | Coerência pedagógica com a MIL | **EXISTENTE** nas regras de domínio (nivelamento, MISA, Base Musical, Singular) |
| IX | Rastreabilidade responsável, sem comparação ou fiscalização descontextualizada | **EXISTENTE:** sem rankings nem indicadores individuais; trilha real **DEPENDENTE DE BACKEND** |

---

## 4. DI-01 · Competências da Direção

**APROVADO PELA DIREÇÃO**

- A Direção possui acesso livre e permanente às funcionalidades institucionais da Coordenação. Sua participação nessas áreas é habitual e integra a organização da escola.
- A Direção pode consultar, acompanhar, orientar, registrar, conduzir pedidos, realizar decisões pedagógicas, aprovar, executar e supervisionar os processos de sua competência.
- A atuação ordinária **não exige** autorização, mediação ou justificativa excepcional.
- **Identificação das ações (backend definitivo):** pessoa autora, função institucional, natureza da operação, competência exercida, data e hora, objeto afetado e vínculo com decisão ou encaminhamento, quando aplicável.
- **Naturezas de referência:** decisão institucional; acompanhamento pedagógico; execução operacional; consulta; supervisão.
- **Restrições preservadas:**
  - a Direção não assume a identidade de professores;
  - a Direção não acessa os planejamentos privados dos professores;
  - a Coordenação não tem acesso recíproco às competências exclusivas da Direção.
- **Substituição formal:** a atuação transversal ordinária não se confunde com a transferência temporária de responsabilidade por designação formal. A designação **não** é exigida para a participação cotidiana da Direção na Coordenação.

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | "Acessar Coordenação" a partir de D-01 a D-04; as 14 telas C com `acting=direcao`; "Voltar à Direção"; autoria "Priscilla · Direção (demonstração)" nas ações da Direção na C-03, C-06, C-12, C-14 e demais (Auditoria, cenários C3, C12, C13); Direção sem entrada no perfil Professor; a Coordenação não tem link para a área D |
| IMPLEMENTAÇÃO PENDENTE | Exibição da natureza e da competência exercida em cada ato; vínculo do ato da C-03 com a decisão institucional vigente (PCD-03); representação da designação formal |
| DEPENDENTE DE BACKEND | Pessoa autora autenticada; função e competência registradas pelo servidor; data do servidor; identidade não derivada do endereço (`acting` e `/direcao/` hoje definem a autoria, PCD-07) |

## 5. DI-02 · Encaminhamentos institucionais

**APROVADO PELA DIREÇÃO**

- Toda decisão institucional registrada na D-02 que exigir providências da Coordenação gera **encaminhamento institucional**.
- O encaminhamento contém: pedido ou situação; Jornada relacionada; decisão compartilhável; responsável pela continuidade; prazo ou próxima revisão; situação; autoria; providências registradas.
- A fundamentação interna da Direção permanece restrita.
- A Coordenação registra as providências; a Direção acompanha a continuidade.
- **Confirmação de recebimento:**
  - encaminhamentos que atribuírem providências permitem confirmação explícita, com registro de quem confirmou e quando;
  - estados de referência: Enviado, Recebido, Em andamento, Concluído, Devolvido à Direção;
  - a simples abertura da tela não equivale à confirmação;
  - informações comuns não exigem esse procedimento.

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | A D-02 registra a decisão versionada com os campos "Responsável pela continuidade", "Próxima revisão" e "Encaminhamento"; a fundamentação fica restrita à D-02 e ao detalhe da D-04 |
| Divergência | A decisão, o responsável e o prazo **não chegam à Coordenação** (PCD-02): C-01, C-02, C-03 e C-05 ficam idênticas após a decisão |
| IMPLEMENTAÇÃO PENDENTE | Objeto "encaminhamento institucional"; bloco na C-03; item na C-01; marca na C-02; confirmação de recebimento; estados; providências; acompanhamento na D-02 |
| DEPENDENTE DE BACKEND | Identificação de quem confirmou; data do servidor; evento de auditoria da confirmação |

## 6. DI-03 · Comunicação direta com professores

**APROVADO PELA DIREÇÃO**

- A Direção pode orientar diretamente os professores pelas funcionalidades da Coordenação, **sem autorização ou mediação prévia da Coordenação**.
- As orientações chegam ao professor com a identificação **"Orientação da Direção"**. As orientações da Coordenação mantêm sua própria origem.
- Preservar: autoria individual, origem institucional, data, histórico, situação do pedido, responsável pelo próximo passo e destinatário da resposta.
- As decisões de acompanhamento pedagógico da C-03 são distintas das decisões institucionais da D-02.
- **Detalhamento pendente:** tratamento de orientações simultâneas com destinatários ou finalidades distintas, **sem presumir uma única orientação global** para todo o pedido.

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | A Direção orienta pela C-03 (com autoria da Direção) e pela "Orientação compartilhável" da D-02; a orientação chega à P-12 e à P-06; a autoria individual aparece |
| Divergência | A P-12 apresenta a orientação da Direção sob o título "Orientação vigente da Coordenação", com situação, próximo passo e botão ("Responder à Coordenação") derivados só da Coordenação (PCD-01) |
| IMPLEMENTAÇÃO PENDENTE | Rótulo "Orientação da Direção"; situação, próximo passo e destinatário da resposta coerentes com a orientação; distinção visual entre decisão pedagógica (C-03) e institucional (D-02) |
| Nota | A proposta anterior de "uma orientação vigente por pedido" **não foi aprovada** e não deve ser implementada sem o detalhamento pendente |

## 7. DI-04 · Pedidos encerrados

**APROVADO PELA DIREÇÃO.** Três procedimentos admitidos:

| Procedimento | Regra aprovada |
| --- | --- |
| A. Decisão histórica | A Direção registra decisão institucional sem reabrir o pedido nem gerar tarefa |
| B. Reabertura | **A Direção ou a Coordenação** reabre o pedido quando há necessidade de continuidade do mesmo assunto, preservando motivo, autoria, data e histórico |
| C. Novo encaminhamento | Nova necessidade relacionada gera encaminhamento vinculado ao pedido anterior, que permanece encerrado |

**Regra obrigatória:** nenhum pedido encerrado recebe orientação que exija resposta do professor sem fluxo ativo para essa resposta.

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | Decisão histórica: a D-02 permite decisão com "Somente equipe autorizada" em pedido encerrado, sem alterar o pedido. Reabertura: a C-03 tem a ação "Reabrir pedido" (Coordenação e Direção pela navegação transversal); o texto do registro é obrigatório (`decide()` recusa registro vazio), com autoria, data e histórico preservados |
| Divergência | A D-02 aceita orientação compartilhável em pedido encerrado, exibida na P-12 sem caminho de resposta (PCD-05), contrariando a regra obrigatória |
| IMPLEMENTAÇÃO PENDENTE | Bloquear ou converter orientação em pedido encerrado; procedimento C (novo encaminhamento vinculado); campo de motivo identificado como tal na reabertura |

## 8. DI-05 · Situações sensíveis

**APROVADO PELA DIREÇÃO**

- A classificação considera a situação e a competência necessária. Critérios:
  - **S1 · Decisão institucional:** decisão além da competência habitual da Coordenação.
  - **S2 · Conflito de competência ou interesse.**
  - **S3 · Risco à continuidade da Jornada:** impasse que a Coordenação não resolve.
  - **S4 · Tratamento institucional restrito:** ética, conduta, relações institucionais.
  - **S5 · Excepcionalidade:** autorização institucional extraordinária.
- Urgência operacional não é automaticamente sensibilidade institucional.
- A classificação é atribuída **à situação, nunca à pessoa**.
- Papéis:
  - o Professor sinaliza;
  - a Coordenação avalia e encaminha;
  - **a Direção pode identificar e abrir diretamente** situações sensíveis;
  - a Direção responde pela decisão e pelo encerramento institucional.
- **Visibilidade ao professor:**
  - pedido encaminhado à Direção aparece como **"Em acompanhamento institucional"**;
  - não se expõem automaticamente fundamentações, critérios restritos, justificativas nem discussões institucionais;
  - quando a própria indicação puder revelar uma situação especialmente restrita, usa-se comunicação neutra de acompanhamento;
  - as orientações ao professor preservam origem e autoria.

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | A D-02 usa o recorte de leitura "Atenção institucional" (prioridade Urgente ou Alta da Coordenação, ou prazo vencido) e mostra todos os pedidos em "Todos os pedidos". O recorte é declarado na tela como leitura, não classificação |
| Divergência | O recorte atual é por urgência operacional, não pelos critérios S1 a S5 |
| IMPLEMENTAÇÃO PENDENTE | Sinalização pelo professor; avaliação e encaminhamento formal pela Coordenação; abertura direta pela Direção; registro do critério; "Em acompanhamento institucional" e comunicação neutra na P-06 e na P-12; encerramento institucional |
| DEPENDENTE DE BACKEND | Restrição real dos critérios e discussões institucionais |

## 9. DI-06 · Substituições e acessos extraordinários

**APROVADO PELA DIREÇÃO**

- Substituições comuns e trocas definitivas habituais são conduzidas pela Coordenação, sem autorização extraordinária da Direção. A Direção mantém competência transversal para realizá-las.
- Acesso além da função, da Jornada ou do período autorizado exige **concessão extraordinária aprovada pela Direção**. A solicitação pode partir da Coordenação ou da Direção.
- **A duração da substituição, isoladamente, não determina a necessidade de concessão.**
- Concessões não transferem automaticamente a titularidade.
- A C-14 organiza as transições; a D-03 decide as concessões.

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | C-14 com substituição pontual e troca definitiva pela regra única de titularidade (`currentTeacher`, `teacherOn`, `responsibility.ts`); a substituição não transfere titularidade; a D-03 registra concessões demonstrativas que não alteram titularidade nem transições (Auditoria, C4-6) |
| Divergência | Concessão vencida aparece "Encerrada" na D-03 e "Ativo" na C-14 (PCD-04) |
| IMPLEMENTAÇÃO PENDENTE | Solicitação de concessão a partir da C-14 ou da Direção; avaliação, aprovação ou recusa na D-03; mesma leitura temporal nas duas telas |
| DEPENDENTE DE BACKEND | Aplicação efetiva do acesso concedido |

## 10. DI-07 · Concessões extraordinárias

**APROVADO PELA DIREÇÃO**

- Cada concessão tem:
  - identificador próprio;
  - beneficiário identificado;
  - finalidade compartilhável;
  - justificativa institucional restrita;
  - escopo;
  - Jornadas ou áreas relacionadas;
  - operações permitidas;
  - início e término;
  - solicitante;
  - aprovador;
  - situação;
  - versões e histórico.
- Um profissional pode ter diversas concessões simultâneas. Pessoas homônimas permanecem identificadas separadamente.
- **Competências exclusivas da Direção:** não são transferidas por concessão comum. A transferência temporária depende de designação institucional formal.
- **Aplicação técnica:** o backend verifica e aplica as permissões. O registro demonstrativo da D-03 não constitui autorização técnica real.
- **Detalhamento pendente:** segregação entre solicitação e aprovação, incluindo prevenção de concessões indevidas em conflito de interesses.

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | Modelo `institutional["access:<nome>"]`: uma concessão por nome; Papel, Escopo (texto), Início, Expiração, Situação, Justificativa; versões com `previous`; autoria |
| Divergência | Homônimos se fundem; finalidades distintas viram versões; grafias diferentes criam registros separados; sem concessões simultâneas; sem solicitante nem aprovador; papéis "Coordenação" e "Direção" concedíveis (PCD-08) |
| IMPLEMENTAÇÃO PENDENTE | Novo modelo conceitual no protótipo, se a Direção quiser representá-lo antes do backend |
| DEPENDENTE DE BACKEND | Identificadores, cadastro de beneficiários, aplicação de permissões, impedimento de delegação de competências exclusivas |

## 11. DI-08 · Informações restritas

**APROVADO PELA DIREÇÃO**

| Categoria | Informação | Acesso da Direção (aprovado) | EXISTENTE NO PROTÓTIPO |
| --- | --- | --- | --- |
| A | Visão institucional | Livre | D-01 com sínteses e contagens |
| B | Operacional e pedagógica | Livre, incluindo atuação | Acesso e atuação pelas telas C |
| C1 | Interna da Coordenação | Livre, com registro técnico de leitura | Leitura livre pelas telas C; **sem registro de leitura** (backend) |
| C2 | Institucional restrita da Direção | Exclusivo da Direção | Fundamentação da D-02 e justificativa da D-03 só nas telas D, na interface |
| C3 | Dados pessoais de acesso controlado | Mediante finalidade declarada | Sem finalidade declarada; a D-04 mostra só metadados da recuperação de acesso |
| D | Reflexões e devolutivas individuais da Formação MIL | Livre nas ofertas ministradas; finalidade declarada nas demais | Telas F demonstrativas sem controle; a D-04 mostra só metadados |
| E | Planejamento privado do professor | Sem acesso | A P-19 é rota do perfil Professor; a D-04 mostra só o evento, sem conteúdo; sem bloqueio real (AUD-07, AUD-15) |

- A finalidade declarada não é solicitação de autorização à Coordenação.
- A gestão geral da Formação MIL permanece acessível à Direção.
- A categoria C3 é classificação institucional de acesso e não substitui as definições jurídicas da LGPD.
- **DEPENDENTE DE BACKEND:** toda a política: registro técnico de leitura, finalidade declarada, exclusividade de C2 e bloqueio de E.

## 12. DI-09 · Autoria e responsabilidade

**APROVADO PELA DIREÇÃO**

- **Autoria não é titularidade. Titularidade não é autorização. Autorização não é execução. Origem institucional não é autoria individual.**
- Identificar separadamente:
  - autor;
  - função exercida;
  - competência exercida;
  - responsável atual;
  - responsável pela continuidade;
  - solicitante;
  - aprovador;
  - destinatário;
  - executor;
  - professor titular;
  - professor substituto;
  - origem institucional.
- O professor titular atual não é presumido autor de registros anteriores. Sem autoria confiável: **"Autoria não informada"**. Registros históricos não são reescritos por suposição.

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | "Autoria não informada" em P-03, chamados de suporte, C-02, C-03, C-08 (mapa) e D-02 a D-04; evento de decisão de experiência com a autoria de quem decide |
| Divergência | AUD-22 aberto: C-07 ("Professor autor"), C-01 (item de relatório) e C-08 Evolução ("Docente autor") mostram o titular como autor (PCD-06); o cartão de pedido na C-01 rotula o autor do pedido como "Docente" (PCD-14) |
| IMPLEMENTAÇÃO PENDENTE | Correção dos pontos acima; exibição separada dos papéis |
| DEPENDENTE DE BACKEND | Papéis registrados com identificadores de usuário |

## 13. DI-10 · Auditoria e rastreabilidade

**APROVADO PELA DIREÇÃO**

- O backend definitivo tem trilha de auditoria protegida contra alterações retroativas.
- Cada evento identifica: usuário autenticado; função e competência; ação; objeto; data e hora do servidor; referências às versões e alterações.
- Registrar, conforme a política técnica:
  - decisões;
  - encaminhamentos;
  - confirmações de recebimento;
  - alterações de titularidade;
  - concessões e revogações;
  - consultas a informações restritas;
  - exportações;
  - operações institucionais relevantes.
- O registro pedagógico é distinto do evento técnico de auditoria. Correções produzem novos registros, sem apagar os anteriores.
- **É vedado usar a trilha para rankings, comparações individuais de produtividade ou fiscalização descontextualizada dos professores.**

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | A D-04 consulta registros institucionais versionados e eventos pedagógicos; mostra versões e alterações; declara-se consulta demonstrativa; não inclui os históricos da C-03, C-14, ciclos, C-07, C-08, C-11, C-10 e C-13 |
| DEPENDENTE DE BACKEND | A trilha inteira |

## 14. Núcleo Singular · decisão complementar

**APROVADO PELA DIREÇÃO**

- A Direção possui **participação plena** no Núcleo Singular: acessar, acompanhar, discutir, orientar, registrar e participar diretamente das decisões.
- Não exige autorização da Coordenação nem designação temporária.
- Preserva a construção pedagógica colaborativa prevista na MIL e não elimina automaticamente as contribuições dos professores e da Coordenação.
- A intensidade de suporte não se confunde com nível musical.

| Situação | Detalhe |
| --- | --- |
| EXISTENTE NO PROTÓTIPO | A Direção acessa a C-11 pela navegação transversal e registra com autoria da Direção; campos restritos só na C-11; a D-01 mostra contagens e a D-02 o vínculo "Acompanhamento Singular ativo"; os níveis de suporte do Singular são distintos dos níveis musicais |
| IMPLEMENTAÇÃO PENDENTE | Identificação da natureza e da competência nos registros da Direção na C-11 |

## 15. Matriz sintética de competências (APROVADO PELA DIREÇÃO)

| Processo | Professor | Coordenação | Direção |
| --- | --- | --- | --- |
| Aula e registro | Conduz sua Jornada | Acompanha | Consulta e supervisiona institucionalmente |
| Pedido de apoio | Abre e responde | Conduz | Pode conduzir e orientar diretamente |
| Decisão institucional | Não decide | Encaminha | Decide |
| Relatório | Produz | Revisa e aprova | Pode revisar e aprovar |
| Nivelamento | Registra | Valida | Pode validar |
| Experiências | Indica e participa | Organiza e decide | Pode atuar pelas funções C |
| Núcleo Singular | Participa conforme MIL | Participa e acompanha | Participação plena |
| Substituições | Executa quando designado | Organiza | Pode organizar |
| Troca definitiva | Recebe vínculo | Conduz | Pode conduzir |
| Concessão extraordinária | Beneficiário autorizado | Pode solicitar | Decide |
| Informação restrita | Conforme vínculo | Conforme competência | Conforme DI-08 |
| Auditoria institucional | Sem acesso exclusivo | Sem acesso exclusivo | Consulta |
| Planejamento privado | Próprio professor | Sem acesso | Sem acesso |

O detalhamento por operação está em `MATRIZ_COMPETENCIAS_ATUALIZADA.md`.

## 16. Requisitos para o backend (resumo)

Detalhados em `REQUISITOS_BACKEND_ATUALIZADOS.md`:

1. Autenticação individual; uma pessoa com várias funções.
2. Autoria do servidor (pessoa, função, competência, natureza, data, objeto, vínculo).
3. Autorização no servidor por função, operação e objeto; competência transversal da Direção como regra de autorização; exclusões fixas (identidade do professor, planejamento privado).
4. Decisões institucionais versionadas, encaminhamentos com confirmação de recebimento e providências.
5. Situações sensíveis com critério S1 a S5 e visibilidade "Em acompanhamento institucional".
6. Concessões como objeto próprio, aplicadas pelo servidor.
7. Política de informação por categoria (A a E) com registro de leitura e finalidade.
8. Trilha de auditoria imutável, com uso vedado para rankings.
9. Integração Emusys **sem presumir recursos não confirmados**.

**Não há schema SQL nesta versão.**

## 17. Estado do protótipo

**APROVADO PELA DIREÇÃO e conferido.**

- O Portal é um protótipo estático, com dados fictícios e armazenamento no navegador.
- Não possui:
  - autenticação real;
  - autorização no servidor;
  - banco de dados;
  - backend;
  - identificadores administrativos completos;
  - integração Emusys;
  - auditoria imutável.
- **O Portal não deve operar com dados pessoais reais** antes da implementação e validação dos controles.

## 18. Pendências ainda abertas

**Pendências complementares (APROVADO PELA DIREÇÃO como pendentes):**

1. Vigência de orientações simultâneas com destinatários ou finalidades diferentes.
2. Segregação entre solicitante e aprovador de concessões.
3. Tratamento de conflitos de interesse.
4. Política operacional de exportações.
5. Estados, transições e validações dos novos objetos.
6. Requisitos de proteção e retenção de informações.
7. Contrato técnico com a API Emusys.
8. Pendências anteriores de nomenclatura, experiências, Recital e acessibilidade.

Essas questões não revogam as dez diretrizes principais. Também não são consideradas decididas só por constarem de propostas anteriores.

**Pendências técnicas da auditoria:** PCD-01 a PCD-17 e AUD-07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 19, 20, 21 e 22. Tratamento em `PLANO_ADEQUACAO_FUNCIONAL.md`.

## 19. Propostas anteriores superadas

As seguintes propostas técnicas **não foram aprovadas** e não devem orientar o desenvolvimento:

- **Etapa 1:**
  - restrição da Direção à consulta ou à atuação excepcional;
  - mediação obrigatória da Coordenação na comunicação com o professor;
  - reabertura só pela Coordenação;
  - abertura de situação sensível pela Direção só em S1 e S2;
  - limite de duração para a substituição comum;
  - retirada do papel "Direção" das concessões como regra.
- **Revisão DI-01/DI-08:** "uma orientação vigente por pedido" (substituída pelo detalhamento pendente da DI-03); a dúvida sobre a participação da Direção no Singular (decidida: participação plena).

Os documentos ficam em `documentacao/governanca-propostas-anteriores/` como histórico.

---

**ESCOLA DE MÚSICA LARMONIA · Governança Integrada do Portal · Versão oficial 1.1 · 11 de novembro de 2026**

*A música é o meio. O desenvolvimento humano é o propósito.*
