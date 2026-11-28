# Decisões de incorporação Stitch × Portal real

**Princípio aprovado:** "Fidelidade ao Stitch = reproduzir a arquitetura visual aprovada sem fabricar dados, estados, taxonomias ou funcionalidades para tornar screenshots artificialmente idênticos."

O detalhamento de cada bloco está em `docs/INCORPORACAO-STITCH-P01.md` … `P16-P19.md`.

## Regras gerais

- Conteúdo real pode **aumentar ou reduzir a altura** da página em relação ao Stitch. A densidade foi ajustada com **progressive disclosure** (acordeões, "Mostrar mais", detalhes sob demanda), **sem remover função real**.
- **Não foram fabricados** estados, contagens, prazos, urgências, horários "agora", salas ou nomes para igualar screenshots.
- **Chips e rótulos demonstrativos** do Stitch não viraram taxonomia oficial quando não havia domínio correspondente.
- **Sem métricas de desempenho:** não há score, ranking, percentual, produtividade, nível geral nem SLA.
- **Duas colunas a partir de 1200 px** em todas as telas de registro; abaixo disso, uma coluna com painéis recolhidos.
- A **bottom navigation mobile** é a do shell do Portal, não o topo alternativo de cada referência.

## Por tela

| Tela | Diferença intencional aprovada |
|---|---|
| P-01 | Mural só com publicações reais (fica oculto se não houver); aulas e pendências da mesma fonte `attention()`. |
| P-02 / P-03 | Métricas da carteira sem avaliação docente. Jornada com densidade refinada: Singular compacto, orientações e próxima aula. O bloco P-17 fica integrado. |
| P-04 | **Não ganhou botão falso "Salvar rascunho"**: o rascunho é automático ("Rascunho preservado nesta sessão"). Campos de texto começam curtos e crescem. O plano da P-19 aparece só para consulta. |
| P-05 | Síntese vigente e versões reais; sem "pergunta norteadora" fixa. |
| P-06 | Pedido duplicado bloqueado pela regra de domínio. Complemento no mesmo pedido. |
| P-07 | **Indicar não confirma participação.** Ofertas vêm da Coordenação. |
| P-08 | **Estrutura curricular real**: matriz oficial do instrumento, duas dimensões (Conteúdo Musical e Técnico), estado por conteúdo, sem nível geral. Densidade refinada. |
| P-09 | **Sem geração automática de texto.** O professor escreve por blocos; devolução e aprovação são da Coordenação. |
| P-10 | **Não mostra o planejamento privado do titular** ("Consultar planejamento" não existe). Sem "Válido até 12h00", "Pós-Aula Ativo" nem "Salvar rascunho". O acesso temporário vem da transição da Coordenação (C-14). |
| P-11 | **Estados e categorias reais** do fluxo de origem. Sem "Urgente", "há 5 dias", "Histórico resolvido" nem "Marcar como resolvido". |
| P-12 | **Sem anotação interna nem "Salvar anotação interna"**, e não é chat. Resposta à Coordenação recolhida, com a regra da P-06. |
| P-13 | Tipos de evento da base; carregamento de 12 em 12 e filtro por semestre das datas reais (sem período nomeado fictício). |
| P-14 | Número de registro = identificador real (sem "INC-2026-0142"). Sem "Horário de referência" nem "Alterar estudante". |
| P-15 | Só as **duas preferências reais** de aviso. Sem e-mail, senha, tema, idioma, PWA nem dispositivos. Vínculos derivados da carteira, com síntese e detalhes. "Encerrar sessão" leva à S-01 e avisa se houver rascunho. |
| P-16 | **MISA + referências oficiais:** as dimensões são a leitura principal, e as 6 referências da etapa ficam na camada secundária. "Próximo convite" e dimensões são opcionais (decisão da Direção). Sem "pergunta norteadora". Não reutiliza estruturas de nível da P-08. |
| P-18 | **Não fabrica estados baseados na hora corrente** ("Acontecendo agora", "Agora na sala", "Finalizada há 1h"). Sem intervalo de almoço fictício nem motivo de cancelamento inexistente. |
| P-19 | **Não gera plano automaticamente** e não pré-preenche. Sem "Salvar rascunho", "Descartar rascunho" nem "Rascunho salvo às 10:42" (o rascunho real é automático). Sem contagem de caracteres, chips de repertório nem "inspiração". |

## Extensões de domínio aprovadas durante a incorporação

- **P-16 (27/09/2026):** a observação ganhou `dimensions` (lista opcional MISA) e `next` ("Próximo convite", opcional), preservados nas versões. Registros antigos não foram migrados.
- **P-19:** o pré-preenchimento automático (foco do Momento Atual e continuidade) foi **retirado**, conforme a regra "o professor é autor do planejamento".
- **RecordForm:** as opções opt-in `display: "choices" | "checks"`, `when` e `preview` servem só à variante Stitch.
