# Conferência das telas P — 14/09/2026

As definições explícitas do usuário prevalecem sobre as versões antigas dos documentos. As referências abaixo são os protótipos HTML recuperados no espaço de trabalho. A pesquisa de contexto não recuperou mensagens adicionais de aprovação; os arquivos e as decisões presentes na conversa são a base desta revisão.

| Tela | Referência recuperada | Correção integrada |
|---|---|---|
| P-01 | [p01-inicio-professor.html](referencias-aprovadas/p01-inicio-professor.html) | Agenda e atenção lado a lado; mural abaixo, com Recital. |
| P-02 | [p02-pendencias-contexto.html](referencias-aprovadas/p02-pendencias-contexto.html) | Totais, formatos, Hoje/Todos, busca, filtros, lista por dia e conferência administrativa. |
| P-03 | [p03-singular-momento-corrigido.html](referencias-aprovadas/p03-singular-momento-corrigido.html) | Três ações; Singular expandido; orientação do núcleo; Momento Atual em três tópicos; mapa/evolução e histórico. |
| P-04 | [p04-acabamento-visual.html](referencias-aprovadas/p04-acabamento-visual.html) | Três blocos verticais; continuidade anterior; estratégias opcionais; participação; salvar e pedir apoio. |
| P-05 | [p05-blocos-expansiveis.html](referencias-aprovadas/p05-blocos-expansiveis.html) | Três blocos expansíveis com síntese, seis campos preservados e revisão versionada. |
| P-06 | [p06-pedidos-em-blocos.html](referencias-aprovadas/p06-pedidos-em-blocos.html) | Pedidos por assunto e fluxo de dois passos; complementação no pedido existente. |
| P-07 | [p07-experiencias-em-blocos.html](referencias-aprovadas/p07-experiencias-em-blocos.html) | Experiências em blocos; quatro leituras para Recital; preparação somente após confirmação. |
| P-08 | [p08-foco-em-topicos.html](referencias-aprovadas/p08-foco-em-topicos.html) | Matriz por conteúdo, foco e indicadores em tópicos; sem rótulo A revisar, conforme decisão posterior. |
| P-09 | [p09-alerta-coordenacao.html](referencias-aprovadas/p09-alerta-coordenacao.html) | Alerta da Coordenação no topo; sínteses nos blocos; conferência integral. |
| P-10 | [p10-edicao-no-bloco.html](referencias-aprovadas/p10-edicao-no-bloco.html) | Aula de substituição autorizada; referências somente para consulta; registro próprio e edição com versões. |
| P-11 | [p11-assuntos-em-blocos.html](referencias-aprovadas/p11-assuntos-em-blocos.html) | Pendências e rascunhos em seletores; assuntos expansíveis e retorno ao contexto. |
| P-12 | [p12-orientacoes-por-aluno.html](referencias-aprovadas/p12-orientacoes-por-aluno.html) | Agrupamento aluno/pedido; acompanhamento e histórico; retorno sem encerramento automático. |
| P-13 | [p13-topicos-visiveis.html](referencias-aprovadas/p13-topicos-visiveis.html) | Filtros por tipo; tópicos visíveis no registro; mapas e relatórios históricos. |
| P-14 | [p14-inconsistencia-final.html](referencias-aprovadas/p14-inconsistencia-final.html) | Tipos definidos; aluno ausente; data opcional; protocolo para equipe administrativa. |
| P-15 | [p15-perfil-final.html](referencias-aprovadas/p15-perfil-final.html) | Conta e vínculos; foto até 5 MB com recorte e confirmação; suporte e complementos; saída. |
| P-16 | [p16-evolucao-final.html](referencias-aprovadas/p16-evolucao-final.html) | Última observação e histórico por referência; data, apoios, edição e versões. |
| P-18 · Agenda | [agenda-professor-alertas.html](referencias-aprovadas/agenda-professor-alertas.html) | Segunda a sábado; horário separado; nome individual apenas no cabeçalho; alerta contextual e retorno. |

P-17 é orientação integrada ao núcleo, como definido na conversa. MISA orienta planejamento e condução (Movimento, Interação, Som e Acolhimento); não é nivelamento. IM1/IM2/IM3 usam as referências individuais informadas pelo usuário, sem notas, percentuais ou progressão automática. Base e Formação usam o mapa do instrumento.

## Verificação

Os testes `tools/verify_approved.cjs` executam os scripts integrados, renderizam todas as rotas e verificam rascunhos, substituição e versões, evolução por referência, retorno à Coordenação, encaminhamento administrativo e Agenda. Os testes anteriores continuam verificando os fluxos compartilhados. A composição foi comparada no código com os protótipos; não houve verificação visual em navegador. O projeto estático não tem servidor compatível com a prévia supervisionada disponível.

Esta é uma demonstração com dados fictícios e armazenamento na sessão do navegador. Não implementa autenticação por perfil, Emusys, envio externo ou persistência de produção. Os nomes ilustrativos podem variar entre o protótipo isolado e a jornada integrada.

## P-17 integrada — 24/09/2026

P-17 identifica o bloco de orientação pedagógica dentro da P-03, não uma tela independente. A revisão visual segue de P-16 para P-18 (Agenda). Links de avisos abrem a Jornada do aluno no bloco expandido; a rota antiga redireciona preservando parâmetros e aluno selecionado. Conteúdo, autoria, versões e confirmação de consulta mantidos. Não criar Notas Pedagógicas: proposta desconsiderada. ZIPs anteriores não foram regenerados nesta revisão.
