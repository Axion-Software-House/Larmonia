# Revisão das dependências C ↔ P — 15/09/2026

Escopo: código Next, componentes renderizados em React e execução dos callbacks reais de formulários sobre a mesma sessão demonstrativa. Não equivale à navegação visual no navegador. Não há autenticação operacional, persistência multiusuário nem integração real com Emusys/Classroom.

| Tela C | Dependência P | Resultado da revisão |
|---|---|---|
| C-01 | P-06, P-09, P-11 | Painel deriva pedidos e relatórios do estado compartilhado; acessos à fila e análises. |
| C-02 | P-06 | Fila com busca, responsável, prioridade própria da coordenação, próximo ator e páginas de 10 pedidos. Filtros preservados em rascunho. |
| C-03 | P-06, P-12 | Prioridade original preservada, notas internas excluídas da projeção do professor e leitura independente de resposta. Acrescentados acessos C-05/C-11 mantendo o aluno. |
| C-04 | P-02 | Lista de jornadas com acesso C-05; dados demonstrativos de docentes, sem diretório real de permissões. |
| C-05 | P-03, P-05, P-13 | Histórico compartilhado. Corrigidos rótulos e referência inicial do Momento Atual; acrescentadas orientações consultivas e acesso C-06. Consulta pela coordenação não marca leitura do professor. |
| C-06 | P-03, P-05, P-08, P-09, P-11, P-17 | Ciclos geram tarefas a partir de versões. Acrescentados acessos às atividades. Orientações agora filtram núcleo, etapa, modalidade, grupo e aluno; validam destinatários; preservam versões e geram novidade. |
| C-07 | P-09 | Envio, devolução por bloco, correção com histórico e decisão usam mesmo relatório. Entrega externa à família não implementada. |
| C-08 | P-08, P-16, P-06 | Consulta mapa/evolução sem reclassificação pela coordenação. Corrigida pendência: orientação aguardando professor agora usa próximo ator, mesmo em acompanhamento. |
| C-09 | P-07 | Indicação, decisão pedagógica, condições institucionais e resposta da família separadas. Condições conferidas agora persistem e reaparecem na edição. |
| C-10 | P-14 | Devolutiva na mesma inconsistência; retorno operacional A-01 separado. Não altera Emusys. |
| C-11 | P-03, P-06 | Plano com responsável, revisão e histórico. Encerrar plano não encerra conversa. Atualização após conversa encerrada abre nova conversa, preservando anterior. Critérios oficiais dos três níveis continuam pendentes. |
| C-12 | P-07 | Filtro de recital sobre mesmas indicações/apresentações. Confirmação exige decisão favorável, condições e resposta aplicável. |
| C-13 | P-07 | Filtro de encontros sobre mesmas indicações e decisões. Programação é demonstrativa. |
| C-14 | P-10, P-18 | Transição vincula ocorrências, vigência e orientação; substituição e troca definitiva distintas, mantendo histórico. Permissão real de acesso depende de autenticação futura. |

## Orientações pedagógicas

A referência institucional permanece separada da orientação editável. Escopos compatíveis são cumulativos: uma orientação geral não desaparece ao receber orientação individual. O comando “Marcar como consultada” remove apenas a novidade daquela publicação para aquela jornada. Rascunhos do formulário permanecem na sessão até publicação. Cada nova aula guarda uma cópia das orientações aplicáveis no momento do primeiro salvamento; editar a aula preserva essa cópia. Aulas anteriores sem cópia não são retroativamente preenchidas nesta migração. Atualizar uma orientação não modifica as aulas já salvas.

## Evidência automatizada

- Renderização das 64 referências do catálogo, incluindo todas as 14 C e 18 P.
- Contratos existentes: apoio P→C→P, notas internas, edição concorrente, relatório e ajuste, ciclo e pendência, Singular e encerramento independente, inconsistência e devolutiva, substituição, mapas, evolução e rascunhos.
- Regressões novas: escopo IM2 exclui IM1; filtro incompatível rejeitado; publicação concorrente rejeitada; conteúdo aparece em P-17; novidade desaparece com leitura; versões anteriores permanecem; aulas salvas não mudam com nova publicação; orientação da C-08 produz pendência para o professor.

## Para fechamento

A integração funcional do protótipo pode ser revisada pelo link. Permanecem pendentes a validação visual interativa em computador/celular, as definições institucionais dos níveis do Singular e as integrações reais. Não afirmar que a navegação completa no navegador foi aprovada com base nesta auditoria de código.
