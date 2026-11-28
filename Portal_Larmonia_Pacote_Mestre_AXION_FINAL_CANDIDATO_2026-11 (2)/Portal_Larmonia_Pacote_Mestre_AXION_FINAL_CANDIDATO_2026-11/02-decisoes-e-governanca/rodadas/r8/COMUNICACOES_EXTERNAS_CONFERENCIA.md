# Comunicações externas consolidadas para conferência (E6)

Data: 17/11/2026. **Nada foi enviado.** Esta autorização não é autorização de envio. Nenhuma credencial, chamada à API ou dado real foi usado.

## 1. Mensagem ao Emusys (PDV-09)

Texto recuperado de `PARTE_A_REGISTROS_E_COMUNICACOES.md`, seção A2 (pacote `Portal_Larmonia_B3_Rodada1_S1_2026-11`). **Conteúdo mantido sem alteração.**

| Campo | Conteúdo |
| --- | --- |
| Destinatário | Suporte técnico da API Emusys · dev@emusys.com.br (endereço publicado na documentação oficial da API) |
| Assunto | Escola de Música Larmonia · dúvidas técnicas para integração com portal pedagógico próprio |
| Perguntas | 15: identificadores (1 a 4), histórico (5 a 7), sincronização e dados (8 a 10), permissões e condições (11 a 15) |
| **Nome do remetente** | **Pendente: a indicar pela Direção** |
| **Função** | **Pendente: a indicar pela Direção** |
| **E-mail institucional de resposta** | **Pendente: a indicar pela Direção** |
| Cuidados | Sem credenciais, token, dados de alunos ou capturas de tela com dados reais |

Observação: o texto cita a "versão 1.8.3" da documentação pública, conferida em novembro de 2026. Se o envio demorar, convém reconferir a versão antes de enviar.

### Texto integral (sem alteração)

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


## 2. Encaminhamento ao advogado

Documento: **`DPD16_ENCAMINHAMENTO_ADVOGADO_FINAL_V3.md`** (neste pacote).

| Item | Conteúdo |
| --- | --- |
| Base | Versão final 2 (Rodada 5), preservada |
| Incluídas na V3 | **VJ-07** (fornecedores), **VJ-13** (exportações), **VJ-14** (localização dos dados), com o texto da questão mantido da matriz jurídica da D-PD-16 e contexto mínimo |
| Preservadas | VJ-01, 02, 03, 04, 05, 08, 12, 16, 17, 18, 19, sem exclusão nem reformulação |
| Acréscimo de contexto | Nota após a VJ-16 informando a diretriz R5, aprovada em 17/11/2026; a questão (f) não muda |
| Ordem de análise | VJ-14 e VJ-07 entram em 5º lugar; VJ-13 em 7º |
| Ficam para depois | VJ-06, VJ-09 a VJ-11 e VJ-15 |
| Pendente | Autorização de envio |

## 3. O que a Direção precisa conferir e decidir

1. Texto da mensagem ao Emusys e os três campos do remetente.
2. Versão 3 do encaminhamento jurídico.
3. Autorização de envio de cada comunicação, separadamente.
