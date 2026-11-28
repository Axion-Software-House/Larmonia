# Parte A · Registros e comunicações pendentes

Data: 16/11/2026. Autorização "Continuidade · Deliberações institucionais e Bloco B3", seções 2 a 5.

**Nada foi enviado.** As comunicações aguardam autorização de envio da Direção.

## A1 · Registro da PDV-02 (titularidade pedagógica)

| Campo | Registro |
| --- | --- |
| Decisão | PDV-02 · Fonte da titularidade |
| Situação anterior | Pendente de deliberação; dependente de verificação técnica |
| **Situação registrada** | **Direcionamento aprovado; dependente de verificação técnica** |
| Data | 16/11/2026, por confirmação expressa da Direção |
| Conteúdo aprovado | Modelo combinado. **Emusys:** referência dos vínculos cadastrais atuais entre aluno, matrícula, disciplina e professor. **Portal Larmonia:** preservação da titularidade pedagógica, da autoria dos registros, do histórico de períodos e da continuidade da Jornada Musical |
| Regra | O vínculo atual informado pelo Emusys não apaga a titularidade pedagógica de períodos anteriores |
| Condicionantes | Respostas T-02, T-03 e T-05; validação dos mecanismos de integração |
| Não autorizado | Implementação; alteração do banco de dados |
| Efeito em outras decisões | D-PD-18 continua "Parcialmente encaminhada"; nenhuma outra decisão foi alterada |
| Impacto futuro no banco | Titularidade (EN-08) com início, fim, origem, autor e data do registro; mudança vinda do Emusys tratada como divergência a conciliar na C-14 |
| Histórico | Proposta em `PDV02_DIRETRIZ_TITULARIDADE.md` (pacote `5f698ef5…`), preservada |

## A2 · Mensagem final ao Emusys (PDV-09), para aprovação

| Item | Conteúdo |
| --- | --- |
| **Remetente institucional** | Escola de Música Larmonia. **Nome, função e e-mail de resposta: a indicar pela Direção** (campos marcados no texto) |
| **Destinatário** | Suporte técnico da API Emusys · dev@emusys.com.br (endereço publicado na documentação oficial da API) |
| **Assunto** | Escola de Música Larmonia · dúvidas técnicas para integração com portal pedagógico próprio |
| **Perguntas técnicas** | 1 a 10: identificadores e relacionamentos (1 a 4); histórico (5 a 7); sincronização, dados e versão (8 a 10) |
| **Perguntas contratuais e de permissão** | 11 a 15: token só de leitura, limite de requisições, ambiente de testes, proteção de dados, histórico de chamadas |
| **Solicitação de esclarecimentos** | Parágrafo final, com oferta de conversa |
| Cuidados | Não anexar credenciais, token, dados de alunos nem capturas de tela com dados reais |

### Texto integral

> Prezada equipe de suporte técnico do Emusys,
>
> A Escola de Música Larmonia, de Teresina (PI), usa o Emusys como sistema de gestão. Estamos planejando a integração do Emusys com um portal pedagógico próprio, destinado ao acompanhamento das jornadas musicais dos nossos alunos.
>
> O planejamento prevê que o Emusys continue sendo a referência dos dados cadastrais e administrativos. O portal guardará só os registros pedagógicos. Nesta fase inicial a integração seria apenas de leitura.
>
> Lemos a documentação pública da API (versão 1.8.3), em especial as páginas de Matrículas, Aulas, Professores, Pessoas e Usuários. Para concluir o planejamento, pedimos a gentileza de esclarecer os pontos abaixo.
>
> **Identificadores e relacionamentos**
>
> 1. O `aluno.id` (Listar Matrículas), o `id_aluno` (Listar Aulas) e o `pessoa_id` (filtro de Listar Aulas) são o mesmo identificador? Ele é permanente e único por pessoa, mesmo quando há nomes iguais?
> 2. O `id_professor` de `contrato_atual.disciplinas` corresponde ao `id` retornado por `GET /professores` ou ao `pessoa_id` usado em Listar Aulas?
> 3. Onde a API informa o instrumento estudado? Qual a relação entre disciplina (`disciplina_id`), curso (`curso_id`) e modalidade?
> 4. O `responsavel` da matrícula é o responsável legal, o responsável financeiro ou ambos? Uma matrícula pode ter mais de um responsável?
>
> **Histórico**
>
> 5. Quando o professor de uma disciplina ou a turma de um aluno muda, a API mantém o histórico com a data efetiva? Há algum recurso para consultá-lo?
> 6. Para matrículas inativas, há data de encerramento? É possível consultar contratos anteriores ao `contrato_atual`?
> 7. Em `GET /aulas`, é possível distinguir o professor titular de um professor substituto?
>
> **Sincronização e dados**
>
> 8. Existe filtro por data de alteração, ou outro meio de consultar só registros modificados? Quais eventos de webhook estão disponíveis e com que conteúdo?
> 9. É possível pedir só alguns campos na resposta de Listar Matrículas, sem dados como CPF, endereço e informações financeiras?
> 10. A referência pública está completa? Qual versão deve ser considerada (aparecem 1.8.3, 1.8.0 e 1.4.1)? `GET /aulas` usa o cabeçalho `token` ou `Authorization: Bearer`?
>
> **Permissões e condições**
>
> 11. É possível gerar um token apenas de leitura, restrito aos recursos necessários?
> 12. O limite de 60 requisições por minuto vale por IP ou por token? Pode ser ajustado? Em que condições?
> 13. Há ambiente de testes ou de homologação sem dados reais?
> 14. Quanto à proteção de dados, como o Emusys define seu papel no tratamento, o local de hospedagem, as medidas de segurança, a notificação de incidentes e a exportação dos dados ao fim do contrato? Há documento contratual ou política que possam nos indicar?
> 15. Por quanto tempo, e com que detalhe, o histórico de chamadas da API fica disponível ao usuário integrador?
>
> Agradecemos a atenção e ficamos à disposição para uma conversa, se for mais prático.
>
> Atenciosamente,
>
> [NOME DO REMETENTE: a indicar pela Direção]
> [FUNÇÃO: a indicar pela Direção]
> Escola de Música Larmonia
> [E-MAIL INSTITUCIONAL DE RESPOSTA: a indicar pela Direção]

## A3 · Pergunta operacional da PDV-10 (presença)

**Atualmente, quem registra a frequência administrativa dos alunos no Emusys?**

Opções para facilitar a resposta:

- (a) O próprio professor, a cada aula.
- (b) A secretaria ou o atendimento.
- (c) Ninguém registra; o recurso não é usado.
- (d) Outra forma, a descrever.

**Uso da resposta:**

- Em (a), a alternativa C faria o professor registrar duas vezes, no Emusys e no Portal. Seria preciso avaliar a evolução futura para registro único.
- Em (b) ou (c), não há duplicidade para o professor.

**Situação:** a PDV-10 continua **pendente de decisão**, com a alternativa C como orientação preliminar.

**Preservado:** a regra da P-04, "Aluno ausente não recebe conteúdos como vivenciados", e os comportamentos existentes.

## A4 · Encaminhamento jurídico

Versão final preparada em `DPD16_ENCAMINHAMENTO_ADVOGADO_FINAL.md`, com o texto integral, as questões VJ-17, VJ-18 e VJ-19 e um quadro de impactos. **Não enviado.**
