# Fechamento funcional P → C → P

Data: 17/09/2026. Ambiente: versão Next.js demonstrativa, estado local da sessão. Não equivale a homologação multiusuário, integração Emusys ou envio real de mensagens.

## Alterações

- C06: ciclo aberto/encerrado, revisão de atividades vinculada à versão enviada, devolução justificada, histórico e bloqueio de encerramento enquanto houver atividade não concluída. A versão devolvida precisa de novo envio. Ciclo encerrado sai das pendências P11.
- C07/P09: aprovação apenas da versão em análise; entrega externa registrada por versão, incluindo falhas e tentativas. O portal não envia o relatório à família nesta implementação.
- C08/P08: validação ou devolução individual de exceção Não aplicável, motivo, autoria, histórico, validade temporária e nova revisão quando os dados da exceção mudam. Retornos e vencimentos geram pendência.
- C10/P14/A01: correção na origem, conferência de sincronização e encerramento separados. Sem correção registrada e conferência, encerramento bloqueado; reabertura preserva histórico.
- C13/P07: ofertas com objetivo, critérios, condição, data, horário, grupo, vagas, confirmação vinculada à oferta, presença, realização e cancelamento. Limite de vagas e duplicidade conferidos; realização exige presença registrada e data não futura. Retorno visível ao professor.
- Formulários: valor inicial dos selects coerente com opção exibida; campo horário nativo; correção de identificadores em contexto HTTP; correção de avisos React de chaves; leitura de aptidão do Recital não exibida para encontros/sessões.

## Evidência em navegador

Navegador controlado na prévia supervisionada do mesmo checkout publicado. Interações por controles da interface, com dados demonstrativos; nenhuma escrita direta no armazenamento do navegador.

| Percurso | Resultado observado |
|---|---|
| Catálogo P/C | 18 rotas P e 14 rotas C abertas, título identificado, navegação em Next |
| P02 → P03 | Abrir jornada da aluna, ações e linha do tempo presentes |
| P09 → C07 → P09 | Envio, devolução, novo envio, aprovação e falha de entrega registrada visíveis no professor |
| P08 → C08 → P08 | Exceção Não aplicável salva após revisão dos 10 níveis/eixos, validada pela coordenação, Validado visível na P08 |
| C06 → P11 → P09 → C07 → C06 → P11 | Ciclo gerou pendência; envio e aprovação concluíram atividade; encerramento retirou pendência |
| P14 → C10 → A01 → C10 → P14 | Comunicação criada, encaminhada, correção operacional registrada, sincronização conferida, encerramento visível na P14; botão Voltar retornou ao detalhe C10 |
| C13 → P07 → C13 → P07 | Oferta criada; indicação recebida; participação confirmada ocupou 1/1 vaga; presença e realização voltaram ao professor |
| P06 → C02/C03 → P06 → C03 → P06 | Pedido novo, orientação, retorno Ajudou, encerramento e histórico preservados |

Datas inseridas nos testes pelo teclado; registros de teste ficam somente na sessão de QA, não são dados iniciais distribuídos.

## Verificação automatizada

`npm test` aprovado: domínio de apoio, privacidade de notas, edição concorrente local, preservação de migração, agenda sem domingo, contratos das 32 rotas P/C e catálogo de 64 referências, ciclos, relatório, mapa, Singular, inconsistência, substituição, ofertas, rascunhos e escalabilidade de listagens com 480 jornadas adicionais, 36 docentes adicionais e 180 registros. Verificação React não substitui navegação nem ensaio de carga multiusuário.

`npm run build` aprovado (68 páginas estáticas, incluindo rotas auxiliares); TypeScript aprovado.

Substituição, evolução infantil, demais variantes de aulas e Singular tiveram verificação automatizada nesta rodada, mas não percurso completo de gravação no navegador. Não declarar toda a matriz de cenários como homologada.

## Dependências ainda abertas

1. Matrizes oficiais de Violão e Ukulele: os arquivos citados no histórico não estavam disponíveis no workspace desta execução; não se criaram conteúdos substitutos.
2. Critérios oficiais dos três níveis do Núcleo Singular: não inventados. A interface deve continuar sinalizando a dependência institucional.
3. Produção: autenticação, autorização de servidor, banco persistente compartilhado, integrações reais e carga multiusuário ainda não implementados. O controle de vagas atual vale para o estado da sessão, não para concorrência entre usuários reais.
4. Homologação de todas as variantes em desktop/tablet/mobile permanece distinta desta rodada funcional; revisão visual ampla foi adiada pela usuária.

## Complemento — item 1, validação no navegador

Rodada de 17/09/2026 posterior ao fechamento inicial. Substitui a pendência de navegação dos quatro grupos abaixo; não amplia a homologação para produção ou todos os dispositivos.

| Grupo | Percurso exercitado e evidência |
|---|---|
| Aula individual | P04 Helena: presença, trabalho, observação e continuidade salvos; C05 exibiu todos; C06 publicou orientação específica; P03 mostrou a orientação e a última aula |
| Dupla IM2 | P02 → jornada do grupo → P04: Lia presente com observação, Léo ausente; C05 de Lia exibiu seu registro; C05 de Léo exibiu somente ausência, sem observação da colega |
| Turma IM1 | P04 Clara/Bento: observações distintas salvas; correção de Clara gerou versão 2; retorno à jornada do grupo preservou o grupo e exibiu aula Realizada |
| Evolução IM1 | P03 → P16 Clara: observação criada e editada, versão antiga preservada; C08 leu a versão atual e orientou continuidade; P11 abriu a devolutiva na P06 |
| Evolução IM2/IM3 | P16 Lia e Luiza: observações em referências próprias de cada etapa, confirmadas na C08; troca de jornada não misturou registros |
| Substituição | C14 Davi: período e docente demonstrativos; P18 exibiu acesso P10 e orientação; registro e correção geraram versões 1/2; C05 mostrou observações antigas e atuais; C14 passou a indicar registro recebido e acesso ao histórico |
| Singular | C11 Davi: ativação → P03 plano visível → P06 retorno → C03; encerramento da conversa preservou plano ativo; revisão do plano voltou à P03; encerramento próprio do plano removeu sinalização ativa e preservou conversas no histórico |
| Cancelamento | P18 Caio: aula cancelada sem ação de registro. Teste de domínio confirmou que registros existentes não reativam ocorrência cancelada |

Correções desta rodada:
- Estado realizado derivado de registro salvo, sem sobrepor cancelamento. A edição não exige confirmar novamente uma aula já registrada.
- Retorno do registro coletivo mantém o contexto do grupo.
- Histórico de versões de aula expõe participação, observação e continuidade; na jornada individual, restringe os dados ao aluno selecionado.
- C14 indica por ocorrência se há registro recebido, sua versão e acesso à jornada correspondente.

As substituições usam o perfil demonstrativo disponível. Autorização real por docente, expiração de acesso em servidor e concorrência entre usuários continuam dependendo da etapa de produção. Critérios dos três níveis Singular e matrizes ausentes não foram inventados.

Testes automatizados, TypeScript e compilação aprovados após os ajustes. Dados QA permanecem na sessão do navegador, fora dos dados iniciais publicados.
