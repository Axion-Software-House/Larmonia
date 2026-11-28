# Autorização da Direção · D-PD-20, Etapa 4 (cópia literal)

Texto recebido em 17/11/2026, reproduzido sem edição a partir da linha seguinte.

---

# PORTAL LARMONIA
## FASE B2 — PLANO DIRETOR
### D-PD-20 — ETAPA 4 | DIMENSIONAMENTO TÉCNICO, FINANCEIRO E OPERACIONAL

**Natureza:** autorização para estudo, estimativas e planejamento financeiro, sem implementação ou contratação.

**Responsável técnico-documental:** Claude  
**Autoridade decisória:** Direção da Escola de Música Larmonia  
**Avaliação institucional:** Lari — Diretora Geral Institucional

---

# 1. AUTORIZAÇÃO

A Direção autoriza o início da **Etapa 4 da D-PD-20 — Dimensionamento Técnico, Financeiro e Operacional**, exclusivamente para análise, estimativas, comparação de alternativas e documentação.

As Etapas 1, 2 e 3 receberam parecer institucional favorável da Lari.

A arquitetura híbrida **A+C — Aplicação integrada com servidor e infraestrutura gerenciada** permanece como referência preferencial para o dimensionamento.

Essa preferência não representa aprovação definitiva da arquitetura.

A D-PD-20 permanece:

**Em planejamento autorizado.**

Esta autorização não permite implementar, contratar, implantar ou homologar o Portal.

---

# 2. REGRAS DE GOVERNANÇA

Preservar a distinção entre:

- **Decisões formalmente aprovadas pela Direção.**
- **Recomendações institucionais da Lari.**
- **Propostas técnicas do Claude.**
- **Hipóteses de dimensionamento.**
- **Dependências externas ainda não resolvidas.**

Nenhuma recomendação da Lari poderá ser registrada automaticamente como decisão aprovada.

Se alguma proposta exigir manifestação institucional, apresentá-la expressamente à Direção.

Não alterar retroativamente as decisões anteriores.

---

# 3. BASE DOCUMENTAL

Utilizar:

- Plano Diretor vigente.
- Governança Oficial v1.1.
- Metodologia Integrada Larmonia.
- Requisitos de backend v1.1.
- Modelo preliminar das 38 entidades.
- Matriz das 24 D-PD.
- Decisões PDV e DI.
- Documentação da D-PD-16.
- D-PD-20 — Etapa 1.
- D-PD-20 — Etapa 2.
- D-PD-20 — Etapa 3.
- Inventário das 62 operações.
- Contratos lógicos das 42 operações institucionais.
- Estratégia de transição proposta.
- Matriz de dependências e riscos.

O código de referência permanece no marco:

`71796a1`

Utilizar o código exclusivamente para consulta.

Não reiniciar o levantamento arquitetural.

---

# 4. OBJETIVO CENTRAL

Produzir um dimensionamento confiável que permita à Direção compreender:

1. Quanto desenvolvimento ainda será necessário.
2. Quais componentes do protótipo serão reaproveitados.
3. Quais serviços deverão ser construídos.
4. Quanto custará o desenvolvimento inicial.
5. Quanto custará a implantação.
6. Quanto custará a infraestrutura mensal.
7. Quanto custará a manutenção.
8. Quanto custarão autenticação, segurança, backup e recuperação.
9. Quais custos dependem do Emusys.
10. Quais alternativas são mais sustentáveis para a Larmonia.

**Não apresentar o valor de hospedagem como se fosse o custo total de desenvolvimento do Portal.**

---

# 5. DIMENSIONAMENTO DO DESENVOLVIMENTO

Utilizar os contratos das 42 operações institucionais e os requisitos técnicos da V1.0.

Estimar o esforço por módulo e por fase.

Considerar:

- Implementação do servidor.
- Camada de serviços.
- Persistência.
- Autenticação.
- Autorização.
- Auditoria.
- Versionamento.
- Concorrência.
- Idempotência.
- Integração.
- Recuperação.
- Testes.
- Homologação técnica futura.
- Documentação.
- Implantação.

## 5.1. Critérios de estimativa

Para cada componente, registrar:

| Campo | Informação |
|---|---|
| Módulo | M1 a M13, quando aplicável |
| Entregável | Componente ou capacidade |
| Escopo | V1.0, dependência técnica ou POS-V1 |
| Reaproveitamento | Alto, médio ou baixo |
| Complexidade | Baixa, média ou alta |
| Esforço | Horas estimadas |
| Premissas | Condições utilizadas |
| Dependências | Institucionais ou externas |
| Riscos | Possibilidades de retrabalho |
| Evidência | Código, requisito ou contrato funcional |

Não utilizar uma quantidade genérica de horas por tela.

O esforço deverá considerar as diferenças entre operações simples e regras institucionais complexas.

---

# 6. FASE 0 — PREPARAÇÃO E TESTES

Dimensionar separadamente uma fase inicial de preparação.

Incluir:

- Identificação das regras que ainda não possuem testes de domínio.
- Criação futura de testes para as 28 operações identificadas.
- Testes negativos de autorização.
- Testes de concorrência.
- Testes de idempotência.
- Consolidação das quatro regras duplicadas.
- Preparação da estratégia de regressão.
- Verificação dos contratos funcionais.

A Fase 0 deverá integrar o investimento de desenvolvimento.

Não implementar ou alterar testes nesta etapa.

---

# 7. FUNDAÇÕES DA PLATAFORMA

Dimensionar os componentes estruturais da V1.0.

Incluir:

### Identidade

- Criação de contas.
- Ativação.
- Bloqueio.
- Encerramento.
- Recuperação de acesso.
- Revogação de sessões.
- Histórico das alterações.
- Gestão de fatores de autenticação.

### Autorização

- Funções institucionais.
- Competências.
- Titularidade.
- Concessões.
- Designações.
- Impedimentos.
- Categorias de informação.
- Controle por objeto e operação.

### Persistência

- Banco relacional.
- Relacionamentos.
- Transações.
- Histórico.
- Versionamento.
- Controle de concorrência.

### Auditoria

- Registro transversal de operações.
- Autoria real.
- Tempo do servidor.
- Consultas restritas.
- Proteção de C1, C2 e C3.
- Preservação dos registros.

### Operação

- Monitoramento.
- Backups.
- Recuperação.
- Ambientes.
- Proteção de credenciais.
- Procedimentos administrativos.

**A gestão de contas deverá ser dimensionada como componente específico, mesmo que não tenha tela própria na V1.0.**

---

# 8. GESTÃO DE CONTAS — LF-01

Para fins de dimensionamento, comparar:

**LF-01A — Gestão de contas incorporada à D-03.**

**LF-01B — Procedimento administrativo seguro, sem nova tela obrigatória na V1.0.**

A recomendação institucional da Lari é LF-01B.

Entretanto, essa recomendação ainda depende de ratificação da Direção.

Apresentar:

- Esforço de implementação.
- Riscos.
- Requisitos de segurança.
- Operação cotidiana.
- Responsabilidade institucional.
- Impacto sobre a D-03.
- Necessidade futura de interface própria.

Não registrar a alternativa B como decisão aprovada sem manifestação expressa.

---

# 9. DIMENSIONAMENTO DO NÚCLEO PEDAGÓGICO

Estimar separadamente os módulos:

- Pessoas e Jornadas.
- Titularidade e substituições.
- Registro de aula.
- Momento Atual.
- Planejamento.
- MISA.
- Nivelamento.
- Relatórios.
- Apoio e orientação.
- Núcleo Singular.

Considerar:

- Regras da MIL.
- Controle de autoria.
- Continuidade histórica.
- Permissões por Jornada.
- Versionamento.
- Aprovação e devolução.
- Proteção de informações restritas.
- Integração entre módulos.

Não simplificar as funcionalidades pedagógicas apenas para reduzir custos.

A preservação da experiência institucional é requisito obrigatório.

---

# 10. DIMENSIONAMENTO DE EXPERIÊNCIAS E GOVERNANÇA

Estimar:

- Experiências musicais.
- Recital.
- Encontros.
- Disponibilidade dos professores.
- Mural.
- Publicações institucionais.
- Encaminhamentos.
- Decisões da Direção.
- Concessões.
- Designações.
- Situações sensíveis.
- R5.
- Inconsistências.

Distinguir componentes compartilhados para evitar duplicidade de custos.

Não antecipar funcionalidades POS-V1 que não sejam dependências técnicas da primeira versão.

---

# 11. COMPARAÇÃO DE AUTENTICAÇÃO

Dimensionar duas alternativas:

### AU-1 — Autenticação própria

Considerar:

- Desenvolvimento.
- Armazenamento seguro de credenciais.
- Sessões.
- Recuperação de acesso.
- Autenticação multifator.
- Revogação.
- Atualizações de segurança.
- Manutenção.
- Envio de mensagens transacionais.

### AU-2 — Identidade gerenciada

Considerar:

- Assinaturas.
- Limites de usuários.
- Configuração.
- Integração.
- Autenticação multifator.
- Recuperação.
- Portabilidade.
- Dependência do fornecedor.
- Custos futuros.

Apresentar custo inicial e recorrente das duas opções.

A Direção ainda não escolheu AU-1 ou AU-2.

A autenticação multifator para a Direção é recomendação da Lari e proposta técnica, ainda sujeita à aprovação institucional.

---

# 12. INFRAESTRUTURA — IN-1 × IN-2

Dimensionar as duas alternativas da Etapa 3.

## IN-1 — Serviços gerenciados

Aplicação, banco e serviços complementares em infraestrutura gerenciada.

## IN-2 — VPS com banco gerenciado

Aplicação hospedada em servidor virtual privado e banco de dados gerenciado.

Para cada alternativa, apresentar:

- Composição dos serviços.
- Especificações mínimas.
- Custo inicial.
- Custo mensal.
- Custo anual.
- Renovação.
- Câmbio.
- Tributos.
- Recursos incluídos.
- Consumo excedente.
- Monitoramento.
- Segurança.
- Backups.
- Manutenção.
- Responsabilidades operacionais.
- Riscos de indisponibilidade.
- Dependência de fornecedores.
- Portabilidade.

Utilizar custos atuais verificáveis, identificando data, fonte e condições comerciais.

Se algum valor não puder ser confirmado, registrá-lo como estimativa.

Não utilizar preços promocionais como base permanente.

**Não escolher fornecedor nesta etapa.**

---

# 13. REFERÊNCIAS FINANCEIRAS

Preservar o direcionamento preliminar da D-PD-21:

- R$ 500/mês para infraestrutura.
- R$ 1.000/mês para manutenção técnica.
- Cenário B como referência inicial.
- Modelo combinado como diretriz preliminar.

Esses valores:

- Não são tetos definitivos.
- Não são orçamento aprovado.
- Não autorizam despesas.
- Não obrigam contratação mensal.
- Não podem justificar redução de segurança.

Se a estimativa superar essas referências, explicar a diferença.

Apresentar também opções de menor custo quando tecnicamente adequadas.

---

# 14. BACKUP E RECUPERAÇÃO

Comparar:

**RR-1 — Recuperação básica.**

**RR-2 — Recuperação intermediária.**

**RR-3 — Recuperação mais robusta.**

Manter RR-2 como candidata preferencial de dimensionamento.

Objetivos candidatos:

- RPO de 1 hora.
- RTO de 4 horas.

Dimensionar:

1. Tecnologia.
2. Armazenamento.
3. Frequência das cópias.
4. Verificação de integridade.
5. Proteção das cópias.
6. Ensaios de restauração.
7. Ambiente de recuperação.
8. Trabalho profissional necessário.
9. Custo inicial.
10. Custo recorrente.
11. Riscos residuais.

Não afirmar que a meta será cumprida apenas porque existe uma cópia horária.

Os objetivos deverão ser comprovados futuramente por testes cronometrados.

---

# 15. INTEGRAÇÃO EMUSYS

A resposta do fornecedor permanece pendente.

Dimensionar separadamente:

**A — Estrutura básica do conector.**

Inclui autenticação técnica, execução agendada, paginação, controle de limites e tratamento de falhas.

**B — Correspondência de identificadores.**

Inclui pessoas, matrículas, profissionais, instrumentos e Jornadas.

**C — Sincronização e conciliação.**

Inclui detecção de mudanças, histórico, divergências e atualização das referências.

**D — Homologação futura.**

Inclui testes com ambiente autorizado, dados adequados e validação operacional.

Apresentar faixas de esforço conforme as respostas possíveis do Emusys.

Não considerar como confirmadas capacidades ainda não documentadas.

Não realizar chamadas à API.

---

# 16. LINHA DO TEMPO DA JORNADA MUSICAL

A proposta da Etapa 3 identificou ausência de entidade específica para os eventos de atividade do protótipo.

A recomendação institucional da Lari é utilizar uma linha do tempo derivada de fontes persistentes, sem limitar seus acontecimentos exclusivamente às versões de registros.

Antes do dimensionamento definitivo:

1. Inventariar os tipos de eventos exibidos no protótipo.
2. Identificar a fonte persistente de cada acontecimento.
3. Verificar quais eventos podem ser derivados.
4. Identificar eventos que não possuem fonte adequada.
5. Comparar as alternativas de armazenamento.
6. Estimar o esforço de cada alternativa.

Não criar entidade adicional automaticamente.

Não modificar a finalidade da EN-30 sem aprovação.

**A linha do tempo precisa representar acontecimentos significativos da Jornada Musical, e não apenas alterações técnicas.**

---

# 17. OS SETE CASOS TÉCNICOS

A Lari recomendou a ratificação conjunta dos seguintes casos:

- ESC-12.
- ESC-24.
- ESC-50.
- ESC-20.
- ESC-51.
- ESC-55.
- ESC-59.

Para fins de dimensionamento, utilizar suas recomendações técnicas como hipóteses.

Não registrá-las como aprovadas sem manifestação expressa da Direção.

Apresentar uma única deliberação consolidada para ratificação institucional.

Os demais casos deverão continuar vinculados às decisões já pendentes.

---

# 18. TELAS COMPARTILHADAS

Considerar que:

- A01 a A03 são referências visuais candidatas para S-01 e S-04.
- A confirmação formal ainda depende da Direção.
- S-02, S-03 e S-05 a S-10 exigem referência visual aprovada.
- O padrão final do Stitch permanece como fonte de verdade visual.

Dimensionar o esforço de criação ou adaptação visual das telas ainda não aprovadas.

**Separar esse esforço do desenvolvimento de autenticação, segurança e demais serviços.**

Não modificar telas nesta etapa.

---

# 19. ESTRATÉGIA DE IMPLEMENTAÇÃO E CUSTOS POR FASE

Utilizar a sequência proposta na Etapa 3, com ajustes fundamentados.

### Fase 0 — Preparação

Testes, critérios de aceite e consolidação das regras.

### Fase 1 — Fundações

Identidade, autenticação, autorização, banco, auditoria, versões, monitoramento e cópias.

### Fase 2 — Pessoas e Jornadas

Cadastro de referência, titularidade, substituições e estrutura inicial de integração.

### Fase 3 — Núcleo pedagógico

Registros, nível, ciclos, relatórios, orientações e acompanhamento.

### Fase 4 — Experiências e governança

Recital, encontros, mural, encaminhamentos, situações sensíveis e decisões.

### Fase 5 — Integração e homologação

Conector operacional, conciliação, ensaios de recuperação e validação técnica.

Para cada fase, apresentar:

- Escopo.
- Dependências.
- Horas estimadas.
- Faixa de custo.
- Profissionais necessários.
- Critérios de conclusão.
- Riscos.
- Condições para iniciar.
- Possibilidade de execução paralela.

Distinguir testes técnicos futuros de homologação institucional.

Não considerar os marcos H1 a H5 homologados.

---

# 20. CENÁRIOS FINANCEIROS

Apresentar pelo menos três cenários.

## Cenário 1 — Essencial

Menor custo viável, preservando integralmente segurança e funcionalidades obrigatórias da V1.0.

## Cenário 2 — Equilibrado

Melhor relação entre desenvolvimento, manutenção, confiabilidade e sustentabilidade.

## Cenário 3 — Robusto

Maior capacidade operacional, recuperação e margem de expansão.

Para cada cenário, separar:

| Categoria | Informação necessária |
|---|---|
| Desenvolvimento inicial | Investimento estimado |
| Implantação | Custo único |
| Infraestrutura | Mensal e anual |
| Autenticação | Inicial e recorrente |
| Backup e recuperação | Inicial e recorrente |
| Monitoramento | Mensal e anual |
| Manutenção profissional | Mensal, por demanda ou híbrida |
| Contingência | Reserva proposta |
| Total inicial | Faixa estimada |
| Total recorrente | Faixa mensal |
| Primeiro ano | Custo total estimado |
| Anos seguintes | Custo recorrente estimado |

Não misturar desenvolvimento com infraestrutura.

Não incluir custos POS-V1 no orçamento obrigatório da V1.0.

Apresentar os custos POS-V1 separadamente quando relevantes.

---

# 21. MODELOS DE MANUTENÇÃO

Comparar:

**M1 — Manutenção contratada mensalmente.**

**M2 — Suporte técnico sob demanda.**

**M3 — Modelo combinado.**

Avaliar:

- Segurança.
- Atualizações.
- Monitoramento.
- Incidentes.
- Continuidade.
- Tempo de resposta.
- Disponibilidade profissional.
- Dependência técnica.
- Custos.

A escola deverá manter titularidade de contas, acessos administrativos e documentação.

Nenhuma contratação está autorizada.

---

# 22. RISCOS FINANCEIROS E OPERACIONAIS

Produzir uma matriz contemplando:

- Subestimação do desenvolvimento.
- Integração Emusys mais complexa que o previsto.
- Escolha inadequada de autenticação.
- Custos de manutenção.
- Vulnerabilidades de segurança.
- Falhas de backup.
- Dependência de fornecedor.
- Dependência de um único profissional.
- Requisitos jurídicos adicionais.
- Custos de câmbio.
- Renovação.
- Crescimento do volume de dados.
- Retrabalho das telas.

Para cada risco, apresentar impacto, probabilidade estimada e mitigação.

---

# 23. ENTREGÁVEIS

Produzir um pacote documental contendo:

**E1 — Dimensionamento de Desenvolvimento**

Horas e custos por módulo, operação e fase.

**E2 — Infraestrutura e Hospedagem**

Comparação IN-1 × IN-2.

**E3 — Autenticação e Segurança**

Comparação AU-1 × AU-2 e custos da gestão de contas.

**E4 — Backup e Recuperação**

Comparação RR-1 × RR-2 × RR-3.

**E5 — Integração Emusys**

Estimativas condicionadas às respostas do fornecedor.

**E6 — Cenários Financeiros**

Essencial, equilibrado e robusto.

**E7 — Sustentação e Riscos**

Manutenção, operação e continuidade.

**E8 — Pendências e Deliberações**

Consolidar apenas as decisões que realmente exigem manifestação institucional.

**E9 — Relatório Executivo**

Apresentar:

1. Investimento inicial estimado.
2. Custo recorrente estimado.
3. Cenário recomendado.
4. Principais riscos.
5. Dependências abertas.
6. Custos condicionados ao Emusys.
7. Custos dependentes de fornecedores.
8. Próximas decisões da Direção.
9. Condições para a aprovação definitiva da arquitetura.

---

# 24. CRITÉRIOS DE QUALIDADE

Antes de encerrar, verificar:

- O dimensionamento contempla os serviços indispensáveis?
- Os custos estão separados por natureza?
- A V1.0 foi distinguida de POS-V1?
- As horas possuem justificativa?
- As estimativas são apresentadas como faixas quando houver incerteza?
- Os preços são verificáveis ou estão identificados como premissas?
- Os custos de renovação foram considerados?
- A gestão de contas foi incluída?
- Os testes das 28 operações foram dimensionados?
- O Emusys foi tratado como dependência?
- A proteção dos registros C1, C2 e C3 está contemplada?
- Os objetivos de recuperação não foram apresentados como garantidos?
- O custo de manutenção não foi presumido como contrato obrigatório?
- A sustentabilidade financeira foi avaliada sem comprometer a identidade da Larmonia?

Não apresentar estimativas como propostas comerciais vinculantes.

---

# 25. LIMITES DA AUTORIZAÇÃO

Permitido:

- Ler código.
- Consultar documentação.
- Pesquisar preços públicos.
- Comparar fornecedores.
- Estimar horas.
- Projetar custos.
- Elaborar cenários.
- Produzir documentação.
- Registrar recomendações.

Proibido:

- Alterar código.
- Criar serviços.
- Executar testes com dados reais.
- Criar banco físico.
- Gerar SQL definitivo.
- Executar migrations.
- Implementar autenticação.
- Integrar a API.
- Contratar serviços.
- Autorizar despesas.
- Implantar.
- Homologar.
- Enviar mensagens externas.

Preservar:

- Marco `71796a1`.
- As 38 entidades.
- Matriz das 24 D-PD.
- Governança Oficial v1.1.
- Requisitos de backend v1.1.
- MIL.
- Telas Stitch aprovadas.
- B28-S01 e B28-CON em P2.
- Inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12.
- Parecer B da B2.8.
- Marcos H1 a H5 não homologados.

---

# 26. ENCERRAMENTO

Executar integralmente a Etapa 4 dentro do escopo autorizado.

Não solicitar autorização intermediária para análises técnicas já abrangidas por este comando.

Não transformar recomendações em decisões aprovadas.

Ao concluir:

1. Entregar o pacote documental.
2. Apresentar o relatório executivo.
3. Identificar os custos estimados.
4. Recomendar um cenário.
5. Apresentar as deliberações necessárias.
6. Encerrar a execução.

**Não iniciar automaticamente a Etapa 5 — Aprovação Institucional.**

A Etapa 5 dependerá de avaliação da Lari e autorização expressa da Direção.

---

# DIRETRIZ INSTITUCIONAL FINAL

O dimensionamento deverá permitir que a Larmonia compreenda o investimento necessário para transformar o Portal em uma plataforma operacional.

A análise financeira não poderá se limitar à hospedagem.

Deverá considerar a preservação das Jornadas Musicais, a segurança dos registros, a continuidade dos processos e a autonomia institucional.

Não buscamos a alternativa mais barata a qualquer custo.

Buscamos uma estrutura tecnicamente adequada, financeiramente sustentável e coerente com a identidade da escola.

**A música é o meio. O desenvolvimento humano é o propósito.**
