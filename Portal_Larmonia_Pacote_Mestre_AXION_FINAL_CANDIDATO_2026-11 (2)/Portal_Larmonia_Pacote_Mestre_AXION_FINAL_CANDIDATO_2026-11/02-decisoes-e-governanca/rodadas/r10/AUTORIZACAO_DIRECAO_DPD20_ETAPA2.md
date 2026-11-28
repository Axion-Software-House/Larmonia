# Autorização da Direção · D-PD-20, Etapa 2 (cópia literal)

Texto recebido em 17/11/2026, reproduzido sem edição a partir da linha seguinte.

---

# PORTAL LARMONIA
## FASE B2 — PLANO DIRETOR
### D-PD-20 — ETAPA 2 | INVENTÁRIO DE ESCRITAS E COMPARAÇÃO DE ALTERNATIVAS ARQUITETURAIS

**Natureza:** autorização expressa para análise técnica, levantamento de operações e comparação arquitetural.

**Responsável técnico-documental:** Claude  
**Autoridade decisória:** Direção da Escola de Música Larmonia  
**Avaliação institucional:** Lari — Diretora Geral Institucional

---

# 1. AUTORIZAÇÃO E CONTEXTO

A Direção autoriza o início da **Etapa 2 da D-PD-20 — Arquitetura Operacional**, exclusivamente para análise técnica, inventário, comparação de alternativas e elaboração de recomendações.

A Etapa 1 — Levantamento Arquitetural foi avaliada favoravelmente pela Lari.

A entrega anterior corresponde ao pacote:

`Portal_Larmonia_DPD20_Etapa1_Levantamento_Arquitetural_2026-11.zip`

SHA-256 informado:

`027bf74b3a46f020ca5d8db9b9c2ace0f4984661552807d59173bad70c185ada`

A D-PD-20 encontra-se em estado:

**Em planejamento autorizado.**

A Etapa 2 deverá utilizar os resultados da Etapa 1 e os documentos oficiais da Fase B2 como referência.

Não reiniciar o planejamento.

Não repetir levantamentos já concluídos, exceto quando necessário para verificar evidências ou aprofundar uma lacuna identificada.

---

# 2. PRINCÍPIO DE PRESERVAÇÃO

O levantamento confirmou que o Portal Larmonia ainda é um protótipo funcional de alta fidelidade.

Atualmente:

- O projeto utiliza Next.js, React e TypeScript.
- A publicação é estática.
- Os registros são armazenados na sessão do navegador.
- As regras de domínio estão organizadas principalmente em `src/domain`.
- Não existe servidor de aplicação operacional.
- Não existe banco de dados compartilhado.
- Não existe autenticação real.
- Não existe autorização verificada no servidor.
- Não existe integração operacional com o Emusys.
- Os registros de auditoria ainda são demonstrativos.

Portanto, a Etapa 2 não deverá tratar o projeto como uma plataforma com backend já implementado.

### Fonte de verdade funcional

Preservar:

- Regras de negócio existentes.
- Contratos funcionais.
- Testes.
- Estados.
- Relacionamentos conceituais.
- Regras pedagógicas.
- Requisitos de backend v1.1.
- Governança Oficial v1.1.
- Documentação da Fase B2.

### Fonte de verdade visual

Preservar as telas finais aprovadas do Stitch.

As interfaces existentes poderão ser reaproveitadas ou tecnicamente reorganizadas, desde que a arquitetura proposta não comprometa sua fidelidade visual.

**Não propor o retorno ao visual anterior por conveniência de implementação.**

---

# 3. PRIMEIRA ATIVIDADE — INVENTÁRIO DAS OPERAÇÕES DE ESCRITA

Esta é a primeira atividade obrigatória da Etapa 2.

O levantamento anterior identificou operações de gravação distribuídas em aproximadamente 12 componentes de interface.

É necessário compreender todas essas operações antes de propor como serão transferidas para o servidor.

## 3.1 Inspeção do código

Examinar sistematicamente o repositório no marco funcional:

`71796a1`

Identificar operações como:

- Criação de registros.
- Atualização.
- Versionamento.
- Alteração de estados.
- Encaminhamentos.
- Decisões institucionais.
- Mudanças de titularidade.
- Registro de participação.
- Criação de orientações.
- Registros de nivelamento.
- Registros de experiências.
- Operações de concessão.
- Registros de auditoria.
- Exclusões aparentes, arquivamentos e encerramentos.
- Gravações em `sessionStorage`.
- Alterações de dados demonstrativos.

Não limitar a investigação às funções chamadas `update` e `saveRecord`.

Identificar também escritas indiretas, efeitos de estado, alterações de objetos compartilhados e persistências realizadas por outros mecanismos.

## 3.2 Matriz de operações

Para cada operação identificada, registrar:

| Campo | Informação necessária |
|---|---|
| Identificador | Código único da operação no inventário |
| Tela | Local onde a operação acontece |
| Arquivo | Caminho no repositório |
| Função | Nome da função responsável |
| Ação | Criar, atualizar, versionar, encaminhar, encerrar etc. |
| Dados envolvidos | Entidades ou objetos afetados |
| Ator | Perfil que executa |
| Competência | Regra institucional aplicável |
| Validação | Regra necessária antes da gravação |
| Dependências | Outras informações ou registros |
| Auditoria | Eventos que precisam ser registrados |
| Concorrência | Riscos de edição simultânea |
| Testes existentes | Evidências funcionais disponíveis |
| Destino futuro | Serviço ou responsabilidade arquitetural proposta |
| Situação | Comprovada no código, inferida ou pendente de validação |

Não inventar comportamentos não encontrados.

Quando existir divergência entre o protótipo e os documentos aprovados, registrar a divergência sem alterar o código.

---

# 4. CLASSIFICAÇÃO DAS ESCRITAS

Classificar as operações em três grupos.

### A — Escritas institucionais persistentes

Registros que deverão permanecer disponíveis entre usuários, sessões e dispositivos.

Exemplos possíveis:

- Registros pedagógicos.
- Decisões institucionais.
- Histórico de titularidade.
- Orientações.
- Concessões.
- Auditoria.

### B — Estados locais legítimos

Informações que poderão permanecer no navegador sem comprometer a persistência institucional.

Exemplos possíveis:

- Preferências visuais.
- Estado temporário de navegação.
- Campos ainda não submetidos.

### C — Operações que exigem decisão

Casos em que ainda não está claro se o dado deve ser persistente, temporário ou derivado.

Para cada caso do grupo C, apresentar a dúvida e a recomendação técnica.

Não converter automaticamente todo uso de `sessionStorage` em gravação no banco.

---

# 5. SEGUNDA ATIVIDADE — COMPARAÇÃO DAS ARQUITETURAS

Somente depois do inventário das escritas, iniciar a comparação arquitetural.

Analisar pelo menos três alternativas.

## Alternativa A — Aplicação integrada com servidor

Frontend e backend organizados no mesmo projeto, com serviços de aplicação, persistência e regras de autorização no servidor.

## Alternativa B — Frontend separado e API própria

Interfaces independentes de uma API responsável pelas regras de negócio, autenticação, autorização e persistência.

## Alternativa C — Serviços gerenciados com regras protegidas no servidor

Utilização de serviços gerenciados para banco de dados, identidade e infraestrutura, preservando a aplicação das regras institucionais em componentes confiáveis do lado do servidor.

Essas alternativas são categorias de arquitetura para comparação.

Não representam escolha antecipada de fornecedor.

Avaliar também combinações quando fizerem sentido, identificando claramente quais responsabilidades pertencem a cada componente.

---

# 6. CRITÉRIOS DE COMPARAÇÃO

Comparar as alternativas considerando:

1. Reaproveitamento do código existente.
2. Preservação da fidelidade visual do Stitch.
3. Segurança.
4. Autenticação e autorização.
5. Persistência compartilhada.
6. Versionamento.
7. Auditoria.
8. Controle de concorrência.
9. Integração com Emusys.
10. Manutenção.
11. Complexidade de desenvolvimento.
12. Facilidade de testes.
13. Recuperação de dados.
14. Escalabilidade proporcional.
15. Custos recorrentes.
16. Dependência de fornecedores.
17. Portabilidade.
18. Continuidade institucional.

Não recomendar uma solução apenas porque ela é mais simples ou popular.

O critério central é sua capacidade de sustentar os requisitos aprovados com segurança e sustentabilidade.

---

# 7. AUTENTICAÇÃO E AUTORIZAÇÃO

Comparar alternativas para identidade e controle de acesso.

O Portal deverá operar com autenticação própria, independente do login do Emusys.

A autorização deverá considerar:

- Função institucional.
- Operação.
- Objeto.
- Jornada.
- Período de titularidade.
- Categorias de informação.
- Concessões.
- Designações.
- Impedimentos.
- Histórico de responsabilidades.

Comparar modelos em que a autorização é aplicada:

**A.** Na camada de aplicação.

**B.** Na camada de banco de dados.

**C.** Em ambas, com responsabilidades complementares.

Examinar as implicações para segurança, testes, manutenção e auditoria.

**Não tratar a ocultação de botões como mecanismo suficiente de autorização.**

---

# 8. AUDITORIA, VERSIONAMENTO E CONCORRÊNCIA

Avaliar alternativas para garantir:

- Identificadores estáveis.
- Autoria real.
- Data e hora do servidor.
- Histórico de versões.
- Preservação de registros anteriores.
- Controle de alterações concorrentes.
- Rastreamento de decisões institucionais.
- Registro de consultas restritas.
- Proteção contra alterações não autorizadas.
- Recuperação e continuidade.

Considerar os testes e contratos funcionais existentes como especificações.

O princípio institucional de preservação histórica deverá ser compatibilizado com as regras jurídicas aplicáveis de retenção e tratamento de dados.

Não presumir retenção ilimitada sem validação.

---

# 9. BANCO DE DADOS E PERSISTÊNCIA

A comparação deverá considerar a necessidade de um banco de dados compartilhado, capaz de sustentar relacionamentos e histórico.

Preservar as 38 entidades preliminares.

Analisar:

- Adequação de bancos relacionais.
- Integridade referencial.
- Modelagem de vínculos.
- Versionamento.
- Transações.
- Concorrência.
- Auditoria.
- Controle de acesso.
- Cópias de segurança.
- Recuperação.
- Portabilidade.

É permitido produzir modelos comparativos e diagramas conceituais.

Não gerar SQL definitivo.

Não criar o banco físico.

Não modificar as entidades aprovadas ou preliminares.

---

# 10. INTEGRAÇÃO COM EMUSYS

As respostas do fornecedor continuam pendentes.

A Etapa 2 deverá considerar os requisitos já estabelecidos:

- Integração isolada no servidor.
- Operações inicialmente somente de leitura.
- Credenciais protegidas.
- Identificadores internos próprios.
- Referências externas ao Emusys.
- Sincronização controlada.
- Tratamento de divergências.
- Minimização de dados.
- Continuidade operacional durante indisponibilidade do fornecedor.

Comparar alternativas de sincronização compatíveis com a documentação disponível.

Não presumir histórico, webhooks ou consulta incremental ainda não confirmados.

Não consolidar a modelagem definitiva de vínculos dependentes da resposta do Emusys.

Registrar os impactos potenciais do limite de 60 requisições por minuto e da possibilidade de compartilhamento de IP na hospedagem.

Não realizar chamadas autenticadas à API.

---

# 11. INFRAESTRUTURA, BACKUP E RECUPERAÇÃO

Comparar alternativas de infraestrutura, sem escolher fornecedor definitivamente.

Considerar:

- Serviços gerenciados.
- Servidor autogerenciado.
- Modelos híbridos.
- Hospedagem da aplicação.
- Banco de dados.
- Autenticação.
- Backups.
- Monitoramento.
- Ambientes separados.
- Recuperação.
- Segurança.
- Portabilidade.

Avaliar diferentes objetivos possíveis de:

**RPO — Perda máxima de dados.**

**RTO — Tempo de recuperação do serviço.**

Apresentar custos e implicações de cada alternativa.

A localização dos dados e a contratação de fornecedores deverão permanecer condicionadas às validações jurídicas aplicáveis.

---

# 12. SUSTENTABILIDADE FINANCEIRA

Utilizar as referências preliminares aprovadas pela Direção:

- Cenário B como preferência inicial de estudo.
- R$ 500 mensais para infraestrutura.
- R$ 1.000 mensais para manutenção técnica.
- Modelo combinado de contratação.

Não tratar esses valores como tetos definitivos.

Não assumir contratação mensal obrigatória de manutenção.

Comparar as alternativas também por custo total de propriedade, considerando:

- Infraestrutura.
- Desenvolvimento.
- Implantação.
- Manutenção.
- Segurança.
- Backups.
- Monitoramento.
- Dependência técnica.
- Custos de migração.
- Riscos operacionais.

Não apresentar preço promocional como custo permanente.

Não reduzir requisitos de segurança para adequar artificialmente o projeto às referências.

---

# 13. TELAS COMPARTILHADAS S-01 A S-10

A Etapa 1 identificou que essas telas integram a V1.0, mas ainda não possuem referência visual final do Stitch.

Nesta etapa:

1. Identificar os estados funcionais que cada tela deverá representar.
2. Relacionar cada estado aos requisitos de autenticação, autorização, erro, concorrência e recuperação.
3. Identificar os componentes compartilháveis existentes.
4. Documentar dependências da futura aprovação visual.

Não criar nem modificar as telas.

Não reproduzir automaticamente o visual antigo.

O desenvolvimento visual deverá ser autorizado e validado separadamente, antes da implementação correspondente.

---

# 14. DECISÕES PENDENTES

Manter claramente identificadas as dependências que continuam abertas:

- D-PD-15.
- PDV-03.
- D-PD-16.
- D-PD-18.
- PS-06 C1 e C2.
- PDV-06.
- D-PD-04, 08, 09 e 19.
- RPO e RTO.
- Tetos financeiros definitivos.
- Respostas do Emusys.
- Validações jurídicas específicas ainda não documentadas.

Essas pendências não impedem a comparação de alternativas.

Não resolvê-las por inferência técnica.

---

# 15. ENTREGÁVEIS DA ETAPA 2

Produzir:

**E1 — Inventário completo das operações de escrita.**

Com rastreabilidade até o código, as telas, os contratos funcionais e os testes.

**E2 — Classificação das operações de persistência.**

Separando dados institucionais, estados locais e decisões pendentes.

**E3 — Comparação das alternativas de arquitetura.**

Incluindo vantagens, limitações, riscos, dependências e custos relativos.

**E4 — Comparação de autenticação e autorização.**

Com avaliação das responsabilidades entre aplicação e banco.

**E5 — Proposta de auditoria, versionamento e concorrência.**

Sem implementação.

**E6 — Comparação de persistência, integração e infraestrutura.**

Incluindo Emusys, backup, recuperação e segurança.

**E7 — Mapa funcional das telas S-01 a S-10.**

Sem criação visual.

**E8 — Relatório executivo consolidado.**

O relatório deverá apresentar:

- Principais descobertas.
- Riscos de retrabalho.
- Alternativas analisadas.
- Comparação objetiva.
- Recomendação técnica preliminar.
- Dependências ainda abertas.
- Elementos necessários para a Etapa 3.
- Impactos preliminares no esforço de desenvolvimento.

Evitar documentação redundante.

---

# 16. CRITÉRIOS DE QUALIDADE

Antes de concluir, verificar:

1. Todas as operações de escrita relevantes foram identificadas?
2. Cada operação possui referência verificável no código?
3. As regras funcionais existentes foram preservadas?
4. As alternativas foram comparadas com critérios equivalentes?
5. As decisões institucionais pendentes foram respeitadas?
6. A proteção de dados foi considerada desde a arquitetura?
7. A continuidade da Jornada Musical permanece garantida?
8. A recomendação preserva a possibilidade de evolução?
9. Os custos foram tratados de forma realista?
10. As hipóteses estão claramente diferenciadas dos fatos?

Não apresentar uma arquitetura como aprovada apenas porque foi tecnicamente recomendada.

---

# 17. CONTROLE DE ESCOPO

Esta autorização permite exclusivamente leitura, inventário, análise, comparação e documentação.

Não realizar:

- Alterações no código.
- Refatoração.
- Criação de serviços.
- Implementação de autenticação.
- Criação do banco.
- SQL definitivo.
- Migrations.
- Alteração das telas.
- Integração operacional.
- Testes com dados reais.
- Contratação.
- Implantação.
- Homologação.
- Envio de comunicações externas.

Preservar:

- Marco funcional `71796a1`.
- As 38 entidades preliminares.
- Matriz oficial das 24 D-PD.
- Governança Oficial v1.1.
- MIL.
- Requisitos de backend v1.1.
- B28-S01 e B28-CON em P2.
- Inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12.
- Parecer B da B2.8.
- Marcos H1 a H5 não homologados.

A D-PD-20 permanece em planejamento autorizado.

---

# 18. SEQUÊNCIA DE EXECUÇÃO

**Primeiro:** inventariar todas as operações de escrita.

**Segundo:** classificar persistência institucional, estado local e casos pendentes.

**Terceiro:** comparar as alternativas arquiteturais.

**Quarto:** aprofundar autenticação, autorização, auditoria e versionamento.

**Quinto:** comparar persistência, integração, infraestrutura e recuperação.

**Sexto:** mapear os requisitos das telas compartilhadas.

**Sétimo:** produzir uma recomendação técnica preliminar para a Etapa 3.

**Oitavo:** apresentar o relatório executivo e o pacote documental.

Encerrar a execução após a entrega.

**Não iniciar automaticamente a Etapa 3.**

---

# DIRETRIZ FINAL

O Portal Larmonia deverá evoluir de um protótipo funcional para uma plataforma institucional operacional, preservando o trabalho já realizado.

A arquitetura precisa garantir que:

- Os registros pedagógicos sejam persistentes e seguros.
- A Jornada Musical tenha continuidade.
- Os professores trabalhem com clareza.
- A Coordenação acompanhe com responsabilidade.
- A Direção exerça suas competências institucionais.
- Os dados sejam protegidos.
- As interfaces mantenham a identidade visual aprovada.
- A plataforma seja sustentável e evolutiva.

A tecnologia deverá servir à experiência pedagógica, nunca condicioná-la indevidamente.

**A música é o meio. O desenvolvimento humano é o propósito.**
