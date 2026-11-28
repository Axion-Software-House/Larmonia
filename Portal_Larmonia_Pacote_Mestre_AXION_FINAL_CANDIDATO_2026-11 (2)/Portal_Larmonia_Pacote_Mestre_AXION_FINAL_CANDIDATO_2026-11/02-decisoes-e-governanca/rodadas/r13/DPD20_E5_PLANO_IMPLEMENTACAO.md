# D-PD-20 · Etapa 5 · Plano progressivo de implementação (E4)

Data: 17/11/2026. **Plano pronto para autorização específica. Nenhuma fase foi iniciada.** Cada fase exige autorização expressa da Direção. Testes técnicos **não** substituem a homologação institucional (H1 a H5).

**Regras para todas as fases:**

- Código-base a partir do marco `71796a1`, num ramo próprio.
- Telas Stitch preservadas, com regressão visual.
- Nenhum dado real antes da autorização de produção (RQ-34).
- Nenhuma regra migra sem teste e contrato.
- Toda operação institucional com auditoria e versão esperada.
- Inventário P0 a P3 e B28 atualizados só por evidência.

## Fase 0 · Preparação e testes

| Item | Conteúdo |
| --- | --- |
| Objetivo | Transformar regras e contratos em especificação executável antes de mover qualquer regra para o servidor |
| Entregas | Testes das 28 operações sem cobertura; matriz de testes negativos de autorização e inferência (RQ-29, RQ-30); testes de concorrência e idempotência especificados; consolidação das 4 regras duplicadas; estratégia de regressão visual; contratos das 42 operações conferidos |
| Dependências indispensáveis | Nenhuma institucional |
| Critérios de aceite | Testes revisados e aprovados como especificação; regras duplicadas com uma definição única; matriz negativa cobrindo funções × operações × categorias |
| Testes | Os próprios testes, executando contra as regras atuais do protótipo |
| Evidências | Relatório de execução dos testes; matriz negativa; registro da consolidação |
| Decisões institucionais | Nenhuma |
| Condição para autorizar | Autorização da Direção; conferência da cobertura pelo contrato de desenvolvimento |
| Referência de esforço | 179 a 296 h |

## Fase 1 · Fundações da plataforma

| Item | Conteúdo |
| --- | --- |
| Objetivo | Servidor, persistência, identidade e segurança sobre os quais tudo se apoia |
| Entregas | Aplicação com servidor (fim da exportação estática); persistência relacional com versões e auditoria só por inclusão; identidade com **segundo fator para Direção e Coordenação (D5)**; **gestão de contas LF-01B (D2)**; política de acesso única; auditoria transversal sem conteúdo restrito; versão esperada, chave da operação, data do servidor; mecanismo de configurações; ambientes; segredos; monitoramento; cópias com roteiro e primeiro ensaio |
| Dependências indispensáveis | Escolha de AU e da infraestrutura **com o desenvolvedor** (para desenvolvimento e testes com dados fictícios; VJ-07 e VJ-14 só para serviços que guardarão dados reais) |
| Critérios de aceite | Testes negativos passando; nenhuma permissão sem regra explícita; trilha sem C1, C2 ou C3; segundo fator obrigatório para Direção e Coordenação; nenhuma competência atribuída sem pedido registrado da Direção; versão e auditoria impossíveis de alterar pela credencial da aplicação |
| Testes | Negativos; segundo fator; ciclo de vida das contas; revogação de sessão; idempotência; auditoria; primeiro ensaio de restauração cronometrado |
| Evidências | Relatórios de testes; registro do ensaio (tempo e perda); documentação de ambientes e contas em nome da escola |
| Decisões institucionais | **PS-06 C1** para configurar competências reais (o mecanismo pode ser feito antes, com dados fictícios); PDV-06 para os valores das configurações |
| Condição para autorizar | Fase 0 aceita; escolhas técnicas mínimas feitas com o desenvolvedor; telas S-01 e S-04 verificadas (D4); referências Stitch das telas de erro (S-03, S-07 a S-10) ao menos em produção |
| Referência de esforço | 412 a 672 h |

## Fase 2 · Pessoas, Jornadas e titularidade

| Item | Conteúdo |
| --- | --- |
| Objetivo | Base de autorização pedagógica: quem é titular ou substituto de qual Jornada, em qual período |
| Entregas | Serviços de M2; titularidade e substituição por período, **com versão esperada (corrige DV-03)**; conector Emusys com estrutura básica e simulador baseado só na documentação pública, sem credenciais; telas P-02, P-10, C-04, C-05 e C-14 ligadas ao servidor |
| Dependências indispensáveis | Fase 1 |
| Critérios de aceite | Nenhuma sobreposição de períodos; troca definitiva preserva o histórico; professor acessa só o que a titularidade ou a substituição permitem; conciliação simulada gera divergências na C-10 |
| Testes | Titularidade (regras de `verify_titularity`), concorrência na troca, conector com falhas simuladas |
| Evidências | Relatórios; casos de divergência simulados |
| Decisões institucionais | D-PD-04 e D-PD-19 para atributos finais; D-PD-18 e respostas do Emusys para vínculos reais (não bloqueiam o restante da fase) |
| Condição para autorizar | Fase 1 aceita |
| Referência de esforço | 148 a 237 h |

## Fase 3 · Núcleo pedagógico

| Item | Conteúdo |
| --- | --- |
| Objetivo | Registros pedagógicos persistentes, com autoria, versões e continuidade |
| Entregas | M3 (aula, Momento, MISA, planejamento privado, relatórios com aprovação e entrega); M4 (nivelamento, exceções, ciclos); M5 (pedidos, orientações, leituras **conforme D1**); M6 (Singular com C1 separado); **linha do tempo LT-1 ampliada (D3)**; telas S aprovadas implementadas |
| Dependências indispensáveis | Fase 2 |
| Critérios de aceite | As 28 regras antes sem teste agora cobertas; planejamento só do autor; C1 do Singular sem acesso indevido; versões preservadas com autoria; sem regressão visual |
| Testes | Domínio, autorização por Jornada e período, versionamento, regressão visual |
| Evidências | Relatórios; comparação visual com as telas Stitch |
| Decisões institucionais | **Lista da linha do tempo avaliada pela Coordenação (D3)**; D-PD-19 (Singular); referências Stitch aprovadas para as telas S |
| Condição para autorizar | Fase 2 aceita |
| Referência de esforço | 551 a 887 h |

## Fase 4 · Experiências e governança

| Item | Conteúdo |
| --- | --- |
| Objetivo | Experiências musicais e funções institucionais da Direção |
| Entregas | M7 (indicações, ofertas, presença, Recital); M8 (decisões com C2 separado, encaminhamentos, situações sensíveis S1 a S5, comunicação institucional, **R5**, concessões no modelo D14-1 com segregação, designações); M9 (C-10); M10 (mural, avisos, S-02); D-01 e D-04 |
| Dependências indispensáveis | Fase 3 |
| Critérios de aceite | Impedimento prevalece; C2 só para a Direção não impedida; reclassificação nunca rebaixa; nenhuma marca ao professor da Jornada; concessões só em vigor dentro do período; testes de inferência passando |
| Testes | Inferência (RQ-30); impedimento; concessões; auditoria de leituras restritas |
| Evidências | Relatórios; matriz de inferência executada |
| Decisões institucionais | D-PD-08, D-PD-09 (experiências e Recital); D-PD-15 (exportações; sem ela, a exportação fica desativada); PDV-03; PS-06 C2; canais da R5 e H3-06 para os textos finais (antes da implantação) |
| Condição para autorizar | Fase 3 aceita |
| Referência de esforço | 417 a 668 h |

## Fase 5 · Integração, ensaios e homologação técnica

| Item | Conteúdo |
| --- | --- |
| Objetivo | Integração real com o Emusys e prova técnica de prontidão |
| Entregas | 5a: correspondência de identificadores e sincronização com a estrutura real (ambiente de testes do fornecedor ou plano autorizado). 5b: execução completa dos testes; ensaios cronometrados de restauração; apoio técnico à homologação institucional; preparação da implantação |
| Dependências indispensáveis | **Respostas do Emusys**; autorização de uso de credenciais e do ambiente de testes |
| Critérios de aceite | Conciliação sem sobrescrever registros pedagógicos; descarte de campos excedentes comprovado; **três ensaios consecutivos dentro das metas de RPO 1 h e RTO 4 h**; testes negativos completos |
| Testes | Integração, falhas do Emusys, restauração, negativos, regressão |
| Evidências | Relatório de integração; registros dos ensaios; relatório final para a Etapa de homologação |
| Decisões institucionais | D-PD-16 e VJ pendentes que afetem o tratamento real; VJ-07 e VJ-14 para os serviços de produção; avaliação de segurança independente (RQ-31); autorização de produção (H5) |
| Condição para autorizar | Fase 4 aceita; respostas do Emusys. A 5a pode correr **em paralelo à fase 3** se as respostas chegarem antes |
| Referência de esforço | 170 a 358 h |

## Paralelismo

```
Fase 0 ─► Fase 1 ─► Fase 2 ─► Fase 3 ─► Fase 4 ─► Fase 5b
              │                  │
     produção das telas S        └─ Fase 5a (assim que o Emusys responder)
     (Stitch, em paralelo)
```
