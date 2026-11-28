# Portal Larmonia · Relatório executivo · D-PD-12, D-PD-18 e D-PD-22

Data: 16/11/2026.

## 1. O que foi autorizado

- Consolidar as decisões PDV-01 a PDV-08.
- Planejar em detalhe as situações sensíveis (D-PD-12).
- Consolidar as fontes de dados (D-PD-18).
- Investigar a documentação do Emusys (D-PD-22).
- Atualizar a matriz das 24 decisões e preparar as dependências da arquitetura e o encaminhamento jurídico.

**Sem implementação.** Não houve escolha de SGBD, SQL, dados reais nem credenciais.

## 2. O que foi concluído

| Tema | Avanço efetivo |
| --- | --- |
| Decisões PDV | PDV-01, 07 e 08 formalizadas nos limites. PDV-02 a 06 com recomendação fundamentada. Nova PDV-09 |
| Situações sensíveis | Especificação completa dos cinco critérios (18 elementos cada). Fluxo comum, 6 contratos funcionais, 8 critérios de aceite e 6 testes negativos. **9 pendências institucionais** isoladas (PS-01 a PS-09) |
| Fontes de dados | 20 dados com fonte proposta: 7 cadastrais (Emusys), 5 pedagógicos, 3 institucionais e 2 derivados no Portal, 3 mistos ou não confirmados. Regras de convivência entre Emusys e Portal |
| Titularidade | Três alternativas comparadas. Recomendação condicionada: modelo combinado. Estrutura mínima comum definida |
| Emusys | 29 itens avaliados: 9 confirmados e 19 não confirmados nas fontes públicas, mais 1 que depende de teste técnico autorizado. 15 perguntas preparadas para o fornecedor |
| Escopo da V1.0 | Conferido no código. S1 a S5 entram no caminho. Formação e D-05 avaliadas com dependências reais |
| Responsáveis | Conferência normativa: só a C3 é compatível com a DO-04 |
| Banco de dados | Impactos por entidade. Matriz do que pode e do que não pode avançar sem cada decisão. Modelo de 38 entidades preservado |
| Matriz das 24 decisões | 1 aprovada, 2 concluídas documentalmente, 3 em planejamento autorizado, 1 parcialmente encaminhada, 14 pendentes, 3 dependentes |
| Jurídico | Questões objetivas para o advogado (VJ-01 a 05, 12, 17, 18) |

## 3. Achado principal da D-PD-22

**A documentação pública da API do Emusys cobre só leads, cursos e disponibilidade de aula experimental.** Não há evidência pública de que a API forneça alunos, matrículas, turmas, professores, responsáveis ou agenda.

A API tem limite de 60 requisições por minuto, o que impede consultá-la a cada abertura de tela. Os termos de uso públicos não definem o papel do fornecedor no tratamento de dados.

**Consequência:** a DO-03 continua válida como orientação, mas a integração cadastral só pode ser planejada depois que o fornecedor responder. Recomendo autorizar o contato (PDV-09).

## 4. O que permanece pendente

- **B28-S01 continua P2.** O planejamento não a resolve.
- **Inventário inalterado:** P0 = 0, P1 = 0, P2 = 9, P3 = 12.
- **Decisões da Direção:**
  - S1 a S5: PS-01 a PS-08;
  - PDV: PDV-02 a 06 e PDV-09;
  - D-PD que precedem o BD-02: D-PD-04, 08, 09, 14, 15 e 19.
- **Respostas:** do advogado e do fornecedor.

## 5. Decisões necessárias, em ordem

1. **PDV-09:** contato com o fornecedor.
2. **Envio das questões ao advogado.**
3. **PDV-03** (C3), **PDV-04** (Formação) e **PDV-06** (D-05): pareceres prontos.
4. **PS-01 a PS-08:** situações sensíveis.
5. **PDV-02:** titularidade, depois do fornecedor.
6. **PDV-05:** função interna.

## 6. Dependências

| Para | Dependências |
| --- | --- |
| Arquitetura (D-PD-20) | Pode ser planejada com a integração isolada. Faltam o teto financeiro (D-PD-21) e as respostas jurídicas sobre retenção e menores |
| Banco de dados | BD-02 final depende de PDV-02, PDV-03, PS-01 a PS-08 e das D-PD-04, 08, 09, 14 e 19 |
| Integração | Respostas LQ-01 a LQ-15 |

## 7. Recomendação de continuidade

Seguir `PLANO_DIRETOR_SEQUENCIA_RECOMENDADA.md`:

1. Decisões imediatas e envios ao advogado e ao fornecedor.
2. Deliberação de S1 a S5 e das D-PD de modelagem.
3. Titularidade.
4. Autorização da D-PD-20.

## 8. Declaração

- Nada foi implementado. B28-S01 não foi resolvida.
- Marco funcional: `71796a1`. Parecer B2.8: **B · Conforme com ressalvas.**
- Nenhum marco H1 a H5 está homologado.
- O Portal não está autorizado para produção nem para dados pessoais reais.
- **A D-PD-20 não foi iniciada.**

A música é o meio. O desenvolvimento humano é o propósito.
