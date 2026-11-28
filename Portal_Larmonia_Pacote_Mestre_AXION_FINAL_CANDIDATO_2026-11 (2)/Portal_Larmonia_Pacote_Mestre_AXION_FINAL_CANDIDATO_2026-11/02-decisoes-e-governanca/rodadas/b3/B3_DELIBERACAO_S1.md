# Bloco B3 · Rodada 1 · S1 · Decisão institucional

Data: 16/11/2026. **Deliberação assistida. Nenhuma pendência está aprovada:** cada uma termina com uma pergunta à Direção.

**Base, sem refazer a especificação:**

- `DPD12_PLANEJAMENTO_SITUACOES_SENSIVEIS.md`, `DPD12_MATRIZ_S1_S5.md`, `DPD12_CONTRATOS_FUNCIONAIS_PROPOSTOS.md`, `DPD12_CRITERIOS_ACEITE.md` (pacote `72f407b8…`);
- Governança Oficial v1.1: DI-01, DI-02, DI-03, DI-04, DI-05, DI-08, DI-09, DI-10;
- DEC-04;
- protótipo `71796a1`, tela D-02.

## 0. O que é S1 e por que começar por ele

**S1 · Decisão institucional:** "decisão além da competência habitual da Coordenação" (DI-05). É o caso mais frequente e o que mais se aproxima do que já existe.

**O que já existe no protótipo:** a D-02 registra a decisão institucional da Direção sobre um pedido, com estes elementos:

- fundamentação restrita;
- responsável e próxima revisão;
- "Providência solicitada à Coordenação", que gera encaminhamento;
- "Compartilhamento com o professor": "Somente equipe autorizada" ou orientação compartilhável.

**O que falta (B28-S01):** o caminho de **subida**, da sinalização à avaliação, ao encaminhamento com critério e à marca para o professor.

**Atenção:** as pendências PS-01, PS-02, PS-04, PS-05 e PS-08 são **comuns aos cinco critérios**. Decidi-las em S1 fixa a **regra geral**. S2 a S5 só trarão ajustes próprios: PS-06 (S2), PS-03 (S4) e PS-07 (S5).

**Ordem de leitura sugerida:** PS-08 (a estrutura), PS-01 (o ciclo), PS-05 (quem vê o quê), PS-04 (a Coordenação depois do encaminhamento) e PS-02 (o que o professor vê).

---

## PS-08 · Situação e pedido de apoio; como o professor sinaliza

**A. Identificação:** PS-08 · comum a S1 a S5; examinada em S1.

**B. Problema:** a situação sensível é um registro próprio ou uma marca do pedido de apoio? Por onde o professor sinaliza?

**C. Já aprovado:**

- Os papéis: o Professor sinaliza, a Coordenação avalia e encaminha, a Direção pode abrir diretamente e responde pela decisão e pelo encerramento (DI-05).
- A classificação é da situação, nunca da pessoa (DI-05).
- "Pedido encaminhado à Direção aparece como 'Em acompanhamento institucional'" (DI-05): o vínculo com o pedido é esperado.
- A continuidade pedagógica da Jornada é obrigatória (Governança, princípios I e V).
- Decisões institucionais são distintas das decisões pedagógicas da C-03 (DI-03).

**D. Alternativas:**

| | Estrutura | Sinalização pelo professor |
| --- | --- | --- |
| **A** | Marca no próprio pedido de apoio | Dentro do pedido (P-06) |
| **B** | Registro próprio, **vinculável** a pedido e Jornada; a Direção pode abrir sem pedido | Dentro do pedido (P-06), num ato de sinalização sem escolha de critério |
| **C** | Registro próprio, **sempre** ligado a um pedido | Dentro do pedido (P-06) |

**E. Impactos:**

| Aspecto | A | B | C |
| --- | --- | --- | --- |
| Professor | Simples | Simples: tudo continua no pedido | Simples |
| Coordenação | Mistura acompanhamento pedagógico e institucional no mesmo histórico | Separa os dois, com ligação visível | Separa, mas obriga a ter pedido |
| Direção | **Não atende à abertura direta sem pedido** (DI-05) | Atende | Não atende sem pedido |
| Segurança | Difícil isolar C2 dentro do histórico do pedido | C2 isolado no registro próprio | Isolado |
| Rastreabilidade | Fraca | Forte | Forte |
| Continuidade pedagógica | O pedido pode ficar parado | O pedido segue seu curso | Segue |
| Complexidade | Baixa, mas frágil | Média | Média |

**F. Recomendação: B.** É a única que atende à abertura direta pela Direção e isola o conteúdo restrito sem interromper o pedido pedagógico. O professor não escolhe critério e não classifica, só sinaliza.

**Ressalva:** em situações de conduta (S4), talvez não exista um pedido de apoio adequado. Esse caso será revisto em S4.

**G. Decisão solicitada:** a Direção aprova a alternativa B, com a situação sensível como registro próprio, vinculável a pedido e Jornada, e a sinalização pelo professor feita dentro do pedido de apoio, sem escolha de critério?

---

## PS-01 · Estados e transições

**A. Identificação:** PS-01 · comum; examinada em S1.

**B. Problema:** a especificação propôs 7 estados, derivados dos atos aprovados. Ficaram sem definição a devolução, a reabertura, a avaliação sem encaminhamento e os prazos.

**C. Já aprovado:**

- Os atos da DI-05.
- No encaminhamento Direção → Coordenação, o estado "Devolvido à Direção" (DI-02).
- A reabertura com motivo, autoria e data, por Direção ou Coordenação, para pedidos (DI-04, B).
- Nada se apaga (Governança, seção 3).
- Encerramento institucional pela Direção (DI-05).
- A D-02 já tem "Próxima revisão".

Estados propostos (`DPD12_PLANEJAMENTO`, seção 3): Sinalizada, Em avaliação, Encaminhada à Direção, Aberta pela Direção, Em acompanhamento institucional, Decidida, Encerrada institucionalmente.

**D. Alternativas:**

| | Conteúdo |
| --- | --- |
| **A** | Só os 7 estados, em fluxo linear |
| **B** | Os 7 estados e mais três possibilidades: (1) **"Mantida no acompanhamento habitual"**, quando a Coordenação conclui que não há critério, com registro do motivo; (2) **"Devolvida à Coordenação"**, quando a Direção entende que não exige tratamento institucional, com motivo; (3) **"Reaberta"**, só pela Direção, com motivo |
| **C** | B com prazo obrigatório em cada estado |

**E. Impactos:**

| Aspecto | A | B | C |
| --- | --- | --- | --- |
| Professor | Nenhum | Nenhum | Nenhum |
| Coordenação | Sem saída para sinalizações que não são institucionais | Pode concluir a avaliação, com motivo | Mais carga de controle |
| Direção | Sem como devolver nem reabrir | Devolve e reabre, com registro | Idem, com cobrança de prazo |
| Rastreabilidade | Lacunas: casos que "ficam parados" | Todo desfecho registrado | Completa |
| Continuidade | Risco de situações abertas sem fim | Garantida | Garantida |
| Complexidade | Baixa | Média | Alta |

**F. Recomendação: B, sem prazo obrigatório.**

- A devolução segue o padrão já aprovado na DI-02, no sentido inverso.
- A reabertura segue a DI-04, mas é exclusiva da Direção, porque o encerramento é dela (DI-05).
- Os prazos ficam opcionais, como a "Próxima revisão" da D-02.
- Prazos obrigatórios burocratizariam um tratamento que é de juízo institucional ("institucional sem burocracia").

**G. Decisão solicitada:** a Direção aprova a alternativa B, com os 7 estados, a manutenção no acompanhamento habitual pela Coordenação, a devolução à Coordenação pela Direção e a reabertura só pela Direção, todas com motivo e sem prazo obrigatório?

---

## PS-05 · Categoria de cada informação (quem vê o quê)

**A. Identificação:** PS-05 · comum; examinada em S1 (IP-03).

**B. Problema:** qual categoria da DI-08 vale para cada parte da situação?

**C. Já aprovado:**

- **C1** é interna da Coordenação; a Direção lê com registro.
- **C2** é exclusiva da Direção.
- **B** é operacional e pedagógica; o professor vê o que é da sua Jornada.
- Fundamentação, critérios restritos, justificativas e discussões não são expostos ao professor (DI-05).
- A fundamentação da D-02 já é C2; só a orientação compartilhável chega ao professor.

**D. Alternativas:**

| Parte da situação | A · Tudo C2, salvo a decisão compartilhável | B · Por parte |
| --- | --- | --- |
| Sinalização do professor (texto que ele escreveu) | C2 | **B**, como entrada do pedido (visível a quem já vê o pedido) |
| Avaliação da Coordenação e critério escolhido | C2 | **C1** (Coordenação; Direção com registro de leitura) |
| Fundamentação, discussões e decisão interna da Direção | C2 | **C2** |
| Decisão compartilhável ou orientação ao professor | B | **B** ("Orientação da Direção", DI-03) |
| Providência à Coordenação | B (encaminhamento) | **B** (encaminhamento, DI-02) |

**E. Impactos:**

| Aspecto | A | B |
| --- | --- | --- |
| Professor | Não vê nem o que ele próprio escreveu | Vê o que escreveu e o que lhe é compartilhado |
| Coordenação | **Não vê a própria avaliação**, o que contraria "avalia e encaminha" | Vê o que produziu |
| Direção | Vê tudo | Vê tudo; leitura de C1 registrada |
| Segurança | Máxima, mas impraticável | Alta: o conteúdo decisório é C2 |
| Rastreabilidade | Igual | Igual |
| Complexidade | Baixa | Média |

**F. Recomendação: B.** Mantém a regra de que nada restrito chega ao professor e não impede a Coordenação de exercer sua competência. Usa só categorias já aprovadas, sem criar nenhuma.

**Para S4:** pode ser necessário tornar a sinalização também restrita. Fica para a rodada de S4.

**G. Decisão solicitada:** a Direção aprova a alternativa B, com a sinalização em B, a avaliação e o critério em C1, a fundamentação e as discussões em C2, e a decisão compartilhável e a providência em B?

---

## PS-04 · O que a Coordenação vê depois do encaminhamento

**A. Identificação:** PS-04 · comum; examinada em S1.

**B. Problema:** depois de encaminhar à Direção, o que a Coordenação continua vendo? E quando a Direção abre diretamente?

**C. Já aprovado:**

- A Coordenação registra as providências e a Direção acompanha a continuidade (DI-02).
- C2 é exclusiva da Direção.
- A Coordenação não acessa competências exclusivas da Direção (DI-01).
- A Direção pode abrir diretamente (DI-05).

**D. Alternativas:**

| | Após encaminhar | Na abertura direta pela Direção |
| --- | --- | --- |
| **A** | Vê só que encaminhou | Não vê |
| **B** | Vê o **estado** da situação (em acompanhamento, decidida, encerrada), a decisão compartilhável e os encaminhamentos com providências | **Só se a Direção compartilhar** ou gerar encaminhamento |
| **C** | Vê tudo, inclusive a fundamentação | Vê tudo |

A alternativa C é **incompatível** com a C2 e fica só como registro.

**E. Impactos:**

| Aspecto | A | B |
| --- | --- | --- |
| Coordenação | Perde o acompanhamento do que encaminhou | Sabe o desfecho e o que lhe cabe fazer |
| Direção | Precisa comunicar tudo por fora | Decide o que compartilhar na abertura direta |
| Segurança | Alta | Alta: fundamentação continua C2 |
| Continuidade pedagógica | Prejudicada: a Coordenação conduz a Jornada sem saber do desfecho | Preservada |
| Complexidade | Baixa | Média |

**F. Recomendação: B.**

- A Coordenação conduz o acompanhamento pedagógico e precisa saber o desfecho para não agir no escuro (DI-02).
- Na abertura direta, a Direção decide o que compartilhar. Isso protege as situações que podem envolver a própria Coordenação (relevante para S2 e S4).

**G. Decisão solicitada:** a Direção aprova a alternativa B? Depois de encaminhar, a Coordenação vê o estado, a decisão compartilhável e os encaminhamentos; nas aberturas diretas, só o que a Direção compartilhar.

---

## PS-02 · O que o professor vê ("Em acompanhamento institucional")

**A. Identificação:** PS-02 · comum; examinada em S1.

**B. Problema:** a expressão está aprovada. Faltam o texto que a acompanha, se houver, e os lugares onde aparece.

**C. Já aprovado:**

- A expressão **"Em acompanhamento institucional"** (DI-05).
- Nada de critério, fundamentação ou discussão.
- As orientações preservam origem e autoria ("Orientação da Direção", DI-03).
- A comunicação neutra é tratada na PS-03, em S4.

**D. Alternativas:**

| | Texto ao professor | Onde |
| --- | --- | --- |
| **A** | Só a expressão | No pedido (P-06, P-12) |
| **B** | A expressão e uma frase fixa de continuidade, por exemplo: "O acompanhamento pedagógico do aluno continua normalmente." (texto final a aprovar) | No pedido (P-06, P-12) e nas listas onde o pedido aparece (P-01, P-11) |
| **C** | A expressão e quem acompanha ("pela Direção") | Idem |

**E. Impactos:**

| Aspecto | A | B | C |
| --- | --- | --- | --- |
| Professor | Pode ficar inseguro sobre o que fazer | Sabe que continua o trabalho | Sabe quem acompanha |
| Segurança | Alta | Alta | Revela o nível do encaminhamento, o que é sensível em S4 |
| Continuidade pedagógica | Incerta | **Reforçada** | Reforçada |
| Coerência com a identidade | Neutra | Acolhedora, orientada à continuidade | Pode soar hierárquica |
| Complexidade | Baixa | Baixa | Baixa |

**F. Recomendação: B.** A frase fixa evita que o professor interrompa o acompanhamento ou se sinta excluído, sem revelar nada restrito. A redação final passa pela revisão de tom de voz (critério H3-06).

**G. Decisão solicitada:** a Direção aprova a alternativa B, com a expressão aprovada e uma frase fixa de continuidade, em P-06, P-12, P-01 e P-11? Aprova também a frase sugerida, ou prefere outra?

---

## Matriz de controle das pendências (situação após esta rodada de apresentação)

| Pendência | Alcance | Situação | Rodada |
| --- | --- | --- | --- |
| PS-01 · Estados e transições | Comum | **Apresentada; aguarda decisão** | S1 |
| PS-02 · Texto ao professor | Comum | **Apresentada; aguarda decisão** | S1 |
| PS-03 · Comunicação neutra | Principalmente S4 | Pendente | S4 |
| PS-04 · Coordenação após encaminhamento | Comum | **Apresentada; aguarda decisão** | S1 |
| PS-05 · Categorias de informação | Comum | **Apresentada; aguarda decisão** | S1 (ajuste em S4) |
| PS-06 · Conflito de interesse | S2 | Pendente; depende também da D-PD-14 | S2 |
| PS-07 · S5 e concessões | S5 | Pendente; depende da D-PD-14 | S5 |
| PS-08 · Situação × pedido; sinalização | Comum | **Apresentada; aguarda decisão** | S1 (revisão em S4) |
| PS-09 · Papel de Atendimento, Técnico e Formação | Comum | **Mantida para controle.** Na V1.0, a DO-02 já deixa essas funções fora, logo sem papel em S1 a S5. Volta à pauta quando essas funções entrarem no planejamento evolutivo | Sem rodada |

**Dependências:**

- D-PD-13 depende desta rodada e das seguintes.
- A modelagem de EN-35 depende de PS-01, PS-05 e PS-08.
- B28-S01 continua P2.

**Impactos futuros no banco (sem alteração agora):**

- EN-35 como registro próprio, com vínculos a pedido, Jornada, decisão e encaminhamento (PS-08);
- domínio fechado de estados, com motivo obrigatório nas devoluções e reaberturas (PS-01);
- categoria por campo (PS-05);
- regra de visibilidade da Coordenação dependente da origem: encaminhada ou aberta pela Direção (PS-04).
