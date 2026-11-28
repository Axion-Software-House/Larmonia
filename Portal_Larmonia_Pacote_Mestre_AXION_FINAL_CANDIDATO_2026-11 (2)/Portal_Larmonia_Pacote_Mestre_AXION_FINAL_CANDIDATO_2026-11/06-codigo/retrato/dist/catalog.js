/* IDs P/C/D/S preservam o mapa da arquitetura. Dados de demonstração. */
window.SCREENS = [
  {
    "id": "P-01",
    "title": "Início",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F01, F09",
    "purpose": "Reunir o dia e as ações que precisam de atenção.",
    "features": "Agenda por ocorrência com dia/data, organização, participantes e cancelamentos; pendências espelhadas; Mural com ciclos, comunicados, disponibilidade e alunos confirmados no Recital.",
    "rules": "A agenda vem do Emusys. Não há meta de registros ou indicador de desempenho docente."
  },
  {
    "id": "P-02",
    "title": "Meus alunos",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F01",
    "purpose": "Encontrar os vínculos sob responsabilidade do professor.",
    "features": "Busca sem sobreposição, filtro de funil e agrupamento por dia/horário. Resumo separa alunos, Jornadas, individuais, duplas, turmas e mapas pendentes.",
    "rules": "Uma pessoa pode aparecer em modalidades diferentes. Vínculos encerrados deixam a carteira ativa, preservando o histórico autorizado."
  },
  {
    "id": "P-03",
    "title": "Ficha do aluno",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F01, F02",
    "purpose": "Entender o Momento Atual antes de agir.",
    "features": "Última aula e Histórico de aulas junto ao cartão. Momento Atual recolhido. Registrar aula como ação principal; apoio e indicação mudam conforme o estado.",
    "rules": "Professor acessa somente jornadas autorizadas. Não existe nível geral da pessoa nem edição administrativa nessa ficha."
  },
  {
    "id": "P-04",
    "title": "Registrar aula",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F03",
    "purpose": "Preservar uma observação útil à continuidade.",
    "features": "Registro por ocorrência com foco, vivência, evidências, apoios e continuidade. Uma versão compartilhada por dupla/turma; participação e observação individual quando relevante.",
    "rules": "Cancelamento não gera pendência. Ausente não recebe conteúdo como vivenciado. Registro geral é armazenado uma vez; observações dos colegas não aparecem no histórico individual. Não altera automaticamente Momento Atual ou mapa."
  },
  {
    "id": "P-05",
    "title": "Revisar Momento Atual",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F02",
    "purpose": "Revisar a síntese sem reescrever o que continua válido.",
    "features": "Formulário preenchido em três seções, rascunho por Jornada, comparação e confirmação única. Revisão sem mudança não duplica conteúdo.",
    "rules": "Campos intocados são preservados. Nova versão mantém a anterior. Confirmação sem mudança registra revisão. O mapa permanece separado."
  },
  {
    "id": "P-06",
    "title": "Pedir apoio",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F07",
    "purpose": "Levar à Coordenação uma necessidade observada.",
    "features": "Outro exige texto. Solicitação, complementos e orientação permanecem conectados. Reentrada abre acompanhamento, com histórico e novo assunto explícito.",
    "rules": "O professor não escolhe setor. Em risco imediato, o Portal orienta contato direto com Coordenação ou Direção. Apoio não equivale a encaminhamento automático ao Singular."
  },
  {
    "id": "P-07",
    "title": "Indicar uma experiência",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F08",
    "purpose": "Sugerir uma experiência coerente com o momento do aluno.",
    "features": "Escolha contextual, evidências, contribuição e cuidados. Recital separa leitura docente, análise, confirmação e preparação; apresentação é compartilhada sem duplicação.",
    "rules": "A indicação segue para análise. Não confirma vaga, participação ou pagamento. Professor vê apenas a condição operacional necessária do plano."
  },
  {
    "id": "P-08",
    "title": "Nivelamento MIL",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F04",
    "purpose": "Registrar a leitura de cada conteúdo com evidências e histórico.",
    "features": "Matriz por conteúdo, dimensões Musical e Técnica, cinco níveis de referência, revisão dos dez conjuntos e histórico.",
    "rules": "Não atribui nível geral nem nível único por dimensão. Não aplicável exige justificativa e vigência. Sem evidência permanece Não observado."
  },
  {
    "id": "P-09",
    "title": "Relatório semestral",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F05",
    "purpose": "Construir uma síntese acessível do percurso.",
    "features": "Blocos de relatório, ajuste pedido pela Coordenação e revisão antes do encaminhamento demonstrativo.",
    "rules": "A proposta só organiza registros existentes. Professor revisa o conteúdo; envio à família depende de aprovação e perfil autorizado."
  },
  {
    "id": "P-10",
    "title": "Aula de substituição",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F06",
    "purpose": "Conduzir e registrar uma substituição autorizada.",
    "features": "Referências de continuidade e registro do professor substituto, com edição no próprio bloco e versões.",
    "rules": "Troca e rematrícula preservam a jornada; troca de instrumento cria outra jornada relacionada. Coordenação registra autoria quando o anterior está indisponível."
  },
  {
    "id": "P-11",
    "title": "Pendências",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F09",
    "purpose": "Reunir tarefas com ação e prazo claros.",
    "features": "Pendências organizadas por assunto e rascunhos retomáveis no contexto de origem.",
    "rules": "Prazos orientam continuidade. A conclusão encerra a tarefa, sem transformá-la em nota docente."
  },
  {
    "id": "P-12",
    "title": "Orientações",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F07, F09",
    "purpose": "Acompanhar os retornos da Coordenação.",
    "features": "Ler orientação e contexto permitido; identificar próxima ação; responder complemento; registrar realização e retorno.",
    "rules": "Estados Nova, Lida, Requer ação e Concluída. Concluir a orientação não apaga a situação nem suas decisões."
  },
  {
    "id": "P-13",
    "title": "Histórico do aluno",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F02, F03, F06",
    "purpose": "Consultar a memória da jornada com autoria.",
    "features": "Filtrar tipo de evento; abrir registros, revisões, orientações e documentos; comparar versões quando pertinente.",
    "rules": "A visibilidade depende do vínculo e da sensibilidade do campo. Correção formal cria nova versão; não altera o passado silenciosamente."
  },
  {
    "id": "P-14",
    "title": "Informar inconsistência",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F01",
    "purpose": "Sinalizar divergência administrativa sem corrigir a origem no Portal.",
    "features": "Selecionar horário, modalidade, professor, situação ou aluno ausente; descrever o observado; revisar encaminhamento.",
    "rules": "Correção ocorre no Emusys. O Portal recebe a sincronização, mantém o protocolo e informa a resolução ao professor."
  },
  {
    "id": "P-15",
    "title": "Perfil e suporte",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F10",
    "purpose": "Gerir preferências e obter ajuda.",
    "features": "Conta, vínculos, foto opcional com enquadramento até 5 MB, preferências, suporte e complementos.",
    "rules": "Não oferece instalação PWA nesta fase. Preferências não ampliam permissões e a saída não mantém conteúdo sensível acessível."
  },
  {
    "id": "P-16",
    "title": "Evolução individual · Iniciação Musical",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F04",
    "purpose": "Acompanhar descritivamente a evolução individual da criança.",
    "features": "Referências IM1, IM2 e IM3; observações descritivas por criança, data e autoria; histórico.",
    "rules": "Sem nível, nota, percentual, aprovação, comparação ou passagem automática. MISA é orientação pedagógica."
  },
  {
    "id": "P-17",
    "title": "Orientação pedagógica integrada",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F04",
    "purpose": "Consultar orientações do núcleo dentro do contexto pedagógico.",
    "features": "Consulta integrada à jornada individual, dupla ou turma. Conteúdo da Coordenação conforme o núcleo.",
    "rules": "Base Musical e Formação Musical compartilham a matriz do instrumento. Orientação pedagógica não constitui outro nivelamento."
  },
  {
    "id": "C-01",
    "title": "Visão geral",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F09",
    "purpose": "Identificar prioridades e organizar a capacidade de acompanhamento.",
    "features": "Abrir situações urgentes, itens sem triagem, próximos prazos e ciclos; acessar diretamente cada fila.",
    "rules": "Indicadores contam trabalho a conduzir, sem medir qualidade pela quantidade de registros."
  },
  {
    "id": "C-02",
    "title": "Central de acompanhamento",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F07, F09",
    "purpose": "Conduzir a fila institucional de situações.",
    "features": "Filtrar por estado, tipo, prioridade, prazo e responsável; abrir detalhe; assumir uma situação.",
    "rules": "Toda situação aberta tem responsável atual, próxima ação e prazo. Redirecionamento interno não obriga novo pedido docente."
  },
  {
    "id": "C-03",
    "title": "Detalhe da situação",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F07",
    "purpose": "Decidir com contexto e preservar o acompanhamento.",
    "features": "Consultar pedido, tentativas e jornada; assumir; orientar; solicitar complemento; encaminhar; concluir ou reabrir com motivo.",
    "rules": "O painel de decisão explicita destinatário, visibilidade, prazo e responsabilidade. Informação restrita não é copiada para orientações comuns."
  },
  {
    "id": "C-04",
    "title": "Professores",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F01, F09",
    "purpose": "Consultar carteiras e necessidades pedagógicas.",
    "features": "Buscar professor; abrir vínculos, pendências e orientações; consultar desenvolvimento docente quando autorizado.",
    "rules": "Ordenação por nome e filtros operacionais, sem ranking, produtividade ou comparação de qualidade."
  },
  {
    "id": "C-05",
    "title": "Alunos",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F01, F02",
    "purpose": "Encontrar pessoas e distinguir suas jornadas.",
    "features": "Buscar nome; filtrar núcleo ou modalidade; abrir cada matrícula; consultar resumo transversal permitido.",
    "rules": "Piano e canto, por exemplo, têm leituras e objetivos separados. Dados administrativos são espelhados do Emusys."
  },
  {
    "id": "C-06",
    "title": "Ciclos pedagógicos",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F04, F05, F09",
    "purpose": "Organizar nivelamentos, relatórios e revisões da jornada.",
    "features": "Definir público, período, prazo, matrizes e responsáveis; revisar abertura; acompanhar rascunhos, envios, devoluções e conclusão.",
    "rules": "Datas e regras exibidas são exemplos configuráveis, não novos compromissos institucionais. Abrir ciclo gera tarefas contextualizadas."
  },
  {
    "id": "C-07",
    "title": "Revisão de relatórios",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F05",
    "purpose": "Revisar e aprovar a comunicação pedagógica.",
    "features": "Abrir proposta; comentar um bloco; devolver com orientação; aprovar versão; preparar entrega pelo perfil autorizado.",
    "rules": "Aprovação congela a versão. Entrega registra meio, data e responsável; erro na entrega não deve aparecer como documento entregue."
  },
  {
    "id": "C-08",
    "title": "Acompanhamento de nivelamentos",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F04",
    "purpose": "Conferir leituras e exceções com evidências.",
    "features": "Filtrar ciclo e modalidade; abrir as duas dimensões; validar leitura; devolver critério; analisar Não aplicável e sua vigência.",
    "rules": "Não aplicável pede justificativa, duração temporária ou permanente e validação. Não aciona Singular automaticamente."
  },
  {
    "id": "C-09",
    "title": "Experiências musicais",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F08",
    "purpose": "Analisar indicações e decidir próximos passos.",
    "features": "Conferir objetivo, momento, cuidados, elegibilidade e vaga; aprovar análise, aguardar vaga ou registrar que não é indicada agora.",
    "rules": "Aprovação pedagógica e confirmação de participação são etapas diferentes. Valores não aparecem ao professor."
  },
  {
    "id": "C-10",
    "title": "Inconsistências",
    "role": "Coordenação",
    "module": "Jornada Musical",
    "flow": "F01, F10",
    "purpose": "Acompanhar correções entre a operação e o Portal.",
    "features": "Consultar divergência e origem; encaminhar ao Atendimento; acompanhar correção no Emusys e sincronização; encerrar após conferência.",
    "rules": "O Portal não oferece edição paralela de cadastro administrativo. Falha isolada afeta somente o registro envolvido."
  },
  {
    "id": "C-11",
    "title": "Núcleo Singular",
    "role": "Coordenação",
    "module": "Expansão da Jornada",
    "flow": "F07",
    "purpose": "Organizar suporte pedagógico após triagem humana.",
    "features": "Registrar barreira observada; estabelecer plano de suporte, responsável, aplicação e revisão; manter, ajustar, encerrar ou reabrir.",
    "rules": "Sem diagnóstico. Notas restritas têm acesso próprio; professor e substituto recebem apenas orientações necessárias."
  },
  {
    "id": "C-12",
    "title": "Recital Larmonia",
    "role": "Coordenação",
    "module": "Expansão da Jornada",
    "flow": "F08",
    "purpose": "Acompanhar leitura pedagógica e preparação da participação.",
    "features": "Gestão por edição, leitura docente, condições e resposta familiar, confirmação, apresentações, repertório, duração e filtros. Exportações CSV de participantes confirmados e apresentações.",
    "rules": "Apto com acompanhamento, Apto, Ainda não apto, Não avaliado e Avaliação da coordenação são decisões do ciclo. Cada canção tem até 3 minutos conforme orientação atual."
  },
  {
    "id": "C-13",
    "title": "Encontros e Sessões",
    "role": "Coordenação",
    "module": "Expansão da Jornada",
    "flow": "F08",
    "purpose": "Compor grupos e acompanhar experiências coletivas.",
    "features": "Manter ofertas separadas por tipo; conferir objetivo, público, vagas e condição de acesso; gerir confirmação, grupo, presença e realização.",
    "rules": "Encontros e Sessões têm regras e históricos próprios. Condição de acesso não é matrícula automática."
  },
  {
    "id": "C-14",
    "title": "Trocas e substituições",
    "role": "Coordenação",
    "module": "Expansão da Jornada",
    "flow": "F06",
    "purpose": "Organizar acessos e continuidade entre professores.",
    "features": "Definir substituição ou troca; selecionar período e escopo; conferir resumo; distribuir pendências; revisar antes de autorizar.",
    "rules": "Acesso temporário expira. O vínculo anterior e a autoria permanecem históricos; concessões extraordinárias seguem a Direção."
  },
  {
    "id": "D-01",
    "title": "Visão institucional",
    "role": "Direção",
    "module": "Governança",
    "flow": "F09, F10",
    "purpose": "Acompanhar a coerência e a capacidade institucional.",
    "features": "Consultar pendências por tipo, ciclos, temas de apoio e oportunidades coletivas; aprofundar uma fila quando necessário.",
    "rules": "Acesso integral não transfere automaticamente a condução cotidiana da Coordenação. Não há ranking individual."
  },
  {
    "id": "D-02",
    "title": "Situações sensíveis",
    "role": "Direção",
    "module": "Governança",
    "flow": "F07, F10",
    "purpose": "Decidir situações que exigem autoridade institucional.",
    "features": "Abrir contexto restrito; conferir envolvidos autorizados; registrar decisão, motivo, próxima ação, responsável e prazo.",
    "rules": "A intervenção fica auditada. Somente a orientação necessária retorna ao professor; anotações restritas não seguem à família."
  },
  {
    "id": "D-03",
    "title": "Governança de acessos",
    "role": "Direção",
    "module": "Governança",
    "flow": "F10",
    "purpose": "Controlar quem pode agir, em qual escopo e por quanto tempo.",
    "features": "Consultar usuários e papéis; revisar solicitação; conceder escopo e vigência; revogar ou encerrar acesso com motivo.",
    "rules": "Operação técnica pode ser delegada, sem delegar autoridade pedagógica. Saída ou mudança de função trata pendências e histórico."
  },
  {
    "id": "D-04",
    "title": "Auditoria",
    "role": "Direção",
    "module": "Governança",
    "flow": "F10",
    "purpose": "Consultar a memória das ações relevantes.",
    "features": "Filtrar ator, ação, período e objeto; abrir evento; comparar versão anterior e posterior; consultar justificativa e origem.",
    "rules": "Eventos são de consulta. Autor e data vêm da sessão e do servidor no produto real, não de campos editáveis."
  },
  {
    "id": "D-05",
    "title": "Configurações institucionais",
    "role": "Direção",
    "module": "Governança",
    "flow": "F10",
    "purpose": "Definir regras de acompanhamento e visibilidade.",
    "features": "Revisar periodicidade, aprovadores, responsabilidades, condições operacionais das experiências e notificações; comparar alterações antes de confirmar.",
    "rules": "Regras versionadas não reescrevem decisões anteriores. Os valores de demonstração não são novas regras aprovadas."
  },
  {
    "id": "S-01",
    "title": "Acesso ao Portal",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F10",
    "purpose": "Entrar com identidade individual.",
    "features": "Informar credenciais; recuperar acesso; receber o ambiente autorizado pelo perfil. Na proposta, escolher um perfil abre somente dados ilustrativos.",
    "rules": "O seletor de demonstração não representa autenticação ou autorização. No produto real o usuário não escolhe privilégios ao entrar."
  },
  {
    "id": "S-02",
    "title": "Notificações",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F09, F10",
    "purpose": "Reunir avisos com acesso direto à ação.",
    "features": "Abrir comunicado contextual; marcar como lido; consultar histórico de avisos.",
    "rules": "A mensagem externa não mostra nome, diagnóstico ou contexto sensível. A autorização é conferida novamente na abertura."
  },
  {
    "id": "S-03",
    "title": "Sem acesso",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F10",
    "purpose": "Explicar vínculo expirado ou escopo insuficiente.",
    "features": "Voltar à área permitida ou solicitar suporte.",
    "rules": "Não revelar conteúdo, aluno ou detalhes protegidos na mensagem de erro. A tela não deve sugerir que o usuário pode conceder acesso a si mesmo."
  },
  {
    "id": "S-04",
    "title": "Recuperar acesso",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F10",
    "purpose": "Solicitar recuperação de forma clara.",
    "features": "Informar e-mail; receber orientação de próximo passo; retornar ao acesso.",
    "rules": "Confirmação genérica evita revelar existência de conta. No protótipo não há envio de e-mail nem armazenamento de credenciais."
  },
  {
    "id": "S-05",
    "title": "Tudo em dia",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F09",
    "purpose": "Mostrar ausência real de tarefas.",
    "features": "Consultar alunos ou voltar ao início.",
    "rules": "Não inventar alertas, metas ou ocupação para preencher espaço vazio."
  },
  {
    "id": "S-06",
    "title": "Carregamento",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F10",
    "purpose": "Preservar orientação durante a busca de dados.",
    "features": "Manter estrutura e sinal de carregamento; apresentar resultado ou erro recuperável.",
    "rules": "Não exibir dados antigos como se pertencessem a outra sessão. Na galeria, o estado é mantido para inspeção."
  },
  {
    "id": "S-07",
    "title": "Erro recuperável",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F10",
    "purpose": "Informar falha sem perder o trabalho.",
    "features": "Tentar novamente ou voltar mantendo rascunho quando permitido.",
    "rules": "Exibe uma mensagem útil sem stack trace ou segredo. Sucesso só aparece após confirmação real no produto."
  },
  {
    "id": "S-08",
    "title": "Conexão interrompida",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F10",
    "purpose": "Distinguir rascunho de envio confirmado.",
    "features": "Informar que o envio aguarda conexão; permitir retomada e tentativa controlada.",
    "rules": "Não promete operação offline completa. O produto real deve preservar o rascunho com segurança e impedir acesso fora da sessão."
  },
  {
    "id": "S-09",
    "title": "Conflito de versão",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F02, F10",
    "purpose": "Resolver alterações concorrentes sem sobrescrever o histórico.",
    "features": "Comparar versão atual e rascunho; reabrir a atual; reaplicar ajustes e revisar.",
    "rules": "Nunca descartar silenciosamente a alteração de outra pessoa nem declarar sincronização sem confirmação."
  },
  {
    "id": "S-10",
    "title": "Confirmação e próximo passo",
    "role": "Compartilhado",
    "module": "Acesso e estados",
    "flow": "F03, F07",
    "purpose": "Confirmar o que aconteceu e quem conduz a seguir.",
    "features": "Consultar resumo e protocolo; seguir para Orientações ou voltar à ficha.",
    "rules": "Mensagens distinguem Salvo, Enviado para análise, Aprovado e Entregue. Na proposta todos os envios são simulações."
  },
  {
    "id": "A-01",
    "title": "Fila do Atendimento",
    "role": "Atendimento",
    "module": "Operação autorizada",
    "flow": "F01, F10",
    "purpose": "Resolver somente os encaminhamentos operacionais recebidos.",
    "features": "Conferir divergência de horário ou matrícula; registrar tratamento no Emusys; devolver resolução para conferência.",
    "rules": "Sem acesso à narrativa pedagógica completa, níveis, notas sensíveis ou decisões da Coordenação."
  },
  {
    "id": "T-01",
    "title": "Integração Emusys",
    "role": "Técnico",
    "module": "Governança",
    "flow": "F10",
    "purpose": "Acompanhar a entrada administrativa de dados.",
    "features": "Consultar última execução, registros processados e falhas; abrir item afetado; solicitar reprocessamento autorizado.",
    "rules": "Integração Emusys para Portal, somente leitura. Não apagar por ausência em lote parcial; reprocessamento não duplica matrículas."
  },
  {
    "id": "T-02",
    "title": "Matrículas e vínculos",
    "role": "Técnico",
    "module": "Governança",
    "flow": "F01, F06, F10",
    "purpose": "Inspecionar a relação pessoa, matrícula e jornada.",
    "features": "Conferir identificadores externos e vigência; consultar jornadas relacionadas; encaminhar ambiguidade para tratamento.",
    "rules": "Não criar aluno manualmente nem conciliar pelo nome. Modalidades e jornadas permanecem distintas."
  },
  {
    "id": "T-03",
    "title": "Matrizes e versões",
    "role": "Técnico",
    "module": "Governança",
    "flow": "F04, F10",
    "purpose": "Operar a publicação de matrizes já conferidas pedagogicamente.",
    "features": "Consultar versão e cobertura; inspecionar Conteúdo Musical e Conteúdo Técnico; acompanhar homologação; preparar publicação autorizada.",
    "rules": "A equipe pedagógica valida o conteúdo. Foco Pedagógico e Indicador de Progressão são referências; não viram terceira e quarta dimensões."
  },
  {
    "id": "T-04",
    "title": "Recuperação e funcionamento",
    "role": "Técnico",
    "module": "Governança",
    "flow": "F10",
    "purpose": "Acompanhar integridade e continuidade técnica.",
    "features": "Consultar funcionamento, cópias e evidências de restauração; preparar recuperação para ambiente isolado e autorização correspondente.",
    "rules": "Uma cópia existente não prova recuperação. O protótipo não executa backup, restauração nem altera a plataforma existente."
  },
  {
    "id": "F-01",
    "title": "Meu desenvolvimento",
    "role": "Professor",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Reunir a jornada formativa do professor.",
    "features": "Consultar próxima formação, trilhas, atividades e encaminhamentos; retomar estudo ou aplicação.",
    "rules": "Módulo previsto para expansão. Indicadores de conclusão medem percurso, não qualidade docente."
  },
  {
    "id": "F-02",
    "title": "Perfil acadêmico",
    "role": "Professor",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Organizar atuação e percurso profissional.",
    "features": "Consultar funções, modalidades e núcleos; registrar formação externa para validação; consultar atuação como ministrante.",
    "rules": "Mudança de função não apaga histórico. Dados administrativos e acadêmicos têm origens e permissões próprias."
  },
  {
    "id": "F-03",
    "title": "Histórico formativo",
    "role": "Professor",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Preservar participações e aprendizados ao longo do tempo.",
    "features": "Filtrar edição e tipo; consultar presença, carga horária, conclusão, justificativa, devolutiva e aplicação.",
    "rules": "Ausência e dispensa permanecem no histórico. Presença não equivale automaticamente a aprendizagem ou aplicação."
  },
  {
    "id": "F-04",
    "title": "Catálogo de formações",
    "role": "Professor",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Encontrar oportunidades adequadas à prática.",
    "features": "Filtrar Encontros MIL, LPMs, cursos, oficinas, protocolos e formações externas; abrir uma oferta.",
    "rules": "Recomendação e obrigatoriedade são apresentadas com contexto e autoria, sem sugestões automáticas tratadas como decisão."
  },
  {
    "id": "F-05",
    "title": "Oferta e materiais",
    "role": "Professor",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Conhecer uma edição e seus critérios de participação.",
    "features": "Consultar objetivo, ministrante, datas, carga, vagas, materiais e requisitos; registrar interesse ou inscrição quando disponível.",
    "rules": "O calendário da proposta é ilustrativo. Inscrição, presença e conclusão são estados diferentes."
  },
  {
    "id": "F-06",
    "title": "Trilha formativa",
    "role": "Professor",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Percorrer conteúdos e atividades com sequência clara.",
    "features": "Consultar etapas e pré-requisitos; abrir material; realizar atividade; retomar o ponto de estudo.",
    "rules": "Conclusão da trilha depende dos critérios da oferta. O Portal futuro não duplica silenciosamente o funcionamento atual do Classroom."
  },
  {
    "id": "F-07",
    "title": "Atividade e devolutiva",
    "role": "Professor",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Registrar compreensão e receber orientação.",
    "features": "Consultar proposta; preparar resposta; anexar evidência quando requerida; enviar; receber feedback e revisar.",
    "rules": "A atividade tem prazo e critério explícitos. Feedback humano preserva autoria e versões."
  },
  {
    "id": "F-08",
    "title": "Encaminhamento formativo",
    "role": "Professor",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Conectar uma necessidade real a um percurso de formação.",
    "features": "Consultar origem autorizada, objetivo, caráter, formação indicada, responsável, prazo e aplicação esperada.",
    "rules": "Referências a alunos são minimizadas. Recomendado ou obrigatório precisa de decisão humana e justificativa."
  },
  {
    "id": "F-09",
    "title": "Aplicação na prática",
    "role": "Professor",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Acompanhar como o estudo muda a condução da aula.",
    "features": "Planejar ação observável; registrar uso e resposta percebida; anexar evidência opcional; enviar para revisão de efeito.",
    "rules": "Não transforma evolução do aluno em nota automática do professor. Vínculos citados respeitam a autorização."
  },
  {
    "id": "F-10",
    "title": "Síntese de desenvolvimento",
    "role": "Coordenação",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Integrar evidências para uma leitura qualitativa.",
    "features": "Consultar participação, aprendizagem, aplicação, apropriação da MIL, cooperação e responsabilidade; registrar síntese e próximos focos.",
    "rules": "Sem nota automática, ranking ou selo de bom professor. Distingue dificuldade técnica de outras necessidades de acompanhamento."
  },
  {
    "id": "F-11",
    "title": "Gestão da formação MIL",
    "role": "Coordenação",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Organizar ofertas, trilhas e acompanhamento institucional.",
    "features": "Criar edição, definir público e critérios; acompanhar vagas, presença e devolutivas; encaminhar formação e planejar necessidades coletivas.",
    "rules": "Ministrante tem acesso somente à oferta sob sua responsabilidade. Direção acompanha necessidades agregadas e decisões de investimento."
  },
  {
    "id": "F-12",
    "title": "Área do ministrante",
    "role": "Ministrante",
    "module": "Desenvolvimento Docente",
    "flow": "M02",
    "purpose": "Conduzir uma oferta e suas devolutivas autorizadas.",
    "features": "Consultar participantes, registrar presença e justificativa, disponibilizar material e devolver atividades.",
    "rules": "Sem acesso geral às jornadas dos alunos ou observações restritas da Coordenação. Conclusão segue critérios da oferta."
  },
  {
    "id": "P-18",
    "title": "Agenda",
    "role": "Professor",
    "module": "Jornada Musical",
    "flow": "F01",
    "purpose": "Consultar atendimentos e agir no contexto correto.",
    "features": "Segunda a sábado; data e navegação; individual, dupla e turma; alertas ligados às solicitações e registros.",
    "rules": "Cancelamento não gera registro pendente. Ler orientação não conclui pedido. Dados ilustrativos."
  }
];

window.STUDENTS=[
{name:'Helena Duarte',initials:'HD',age:9,instrument:'Violino',nucleus:'Formação Musical',time:'14h00',day:'Qua',teacher:'Marina',status:'Revisar jornada',color:'blue',route:'P-03'},
{name:'Caio Mendes',initials:'CM',age:6,instrument:'Guitarra',nucleus:'Base Musical',time:'15h00',day:'Qua',teacher:'Marina',status:'Base Musical',color:'orange',route:'P-17'},
{name:'Lia Campos',initials:'LC',age:3,instrument:'Teclado',nucleus:'IM2',time:'16h00',day:'Qua',teacher:'Marina',status:'Observação MISA',color:'yellow',route:'P-16'},
{name:'Helena Duarte',initials:'HD',age:9,instrument:'Canto',nucleus:'Formação Musical',time:'10h00',day:'Sex',teacher:'Joana',status:'Outro vínculo',color:'blue',route:'P-03'}
];
window.MOMENT=[['Objetivo','Construir segurança para tocar pequenas melodias com prazer.'],['Foco atual','Sustentar a pulsação em frases curtas, com escuta antes da execução.'],['Conteúdos e repertório','Melodias por imitação, cordas soltas e contrastes de duração.'],['Estratégias','Ouvir, cantar e tocar; alternar modelo e resposta em pequenos trechos.'],['Cuidados pedagógicos','Oferecer tempo para a tentativa e pausar quando houver tensão corporal.'],['Próxima revisão','23/09/2026']];
window.TASKS=[['Revisar o Momento Atual','Helena Duarte · Violino','Até 11 set','P-05','Revisão prevista'],['Ajustar o relatório','Helena Duarte · Violino','Até 14 set','P-09','Devolvido'],['Conferir a continuidade','Helena Duarte · Violino','Até 15 set','P-10','Solicitado']];
window.CASES=[
{name:'Helena Duarte',type:'Apoio à condução',teacher:'Marina',status:'Sem triagem',priority:'Em breve',owner:'Coordenação',deadline:'10 set',next:'Conferir estratégias já tentadas'},
{name:'Caio Mendes',type:'Adaptação da proposta',teacher:'Marina',status:'Em andamento',priority:'Orientação',owner:'Coordenação',deadline:'11 set',next:'Revisar a resposta à mediação'},
{name:'Lia Campos',type:'Intervenção na aula',teacher:'Marina',status:'Urgentes',priority:'Urgente',owner:'Coordenação',deadline:'Hoje',next:'Confirmar contato direto'},
{name:'Helena Duarte',type:'Horário divergente',teacher:'Marina',status:'Aguardando outra área',priority:'Orientação',owner:'Atendimento',deadline:'12 set',next:'Conferir agendamento no Emusys'}
];
