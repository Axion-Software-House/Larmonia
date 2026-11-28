# D-PD-12 · Planejamento detalhado das situações sensíveis S1 a S5

Data: 16/11/2026. Autorização de continuidade, seção 6, e PDV-01.

**Natureza.** Especificação funcional para avaliação da Direção. **Não é implementação** e não cria comportamento sem fundamento em decisão aprovada. **B28-S01 continua P2.** Ela só deixa de ser pendência quando a solução for implementada, verificada e formalmente aceita.

**Fontes:**

- Governança Oficial v1.1: DI-05 (núcleo), DI-01, DI-02, DI-03, DI-07, DI-08, DI-09, DI-10 e seção 18 (pendências complementares 2, 3 e 5);
- DEC-04 (aprovada);
- `FASE_0_PREPARACAO_SITUACOES_SENSIVEIS.md`, `PLANO_DIRETOR_SITUACOES_SENSIVEIS.md`;
- `DPD16_REQUISITOS_SITUACOES_SENSIVEIS.md`;
- inventário B2 (B28-S01);
- protótipo `71796a1`: a D-02 "Situações sensíveis" usa os pedidos de apoio, com o recorte de leitura "Atenção institucional"; **o domínio não tem campo de situação sensível nem de encaminhamento ascendente** (`direction-sensitive.tsx`).

## 1. O que já está decidido (DI-05)

| Regra | Texto aprovado |
| --- | --- |
| Critérios | S1 decisão institucional (além da competência habitual da Coordenação); S2 conflito de competência ou interesse; S3 risco à continuidade da Jornada (impasse que a Coordenação não resolve); S4 tratamento institucional restrito (ética, conduta, relações institucionais); S5 excepcionalidade (autorização institucional extraordinária) |
| Urgência | Urgência operacional não é automaticamente sensibilidade institucional |
| Objeto | A classificação é atribuída **à situação, nunca à pessoa** |
| Papéis | Professor sinaliza; Coordenação avalia e encaminha; Direção pode identificar e abrir diretamente; Direção responde pela decisão e pelo encerramento institucional |
| Visibilidade ao professor | Pedido encaminhado à Direção aparece como **"Em acompanhamento institucional"**; não se expõem automaticamente fundamentações, critérios restritos, justificativas nem discussões; quando a própria indicação puder revelar situação especialmente restrita, **comunicação neutra de acompanhamento**; orientações preservam origem e autoria |
| Restrição | Real só com backend (DEPENDENTE DE BACKEND) |
| Planejamento | Próprio, por autorização específica (DEC-04) |

## 2. Fluxo comum aos cinco critérios

Derivado só dos papéis aprovados:

1. **Sinalização** pelo professor (DI-05). A forma de sinalizar ainda não está definida (PS-08).
2. **Avaliação** pela Coordenação, com dois resultados possíveis: tratamento no acompanhamento habitual ou **encaminhamento** à Direção, com critério S1 a S5.
3. **Abertura direta** pela Direção, sem sinalização nem encaminhamento (DI-05).
4. **Acompanhamento institucional**: o professor vê "Em acompanhamento institucional" ou a comunicação neutra.
5. **Decisão** da Direção, versionada, com fundamentação restrita e parte compartilhável (DI-02).
6. **Encerramento institucional** pela Direção.

O acompanhamento pedagógico da Jornada continua durante todo o fluxo. A situação sensível trata da dimensão institucional e não substitui o Núcleo Singular nem o pedido de apoio.

## 3. Estados (proposta derivada dos atos aprovados)

A pendência complementar 5 deixa os estados em aberto. A lista abaixo só nomeia os atos que a DI-05 já aprova, para deliberação:

| Estado proposto | Ato aprovado que o origina | Quem pode levar a ele |
| --- | --- | --- |
| Sinalizada | Professor sinaliza | Professor |
| Em avaliação | Coordenação avalia | Coordenação |
| Encaminhada à Direção | Coordenação encaminha com critério | Coordenação |
| Aberta pela Direção | Direção identifica e abre | Direção |
| Em acompanhamento institucional | Visibilidade aprovada | Decorre do encaminhamento ou da abertura |
| Decidida | Direção decide | Direção |
| Encerrada institucionalmente | Direção encerra | Direção |

**Não proposto, por falta de fundamento:** devolução à Coordenação, reabertura, arquivamento sem decisão, prazos. Esses pontos ficam na pendência PS-01.

## 4. Pendências institucionais (D-PD-13)

| Id | Questão | Fundamento da pendência | Recomendação para deliberação |
| --- | --- | --- | --- |
| PS-01 | Estados e transições completos (inclui devolução, reabertura, prazos) | Pendência complementar 5 | Aprovar a lista da seção 3 como base e decidir as transições não previstas |
| PS-02 | Texto exato e local de "Em acompanhamento institucional" | Fase 0, seção 6 | Usar a expressão aprovada, sem acréscimos, na P-06 e na P-12 |
| PS-03 | Critério de uso e texto da comunicação neutra | DI-05 | Definir quando a própria marca revelaria a situação (em especial S4) e um texto que não difira de um acompanhamento comum |
| PS-04 | Visibilidade para a Coordenação depois do encaminhamento | Não definida | Coordenação vê o encaminhamento que fez e a decisão compartilhável (DI-02); fundamentação e discussões restritas à Direção (C2) |
| PS-05 | Categoria DI-08 de cada informação, por critério | IP-03 | Fundamentação, critério e discussões em C2; sinalização e decisão compartilhável conforme PS-04 |
| PS-06 | Impedimentos em conflito de interesse (S2), inclusive quando envolve a própria Coordenação | Pendência complementar 3 | Permitir que a Direção abra diretamente (já aprovado) e impedir que o envolvido avalie a própria situação |
| PS-07 | Relação de S5 com as concessões extraordinárias | DI-07; D-PD-14 | S5 decide a excepcionalidade; a concessão, quando houver, segue o modelo DI-07 |
| PS-08 | Independência entre o pedido de apoio e a situação; forma de sinalização pelo professor | Fase 0, seção 4 | Situação como objeto próprio, vinculável a um pedido; sinalização a partir do pedido (P-06) ou por ato próprio, a decidir |
| PS-09 | Papel de Atendimento, Técnico e Formação | Fase 0, seção 7 | Nenhum papel na V1.0 (DO-02) |

**Dependência jurídica:** VJ-16 (requisitos para registros sobre conduta e relações institucionais, inclusive de profissionais). A retenção depende da VJ-05.

## 5. O que fica indisponível até a implementação

- Não há sinalização, encaminhamento com critério, abertura de situação nem marca "Em acompanhamento institucional" no protótipo.
- **Nenhum tratamento alternativo:** situações sensíveis não devem ser registradas em pedidos comuns, notas internas ou decisões da D-02 como substituto (risco RP-15).
- O recorte "Atenção institucional" da D-02 continua sendo **leitura por urgência**, não classificação, como já declarado na tela.

## 6. Documentos desta especificação

| Documento | Conteúdo |
| --- | --- |
| `DPD12_MATRIZ_S1_S5.md` | Os 18 elementos para cada critério |
| `DPD12_CONTRATOS_FUNCIONAIS_PROPOSTOS.md` | Seis contratos no formato de 15 campos |
| `DPD12_CRITERIOS_ACEITE.md` | Critérios de aceite e testes negativos |

## 7. Relação com a V1.0

S1 a S5 estão no caminho da V1.0 (PDV-01). A ordem recomendada é a seguinte:

1. Deliberar PS-01 a PS-08.
2. Modelar EN-35 no BD-02.
3. Implementar na Fase 5, com restrição real no servidor (Fase 4).
4. Verificar os critérios de aceite.
5. Obter o aceite formal da correção de B28-S01.
