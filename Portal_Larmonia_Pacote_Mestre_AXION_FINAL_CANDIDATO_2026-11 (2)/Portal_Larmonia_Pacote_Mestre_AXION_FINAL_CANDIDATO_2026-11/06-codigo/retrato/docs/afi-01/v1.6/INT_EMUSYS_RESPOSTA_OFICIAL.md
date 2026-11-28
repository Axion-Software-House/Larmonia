# Emusys · Registro documental da resposta oficial do fornecedor

Data do registro: 23/11/2026. Fonte: resposta oficial do Emusys recebida pela Direção da Larmonia e transcrita no Comando de consolidação final para transferência à AXION, seções 3 e 4. **Sem credenciais.** Este documento registra o que o fornecedor afirmou e **não presume capacidades além delas**. Recursos que o fornecedor só pretende avaliar estão marcados como **futuros e indisponíveis**.

## 1. Identificadores

| Item                                                                       | Resposta                                                                                                              |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `aluno.id` (Matrículas), `id_aluno` (Aulas), `pessoa_id` (filtro de aulas) | Mesmo identificador da pessoa no Emusys                                                                               |
| Propriedades do identificador da pessoa                                    | Único na escola; não muda enquanto o cadastro existir; não é reutilizado; deixa de existir se o cadastro for excluído |
| `lead_id`                                                                  | Identificador do CRM. Não é o identificador administrativo da pessoa                                                  |
| `id_professor` em `contrato_atual.disciplinas`                             | Corresponde ao ID de `GET /professores` e de `professores[].id` nas aulas                                             |
| Professores                                                                | Também são pessoas no Emusys                                                                                          |
| Limite                                                                     | O id da pessoa **não** identifica contrato, matrícula nem Jornada Musical                                             |

## 2. Disciplina, instrumento, curso, modalidade

| Item                                | Resposta                                                                                                                           |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Disciplina                          | Unidade de ensino (exemplo: "Piano Individual"); `contrato_atual.disciplinas[].disciplina_id`                                      |
| `curso_id` e `curso_nome` nas aulas | Referem-se à disciplina                                                                                                            |
| `tipo`                              | Modalidade: individual ou turma; nas aulas, também "ensaio"                                                                        |
| Curso                               | Programa administrativo da matrícula. Curso e módulo aparecem nos webhooks de matrícula, **não** em `GET /matriculas`              |
| Instrumento da disciplina           | **Não exposto pela API.** `GET /instrumentos` lista os instrumentos habilitados na escola                                          |
| Futuro                              | O fornecedor **pretende avaliar** incluir o instrumento da disciplina e curso e módulo em `GET /matriculas`. **Indisponível hoje** |

## 3. Responsável da matrícula

`responsavel` é o contratante, para quem vão as cobranças. Há um por matrícula, e pode ser o próprio aluno. **Não comprova a condição de responsável legal.**

## 4. Histórico, encerramento e contratos

| Item                    | Resposta                                                                                                                                                                                                                                                     |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Histórico de vínculos   | A API retorna só os vínculos vigentes; não há histórico estruturado de professores, turmas ou mudanças com datas efetivas                                                                                                                                    |
| Acompanhamento possível | Aulas (quem ministrou cada aula); webhook `matricula_alterada` (descrição textual e estado após a mudança, sem campos de antes e depois nem data efetiva)                                                                                                    |
| Encerramento            | Sem campo de data efetiva em `GET /matriculas`. Há `motivo_inativa` (interrompida ou concluída), `contrato_atual.data_original_ultima_aula` (data **originalmente prevista**) e o webhook `matricula_finalizacao` (data da última aula, motivo, observações) |
| Contratos anteriores    | `GET /matriculas` traz só o vigente; `qtd_contratos` indica renovações; webhook `matricula_renovacao`                                                                                                                                                        |
| Titular e substituto    | Não identificados. Nas aulas, o primeiro professor listado é o da aula; em turmas, os seguintes são adicionais. Substituição pode ser inferida comparando com o professor da disciplina na matrícula (**indício**)                                           |

## 5. Sincronização, segurança e operação

| Item                               | Resposta                                                                                                                                                                                             |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Consulta incremental               | **Não existe** filtro por data de alteração                                                                                                                                                          |
| Webhooks                           | Disponíveis; configurados pela escola, com várias URLs. Documentação: `https://emusys.gitbook.io/emusys`. Autenticação ou assinatura dos webhooks **não informada**                                  |
| URL-base                           | `https://api.emusys.com.br/v1`                                                                                                                                                                       |
| Documentação vigente               | Versão 1.8.3                                                                                                                                                                                         |
| Autenticação                       | Cabeçalho `token: <chave>`. `Authorization: Bearer` **não** é aceito (a menção na documentação de aulas é erro a corrigir pelo fornecedor)                                                           |
| Token                              | Um por escola, acesso a **todos** os endpoints; não existe token só de leitura; gerar um novo invalida o anterior                                                                                    |
| Limites                            | 120 requisições por minuto, contadas por escola (todas as chamadas do token) e por IP de origem; cabeçalhos `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`; excesso: HTTP 429     |
| Campos retornados                  | `GET /matriculas` retorna o objeto completo, sem seleção de campos, podendo incluir CPF, endereço e dados financeiros                                                                                |
| Homologação                        | **Não há** ambiente separado com dados fictícios                                                                                                                                                     |
| Registro de chamadas no fornecedor | Data e hora, endpoint, método, parâmetros, corpo, resposta, cabeçalhos, código HTTP e mensagens de erro. **Sem rotina de expurgo.** Mascaramento da credencial e de dados pessoais **não informado** |
| Questões contratuais               | Tratamento de dados, hospedagem, segurança, incidentes e exportação ao fim do contrato: encaminhar ao suporte. **Sem resposta registrada**                                                           |
