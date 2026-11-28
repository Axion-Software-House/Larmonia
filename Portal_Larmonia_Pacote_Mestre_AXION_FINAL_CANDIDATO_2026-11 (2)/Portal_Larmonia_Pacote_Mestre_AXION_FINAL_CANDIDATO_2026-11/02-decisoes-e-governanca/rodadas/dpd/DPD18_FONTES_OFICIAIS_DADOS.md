# D-PD-18 · Fontes oficiais dos dados (consolidação documental)

Data: 16/11/2026. Autorização de continuidade, seção 7.

**Definição da Direção:** **Emusys = referência cadastral. Portal Larmonia = ambiente de acompanhamento pedagógico e institucional.**

## 1. Resultado

| Grupo | Fonte | Situação |
| --- | --- | --- |
| Pessoa, matrícula, modalidade, turma, cadastro de professor, responsáveis | Emusys (cadastral) | **Fonte definida pela Direção; disponibilidade pela API não confirmada** (LQ-02 a LQ-07) |
| Instrumento | Emusys (a confirmar se vem do curso, da turma ou da matrícula) | Origem não confirmada |
| Jornada, substituições, orientações, encaminhamentos, decisões, concessões | Portal (institucional) | Definida |
| Registros de aula, Momento Atual, nivelamento, relatórios, Singular, planejamento | Portal (pedagógico) | Definida |
| Histórico, versões, auditoria, permissões efetivas | Servidor do Portal (derivada) | Definida |
| **Titularidade da Jornada** | **Pendente (PDV-02)** | Depende de LQ-04 e LQ-05 (`DPD18_TITULARIDADE_JORNADAS.md`) |

Detalhamento dos 20 itens em `DPD18_MATRIZ_ORIGEM_DADOS.md`.

## 2. Regras de convivência entre as fontes

1. **O Portal não edita dado cadastral.** Divergências são sinalizadas (P-14) e acompanhadas (C-10), com correção no Emusys.
2. **O Emusys não recebe registros pedagógicos ou institucionais** do Portal.
3. **Identidade por identificador, nunca por nome** (DI-09), nos dois sentidos.
4. **Ausência em lote não apaga; reprocessamento não duplica** (regras da T-01).
5. **Dado recebido é identificado como de origem cadastral** e não vira autoria pedagógica.
6. **A existência do dado no Emusys não dispensa finalidade e controles no Portal.**

## 3. Situação da D-PD-18

**Parcialmente encaminhada.** A fonte de cada grupo está definida em nível de orientação. Duas coisas impedem concluir:

- a confirmação técnica do que a API fornece (D-PD-22);
- a decisão sobre a titularidade (PDV-02).

## 4. Interrupção parcial (seção 20)

| Questão | Origem | Alternativas | Encaminhamento |
| --- | --- | --- | --- |
| Os dados cadastrais podem chegar ao Portal pela API? | Documentação pública não cobre esses recursos | Obter documentação do fornecedor; carga por arquivo; cadastro mínimo de contingência | PDV-09 (contato com o fornecedor); `DPD22_REQUISITOS_INTEGRACAO.md`, seção 4 |
| Onde fica a titularidade oficial? | Escolha institucional que depende de verificação técnica | A, B ou C | PDV-02 |
