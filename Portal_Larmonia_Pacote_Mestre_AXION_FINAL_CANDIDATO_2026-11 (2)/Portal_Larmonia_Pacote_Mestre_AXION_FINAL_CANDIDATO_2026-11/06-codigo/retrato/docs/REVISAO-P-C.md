# Revisão das ligações Professor e Coordenação

14/09/2026 — atualização posterior à versão 17.

## Entregue nesta atualização

- C-02: lista compacta, 10 pedidos por página, divisões por próximo responsável, busca, filtros, ordenação, contagem e retorno à mesma página.
- C-03: decisão orientada por ação, campos condicionais, nota interna separada, última atualização, histórico e conferência antes de registrar.
- Prioridade percebida pelo professor preservada em novos pedidos. Prioridade da coordenação armazenada separadamente. Registros antigos sem origem recuperável exibem “Prioridade registrada anteriormente”, sem inventar o valor original.
- C-01 consulta a fila compartilhada e os relatórios atuais.
- C-04/C-05/C-08 consultam jornadas e leituras sem mudar para o perfil Professor.
- C-06 abre tarefas de ciclo na P-11/P-01, com acesso ao relatório, mapa ou Momento Atual. Mantém publicação de orientações e comunicados.
- C-07 lê o relatório do professor, devolve ajuste por bloco e aprova a versão específica. Não realiza envio externo.
- C-10 registra devolutiva visível nos encaminhamentos da P-14.
- C-11 atualiza o plano compartilhado na jornada, mantém versões e vincula uma conversa ao aluno correto. Encerrar o plano não encerra a conversa automaticamente.
- C-14 vincula substituições às ocorrências do período. Mantém os registros anteriores e registra transições demonstrativas.
- C-12 permite consultar apresentação mantendo o perfil Coordenação.

## Verificação

Execução simulada de todas as rotas P-01 a P-18 e C-01 a C-14, com testes específicos de 30 pedidos, paginação, retorno, prioridades independentes, notas restritas, resposta docente, revisão de relatório, tarefas de ciclo, Singular, substituição e inconsistências.

As verificações existentes das telas P também passaram: registros coletivos/individuais, históricos, rascunhos, evolução infantil, agenda e navegação de retorno.

## Limites e decisões ainda necessárias

- Não houve validação visual em navegador real. O projeto estático não tem prévia compatível com o navegador disponível. Alinhamento, toque, foco e sobreposição continuam pendentes de conferência real.
- Trata-se de uma demonstração no navegador: não há autenticação operacional por professor, banco compartilhado entre usuários, integração Emusys ou entrega de relatório à família.
- A troca definitiva registra a transição e a referência docente demonstrativa. A aplicação de permissões reais e distribuição de carteiras depende da implementação de vínculos e autenticação.
- Os três níveis do Singular não receberam critérios inventados. A definição institucional permanece pendente.
- Publicação de orientações conserva o escopo por núcleo já existente. Destinatários mais específicos e validação completa de permissões continuam parte da revisão das telas C.
- C-09/C-12/C-13 mantêm indicações, decisões e disponibilidade compartilhadas. A configuração operacional completa de eventos coletivos ainda precisa ser definida ao revisar essas telas.
- Matrizes não carregadas continuam identificadas como indisponíveis, sem conteúdo pedagógico fabricado.

Não considerar o conjunto C inteiro aprovado apenas pela conclusão desta integração. A revisão individual das telas C deve prosseguir sobre esses percursos compartilhados.
