# D-PD-20 · Etapa 2 · Persistência, integração, infraestrutura e recuperação (E6)

Data: 17/11/2026. **Nenhum banco criado, nenhum SQL, nenhuma chamada à API, nenhum fornecedor escolhido.** Preços: consulta de 17/11/2026 (estudo da D-PD-21, Rodada 7), sempre **no valor de renovação**, nunca no promocional. Câmbio de referência: R$ 5,60.

## 1. Persistência

| Critério | Banco relacional | Banco de documentos |
| --- | --- | --- |
| 38 entidades com relacionamentos (Jornada, titularidade, pedidos, decisões, concessões) | ●●● Integridade referencial nativa | ● Integridade na aplicação |
| Transações (decisão + encaminhamento na mesma operação, ESC-41) | ●●● | ●● |
| Versões só por inclusão; auditoria protegida | ●●● Permissões por tabela | ●● |
| Consultas de acompanhamento (C-01, D-01) | ●●● | ●● |
| Portabilidade | ●●● Com SGBD de código aberto disponível em vários fornecedores | ●● |
| Proximidade com o protótipo (objetos JSON) | ●● | ●●● |

**Recomendação: banco relacional**, preferencialmente um SGBD de código aberto oferecido por vários fornecedores gerenciados, para preservar portabilidade. A escolha do SGBD é da Etapa 3.

### Pontos de modelagem (sem alterar as 38 entidades)

| Ponto | Proposta | Entidades |
| --- | --- | --- |
| Identidade interna × externa | Chaves internas próprias; identificadores do Emusys numa tabela de vínculo de integração, nunca como chave de relacionamento | EN-01, EN-03, EN-34 |
| Titularidade e substituição | Registros com período de validade (início, fim), sem sobrescrever; titular atual derivado da data | EN-08, EN-09 |
| Versões | Uma tabela de versões por objeto versionado ou tabela genérica de versões; decisão na Etapa 3 | EN-11, 12, 14, 15, 20, 21 |
| C2 separado | Fundamentação de decisões e situações sensíveis em estrutura própria, com acesso só por operação específica | EN-20, EN-35 |
| Chaves textuais do protótipo | `decision:<id>` e `access:<nome>` viram entidades explícitas | EN-20, EN-22 |
| Pendências | D-PD-04, 08, 09 e 19 antes da modelagem definitiva; vínculos com o Emusys depois das respostas | |

## 2. Integração com o Emusys

### Sincronização

| Alternativa | Descrição | Avaliação |
| --- | --- | --- |
| SI-1 · Releitura agendada | Rotina no servidor lê as listagens paginadas (cursor, até 50 por página), compara com a última leitura e registra diferenças | **Viável com o que está documentado**. Não depende de histórico, webhooks ou consulta incremental |
| SI-2 · Consulta na hora | Cada tela consulta o Emusys ao abrir | **Descartada**: viola a continuidade (RA-11), consome o limite e expõe dados excedentes a cada acesso |
| SI-3 · Incremental ou por eventos | Só alterações, por filtro de data ou webhook | **Não confirmada** (pergunta 8). Evolução futura de SI-1 |

**Recomendação: SI-1**, com área de preparação (os dados chegam, são reduzidos ao mínimo e conferidos) antes de alterar o cadastro de referência do Portal. As divergências vão para a C-10. Uma falha mantém a última leitura válida, com indicação de defasagem.

### Limite de 60 requisições por minuto

| Volume hipotético de matrículas | Páginas (50 por página) | Tempo mínimo |
| ---: | ---: | --- |
| 300 | 6 | menos de 1 minuto |
| 1.000 | 20 | menos de 1 minuto |
| 3.000 | 60 | cerca de 1 minuto |

[Inferência] O volume das listagens de matrículas não é problema. O de aulas (`GET /aulas`) é desconhecido e pode ser maior; a rotina deve respeitar o limite com espaçamento e retomada.

**IP compartilhado:** se o limite for por IP (pergunta 12), uma plataforma gerenciada com IPs compartilhados pode dividir a cota com outros clientes. Mitigações:

- executar a rotina num servidor com IP próprio, como uma VPS (IP dedicado típico do serviço; a confirmar);
- contratar IP fixo da plataforma (exemplo: US$ 100/mês por projeto no plano Pro da Vercel, cerca de R$ 560, o que estoura a referência de R$ 500);
- confirmar antes com o fornecedor.

### Outras garantias

- Token só no servidor, em cofre de segredos.
- Leitura apenas.
- Descarte de CPF, endereço, anamnese e dados financeiros na entrada, inclusive em logs (VJ-19).
- Nenhum relacionamento definitivo dependente de identificadores externos antes das respostas.

## 3. Infraestrutura

| Alternativa | Componentes | Infraestrutura mensal (renovação) | Manutenção relativa | Dados no Brasil | Portabilidade |
| --- | --- | --- | --- | --- | --- |
| IN-1 · Gerenciada | Aplicação em plataforma gerenciada; banco gerenciado (São Paulo); cópias gerenciadas | ≈ R$ 314 | Baixa | Banco sim; aplicação a verificar | Média |
| IN-2 · Híbrida | Aplicação em VPS; banco gerenciado (São Paulo) | ≈ R$ 262 | Média (servidor da aplicação) | Banco sim; VPS no data center brasileiro declarado | Boa |
| IN-3 · Autogerenciada | Aplicação e banco em VPS (produção + homologação) | ≈ R$ 138 | **Alta** (banco, cópias, segurança) | Data center brasileiro declarado | Boa |

Pela mesma lógica da D-PD-21, **IN-3 tem a menor infraestrutura e o maior custo total**, por causa da manutenção. IN-2 resolve naturalmente o IP próprio para a rotina do Emusys.

**Ambientes:** desenvolvimento local; testes e homologação com dados fictícios; produção. Nenhum dado real fora da produção (RQ-34).

**Monitoramento:** disponibilidade, erros (sem dados pessoais nos registros de erro) e eventos de segurança (RQ-23). Os planos gratuitos consultados servem para começar; o uso comercial de um deles não está confirmado.

**Condicionantes:** localização (VJ-14) e contratos (VJ-07) antes da escolha. Nenhuma contratação autorizada.

## 4. Backup e recuperação: objetivos possíveis (para deliberação futura)

| Opção | RPO (perda máxima) | RTO (tempo de volta) | Como | Custo adicional estimado |
| --- | --- | --- | --- | --- |
| RR-1 | 24 h | 1 dia útil | Cópia diária gerenciada (7 dias) + cópia externa semanal | ≈ R$ 0 a 10/mês |
| **RR-2** | **1 h** | **4 h** | RR-1 + **exportação lógica a cada hora** para armazenamento externo cifrado; restauração ensaiada | ≈ R$ 10 a 30/mês de armazenamento + horas de manutenção para ensaios |
| RR-3 | Minutos | 1 h | Recuperação a um ponto no tempo (complemento gerenciado, ≈ US$ 100/mês, cerca de R$ 560; ou arquivamento contínuo próprio em VPS, barato em infraestrutura e caro em manutenção) | ≈ R$ 560/mês gerenciado |

[Inferência] **RR-2 é a candidata mais proporcional.** Os registros de aula são feitos ao longo do dia, e perder um dia inteiro seria grave para a Jornada. O banco é pequeno, então exportações frequentes são baratas. Isso mostra que uma perda máxima abaixo de 24 h **não exige** o cenário C. A decisão é da Direção (D-PD-21).

Em todas as opções: cópias no mesmo nível de proteção dos dados, restauração testada (RQ-22) e localização das cópias sujeita à VJ-14.

## 5. Custo total de propriedade: leitura preliminar

| Componente | Situação |
| --- | --- |
| Infraestrutura recorrente | IN-2 ou IN-1 (R$ 262 a 314) + RR-2 (até R$ 30): dentro da referência de R$ 500 |
| Manutenção | A arquitetura A+C reduz horas; valor na Etapa 4; referência de R$ 1.000 sem obrigação de contrato mensal |
| Desenvolvimento e implantação | Etapa 4, com base nas 42 operações e no esforço relativo do E3 |
| Riscos de custo | Câmbio; IP fixo, se necessário; crescimento de aulas sincronizadas; consumo acima do crédito mensal da plataforma |
