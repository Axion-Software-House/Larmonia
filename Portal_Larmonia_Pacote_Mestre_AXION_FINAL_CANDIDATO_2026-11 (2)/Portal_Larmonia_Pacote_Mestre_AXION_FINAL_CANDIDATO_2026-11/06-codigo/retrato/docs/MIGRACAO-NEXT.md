# Migração Next.js + TypeScript

## Referência preservada

Portal v18, commit `06ec3fa9b4460303b09b42dcdeb7ab36f795c910`.
O portal anterior permanece em `/referencia.html`. A implementação React nativa é publicada em `/nova/`, e a raiz passa a encaminhar para as rotas novas, inclusive links antigos P/C por hash. Não é uma incorporação de HTML por iframe nem execução dos scripts antigos dentro de React.

## Estado atual — demais áreas, 15/09/2026

O catálogo completo possui 64 referências com rotas Next.js: 18 P, 14 C, 5 D, 1 A, 4 T, 12 F e 10 S. O seletor de áreas e o catálogo ficam no painel de conferência. Os códigos também aparecem nos cabeçalhos. A raiz reconhece hashes de todos esses conjuntos. Não há execução dos scripts antigos nas novas telas.

- Direção: indicadores derivados da sessão, decisão vinculada ao pedido, orientação pública separada da justificativa institucional, registro de concessões, auditoria e propostas de configuração versionadas.
- Atendimento: retorno administrativo sobre a inconsistência da P-14, disponível na C-10, sem encerrar automaticamente o assunto.
- Técnica: vínculos, referências de matrizes, planejamento de reprocessamento e recuperação. Não executa sincronização, restauração ou publicação curricular real.
- Formação: catálogo e ofertas contextualizadas, trilha, reflexão e devolutiva, plano e observação da aplicação, presença separada, encaminhamento, síntese qualitativa, registro/validação de formação externa. Anexos de até 2 MB são guardados somente na sessão. Materiais oficiais atuais continuam no Classroom.
- Compartilhadas: acesso demonstrativo sem senha, notificações e exemplos identificados de recuperação, carregamento, erro, desconexão, conflito e confirmação.
- P-03: três blocos de ação com ícones; registrar aula em destaque, apoio e experiência com presença própria.

As áreas D/A/T/F/S anteriores eram cenários e formulários demonstrativos, com diversas ações de confirmação simulada. A migração preserva esse escopo, adicionando registros versionados de sessão; não representa entrega de autenticação, autorização real, servidor, integração Emusys ou Classroom. Configurações institucionais são propostas registradas e não modificam automaticamente as regras de P/C. O protótipo não deve receber dados sensíveis reais. A validação visual de navegador e a conferência final de equivalência permanecem pendentes. Os testes de contratos cobrem as 64 rotas e as ligações A–C, D–P, F, além dos contratos P/C existentes.

## Histórico — segunda etapa, 15/09/2026

As 18 entradas P e 14 entradas C possuem rotas nativas. P-17 permanece consulta de orientação integrada, não um novo fluxo pedagógico. Nenhum acesso operacional dessas telas troca automaticamente para a referência. A versão anterior é uma consulta explícita na área de demonstração. Formação MIL continua com escopo próprio, ainda a desenvolver nas telas F; não foi declarada migrada.

- P-02: indicadores em blocos, acesso explícito à jornada no cartão fechado e jornadas individuais dos participantes.
- P-03: Registrar aula como ação principal; apoio e experiência como links secundários; Linha do Tempo e histórico dentro da página, com tópicos recolhíveis e filtro por assunto.
- Registro e substituição: presença por participante, contexto da ocorrência, cancelamentos, correção com motivo, versões anteriores e autoria.
- Momento Atual, mapas por conteúdo e evolução IM: formulários React, referência curricular extraída sem reescrita, exceções justificadas, histórico e versões. Modalidades ausentes na referência continuam explicitamente indisponíveis.
- Relatório P–C–P, ciclos, orientação por núcleo, Singular, inconsistências e transições: persistência comum, revisão e devolutiva nas rotas novas.
- Experiências: indicação, decisão e confirmação, repertório/versionamento, realização demonstrativa e exportação CSV.
- Perfil, orientações e pendências: componentes nativos. Rascunhos de registro, momento, relatório, inconsistência e indicação têm adaptador de recuperação dos campos antigos. Os demais dados de rascunho antigos permanecem armazenados; não se declara migração universal de todos os formulários antigos.

### Verificação da segunda etapa

`tools/verify_native_routes.cjs` renderiza as rotas com React e exerce os callbacks reais de gravação com estado ilustrativo isolado. Verifica ausência de links automáticos P/C para o portal anterior, aula, relatório com devolutiva e nova versão, ciclo, Singular com encerramento independente do pedido, inconsistência, substituição, confirmação do mapa e evolução infantil. São testes de componentes/contratos, não navegação real no navegador.

A conferência visual completa em navegador permanece pendente após o bloqueio de política de URL registrado na primeira etapa. Não foram utilizados caminhos alternativos para contorná-lo. Compilação, verificação de tipos e testes de contratos não equivalem à aprovação visual final de todas as telas.

## Histórico — escopo da primeira etapa

Design System, shell responsivo, Início do professor, Meus alunos, Agenda, jornada individual/grupo, pedido de apoio em duas etapas, leitura e retorno do professor, Início da coordenação, fila e decisão. As demais telas permanecem acessíveis no portal de referência, com contexto e retorno.

| Contrato    | Critério de preservação                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------ |
| Identidade  | Logo existente; azul #5F7FBA, laranja #DE993C, amarelo #EDCC5B, vermelho #CE5556                 |
| Início      | Atenção em blocos discretos; mural 2×2, ícones e Formação MIL por último                         |
| Agenda      | Segunda a sábado; cancelamento, substituição e participantes da ocorrência                       |
| Jornada     | Singular e orientação pedagógica separados da evolução; relatório fora das ações principais      |
| Apoio       | Dois passos; assunto Outro; estratégias; prioridade original preservada                          |
| Duplicidade | Impedir novo pedido ativo do mesmo aluno e assunto, conforme implementação aprovada mais recente |
| Coordenação | 10 pedidos/página; responsável, prioridade própria, prazo, próximo ator, confirmação             |
| Histórico   | Registros anteriores preservados; nota interna não é exibida na visão docente                    |
| Leitura     | Consultar orientação remove novidade; não conclui a ação nem o acompanhamento                    |
| Retorno     | Complemento/retorno move ação para coordenação; não encerra Singular                             |
| Dados       | Mesma chave de sessão; cópia bruta antes da primeira escrita; campos desconhecidos preservados   |
| Navegação   | URL com aluno/pedido; retorno ao contexto; filtros e rascunhos de Next separados dos antigos     |

## Arquitetura

`src/components/atoms`, `molecules`, `organisms`, `templates`: composição visual. `src/app`: rotas App Router e metadados. `src/features`: composição final e comportamento de cada área. `src/domain`: contratos tipados e transições puras. `src/infrastructure`: persistência demonstrativa. `src/styles`: tokens e sistema visual. Reutilização segue significado, sem criar cinco níveis para cada elemento.

## Limites mantidos

Sem autenticação operacional, banco compartilhado, envio externo ou Emusys. Perfis são modos de demonstração. A visibilidade de nota interna na interface não equivale a uma política de segurança no servidor. Migração inicial não equivale à aprovação final de todas as telas C.

Registros antigos sem prioridade original recuperável continuam identificados como tal. Critérios dos três níveis do Singular não são inventados. Matrizes pedagógicas e relatórios não são transformados nesta etapa.

## Publicação e recuperação

`npm run build` exporta Next e copia `out/` para `dist/nova/`. Sites conserva `static.directory: dist` e o mesmo projeto/audiência. A raiz encaminha às rotas Next; `dist/referencia.html` preserva o portal anterior. Os registros da sessão continuam no formato v1. Não apagar a chave de backup para forçar uma migração.

## Lotes previstos na primeira etapa (implementados na segunda)

1. Registro de aula e Momento Atual, histórico e rascunhos, incluindo substituição.
2. Matrizes por conteúdo e evolução IM com versões.
3. Relatórios/ciclos e demais ligações C, experiências, perfil e formação.

Cada lote precisa de conferência funcional e visual antes da substituição das telas correspondentes. A validação desta primeira etapa é registrada ao final do trabalho.

## Verificação desta etapa — 15/09/2026

- Compilação Next.js e TypeScript estrito concluídos.
- Sete testes de contratos: ciclo P–C–P, visibilidade de notas, duplicidade, revisão concorrente, preservação do JSON original e campos desconhecidos, erro de armazenamento e agenda sem domingo.
- Teste adicional executa as telas antigas com registros criados pela nova camada de domínio: pedido, orientação, retorno, prioridade original e aulas preservados.
- As quatro verificações funcionais simuladas existentes da referência passaram.
- Navegador real: abertura do Início, leitura de orientação, envio de retorno, mudança para a coordenação, detalhe do pedido, conferência em diálogo e gravação da decisão.
- Inspeção visual do início desktop e das larguras 390/768 px em frames de teste. O menu completo do celular abriu e foi inspecionado. Isso não substitui teste em aparelhos reais.
- Os cliques seguintes no frame foram interrompidos por bloqueio da política de URL do navegador. Não foram feitos novos caminhos para contornar o bloqueio. A navegação visual completa de todas as rotas permanece pendente.
- O portal de referência na raiz não foi substituído. Esta é a entrega da primeira etapa, não a conclusão da migração de todas as telas P/C.

Os rascunhos antigos continuam na referência; rascunhos criados em Next têm chave separada. Exportação inclui o estado canônico compartilhado. Não inclui preferências/rascunhos específicos da prévia.
