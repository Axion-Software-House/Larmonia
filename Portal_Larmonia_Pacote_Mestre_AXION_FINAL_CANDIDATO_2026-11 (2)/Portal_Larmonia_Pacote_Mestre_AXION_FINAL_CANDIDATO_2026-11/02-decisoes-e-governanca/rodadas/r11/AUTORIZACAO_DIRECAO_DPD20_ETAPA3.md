# Autorização da Direção · D-PD-20, Etapa 3 (cópia literal)

Texto recebido em 17/11/2026, reproduzido sem edição a partir da linha seguinte.

---

# PORTAL LARMONIA
## FASE B2 — PLANO DIRETOR
### D-PD-20 — ETAPA 3 | PROPOSTA ARQUITETURAL

**Natureza:** autorização expressa para elaboração da proposta arquitetural, sem implementação.

**Responsável técnico-documental:** Claude  
**Autoridade decisória:** Direção da Escola de Música Larmonia  
**Avaliação institucional:** Lari — Diretora Geral Institucional

---

# 1. AUTORIZAÇÃO

A Direção autoriza o início da **Etapa 3 da D-PD-20 — Arquitetura Operacional**, exclusivamente para elaboração, análise e documentação da proposta arquitetural do Portal Larmonia.

A Etapa 1 — Levantamento Arquitetural — e a Etapa 2 — Inventário de Escritas e Comparação de Alternativas — receberam parecer favorável da Lari.

A arquitetura **A+C — Aplicação integrada com servidor e serviços gerenciados** fica adotada como **referência preferencial para o estudo**, sem representar aprovação definitiva de arquitetura, tecnologia, fornecedor ou infraestrutura.

A D-PD-20 permanece no estado:

**Em planejamento autorizado.**

Esta autorização não permite alterar o código, implementar serviços, criar banco de dados físico, contratar fornecedores ou iniciar a implantação.

---

# 2. BASE DOCUMENTAL OBRIGATÓRIA

Utilizar os documentos oficiais da Fase B2, especialmente:

- Plano Diretor vigente.
- Governança Oficial v1.1.
- Metodologia Integrada Larmonia — MIL.
- Requisitos de backend v1.1.
- Modelo conceitual das 38 entidades.
- Registros institucionais das decisões D-PD e PDV.
- Documentação da D-PD-16.
- Etapa 1 da D-PD-20.
- Etapa 2 da D-PD-20.
- Inventário das 62 operações de escrita.
- Comparação das alternativas arquiteturais.
- Matriz de dependências e riscos.
- Documentação funcional do protótipo.

O marco funcional de referência permanece:

`71796a1`

Não substituir decisões já aprovadas por interpretações técnicas.

Em caso de divergência, registrar a incompatibilidade e encaminhar à autoridade competente.

---

# 3. PRINCÍPIO FUNDAMENTAL

O Portal Larmonia deverá evoluir de um protótipo funcional para uma plataforma institucional operacional.

Preservar a separação:

**Portal existente = fonte de verdade funcional.**

Isso inclui regras de negócio, contratos, testes, estados, comportamentos e requisitos aprovados.

**Telas finais do Stitch = fonte de verdade visual.**

A arquitetura não poderá exigir o retorno ao visual anterior.

**Documentos institucionais e MIL = fonte de verdade pedagógica e institucional.**

As decisões técnicas deverão servir à Jornada Musical, à governança e à experiência da escola.

---

# 4. ARQUITETURA DE REFERÊNCIA — A+C

Desenvolver a proposta arquitetural partindo da alternativa híbrida A+C.

A estrutura preliminar deverá considerar:

### Camada de apresentação

Responsável por:

- Interfaces aprovadas do Stitch.
- Navegação.
- Componentes visuais.
- Estados transitórios.
- Rascunhos locais permitidos.
- Comunicação com os serviços da aplicação.

A camada de apresentação não será responsável por autorizar operações institucionais ou preservar registros oficiais.

### Camada de aplicação e serviços

Responsável por:

- Autenticação e sessões.
- Autorização.
- Regras de negócio.
- Validação das operações.
- Controle de concorrência.
- Auditoria.
- Versionamento.
- Data e hora institucionais.
- Orquestração de transações.
- Integração com sistemas externos.

### Camada de persistência

Responsável por:

- Armazenamento relacional.
- Integridade referencial.
- Transações.
- Restrições de segurança.
- Preservação das versões.
- Auditoria persistente.
- Backups e recuperação.

O banco de dados deverá ser acessado exclusivamente por componentes confiáveis do servidor.

### Camada de integração

Responsável pela comunicação controlada com o Emusys.

A integração deverá permanecer isolada das regras pedagógicas.

---

# 5. ARQUITETURA POR MÓDULOS

Apresentar uma arquitetura lógica organizada por responsabilidades.

Considerar os módulos já identificados:

- M1 — Identidade e Acesso.
- M2 — Pessoas, Jornadas e Titularidade.
- M3 — Registro Pedagógico.
- M4 — Nivelamento e Ciclos.
- M5 — Apoio e Orientação.
- M6 — Núcleo Singular.
- M7 — Experiências, Recital e Encontros.
- M8 — Institucional da Direção.
- M9 — Inconsistências.
- M10 — Mural e Avisos.
- M11 — Formação MIL.
- M12 — Suporte Técnico e Configurações.
- M13 — Integração Emusys e Operação Técnica.

Apresentar:

1. Responsabilidade de cada módulo.
2. Dados sob sua responsabilidade.
3. Dependências entre módulos.
4. Operações de escrita.
5. Serviços compartilhados.
6. Regras de autorização.
7. Necessidades de auditoria.
8. Prioridade de implementação.

Distinguir claramente módulos de negócio, componentes transversais e serviços técnicos.

Não criar módulos adicionais sem justificativa funcional.

---

# 6. MODELO LÓGICO DO BANCO DE DADOS

Utilizar as **38 entidades preliminares** como base.

Produzir uma proposta de modelo lógico, sem SQL e sem criação de banco físico.

Para cada entidade, indicar:

- Identificador.
- Finalidade.
- Módulo responsável.
- Relacionamentos.
- Cardinalidades.
- Restrições de integridade.
- Histórico necessário.
- Política proposta de versionamento.
- Categoria de proteção.
- Dependências institucionais.
- Dependências externas.

Distinguir:

**Entidades existentes no modelo aprovado ou preliminar.**

**Atributos propostos para análise.**

**Relacionamentos condicionados a decisões pendentes.**

Não converter propostas técnicas em decisões institucionais aprovadas.

### Identificadores

O Portal deverá possuir identificadores internos estáveis.

Identificadores do Emusys deverão ser tratados como referências externas.

Não utilizar nomes de pessoas como identificadores.

Não estabelecer definitivamente vínculos externos que dependam das respostas do fornecedor.

---

# 7. AS 62 OPERAÇÕES DE ESCRITA

Utilizar integralmente o inventário produzido na Etapa 2.

Preservar a classificação inicial:

- 42 operações institucionais.
- 6 operações locais legítimas.
- 14 operações dependentes de decisão.

A proposta deverá indicar como as operações serão atendidas arquiteturalmente.

### Operações institucionais

Definir o contrato lógico de cada operação, contemplando:

- Ator autenticado.
- Objeto.
- Competência.
- Validação.
- Versão esperada.
- Transação.
- Resultado.
- Auditoria.
- Tratamento de erros.

Não é necessário implementar as operações nesta etapa.

### Operações locais

Preservar no navegador apenas os estados que não comprometem:

- Proteção de dados.
- Continuidade institucional.
- Persistência necessária.
- Confidencialidade.
- Integridade dos registros.

### Operações dependentes de decisão

Organizar os 14 casos em grupos:

1. Decisões técnicas sem impacto institucional adicional.
2. Decisões que exigem manifestação da Direção.
3. Decisões condicionadas à D-PD-15 ou à D-PD-16.
4. Funcionalidades posteriores à V1.0.

Apresentar uma matriz com recomendação, fundamento, impacto e autoridade responsável.

Não solicitar 14 aprovações independentes se for possível consolidar decisões por assunto.

---

# 8. SEGURANÇA E AUTORIZAÇÃO

Desenvolver a proposta de autorização em duas camadas.

### Aplicação

A camada de serviços deverá verificar:

- Identidade autenticada.
- Função institucional.
- Competência.
- Operação.
- Objeto.
- Jornada.
- Titularidade vigente.
- Titularidade histórica quando aplicável.
- Concessões.
- Designações.
- Impedimentos.
- Categoria de informação.
- Condições temporais.

### Banco de dados

A persistência deverá oferecer mecanismos complementares de proteção.

Analisar:

- Privilégio mínimo.
- Separação de funções técnicas.
- Restrições contra alteração indevida de versões.
- Restrições sobre registros de auditoria.
- Proteção de informações sensíveis.
- Controle de transações.

**Não utilizar a interface como mecanismo de segurança.**

Toda autorização relevante deverá ser verificada em componente confiável do servidor.

---

# 9. AUTENTICAÇÃO

Apresentar uma comparação objetiva entre:

**AU-1 — Autenticação própria da aplicação.**

**AU-2 — Serviço de identidade gerenciado.**

Avaliar:

- Segurança.
- Recuperação de acesso.
- Controle de sessões.
- Revogação.
- Proteção das credenciais.
- Custos.
- Manutenção.
- Portabilidade.
- Compatibilidade com a governança.
- Dependência de fornecedores.

A autenticação deverá ser independente do Emusys.

A recomendação não poderá presumir que um fornecedor específico já foi escolhido.

---

# 10. AUDITORIA E VERSIONAMENTO

A Etapa 2 identificou:

- 36 operações institucionais sem auditoria.
- Auditoria demonstrativa que copia conteúdo C2.
- Quatro comportamentos implementados de maneira duplicada.
- Ausência de proteção de concorrência na troca de professores.

A proposta arquitetural deverá resolver esses riscos no desenho futuro.

### Auditoria

Definir:

- Eventos auditáveis.
- Identificador do autor.
- Data e hora do servidor.
- Operação realizada.
- Objeto afetado.
- Origem institucional do ato.
- Referência à versão.
- Consulta a informações restritas.
- Proteção do próprio registro de auditoria.

**A auditoria não deverá copiar integralmente conteúdos C1, C2 ou C3.**

Deverá utilizar referências controladas e informações mínimas necessárias.

### Versionamento

Definir como:

- Preservar versões anteriores.
- Identificar versões vigentes.
- Registrar correções.
- Evitar sobrescrita indevida.
- Tratar conflitos de edição.
- Manter a autoria histórica.

### Concorrência

Incorporar o padrão de versão esperada já utilizado no protótipo.

Incluir obrigatoriamente a troca e a substituição de professores.

Avaliar mecanismos de idempotência para impedir operações duplicadas.

---

# 11. INTEGRAÇÃO COM EMUSYS

A resposta do fornecedor continua pendente.

Desenvolver a arquitetura lógica do conector utilizando apenas capacidades documentadas.

A proposta deverá contemplar:

- Serviço isolado.
- Execução no servidor.
- Credenciais protegidas.
- Operações inicialmente somente de leitura.
- Identificadores externos.
- Sincronização agendada.
- Paginação.
- Controle de limites.
- Área de preparação dos dados.
- Descarte de campos excedentes.
- Detecção de divergências.
- Registro técnico das sincronizações.
- Tratamento de falhas.
- Continuidade operacional.

O Emusys permanecerá como referência administrativa.

O Portal permanecerá responsável pela Jornada Musical e pelos registros pedagógicos.

### Dependências

Manter condicionados:

- Correspondência definitiva dos identificadores.
- Histórico de professor e matrícula.
- Identificação de responsáveis legais.
- Frequência e estratégia final de sincronização.
- Ambiente de homologação.
- Permissões efetivas do token.
- Limites reais da API.

A arquitetura deverá permitir ajustar esses elementos após a resposta do Emusys, sem reconstruir o núcleo pedagógico.

---

# 12. INFRAESTRUTURA

Detalhar duas alternativas compatíveis com a arquitetura A+C:

**IN-1 — Aplicação e serviços gerenciados.**

**IN-2 — Aplicação em VPS com banco de dados gerenciado.**

Para ambas, apresentar:

- Componentes.
- Responsabilidades.
- Requisitos técnicos.
- Segurança.
- Custos estimados.
- Operação.
- Monitoramento.
- Backups.
- Riscos.
- Dependência de fornecedores.
- Portabilidade.
- Manutenção.

Não escolher a infraestrutura definitivamente.

### Questões jurídicas

A Direção informou que o advogado apresentou retorno favorável à continuidade do projeto.

Entretanto, as questões específicas VJ-07 e VJ-14 ainda não possuem respostas documentadas.

Portanto:

- Não presumir autorização irrestrita de hospedagem internacional.
- Não assumir que qualquer fornecedor está juridicamente validado.
- Apresentar alternativas condicionadas.
- Identificar quais decisões precisam de confirmação antes da contratação.

---

# 13. BACKUP E RECUPERAÇÃO

Manter a alternativa **RR-2** como candidata preferencial de estudo.

Objetivos candidatos:

- RPO de 1 hora.
- RTO de 4 horas.

Esses objetivos ainda não foram aprovados pela Direção.

A proposta deverá demonstrar:

1. Como as cópias seriam realizadas.
2. Como seriam protegidas.
3. Como seriam verificadas.
4. Como aconteceria a restauração.
5. Como medir o tempo de recuperação.
6. Como identificar a perda máxima de dados.
7. Quais recursos e serviços seriam necessários.
8. Quais custos adicionais existiriam.
9. Quais riscos permaneceriam.

Não afirmar que os objetivos são garantidos sem demonstrar sua viabilidade.

Comparar RR-2 com pelo menos uma alternativa mais simples e outra mais robusta.

---

# 14. CLASSIFICAÇÃO DA V1.0

Esta atividade é obrigatória.

Classificar os módulos, serviços e operações em:

**A — Obrigatórios para a V1.0.**

**B — Dependências técnicas indispensáveis para a V1.0, mesmo sem interface própria.**

**C — Funcionalidades previstas para versões posteriores.**

A classificação deverá respeitar as decisões institucionais já aprovadas.

Não antecipar o desenvolvimento das telas de Formação MIL, Atendimento ou Operação Técnica quando estiverem classificadas como POS-V1.

Entretanto, serviços técnicos necessários para a operação da V1.0 deverão ser contemplados.

Essa classificação será utilizada posteriormente no dimensionamento financeiro.

---

# 15. ESTRATÉGIA DE TRANSIÇÃO DO PROTÓTIPO

Apresentar um plano de evolução progressiva.

O objetivo é preservar o trabalho já realizado e reduzir riscos de regressão.

Considerar como sequência preliminar:

**Fase 1 — Fundações**

- Identidade.
- Autenticação.
- Autorização.
- Persistência.
- Auditoria.
- Versionamento.

**Fase 2 — Pessoas e Jornadas**

- Cadastro de referência.
- Matrículas.
- Jornadas.
- Titularidade.
- Substituições.

**Fase 3 — Núcleo pedagógico**

- Registros de aula.
- Momento Atual.
- Planejamento.
- Observações MISA.
- Nivelamento.
- Relatórios.
- Apoio e orientação.

**Fase 4 — Experiências e governança**

- Experiências musicais.
- Recital.
- Encontros.
- Mural.
- Encaminhamentos.
- Decisões institucionais.
- Concessões.

**Fase 5 — Integração e operação**

- Sincronização com Emusys.
- Conciliação de inconsistências.
- Monitoramento.
- Backup.
- Recuperação.

Esta sequência é uma hipótese inicial.

O Claude deverá avaliar criticamente as dependências e propor a ordem mais segura.

**A integração com Emusys não deverá ser artificialmente deixada para o final se for necessária para validar o núcleo de Pessoas e Jornadas.**

Distinguir preparação do conector, integração em ambiente de homologação e ativação operacional.

Não implementar nenhuma dessas fases agora.

---

# 16. TESTES E QUALIDADE

A arquitetura deverá incorporar uma estratégia de testes.

Considerar:

- Reaproveitamento dos testes existentes.
- Testes das 28 operações sem cobertura de domínio.
- Testes negativos de autorização.
- Testes de concorrência.
- Testes de idempotência.
- Testes de auditoria.
- Testes de versionamento.
- Testes de integração.
- Testes de falha do Emusys.
- Testes de restauração.
- Testes de regressão das interfaces.

Nenhuma regra deverá ser migrada definitivamente sem critérios verificáveis de aceite.

Não escrever ou alterar testes nesta etapa.

---

# 17. TELAS COMPARTILHADAS

Registrar que S-01 e S-04 já utilizam componentes de acesso no padrão Stitch A01 a A03.

Solicitar confirmação documental de que essas telas são referências visuais aprovadas.

Para S-02 a S-10:

- Preservar o mapa funcional da Etapa 2.
- Identificar os estados necessários.
- Indicar componentes reutilizáveis.
- Registrar a necessidade de referência visual aprovada.

Não criar nem modificar telas nesta etapa.

---

# 18. DEPENDÊNCIAS INSTITUCIONAIS

Preservar como pendências:

- D-PD-15.
- PDV-03.
- D-PD-16.
- D-PD-18.
- D-PD-04, 08, 09 e 19.
- PS-06 C1 e C2.
- PDV-06.
- RPO e RTO.
- Tetos financeiros definitivos.
- Resposta do Emusys.
- Validações jurídicas específicas.
- Confirmações visuais pendentes.

Não resolver nenhuma dessas questões apenas por inferência técnica.

Quando uma pendência impedir o detalhamento definitivo de um componente, produzir uma proposta condicionada.

Não interromper toda a etapa por causa de uma dependência localizada.

---

# 19. ENTREGÁVEIS

Produzir um pacote consolidado com:

### E1 — Documento de arquitetura proposta

Visão geral, componentes, responsabilidades e fluxos principais.

### E2 — Arquitetura modular

Mapa dos módulos, serviços, dependências e operações.

### E3 — Modelo lógico preliminar

Estrutura baseada nas 38 entidades, com relacionamentos e condicionantes.

### E4 — Segurança e governança

Autenticação, autorização, auditoria, versionamento e concorrência.

### E5 — Integração e infraestrutura

Emusys, sincronização, hospedagem, segurança, backup e recuperação.

### E6 — Tratamento dos 14 casos pendentes

Matriz consolidada com encaminhamentos e decisões necessárias.

### E7 — Estratégia de transição

Plano de implementação progressiva, classificação da V1.0 e estratégia de testes.

### E8 — Relatório executivo

Apresentar:

1. Arquitetura recomendada.
2. Benefícios.
3. Riscos.
4. Dependências.
5. Decisões necessárias.
6. Impactos no esforço de desenvolvimento.
7. Pontos que deverão ser dimensionados financeiramente.
8. Condições para a Etapa 4.

Evitar documentos repetitivos.

---

# 20. CRITÉRIOS DE ACEITE DA ETAPA 3

Antes de concluir, verificar:

- A arquitetura respeita as regras aprovadas?
- O modelo lógico preserva a integridade da Jornada Musical?
- As 62 operações foram consideradas?
- Os casos pendentes estão classificados?
- A segurança não depende exclusivamente da interface?
- A auditoria protege os dados restritos?
- O versionamento preserva a autoria?
- A integração pode evoluir após as respostas do Emusys?
- As responsabilidades entre serviços estão claras?
- A proposta permite implementar a V1.0 sem antecipar funcionalidades posteriores?
- A estratégia de transição preserva o código e as telas?
- Os custos e as decisões externas foram tratados como condicionantes?

Se algum requisito não puder ser atendido, explicitar a incompatibilidade.

---

# 21. LIMITES DA AUTORIZAÇÃO

É permitido:

- Ler código.
- Consultar documentação.
- Analisar requisitos.
- Elaborar diagramas.
- Produzir modelos lógicos.
- Comparar alternativas.
- Recomendar soluções.
- Estimar esforço relativo.
- Registrar dependências.
- Preparar documentação.

Não é permitido:

- Alterar código.
- Refatorar componentes.
- Criar serviços operacionais.
- Implementar login.
- Criar banco físico.
- Gerar SQL definitivo.
- Executar migrations.
- Alterar permissões.
- Modificar telas.
- Utilizar dados reais.
- Consultar a API com credenciais.
- Contratar serviços.
- Implantar.
- Homologar.
- Enviar comunicações externas.

Preservar:

- Marco `71796a1`.
- As 38 entidades preliminares.
- A matriz das 24 D-PD.
- Governança Oficial v1.1.
- Requisitos de backend v1.1.
- MIL.
- B28-S01 e B28-CON em P2.
- Inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12.
- Parecer B da B2.8.
- Marcos H1 a H5 não homologados.

---

# 22. ENCERRAMENTO DA ETAPA

Executar integralmente a Etapa 3 dentro do escopo autorizado.

Entregar o pacote documental e o relatório executivo.

Não solicitar autorização intermediária para cada análise técnica que já esteja dentro deste escopo.

Entretanto, não transformar recomendações em decisões institucionais aprovadas.

**Encerrar após apresentar a proposta arquitetural.**

Não iniciar automaticamente a Etapa 4 — Dimensionamento Financeiro.

A Etapa 4 dependerá de avaliação institucional e autorização expressa da Direção.

---

# DIRETRIZ INSTITUCIONAL FINAL

O Portal Larmonia não deve ser uma simples reprodução digital de formulários.

Ele deverá ser uma plataforma capaz de preservar a continuidade das Jornadas Musicais, apoiar o trabalho pedagógico e fortalecer a governança institucional.

A arquitetura precisa servir às pessoas, aos processos e à identidade da escola.

O desenvolvimento tecnológico deverá respeitar aquilo que já foi construído, sem comprometer a sustentabilidade da organização.

**A música é o meio. O desenvolvimento humano é o propósito.**
