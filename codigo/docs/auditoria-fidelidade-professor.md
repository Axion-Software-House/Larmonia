# Auditoria de fidelidade das telas P — 14/09/2026

## Base e limites da conferência

Foram lidos os 17 protótipos HTML em `referencias-aprovadas`, comparados com as funções de tela integradas e com as decisões posteriores visíveis na conversa. A busca de contexto recuperou aprovações P-02/P-03/P-04 e a entrada do relatório por Pendências. Não recuperou um registro explícito final da aprovação visual P-13: para essa composição, a evidência é o arquivo p13-topicos-visiveis.html. O arquivo anterior de conferência não deve ser interpretado como validação visual completa.

Esta auditoria compara composição e código. Os testes executam as rotas e regras em ambiente simulado, sem navegador. Não equivalem a testes visuais ou a validação de produção.

## Resultado por tela

| Tela | Evidência e resultado |
|---|---|
| P-01 | Referência de agenda/atenção/mural preservada com as mudanças visuais posteriores explicitamente solicitadas. Formação MIL é o último cartão, módulo distinto. Recital e encontros mantêm destinos. |
| P-02 | Totais, busca, filtros, Hoje/Todos e agrupamento por data presentes. Ausente da carteira tem encaminhamento próprio. Contagens baseadas em dados demonstrativos, sem Emusys. |
| P-03 | Corrigido: relatório de edição foi inserido indevidamente no bloco Linha do tempo; retirado. Histórico de aulas agora abre filtro Aulas. Linha do tempo abre Todos. Registrar aula é ação principal; apoio/experiência são secundárias. Inconsistência virou link discreto tanto na jornada individual quanto na coletiva. |
| P-04 | Três blocos, presença, observação individual, continuidade e rascunhos presentes; testes cobrem ausência sem atribuição de vivência e versões. Na referência, parte das estratégias/observações era recolhível: a apresentação atual ainda deve ser conferida visualmente. |
| P-05 | Três blocos de revisão e versões presentes. Comparação de versões acessível no histórico após correção desta auditoria. |
| P-06 | Fluxo de dois passos e pedidos por assunto presente. Divergência restante: referência oferece seleção de estratégias e opção Outro; integração usa texto livre. Não declarar fidelidade integral. A referência mais recente permite novos pedidos para necessidades distintas; a restrição antiga de um pedido total por aluno não deve ser reaplicada. |
| P-07 | Indicação e preparação após confirmação separadas; quatro leituras para recital presentes. Testes não validam operação real da Coordenação. |
| P-08 | Leitura por conteúdo e dimensões, sem nível geral; decisão posterior prevalece sobre antiga seleção de nível único. Matrizes carregadas: Violino, Guitarra, Baixo, Teclado, Canto, Piano e Bateria. Violão e Ukulele ausentes. |
| P-09 | Cinco blocos, alerta de devolução e encaminhamento para coordenação presentes. Entrada por Pendências/Rascunhos; não por edição dentro da Linha do tempo. Aprovação e entrega reais dependem do módulo C. |
| P-10 | Substituição autorizada, referências consultivas e registro próprio versionado presentes e testados. |
| P-11 | Pendências por assunto e rascunhos com retomada presentes. O protótipo demonstra devolução de relatório; a abertura de um ciclo novo de relatórios ainda depende da Coordenação. |
| P-12 | Aluno/pedido e retorno presentes. Divergência restante: cartões da referência expõem a orientação e próximo passo; integração exige abrir o assunto/conversa. Avaliar consolidação antes de declarar fidelidade total. |
| P-13 | Corrigido: linha cronológica com tópicos visíveis, autoria disponível, filtro/contagem, substituições identificadas, comparação de versões. Detalhes longos de mapas, relatórios e conversa ficam recolhíveis. Relatórios versionados são consulta histórica, não edição. Datas ausentes deixam de ser inventadas como hoje. |
| P-14 | Formulário, data opcional, encaminhamento administrativo e histórico presentes. O acesso na jornada foi reduzido conforme solicitação atual. |
| P-15 | Foto, conta, preferências, suporte e saída presentes. Autenticação e permissões reais não implementadas neste protótipo. |
| P-16 | Evolução individual por referência, edição e versões presentes; testes cobrem isolamento por criança. |
| P-17 | Deixou de ser tela independente por decisão explícita: orientações integradas na jornada. |
| P-18 | Semana de segunda a sábado, cancelamentos, alertas e acessos contextuais presentes. Regras funcionais testadas, sem integração Emusys. |

## Decisão sobre relatório e histórico

A referência P-13 contém o filtro Relatórios e prevê consulta de versões. Isso não autoriza inserir um botão de elaboração do relatório semestral na ficha ou dentro da linha do tempo. A versão corrigida separa as finalidades: Pendências/Rascunhos para trabalhar o relatório; histórico para consultar o registro versionado e sua situação.

## Pendências explícitas para encerramento

1. Conferência visual real em desktop/celular, incluindo painéis expandidos e retorno.
2. Fidelidade dos seletores de estratégia P-06 e da apresentação das orientações P-12.
3. Matrizes faltantes de Violão e Ukulele, a partir dos documentos oficiais completos.
4. Validação conjunta das dependências do módulo C: ciclos de relatório, aprovação/entrega, Singular e publicação de orientações.

Não há base para afirmar que todas as aprovações foram integralmente incorporadas. As correções desta rodada concentram-se nos desvios confirmados da jornada e histórico solicitados pelo usuário.
