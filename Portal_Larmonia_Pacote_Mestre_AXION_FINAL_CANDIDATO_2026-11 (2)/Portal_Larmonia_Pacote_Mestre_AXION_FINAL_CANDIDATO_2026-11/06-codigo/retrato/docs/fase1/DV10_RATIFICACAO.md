# DV-10 · Relatório aprovado: proposta para ratificação da Direção

Data: 20/11/2026. Situação: **recomendação da Lari, sujeita à ratificação.** O código da P-09 não foi alterado.

## Comportamento atual (evidenciado na Fase 0)

Depois que a Coordenação aprova um relatório semestral, a P-09 continua oferecendo o formulário de envio. O professor pode reenviar. O sistema cria uma nova versão "Em análise" e guarda a aprovada como anterior. A versão aprovada não se perde, mas o relatório deixa de estar aprovado sem nenhum ato explícito nem justificativa.

Teste: `tests/fase0/registros-professor.test.cjs`, caso "ESC-04 · DIVERGÊNCIA DV-10".

## Regra proposta (texto da recomendação)

1. Um relatório aprovado **não aceita reenvio comum** que altere ou substitua a versão aprovada.
2. A retificação, quando necessária, exige:
   - ação explícita e autorizada, chamada "Solicitar retificação";
   - justificativa obrigatória;
   - nova versão;
   - aprovação anterior preservada e visível no histórico;
   - nova análise da Coordenação.

## Pontos a confirmar na ratificação

| Ponto | Opções | Sugestão técnica |
| --- | --- | --- |
| Quem pode iniciar a retificação | (a) professor, com justificativa; (b) somente a Coordenação; (c) professor pede e a Coordenação libera | (c): preserva a autoria pedagógica e o controle da Coordenação |
| Entrega à família já registrada (ESC-06) | Retificação depois da entrega: permitida com registro, ou não permitida | Permitida, com registro da nova entrega |

## Efeito técnico depois da ratificação

- A regra vai para a camada de serviços (F1.5): recusa do envio comum sobre versão aprovada (E-VAL) e um comando próprio de retificação.
- O teste de divergência é invertido para esperar a recusa.
- A P-09 recebe só o necessário para a ação de retificação, dentro do visual Stitch aprovado. Se isso exigir elemento visual novo, ele será submetido à Direção antes.
