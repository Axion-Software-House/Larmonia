# Bloco B3 · Registro das decisões da S4 (E1)

**Data da decisão:** 17/11/2026. **Autoridade:** Direção da Escola de Música Larmonia, por aprovação conjunta expressa. **Parecer institucional:** Lari, favorável, com ressalvas e ajustes.

**Base preservada:** `B3_DELIBERACAO_S4.md` (pacote `Portal_Larmonia_B3_Rodada4_S3_S4_2026-11`, SHA-256 `069474aa…e7d1`).

## 1. Decisões

### Q1 · Sinalização independente (ressalva da PS-08) · **Aprovada (alternativa A)**

- A P-06 distingue duas finalidades:
  - **pedido de apoio pedagógico**, para necessidades da Jornada;
  - **comunicação institucional**, para situações que exigem avaliação institucional.
- A comunicação institucional:
  - é registro próprio;
  - não exige pedido pedagógico;
  - preserva autoria e rastreabilidade;
  - não exige escolha de critério;
  - **não cria automaticamente uma ocorrência institucional confirmada**.
- **Ajuste da PS-08, só para essa finalidade:** "Nas comunicações institucionais independentes, o vínculo com a Jornada será obrigatório somente quando houver uma Jornada diretamente relacionada à situação." Nos demais fluxos, a regra original da PS-08 permanece. **A PS-08 não foi alterada globalmente.**

### Q2 · Proteção das informações (ressalva da PS-05) · **Aprovada (alternativa B, com correção documental)**

| Fluxo | Proteção desde a origem |
| --- | --- |
| **Ordinário** (destinatário: Coordenação) | **C1.** Acesso da Coordenação competente e não impedida; acesso da Direção conforme a governança; leitura registrada; sem acesso de terceiros |
| **Direto à Direção** (envolve a Coordenação) | **C2.** Recebimento direto pela Direção; nenhum acesso da Coordenação envolvida; autoria e rastreabilidade; impedimentos da PS-06 |
| **Pessoas mencionadas** | Sem acesso (PS-06) |
| **Conduta em pedido pedagógico já existente** | A Coordenação ou a Direção, conforme a competência, pode **restringir** a entrada específica: só eleva a proteção, nunca reduz, com autoria, motivo e data; conteúdo original preservado |

**Limite reconhecido:** restringir depois não elimina uma exposição anterior. A arquitetura deve prever meios de **prevenção**, sem presumir que toda informação sensível será identificada antes. Nenhum mecanismo automático foi aprovado nesta etapa.

**Correção documental:** ver `B3_FLUXO_SINALIZACAO_V2.md`.

### Q3 · Sinalização direta à Direção · **Aprovada (alternativa B)**

- A Coordenação é a destinatária ordinária.
- A marcação **"A situação envolve a Coordenação"** encaminha diretamente à Direção, **sem justificativa adicional**. A fundamentação pode ser desenvolvida depois pela autoridade competente, em ambiente restrito.
- **Regras obrigatórias:**
  - a pessoa envolvida não avalia a própria situação;
  - o encaminhamento não passa pela Coordenação impedida;
  - a sinalização não aparece em ambientes acessíveis à pessoa impedida;
  - autoria e rastreabilidade preservadas;
  - a Jornada não é interrompida automaticamente.
- Compatível com a PS-06.

### Q4 · Comunicação neutra (PS-03) · **Aprovada (alternativa B, com ajuste textual). A PS-03 está concluída documentalmente.**

- Obrigatória na **S4**. Nas demais situações, aplica-se quando a marca de acompanhamento puder revelar informação restrita.
- O professor responsável pela Jornada não recebe marca, indicação ou informação que permita identificar a situação. Isso inclui:
  - notificações;
  - indicadores;
  - contagens;
  - histórico de atividades;
  - estados visíveis;
  - informações derivadas.
- **Texto de confirmação ao autor:** **"Recebemos sua comunicação. Ela será acompanhada com cuidado e discrição pela equipe responsável."** É confirmação de recebimento, e não promessa de resolução nem confirmação de providência. Nenhuma mensagem pode expor indiretamente a natureza da situação.

## 2. Requisitos institucionais complementares registrados

| Requisito | Conteúdo | Situação |
| --- | --- | --- |
| **RI-S4-01 · Proteção contra retaliação** | Conhecimento da identidade de quem comunica restrito a quem precisa; nenhum acesso de pessoas envolvidas ou impedidas; histórico e autoria preservados; nenhuma exclusão destinada a ocultar registros; nenhuma exposição indireta pela interface. **Anonimato não está previsto.** | Registrado como requisito |
| **RI-S4-02 · Tratamento prioritário** | Conferi as regras existentes: **não há regra institucional de encaminhamento imediato** para risco à integridade, à segurança ou a direitos. Há só a regra de que "urgência operacional não é automaticamente sensibilidade institucional" (DI-05) e o recorte de leitura "Atenção institucional" da D-02. Nenhuma categoria nova foi criada | **Lacuna**: decisão da Direção e análise jurídica (VJ-16) |

## 3. Efeito sobre as pendências

| Pendência | Antes | Agora |
| --- | --- | --- |
| PS-03 | Pendente | **Concluída documentalmente (Q4)** |
| PS-05 | Aprovada, com ressalva de conduta | **Aprovada; ressalva resolvida pela Q2** |
| PS-08 | Aprovada, com ressalva da sinalização independente | **Aprovada; ressalva resolvida pela Q1, com exceção específica de vínculo** |
| Princípio da sinalização direta | Aprovado (forma na S4) | **Forma aprovada (Q3)** |
| **S4** | Em deliberação | **Concluída documentalmente**, salvo a lacuna RI-S4-02 |

**B28-S01 continua P2.** A conclusão documental não equivale a implementação.

## 4. Impactos futuros (sem alteração de estrutura)

| Entidade | Impacto |
| --- | --- |
| EN-35 | Finalidade "comunicação institucional"; vínculo com Jornada opcional só nesse caso; destinatário (Coordenação ou Direção) e marcação "envolve a Coordenação"; categoria pela rota (C1 ou C2); indicador de comunicação neutra |
| EN-17 | Restrição de entrada (só elevação), com autor, motivo e data |
| EN-33 | Leitura registrada de C1 e C2 |
| Testes | TN-S06 ampliado a notificações, contagens e históricos; novo teste proposto: a pessoa mencionada ou impedida não acessa a comunicação |
