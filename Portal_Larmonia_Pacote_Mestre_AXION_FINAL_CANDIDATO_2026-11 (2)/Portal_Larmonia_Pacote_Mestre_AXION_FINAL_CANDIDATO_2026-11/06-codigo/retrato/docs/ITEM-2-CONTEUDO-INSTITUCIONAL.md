# Item 2 — conteúdo institucional, preparado para revisão

Fontes recuperadas do Google Drive em 17/09/2026. O portal publicado permanece na versão 26. Esta preparação não foi publicada.

- Violão e Ukulele: documentos “Níveis Corrigidos”, na mesma pasta institucional dos demais instrumentos. Importados os cinco níveis e as quatro colunas de cada nível, preservando o texto da fonte e sem alterar os índices das matrizes existentes. Removido apenas o marcador isolado “s” após a última tabela de Ukulele.
- Singular: MIL_Parte2_Completa.docx, capítulo 10, §§10.3–10.6. Incluídos os três critérios oficiais, escolha explícita do nível, identificação do especialista, decisão conjunta e comunicação à família, com preservação das versões anteriores. Planos antigos não recebem nível automático.
- A jornada do professor apresenta o nível e o especialista do plano ativo. As decisões e comunicações permanecem no histórico da coordenação.
- Nível 3: acesso contextual à C-14 para registrar a transferência de condução; selecionar o nível não troca o docente automaticamente. A comunicação à família é registrada, não enviada pelo portal.

As fontes integrais, seus endereços e datas de atualização estão em `fontes-drive/`. As referências anteriormente consideradas ausentes foram recuperadas; a seção de lacunas do relatório anterior documenta a situação antes desta preparação.

Validação estrutural: conferência dos cinco níveis e quatro colunas por instrumento, tipagem e compilação concluídas.

## Conferência no navegador — 17/09/2026

Prévia local; registros ilustrativos de Davi Melo, sem alteração do portal publicado:

- C-11 bloqueou ativação sem nível e especialista.
- Ativação no nível 1 refletida na P-03, com especialista e estratégias.
- C-11 bloqueou mudança de nível sem decisão conjunta e comunicação à família.
- Revisão para nível 2 salva, com decisão e comunicação preservadas no histórico.
- Revisão para nível 3 refletida na P-03.
- Ligação contextual C-11 → C-14 preservou a jornada de Davi; Voltar retornou à C-11. Não foi registrada transferência de docente neste ensaio.
- Histórico das orientações na P-03 preservou as seis versões anteriores, sem exibir o texto de comunicação à família.
- Encerramento na C-11 removeu a sinalização ativa da P-03 sem apagar as versões.

Limitação: a carteira demonstrativa não contém jornadas de Violão ou Ukulele. As duas matrizes tiveram sua estrutura e conteúdo conferidos, mas o preenchimento e salvamento completos em navegador para esses instrumentos ainda precisam de jornadas demonstrativas correspondentes. Não declarar esta cobertura como concluída nem como homologação de produção.

## Carteira de teste — 18/09/2026

Incluídas nove jornadas adicionais, identificadas como “Aluno fictício · instrumento”: Violão, Ukulele, Piano, Teclado, Canto, Bateria, Baixo, Guitarra e Violino. Cada jornada tem uma ocorrência individual de 50 minutos entre 16 e 18/09/2026, sem conflitos de horário entre os novos exemplos, e inicia sem mapa preenchido. A carteira anterior e seus registros permanecem preservados, incluindo exemplos de Base Musical e IM1/IM2/IM3.

Os novos alunos integram o catálogo comum do professor e da coordenação. Para localizá-los em Meus alunos, selecione o período Todos e busque “Aluno fictício”. A inclusão remove a ausência de jornadas citada acima, mas não equivale, por si, à conclusão dos testes interativos de salvamento.

Os testes automatizados dos percursos existentes passaram com a carteira ampliada. A verificação de uma pendência agora usa a busca da lista, pois a paginação pode colocá-la em outra página com o aumento da carteira.

Classificação confirmada com a direção: Base Musical é um núcleo, não uma modalidade. Núcleo e modalidade/instrumento permanecem campos separados. As nove novas jornadas usam o núcleo Formação Musical; os exemplos anteriores de Base Musical preservam seus instrumentos.

Na prévia em navegador, os nove alunos apareceram na P-02; a jornada de Violão abriu com identidade, núcleo e links contextuais corretos.
O percurso P-02 → P-03 → P-08 de Violão também abriu a matriz correta, com os cinco níveis e as duas dimensões. O salvamento completo dos mapas não foi executado nesta conferência.

## Validação automatizada ampliada — 18/09/2026

Após bloqueio de acesso à prévia pela política do navegador, a direção autorizou continuar apenas com revisão de código e testes automatizados. Não houve nova tentativa de contornar a restrição nem publicação.

- `npm test`: aprovado. Oito testes de domínio/migração, renderização das 32 telas P/C, cobertura das 64 rotas do catálogo e contratos de apoio, relatórios, experiências, orientações, ciclos, inconsistências e Singular.
- Nova cobertura: nove modalidades instrumentais e uma jornada do núcleo Base Musical. Verificados os cinco níveis e as quatro colunas das matrizes; preenchimento das duas dimensões avaliáveis; salvamento e revisão; preservação da versão anterior; rejeição de gravação com versão desatualizada; isolamento dos mapas entre alunos; leitura na coordenação e retorno ao professor.
- Nove registros de aula fictícios exercitados por callbacks reais dos formulários, com leitura na C-05 e na P-03.
- Observações individuais exercitadas em IM1, IM2 e IM3, sem criar mapas instrumentais para essas crianças.
- Cenários de escala aprovados: 480 jornadas adicionais, 36 docentes adicionais e 180 pedidos/indicações/inconsistências, exclusivamente em memória. Não representam teste de carga do servidor ou uso simultâneo.
- Compilação Next.js e verificação TypeScript aprovadas, com geração de 68 páginas estáticas.

Limites: o ensaio utiliza renderização React e callbacks reais, mas substitui os controles de formulário, navegação e rascunhos por adaptadores de teste. Portanto não comprova cliques, teclado, foco, responsividade, botão Voltar, recuperação real de rascunhos no navegador ou persistência entre sessões/dispositivos. A conferência interativa P → C → P permanece pendente. O protótipo não equivale a implantação com autenticação, banco de dados e integrações reais. Nenhuma mudança funcional do portal foi necessária pelos cenários executados; foram ampliados os testes e registrada sua cobertura.
