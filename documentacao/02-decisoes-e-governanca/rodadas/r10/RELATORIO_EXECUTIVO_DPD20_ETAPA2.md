# Relatório executivo · D-PD-20 · Etapa 2 (E8)

Data: 17/11/2026. Para a Direção e a Lari. **Nenhuma arquitetura aprovada; nenhum código alterado.** A D-PD-20 continua "Em planejamento autorizado".

## 1. Principais descobertas

1. **62 operações de escrita inventariadas**, com arquivo e linha:
   - 42 institucionais (A), que vão para o servidor;
   - 6 locais legítimas (B), que ficam no navegador;
   - 14 que exigem decisão (C).
2. **As gravações não estão só em 12 componentes.** Além das chamadas diretas, o formulário genérico (`RecordForm`, 34 usos; `SavedForm`, 18 usos) grava ao confirmar. A contagem real de pontos de escrita é maior que a estimativa da Etapa 1.
3. **Auditoria parcial:** só uma família de gravações registra auditoria. 36 das 42 operações institucionais não registram (DV-01), e a auditoria existente copia inclusive conteúdo C2 (DV-02).
4. **Concorrência:** 36 operações já conferem a versão esperada, um bom contrato a manter. A troca e substituição de professor (C-14) **não** confere (DV-03).
5. **Quatro regras com duas implementações:** decisão sobre relatório, observação MISA, disponibilidade e recuperação de acesso (DV-04).
6. **Testes:** 28 das 42 operações institucionais não têm teste de domínio. Pedidos, orientações e encaminhamentos têm boa cobertura.
7. **Correção da Etapa 1:** S-01 e S-04 já usam telas de acesso no padrão Stitch (A01 a A03). As demais telas S não têm referência.

## 2. Riscos de retrabalho

| Risco | Mitigação |
| --- | --- |
| Portar regras sem teste (28 operações) | Extrair e testar cada regra antes de mover para o servidor |
| Duas implementações divergirem | Um comando por regra no servidor |
| Auditoria acrescentada no fim | Auditoria transversal desde o primeiro serviço |
| Limite do Emusys por IP em plataforma compartilhada | Rotina em servidor com IP próprio, ou confirmação com o fornecedor |
| Visual antigo nas telas S | Referência Stitch antes da implementação |

## 3. Alternativas e comparação

| Alternativa | Leitura |
| --- | --- |
| A · Aplicação integrada com servidor | Máximo reaproveitamento; menor complexidade |
| B · Frontend e API separados | Mais portável, mas mais caro de construir e manter (esforço 1,3 a 1,5) |
| C · Serviços gerenciados com regras no banco | Regras institucionais complexas difíceis de expressar e testar em políticas de banco; mais dependência |
| **A+C · Híbrida** | **Recomendação técnica preliminar** |

## 4. Recomendação técnica preliminar

- **Arquitetura A+C:** servidor de aplicação no mesmo projeto, com camada de serviços por módulo; banco relacional gerenciado (acesso só pelo servidor); cópias gerenciadas.
- **Autorização AZ-C:** política central na aplicação; banco com tabelas de versões e de auditoria só de inclusão e privilégio mínimo.
- **Autenticação:** própria (AU-1) ou identidade gerenciada (AU-2), a decidir na Etapa 3 com a VJ-14.
- **Versionamento:** linha nova por versão. Auditoria por referência, sem copiar C2. Concorrência por versão esperada, com a tela S-09.
- **Emusys:** releitura agendada (SI-1), com área de preparação, descarte de excedentes e conciliação na C-10.
- **Infraestrutura:** IN-2 (aplicação em VPS e banco gerenciado em São Paulo) ou IN-1 (tudo gerenciado). As duas ficam em cerca de R$ 262 a 314 por mês na renovação, dentro da referência de R$ 500. IN-2 resolve o IP próprio para o Emusys.
- **Recuperação:** RR-2 (perda máxima de 1 h, volta em 4 h) como candidata proporcional, por cerca de R$ 10 a 30 por mês. Fica para decisão da Direção.

**Não é aprovação.** Depende da Lari, da Direção, da VJ-14 e da VJ-07.

## 5. Dependências ainda abertas

D-PD-15; PDV-03; D-PD-16; D-PD-18; PS-06 C1 e C2; PDV-06; D-PD-04, 08, 09 e 19; RPO e RTO; tetos definitivos; respostas do Emusys; validações jurídicas específicas não documentadas. **Nenhuma foi resolvida por inferência.**

## 6. Elementos necessários para a Etapa 3

1. Decisão da Direção sobre a recomendação A+C (ou outra).
2. VJ-14 e VJ-07, para fechar a infraestrutura e a identidade.
3. Decisões sobre os 14 casos da classe C. A maioria pode ser resolvida com as recomendações do E2, e algumas dependem da D-PD-16.
4. Respostas do Emusys, para os vínculos externos (pode avançar com SI-1 e vínculo isolado).
5. Confirmação das telas A01 a A03 como referência de S-01 e S-04.

## 7. Impacto preliminar no esforço

| Item | Leitura |
| --- | --- |
| Operações a portar | 42 institucionais |
| Maior concentração | Registro pedagógico (9), experiências (8), apoio e orientação (6), nivelamento (5), institucional da Direção (4). Titularidade tem só 1 operação, mas é a base de toda a autorização |
| Fator relativo | A+C 0,9 a 1,0; A 1,0; C 1,1 a 1,4; B 1,3 a 1,5 |
| Trabalho prévio | Matriz de testes negativos (RQ-29, RQ-30) e extração das regras sem teste |
| Valores em reais | Etapa 4 |

## 8. Pacote

| Entregável | Documento |
| --- | --- |
| E1 e E2 | `DPD20_E2_INVENTARIO_ESCRITAS.md` |
| E3 | `DPD20_E2_COMPARACAO_ARQUITETURAS.md` |
| E4 e E5 | `DPD20_E2_SEGURANCA_INTEGRIDADE.md` |
| E6 | `DPD20_E2_PERSISTENCIA_INTEGRACAO_INFRA.md` |
| E7 | `DPD20_E2_MAPA_TELAS_S01_S10.md` |
| E8 | Este relatório |

## 9. Verificação de qualidade (seção 16 da autorização)

| Pergunta | Resposta |
| --- | --- |
| Escritas relevantes identificadas? | Sim, 62, incluindo formulários genéricos, efeitos e armazenamento da sessão |
| Referência verificável? | Sim, arquivo e linha em cada uma |
| Regras preservadas? | Sim; divergências registradas sem alteração |
| Critérios equivalentes? | Sim, os 18 critérios para todas as alternativas |
| Decisões pendentes respeitadas? | Sim |
| Proteção de dados desde a arquitetura? | Sim: C2 separado, auditoria sem cópia de restrito, descarte de excedentes |
| Continuidade da Jornada? | Sim: SI-1 com operação sem o Emusys; RR-2 |
| Evolução preservada? | Sim: serviços por módulo, extraíveis como API |
| Custos realistas? | Sim, em preço de renovação; IP fixo e câmbio como riscos |
| Hipóteses separadas dos fatos? | Sim, com a marca [Inferência] |

## 10. Escopo preservado

Código só lido no marco `71796a1`, com a árvore de trabalho limpa. Nenhuma alteração, banco, SQL, chamada à API, dado real, contratação, implantação, homologação ou envio. Mantidos: 38 entidades; matriz das 24 D-PD; Governança v1.1; MIL; Requisitos de backend v1.1; B28-S01 e B28-CON em P2; inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12; parecer B da B2.8; H1 a H5 não homologados.

**A Etapa 3 não foi iniciada.**
