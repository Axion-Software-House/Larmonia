# D-PD-20 · Etapa 1 · Dependências, riscos e decisões que aguardam o Emusys (itens 5 e 6)

Data: 17/11/2026. **Nenhuma pendência foi concluída por inferência técnica.**

## 1. Matriz de dependências

**Colunas de etapa:** E2 = alternativas; E3 = proposta; E4 = dimensionamento; Apr = aprovação da D-PD-20. "Bloqueia" significa que a etapa não pode ser concluída sem o item; "Condiciona" significa que pode avançar com hipótese declarada.

| Dependência | Tipo | Módulos | E2 | E3 | E4 | Apr | Responsável |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Respostas do Emusys (15 perguntas) | Fornecedor | M2, M13, M9 | Condiciona | Condiciona | Condiciona | **Bloqueia** | Direção (autorizar envio) |
| VJ-14 · Localização dos dados | Jurídica | Infraestrutura | Condiciona | **Bloqueia a escolha de infraestrutura** | Condiciona | **Bloqueia** | Advogado |
| VJ-07 · Fornecedores | Jurídica | Infraestrutura | Condiciona | Condiciona | Condiciona | **Bloqueia** (antes de contratar) | Advogado |
| VJ-01 a 05, 12, 16, 17, 19 | Jurídica | Todos | | Condiciona | | **Bloqueia** | Advogado |
| D-PD-15 · Exportações | Institucional | M1, M8 | | Condiciona | | **Bloqueia** | Direção |
| PDV-03 · Contatos dos responsáveis | Institucional | M2, M1 | | Condiciona | | **Bloqueia** | Direção |
| D-PD-16 · Proteção de dados | Institucional e jurídica | Todos | | Condiciona | | **Bloqueia** | Direção |
| D-PD-18 · Fonte de dados | Institucional e fornecedor | M2, M13 | Condiciona | Condiciona | | **Bloqueia** | Direção |
| PS-06 C1 e C2 · Atos | Institucional | M1, M8 | | Condiciona | | **Bloqueia** (configuração de competências) | Direção |
| Canais da R5 | Institucional | M8 | | | | Condiciona | Direção |
| PDV-06 · Configurações | Institucional | M12 | | Condiciona | | **Bloqueia** | Direção |
| D-PD-04, 08, 09, 19 (B1) | Institucional e pedagógica | M3, M4, M7 | | Condiciona | | **Bloqueia o banco definitivo** | Direção, ouvida a Coordenação |
| H3-06 · Tom de voz | Institucional | Textos | | | | Não | Direção |
| RPO e RTO | Institucional | Operação | | Condiciona | **Bloqueia** | **Bloqueia** | Direção (após proposta da E4) |
| Tetos definitivos (D-PD-21) | Institucional | Custos | | | Condiciona | **Bloqueia** | Direção (após a E4) |
| Referência visual Stitch das telas S | Institucional | Interface | | | | Não (implementação) | Direção |

[Inferência] A Etapa 2 (alternativas) pode ser feita inteira agora, com hipóteses declaradas. A Etapa 3 pode ser proposta, mas a escolha de infraestrutura depende da VJ-14. A aprovação depende de quase todos os itens.

## 2. Matriz de riscos

| Id | Risco | Efeito | Mitigação proposta | Etapa |
| --- | --- | --- | --- | --- |
| RA-R01 | Respostas do Emusys demorarem ou não virem | Atraso na aprovação; integração incerta | Camada isolada; identificadores internos; modo de operação sem integração; autorizar o envio logo | E2, E3 |
| RA-R02 | Token do Emusys com permissão de escrita | Alteração indevida de dados administrativos | Módulo isolado, só leitura no código, segredo guardado no servidor; pedir token só de leitura (pergunta 11) | E3 |
| RA-R03 | [Inferência] Limite de 60 requisições por minuto contado por IP | Em hospedagem com IP compartilhado, outras aplicações podem consumir o limite | Depende da pergunta 12; considerar na escolha de hospedagem | E2 |
| RA-R04 | Dados excedentes da API (CPF, saúde, financeiro) | Vazamento por logs ou backups | Descarte na entrada; logs sem corpo de resposta; VJ-19 | E3 |
| RA-R05 | Migrar regras de domínio escritas para o navegador | Divergência entre protótipo e plataforma | Usar os testes do protótipo como especificação; portar regras para o servidor | E3 |
| RA-R06 | Gravações espalhadas nas telas | Retrabalho alto ou regras esquecidas | Inventário de operações de escrita por tela antes da E3 | E2 |
| RA-R07 | Mudança do modo de publicação (exportação estática) | Retrabalho de rotas e carregamento | Comparar alternativas na E2 sem descartar o código de interface | E2 |
| RA-R08 | Autorização implementada só na interface | Exposição de C1, C2 e situações sensíveis | Autorização no servidor desde o primeiro módulo; testes negativos RQ-29 e RQ-30 | E3 |
| RA-R09 | Custos acima das referências | Pressão para reduzir segurança | Divergência apresentada à Direção (D-PD-21); não reduzir requisitos essenciais | E4 |
| RA-R10 | Dependência de um único profissional | Perda de acesso e de conhecimento | Contas da escola; documentação exigida em contrato (modelo combinado) | E4 |
| RA-R11 | Fornecedor no exterior sem enquadramento jurídico | Impedimento legal tardio | VJ-14 e VJ-07 antes da escolha | E3 |
| RA-R12 | Backup sem restauração testada | Perda de registros "que não se apagam" | Restauração testada como critério (RQ-22) | E4 |
| RA-R13 | Telas S sem referência Stitch | Pressão para usar o visual antigo | Pedir referência visual antes da implementação | Implementação |
| RA-R14 | Estado com campos abertos e chaves textuais | Modelagem incompleta | Modelo lógico explícito a partir das 38 entidades (BD-02) | E3 |

## 3. Decisões que aguardam o Emusys (item 6)

### 3.1 Podem ser tomadas agora (independem das respostas)

| Decisão | Fundamento |
| --- | --- |
| Integração como módulo isolado no servidor, só leitura, token fora do navegador | D-PD-22; RA-10 |
| Identificadores internos próprios para pessoa, Jornada e registros; identificadores do Emusys guardados como **referência externa** (vínculo de integração, EN-34), sem servir de chave dos relacionamentos internos | RQ-18; autorização, seção 4 |
| Sincronização por releitura paginada dentro do limite publicado, com possibilidade de evoluir para consulta incremental | Funciona com ou sem a pergunta 8 |
| Descarte de campos excedentes na entrada | RA-06 |
| Divergência como inconsistência a conciliar (C-10) | RA-12 |
| Operação sem o Emusys: registros pedagógicos continuam; dados cadastrais ficam na última versão sincronizada, com indicação de defasagem | RA-11 |
| Autenticação própria do Portal | RA-01 |

### 3.2 Precisam aguardar o fornecedor

| Pergunta | Decisão que depende dela |
| --- | --- |
| 1 · Identificadores de aluno e pessoa | Chave de vínculo pessoa-matrícula-Jornada (EN-01, EN-03, EN-34) |
| 2 · Identificador do professor | Vínculo professor-usuário e titularidade inicial (EN-05, EN-08) |
| 3 · Instrumento, disciplina, curso | Definição operacional de Jornada a partir da matrícula (EN-02) |
| 4 · Responsável legal ou financeiro | Origem do responsável (EN-04); depende também da PDV-03 |
| 5 a 7 · Histórico e substitutos | Verificação da PDV-02 (titularidade combinada); origem das substituições |
| 8 · Consulta incremental e webhooks | Frequência e custo da sincronização |
| 9 · Seleção de campos | Esforço de minimização (VJ-19) |
| 10 · Versão e autenticação da API | Detalhe técnico do conector |
| 11 · Token só de leitura | Risco residual RA-R02 |
| 12 · Limite por IP ou por token | Restrições de hospedagem (RA-R03) |
| 13 · Ambiente de testes | Estratégia de testes da integração sem dados reais |
| 14 · Papel no tratamento e hospedagem | VJ-08, VJ-14; cláusulas |
| 15 · Histórico de chamadas | Auditoria da integração |

**Envio da mensagem: ainda não autorizado.** Nome, função e e-mail do remetente continuam pendentes.
