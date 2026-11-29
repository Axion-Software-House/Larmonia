# Plano Diretor · Situações sensíveis S1 a S5

Data: 16/11/2026. Análise institucional apenas. **S1 a S5 não foram implementadas.** Nenhuma regra foi presumida além do texto aprovado, nenhuma categoria de dado sensível foi criada e nenhum dado real foi usado.

## 1. Base normativa

**Governança Oficial v1.1, seção 8 (DI-05), aprovada:**

- Critérios:
  - S1 · Decisão institucional;
  - S2 · Conflito de competência ou interesse;
  - S3 · Risco à continuidade da Jornada;
  - S4 · Tratamento institucional restrito;
  - S5 · Excepcionalidade.
- A classificação é atribuída **à situação, nunca à pessoa**.
- Urgência operacional não é automaticamente sensibilidade institucional.
- Papéis:
  - o Professor sinaliza;
  - a Coordenação avalia e encaminha;
  - a Direção pode identificar e abrir diretamente;
  - a Direção responde pela decisão e pelo encerramento institucional.
- Visibilidade ao professor:
  - "Em acompanhamento institucional";
  - sem exposição automática de fundamentações, critérios restritos, justificativas ou discussões;
  - comunicação neutra quando a própria indicação revelar situação especialmente restrita;
  - orientações preservam origem e autoria.

**Outras fontes:**

- DI-08 (categorias de informação), seção 11.
- Requisitos de backend, seções 1 a 4 e 8 (situação sensível, visibilidade, operações sinalizar, encaminhar com critério, abrir diretamente, decidir e encerrar).
- Pendência complementar 5: estados das situações sensíveis "a definir".

**DEC-04, oficialmente aprovada (alternativa A):** S1 a S5 terão planejamento e implementação próprios, depois da estabilização dos encaminhamentos e da identificação das competências institucionais.

Situação dessas duas condições:

- encaminhamentos estabilizados nos blocos B2.2 a B2.6.1;
- competências identificadas no B2.6.

Portanto, **as pré-condições materiais da DEC-04 estão atendidas**. Falta a autorização do bloco (deliberação de continuidade de 16/11/2026: "mediante novas autorizações").

## 2. Análise por situação

Legenda: **Aprovado** = texto da DI-05 ou da DI-08; **A deliberar** = não definido em documento aprovado.

| Aspecto | S1 · Decisão institucional | S2 · Conflito de competência ou interesse | S3 · Risco à continuidade da Jornada | S4 · Tratamento institucional restrito | S5 · Excepcionalidade |
| --- | --- | --- | --- | --- | --- |
| Finalidade (Aprovado) | Decisão além da competência habitual da Coordenação | Conflito entre competências ou interesses | Impasse que a Coordenação não resolve | Ética, conduta, relações institucionais | Autorização institucional extraordinária |
| Perfis (Aprovado) | P sinaliza; C avalia e encaminha; D abre, decide e encerra | Idem | Idem | Idem | Idem |
| Competência decisória | Direção (Aprovado) | Direção (Aprovado); **impedimento de quem está em conflito: A deliberar** (pendência complementar 3) | Direção (Aprovado) | Direção (Aprovado) | Direção (Aprovado); **relação com concessões (DI-07) e segregação solicitante e aprovador: A deliberar** (pendência complementar 2) |
| Informação compartilhável | Decisão compartilhável e orientações com origem e autoria (Aprovado) | A deliberar | Orientações pedagógicas de continuidade (Aprovado em termos gerais) | **Possivelmente nenhuma além da comunicação neutra: A deliberar** | Finalidade compartilhável, se ligada a concessão (DI-07, Aprovado) |
| Informação restrita | Fundamentação (C2, exclusiva da Direção; Aprovado) | Fundamentos do conflito: A deliberar a categoria | Discussão institucional (C2; Aprovado em termos gerais) | Critérios, justificativas e discussões (Aprovado: não expostos) | Justificativa institucional restrita (DI-07, Aprovado) |
| Comunicação ao professor | "Em acompanhamento institucional" (Aprovado) | Idem ou comunicação neutra: A deliberar caso a caso | Idem | **Comunicação neutra** (Aprovado); **texto: A deliberar** | Idem |
| Histórico | Decisões versionadas (já existe na D-02) | A deliberar | Ligação com pedido e Jornada (Aprovado em termos gerais) | Registro com acesso restrito; registro de leitura (DI-08) | Versões da concessão (DI-07) |
| Encaminhamento | Coordenação → Direção com critério (Aprovado; **não implementado**); Direção → Coordenação (existe, B2.2) | Idem | Idem | Idem | Idem |
| Continuidade pedagógica | Pedido pedagógico e situação sensível com estados independentes: **recomendado** por analogia aprovada (encaminhamento não altera o pedido, B2.2) e **a confirmar** | Idem | **Central**: a Jornada deve continuar enquanto a situação é tratada; regras: A deliberar | Separação total entre o registro pedagógico e o tratamento restrito: recomendado; A deliberar | Idem |
| Encerramento | Encerramento institucional pela Direção (Aprovado); estados: A deliberar (pendência 5) | Idem | Idem | Idem | Idem |
| Dependência de autenticação e autorização reais | Alta | Alta (impedimento exige identidade real) | Média a alta | **Máxima** (restrição real é condição de uso) | Alta (concessão aplicada pelo servidor) |

## 3. O que pode e o que não pode ser feito antes do backend

| Trabalho | Antes do backend? | Observação |
| --- | --- | --- |
| Detalhamento institucional da DI-05 (estados, critérios operacionais, textos neutros, papéis em conflito) | **Sim** | Decisão da Direção; pré-condição de qualquer modelagem |
| Representação no protótipo (sinalização, encaminhamento com critério, marca "Em acompanhamento institucional", encerramento) | Possível, com dados fictícios | Valida fluxo e linguagem; **não oferece proteção real**; exige autorização própria |
| Uso com casos reais | **Não** | Depende de autenticação, autorização no servidor, registro de leitura e trilha imutável |
| Recorte "Atenção institucional" da D-02 | Mantido como leitura | Não pode ser reinterpretado como classificação (DEC-04) |

## 4. Riscos específicos

| Risco | Mitigação |
| --- | --- |
| Expor ao professor, por inferência, a existência de uma situação restrita (mudança de estado, ausência de resposta) | Texto neutro aprovado antes da implementação; testes negativos de inferência |
| Classificar a pessoa em vez da situação | Regra da DI-05 refletida no modelo (critério ligado à situação) |
| Usar o protótipo para casos reais "só por enquanto" | Vedação expressa; nenhum fluxo S1 a S5 no protótipo sem marca de demonstração |
| Confundir urgência com sensibilidade | Recorte de leitura mantido separado (DEC-04) |
| Conflito de interesse de quem decide (S2) | Deliberar impedimentos antes da modelagem |

## 5. Decisões necessárias (detalhe em `PLANO_DIRETOR_DECISOES_DIRECAO.md`)

1. Autorizar o bloco próprio de planejamento detalhado da DI-05, já previsto pela DEC-04.
2. Definir estados e transições da situação sensível (pendência complementar 5).
3. Aprovar os textos de "Em acompanhamento institucional" e da comunicação neutra.
4. Definir as regras de impedimento em S2 e a relação de S5 com concessões (pendências complementares 2 e 3).
5. Decidir se o protótipo deve representar S1 a S5 antes da plataforma, com dados fictícios.
6. Confirmar a independência entre o pedido pedagógico e a situação sensível.
