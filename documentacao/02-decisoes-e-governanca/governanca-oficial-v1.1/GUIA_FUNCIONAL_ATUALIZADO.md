# Guia Funcional do Portal Larmonia · atualizado v1.1

Data: 11/11/2026. Base: commit `e099e59`, tag `stitch-d04-2026-11-10`. Este guia atualiza o Guia Funcional original (25/09/2026), preservado sem alteração em `codigo/dist/Guia_Funcional_Portal_Larmonia.md` e em `documentacao/guia-funcional/`.

Cada tela traz:

- **Descrição do guia original:** finalidade, funcionamento e regras escritos em 25/09/2026, preservados como referência;
- **Funcionamento atual:** o que o código `e099e59` faz;
- **Funcionamento aprovado:** o que deverá existir após a implementação da Governança Oficial v1.1.

**O Portal não possui autenticação, banco de dados, permissões no servidor nem auditoria imutável.** Tudo o que está em "Funcionamento aprovado" e depende disso só existirá com o backend.

## Regras gerais

### 1. Perfis e áreas

| Perfil | Funcionamento atual | Funcionamento aprovado (v1.1) |
| --- | --- | --- |
| Professor | Telas P-01 a P-19 (P-17 sem tela própria), com as Jornadas em que é titular pela regra única; autor demonstrativo "Prof(a) Marina Alves" | Igual quanto às competências; identidade e acesso pela sessão autenticada; planejamento privado só do próprio professor |
| Coordenação | Telas C-01 a C-14; autor "Coordenação" | Conduz pedidos, ciclos, relatórios, nivelamentos, experiências, Singular e transições; recebe encaminhamentos da Direção com confirmação de recebimento; sem acesso às competências exclusivas da Direção |
| Direção | Telas D-01 a D-05 e as telas C, A, T e da gestão da Formação pela navegação transversal; autor "Priscilla · Direção (demonstração)" | Acesso livre e permanente às funcionalidades da Coordenação, sem justificativa; competências exclusivas (decisão institucional, concessões, auditoria, configurações); sem impersonação de professores e sem planejamentos privados |
| Acesso e estados, Atendimento, Técnico, Formação MIL | Telas funcionais ou demonstrativas, com visual anterior | Mesmas regras de autoria (DI-09) e de categorias de informação (DI-08) |

### 2. Navegação Direção ↔ Coordenação

- **Atual:**
  - na Direção, o item "Acessar Coordenação" (D-01 a D-04) abre a C-01 com `acting=direcao`;
  - todas as telas C preservam esse contexto nos links e no menu, mostram a identidade da Direção e oferecem "Voltar à Direção", que leva à D-01;
  - a navegação não altera titularidade nem vínculos;
  - a identidade vem do endereço: é só demonstração.
- **Aprovado:** acesso livre e permanente da Direção às funcionalidades da Coordenação (DI-01), com identidade e competência registradas pelo servidor.

### 3. Competências da Direção

- **Atual:** a Direção opera as telas C com sua autoria demonstrativa. Os registros não identificam natureza nem competência exercida.
- **Aprovado (DI-01):** cada ação registra pessoa, função, natureza (decisão institucional, acompanhamento pedagógico, execução operacional, consulta, supervisão), competência exercida, data e hora, objeto e vínculo com decisão ou encaminhamento. A designação formal (transferência temporária de responsabilidade) é distinta da atuação cotidiana e não é exigida para ela.

### 4. Comunicação com professores

- **Atual:** orientações da C-03 e da D-02 chegam à P-12 e à P-06 sob o título "Orientação vigente da Coordenação", mesmo quando escritas pela Direção. A autoria individual aparece.
- **Aprovado (DI-03):**
  - a Direção orienta diretamente, sem mediação da Coordenação, com a identificação **"Orientação da Direção"**;
  - a Coordenação mantém sua origem;
  - preservam-se autoria, origem, data, histórico, situação do pedido, responsável pelo próximo passo e destinatário da resposta;
  - orientações simultâneas com destinatários ou finalidades diferentes: detalhamento pendente.

### 5. Encaminhamentos institucionais

- **Atual:** não existem. A decisão da D-02 guarda responsável e próxima revisão, mas a Coordenação não os vê.
- **Aprovado (DI-02):**
  - a decisão da D-02 com providências da Coordenação gera encaminhamento: pedido ou situação, Jornada, decisão compartilhável, responsável, prazo, situação, autoria e providências;
  - a confirmação de recebimento é explícita, com quem e quando;
  - estados: Enviado, Recebido, Em andamento, Concluído, Devolvido à Direção;
  - abrir a tela não confirma; informações comuns não exigem confirmação;
  - a fundamentação da Direção fica restrita.

### 6. Situações sensíveis e visibilidade ao professor

- **Atual:** a D-02 usa um recorte de leitura por prioridade e prazo.
- **Aprovado (DI-05):**
  - critérios S1 a S5;
  - urgência não é sensibilidade;
  - classificação da situação, nunca da pessoa;
  - Professor sinaliza, Coordenação avalia e encaminha, Direção pode abrir diretamente, decide e encerra;
  - o professor vê "Em acompanhamento institucional", ou comunicação neutra quando a indicação revelaria situação especialmente restrita.

### 7. Pedidos encerrados

- **Atual:** a C-03 permite reabrir. A D-02 aceita orientação em pedido encerrado, sem caminho de resposta.
- **Aprovado (DI-04):**
  - decisão histórica sem reabrir;
  - reabertura pela Direção ou pela Coordenação, com motivo, autoria, data e histórico;
  - novo encaminhamento vinculado;
  - nunca orientação que exija resposta sem fluxo ativo.

### 8. Núcleo Singular

- **Atual:** a Direção acessa e registra na C-11 pela navegação transversal. Os campos restritos ficam só na C-11.
- **Aprovado:** participação plena da Direção, sem autorização nem designação, preservando a colaboração da MIL. A intensidade de suporte não é nível musical.

### 9. Limitações do protótipo

- **Infraestrutura:**
  - dados fictícios na sessão do navegador (`sessionStorage`, chave `larmonia-integrated-v1`);
  - sem autenticação, autorização no servidor, banco de dados, integração Emusys ou auditoria imutável.
- **Datas:**
  - data operacional fixa em 14/09/2026;
  - carimbos de gravação pelo relógio do navegador.
- **Interface:**
  - restrições só de interface;
  - faixa "Versão de teste" em todas as telas.
- **Uso:** **não usar com dados pessoais reais.**

---

## P-01 · Início

**Finalidade:** Reunir o dia e as ações que precisam de atenção.

**Funcionamento (guia original):** Agenda por ocorrência com dia/data, organização, participantes e cancelamentos; pendências espelhadas; Mural com ciclos, comunicados, disponibilidade e alunos confirmados no Recital.

**Regras (guia original):** A agenda vem do Emusys. Não há meta de registros ou indicador de desempenho docente.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Aulas (catálogo), pendências por titularidade (`teacherAttention`), orientações, pedidos. Pendências: AUD-07 (acesso por endereço).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-02 · Meus alunos

**Finalidade:** Encontrar os vínculos sob responsabilidade do professor.

**Funcionamento (guia original):** Busca sem sobreposição, filtro de funil e agrupamento por dia/horário. Resumo separa alunos, Jornadas, individuais, duplas, turmas e mapas pendentes.

**Regras (guia original):** Uma pessoa pode aparecer em modalidades diferentes. Vínculos encerrados deixam a carteira ativa, preservando o histórico autorizado.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Carteira pela titularidade (`currentTeacher`, `inActiveRoster`). Pendências: Titularidade real depende do Emusys (AUD-20).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-03 · Ficha do aluno

**Finalidade:** Entender o Momento Atual antes de agir.

**Funcionamento (guia original):** Última aula e Histórico de aulas junto ao cartão. Momento Atual recolhido. Registrar aula como ação principal; apoio e indicação mudam conforme o estado.

**Regras (guia original):** Professor acessa somente jornadas autorizadas. Não existe nível geral da pessoa nem edição administrativa nessa ficha.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Jornada, Momento Atual, Singular compartilhado, orientações, indicações. Pendências: AUD-07; AUD-22 tratado na indicação e nas orientações.

**Funcionamento aprovado (v1.1):** Orientações vigentes com origem preservada (DI-03).

## P-04 · Registrar aula

**Finalidade:** Preservar uma observação útil à continuidade.

**Funcionamento (guia original):** Registro por ocorrência com foco, vivência, evidências, apoios e continuidade. Uma versão compartilhada por dupla/turma; participação e observação individual quando relevante.

**Regras (guia original):** Cancelamento não gera pendência. Ausente não recebe conteúdo como vivenciado. Registro geral é armazenado uma vez; observações dos colegas não aparecem no histórico individual. Não altera automaticamente Momento Atual ou mapa.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Ocorrências, `lessons`, versões. Pendências: Falha conhecida do teste `qa_p04_06`; P-04 de dupla mostra todos os participantes.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-05 · Revisar Momento Atual

**Finalidade:** Revisar a síntese sem reescrever o que continua válido.

**Funcionamento (guia original):** Formulário preenchido em três seções, rascunho por Jornada, comparação e confirmação única. Revisão sem mudança não duplica conteúdo.

**Regras (guia original):** Campos intocados são preservados. Nova versão mantém a anterior. Confirmação sem mudança registra revisão. O mapa permanece separado.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: `moments` e `momentHistory`.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-06 · Pedir apoio

**Finalidade:** Levar à Coordenação uma necessidade observada.

**Funcionamento (guia original):** Outro exige texto. Solicitação, complementos e orientação permanecem conectados. Reentrada abre acompanhamento, com histórico e novo assunto explícito.

**Regras (guia original):** O professor não escolhe setor. Em risco imediato, o Portal orienta contato direto com Coordenação ou Direção. Apoio não equivale a encaminhamento automático ao Singular.

**Funcionamento atual (`e099e59`):** Registra o pedido (`supports[]`) com autoria da professora demonstrativa e o evento "Pedido de apoio registrado". Mostra o histórico público do pedido. Não há indicação de encaminhamento à Direção.

**Funcionamento aprovado (v1.1):** Pedido encaminhado à Direção aparece como "Em acompanhamento institucional" (ou comunicação neutra em caso especialmente restrito), sem fundamentações nem discussões (DI-05). Orientações com origem e autoria preservadas (DI-03).

## P-07 · Indicar uma experiência

**Finalidade:** Sugerir uma experiência coerente com o momento do aluno.

**Funcionamento (guia original):** Escolha contextual, evidências, contribuição e cuidados. Recital separa leitura docente, análise, confirmação e preparação; apresentação é compartilhada sem duplicação.

**Regras (guia original):** A indicação segue para análise. Não confirma vaga, participação ou pagamento. Professor vê apenas a condição operacional necessária do plano.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: `indications`, `presentations`, ofertas da C-13, edição do Recital. Pendências: AUD-21 (edição do Recital fixa em 2026).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-08 · Nivelamento MIL

**Finalidade:** Registrar a leitura de cada conteúdo com evidências e histórico.

**Funcionamento (guia original):** Matriz por conteúdo, dimensões Musical e Técnica, cinco níveis de referência, revisão dos dez conjuntos e histórico.

**Regras (guia original):** Não atribui nível geral nem nível único por dimensão. Não aplicável exige justificativa e vigência. Sem evidência permanece Não observado.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: `maps` (leituras, exceções). Pendências: AUD-12 (nomes dos níveis).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-09 · Relatório semestral

**Finalidade:** Construir uma síntese acessível do percurso.

**Funcionamento (guia original):** Blocos de relatório, ajuste pedido pela Coordenação e revisão antes do encaminhamento demonstrativo.

**Regras (guia original):** A proposta só organiza registros existentes. Professor revisa o conteúdo; envio à família depende de aprovação e perfil autorizado.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: `professor.reports` com versões.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-10 · Aula de substituição

**Finalidade:** Conduzir e registrar uma substituição autorizada.

**Funcionamento (guia original):** Referências de continuidade e registro do professor substituto, com edição no próprio bloco e versões.

**Regras (guia original):** Troca e rematrícula preservam a jornada; troca de instrumento cria outra jornada relacionada. Coordenação registra autoria quando o anterior está indisponível.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Ocorrência com transição da C-14.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-11 · Pendências

**Finalidade:** Reunir tarefas com ação e prazo claros.

**Funcionamento (guia original):** Pendências organizadas por assunto e rascunhos retomáveis no contexto de origem.

**Regras (guia original):** Prazos orientam continuidade. A conclusão encerra a tarefa, sem transformá-la em nota docente.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Pendências por Jornada e titularidade. Pendências: P-13 "Próximo passo com você" ignora titularidade (conhecido).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-12 · Orientações

**Finalidade:** Acompanhar os retornos da Coordenação.

**Funcionamento (guia original):** Ler orientação e contexto permitido; identificar próxima ação; responder complemento; registrar realização e retorno.

**Regras (guia original):** Estados Nova, Lida, Requer ação e Concluída. Concluir a orientação não apaga a situação nem suas decisões.

**Funcionamento atual (`e099e59`):** Lista as orientações das Jornadas do titular. Toda orientação aparece sob "Orientação vigente da Coordenação", inclusive a registrada pela Direção (com a autoria da Direção visível). Situação, próximo passo e botão "Responder à Coordenação" derivam só do campo de condução da Coordenação; em pedido encerrado, a orientação aparece sem resposta possível (PCD-01, PCD-05).

**Funcionamento aprovado (v1.1):** Orientação da Direção identificada como **"Orientação da Direção"**; da Coordenação, com sua origem. Situação do pedido, responsável pelo próximo passo e destinatário da resposta coerentes (DI-03). Nenhuma orientação que exija resposta em pedido encerrado sem fluxo ativo (DI-04). Orientações simultâneas: detalhamento pendente.

## P-13 · Histórico do aluno

**Finalidade:** Consultar a memória da jornada com autoria.

**Funcionamento (guia original):** Filtrar tipo de evento; abrir registros, revisões, orientações e documentos; comparar versões quando pertinente.

**Regras (guia original):** A visibilidade depende do vínculo e da sensibilidade do campo. Correção formal cria nova versão; não altera o passado silenciosamente.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Histórico por Jornada; `otherJourneys` por `personKey`. Pendências: Homônimos só com cobertura por função.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-14 · Informar inconsistência

**Finalidade:** Sinalizar divergência administrativa sem corrigir a origem no Portal.

**Funcionamento (guia original):** Selecionar horário, modalidade, professor, situação ou aluno ausente; descrever o observado; revisar encaminhamento.

**Regras (guia original):** Correção ocorre no Emusys. O Portal recebe a sincronização, mantém o protocolo e informa a resolução ao professor.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: `inconsistencies`.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-15 · Perfil e suporte

**Finalidade:** Gerir preferências e obter ajuda.

**Funcionamento (guia original):** Conta, vínculos, foto opcional com enquadramento até 5 MB, preferências, suporte e complementos.

**Regras (guia original):** Não oferece instalação PWA nesta fase. Preferências não ampliam permissões e a saída não mantém conteúdo sensível acessível.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Preferências e chamados técnicos. Pendências: AUD-22 tratado no chamado sem autor.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-16 · Evolução individual · Iniciação Musical

**Finalidade:** Acompanhar descritivamente a evolução individual da criança.

**Funcionamento (guia original):** Referências IM1, IM2 e IM3; observações descritivas por criança, data e autoria; histórico.

**Regras (guia original):** Sem nível, nota, percentual, aprovação, comparação ou passagem automática. MISA é orientação pedagógica.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Evolução MISA (`professor.approved.evolution`).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-17 · Orientação pedagógica integrada

**Finalidade:** Consultar orientações do núcleo dentro do contexto pedagógico.

**Funcionamento (guia original):** Consulta integrada à jornada individual, dupla ou turma. Conteúdo da Coordenação conforme o núcleo.

**Regras (guia original):** Base Musical e Formação Musical compartilham a matriz do instrumento. Orientação pedagógica não constitui outro nivelamento.

**Funcionamento atual (`e099e59`):** Sem tela própria (redireciona); visual: Não se aplica. Dados: Orientações do núcleo (`professor.guidance`). Pendências: Arquitetura aprovada: sem tela independente. Sem tela própria incorporada, conforme a arquitetura aprovada.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## C-01 · Visão geral

**Finalidade:** Identificar prioridades e organizar a capacidade de acompanhamento.

**Funcionamento (guia original):** Abrir situações urgentes, itens sem triagem, próximos prazos e ciclos; acessar diretamente cada fila.

**Regras (guia original):** Indicadores contam trabalho a conduzir, sem medir qualidade pela quantidade de registros.

**Funcionamento atual (`e099e59`):** Itens de atenção por pedidos, relatórios, Singular e inconsistências. No item de relatório sem autor, mostra o titular atual como docente (AUD-22); no cartão de pedido, rotula o autor do pedido como "Docente" (PCD-14). Não mostra decisões nem encaminhamentos da Direção.

**Funcionamento aprovado (v1.1):** Itens de atenção para encaminhamentos institucionais que aguardam confirmação de recebimento ou providências (DI-02). Autoria sem presunção do titular; "Autoria não informada" quando faltar (DI-09).

## C-02 · Central de acompanhamento

**Finalidade:** Conduzir a fila institucional de situações.

**Funcionamento (guia original):** Filtrar por estado, tipo, prioridade, prazo e responsável; abrir detalhe; assumir uma situação.

**Regras (guia original):** Toda situação aberta tem responsável atual, próxima ação e prazo. Redirecionamento interno não obriga novo pedido docente.

**Funcionamento atual (`e099e59`):** Filas Com a Coordenação, Aguardando professor e Encerrados; filtros e busca. Não mostra marca de decisão ou encaminhamento institucional.

**Funcionamento aprovado (v1.1):** Marca de pedidos com encaminhamento institucional e de pedidos em acompanhamento institucional (DI-02, DI-05).

## C-03 · Detalhe da situação

**Finalidade:** Decidir com contexto e preservar o acompanhamento.

**Funcionamento (guia original):** Consultar pedido, tentativas e jornada; assumir; orientar; solicitar complemento; encaminhar; concluir ou reabrir com motivo.

**Regras (guia original):** O painel de decisão explicita destinatário, visibilidade, prazo e responsabilidade. Informação restrita não é copiada para orientações comuns.

**Funcionamento atual (`e099e59`):** Condução do pedido (orientar, pedir complemento, prazo, responsável, prioridade, encerrar, reabrir) com justificativa interna restrita. Usada pela Coordenação e, pela navegação transversal, pela Direção (autoria "Priscilla · Direção (demonstração)"). Não registra natureza nem competência e não mostra a decisão institucional da D-02 (PCD-02, PCD-03).

**Funcionamento aprovado (v1.1):** Decisões de acompanhamento pedagógico, distintas das decisões institucionais da D-02 (DI-03). A Direção atua livremente, com natureza, competência e autoria identificadas (DI-01). Bloco do encaminhamento institucional com decisão compartilhável, responsável, prazo, situação, confirmação explícita de recebimento e providências; a fundamentação da Direção não aparece (DI-02). Encaminhar à Direção com critério S1 a S5 (DI-05). Reabertura pela Coordenação ou pela Direção, com motivo (DI-04).

## C-04 · Professores

**Finalidade:** Consultar carteiras e necessidades pedagógicas.

**Funcionamento (guia original):** Buscar professor; abrir vínculos, pendências e orientações; consultar desenvolvimento docente quando autorizado.

**Regras (guia original):** Ordenação por nome e filtros operacionais, sem ranking, produtividade ou comparação de qualidade.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Carteiras pela titularidade. Pendências: AUD-09 (desenvolvimento docente fixo).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## C-05 · Alunos

**Finalidade:** Encontrar pessoas e distinguir suas jornadas.

**Funcionamento (guia original):** Buscar nome; filtrar núcleo ou modalidade; abrir cada matrícula; consultar resumo transversal permitido.

**Regras (guia original):** Piano e canto, por exemplo, têm leituras e objetivos separados. Dados administrativos são espelhados do Emusys.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente (lista); Jornada completa com visual anterior. Dados: Jornadas, Momento, histórico. Pendências: AUD-14.

**Funcionamento aprovado (v1.1):** Encaminhamentos e situação institucional da Jornada, sem conteúdo restrito (DI-02).

## C-06 · Ciclos pedagógicos

**Finalidade:** Organizar nivelamentos, relatórios e revisões da jornada.

**Funcionamento (guia original):** Definir público, período, prazo, matrizes e responsáveis; revisar abertura; acompanhar rascunhos, envios, devoluções e conclusão.

**Regras (guia original):** Datas e regras exibidas são exemplos configuráveis, não novos compromissos institucionais. Abrir ciclo gera tarefas contextualizadas.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: `coordination.cycles` e tarefas.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## C-07 · Revisão de relatórios

**Finalidade:** Revisar e aprovar a comunicação pedagógica.

**Funcionamento (guia original):** Abrir proposta; comentar um bloco; devolver com orientação; aprovar versão; preparar entrega pelo perfil autorizado.

**Regras (guia original):** Aprovação congela a versão. Entrega registra meio, data e responsável; erro na entrega não deve aparecer como documento entregue.

**Funcionamento atual (`e099e59`):** Revisão, devolução e aprovação por versão; entrega separada da aprovação. "Professor autor" usa o titular quando falta o autor (AUD-22).

**Funcionamento aprovado (v1.1):** A Direção pode revisar e aprovar. Sem titular como autor presumido (DI-09).

## C-08 · Acompanhamento de nivelamentos

**Finalidade:** Conferir leituras e exceções com evidências.

**Funcionamento (guia original):** Filtrar ciclo e modalidade; abrir as duas dimensões; validar leitura; devolver critério; analisar Não aplicável e sua vigência.

**Regras (guia original):** Não aplicável pede justificativa, duração temporária ou permanente e validação. Não aciona Singular automaticamente.

**Funcionamento atual (`e099e59`):** Validação de exceções e Evolução MISA. O cabeçalho da Evolução mostra o titular atual como "Docente autor" (AUD-22).

**Funcionamento aprovado (v1.1):** A Direção pode validar. A Evolução não atribui ao titular as observações de outra pessoa (DI-09).

## C-09 · Experiências musicais

**Finalidade:** Analisar indicações e decidir próximos passos.

**Funcionamento (guia original):** Conferir objetivo, momento, cuidados, elegibilidade e vaga; aprovar análise, aguardar vaga ou registrar que não é indicada agora.

**Regras (guia original):** Aprovação pedagógica e confirmação de participação são etapas diferentes. Valores não aparecem ao professor.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: `indications`, ofertas.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## C-10 · Inconsistências

**Finalidade:** Acompanhar correções entre a operação e o Portal.

**Funcionamento (guia original):** Consultar divergência e origem; encaminhar ao Atendimento; acompanhar correção no Emusys e sincronização; encerrar após conferência.

**Regras (guia original):** O Portal não oferece edição paralela de cadastro administrativo. Falha isolada afeta somente o registro envolvido.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: `inconsistencies`.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## C-11 · Núcleo Singular

**Finalidade:** Organizar suporte pedagógico após triagem humana.

**Funcionamento (guia original):** Registrar barreira observada; estabelecer plano de suporte, responsável, aplicação e revisão; manter, ajustar, encerrar ou reabrir.

**Regras (guia original):** Sem diagnóstico. Notas restritas têm acesso próprio; professor e substituto recebem apenas orientações necessárias.

**Funcionamento atual (`e099e59`):** Acompanhamento Singular versionado, campos compartilhados e restritos, decisões. A Direção acessa e registra pela navegação transversal, com sua autoria.

**Funcionamento aprovado (v1.1):** Participação plena da Direção: acessar, acompanhar, discutir, orientar, registrar e decidir, sem autorização da Coordenação nem designação, preservando a colaboração da MIL; suporte não é nível musical (decisão complementar). Leitura de conteúdo interno (C1) com registro técnico no backend (DI-08).

## C-12 · Recital Larmonia

**Finalidade:** Acompanhar leitura pedagógica e preparação da participação.

**Funcionamento (guia original):** Gestão por edição, leitura docente, condições e resposta familiar, confirmação, apresentações, repertório, duração e filtros. Exportações CSV de participantes confirmados e apresentações.

**Regras (guia original):** Apto com acompanhamento, Apto, Ainda não apto, Não avaliado e Avaliação da coordenação são decisões do ciclo. Cada canção tem até 3 minutos conforme orientação atual.

**Funcionamento atual (`e099e59`):** Gestão do Recital por edição, decisões, confirmação e apresentações. Exportações CSV "Exportar confirmados" e "Exportar apresentações", sem registro de quem exportou.

**Funcionamento aprovado (v1.1):** Exportações conforme a política operacional de exportações (pendente) e com evento de auditoria (DI-10).

## C-13 · Encontros e Sessões

**Finalidade:** Compor grupos e acompanhar experiências coletivas.

**Funcionamento (guia original):** Manter ofertas separadas por tipo; conferir objetivo, público, vagas e condição de acesso; gerir confirmação, grupo, presença e realização.

**Regras (guia original):** Encontros e Sessões têm regras e históricos próprios. Condição de acesso não é matrícula automática.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: `coordination.offers`.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## C-14 · Trocas e substituições

**Finalidade:** Organizar acessos e continuidade entre professores.

**Funcionamento (guia original):** Definir substituição ou troca; selecionar período e escopo; conferir resumo; distribuir pendências; revisar antes de autorizar.

**Regras (guia original):** Acesso temporário expira. O vínculo anterior e a autoria permanecem históricos; concessões extraordinárias seguem a Direção.

**Funcionamento atual (`e099e59`):** Substituição pontual e troca definitiva pela regra única de titularidade; consulta das concessões da D-03 pelo nome do professor, sem justificativa, exibindo a situação registrada ("Ativo" mesmo depois do término, PCD-04).

**Funcionamento aprovado (v1.1):** Substituições e trocas habituais conduzidas pela Coordenação, sem autorização da Direção; a Direção pode realizá-las (DI-06). Solicitação de concessão quando houver acesso além da função, da Jornada ou do período; a duração isolada não determina a concessão. Situação da concessão igual à da D-03 (DI-06, DI-07).

## D-01 · Visão institucional

**Finalidade:** Acompanhar a coerência e a capacidade institucional.

**Descrição do guia original:** substituída nesta versão. O texto de 25/09/2026 descrevia recursos que o protótipo não tem (por exemplo, controle efetivo de acesso, revisão de solicitações, auditoria completa). Ver o achado PCD-10 da Auditoria Integrada P + C + D.

**Funcionamento atual (`e099e59`):** Visão institucional só de leitura: atenção institucional (pedidos com prioridade Urgente ou Alta da Coordenação ou prazo vencido), ciclos abertos, relatórios por situação, nivelamentos, Singular em contagens, transições, Recital, Encontros e Sessões. Entrada "Acessar Coordenação".

**Funcionamento aprovado (v1.1):** Distinguir urgência operacional de situações sensíveis (DI-05); acompanhar encaminhamentos e confirmações (DI-02). Sem rankings nem indicadores individuais (DI-10).

## D-02 · Situações sensíveis

**Finalidade:** Decidir situações que exigem autoridade institucional.

**Descrição do guia original:** substituída nesta versão. O texto de 25/09/2026 descrevia recursos que o protótipo não tem (por exemplo, controle efetivo de acesso, revisão de solicitações, auditoria completa). Ver o achado PCD-10 da Auditoria Integrada P + C + D.

**Funcionamento atual (`e099e59`):** Lista de pedidos de apoio com os recortes "Atenção institucional" (leitura por prioridade e prazo, não classificação), "Com decisão registrada" e "Todos os pedidos"; detalhe do pedido sem conteúdo interno da Coordenação; decisão versionada com "Decisão e fundamentação" (restrita), responsável pela continuidade, próxima revisão e encaminhamento ("Somente equipe autorizada" ou "Orientação específica ao professor", que acrescenta a orientação ao histórico do pedido). A decisão não altera a situação do pedido e não chega à Coordenação.

**Funcionamento aprovado (v1.1):** Fonte das decisões institucionais sobre situações sensíveis e pedidos encaminhados. Critérios S1 a S5; a Direção pode abrir situações diretamente (DI-05). Decisão com providências da Coordenação gera encaminhamento acompanhável (DI-02). Orientação ao professor identificada como "Orientação da Direção" (DI-03). Pedido encerrado: decisão histórica, reabertura ou novo encaminhamento (DI-04).

## D-03 · Governança de acessos

**Finalidade:** Controlar quem pode agir, em qual escopo e por quanto tempo.

**Descrição do guia original:** substituída nesta versão. O texto de 25/09/2026 descrevia recursos que o protótipo não tem (por exemplo, controle efetivo de acesso, revisão de solicitações, auditoria completa). Ver o achado PCD-10 da Auditoria Integrada P + C + D.

**Funcionamento atual (`e099e59`):** Registro demonstrativo de concessões por nome (`access:<nome>`): papel, escopo em texto, início, término, situação registrada e justificativa restrita; nova versão para alterar, encerrar ou revogar; situação calculada pela data de referência. Não aplica permissão técnica, não altera titularidade nem transições. Sem fluxo de solicitação.

**Funcionamento aprovado (v1.1):** Decisão sobre concessões extraordinárias solicitadas pela Coordenação ou pela Direção. Concessão como objeto próprio (identificador, beneficiário, finalidade compartilhável, justificativa restrita, escopo, Jornadas ou áreas, operações, vigência, solicitante, aprovador, situação, versões, histórico); simultâneas; homônimos separados; competências exclusivas da Direção só por designação formal; aplicação técnica pelo backend (DI-06, DI-07).

## D-04 · Auditoria

**Finalidade:** Consultar a memória das ações relevantes.

**Descrição do guia original:** substituída nesta versão. O texto de 25/09/2026 descrevia recursos que o protótipo não tem (por exemplo, controle efetivo de acesso, revisão de solicitações, auditoria completa). Ver o achado PCD-10 da Auditoria Integrada P + C + D.

**Funcionamento atual (`e099e59`):** Consulta demonstrativa de duas fontes: registros institucionais versionados e eventos pedagógicos. Lista, busca, filtros por fonte, tipo e período; detalhe com versões, alterações e restritos marcados; sem exportação nem edição. Não inclui os históricos da C-03, C-14, ciclos, C-07, C-08, C-11, C-10 e C-13.

**Funcionamento aprovado (v1.1):** Até existir backend, continua consulta demonstrativa. Com backend: trilha protegida contra alterações retroativas, com usuário, função, competência, ação, objeto, data do servidor e versões; vedada para rankings (DI-10).

## D-05 · Configurações institucionais

**Finalidade:** Definir regras de acompanhamento e visibilidade.

**Funcionamento (guia original):** Revisar periodicidade, aprovadores, responsabilidades, condições operacionais das experiências e notificações; comparar alterações antes de confirmar.

**Regras (guia original):** Regras versionadas não reescrevem decisões anteriores. Os valores de demonstração não são novas regras aprovadas.

**Funcionamento atual (`e099e59`):** Proposta de configuração institucional versionada (visual e função anteriores à incorporação D). Não aplica regras automaticamente.

**Funcionamento aprovado (v1.1):** Evolução futura, sem início autorizado.

## S-01 · Acesso ao Portal

**Finalidade:** Entrar com identidade individual.

**Funcionamento (guia original):** Informar credenciais; recuperar acesso; receber o ambiente autorizado pelo perfil. Na proposta, escolher um perfil abre somente dados ilustrativos.

**Regras (guia original):** O seletor de demonstração não representa autenticação ou autorização. No produto real o usuário não escolhe privilégios ao entrar.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Padrão visual de acesso do Stitch, não validado nestas etapas. Dados: Nenhuma (sem verificação de senha). Pendências: Autenticação real inexistente (AUD-15).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## S-02 · Notificações

**Finalidade:** Reunir avisos com acesso direto à ação.

**Funcionamento (guia original):** Abrir comunicado contextual; marcar como lido; consultar histórico de avisos.

**Regras (guia original):** A mensagem externa não mostra nome, diagnóstico ou contexto sensível. A autorização é conferida novamente na abertura.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Estado de interface demonstrativo.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## S-03 · Sem acesso

**Finalidade:** Explicar vínculo expirado ou escopo insuficiente.

**Funcionamento (guia original):** Voltar à área permitida ou solicitar suporte.

**Regras (guia original):** Não revelar conteúdo, aluno ou detalhes protegidos na mensagem de erro. A tela não deve sugerir que o usuário pode conceder acesso a si mesmo.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Estado de interface demonstrativo.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## S-04 · Recuperar acesso

**Finalidade:** Solicitar recuperação de forma clara.

**Funcionamento (guia original):** Informar e-mail; receber orientação de próximo passo; retornar ao acesso.

**Regras (guia original):** Confirmação genérica evita revelar existência de conta. No protótipo não há envio de e-mail nem armazenamento de credenciais.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Padrão visual de acesso do Stitch, não validado nestas etapas. Dados: `institutional[recovery-request]`. Pendências: Não envia mensagem.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## S-05 · Tudo em dia

**Finalidade:** Mostrar ausência real de tarefas.

**Funcionamento (guia original):** Consultar alunos ou voltar ao início.

**Regras (guia original):** Não inventar alertas, metas ou ocupação para preencher espaço vazio.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Estado de interface demonstrativo.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## S-06 · Carregamento

**Finalidade:** Preservar orientação durante a busca de dados.

**Funcionamento (guia original):** Manter estrutura e sinal de carregamento; apresentar resultado ou erro recuperável.

**Regras (guia original):** Não exibir dados antigos como se pertencessem a outra sessão. Na galeria, o estado é mantido para inspeção.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Estado de interface demonstrativo.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## S-07 · Erro recuperável

**Finalidade:** Informar falha sem perder o trabalho.

**Funcionamento (guia original):** Tentar novamente ou voltar mantendo rascunho quando permitido.

**Regras (guia original):** Exibe uma mensagem útil sem stack trace ou segredo. Sucesso só aparece após confirmação real no produto.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Estado de interface demonstrativo.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## S-08 · Conexão interrompida

**Finalidade:** Distinguir rascunho de envio confirmado.

**Funcionamento (guia original):** Informar que o envio aguarda conexão; permitir retomada e tentativa controlada.

**Regras (guia original):** Não promete operação offline completa. O produto real deve preservar o rascunho com segurança e impedir acesso fora da sessão.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Estado de interface demonstrativo.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## S-09 · Conflito de versão

**Finalidade:** Resolver alterações concorrentes sem sobrescrever o histórico.

**Funcionamento (guia original):** Comparar versão atual e rascunho; reabrir a atual; reaplicar ajustes e revisar.

**Regras (guia original):** Nunca descartar silenciosamente a alteração de outra pessoa nem declarar sincronização sem confirmação.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Estado de interface demonstrativo.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## S-10 · Confirmação e próximo passo

**Finalidade:** Confirmar o que aconteceu e quem conduz a seguir.

**Funcionamento (guia original):** Consultar resumo e protocolo; seguir para Orientações ou voltar à ficha.

**Regras (guia original):** Mensagens distinguem Salvo, Enviado para análise, Aprovado e Entregue. Na proposta todos os envios são simulações.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Estado de interface demonstrativo.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## A-01 · Fila do Atendimento

**Finalidade:** Resolver somente os encaminhamentos operacionais recebidos.

**Funcionamento (guia original):** Conferir divergência de horário ou matrícula; registrar tratamento no Emusys; devolver resolução para conferência.

**Regras (guia original):** Sem acesso à narrativa pedagógica completa, níveis, notas sensíveis ou decisões da Coordenação.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `inconsistencies` + `institutional[ops:*]`. Pendências: Emusys inexistente.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## T-01 · Integração Emusys

**Finalidade:** Acompanhar a entrada administrativa de dados.

**Funcionamento (guia original):** Consultar última execução, registros processados e falhas; abrir item afetado; solicitar reprocessamento autorizado.

**Regras (guia original):** Integração Emusys para Portal, somente leitura. Não apagar por ausência em lote parcial; reprocessamento não duplica matrículas.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Plano de sincronização (registro). Pendências: "Emusys não conectado".

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## T-02 · Matrículas e vínculos

**Finalidade:** Inspecionar a relação pessoa, matrícula e jornada.

**Funcionamento (guia original):** Conferir identificadores externos e vigência; consultar jornadas relacionadas; encaminhar ambiguidade para tratamento.

**Regras (guia original):** Não criar aluno manualmente nem conciliar pelo nome. Modalidades e jornadas permanecem distintas.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Catálogo de demonstração. Pendências: Identificadores administrativos inexistentes.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## T-03 · Matrizes e versões

**Finalidade:** Operar a publicação de matrizes já conferidas pedagogicamente.

**Funcionamento (guia original):** Consultar versão e cobertura; inspecionar Conteúdo Musical e Conteúdo Técnico; acompanhar homologação; preparar publicação autorizada.

**Regras (guia original):** A equipe pedagógica valida o conteúdo. Foco Pedagógico e Indicador de Progressão são referências; não viram terceira e quarta dimensões.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Registros de matriz e recuperação.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## T-04 · Recuperação e funcionamento

**Finalidade:** Acompanhar integridade e continuidade técnica.

**Funcionamento (guia original):** Consultar funcionamento, cópias e evidências de restauração; preparar recuperação para ambiente isolado e autorização correspondente.

**Regras (guia original):** Uma cópia existente não prova recuperação. O protótipo não executa backup, restauração nem altera a plataforma existente.

**Funcionamento atual (`e099e59`):** 4. Demonstrativa; visual: Visual anterior. Dados: Chamados técnicos.

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-01 · Meu desenvolvimento

**Finalidade:** Reunir a jornada formativa do professor.

**Funcionamento (guia original):** Consultar próxima formação, trilhas, atividades e encaminhamentos; retomar estudo ou aplicação.

**Regras (guia original):** Módulo previsto para expansão. Indicadores de conclusão medem percurso, não qualidade docente.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-02 · Perfil acadêmico

**Finalidade:** Organizar atuação e percurso profissional.

**Funcionamento (guia original):** Consultar funções, modalidades e núcleos; registrar formação externa para validação; consultar atuação como ministrante.

**Regras (guia original):** Mudança de função não apaga histórico. Dados administrativos e acadêmicos têm origens e permissões próprias.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-03 · Histórico formativo

**Finalidade:** Preservar participações e aprendizados ao longo do tempo.

**Funcionamento (guia original):** Filtrar edição e tipo; consultar presença, carga horária, conclusão, justificativa, devolutiva e aplicação.

**Regras (guia original):** Ausência e dispensa permanecem no histórico. Presença não equivale automaticamente a aprendizagem ou aplicação.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-04 · Catálogo de formações

**Finalidade:** Encontrar oportunidades adequadas à prática.

**Funcionamento (guia original):** Filtrar Encontros MIL, LPMs, cursos, oficinas, protocolos e formações externas; abrir uma oferta.

**Regras (guia original):** Recomendação e obrigatoriedade são apresentadas com contexto e autoria, sem sugestões automáticas tratadas como decisão.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-05 · Oferta e materiais

**Finalidade:** Conhecer uma edição e seus critérios de participação.

**Funcionamento (guia original):** Consultar objetivo, ministrante, datas, carga, vagas, materiais e requisitos; registrar interesse ou inscrição quando disponível.

**Regras (guia original):** O calendário da proposta é ilustrativo. Inscrição, presença e conclusão são estados diferentes.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-06 · Trilha formativa

**Finalidade:** Percorrer conteúdos e atividades com sequência clara.

**Funcionamento (guia original):** Consultar etapas e pré-requisitos; abrir material; realizar atividade; retomar o ponto de estudo.

**Regras (guia original):** Conclusão da trilha depende dos critérios da oferta. O Portal futuro não duplica silenciosamente o funcionamento atual do Classroom.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-07 · Atividade e devolutiva

**Finalidade:** Registrar compreensão e receber orientação.

**Funcionamento (guia original):** Consultar proposta; preparar resposta; anexar evidência quando requerida; enviar; receber feedback e revisar.

**Regras (guia original):** A atividade tem prazo e critério explícitos. Feedback humano preserva autoria e versões.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-08 · Encaminhamento formativo

**Finalidade:** Conectar uma necessidade real a um percurso de formação.

**Funcionamento (guia original):** Consultar origem autorizada, objetivo, caráter, formação indicada, responsável, prazo e aplicação esperada.

**Regras (guia original):** Referências a alunos são minimizadas. Recomendado ou obrigatório precisa de decisão humana e justificativa.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-09 · Aplicação na prática

**Finalidade:** Acompanhar como o estudo muda a condução da aula.

**Funcionamento (guia original):** Planejar ação observável; registrar uso e resposta percebida; anexar evidência opcional; enviar para revisão de efeito.

**Regras (guia original):** Não transforma evolução do aluno em nota automática do professor. Vínculos citados respeitam a autorização.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-10 · Síntese de desenvolvimento

**Finalidade:** Integrar evidências para uma leitura qualitativa.

**Funcionamento (guia original):** Consultar participação, aprendizagem, aplicação, apropriação da MIL, cooperação e responsabilidade; registrar síntese e próximos focos.

**Regras (guia original):** Sem nota automática, ranking ou selo de bom professor. Distingue dificuldade técnica de outras necessidades de acompanhamento.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior (shell da Coordenação). Dados: `institutional` (formação).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-11 · Gestão da formação MIL

**Finalidade:** Organizar ofertas, trilhas e acompanhamento institucional.

**Funcionamento (guia original):** Criar edição, definir público e critérios; acompanhar vagas, presença e devolutivas; encaminhar formação e planejar necessidades coletivas.

**Regras (guia original):** Ministrante tem acesso somente à oferta sob sua responsabilidade. Direção acompanha necessidades agregadas e decisões de investimento.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior (shell da Coordenação). Dados: `institutional` (formação).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## F-12 · Área do ministrante

**Finalidade:** Conduzir uma oferta e suas devolutivas autorizadas.

**Funcionamento (guia original):** Consultar participantes, registrar presença e justificativa, disponibilizar material e devolver atividades.

**Regras (guia original):** Sem acesso geral às jornadas dos alunos ou observações restritas da Coordenação. Conclusão segue critérios da oferta.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: Visual anterior. Dados: `institutional` (registros de formação; restritos na D-04, decisão E1).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

## P-18 · Agenda

**Finalidade:** Consultar atendimentos e agir no contexto correto.

**Funcionamento (guia original):** Segunda a sábado; data e navegação; individual, dupla e turma; alertas ligados às solicitações e registros.

**Regras (guia original):** Cancelamento não gera registro pendente. Ler orientação não conclui pedido. Dados ilustrativos.

**Funcionamento atual (`e099e59`):** 2. Funcional no protótipo; visual: 1. Incorporada visualmente. Dados: Agenda (`schedule`, `teacherAgenda`). Pendências: Campo de data sem contorno de foco detectável (AUD-13).

**Funcionamento aprovado (v1.1):** Aplicam-se as regras gerais: autoria e competência identificadas (DI-01, DI-09) e proteção por categoria de informação (DI-08), dependentes de backend.

