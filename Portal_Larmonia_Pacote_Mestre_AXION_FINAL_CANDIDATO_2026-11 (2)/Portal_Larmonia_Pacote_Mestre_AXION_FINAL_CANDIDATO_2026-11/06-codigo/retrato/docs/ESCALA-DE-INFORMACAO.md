# Organização para 400+ alunos e 30+ professores

Atualização de 17/09/2026. Preserva os fluxos pedagógicos e o armazenamento demonstrativo existente.

## Aplicação

- C-01: resumo limitado a cinco pedidos, ordenado por prioridade e prazo, com acesso à fila completa.
- C-02: mantém dez pedidos por página; acrescenta assunto, prazo vencido/ausente, busca sem acentos e resumo de filtros ativos.
- C-04: diretório de professores; carteira individual aberta sob demanda. Deriva vínculos dos dados disponíveis, sem inventar cadastros reais.
- C-05, C-07, C-08, C-11 e C-14: sem aluno na URL, abrem listas de jornadas, com busca, núcleo, modalidade, professor e situação pertinente. Detalhe exige seleção explícita; deixa de abrir automaticamente o último aluno.
- C-06: criação de ciclo e publicação recolhidas; listas de ciclos, tarefas e orientações paginadas. Detalhamento sob demanda.
- C-09, C-12, C-13: indicações e apresentações compactas e paginadas; uma decisão/formulário por registro aberto. Filtros de participação/data e exportações preservados.
- C-10: busca e filtros na fila de inconsistências; somente a selecionada abre devolutiva.
- P-02: carteira paginada mantendo grupos por dia, contagens, filtros e acessos às jornadas.
- P-07, P-11, P-12 e P-13: apresentação progressiva de experiências, pendências, orientações e histórico. A linha do tempo individual permanece no desenho aprovado.
- Seletores extensos: campo de busca e até 15 opções por página, seleção explícita, navegação por teclado com controles nativos e retorno ao seletor.
- Jornada com mesmo nome e instrumento recebe referência adicional para evitar seleção ambígua.

## Componentes compartilhados

Collection organiza busca, filtros ativos, estado vazio, 20 registros por página e detalhe identificado na URL. Pagination informa intervalo e total. Filtros/páginas usam a sessão existente, separados por lista. Hook de posição guarda rolagem por URL e restaura após montagem; intervenção do usuário interrompe a restauração. A verificação visual desse comportamento ainda está pendente.

## Verificação executada

Renderização React e callbacks reais dos formulários, além da compilação TypeScript e geração Next.

Cenário adicional somente em memória de teste: 480 jornadas, 36 docentes e 180 pedidos, indicações e inconsistências. Verificações: limites de 10/20 registros, um formulário no detalhe, busca sem acentos, mesmo nome em instrumentos diferentes, filtro por docente, página 3 recuperada e página inválida ajustada no resultado vazio. Os dados fictícios de volume não são incorporados à sessão do usuário.

As regressões P↔C continuam na mesma suíte: relatórios, orientações, leitura e pendência, Singular, inconsistências, transições, nivelamento e evolução.

## Limites

Não é teste visual interativo em navegador nem prova de capacidade multiusuário. O portal continua demonstrativo, sem banco operacional, autenticação por docente e Emusys reais. A organização implementada prepara a interface; a validação de produção deve incluir consultas paginadas no servidor, permissões e dados reais na etapa correspondente. Módulos D/A/T/F/S mantêm seu escopo anterior e não receberam esta revisão detalhada de listas P/C.
