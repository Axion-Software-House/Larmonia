# Portal Larmonia · V1.0 · Formação (F-01 a F-11) e configurações institucionais (D-05)

Data: 16/11/2026. Autorização de continuidade, seção 12. **Recomendação para a Direção; nenhum adiamento foi aprovado.**

## 1. Formação MIL (F-01 a F-11)

| Ponto | Evidência |
| --- | --- |
| Natureza | O catálogo define o módulo como "Módulo previsto para expansão" (F-01); as telas F são demonstrativas (DI-08: "Telas F demonstrativas sem controle") |
| Perfis | F-01 a F-09 Professor; F-10 e F-11 Coordenação; F-12 Ministrante |
| Regras institucionais | Sem nota automática, ranking ou selo de bom professor (F-10); ministrante só na própria oferta (F-11, F-12); categoria D da DI-08 |
| Ligações a partir de telas essenciais | Menu do professor ("Formação MIL"); C-04 → F-10 ("Consultar síntese"); a C-04 tem a pendência B28-A09 (desenvolvimento docente fixo, P3) |
| Dependência das telas essenciais em relação a F | Nenhuma regra de P, C ou D depende do conteúdo do módulo F |

**Recomendação (PDV-04):** disponibilizar o módulo F **depois da V1.0**, desde que:

1. as referências pedagógicas e institucionais (regras do módulo, categoria D, vedação de rankings) **permaneçam no schema mestre** como estruturas propostas;
2. as entradas no menu do professor e na C-04 recebam tratamento de apresentação decidido na Frente A;
3. nenhum dado de formação seja coletado na V1.0 sem o módulo, para evitar registro sem finalidade.

## 2. Configurações institucionais (D-05)

**Distinção pedida pela Direção:**

| Camada | Conteúdo | Classificação recomendada |
| --- | --- | --- |
| **Interface** de configurações | Tela D-05: revisar periodicidade, aprovadores, responsabilidades, condições das experiências e notificações; comparar alterações | POS-V1 (proposta) |
| **Regras e configurações indispensáveis** | Ver a lista abaixo | **MVP-DEPENDENCIA** |

**Configurações indispensáveis identificadas no código e nas decisões:**

| Configuração | Evidência | Situação |
| --- | --- | --- |
| Data de referência operacional do Portal (prazos, vencimentos, vigências) | `records.ts`: hoje fixa (`DEMO_REFERENCE_DATE`); "quando houver servidor, só `referenceDate` muda e passa a devolver a data operacional fornecida por ele" (AUD-04, AUD-05) | Indispensável |
| Fuso de referência (Teresina) | `mural.ts`: "meio-dia em Teresina" | Indispensável |
| Periodicidade dos relatórios | MIL-11 (semestral) | Regra aprovada, não configurável sem decisão |
| Funções e atribuições dos usuários | DI-01 | Indispensável (cadastro de usuários) |
| Edição do Recital | Hoje fixa em 2026 (AUD-21, D-PD-09) | Depende da D-PD-09 |
| Valores demonstrativos da D-05 | Catálogo: "Os valores de demonstração não são novas regras aprovadas" | **Não migram** |

**Recomendação (PDV-06):**

1. Adiar a **interface** D-05.
2. Na V1.0, manter as configurações indispensáveis **no servidor**, alteradas só por procedimento controlado: autorização da Direção, versão, autor e evento de auditoria. Isso segue a regra já existente nos registros `settings:` versionados e auditados.
3. Não adiar **nenhum controle** de backend.
