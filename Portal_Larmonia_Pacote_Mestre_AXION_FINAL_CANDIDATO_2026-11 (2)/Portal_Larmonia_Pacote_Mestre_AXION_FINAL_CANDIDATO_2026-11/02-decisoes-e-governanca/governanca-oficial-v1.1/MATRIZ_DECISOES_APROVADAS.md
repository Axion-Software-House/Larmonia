# Matriz de decisões institucionais aprovadas · v1.1

Data: 11/11/2026. Fonte normativa: `fonte-normativa/GOVERNANCA_INTEGRADA_PORTAL_LARMONIA_BASE_APROVADA_PARA_V1_1.md`. Base técnica: commit `e099e59`.

## Legenda

| Coluna | Valores |
| --- | --- |
| Situação institucional | APROVADA PELA DIREÇÃO · PENDENTE DE DETALHAMENTO |
| Protótipo | EXISTENTE · PARCIAL · DIVERGENTE · AUSENTE |
| Backend | NECESSÁRIO · NÃO NECESSÁRIO |

## Decisões principais

| ID | Tema | Regra aprovada (síntese) | Situação institucional | Protótipo `e099e59` | Backend | Achados relacionados |
| --- | --- | --- | --- | --- | --- | --- |
| DI-01 | Competências da Direção | Acesso livre e permanente às funcionalidades da Coordenação; atuação ordinária sem justificativa; identificação de pessoa, função, natureza, competência, data, objeto e vínculo; sem impersonação nem planejamento privado; designação formal distinta da atuação cotidiana | APROVADA PELA DIREÇÃO | PARCIAL: atuação e autoria demonstrativa existentes; natureza, competência e vínculo ausentes | NECESSÁRIO | PCD-03, PCD-07 |
| DI-02 | Encaminhamentos institucionais | Decisão da D-02 com providências da Coordenação gera encaminhamento com pedido, Jornada, decisão compartilhável, responsável, prazo, situação, autoria e providências; confirmação explícita de recebimento (Enviado, Recebido, Em andamento, Concluído, Devolvido à Direção); abertura da tela não confirma; informações comuns sem confirmação | APROVADA PELA DIREÇÃO | AUSENTE: decisão não chega à Coordenação | NECESSÁRIO (confirmação, data) | PCD-02 |
| DI-03 | Comunicação direta com professores | Direção orienta diretamente pelas funções C, sem mediação; rótulo "Orientação da Direção"; origem, autoria, data, histórico, situação, responsável pelo próximo passo e destinatário da resposta preservados; C-03 pedagógica distinta da D-02 institucional | APROVADA PELA DIREÇÃO | DIVERGENTE: orientação da Direção rotulada como da Coordenação; próximo passo incoerente | NÃO NECESSÁRIO para o rótulo | PCD-01 |
| DI-04 | Pedidos encerrados | Decisão histórica; reabertura pela Direção ou pela Coordenação com motivo; novo encaminhamento vinculado; nenhuma orientação que exija resposta sem fluxo ativo | APROVADA PELA DIREÇÃO | PARCIAL e DIVERGENTE: decisão histórica e reabertura existem; orientação em pedido encerrado aceita | NÃO NECESSÁRIO | PCD-05 |
| DI-05 | Situações sensíveis | Critérios S1 a S5; urgência não é sensibilidade; classificação da situação, não da pessoa; Professor sinaliza, Coordenação avalia e encaminha, Direção pode abrir diretamente, decide e encerra; professor vê "Em acompanhamento institucional" ou comunicação neutra | APROVADA PELA DIREÇÃO | DIVERGENTE: recorte por prioridade e prazo; sem encaminhamento formal nem visibilidade ao professor | NECESSÁRIO (restrição real) | Pendência D-02 |
| DI-06 | Substituições e acessos extraordinários | Substituição e troca habituais pela Coordenação, sem autorização da Direção; Direção pode realizá-las; acesso além da função, Jornada ou período exige concessão aprovada pela Direção; solicitação da Coordenação ou da Direção; duração isolada não determina concessão; concessão não transfere titularidade | APROVADA PELA DIREÇÃO | PARCIAL: C-14 e titularidade existentes; sem solicitação; divergência temporal D-03 × C-14 | NECESSÁRIO (aplicação do acesso) | PCD-04 |
| DI-07 | Concessões extraordinárias | Objeto próprio com identificador, beneficiário, finalidade compartilhável, justificativa restrita, escopo, Jornadas ou áreas, operações, vigência, solicitante, aprovador, situação, versões e histórico; concessões simultâneas; homônimos separados; competências exclusivas da Direção só por designação formal; backend aplica as permissões | APROVADA PELA DIREÇÃO | DIVERGENTE: modelo `access:<nome>` | NECESSÁRIO | PCD-08 |
| DI-08 | Informações restritas | Categorias A, B, C1, C2, C3, D, E com acesso da Direção aprovado; finalidade declarada não é pedido à Coordenação; gestão da Formação acessível; C3 não substitui a LGPD | APROVADA PELA DIREÇÃO | PARCIAL: restrições só de interface | NECESSÁRIO | AUD-15 |
| DI-09 | Autoria e responsabilidade | Quatro princípios; doze papéis distintos; sem autoria presumida pelo titular; "Autoria não informada"; sem reescrita | APROVADA PELA DIREÇÃO | PARCIAL: AUD-22 aberto em C-01, C-07, C-08 Evolução | NECESSÁRIO (papéis com identificadores) | PCD-06, PCD-14, AUD-22 |
| DI-10 | Auditoria e rastreabilidade | Trilha protegida contra alterações retroativas; eventos com usuário, função, competência, ação, objeto, data do servidor e versões; registro pedagógico distinto do evento técnico; vedado uso para rankings | APROVADA PELA DIREÇÃO | AUSENTE: D-04 demonstrativa | NECESSÁRIO | PCD-16 |
| Compl. | Núcleo Singular | Participação plena da Direção (acessar, acompanhar, discutir, orientar, registrar, decidir), sem autorização nem designação; colaboração da MIL preservada; suporte não é nível musical | APROVADA PELA DIREÇÃO | EXISTENTE na navegação transversal; natureza e competência ausentes | NECESSÁRIO (autoria) | |
| Compl. | Confirmação de recebimento | Ver DI-02 | APROVADA PELA DIREÇÃO | AUSENTE | NECESSÁRIO | PCD-02 |
| Compl. | Visibilidade ao professor | Ver DI-05 | APROVADA PELA DIREÇÃO | AUSENTE | NÃO NECESSÁRIO para o rótulo | |

## Pendências de detalhamento

| Nº | Tema | Situação |
| --- | --- | --- |
| 1 | Orientações simultâneas com destinatários ou finalidades diferentes | PENDENTE DE DETALHAMENTO |
| 2 | Segregação entre solicitante e aprovador de concessões | PENDENTE DE DETALHAMENTO |
| 3 | Conflitos de interesse | PENDENTE DE DETALHAMENTO |
| 4 | Política operacional de exportações | PENDENTE DE DETALHAMENTO |
| 5 | Estados, transições e validações dos novos objetos | PENDENTE DE DETALHAMENTO |
| 6 | Proteção e retenção de informações | PENDENTE DE DETALHAMENTO |
| 7 | Contrato técnico com a API Emusys | PENDENTE DE DETALHAMENTO |
| 8 | Nomenclatura, experiências, Recital e acessibilidade (AUD-10, 11, 12, 13, 21) | PENDENTE DE DETALHAMENTO |

## Regras anteriores mantidas

| Regra | Origem | Situação |
| --- | --- | --- |
| A Coordenação não acessa a área da Direção | `codigo/docs/PERMISSOES-E-ENTREGA.md` | Mantida (DI-01, restrições preservadas) |
| A Direção opera as demais áreas, exceto o perfil do professor e os planejamentos privados | Idem | Mantida e ampliada pela DI-01 |
| Em produção, a Direção recebe as permissões da Coordenação sem trocar de conta | `codigo/docs/REVISAO-DIRECAO.md` | Compatível com a DI-01 |
| Ministrante é atribuição por formação | Idem | Mantida; ver DI-08, categoria D |
| Base Musical é núcleo, não modalidade | `codigo/docs/ITEM-2-CONTEUDO-INSTITUCIONAL.md` | Mantida |
