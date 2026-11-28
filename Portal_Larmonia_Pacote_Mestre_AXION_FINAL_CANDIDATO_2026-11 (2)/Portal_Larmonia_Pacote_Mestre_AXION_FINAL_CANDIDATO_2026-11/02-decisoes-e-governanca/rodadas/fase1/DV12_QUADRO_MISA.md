# DV-12 · Observações MISA na P-08 e na P-16: quadro para validação pedagógica

Data: 20/11/2026. Situação: **pendente de avaliação da Coordenação Pedagógica e de conferência com a MIL.** Nenhum comportamento foi alterado. Esta pendência não bloqueia as fundações da Fase 1.

## 1. Onde cada tela grava

As duas telas gravam no mesmo conjunto de dados (`evolution`), pela mesma regra consolidada na Fase 0 (`saveMisaObservation`), e para as mesmas Jornadas de Iniciação Musical (IM1 a IM3). Ambas são alcançáveis pelo professor: a P-16 (Evolução da criança) e a P-08 (Mapa de Nivelamento, que para Jornadas IM mostra a Evolução). O formulário da P-08 é `evolution:<jornada>:<etapa>:<referência>`; o da P-16 tem a mesma identificação.

## 2. Campos

| Campo | P-08 | P-16 |
| --- | --- | --- |
| Data da observação | Sim, obrigatória | Sim, obrigatória |
| Referência oficial da etapa | Sim | Sim |
| Etapa (IM1, IM2, IM3) | Sim | Sim |
| "Como se manifestou?" | Sim, obrigatório | Sim, obrigatório ("Resposta observada") |
| Mediação ou apoio oferecido | Sim, opcional | Sim, opcional |
| Dimensões MISA observadas | **Não** | Sim, opcional, marcação múltipla |
| Próximo convite | **Não** | Sim, opcional |
| Autoria, data de registro, versões anteriores | Sim | Sim |

## 3. Dimensões MISA

O Portal usa as quatro dimensões **Movimento, Interação, Som e Acolhimento**, sem níveis nem notas, como marcas opcionais. Isso segue a decisão já aprovada para a P-16: dimensões opcionais e "Próximo convite" opcional, ao lado das 6 referências oficiais por etapa, sem migração de registros antigos.

**A conferir pela Coordenação:** se esse é o texto vigente da MIL para a Iniciação Musical. O documento da MIL não foi lido nesta etapa.

## 4. Finalidade pedagógica

| Tela | Finalidade |
| --- | --- |
| P-16 | Tela própria da Evolução da criança. Observação completa, com dimensões e próximo convite |
| P-08 | Tela do nivelamento instrumental. Para IM, remete à Evolução. A gravação ali parece um caminho de acesso rápido, não uma experiência pedagógica diferente [Inferência, a confirmar] |

## 5. Risco de perda de informação

1. Observação feita na P-08 não tem dimensões. A Coordenação vê "Dimensão não registrada" (C-08), o que pode subestimar o que foi observado.
2. **Inconsistência na edição cruzada** (verificada por execução): se uma observação criada na P-16, com dimensões e próximo convite, for editada pela P-08, o registro vigente mantém as dimensões e o próximo convite antigos sem que o professor os veja ou confirme, mesmo que o novo texto já não corresponda a eles. Além disso, a versão anterior arquivada não guarda esses campos, e o histórico perde o que havia sido registrado.
3. Os filtros por dimensão da C-08 ficam incompletos.

## 6. Alternativas

| Alternativa | Descrição | Vantagem | Cuidado |
| --- | --- | --- | --- |
| A | Referência curricular única: a P-08 grava no mesmo formato da P-16 (dimensões e próximo convite opcionais) | Elimina a perda; dados uniformes. Coincide com a recomendação da Lari | Exige ajuste do formulário da P-08 dentro do visual aprovado |
| B | A P-08 deixa de gravar e só leva à P-16 | Um único ponto de registro | Muda o fluxo do professor na P-08 |
| C | Manter os dois formatos, mas a edição pela P-08 preserva os campos que já existem | Menor mudança | Continua havendo observações sem dimensões |
| D | Manter como está | Nenhuma mudança | Mantém o risco do item 5.2 |

Mínimo técnico, qualquer que seja a escolha entre A, B e C: impedir a perda do item 5.2.

## 7. Decisão necessária

Avaliação da Coordenação Pedagógica, à luz da MIL, e manifestação da Direção. Até lá, nada muda no código.
